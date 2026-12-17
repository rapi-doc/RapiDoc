// The build minifies the HTML in every html`` template (@lit-labs/rollup-plugin-minify-html-literals, in
// packages/rapidoc/vite.config.mjs), and its whitespace collapsing removes whitespace at the start and end of
// a template entirely. A template that is put beside text therefore loses its edge space in rapidoc-min.js
// (`int64🆁` for `int64 🆁`), while the unminified build and @rapidoc/prerender keep it. Such a space is
// written as &nbsp;, which the minifier keeps, or moved into the middle of the parent template.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const srcDir = fileURLToPath(new URL("../../packages/rapidoc/src", import.meta.url));
const require = createRequire(path.join(srcDir, "../package.json"));
const pluginDir = path.dirname(require.resolve("@lit-labs/rollup-plugin-minify-html-literals"));
const { parseLiterals } = await import(path.join(pluginDir, "lib/parse-literals.js"));
const { defaultStrategy, defaultMinifyOptions } = await import(
  path.join(pluginDir, "lib/strategy.js")
);
const { defaultShouldMinify } = await import(path.join(pluginDir, "lib/minify-html-literals.js"));

const PLACEHOLDER = "@TEMPLATE_EXPRESSION();";
// Elements that sit in a line of text; whitespace beside them renders as a space
const INLINE = new Set([
  "span",
  "code",
  "b",
  "strong",
  "em",
  "i",
  "small",
  "kbd",
  "abbr",
  "mark",
  "sup",
  "sub",
  "svg",
]);

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(p);
    return /\.(js|ts)$/.test(e.name) ? [p] : [];
  });
}

/** What the removed whitespace touched on one side: text, an inline element, or something else. */
function neighbour(html, side) {
  if (side === "after") {
    if (html.startsWith(PLACEHOLDER)) return "expression";
    const tag = html.match(/^<([a-zA-Z][\w-]*)/);
    if (tag) return INLINE.has(tag[1].toLowerCase()) ? "inline" : "other";
    return html.startsWith("<") ? "other" : "text";
  }
  if (html.endsWith(PLACEHOLDER)) return "expression";
  const tag = html.match(/<\/([a-zA-Z][\w-]*)>$/);
  if (tag) return INLINE.has(tag[1].toLowerCase()) ? "inline" : "other";
  return html.endsWith(">") ? "other" : "text";
}

/** Spaces the minifier removes at a template's edge, next to text or an inline element. */
async function lostEdgeSpaces(file) {
  const source = fs.readFileSync(file, "utf8");
  const found = [];
  for (const template of parseLiterals(source, { fileName: file })) {
    if (!defaultShouldMinify(template)) continue;
    const html = template.parts.map((p) => p.text).join(PLACEHOLDER);
    // conservativeCollapse keeps one space wherever there was whitespace, so the two outputs differ
    // only by the spaces the build removes
    const minified = await defaultStrategy.minifyHTML(html, { ...defaultMinifyOptions });
    const kept = await defaultStrategy.minifyHTML(html, {
      ...defaultMinifyOptions,
      conservativeCollapse: true,
    });
    const line = source.slice(0, template.parts[0].start).split("\n").length;
    let j = 0;
    for (let i = 0; i < kept.length; i++) {
      if (kept[i] === minified[j]) {
        j++;
        continue;
      }
      const atStart = i === 0;
      const atEnd = i === kept.length - 1;
      const touched = atStart
        ? neighbour(kept.slice(1), "after")
        : atEnd
          ? neighbour(kept.slice(0, -1), "before")
          : null;
      if (touched === "text" || touched === "inline") {
        const context = atStart ? kept.slice(0, 40) : kept.slice(-40);
        found.push(
          `${path.relative(srcDir, file)}:${line} (${atStart ? "start" : "end"}) ${JSON.stringify(context)}`,
        );
      }
    }
  }
  return found;
}

describe("html templates and the build's HTML minifier", () => {
  it("no template starts or ends with a space beside text or an inline element", async () => {
    const found = [];
    for (const file of sourceFiles(srcDir)) found.push(...(await lostEdgeSpaces(file)));
    assert.deepEqual(found, [], "use &nbsp; or move the space into the parent template");
  });
});
