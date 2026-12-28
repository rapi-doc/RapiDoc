/**
 * The temp workspace is the throwaway Astro project a portal is built from. It lives in the
 * portal project while `rapidoc build` / `rapidoc dev` runs and is deleted when they finish.
 * Every run gets its own folder, so a build never touches a running dev server's workspace:
 *
 *   <project>/.rapidoc-temp/<dev|build>-<pid>-<n>/
 *     node_modules -> symlink to the folder Astro is installed in
 *     package.json             lists the dependencies Astro must bundle (Starlight, portal, rapidoc)
 *     markdoc.config.mjs       Markdoc tags for .mdoc docs (src/markdoc/astro-config.js)
 *     src/content.config.ts
 *     src/portal-theme.css     styles/portal-theme.css with the config's colours and fonts (theme-css.js)
 *     src/content/docs/docs/   normalized copy of the project's docs/
 *     src/content/docs/index.* docs/index.*, the home page (if the project has one)
 *     public/                  the project's public/ folder (logo, favicon, images)
 *     public/specs/            OpenAPI specs from `apis:`
 *     public/assets/           rapidoc-min.js
 *     public/search-index.json
 *
 * It must sit inside the project rather than in the OS temp folder: Astro only compiles
 * .astro files (Starlight's and this package's) that share a parent folder with the root.
 *
 * A run killed before it could clean up leaves its folder behind; the next run removes the folders
 * of processes that are no longer running (the pid is in the folder name).
 * Pages, components and Astro config come from this package (see astro-integration.js). The project's
 * own pages (pages/*.astro, project-pages.js) are not copied: they are routes that point at the project.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../config/loader.js";
import { lastUpdatedDates } from "./last-updated.js";
import { listDocFiles, syncDocs } from "./sync-docs.js";
import {
  copyRapidocBundle,
  copyRapidocFlowBundle,
  copySpecs,
  copyWorkflows,
  writeRobotsTxt,
  writeSearchIndex,
} from "./sync-assets.js";
import { writeLlmsFiles } from "./llms.js";
import { renderThemeCss } from "./theme-css.js";
import { listProjectPages } from "./project-pages.js";
import { writePageRecords } from "../search/indexer.js";

export const WORKSPACE_DIRNAME = ".rapidoc-temp";

const RUN_DIR_PATTERN = /^(?:dev|build)-(\d+)-\d+$/;
let runCounter = 0;

function isProcessAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM"; // alive, owned by another user
  }
}

/** Removes run folders whose process has exited, and anything else that is not a run folder. */
function removeStaleWorkspaces(parentDir) {
  if (!fs.existsSync(parentDir)) return;
  for (const name of fs.readdirSync(parentDir)) {
    const pid = Number(RUN_DIR_PATTERN.exec(name)?.[1]);
    if (pid && (pid === process.pid || isProcessAlive(pid))) continue;
    fs.rmSync(path.join(parentDir, name), { recursive: true, force: true, maxRetries: 3 });
  }
}

// Astro reads the root package.json to find packages with .astro files that must be bundled
// for server rendering; without it Starlight is loaded unbundled and its astro:* imports fail.
const WORKSPACE_PACKAGE_JSON = {
  name: "rapidoc-portal-workspace",
  private: true,
  type: "module",
  dependencies: {
    "@astrojs/markdoc": "*",
    "@astrojs/starlight": "*",
    "@astrojs/starlight-markdoc": "*",
    "@rapidoc/portal": "*",
    astro: "*",
    rapidoc: "*",
  },
};

// Read by @astrojs/markdoc from the project root: renders .mdoc docs.
const markdocConfigMjs = (base) => `import { defineMarkdocConfig } from '@astrojs/markdoc/config';
import { portalMarkdocConfig } from '@rapidoc/portal/internal/markdoc-config';

export default defineMarkdocConfig(portalMarkdocConfig(${JSON.stringify({ base })}));
`;

const CONTENT_CONFIG_TS = `import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { portalFrontmatterSchema } from '@rapidoc/portal/internal/frontmatter';

export const collections = {
  docs: defineCollection({
    // Not Starlight's docsLoader(): it makes pages of the files in a folder like _partials/
    loader: glob({ base: './src/content/docs', pattern: ['**/[^_]*.{md,mdx,mdoc}', '!**/_*/**'] }),
    schema: docsSchema({ extend: portalFrontmatterSchema }),
  }),
  // Starlight reads UI translations from it; without it, every page logs "collection i18n does not exist".
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
`;

/**
 * The node_modules folder that contains Astro, Starlight and @rapidoc/portal.
 */
export function resolveDependencyRoot() {
  const astroPackageJson = fileURLToPath(import.meta.resolve("astro/package.json"));
  return path.dirname(path.dirname(astroPackageJson));
}

/**
 * Re-syncs the docs copy and the search index from the project. Used on start and on docs changes.
 */
