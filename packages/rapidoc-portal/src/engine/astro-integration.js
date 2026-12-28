/**
 * Astro configuration for a portal: Starlight plus the rapidocPortal integration, which
 * injects the portal pages shipped in src/pages/ and exposes the portal config and theme
 * CSS to them as `virtual:rapidoc-portal/*` modules (nothing is read from process.cwd()).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import markdoc from "@astrojs/markdoc";
import starlight from "@astrojs/starlight";
import { calloutDirectives } from "./callout-directives.js";
import { baseLinks } from "./base-links.js";
import { DEV_LINKS_ENV, devLinksPlugin, parseDevLinks } from "./dev-links.js";
import { withBase } from "../components/base-path.js";
import { createStarlightOptions, THEME_CSS_MODULE, USER_CSS_MODULE } from "./starlight-options.js";
import { resolveDependencyRoot } from "./temp-workspace.js";

export const CONFIG_MODULE = "virtual:rapidoc-portal/config";
export const ICONS_MODULE = "virtual:rapidoc-portal/icons";
/**
 * `projectDir`: the folder of rapidoc.config.yaml, for a project's pages and components that read its
 * files at build time (the build runs from the temp workspace, so paths from process.cwd() miss).
 */
export const PROJECT_MODULE = "virtual:rapidoc-portal/project";
/** The project's pages, each with a loader of its module: for pages/dev-pages.json.js (`rapidoc dev`). */
export const PROJECT_PAGES_MODULE = "virtual:rapidoc-portal/project-pages";
/** `rapidoc dev` only: lists the addresses of the project's pages, for the dev search index. */
export const DEV_PAGES_ROUTE = "/_rapidoc/dev-pages.json";

/** Where built scripts and styles go (Astro's default is `_astro`); under the portal's reserved, always-public `/_rapidoc/`. */
export const BUILD_ASSETS_DIR = "_rapidoc/assets";

// Client scripts are named by hash alone: by default their names carry component and package names
// (`TableOfContents.astro_astro_type_script…`, `starlight-toc…`).
const hashedScriptName = () => `${BUILD_ASSETS_DIR}/[hash].js`;

/** Phosphor's SVG folders (assets/<weight>/), read by components/Icon.astro at build time. */
const iconsDir = fileURLToPath(new URL("../assets/", import.meta.resolve("@phosphor-icons/core")));

// File URLs, not path strings: Astro reads a string entrypoint as relative to the project root.
const pageUrl = (name) => new URL(`../pages/${name}`, import.meta.url);

/**
 * Pages Starlight does not render, then the project's own (pages/). `/` is the project's
 * pages/index.astro when there is one, else the home doc (docs/index.*), else a redirect to the first tab.
 */
function portalRoutes(portalConfig, projectPages = []) {
  const hasHome = portalConfig.docs.home || projectPages.some((page) => page.pattern === "/");
  return [
    ...(hasHome ? [] : [{ pattern: "/", entrypoint: pageUrl("first-tab-redirect.astro") }]),
    { pattern: "/catalog", entrypoint: pageUrl("catalog.astro") },
    // /docs goes to the first tab, unless docs/index.* is the page there (the project has its own home page)
    ...(portalConfig.docs.index
      ? []
      : [{ pattern: "/docs", entrypoint: pageUrl("first-tab-redirect.astro") }]),
    { pattern: "/apis/[...apiRoute]", entrypoint: pageUrl("api-reference.astro") },
    ...(portalConfig.auth
      ? [{ pattern: "/_rapidoc/[notice]", entrypoint: pageUrl("rapidoc-notice.astro") }]
      : []),
    // The 404 page: the portal's, unless the project has its own (pages/404.astro)
    ...(projectPages.some((page) => page.pattern === "/404")
      ? []
      : [{ pattern: "/404", entrypoint: pageUrl("not-found.astro") }]),
    ...projectPages.map(({ pattern, entrypoint }) => ({ pattern, entrypoint })),
  ];
}

/** The components and stylesheets of the areas a portal's CSS can restyle (docs/configuration/styling-areas.md) */
const AREA_STYLES = [
  "../components/PortalHeader.astro",
  "../components/PortalFooter.astro",
  "../components/PortalPageFrame.astro",
  "../components/PortalTwoColumnContent.astro",
  "../components/PortalSidebarTabs.astro",
  "../styles/portal-layout.css",
  "../styles/api-reference.css",
].map((file) => fileURLToPath(new URL(file, import.meta.url)));

// The theme CSS is a file in the workspace, not virtual: in dev, Astro writes a virtual CSS module's
// <style> under its URL id (/@id/__x00__…) and Vite's client adds a second copy under its raw id
// (\0…), after the theme.css files. A file has one id on both sides.
function virtualModulesPlugin(portalConfig, themeCssPath, projectDir, pages = []) {
  const modules = {
    [PROJECT_PAGES_MODULE]: `export default [${pages
      .map(
        ({ pattern, file }) =>
          `{ pattern: ${JSON.stringify(pattern)}, load: () => import(${JSON.stringify(file)}) }`,
      )
      .join(", ")}];`,
    [PROJECT_MODULE]: `export const projectDir = ${JSON.stringify(projectDir)};`,
    [CONFIG_MODULE]: `export default ${JSON.stringify(portalConfig)};`,
    [ICONS_MODULE]: `export const iconsDir = ${JSON.stringify(iconsDir)};`,
    [USER_CSS_MODULE]: [...AREA_STYLES, ...portalConfig.theme.css]
      .map((file) => `import ${JSON.stringify(file)};`)
      .join("\n"),
  };
  return {
    name: "rapidoc-portal:virtual-modules",
    resolveId(id) {
      if (id === THEME_CSS_MODULE) return themeCssPath;
      if (id in modules) return `\0${id}`;
    },
    load(id) {
      if (id.startsWith("\0") && id.slice(1) in modules) return modules[id.slice(1)];
    },
  };
}

