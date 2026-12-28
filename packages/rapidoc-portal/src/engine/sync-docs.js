/**
 * Copies a portal project's docs/ folder into the Starlight content folder of the temp
 * workspace, normalizing each Markdown/MDX/Markdoc file so Starlight accepts it.
 *
 * Docs are served under /docs/ (content folder `docs/`), except docs/index.{md,mdx,markdoc}: that is the
 * site's home page (content folder root, served at /).
 *
 * syncDocs() is idempotent: it only writes files whose content changed and removes files
 * whose source is gone, so the dev server can call it again on every docs change.
 */

import fs from "node:fs";
import path from "node:path";
import {
  DOC_EXTENSIONS,
  hasDocExtension,
  isDocFile,
  isHomeDocFile,
  isPartial,
} from "../config/doc-paths.js";
import { outsideCodeFences, PARTIAL_TAG, readDocSource } from "../config/doc-source.js";

export { DOC_EXTENSIONS };

/** The home page doc (docs/index.*), or null. */
export function findHomeDoc(docsDir) {
  if (!fs.existsSync(docsDir)) return null;
  const name = fs.readdirSync(docsDir).find((file) => isHomeDocFile(file));
  return name ? path.join(docsDir, name) : null;
}

/** Adds `key: value` (value as YAML) to the frontmatter unless the page sets the key itself. */
function addFrontmatterField(content, key, value) {
  if (!content.startsWith("---")) return content;
  const end = content.indexOf("\n---", 3);
  if (end === -1 || new RegExp(`(^|\\n)${key}:`).test(content.slice(3, end))) return content;
  return `---\n${key}: ${value}${content.slice(3)}`;
}

/** Components that may be used in MDX without an explicit import; imports are injected. */
const AUTO_IMPORTED_COMPONENTS = [
  "Button",
  "Link",
  "Trademark",
  "SpaceWarning",
  "OpenPlaygroundButton",
  "Callout",
  "Card",
  "CardHeader",
  "CardTitle",
  "CardDescription",
  "CardContent",
  "CardFooter",
  "Steps",
  "Tabs",
  "TabItem",
  "Badge",
];

/**
 * Ensures markdown/mdx content has a valid frontmatter title for Starlight's schema.
 */