export function refreshDocs(workspace) {
  syncDocs(workspace.projectDocsDir, workspace.contentDir, {
    editUrl: workspace.config.docs.editUrl,
    home: workspace.config.docs.home,
    lastUpdated: workspace.lastUpdated,
  });
  const docFiles = listDocFiles(workspace.projectDocsDir);
  try {
    writeSearchIndex(workspace.config, workspace.projectDir, docFiles, workspace.publicDir);
    // The dev server's records of the project's own pages (dev-server.js), which a rewrite would drop
    if (workspace.pageRecords?.length)
      writePageRecords(path.join(workspace.publicDir, "search-index.json"), workspace.pageRecords);
  } catch (err) {
    console.warn(`[rapidoc-portal] Search index not built: ${err.message}`);
  }
  writeLlmsFiles(workspace.config, docFiles, workspace.publicDir);
}

/**
 * Copies the project's public/ folder (logo, favicon, images) into the workspace's public/.
 */
function copyProjectPublic(projectDir, publicDir) {
  const source = path.join(projectDir, "public");
  if (fs.existsSync(source)) fs.cpSync(source, publicDir, { recursive: true });
}

/**
 * Loads the project's config and creates a populated temp workspace for this run.
 *
 * @param {string} projectDir - Folder containing rapidoc.config.yaml
 * @param {object} [options]
 * @param {'dev' | 'build'} [options.kind='build'] - Prefix of the run folder
 * @returns {Promise<object>} workspace descriptor; pass it to removePortalWorkspace() when done
 */
export async function createPortalWorkspace(projectDir = process.cwd(), { kind = "build" } = {}) {
  const { config, configPath } = await loadConfig(projectDir);
  const resolvedProjectDir = path.dirname(configPath);
  const parentDir = path.join(resolvedProjectDir, WORKSPACE_DIRNAME);
  removeStaleWorkspaces(parentDir);
  // Before anything is written: a page on a reserved route stops the run.
  const pages = listProjectPages(resolvedProjectDir, config);
  const root = path.join(parentDir, `${kind}-${process.pid}-${++runCounter}`);

  const workspace = {
    root,
    config,
    configPath,
    projectDir: resolvedProjectDir,
    projectDocsDir: config.docs.fullPath,
    pages,
    // Read once: `rapidoc dev` syncs the docs again on every change
    lastUpdated: config.docs.lastUpdated
      ? lastUpdatedDates(config.docs.fullPath, (line) =>
          console.warn(`[rapidoc-portal] Warning: ${line}`),
        )
      : null,
    contentDir: path.join(root, "src", "content", "docs"),
    docsContentDir: path.join(root, "src", "content", "docs", "docs"),
    publicDir: path.join(root, "public"),
    themeCssPath: path.join(root, "src", "portal-theme.css"),
  };

  fs.mkdirSync(workspace.docsContentDir, { recursive: true });

  try {
    fs.symlinkSync(resolveDependencyRoot(), path.join(root, "node_modules"), "junction");
    fs.writeFileSync(
      path.join(root, "package.json"),
      JSON.stringify(WORKSPACE_PACKAGE_JSON, null, 2),
      "utf8",
    );
    fs.writeFileSync(path.join(root, "src", "content.config.ts"), CONTENT_CONFIG_TS, "utf8");
    // One entry, for Starlight's default locale, so the i18n collection exists; `{}` changes no UI string.
    fs.mkdirSync(path.join(root, "src", "content", "i18n"), { recursive: true });
    fs.writeFileSync(path.join(root, "src", "content", "i18n", "en.json"), "{}\n", "utf8");
    writeThemeCss(workspace);
    fs.writeFileSync(
      path.join(root, "markdoc.config.mjs"),
      markdocConfigMjs(config.site.basePath),
      "utf8",
    );

    copyProjectPublic(resolvedProjectDir, workspace.publicDir);
    writeRobotsTxt(config, workspace.publicDir);
    copySpecs(config, workspace.publicDir);
    copyWorkflows(config, workspace.publicDir);
    copyRapidocBundle(workspace.publicDir);
    copyRapidocFlowBundle(config, workspace.publicDir);
    refreshDocs(workspace);
  } catch (err) {
    removePortalWorkspace(workspace);
    throw err;
  }

  return workspace;
}

/**
 * Writes the portal's theme stylesheet. It depends on the config and on which variables the `theme.css`
 * files set (theme-css.js), so `rapidoc dev` calls it again when one of them changes.
 */
export function writeThemeCss(workspace) {
  const css = renderThemeCss(workspace.config);
  const file = workspace.themeCssPath;
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== css)
    fs.writeFileSync(file, css, "utf8");
}

/**
 * Deletes the run's temp workspace, and .rapidoc-temp/ once no other run uses it. Synchronous, so it
 * can run in a process 'exit' handler. The node_modules symlink is removed, never followed.
 */
export function removePortalWorkspace(workspace) {
  const root = workspace?.root || "";
  const parentDir = path.dirname(root);
  if (path.basename(parentDir) !== WORKSPACE_DIRNAME || !RUN_DIR_PATTERN.test(path.basename(root)))
    return;
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  try {
    fs.rmdirSync(parentDir);
  } catch {
    // Another run's workspace is still there (or the folder is already gone).
  }
}
