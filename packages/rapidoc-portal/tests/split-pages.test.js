/**
 * `splitByTag` in a browser: a tag's page has only its part of the spec, moving to another tag loads that
 * tag's page, and addresses, Back and old links work as without the split.
 */
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPortal } from "../src/index.js";
import { findChromeExecutable, launchTestBrowser } from "../../../tests/helpers/test-harness.js";

const op = (operationId, tags, description) => ({
  operationId,
  summary: operationId,
  description,
  ...(tags && { tags }),
  responses: {
    200: {
      description: "OK",
      content: { "application/json": { schema: { $ref: `#/components/schemas/${operationId}` } } },
    },
  },
});
const schema = (name) => ({
  type: "object",
  properties: { [`${name}Field`]: { type: "string", description: "y".repeat(2000) } },
});
const NAMES = ["listUsers", "addUser", "listOrders", "refundOrder", "ping"];
const SHOP = {
  openapi: "3.1.0",
  info: { title: "Shop", version: "1", description: "A shop. See [refunds](#refund-order)." },
  tags: [
    { name: "Users", description: "People. See [refunding](#refund-order)." },
    { name: "Orders", description: "What people buy." },
  ],
  paths: {
    "/users": { get: op("listUsers", ["Users"]), post: op("addUser", ["Users"]) },
    "/orders": { get: op("listOrders", ["Orders"]), post: op("refundOrder", ["Orders"]) },
    "/ping": { get: op("ping") },
  },
  components: { schemas: Object.fromEntries(NAMES.map((name) => [name, schema(name)])) },
};

describe("splitByTag pages", { skip: !findChromeExecutable() && "no Chrome" }, () => {
  let dir;
  let server;
  let browser;
  let baseUrl;
  let page;
  let requests;

  before(async () => {
    // Not the OS temp folder: Astro only compiles .astro files that share a parent folder with the root
    const tmpRoot = fileURLToPath(new URL("./.test-tmp/", import.meta.url));
    fs.mkdirSync(tmpRoot, { recursive: true });
    dir = fs.mkdtempSync(path.join(tmpRoot, "split-pages-"));
    fs.mkdirSync(path.join(dir, "docs"));
    fs.writeFileSync(path.join(dir, "docs", "index.md"), "---\ntitle: Home\n---\nHello.\n");
    fs.writeFileSync(path.join(dir, "shop.json"), JSON.stringify(SHOP));
    fs.writeFileSync(
      path.join(dir, "rapidoc.config.yaml"),
      JSON.stringify({
        site: { title: "S" },
        apis: [{ id: "shop", spec: "./shop.json", splitByTag: true }],
      }),
    );
    const outDir = path.join(dir, "out");
    await buildPortal(dir, { outDir });
    server = http.createServer((req, res) => {
      const pathname = decodeURIComponent(req.url.split("?")[0]);
      requests.push(pathname);
      let file = path.join(outDir, pathname);
      if (fs.existsSync(file) && fs.statSync(file).isDirectory())
        file = path.join(file, "index.html");
      if (!fs.existsSync(file)) return res.writeHead(404).end();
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
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });
  beforeEach(async () => {
    requests = [];
    page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.loads = 0;
    page.on("load", () => (page.loads += 1));
  });
  afterEach(() => page.close());

  /** Waits until the page shows an address with a tag's operations, and checks that it stays there. */
  const settlesOn = async (address, tag, operations) => {
    const look = () => {
      const root = document.querySelector("rapi-doc")?.shadowRoot;
      return [
        location.pathname.replace(/\/$/, "") + location.hash,
        root?.querySelector('[part~="section-tag-title"]')?.innerText.trim() || "",
        [...(root?.querySelectorAll('[part~="section-operation"]') || [])].map((el) => el.id),
      ];
    };
    const wanted = [address, tag, operations];
    const until = Date.now() + 8000;
    let now;
    do {
      await page.waitForTimeout(100);
      now = await page.evaluate(look).catch(() => null); // while a page loads
    } while (JSON.stringify(now) !== JSON.stringify(wanted) && Date.now() < until);
    await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(look), wanted);
  };
  const USERS = ["/apis/shop/users", "Users", ["list-users", "add-user"]];
  const ORDERS = ["/apis/shop/orders", "Orders", ["list-orders", "refund-order"]];
  const open = (address) => page.goto(baseUrl + address, { waitUntil: "load" });
  const click = (selector) => page.locator(`rapi-doc ${selector}`).first().click();

  it("a tag's page has its operations in full, without loading the spec", async () => {
    await open("/apis/shop/users");
    await settlesOn(...USERS);
    assert.ok((await page.getByText("listUsersField").count()) > 0, "with its schemas");
    assert.ok(!requests.some((url) => url.startsWith("/specs/")), "no request for the spec");
    const own = fs.readFileSync(path.join(dir, "out", "apis/shop/users/index.html"), "utf8");
    assert.ok(own.includes("addUserField") && !own.includes("refundOrderField"));
    // The download is still the whole spec
    assert.equal(await page.getAttribute("rapi-doc", "spec-url"), "/specs/shop.json");
  });

  it("next, a link in a description, the sidebar and Back load the other tag's page", async () => {
    await open("/apis/shop/users");
    await settlesOn(...USERS);
    await click('[part~="tag-pagination-next"]');
    await settlesOn(...ORDERS);
    assert.equal(page.loads, 2);
    // Back to the end of the page, where "next" was clicked
    await page.goBack();
    await settlesOn("/apis/shop/users#add-user", ...USERS.slice(1));
    await click('[part~="section-tag"] a.anchor-link');
    await settlesOn("/apis/shop/orders#refund-order", ...ORDERS.slice(1));
    await page.click('.portal-api-nav a[href="/apis/shop/users#add-user"]');
    await settlesOn("/apis/shop/users#add-user", ...USERS.slice(1));
    await page.goBack();
    await settlesOn("/apis/shop/orders#refund-order", ...ORDERS.slice(1));
  });

  it("pointing at a link fetches the tag's page early, once", async () => {
    await open("/apis/shop/users");
    await settlesOn(...USERS);
    const next = page.locator('rapi-doc [part~="tag-pagination-next"]').first();
    await next.hover();
    await page.waitForTimeout(400);
    await page.locator('.portal-api-nav a[href="/apis/shop/users#add-user"]').hover();
    await next.hover();
    await page.waitForTimeout(400);
    assert.equal(requests.filter((url) => url.startsWith("/apis/shop/orders")).length, 1);
  });

  it("the overview lists every tag with its count, and is there without a page load", async () => {
    await open("/apis/shop/users");
    await settlesOn(...USERS);
    await click('[part~="tag-pagination-previous"]');
    await settlesOn("/apis/shop#overview", "", []);
    assert.equal(page.loads, 1);
    const list = page.locator('rapi-doc [part~="section-tag-list"]');
    assert.equal(
      (await list.innerText()).match(/\d operations?/g).join(),
      "2 operations,2 operations,1 operation",
    );
    await click('[part~="section-tag-list"] a[href$="/orders"]');
    await settlesOn(...ORDERS);
    await page.goBack();
    await settlesOn("/apis/shop#overview", "", []);
  });

  it("an operation's old address, on the overview, goes to its tag's page; Back leaves", async () => {
    await open("/catalog");
    await open("/apis/shop#refund-order");
    await settlesOn("/apis/shop/orders#refund-order", ...ORDERS.slice(1));
    await page.goBack();
    await page.waitForURL("**/catalog*");
  });
});
