/**
 * Broken links (`docs.brokenLinks` in the config): after a build, every link of the guides and the project's
 * own pages that leads to this portal must lead to a page or file of the output, and one with a `#heading`
 * to a heading of that guide. Read from the HTML the build wrote, so links from Markdown, MDX, Markdoc, a
 * partial and the config (header, footer) are all checked the same way.
 *
 * Not checked: other sites; what only `rapidoc serve` answers (/_rapidoc, /mcp); `#` parts of API pages and
 * of the project's own pages, which can be drawn in the browser; and links in the API pages, which come from
 * the specs. HTML files of public/, such as generated SDK docs, are not checked either.
 */

import fs from "node:fs";
import path from "node:path";
import { docPageUrl } from "../config/doc-paths.js";
import { listDocFiles } from "./sync-docs.js";

const NOT_TEXT = /<!--[\s\S]*?-->|<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi;
/** Matched one after another, so a tag in an attribute (the code a copy button holds) is not taken for one. */
const TAG = /<[a-z][^\s>]*\s(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
/** Raw HTML in a guide is written as typed, so a value can have no quotes. */
const ATTRIBUTE = /\s([^\s=>"'/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
const ANOTHER_SITE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const SERVER_ROUTE = /^\/(?:_rapidoc|mcp)(?:\/|$)/;
/** Pages whose links are not checked: the API pages, and the server's */
const SKIPPED_PAGE = /^\/(?:apis|_rapidoc)\//;

const unescape = (text) =>
  text
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, code) =>
      String.fromCodePoint(parseInt(code, hex ? 16 : 10)),
    )
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

/** The values of the attributes with one of these names in a tag. */
const valuesOf = (tag, ...names) =>
  [...tag.matchAll(ATTRIBUTE)]
    .filter(([, name]) => names.includes(name.toLowerCase()))
    .map(([, , double, single, bare]) => unescape(double ?? single ?? bare));

function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** `docs/a/index.html` → `/docs/a/`; `404.html` → `/404.html`. */
const urlOfFile = (relPath) =>
  `/${relPath.split(path.sep).join("/")}`.replace(/(^|\/)index\.html$/, "$1");

/**
 * @param {string} outDir - The build's output, before it is split by the access rules
 * @param {object} config - Normalized config
 * @param {string} [publicDir] - The project's public/ folder
 * @returns {Array<{ href: string, reason: "page" | "heading", pages: string[] }>} each broken link once,
 *   with the pages it is on: a guide as its file (`docs/a.md`), another page as its address
 */
export function findBrokenLinks(outDir, config, publicDir) {
  const base = config.site.basePath || "";
  const guides = new Map(
    listDocFiles(config.docs.fullPath).map((file) => {
      const relPath = path.relative(config.docs.fullPath, file);
      return [
        docPageUrl(relPath, { home: config.docs.home !== false }),
        `${path.basename(config.docs.fullPath)}/${relPath.split(path.sep).join("/")}`,
      ];
    }),
  );

  const isFile = (relPath) =>
    fs.statSync(path.join(outDir, relPath), { throwIfNoEntry: false })?.isFile() ?? false;
  const known = new Map();
  /** The file an address is served from, or undefined. */
  const fileOf = (pathname) => {
    if (!known.has(pathname)) {
      const relPath = pathname.replace(/^\/+|\/+$/g, "");
      known.set(
        pathname,
        [relPath, path.join(relPath, "index.html"), `${relPath}.html`].find(isFile),
      );
    }
    return known.get(pathname);
  };
  const ids = new Map();
  const idsOf = (relPath) => {
    if (!ids.has(relPath)) {
      const html = fs.readFileSync(path.join(outDir, relPath), "utf8").replace(NOT_TEXT, "");
      ids.set(
        relPath,
        new Set([...html.matchAll(TAG)].flatMap(([tag]) => valuesOf(tag, "id", "name"))),
      );
    }
    return ids.get(relPath);
  };

  /** Why a link is broken, or null. `pageUrl` is the address of the page it is on, without the base. */
  const problemOf = (href, pageUrl) => {
    if (!href || ANOTHER_SITE.test(href)) return null;
    const url = URL.parse(href, `http://portal${base}${pageUrl}`);
    if (!url) return "page";
    let pathname = decode(url.pathname);
    if (base) {
      // A path outside the portal's own is another site on the same host
      if (pathname !== base && !pathname.startsWith(`${base}/`)) return null;
      pathname = pathname.slice(base.length) || "/";
    }
    if (SERVER_ROUTE.test(pathname)) return null;
    const file = fileOf(pathname);
    if (!file) return "page";
    // `#heading:~:text=…` also marks a text on the page
    const heading = decode(url.hash.slice(1).split(":~:")[0]);
    if (!heading || heading === "top") return null;
    if (!guides.has(urlOfFile(file))) return null;
    return idsOf(file).has(heading) ? null : "heading";
  };

  const broken = new Map();
  const files = fs
    .readdirSync(outDir, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".html"))
    .sort();
  for (const file of files) {
    const pageUrl = urlOfFile(file);
    if (SKIPPED_PAGE.test(pageUrl)) continue;
    if (publicDir && fs.existsSync(path.join(publicDir, file))) continue;
    const html = fs.readFileSync(path.join(outDir, file), "utf8").replace(NOT_TEXT, "");
    const hrefs = [...html.matchAll(TAG)]
      .filter(([tag]) => /^<a\s/i.test(tag))
      .flatMap(([tag]) => valuesOf(tag, "href").slice(0, 1));
    for (const href of new Set(hrefs.map((value) => value.trim()))) {
      const reason = problemOf(href, pageUrl);
      if (!reason) continue;
      if (!broken.has(href)) broken.set(href, { href, reason, pages: [] });
      broken.get(href).pages.push(guides.get(pageUrl) || pageUrl);
    }
  }
  return [...broken.values()];
}

/** The broken links as lines of text, a link on many pages (a header or footer link) as one line. */
export function describeBrokenLinks(links) {
  return links
    .map(({ href, reason, pages }) => {
      const more = pages.length - 1;
      const where = `${pages[0]}${more ? ` and ${more} more page${more > 1 ? "s" : ""}` : ""}`;
      return `  ${where}: ${href} (${reason === "page" ? "no such page" : "no such heading"})`;
    })
    .join("\n");
}
