/**
 * A docs page's source: its frontmatter and the text after it. The one reader for the search index and
 * the llms output (the docs sync edits frontmatter as text and has its own code for that).
 */

import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { docPageUrl } from "./doc-paths.js";

// The block must open on the first line and close on a line of its own; \r\n files included.
const FRONTMATTER = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

/**
 * @param {string} source - File contents
 * @returns {{ data: object, body: string }} data: the frontmatter ({} without one, or when it can't be
 *   read); body: the source after it
 */
export function splitFrontmatter(source = "") {
  const match = FRONTMATTER.exec(source);
  if (!match) return { data: {}, body: source };
  let data = {};
  try {
    const parsed = YAML.parse(match[1]);
    if (parsed && typeof parsed === "object") data = parsed;
  } catch {
    // Unreadable frontmatter: the page is indexed with the title its caller falls back to.
  }
  return { data, body: source.slice(match[0].length) };
}

/**
 * The address of a docs page, from its path and its own `slug`.
 *
 * @param {string} file - Absolute path of the page
 * @param {{ fullPath: string, home?: boolean }} docs - The config's `docs`
 */
export function docFileUrl(file, docs) {
  const { slug } = splitFrontmatter(fs.readFileSync(file, "utf8")).data;
  return docPageUrl(path.relative(docs.fullPath, file), { home: docs.home !== false, slug });
}

/** Applies `transform` to the parts of a page outside fenced code blocks. */
export function outsideCodeFences(content, transform) {
  const segments = [];
  let current = { code: false, lines: [] };
  let fence = null;
  for (const line of content.split("\n")) {
    const marker = line.match(/^[ \t]*(`{3,}|~{3,})/)?.[1];
    if (!fence && marker) {
      segments.push(current);
      current = { code: true, lines: [line] };
      fence = marker;
    } else if (fence) {
      current.lines.push(line);
      const closes =
        marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker;
      if (closes) {
        segments.push(current);
        current = { code: false, lines: [] };
        fence = null;
      }
    } else {
      current.lines.push(line);
    }
  }
  segments.push(current);
  return segments
    .filter((segment) => segment.lines.length)
    .map(({ code, lines }) => (code ? lines.join("\n") : transform(lines.join("\n"))))
    .join("\n");
}

/**
 * The attributes of a Markdoc tag and of a JSX element, as parts of a regular expression: a quoted value can hold
 * the characters that end a tag (`title="Save 50%"`, `type="Map<string, number>"`).
 */
export const MARKDOC_ATTRS = String.raw`(?:"[^"]*"|'[^']*'|[^"'%])*?`;
export const JSX_ATTRS = String.raw`(?:"[^"]*"|'[^']*'|\{[^}]*\}|[^"'{>])*?`;

/** `{% partial file="../_partials/key.mdoc" /%}`; the second group is the file. Inline code is matched too, to leave it alone. */
const PARTIAL_TAG = new RegExp(
  String.raw`(\x60+)[^\n]*?\1|\{%\s*partial\s${MARKDOC_ATTRS}\bfile\s*=\s*"([^"]+)"${MARKDOC_ATTRS}%\}`,
  "g",
);

/** Replaces the partial tags of a page, outside code: `replace` gets the tag and its file. */
export function replacePartialTags(source, replace) {
  return outsideCodeFences(source, (part) =>
    part.replace(PARTIAL_TAG, (match, _code, file) => (file ? replace(match, file) : match)),
  );
}

/**
 * A docs page's source for the search index and the llms output: as written, with the text of the
 * partials it includes in place of their tags, as on the rendered page. A partial that can't be read keeps
 * its tag: rendering the page reports it.
 *
 * @param {string} file - Absolute path of the page
 */
export function readDocSource(file) {
  const source = fs.readFileSync(file, "utf8");
  return path.extname(file).toLowerCase() === ".mdoc"
    ? expandPartials(source, file, [file])
    : source;
}

function expandPartials(source, file, including) {
  return replacePartialTags(source, (tag, target) => {
    const partial = path.resolve(path.dirname(file), target);
    // Rendering would never end
    if (including.includes(partial))
      throw new Error(`${partial} includes itself with a partial tag (from ${file})`);
    if (!fs.existsSync(partial)) return tag;
    const { body } = splitFrontmatter(fs.readFileSync(partial, "utf8"));
    return expandPartials(body, partial, [...including, partial]).trim();
  });
}
