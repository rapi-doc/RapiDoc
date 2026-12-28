import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeDocContent, rewriteRelativeImports, syncDocs } from "../src/engine/sync-docs.js";

const srcDir = path.resolve("/project/docs");
const abs = (...parts) =>
  path
    .resolve("/project", ...parts)
    .split(path.sep)
    .join("/");

describe("MDX imports of project files", () => {
  it("imports files outside docs/ from the project by absolute path", () => {
    const page = [
      "import Hello from '../components/Hello.astro';",
      'import { format } from "../lib/format.js";',
      'import "../styles/extra.css";',
      "export { meta } from '../lib/meta.js';",
      'import { Badge } from "@rapidoc/portal/components";',
    ].join("\n");
    assert.equal(
      rewriteRelativeImports(page, { srcDir, relPath: "welcome.mdx" }),
      [
        `import Hello from '${abs("components/Hello.astro")}';`,
        `import { format } from "${abs("lib/format.js")}";`,
        `import "${abs("styles/extra.css")}";`,
        `export { meta } from '${abs("lib/meta.js")}';`,
        'import { Badge } from "@rapidoc/portal/components";',
      ].join("\n"),
    );
  });

  it("keeps imports of files inside docs/ relative, also from the home page", () => {
    const page = "import Part from './parts/intro.mdx';\nimport Box from '../box.astro';";
    assert.equal(
      rewriteRelativeImports(page, { srcDir, relPath: "guides/setup.mdx" }),
      "import Part from './parts/intro.mdx';\nimport Box from '../box.astro';",
    );
    // docs/index.mdx is copied to the content root, the other docs under docs/.
    assert.equal(
      rewriteRelativeImports("import Part from './parts/intro.mdx';", {
        srcDir,
        relPath: "index.mdx",
      }),
      "import Part from './docs/parts/intro.mdx';",
    );
  });

  it("handles imports over several lines, and leaves code blocks and prose alone", () => {
    const page = [
      "import {",
      "  a,",
      "  b,",
      "} from '../lib/ab.js';",
      "",
      "Write import X from '../x.astro' to import it:",
      "",
      "```mdx",
      "import Hello from '../components/Hello.astro';",
      "```",
      "",
      "~~~~js",
      "import y from '../y.js';",
      "~~~",
      "import z from '../z.js';",
      "~~~~",
    ].join("\n");
    const lines = rewriteRelativeImports(page, { srcDir, relPath: "a.mdx" }).split("\n");
    assert.equal(lines[3], `} from '${abs("lib/ab.js")}';`);
    assert.equal(lines[5], "Write import X from '../x.astro' to import it:");
    assert.equal(lines[8], "import Hello from '../components/Hello.astro';");
    assert.equal(lines[12], "import y from '../y.js';");
    assert.equal(lines[14], "import z from '../z.js';", "a shorter fence does not close the block");
    assert.equal(lines.length, 16);
  });

  it("stops at React, Vue and Svelte components, naming the page and the import", () => {
    for (const ext of ["jsx", "tsx", "vue", "svelte"]) {
      assert.throws(
        () =>
          rewriteRelativeImports(`import Hi from '../components/Hi.${ext}';`, {
            srcDir,
            relPath: "guides/hi.mdx",
          }),
        new RegExp(`docs/guides/hi\\.mdx imports "\\.\\./components/Hi\\.${ext}".*Astro component`),
      );
    }
  });

  it("rewrites the imports of .mdx pages only, when syncing docs", () => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-sync-"));
    try {
      const docs = path.join(project, "docs");
      const dest = path.join(project, "content");
      fs.mkdirSync(docs);
      const line = "import Hello from '../components/Hello.astro';";
      fs.writeFileSync(path.join(docs, "page.mdx"), `---\ntitle: Page\n---\n\n${line}\n`);
      fs.writeFileSync(path.join(docs, "plain.md"), `---\ntitle: Plain\n---\n\n${line}\n`);
      syncDocs(docs, dest);
      const target = path.join(project, "components", "Hello.astro").split(path.sep).join("/");
      assert.match(
        fs.readFileSync(path.join(dest, "docs", "page.mdx"), "utf8"),
        new RegExp(target),
      );
      assert.match(
        fs.readFileSync(path.join(dest, "docs", "plain.md"), "utf8"),
        /'\.\.\/components/,
      );
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });
});

