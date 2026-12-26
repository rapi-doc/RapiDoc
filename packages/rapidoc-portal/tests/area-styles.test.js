/**
 * Styling one area of a portal from theme.css (docs/configuration/styling-areas.md): the area variables, the fixed
 * `data-portal-region` names, and the colors passed on to RapiDoc's own variables.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPortal } from "../src/index.js";
import { declaredVariables, renderThemeCss } from "../src/engine/theme-css.js";
import { findChromeExecutable, launchTestBrowser } from "../../../tests/helpers/test-harness.js";

function writeFiles(dir, files) {
  for (const [file, content] of Object.entries(files)) {
    const full = path.join(dir, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
}

describe("the colors passed on to the API reference", () => {
  let dir;
  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-area-css-"));
    writeFiles(dir, {
      "theme.css":
        '@import "./parts/dark.css";\n@import url("https://example.com/x.css");\n/* --portal-fg: red; */\n:root{--portal-card-bg:#fff}\na { color: var(--portal-border); }\n',
      "parts/dark.css": '@import "../theme.css";\n:root {\n  --portal-code-bg : #111;\n}\n',
    });
  });
  after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const files = () => [path.join(dir, "theme.css")];

  it("finds the variables a stylesheet and its imports set, not those it uses or comments out", () => {
    assert.deepEqual([...declaredVariables(files())].sort(), [
      "--portal-card-bg",
      "--portal-code-bg",
    ]);
  });

  it("passes on only what the portal sets", () => {
    const own = renderThemeCss({}).length;
    const css = renderThemeCss({ theme: { css: files() } }).slice(own);
    assert.match(css, /--card: var\(--portal-card-bg\);/);
    assert.match(css, /--code-bg: var\(--portal-code-bg\);/);
    assert.doesNotMatch(css, /--border:|--foreground:|--background:/);
  });

  it("passes on nothing to a RapiDoc theme, which brings its own colors", () => {
    const config = { theme: { css: files() } };
    assert.equal(renderThemeCss({ ...config, rapidoc: { theme: "jade" } }), renderThemeCss({}));
    assert.notEqual(
      renderThemeCss({ ...config, rapidoc: { theme: "#2563eb" } }),
      renderThemeCss({}),
    );
  });
});

const CONFIG = `
site:
  title: Areas
theme:
  css: ./theme.css
footer:
  columns:
    - links:
        - { label: About, href: /docs/intro }
        - { label: Careers, href: /docs/second }
header:
  links:
    - label: More
      items:
        - { label: Intro, href: /docs/intro }
navigation:
  - label: Docs
    items:
      - { slug: intro }
      - label: Group
        items:
          - { slug: second }
  - label: API
    api: pets
apis:
  - id: pets
    spec: ./pets.yaml
`;
const PAGE = "---\ntitle: Page\n---\n\n## One\n\n```js\nlet a = 1;\n```\n\n## Two\n\nText.\n";
const SPEC = `openapi: 3.1.0
info: { title: Pets, version: 1.0.0 }
tags: [{ name: pets }]
paths:
  /pets:
    get: { tags: [pets], summary: List pets, responses: { "200": { description: OK } } }
`;
const THEME_CSS = `:root {
  --portal-header-fg: rgb(1, 1, 1);
  --portal-sidebar-bg: rgb(2, 2, 2);
  --portal-sidebar-fg: rgb(3, 3, 3);
  --portal-sidebar-border: rgb(4, 4, 4);
  --portal-footer-bg: rgb(5, 5, 5);
  --portal-footer-fg: rgb(6, 6, 6);
  --portal-footer-border: rgb(7, 7, 7);
  --portal-search-bg: rgb(8, 8, 8);
  --portal-code-bg: rgb(9, 9, 9);
}
:root[data-theme="dark"], :root[data-theme="light"] {
  --portal-card-bg: rgb(10, 10, 10);
  --portal-border: rgb(11, 11, 11);
  --portal-heading: rgb(13, 13, 13);
}
/* Plain selectors: each changes something the portal's own rule for the area sets */
[data-portal-region="header"] { z-index: 11; }
[data-portal-region="sidebar"] { position: relative; }
[data-portal-region="toc"] { overflow-y: hidden; }
[data-portal-region="footer"] { padding-top: 3px; }
[data-portal-region="search"] { z-index: 12; }
.portal-search-modal-dialog { max-width: 321px; }
`;
// A page with its own document and a reset: it must not change the portal's header on it
const OWN_PAGE = `---
import PortalPageHeader from '@rapidoc/portal/components/PortalPageHeader.astro';
---
<html lang="en" data-theme="dark"><head><title>Own</title></head><body><PortalPageHeader /><h1>Own</h1></body></html>
<style is:global>* { margin: 0; padding: 0; } a { color: red; }</style>
`;

