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
import { toPosix } from "../config/doc-paths.js";
import { docFileUrl } from "../config/doc-source.js";
import { listDocFiles } from "./sync-docs.js";

/**
 * A comment, a script (group 1, or another element whose content is no part of the page) or a tag. Matched one after
 * another, so what an attribute holds, such as the code of a copy button, is not taken for one.
 */
const TOKEN =
  /<!--[\s\S]*?-->|<(script|style|template)(?=[\s>])(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<[a-z][^\s>]*\s(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
/** Raw HTML in a guide is written as typed, so a value can have no quotes. */
const ATTRIBUTE = /([^\s=>"'/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
const ANOTHER_SITE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const SERVER_ROUTE = /^\/(?:_rapidoc|mcp)(?:\/|$)/;
/** Pages whose links are not checked: the API pages, and the server's */
const SKIPPED_PAGE = /^\/(?:apis|_rapidoc)\//;

const unescape = (text) =>
  text
    .replace(/&#(x?)([0-9a-f]+);/gi, (entity, hex, digits) => {
      const code = parseInt(digits, hex ? 16 : 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    })
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

/** The tags with attributes of a page, without those in comments, scripts, styles and templates */
const tagsOf = (html) =>
  [...html.matchAll(TOKEN)]
    .filter(([token, element]) => !element && !token.startsWith("<!--"))
    .map(([token]) => token);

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
const urlOfFile = (relPath) => `/${toPosix(relPath)}`.replace(/(^|\/)index\.html$/, "$1");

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
        docFileUrl(file, config.docs),
        `${path.basename(config.docs.fullPath)}/${toPosix(relPath)}`,
      ];
    }),
  );

  const isFile = (relPath) => {
    try {
      return fs.statSync(path.join(outDir, relPath)).isFile();
    } catch {
      return false; // not there, or no possible file name (too long, a null character)
    }
  };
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
      const html = fs.readFileSync(path.join(outDir, relPath), "utf8");
      ids.set(relPath, new Set(tagsOf(html).flatMap((tag) => valuesOf(tag, "id", "name"))));
    }
    return ids.get(relPath);
  };

  /** Why a link is broken, or null. `from` is the full address it is relative to. */
  const problemOf = (href, from) => {
    if (!href || ANOTHER_SITE.test(href)) return null;
    const url = URL.parse(href, from);
    if (!url) return "page";
    if (url.host !== "portal") return null;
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
    const tags = tagsOf(fs.readFileSync(path.join(outDir, file), "utf8"));
    const hrefsOf = (name) =>
      tags
        .filter((tag) => new RegExp(`^<${name}\\s`, "i").test(tag))
        .flatMap((tag) => valuesOf(tag, "href").slice(0, 1));
    const address = `http://portal${base}${pageUrl}`;
    // A page of the project's own can have a <base>
    const from = URL.parse(hrefsOf("base")[0] ?? "", address)?.href ?? address;
    for (const href of new Set(hrefsOf("a").map((value) => value.trim()))) {
      const reason = problemOf(href, from);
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
