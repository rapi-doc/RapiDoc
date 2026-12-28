import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describeBrokenLinks, findBrokenLinks } from "../src/engine/link-check.js";

describe("Broken links (docs.brokenLinks)", () => {
  let dir;
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-links-"));
  });
  after(() => fs.rmSync(dir, { recursive: true, force: true }));

  let count = 0;
  /** The broken links of an output with these pages; docs/a.md and docs/b.md are the guides. */
  function check(pages, { basePath = "", publicFiles = [] } = {}) {
    const root = path.join(dir, String(count++));
    const all = {
      "docs/a.md": "",
      "docs/b.md": "",
      "dist/index.html": "",
      "dist/docs/a/index.html": "",
      "dist/docs/b/index.html": '<h2 id="set-up">Set up</h2><h2 id="%C3%BC-1">x</h2>',
      ...Object.fromEntries(Object.entries(pages).map(([file, html]) => [`dist/${file}`, html])),
    };
    for (const [file, content] of Object.entries(all)) {
      const full = path.join(root, file);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content);
    }
    for (const file of publicFiles) {
      fs.mkdirSync(path.dirname(path.join(root, "public", file)), { recursive: true });
      fs.copyFileSync(path.join(root, "dist", file), path.join(root, "public", file));
    }
    const docs = { fullPath: path.join(root, "docs"), home: false };
    return findBrokenLinks(
      path.join(root, "dist"),
      { site: { basePath }, docs },
      path.join(root, "public"),
    );
  }
  const link = (href) => `<p><a class="x" href="${href}">x</a></p>`;
  const inGuide = (...hrefs) => ({ "docs/a/index.html": hrefs.map(link).join("") });

  it("reports a page that is not there, with the guide's file", () => {
    assert.deepEqual(check(inGuide("/docs/nope/")), [
      { href: "/docs/nope/", reason: "page", pages: ["docs/a.md"] },
    ]);
  });

  it("reports a heading that is not there, on another page and on the same one", () => {
    const broken = check(inGuide("/docs/b/#nope", "#gone"));
    assert.deepEqual(
      broken.map(({ href, reason }) => [href, reason]),
      [
        ["/docs/b/#nope", "heading"],
        ["#gone", "heading"],
      ],
    );
  });

  it("accepts pages with and without a closing slash, relative links, headings and files", () => {
    const pages = inGuide(
      "/docs/b",
      "/docs/b/",
      "../b/#set-up",
      "/docs/b/?x=1#set-up",
      "/",
      "#top",
      "/a%20b.pdf",
    );
    assert.deepEqual(check({ ...pages, "a b.pdf": "" }), []);
  });

  it("leaves other sites, mail, and the server's own routes alone", () => {
    const hrefs = [
      "https://x.test/no",
      "//x.test/no",
      "mailto:a@b.c",
      "/_rapidoc/login",
      "/mcp/orders",
    ];
    assert.deepEqual(check(inGuide(...hrefs)), []);
  });

  it("ignores links in comments, scripts and code", () => {
    const html = `<!-- ${link("/no1")} --><script>'${link("/no2")}'</script><code>&lt;a href="/no3"&gt;</code><button data-code="<a href=&#34;/no4&#34;>x</a>">Copy</button>`;
    assert.deepEqual(check({ "docs/a/index.html": html }), []);
  });

  it("does not check headings of API pages, nor the links in them", () => {
    const pages = { ...inGuide("/apis/orders#get-/orders"), "apis/orders/index.html": link("/no") };
    assert.deepEqual(check(pages), []);
  });

  it("checks links under the base path, and leaves the rest of the host alone", () => {
    const broken = check(inGuide("/portal/docs/b/", "/portal/nope", "/elsewhere"), {
      basePath: "/portal",
    });
    assert.deepEqual(
      broken.map(({ href }) => href),
      ["/portal/nope"],
    );
  });

  it("does not check the links in HTML files of public/", () => {
    const pages = { "javadoc/index.html": link("gone.html") };
    assert.equal(check(pages).length, 1);
    assert.deepEqual(check(pages, { publicFiles: ["javadoc/index.html"] }), []);
  });

  it("reads attributes without quotes, as in raw HTML", () => {
    const html = `<a id=here></a><a href=#here>x</a><a title=" href=/no" href=/docs/none>x</a>`;
    assert.deepEqual(
      check({ "docs/a/index.html": html }).map(({ href }) => href),
      ["/docs/none"],
    );
  });

  it("accepts a text fragment after a heading, and reports an address that can't be read", () => {
    assert.deepEqual(check(inGuide("/docs/b/#set-up:~:text=Set", "#:~:text=x")), []);
    assert.equal(check(inGuide("/\\"))[0].reason, "page");
  });

  it("is not misled by HTML in the code a copy button holds", () => {
    const code = (text) => `<button data-code="${text}"></button>`;
    for (const start of [
      "<script type=&quot;module&quot;>",
      "<style>",
      "<template>",
      "<!-- begin",
    ]) {
      const html = `${link("#end")}${code(start)}${link("/nope/")}<h2 id="end">x</h2><script>1</script><!-- x -->`;
      assert.deepEqual(
        check({ "docs/a/index.html": html }).map(({ href }) => href),
        ["/nope/"],
        start,
      );
    }
  });

  it("reads custom elements, attributes without a space between, and a page's <base>", () => {
    const html = `<template-x a="1">${link("/nope/")}</template-x><h2 class="a"id="x">x</h2>${link("#x")}`;
    assert.deepEqual(
      check({ "docs/a/index.html": html }).map(({ href }) => href),
      ["/nope/"],
    );
    const own = `<base href="/docs/">${link("b/")}${link("nope/")}`;
    assert.deepEqual(
      check({ "own/index.html": own }).map(({ href }) => href),
      ["nope/"],
    );
  });

  it("reports an address that can't be a file, and does not stop on it", () => {
    const hrefs = ["/a%00", `/${"a".repeat(300)}`, "/&#99999999;"];
    assert.equal(check(inGuide(...hrefs)).length, 3);
  });

  it("knows a guide by its address when its file name or `slug` differs", () => {
    const root = path.join(dir, String(count++));
    const files = {
      "docs/Quick Start 1.2.md": "",
      "docs/c.md": "---\nslug: docs/other\n---\n",
      "dist/docs/quick-start-12/index.html": link("#nope"),
      "dist/docs/other/index.html": link("#nope"),
    };
    for (const [file, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), content);
    }
    const config = { site: {}, docs: { fullPath: path.join(root, "docs"), home: false } };
    assert.deepEqual(findBrokenLinks(path.join(root, "dist"), config), [
      { href: "#nope", reason: "heading", pages: ["docs/c.md", "docs/Quick Start 1.2.md"] },
    ]);
  });

  it("lists a link that is on several pages once", () => {
    const broken = check({ ...inGuide("/nope"), "pricing/index.html": link("/nope") });
    assert.deepEqual(broken[0].pages, ["docs/a.md", "/pricing/"]);
    assert.equal(describeBrokenLinks(broken), "  docs/a.md and 1 more page: /nope (no such page)");
  });
});
