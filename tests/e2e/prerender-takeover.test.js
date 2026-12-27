import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import YAML from "yaml";
import {
  assertBundleIsCurrent,
  assertNoPageErrors,
  launchTestBrowser,
  loadHarness,
  createTestServer,
  waitForRender,
} from "../helpers/test-harness.js";

// The built package: its templates have the whitespace of the browser bundle, which moves text by a few pixels
const PRERENDER = new URL("../../packages/rapidoc-prerender/dist/index.js", import.meta.url);
const BUNDLE = new URL("../../packages/rapidoc/dist/rapidoc-min.js", import.meta.url);

/** The spec as an object, so it is in the page for the element to read. */
const readSpec = (name) =>
  YAML.parse(fs.readFileSync(new URL(`../fixtures/specs/${name}`, import.meta.url), "utf8"));

/** Every visible text and field in the page: what it says, where it is, its size and colour. */
function collectText() {
  // Lit splits a text where a value goes into it, HTML from a server does not: join them first
  const join = (root) => {
    for (const el of root.querySelectorAll("*")) if (el.shadowRoot) join(el.shadowRoot);
    const comments = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
    while (walker.nextNode()) comments.push(walker.currentNode);
    for (const comment of comments) comment.remove();
    root.normalize();
  };
  join(document.body);
  const found = [];
  const add = (text, box, el) => {
    if (!box.width) return;
    const { color, fontSize } = getComputedStyle(el);
    // The sidebar's active item is marked by the script
    const isNav = Boolean(el.closest(".nav-bar"));
    found.push({
      text,
      box: [box.x, box.y, box.width, box.height],
      style: isNav ? fontSize : `${fontSize} ${color}`,
    });
  };
  const visit = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.data.replace(/\s+/g, " ").trim();
        const range = document.createRange();
        range.selectNodeContents(child);
        if (text) add(text, range.getBoundingClientRect(), child.parentElement || node.host);
      } else if (child.nodeType === Node.ELEMENT_NODE && !/^(STYLE|SCRIPT)$/.test(child.tagName)) {
        if (/^(INPUT|TEXTAREA)$/.test(child.tagName)) {
          add(`field: ${child.value}`, child.getBoundingClientRect(), child);
        } else visit(child.shadowRoot || child);
      }
    }
  };
  visit(document.body);
  return found;
}

describe("Pre-rendered <rapi-doc> and the element that takes it over", () => {
  let browser;
  let page;
  let server;
  let baseUrl;
  let renderRapiDoc;
  let html = "";

  before(async () => {
    if (!fs.existsSync(PRERENDER)) {
      throw new Error("packages/rapidoc-prerender/dist is missing: run npm run build:prerender");
    }
    assertBundleIsCurrent(BUNDLE.pathname);
    ({ renderRapiDoc } = await import(PRERENDER.href));
    server = http.createServer((req, res) => {
      const isScript = /^\/(rapidoc-min|lang\/[a-z]+)\.js$/.test(req.url);
      res.setHeader("Content-Type", isScript ? "text/javascript" : "text/html; charset=utf-8");
      const script = '<script type="module" src="/rapidoc-min.js"></script>';
      res.end(
        isScript
          ? fs.readFileSync(new URL(`.${req.url}`, BUNDLE))
          : `<!doctype html><style>body{margin:0;height:100vh}</style>${req.url === "/static" ? "" : script}${html}`,
      );
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    browser = await launchTestBrowser();
    page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  });

  after(async () => {
    await browser?.close();
    server?.close();
  });

  const waitForSpec = () =>
    page.waitForFunction(() => document.querySelector("rapi-doc").resolvedSpec, null, {
      timeout: 5000,
    });
  const openTakenOver = async (path = "/") => {
    await page.goto(baseUrl + path);
    await waitForSpec();
    await waitForRender(page, "rapi-doc");
  };

  for (const [name, options] of [
    ["02-datatypes.yaml", {}],
    ["04-request-response.yaml", { layout: "row" }],
    ["04-request-response.yaml", { schemaStyle: "table", defaultSchemaTab: "schema" }],
    ["06-examples.yaml", { allowTry: false, colorScheme: "light" }],
    ["08-oneof-polymorphism.yaml", { renderStyle: "tag" }],
    ["08-oneof-polymorphism.yaml", { renderStyle: "view" }],
    ["02-datatypes.yaml", { language: "de" }],
    ["04-request-response.yaml", { language: "ja", renderStyle: "tag" }],
    ["05-auth.yaml", { language: "ar" }],
    ["06-examples.yaml", { language: "ru", labels: { overview: "Начало" } }],
  ]) {
    it(`shows the same before and after: ${name} ${JSON.stringify(options)}`, async () => {
      // A server of its own: without one the element shows the page's address
      const spec = { ...readSpec(name), servers: [{ url: "https://api.example.com" }] };
      html = await renderRapiDoc({ spec, ...options });
      await page.goto(`${baseUrl}/static`);
      const first = await page.evaluate(collectText);
      await openTakenOver();
      const then = await page.evaluate(collectText);

      assert.ok(first.length > 20, "the HTML shows the page without a script");
      assert.deepEqual(
        first.map(({ text }) => text),
        then.map(({ text }) => text),
      );
      for (const [i, { text, box, style }] of first.entries()) {
        const moved = box.some((value, side) => Math.abs(value - then[i].box[side]) > 1);
        assert.ok(!moved, `"${text}" moved: ${box} -> ${then[i].box}`);
        assert.equal(style, then[i].style, `"${text}" changed its look`);
      }
      assertNoPageErrors(page);
    });
  }

  it("has every property the element shows", async () => {
    const harness = await createTestServer();
    try {
      await loadHarness(page, harness.baseUrl, {
        "spec-url": "/specs/03-schemas.yaml",
        "default-schema-tab": "schema",
      });
      const shown = await page.locator("schema-tree .key-label").allTextContents();
      const spec = readSpec("03-schemas.yaml");
      const written = (await renderRapiDoc({ spec })).replace(/<[^>]+>/g, "");
      assert.ok(shown.length > 10, "the element shows its schema");
      for (const key of shown)
        assert.ok(written.includes(key.trim()), `"${key}" is not in the HTML`);
    } finally {
      harness.server.close();
    }
  });

  it("keeps the reader's scroll position", async () => {
    const spec = readSpec("04-request-response.yaml");
    html = await renderRapiDoc({ spec });
    await page.goto(`${baseUrl}/static`);
    await page.evaluate(() => {
      document.querySelector("rapi-doc").shadowRoot.querySelector(".main-content").scrollTop = 700;
    });
    await page.addScriptTag({ url: "/rapidoc-min.js", type: "module" });
    await waitForSpec();
    await waitForRender(page, "rapi-doc");
    const top = await page.evaluate(
      () => document.querySelector("rapi-doc").shadowRoot.querySelector(".main-content").scrollTop,
    );
    assert.equal(top, 700);
  });
});