describe("portal components", () => {
  const page = '---\ntitle: Page\n---\n\n`<Badge text="New" />` and `<Stepper>`.\n';

  it("imports them in .mdx pages, and rewrites Zudoku's <Stepper>", () => {
    const content = normalizeDocContent(page, "page.mdx");
    assert.match(content, /^import \{ Steps, Badge \} from "@rapidoc\/portal\/components";$/m);
    assert.match(content, /<Steps>/);
  });

  it("leaves .md and .mdoc pages that name a component as written", () => {
    assert.equal(normalizeDocContent(page, "page.md"), page);
    assert.equal(normalizeDocContent(page, "page.mdoc"), page);
  });
});

describe("page titles", () => {
  it("keeps a frontmatter title as written, tag names included, and still drops a matching # heading", () => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-sync-"));
    try {
      const docs = path.join(project, "docs");
      const dest = path.join(project, "content");
      fs.mkdirSync(docs);
      fs.writeFileSync(
        path.join(docs, "pairing.mdx"),
        "---\ntitle: Pairing with <rapi-doc>\n---\n\n# Pairing with <rapi-doc>\n\nText.\n",
      );
      fs.writeFileSync(
        path.join(docs, "heading.md"),
        "# The <code>rapidoc</code> command\n\nText.\n",
      );
      syncDocs(docs, dest);
      const pairing = fs.readFileSync(path.join(dest, "docs", "pairing.mdx"), "utf8");
      assert.match(pairing, /\ntitle: Pairing with <rapi-doc>\n/);
      assert.doesNotMatch(pairing, /# Pairing with/);
      // A title taken from a # heading still loses its HTML
      const heading = fs.readFileSync(path.join(dest, "docs", "heading.md"), "utf8");
      assert.match(heading, /title: "The rapidoc command"/);
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  });
});

describe("Markdoc pages and partials", () => {
  const sync = (files, run) => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-sync-"));
    try {
      const docs = path.join(project, "docs");
      for (const [name, content] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(docs, name)), { recursive: true });
        fs.writeFileSync(path.join(docs, name), content);
      }
      const dest = path.join(project, "content");
      run(
        () => syncDocs(docs, dest, { editUrl: "https://example.com/docs/" }),
        (name) => fs.readFileSync(path.join(dest, name), "utf8"),
      );
    } finally {
      fs.rmSync(project, { recursive: true, force: true });
    }
  };

  it("names the .markdoc files to rename, and copies nothing", () => {
    sync({ "a.md": "# A", "guides/b.markdoc": "# B" }, (run, read) => {
      assert.throws(run, /docs\/guides\/b\.markdoc -> docs\/guides\/b\.mdoc/);
      assert.throws(() => read("docs/a.md"));
    });
  });

  it("stops at a partial that includes itself, also through a .md file, and copies nothing", () => {
    const tag = (file) => `{% partial file="${file}" /%}\n`;
    const files = {
      "page.mdoc": tag("_p/a.mdoc"),
      "_p/a.mdoc": tag("b.md"),
      "_p/b.md": tag("a.mdoc"),
    };
    sync(files, (run, read) => {
      assert.throws(run, /includes itself with a partial tag/);
      assert.throws(() => read("docs/page.mdoc"));
    });
  });

  it("copies a partial as written: no title, and its heading stays", () => {
    const partial = "# Keys\n\nGet a key.\n";
    sync({ "_partials/key.mdoc": partial }, (run, read) => {
      run();
      assert.equal(read("docs/_partials/key.mdoc"), partial);
    });
  });

  it("points the home page's partials at docs/, where they are copied", () => {
    const tag = '{% partial file="_partials/key.mdoc" /%}';
    const page = `---\ntitle: T\n---\n\n${tag}\n`;
    sync({ "index.mdoc": page, "a.mdoc": page }, (run, read) => {
      run();
      assert.match(read("index.mdoc"), /file="\.\/docs\/_partials\/key\.mdoc"/);
      assert.ok(read("docs/a.mdoc").includes(tag), "another page keeps its tag");
    });
  });
});
