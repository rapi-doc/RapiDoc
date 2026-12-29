import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import * as shim from "../../packages/rapidoc/src/utils/yaml-shim.js";

const root = path.resolve(import.meta.dirname, "../..");
const require = createRequire(path.join(root, "packages/rapidoc/package.json"));

/** The @scalar packages installed next to the parser: it and what it depends on */
const scalarDir = path.dirname(
  path.dirname(path.dirname(require.resolve("@scalar/openapi-parser"))),
);
const packageDir = (name) => path.join(scalarDir, name.split("/")[1]);

/** Every `import ... from "yaml"` under a folder, as { file, names, hasDefault } */
function yamlImports(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !/\.(m?js)$/.test(entry.name)) continue;
    const file = path.join(entry.parentPath, entry.name);
    if (file.includes(`${path.sep}node_modules${path.sep}`, dir.length)) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const [, clause] of text.matchAll(/import\s+([^;]*?)\s+from\s*["']yaml["']/g)) {
      const names = [
        ...(clause.match(/\{([^}]*)\}/)?.[1] ?? "").matchAll(/([\w$]+)(?:\s+as\s+[\w$]+)?/g),
      ].map((match) => match[1]);
      found.push({
        file: path.relative(root, file),
        names,
        hasDefault: /^[\w$]+/.test(clause),
        namespace: /\*\s+as\s/.test(clause),
      });
    }
    assert.doesNotMatch(text, /import\(\s*["']yaml["']\s*\)|require\(\s*["']yaml["']\s*\)/, file);
  }
  return found;
}

describe("the yaml shim the bundles give @scalar/openapi-parser", () => {
  // the parser and the @scalar packages it brings: what of them a bundle holds changes with their versions
  const packages = fs
    .readdirSync(scalarDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory()) // not a stray file, such as Finder's .DS_Store
    .map((entry) => `@scalar/${entry.name}`);

  it("has every name those packages import from yaml", () => {
    const imports = packages.flatMap((name) => yamlImports(path.join(packageDir(name), "dist")));
    assert.ok(
      imports.length > 0,
      "the parser no longer imports yaml: the shim and its aliases can go",
    );
    for (const { file, names, namespace } of imports) {
      assert.equal(namespace, false, `${file} imports all of yaml`);
      for (const name of names)
        assert.equal(typeof shim[name], "function", `${file} imports ${name}`);
    }
  });

  it("uses only parse and stringify of the default export", () => {
    for (const name of packages) {
      const dist = path.join(packageDir(name), "dist");
      for (const { file, hasDefault } of yamlImports(dist)) {
        if (!hasDefault) continue;
        const text = fs.readFileSync(path.join(root, file), "utf8");
        const local = text.match(/import\s+([\w$]+)[^;]*from\s*["']yaml["']/)[1];
        for (const [, member] of text.matchAll(
          new RegExp(`\\b${local.replace("$", "\\$")}\\.([\\w$]+)`, "g"),
        )) {
          assert.equal(typeof shim.default[member], "function", `${file} uses ${local}.${member}`);
        }
      }
    }
  });

  it("parses and writes YAML as they expect", () => {
    assert.deepEqual(
      shim.parse("a: &x {b: 1}\nc: {<<: *x}", { merge: true, maxAliasCount: 10000 }),
      {
        a: { b: 1 },
        c: { b: 1 },
      },
    );
    assert.throws(() => shim.parse("a: [1, 2"));
    assert.deepEqual(shim.parse(shim.stringify({ a: [1, "two"], b: { c: null } })), {
      a: [1, "two"],
      b: { c: null },
    });
    assert.equal(shim.default.parse, shim.parse);
  });
});
