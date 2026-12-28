import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileTreeIcon, withPhosphorIcons } from "../src/components/file-tree-icons.js";

const NAMES = {
  "docs/": "folder",
  "index.mdoc": "file-text",
  "README.md": "file-text",
  LICENSE: "file-text",
  "api.yaml": "file-code",
  "package.json": "file-code",
  "rapidoc.config.yaml": "gear-six",
  ".env": "gear-six",
  ".prettierrc": "gear-six",
  ".gitignore": "git-branch",
  "package-lock.json": "file-lock",
  "logo.svg": "file-image",
  "docs.zip": "file-zip",
  Dockerfile: "file",
};

test("fileTreeIcon picks an icon by name, and Phosphor has every one", () => {
  const regular = path.dirname(
    createRequire(import.meta.url).resolve("@phosphor-icons/core/regular/file.svg"),
  );
  for (const [name, icon] of Object.entries(NAMES)) {
    assert.equal(fileTreeIcon(name), icon, name);
    assert.ok(existsSync(path.join(regular, `${icon}.svg`)), icon);
  }
});

test("withPhosphorIcons replaces Starlight's icons and nothing else", () => {
  const svg = '<svg width="16" class="tree-icon" viewBox="0 0 24 24"><path d="M1"></path></svg>';
  const html =
    `<ul><li class="directory"><details open><summary><span class="tree-entry"><span class=""><span><span class="sr-only">Directory</span>${svg}</span>docs</span></span></summary>` +
    `<ul><li class="file"><span class="tree-entry"><span class="highlight"><span>${svg}</span><strong>index.md</strong></span> <span class="comment">home, not logo.png</span></span></li>` +
    `<li class="file empty"><span class="tree-entry"><span class="">…</span></span></li></ul></details></li></ul>`;
  const result = withPhosphorIcons(html, (icon) => `<i>${icon}</i>`);
  assert.deepEqual(
    [...result.matchAll(/<i>(.*?)<\/i>/g)].map((match) => match[1]),
    ["folder", "file-text", "dots-three"],
  );
  assert.ok(result.includes('<span class="sr-only">…</span>'), "the dots can still be read out");
  assert.equal(
    result
      .replace(/<span class="sr-only">…<\/span><svg.*?<\/svg>/, "…")
      .replace(/<svg.*?<\/svg>/g, svg),
    html,
  );
});
