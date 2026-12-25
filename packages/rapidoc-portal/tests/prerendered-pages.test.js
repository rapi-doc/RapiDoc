/**
 * The HTML of the API reference pages: readable without JavaScript, with a title and description of its own
 * for each page, and taken over by <rapi-doc> without anything on the screen moving.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPortal } from "../src/index.js";
import { prerenderPage } from "../src/engine/prerendered-page.js";
import { loadVersionSpec } from "../src/engine/api-routes.js";
import { findChromeExecutable, launchTestBrowser } from "../../../tests/helpers/test-harness.js";

const op = (operationId, tag) => ({
  operationId,
  summary: `Do ${operationId}`,
  description: `${operationId} in words.`,
  tags: [tag],
  parameters: [{ name: `${operationId}Param`, in: "query", schema: { type: "string" } }],
  responses: {
    200: {
      description: "OK",
      content: { "application/json": { schema: { $ref: `#/components/schemas/${operationId}` } } },
    },
  },
});
const NAMES = ["listUsers", "addUser", "dropUser", "listOrders", "refundOrder", "holdOrder"];
const SHOP = {
  openapi: "3.1.0",
  info: { title: "Shop", version: "1", description: "Sells **things**.\n\nMore." },
  servers: [{ url: "https://api.shop.test" }],
  tags: [{ name: "Users", description: "People who [buy](#x).\n\nMore." }, { name: "Orders" }],
  paths: Object.fromEntries(
    NAMES.map((name) => [
      `/${name}`,
      { get: op(name, name.includes("User") ? "Users" : "Orders") },
    ]),
  ),
  components: {
    schemas: Object.fromEntries(
      NAMES.map((name) => [
        name,
        { type: "object", properties: { [`${name}Field`]: { type: "string", enum: ["a", "b"] } } },
      ]),
    ),
  },
};
const STYLES = ["tag", "read", "view", "focused"];
const AUTH = { issuer: "https://id.example.com", clientId: "portal" };

describe("pre-rendered API pages", () => {
  let dir;
  const pageOf = (site, url) =>
    fs.readFileSync(path.join(dir, site, "out", url, "index.html"), "utf8");
  const metaOf = (html) => [
    html.match(/<title>(.*?)<\/title>/)[1],
    html.match(/<meta name="description" content="(.*?)"/)?.[1],
  ];

  before(async () => {
    // Not the OS temp folder: Astro only compiles .astro files that share a parent folder with the root
    const tmpRoot = fileURLToPath(new URL("./.test-tmp/", import.meta.url));
    fs.mkdirSync(tmpRoot, { recursive: true });
    dir = fs.mkdtempSync(path.join(tmpRoot, "prerendered-"));
    const build = async (name, config) => {
      const project = path.join(dir, name);
      fs.mkdirSync(path.join(project, "docs"), { recursive: true });
      fs.writeFileSync(path.join(project, "docs", "index.md"), "---\ntitle: Home\n---\nHello.\n");
      fs.writeFileSync(path.join(project, "shop.json"), JSON.stringify(SHOP));
      fs.writeFileSync(
        path.join(project, "rapidoc.config.yaml"),
        JSON.stringify({
          site: { title: "S" },
          apis: [{ id: "shop", spec: "./shop.json" }],
          ...config,
        }),
      );
      await buildPortal(project, { outDir: path.join(project, "out") });
    };
    for (const style of STYLES) await build(style, { rapidoc: { "render-style": style } });
    await build("off", { apis: [{ id: "shop", spec: "./shop.json", prerender: false }] });
    await build("locked", {
      auth: AUTH,
      access: { default: "public", rules: [{ path: "/apis/shop/**", allow: "signed-in" }] },
    });
  });
  after(() => dir && fs.rmSync(dir, { recursive: true, force: true }));

  for (const style of STYLES) {
    it(`${style}: a tag's page has its operations in its HTML`, () => {
      const html = pageOf(style, "apis/shop/users");
      const shadow = html.match(/<template shadowrootmode="open">([\s\S]*?)<\/template>/)[1];
      for (const name of NAMES) {
        const isHere = name.includes("User");
        for (const text of [`${name} in words.`, `${name}Param`, `${name}Field`])
          assert.equal(shadow.includes(text), isHere, `${text} in the page of Users`);
      }
      assert.ok(pageOf(style, "apis/shop").includes("Sells <strong>things</strong>."));
    });
  }

  it("each page has a title and description of its own", () => {
    assert.deepEqual(metaOf(pageOf("tag", "apis/shop")), ["Shop | S", "Sells things."]);
    assert.deepEqual(metaOf(pageOf("tag", "apis/shop/users")), [
      "Users - Shop | S",
      "People who buy.",
    ]);
    // A tag without a description: what its operations are
    assert.deepEqual(metaOf(pageOf("tag", "apis/shop/orders")), [
      "Orders - Shop | S",
      "Orders in Shop: Do listOrders, Do refundOrder, Do holdOrder",
    ]);
  });

  it("a protected API's operations are only in the protected files", () => {
    const out = path.join(dir, "locked", "out");
    const filesWith = (folder) =>
      fs
        .readdirSync(path.join(out, folder), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name))
        .filter((file) => /listUsers|refundOrder/.test(fs.readFileSync(file, "utf8")));
    assert.deepEqual(filesWith("public"), []);
    assert.ok(filesWith("protected").some((file) => file.endsWith("apis/shop/users/index.html")));
    // The styles say nothing about the API
    assert.ok(fs.existsSync(path.join(out, "public/assets/rapidoc-prerender.css")));
  });

  it("a large sidebar leaves less for the operations", async () => {
    const version = { fullPath: path.join(dir, "tag", "shop.json") };
    const spec = await loadVersionSpec({ id: "shop" }, version);
    const render = (sidebarHtml) =>
      prerenderPage(spec, {
        path: "/apis/shop/users",
        basePath: "/apis/shop",
        tagSlug: "users",
        attributes: { "render-style": "tag", "show-side-nav": "false" },
        sidebarHtml,
      });
    const full = render("");
    assert.ok(full.includes("listUsersField"));
    const less = render("x".repeat(1_900_000 - Buffer.byteLength(full) + 1));
    assert.ok(less.includes("listUsersParam") && !less.includes("listUsersField"));
  });

  it("`prerender` lifts the limit or turns it off", async () => {
    const version = { fullPath: path.join(dir, "tag", "shop.json") };
    const spec = await loadVersionSpec({ id: "shop" }, version);
    const render = (prerender) =>
      prerenderPage(spec, {
        path: "/apis/shop/users",
        basePath: "/apis/shop",
        tagSlug: "users",
        attributes: { "render-style": "tag", "show-side-nav": "false" },
        sidebarHtml: "x".repeat(1_900_000),
        prerender,
      });
    assert.equal(render("auto"), "", "no room left");
    assert.equal(render(undefined), render("auto"));
    assert.ok(render(true).includes("listUsersField"));
    assert.equal(render(false), "");
    // A page without it: an empty <rapi-doc>, which nothing hides or styles, with its own title
    const html = pageOf("off", "apis/shop/users");
    assert.ok(html.includes("<rapi-doc") && !html.includes("shadowrootmode"));
    assert.ok(!html.includes("rapidoc-prerender.css"));
    assert.equal(metaOf(html)[0], "Users - Shop | S");
  });

  it("shows a relative or missing server as the browser will", async () => {
    const servers = async (list, specAddress) => {
      const file = path.join(dir, `servers-${Math.random()}.json`);
      fs.writeFileSync(file, JSON.stringify({ ...SHOP, servers: list }));
      const html = prerenderPage(await loadVersionSpec({ id: "shop" }, { fullPath: file }), {
        path: "/apis/shop/users",
        basePath: "/apis/shop",
        tagSlug: "users",
        attributes: { "render-style": "tag", "show-side-nav": "false" },
        sidebarHtml: "",
        specAddress,
      });
      return html.match(/class="try-server-url">(.*?)</)[1];
    };
    const spec = "https://dev.shop.test/base/specs/shop.json";
    assert.equal(await servers(undefined, spec), "https://dev.shop.test");
    assert.equal(await servers([{ url: "/v3" }], spec), "https://dev.shop.test/v3");
    assert.equal(await servers([{ url: "http://localhost" }], spec), "http://localhost");
    assert.equal(await servers(undefined), "/");
  });

  describe("in a browser", { skip: !findChromeExecutable() && "no Chrome" }, () => {
    let server;
    let browser;
    let baseUrl;
    let release;
    let held;

    before(async () => {
      server = http.createServer(async (req, res) => {
        let file = path.join(dir, server.site, "out", decodeURIComponent(req.url.split("?")[0]));
        if (fs.existsSync(file) && fs.statSync(file).isDirectory())
          file = path.join(file, "index.html");
        if (!fs.existsSync(file)) return res.writeHead(404).end();
        if (file.endsWith("rapidoc-min.js")) await held;
        const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
        res.writeHead(200, { "content-type": types[path.extname(file)] || "application/json" });
        return res.end(fs.readFileSync(file));
      });
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      browser = await launchTestBrowser();
    });
    after(async () => {
      await browser?.close();
      server?.close();
    });

    /** The text on the screen below the header, with its place and color; `margin`: and just off it. */
    const textOnScreen = (margin) => {
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      const seen = [];
      const walk = (parent) => {
        for (const el of parent.children) {
          const text = [...el.childNodes]
            .map((n) => (n.nodeType === 3 ? n.data : ""))
            .join("")
            .replace(/\s+/g, "");
          const box = el.getBoundingClientRect();
          const isText = text && !["style", "script", "textarea"].includes(el.localName);
          if (
            isText &&
            box.width &&
            box.top >= top - margin &&
            box.bottom <= innerHeight + margin
          ) {
            const { color } = getComputedStyle(el);
            seen.push({ text, x: box.left, y: box.top, color });
          }
          walk(el.shadowRoot || el);
        }
      };
      walk(document.querySelector("rapi-doc").shadowRoot);
      return seen;
    };

    /** A page before and after RapiDoc's script has it. */
    async function takeover(site, address, { theme = "dark", scrollTo, height = 800 } = {}) {
      server.site = site;
      held = new Promise((resolve) => (release = resolve));
      const context = await browser.newContext({ viewport: { width: 1280, height } });
      try {
        const page = await context.newPage();
        await page.addInitScript((t) => localStorage.setItem("starlight-theme", t), theme);
        await page.goto(baseUrl + address, { waitUntil: "commit" });
        await page.waitForFunction(() => {
          const body = document
            .querySelector("rapi-doc")
            ?.shadowRoot?.getElementById("the-main-body");
          return (
            document.readyState !== "loading" &&
            body &&
            getComputedStyle(body).visibility === "visible"
          );
        });
        if (scrollTo) await page.evaluate((y) => window.scrollTo(0, y), scrollTo);
        await page.waitForTimeout(100);
        const first = await page.evaluate(textOnScreen, 1);
        release();
        await page.waitForFunction(() => document.querySelector("rapi-doc").resolvedSpec?.tags);
        await page.waitForTimeout(500);
        return { first, taken: await page.evaluate(textOnScreen, 5), title: await page.title() };
      } finally {
        release();
        await context.close();
      }
    }

    const CASES = [
      ["tag", "/apis/shop"],
      ["tag", "/apis/shop/users"],
      ["tag", "/apis/shop/users", { theme: "light" }],
      ["tag", "/apis/shop/users", { scrollTo: 700 }],
      ["tag", "/apis/shop/users#add-user"],
      ["read", "/apis/shop/users"],
      ["read", "/apis/shop/users", { scrollTo: 700 }],
      ["read", "/apis/shop/users#add-user"],
      // A low window: the page has to be long enough to scroll to the tag
      ["view", "/apis/shop/users", { height: 500 }],
      ["focused", "/apis/shop/users"],
    ];
    for (const [site, address, options = {}] of CASES) {
      it(`${site} ${address} ${JSON.stringify(options)}: what is on the screen stays`, async () => {
        const { first, taken, title } = await takeover(site, address, options);
        assert.ok(first.length >= 5, `there is something to read: ${first.length}`);
        assert.deepEqual(
          first.filter(
            (a) =>
              !taken.some(
                (b) =>
                  a.text === b.text &&
                  a.color === b.color &&
                  Math.hypot(a.x - b.x, a.y - b.y) < 1.5,
              ),
          ),
          [],
        );
        assert.match(title, address === "/apis/shop" ? /^Shop \|/ : /^Users - Shop \|/);
      });
    }

    it("moving to another tag without a page load changes the title", async () => {
      server.site = "tag";
      held = undefined;
      const page = await browser.newPage();
      try {
        await page.goto(`${baseUrl}/apis/shop/users`);
        await page.click('.portal-api-nav a[href="/apis/shop/orders"]');
        await page.waitForFunction(() => document.title === "Orders - Shop | S");
        await page.goBack();
        await page.waitForFunction(() => document.title === "Users - Shop | S");
        await page.click(".portal-api-nav #link-overview");
        await page.waitForFunction(() => document.title === "Shop | S");
      } finally {
        await page.close();
      }
    });
  });
});
