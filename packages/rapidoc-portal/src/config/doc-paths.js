/**
 * Docs files and their pages: which files of docs/ are pages, and the address each gets. The one place
 * for these rules; the config (navigation), the docs sync, the search index and the llms output use it.
 *
 *   quickstart.md          /docs/quickstart/
 *   guides/index.mdx       /docs/guides/         a folder's index page is the folder's page
 *   index.mdoc             /                     the home page, or /docs/ when the project has its own
 *                                                (pages/index.astro: `docs.home` is false)
 *   _partials/key.mdoc     no page               a file or folder whose name starts with _ is content for
 *                                                other pages to include
 */

import path from "node:path";
import { slug as slugify } from "github-slugger";

/** What a docs page can be written in. */
export const DOC_EXTENSIONS = [".md", ".mdx", ".mdoc"];

const DOC_EXTENSION = /\.(md|mdx|mdoc)$/i;
const HOME_DOC = /^index\.(md|mdx|mdoc)$/i;

/** A file path with `/`, on Windows too. */
export const toPosix = (filePath) => filePath.split(path.sep).join("/");

/** A Markdown, MDX or Markdoc file: a page, or a partial that pages include. */
export function hasDocExtension(fileName) {
  return DOC_EXTENSIONS.includes(path.extname(fileName).toLowerCase());
}

/** A file in, or named as, something that starts with `_`: not a page. */
export function isPartial(relPath) {
  return toPosix(relPath)
    .split("/")
    .some((segment) => segment.startsWith("_"));
}

/** Whether a file is a page, from its path in docs/. */
export function isDocFile(relPath) {
  return hasDocExtension(relPath) && !isPartial(relPath);
}

/** docs/index.*: the file at the root of docs/, not a folder's index page. */
export function isHomeDocFile(relPath) {
  return HOME_DOC.test(toPosix(relPath));
}

/**
 * A page's slug from its path in docs/ or from a slug as written in the config:
 * `guides/first-shipment.md` and `/guides/first-shipment/` → `guides/first-shipment`;
 * `guides/index.md` → `guides`; `index.md` → ``.
 */
export function docSlug(relPathOrSlug) {
  return toPosix(relPathOrSlug)
    .replace(/^\/+|\/+$/g, "")
    .replace(DOC_EXTENSION, "")
    .replace(/(^|\/)index$/, "");
}

/**
 * The slug Astro gives a file or folder of docs/ from its path: each part in lower case, with `-` for spaces and
 * without dots. `Quick Start.md` → `quick-start`; `release-1.2.md` → `release-12`.
 */
export function fileSlug(relPath) {
  return toPosix(relPath)
    .replace(DOC_EXTENSION, "")
    .split("/")
    .map((segment) => slugify(segment))
    .join("/")
    .replace(/(^|\/)index$/, "");
}

/** `guides` → `/docs/guides/`; `` → `/docs/`. */
export function docUrl(slug) {
  return slug ? `/docs/${slug}/` : "/docs/";
}

/**
 * The address of a file of docs/.
 *
 * @param {string} relPath - The file's path in docs/
 * @param {{ home?: boolean, slug?: string }} [options] - home: docs/index.* is the home page (default true), else
 *   /docs/; slug: the page's own `slug` (frontmatter), its whole address
 */
export function docPageUrl(relPath, { home = true, slug } = {}) {
  if (slug) return `/${String(slug).replace(/^\/+|\/+$/g, "")}/`;
  return home && isHomeDocFile(relPath) ? "/" : docUrl(fileSlug(relPath));
}