describe("theme.css on a built portal", { skip: !findChromeExecutable() && "no Chrome" }, () => {
  let dir;
  let server;
  let browser;

  before(async () => {
    // Not the OS temp folder: Astro only compiles .astro files that share a parent folder with the root
    const tmpRoot = fileURLToPath(new URL("./.test-tmp/", import.meta.url));
    fs.mkdirSync(tmpRoot, { recursive: true });
    dir = fs.mkdtempSync(path.join(tmpRoot, "area-styles-"));
    writeFiles(dir, {
      "rapidoc.config.yaml": CONFIG,
      "theme.css": THEME_CSS,
      "pets.yaml": SPEC,
      "docs/intro.md": PAGE,
      "docs/second.md": PAGE,
      "pages/own.astro": OWN_PAGE,
    });
    const outDir = path.join(dir, "dist");
    await buildPortal(dir, { outDir });
    server = http.createServer((req, res) => {
      const file = path.join(outDir, decodeURIComponent(new URL(req.url, "http://x").pathname));
      const found = [file, path.join(file, "index.html")].find(
        (name) => fs.existsSync(name) && fs.statSync(name).isFile(),
      );
      const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
      res.writeHead(found ? 200 : 404, {
        "content-type": types[path.extname(found ?? "")] ?? "application/octet-stream",
      });
      res.end(found ? fs.readFileSync(found) : "");
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    browser = await launchTestBrowser();
  });

  after(async () => {
    await browser?.close();
    server?.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  /** Computed styles on a page: `{ name: [selector, property] }` -> `{ name: value }` */
  async function stylesOn(url, wanted, colorScheme = "dark") {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme });
    await page.goto(`http://127.0.0.1:${server.address().port}${url}`);
    const styles = await page.evaluate((entries) => {
      const valueOf = ([selector, property]) => {
        const element = document.querySelector(selector);
        return element ? getComputedStyle(element).getPropertyValue(property).trim() : "missing";
      };
      return Object.fromEntries(entries.map(([name, what]) => [name, valueOf(what)]));
    }, Object.entries(wanted));
    await page.close();
    return styles;
  }

  const SHARED = {
    headerText: [".portal-brand-text", "color"],
    menuText: [".portal-menu-link", "color"],
    sidebarBg: ['[data-portal-region="sidebar"]', "background-color"],
    sidebarBorder: ['[data-portal-region="sidebar"]', "border-right-color"],
    footerBg: ['[data-portal-region="footer"]', "background-color"],
    footerText: ['[data-portal-region="footer"]', "color"],
    footerBorder: ['[data-portal-region="footer"]', "border-top-color"],
    headerRule: ['[data-portal-region="header"]', "z-index"],
    sidebarRule: ['[data-portal-region="sidebar"]', "position"],
    footerRule: ['[data-portal-region="footer"]', "padding-top"],
    searchRule: ['[data-portal-region="search"]', "z-index"],
    searchDialogRule: [".portal-search-modal-dialog", "max-width"],
    searchBg: [".portal-search-modal-dialog", "background-color"],
  };
  const EXPECTED = {
    headerText: "rgb(1, 1, 1)",
    sidebarBg: "rgb(2, 2, 2)",
    sidebarBorder: "rgb(4, 4, 4)",
    footerBg: "rgb(5, 5, 5)",
    footerText: "rgb(6, 6, 6)",
    footerBorder: "rgb(7, 7, 7)",
    headerRule: "11",
    sidebarRule: "relative",
    footerRule: "3px",
    searchRule: "12",
    searchDialogRule: "321px",
    searchBg: "rgb(8, 8, 8)",
  };

  it("shows one message at a time in the search window", async () => {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/docs/intro/`);
    const hint = page.locator(".portal-search-modal-hint");
    const empty = page.locator(".portal-search-modal-empty");
    const results = page.locator(".portal-search-result-item");
    const input = page.locator(".portal-search-modal-input");
    const shown = async () => [
      await hint.isVisible(),
      await empty.isVisible(),
      (await results.count()) > 0,
    ];

    await page.keyboard.press("Control+k");
    await input.waitFor();
    assert.deepEqual(await shown(), [true, false, false], "before typing: the hint");

    // Typed again until the search index has loaded
    for (let i = 0; i < 50 && !(await results.count()); i++) {
      await input.fill("");
      await input.fill("page");
      await page.waitForTimeout(100);
    }
    assert.deepEqual(await shown(), [false, false, true], "a match: the results");

    await input.fill("zzqqxx");
    await empty.waitFor();
    assert.deepEqual(await shown(), [false, true, false], "no match: the message");

    await input.fill("");
    await hint.waitFor();
    assert.deepEqual(await shown(), [true, false, false], "cleared: the hint again");
    await page.close();
  });

  for (const theme of ["dark", "light"]) {
    it(`colors each area and lets plain selectors win, on guides and the API reference (${theme})`, async () => {
      const { menuText, ...guide } = await stylesOn(
        "/docs/intro/",
        {
          ...SHARED,
          tocRule: ['[data-portal-region="toc"]', "overflow-y"],
          title: ["main h1", "color"],
          link: ['.sidebar-pane a:not([aria-current="page"])', "color"],
          code: [".expressive-code pre", "background-color"],
        },
        theme,
      );
      assert.deepEqual(guide, {
        ...EXPECTED,
        tocRule: "hidden",
        title: "rgb(13, 13, 13)",
        link: "rgb(3, 3, 3)",
        code: "rgb(9, 9, 9)",
      });
      assert.notEqual(menuText, "rgb(1, 1, 1)", "the header's menus keep the general text color");

      const { menuText: _, ...reference } = await stylesOn(
        "/apis/pets/",
        {
          ...SHARED,
          nav: [".portal-api-nav", "background-color"],
          card: ["rapi-doc", "--card"],
          title: ["rapi-doc", "--heading-color"],
          border: ["rapi-doc", "--border"],
          code: ["rapi-doc", "--code-bg"],
        },
        theme,
      );
      assert.deepEqual(reference, {
        ...EXPECTED,
        nav: "rgb(2, 2, 2)",
        // Variables, so as the build writes them
        card: "#0a0a0a",
        title: "#0d0d0d",
        border: "#0b0b0b",
        code: "#090909",
      });
    });
  }

  it("puts a single group of footer links without a title on one line, at the right", async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`http://127.0.0.1:${server.address().port}/docs/intro/`);
    const [first, last, inner] = await page.evaluate(() => {
      const box = (element) => {
        const { top, right } = element.getBoundingClientRect();
        return { top, right };
      };
      const links = [...document.querySelectorAll(".portal-footer-link")];
      return [...links, document.querySelector(".portal-footer-columns").parentElement].map(box);
    });
    const headings = await page.locator(".portal-footer-columns h2").count();
    await page.close();
    assert.equal(first.top, last.top);
    assert.ok(first.right < last.right && last.right > inner.right - 40, "ends at the right edge");
    assert.equal(headings, 0);
  });

  it("keeps the header's spacing and colors on a page with a reset of its own", async () => {
    const header = {
      padding: [".portal-dropdown-trigger", "padding-left"],
      color: [".portal-brand", "color"],
    };
    assert.deepEqual(await stylesOn("/own/", header), await stylesOn("/docs/intro/", header));
  });
});