function normalizeDocFrontmatter(rawContent, fileName = "") {
  let content = rawContent;
  const hasFrontmatter = content.startsWith("---");

  let sidebarLabel = "";

  if (hasFrontmatter) {
    const endMatch = content.indexOf("---", 3);
    if (endMatch !== -1) {
      const frontmatterEndIndex = endMatch + 3;
      const frontmatterText = content.slice(3, endMatch);
      const titleMatch = frontmatterText.match(/(?:^|\n)title:\s*["']?([^"'\n]+)["']?/);
      if (titleMatch) {
        // A frontmatter title is plain text, kept as written: Starlight escapes it, so a tag name
        // such as `Pairing with <rapi-doc>` shows as written. Tags are ignored only to match it
        // against a duplicate # Heading in the body.
        const titleText = titleMatch[1].replace(/<[^>]+>/g, "").trim();
        // Strip duplicate # Heading in the body if it matches the title
        const bodyContent = content.slice(frontmatterEndIndex);
        const dupHeadingMatch = bodyContent.match(/(?:^|\n)#\s+([^\n#]+)/);
        if (dupHeadingMatch) {
          const bodyHeadingText = dupHeadingMatch[1]
            .trim()
            .replace(/<[^>]+>/g, "")
            .trim();
          if (bodyHeadingText.toLowerCase() === titleText.toLowerCase()) {
            const bodyHeadingIdx = bodyContent.indexOf(dupHeadingMatch[0]);
            const newBody =
              bodyContent.slice(0, bodyHeadingIdx) +
              bodyContent.slice(bodyHeadingIdx + dupHeadingMatch[0].length);
            content = content.slice(0, frontmatterEndIndex) + newBody;
          }
        }
        return content; // Already has title
      }
      const labelMatch = frontmatterText.match(/(?:^|\n)sidebar_label:\s*["']?([^"'\n]+)["']?/);
      if (labelMatch) {
        sidebarLabel = labelMatch[1].trim();
      }
    }
  }

  // Extract first markdown # Heading
  let title;
  const headingMatch = content.match(/(?:^|\n)#\s+([^\n#]+)/);
  if (headingMatch) {
    title = headingMatch[1].trim();
    // Strip the # Heading line from the body so Starlight's page title doesn't duplicate it
    const headingIndex = content.indexOf(headingMatch[0]);
    if (headingIndex !== -1) {
      content =
        content.slice(0, headingIndex) + content.slice(headingIndex + headingMatch[0].length);
    }
  } else if (sidebarLabel) {
    title = sidebarLabel;
  } else {
    title = path.basename(fileName, path.extname(fileName)).replace(/[-_]/g, " ");
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  // Strip HTML / JSX tags from title
  title = title.replace(/<[^>]+>/g, "").trim();
  // Escape quotes in title
  const safeTitle = title.replace(/"/g, '\\"');

  if (hasFrontmatter) {
    // Insert title right after the opening ---
    return `---\ntitle: "${safeTitle}"\n${content.slice(4)}`;
  } else {
    // Prepend frontmatter
    return `---\ntitle: "${safeTitle}"\n---\n\n${content.trimStart()}`;
  }
}

/**
 * Rewrites Zudoku-specific imports and tags to their @rapidoc/portal equivalents.
 */
function rewriteZudokuSyntax(content) {
  return content
    .replace(/from\s+["']zudoku\/ui\/[^"']+["']/g, 'from "@rapidoc/portal/components"')
    .replace(/<Stepper\b[^>]*>/g, "<Steps>")
    .replace(/<\/Stepper>/g, "</Steps>");
}

/**
 * Adds an import from @rapidoc/portal/components for every auto-imported component used but not imported.
 */
function injectComponentImports(content) {
  const importedNames = new Set();
  for (const match of content.matchAll(/import\s*\{([^}]+)\}\s*from/g)) {
    match[1].split(",").forEach((item) => {
      const name = item
        .trim()
        .split(/\s+as\s+/)[0]
        .trim();
      if (name) importedNames.add(name);
    });
  }

  const neededImports = AUTO_IMPORTED_COMPONENTS.filter(
    (comp) => new RegExp(`<${comp}\\b`).test(content) && !importedNames.has(comp),
  );
  if (neededImports.length === 0) return content;

  const importStmt = `import { ${neededImports.join(", ")} } from "@rapidoc/portal/components";\n\n`;
  if (content.startsWith("---")) {
    const endFm = content.indexOf("---", 3);
    if (endFm !== -1) {
      return (
        content.slice(0, endFm + 3) + "\n\n" + importStmt + content.slice(endFm + 3).trimStart()
      );
    }
  }
  return importStmt + content;
}

/** Components of UI frameworks the portal has no renderer for. */
const FRAMEWORK_COMPONENT = /\.(jsx|tsx|vue|svelte)$/i;

/** An `import`/`export … from` statement with a relative path, at the start of a line. */
const RELATIVE_IMPORT =
  /^([ \t]*(?:import|export)\b(?:[^'"`;]*?\bfrom)?[ \t]*)(['"])(\.\.?\/[^'"\n]+)\2/gm;

/**
 * Where a file of the project's docs/ lands in the content folder: under docs/, except docs/index.* when
 * it is the home page (`home`), which goes to the folder's root.
 */
function contentRelPath(relPath, home = true) {
  return home && isHomeDocFile(relPath) ? relPath : path.join("docs", relPath);
}

const toImportPath = (filePath) => filePath.split(path.sep).join("/");

/**
 * Keeps an MDX page's relative imports working from the content folder, where the page is copied to.
 * Files inside docs/ are copied too, so their imports point at the copies (an imported .mdx is then
 * normalized like any page); files outside docs/ (`../components/Hello.astro`) are imported from the
 * project by absolute path. React, Vue and Svelte components stop the build: the portal renders
 * Astro components only.
 *
 * @param {string} content
 * @param {{ srcDir: string, relPath: string, home?: boolean }} source - The project's docs/ folder, the
 *   page's path in it, and whether docs/index.* is the home page (default true)
 */
export function rewriteRelativeImports(content, { srcDir, relPath, home = true }) {
  const pageDir = path.dirname(path.join(srcDir, relPath));
  const destDir = path.dirname(contentRelPath(relPath, home));
  return outsideCodeFences(content, (part) =>
    part.replace(RELATIVE_IMPORT, (statement, head, quote, specifier) => {
      const target = path.resolve(pageDir, specifier);
      if (FRAMEWORK_COMPONENT.test(specifier)) {
        throw new Error(
          `docs/${toImportPath(relPath)} imports "${specifier}": React, Vue and Svelte components are not supported. Write it as an Astro component (.astro) instead.`,
        );
      }
      const targetRel = path.relative(srcDir, target);
      const insideDocs = !targetRel.startsWith("..") && !path.isAbsolute(targetRel);
      let rewritten;
      if (insideDocs) {
        const relative = toImportPath(path.relative(destDir, contentRelPath(targetRel, home)));
        rewritten = relative.startsWith(".") ? relative : `./${relative}`;
      } else {
        rewritten = toImportPath(target);
      }
      return `${head}${quote}${rewritten}${quote}`;
    }),
  );
}

/**
 * The home page is copied to the content folder's root, its partials to docs/ under it: points the
 * page's partial tags there. Other pages keep their place among the partials.
 */
function rewriteHomePartials(content) {
  return outsideCodeFences(content, (part) =>
    part.replace(PARTIAL_TAG, (tag, file) =>
      file.startsWith("/") ? tag : tag.replace(file, `./${path.posix.join("docs", file)}`),
    ),
  );
}

/**
 * Turns a raw doc file into content Starlight accepts. Markdoc has no imports, so only MDX and
 * Markdown get component imports. A partial is no page: it gets no title and keeps its headings.
 */
export function normalizeDocContent(rawContent, fileName = "", { partial = false } = {}) {
  const content = partial ? rawContent : normalizeDocFrontmatter(rawContent, fileName);
  // Only MDX has components and imports: in the other formats, an import would be text on the page.
  if (path.extname(fileName).toLowerCase() !== ".mdx") return content;
  return injectComponentImports(rewriteZudokuSyntax(content));
}

/**
 * Stops at files with the extension Markdoc pages had before 3.0, which would silently lose their page.
 */
function rejectOldExtension(relPaths, docsDir) {
  const old = relPaths.filter((relPath) => /\.markdoc$/i.test(relPath)).sort();
  if (old.length === 0) return;
  const renames = old.map((relPath) => {
    const from = `${path.basename(docsDir)}/${toImportPath(relPath)}`;
    return `  ${from} -> ${from.replace(/\.markdoc$/i, ".mdoc")}`;
  });
  throw new Error(
    `Markdoc pages end in .mdoc since RapiDoc Portal 3.0. Rename (page addresses stay the same):\n${renames.join("\n")}`,
  );
}

/**
 * Lists every docs page (absolute paths) under a directory; partials are not pages.
 */
export function listDocFiles(dir) {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    const file = path.join(entry.parentPath, entry.name);
    if (entry.isFile() && isDocFile(path.relative(dir, file))) files.push(file);
  }
  return files;
}

/**
 * Computes the files the workspace should contain: relative path -> content (string or Buffer).
 * When both `x.md` and `x.mdx` exist, only the .mdx is kept to avoid duplicate Starlight slugs.
 */
function collectDesiredDocs(srcDir, { editUrl, home = true, lastUpdated } = {}) {
  const desired = new Map();
  if (!fs.existsSync(srcDir)) return desired;
  const entries = fs
    .readdirSync(srcDir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile());
  rejectOldExtension(
    entries.map((entry) => path.relative(srcDir, path.join(entry.parentPath, entry.name))),
    srcDir,
  );
  for (const entry of entries) {
    const srcPath = path.join(entry.parentPath, entry.name);
    const relPath = path.relative(srcDir, srcPath);
    const ext = path.extname(entry.name).toLowerCase();

    if (
      ext === ".md" &&
      fs.existsSync(path.join(entry.parentPath, `${path.parse(entry.name).name}.mdx`))
    )
      continue;

    const destRel = contentRelPath(relPath, home);
    if (hasDocExtension(entry.name)) {
      const partial = isPartial(relPath);
      // Throws when a partial includes itself: rendering such a page would never end
      if (ext === ".mdoc" && !partial) readDocSource(srcPath);
      let content = normalizeDocContent(fs.readFileSync(srcPath, "utf8"), entry.name, { partial });
      if (ext === ".mdx") content = rewriteRelativeImports(content, { srcDir, relPath, home });
      if (ext === ".mdoc" && destRel === relPath) content = rewriteHomePartials(content);
      if (editUrl && !partial)
        content = addFrontmatterField(
          content,
          "editUrl",
          JSON.stringify(`${editUrl.replace(/\/?$/, "/")}${toImportPath(relPath)}`),
        );
      const date = lastUpdated?.get(toImportPath(relPath));
      if (date && !partial) content = addFrontmatterField(content, "lastUpdated", date);
      desired.set(destRel, content);
    } else if (entry.name !== ".DS_Store") {
      desired.set(destRel, fs.readFileSync(srcPath));
    }
  }
  return desired;
}

function sameContent(destPath, content) {
  if (!fs.existsSync(destPath)) return false;
  const current = fs.readFileSync(destPath);
  return Buffer.isBuffer(content) ? current.equals(content) : current.toString("utf8") === content;
}

/**
 * Mirrors srcDir (the project's docs/) into destDir (the workspace's Starlight content folder).
 * Returns the number of files written or removed.
 *
 * @param {string} srcDir
 * @param {string} destDir
 * @param {{ editUrl?: string | null, home?: boolean, lastUpdated?: Map<string, string> | null }} [options] -
 *   editUrl: base URL of srcDir in the repository; lastUpdated: path in srcDir → ISO date (last-updated.js);
 *   home: docs/index.* is the home page (default true), else the page at /docs
 */
export function syncDocs(srcDir, destDir, options = {}) {
  const desired = collectDesiredDocs(srcDir, options);
  let changes = 0;

  for (const [relPath, content] of desired) {
    const destPath = path.join(destDir, relPath);
    if (sameContent(destPath, content)) continue;
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, content);
    changes++;
  }

  if (fs.existsSync(destDir)) {
    for (const entry of fs.readdirSync(destDir, { withFileTypes: true, recursive: true })) {
      if (!entry.isFile()) continue;
      const destPath = path.join(entry.parentPath, entry.name);
      if (!desired.has(path.relative(destDir, destPath))) {
        fs.rmSync(destPath, { force: true });
        changes++;
      }
    }
  }

  return changes;
}
