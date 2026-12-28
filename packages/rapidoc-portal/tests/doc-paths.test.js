import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { docPageUrl, docSlug, docUrl, isDocFile, isHomeDocFile } from "../src/config/doc-paths.js";
import { readDocSource, splitFrontmatter } from "../src/config/doc-source.js";
import { externalAttrs, isExternal } from "../src/config/links.js";

describe("Docs files and their addresses", () => {
  it("knows which files are pages", () => {
    for (const name of ["a.md", "a.mdx", "a.mdoc", "A.MD"]) assert.equal(isDocFile(name), true);
    for (const name of ["a.astro", "a.png", "a.markdoc", "notes.txt"])
      assert.equal(isDocFile(name), false);
  });

  it("makes no page of a file or folder whose name starts with _", () => {
    for (const name of ["_draft.md", path.join("_partials", "key.mdoc"), "a/_parts/b/c.mdx"])
      assert.equal(isDocFile(name), false, name);
    assert.equal(isDocFile("a_b/c_d.md"), true);
  });

  it("makes a slug from a file path or from a slug in the config", () => {
    assert.equal(docSlug("guides/first-shipment.md"), "guides/first-shipment");
    assert.equal(docSlug("/guides/first-shipment/"), "guides/first-shipment");
    assert.equal(docSlug(path.join("guides", "setup.mdx")), "guides/setup");
    // A folder's index page is the folder's page, with or without the extension
    assert.equal(docSlug("guides/index.md"), "guides");
    assert.equal(docSlug("guides/index"), "guides");
    assert.equal(docSlug("index.mdoc"), "");
    // Only a whole segment named index
    assert.equal(docSlug("guides/reindex.md"), "guides/reindex");
  });

  it("gives every page its address", () => {
    assert.equal(docUrl("guides"), "/docs/guides/");
    assert.equal(docUrl(""), "/docs/");
    assert.equal(docPageUrl("quickstart.md"), "/docs/quickstart/");
    assert.equal(docPageUrl(path.join("guides", "index.mdx")), "/docs/guides/");
    // As Astro names them
    assert.equal(docPageUrl("Get Started/release-1.2.md"), "/docs/get-started/release-12/");
    assert.equal(docPageUrl("README.md"), "/docs/readme/");
    // A page's own slug is its whole address
    assert.equal(docPageUrl("a.md", { slug: "docs/other" }), "/docs/other/");
  });

  it("puts docs/index.* at the home page, or at /docs/ when the project has its own", () => {
    assert.equal(isHomeDocFile("index.md"), true);
    assert.equal(isHomeDocFile(path.join("guides", "index.md")), false);
    assert.equal(docPageUrl("index.md"), "/");
    assert.equal(docPageUrl("index.md", { home: false }), "/docs/");
    assert.equal(docPageUrl(path.join("guides", "index.md"), { home: false }), "/docs/guides/");
  });
});

describe("A docs page's frontmatter", () => {
  it("splits the frontmatter from the text", () => {
    const { data, body } = splitFrontmatter(
      "---\ntitle: Hello\ndescription: A page\n---\n\n# Hi\n",
    );
    assert.deepEqual(data, { title: "Hello", description: "A page" });
    assert.equal(body, "\n# Hi\n");
  });

  it("reads files with Windows line endings", () => {
    const { data, body } = splitFrontmatter("---\r\ntitle: Hello\r\n---\r\nText\r\n");
    assert.equal(data.title, "Hello");
    assert.equal(body, "Text\r\n");
  });

  it("leaves a page without frontmatter as it is", () => {
    const source = "# Title\n\nText with a rule:\n\n---\n\nMore.\n";
    assert.deepEqual(splitFrontmatter(source), { data: {}, body: source });
  });

  it("keeps a horizontal rule in the text when the page has frontmatter", () => {
    const { body } = splitFrontmatter("---\ntitle: T\n---\nOne\n\n---\n\nTwo\n");
    assert.equal(body, "One\n\n---\n\nTwo\n");
  });

  it("gives no data for frontmatter it can't read, and still removes it", () => {
    const { data, body } = splitFrontmatter("---\ntitle: [unclosed\n---\nText\n");
    assert.deepEqual(data, {});
    assert.equal(body, "Text\n");
  });
});

describe("A docs page's source with its partials", () => {
  const withFiles = (files, run) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-partials-"));
    try {
      for (const [name, content] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
        fs.writeFileSync(path.join(dir, name), content);
      }
      run((name) => readDocSource(path.join(dir, name)));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };

  it("has the text of a partial, and of the partials in it, in place of the tag", () => {
    withFiles(
      {
        "guides/a.mdoc": 'One\n\n{% partial file="../_partials/key.mdoc" /%}\n\nTwo\n',
        "_partials/key.mdoc": '---\nnote: x\n---\nGet a key. {% partial file="where.mdoc" /%}\n',
        "_partials/where.mdoc": "In the dashboard.\n",
      },
      (read) => assert.equal(read("guides/a.mdoc"), "One\n\nGet a key. In the dashboard.\n\nTwo\n"),
    );
  });

  it("leaves code blocks, missing partials and other formats alone", () => {
    const fence = '```markdoc\n{% partial file="key.mdoc" /%}\n```\n';
    const missing = '{% partial file="gone.mdoc" /%}\n';
    const tag = '{% partial file="key.mdoc" /%}\n';
    withFiles({ "a.mdoc": fence + missing, "b.md": tag, "key.mdoc": "KEY" }, (read) => {
      assert.equal(read("a.mdoc"), fence + missing);
      assert.equal(read("b.md"), tag);
    });
  });

  it("leaves a tag in inline code alone, also of the partial itself", () => {
    const tag = '{% partial file="key.mdoc" /%}';
    const files = { "a.mdoc": `Write \`${tag}\`. ${tag}`, "key.mdoc": `Use \`${tag}\`.` };
    withFiles(files, (read) => assert.equal(read("a.mdoc"), `Write \`${tag}\`. Use \`${tag}\`.`));
  });

  it("stops at a partial that includes itself", () => {
    withFiles(
      {
        "a.mdoc": '{% partial file="b.mdoc" /%}',
        "b.mdoc": '{% partial file="b.mdoc" /%}',
      },
      (read) => assert.throws(() => read("a.mdoc"), /b\.mdoc includes itself/),
    );
  });
});

describe("Links", () => {
  it("tells a link to another site from a path on this one", () => {
    for (const href of ["https://example.com", "mailto:a@example.com", "HTTP://EXAMPLE.COM"])
      assert.equal(isExternal(href), true);
    for (const href of ["/docs/intro", "docs/intro", "#top", "", undefined])
      assert.equal(isExternal(href), false);
  });

  it("opens only external links in a new tab", () => {
    assert.deepEqual(externalAttrs("https://example.com"), {
      target: "_blank",
      rel: "noopener noreferrer",
    });
    assert.deepEqual(externalAttrs("/docs/intro"), {});
  });
});