/**
 * Folders the dev server may serve files from: the workspace, the folders of the `theme.css` files
 * (in the project, outside the workspace), and the real locations of its dependencies (npm workspace
 * packages are symlinks that resolve outside node_modules). A project with pages/ adds its own folder:
 * the styles and scripts of its pages and of what they import are served from there.
 */
function allowedServeDirs(workspace) {
  const dependencyRoot = fs.realpathSync(resolveDependencyRoot());
  const dirs = [
    workspace.root,
    ...workspace.config.theme.css.map((file) => path.dirname(file)),
    ...(workspace.pages?.length ? [workspace.projectDir] : []),
    dependencyRoot,
  ];
  for (const pkg of ["rapidoc", "@rapidoc/portal", "@astrojs/starlight", "astro"]) {
    const linked = path.join(dependencyRoot, pkg);
    if (fs.existsSync(linked)) dirs.push(fs.realpathSync(linked));
  }
  return [...new Set(dirs)];
}

/**
 * @param {object} options
 * @param {object} options.portalConfig - Normalized rapidoc.config.yaml
 * @param {string} options.themeCssPath - The workspace's portal theme CSS (createPortalWorkspace())
 * @param {string} options.projectDir - Folder of rapidoc.config.yaml
 * @param {object[]} [options.pages] - The project's own pages (listProjectPages())
 * @returns {import('astro').AstroIntegration}
 */
export function rapidocPortal({ portalConfig, themeCssPath, projectDir, pages = [] }) {
  return {
    name: "@rapidoc/portal",
    hooks: {
      "astro:config:setup": ({ command, config, injectRoute, updateConfig }) => {
        for (const route of portalRoutes(portalConfig, pages)) injectRoute(route);
        if (command === "dev" && pages.length > 0)
          injectRoute({ pattern: DEV_PAGES_ROUTE, entrypoint: pageUrl("dev-pages.json.js") });
        const plugins = [virtualModulesPlugin(portalConfig, themeCssPath, projectDir, pages)];
        if (command === "dev" && process.env[DEV_LINKS_ENV]) {
          const { links, problems } = parseDevLinks(process.env[DEV_LINKS_ENV]);
          for (const problem of problems)
            console.warn(`[rapidoc-portal] ${DEV_LINKS_ENV}: ${problem}; left out`);
          if (links.length) {
            console.log(
              `[rapidoc-portal] Links to ${links.map(({ from, to }) => `${from} go to ${to}`).join(", ")}`,
            );
            plugins.push(devLinksPlugin(links));
          }
        }
        updateConfig({ vite: { plugins } });
        // First, so `:::type` blocks become portal callouts before Starlight's asides plugin sees them.
        config.markdown.processor.options.mdastPlugins.unshift(calloutDirectives(iconsDir));
        if (portalConfig.site.basePath)
          config.markdown.processor.options.mdastPlugins.push(
            baseLinks(portalConfig.site.basePath),
          );
      },
    },
  };
}

/**
 * Inline Astro config for building or serving a portal from a temp workspace.
 *
 * @param {object} workspace - From createPortalWorkspace()
 * @param {object} [overrides] - Extra inline config (e.g. outDir, server)
 */
export function createAstroConfig(workspace, overrides = {}) {
  const { site, redirects } = workspace.config;
  return {
    root: workspace.root,
    configFile: false,
    // The origin of site.url; its path is `base`. Without `site`, pages get no canonical link and Starlight adds
    // no sitemap: what `noindex` wants, and all a portal without `site.url` can have (build-portal.js says so).
    site: site.url && !site.noindex ? new URL(site.url).origin : undefined,
    ...(site.basePath && { base: site.basePath }),
    // Route patterns (`from`) are relative to `base`; a redirect target is a link, so it gets the base.
    redirects: Object.fromEntries(
      redirects.map(({ from, to }) => [from, withBase(to, site.basePath)]),
    ),
    build: { format: "directory", assets: BUILD_ASSETS_DIR },
    // markdoc() renders .mdoc docs with the workspace's markdoc.config.mjs; it must come before Starlight.
    integrations: [
      markdoc({ allowHTML: true }),
      starlight(createStarlightOptions(workspace.config)),
      rapidocPortal({
        portalConfig: workspace.config,
        themeCssPath: workspace.themeCssPath,
        projectDir: workspace.projectDir,
        pages: workspace.pages,
      }),
    ],
    vite: {
      server: { fs: { allow: allowedServeDirs(workspace) } },
      // Starlight default-imports js-yaml 4; bundled, it resolves to Starlight's copy, not a hoisted js-yaml 5 (no default export).
      // Astro's cookie code lands in the prerender chunk and imports cookie 2 (`parseCookie`); left external, it resolves
      // from the project, where a hoisted cookie 0.x (express's) breaks the build. Bundled, it resolves to Astro's copy.
      resolve: { noExternal: ["js-yaml", "cookie"] },
      environments: {
        client: {
          build: {
            rolldownOptions: {
              output: { entryFileNames: hashedScriptName, chunkFileNames: hashedScriptName },
            },
          },
        },
      },
    },
    ...overrides,
  };
}
