/**
 * The pages of an API in a browser: one tag at a time (render-style="tag", the portal's default), with
 * the portal's own addresses in <rapi-doc>'s links, and no page load between the tags of an API.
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
  responses: { 200: { description: "OK" } },
});
const shop = (version) => ({
  openapi: "3.1.0",
  info: { title: "Shop", version, description: "A shop." },
  tags: [
    { name: "Users", description: "People. See [refunding](#refund-order)." },
    { name: "Orders", description: "What people buy." },
  ],
  // Tag groups put the tag in front of every operation's ID
  "x-tagGroups": [{ name: "Store", tags: ["Users", "Orders"] }],
  paths: {
    "/users": { get: op("listUsers", ["Users"]), post: op("addUser", ["Users"]) },
    "/orders": {
      get: op("listOrders", ["Orders", "Users"]),
      post: op("refundOrder", ["Orders"]),
    },
    ...(version === "2" && { "/ping": { get: op("ping") } }),
  },
});

describe("API pages, one tag at a time", { skip: !findChromeExecutable() && "no Chrome" }, () => {
  let dir;
  let server;
  let browser;
  let baseUrl;
  let page;

  before(async () => {
    // Not the OS temp folder: Astro only compiles .astro files that share a parent folder with the root
    const tmpRoot = fileURLToPath(new URL("./.test-tmp/", import.meta.url));
    fs.mkdirSync(tmpRoot, { recursive: true });
    dir = fs.mkdtempSync(path.join(tmpRoot, "tag-pages-"));
    fs.mkdirSync(path.join(dir, "docs"));
    fs.writeFileSync(path.join(dir, "docs", "index.md"), "---\ntitle: Home\n---\nHello.\n");
    fs.writeFileSync(path.join(dir, "docs", "guide.md"), "---\ntitle: Guide\n---\nHow to.\n");
    for (const version of ["2", "1"])
      fs.writeFileSync(path.join(dir, `shop-${version}.json`), JSON.stringify(shop(version)));
    fs.writeFileSync(
      path.join(dir, "rapidoc.config.yaml"),
      JSON.stringify({
        site: { title: "S" },
        navigation: [
          { label: "Guide", items: ["guide"] },
          { label: "Shop", api: "shop" },
        ],
        apis: [
          {
            id: "shop",
            versions: [
              { spec: "./shop-2.json", version: "v2" },
              { spec: "./shop-1.json", version: "v1" },
            ],
          },
        ],
      }),
    );
    const outDir = path.join(dir, "out");
    await buildPortal(dir, { outDir });
    server = http.createServer((req, res) => {
      let file = path.join(outDir, decodeURIComponent(req.url.split("?")[0]));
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
    page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.loads = 0;
    page.on("load", () => (page.loads += 1));
  });
  afterEach(() => page.close());

  const state = () =>
    page.evaluate(() => {
      const root = document.querySelector("rapi-doc").shadowRoot;
      const text = (selector) => root.querySelector(selector)?.innerText.trim() || "";
      const href = (selector) => root.querySelector(selector)?.getAttribute("href") || "";
      return {
        address: location.pathname.replace(/\/$/, "") + location.hash,
        tag: text('[part~="section-tag-title"]'),
        operations: [...root.querySelectorAll('[part~="section-operation"]')].map((el) => el.id),
        previous: href('[part~="tag-pagination-previous"]'),
        next: href('[part~="tag-pagination-next"]'),
        current: document
          .querySelector('.portal-api-nav [aria-current="true"]')
          ?.getAttribute("href"),
      };
    });
  /** Waits until the page shows an address, and checks that it stays there. */
  const settlesOn = async (address, tag) => {
    await page
      .waitForFunction(
        ([a, t]) => {
          const title = document
            .querySelector("rapi-doc")
            ?.shadowRoot?.querySelector('[part~="section-tag-title"]');
          return (
            location.pathname.replace(/\/$/, "") + location.hash === a &&
            (title?.innerText.trim() || "") === t
          );
        },
        [address, tag],
        { timeout: 8000 },
      )
      .catch(() => {});
    await page.waitForTimeout(400);
    const now = await state();
    assert.deepEqual([now.address, now.tag], [address, tag]);
    return now;
  };
  const open = async (address, tag, settled = address) => {
    await page.goto(baseUrl + address, { waitUntil: "load" });
    return settlesOn(settled, tag);
  };
  const click = (selector) => page.locator(`rapi-doc ${selector}`).first().click();

  it("a tag's address shows that tag alone, with links to its neighbours' pages", async () => {
    const users = await open("/apis/shop/users", "Users");
    assert.deepEqual(users.operations, [
      "users--list-users",
      "users--add-user",
      "users--list-orders",
    ]);
    assert.equal(users.previous, "/apis/shop#overview");
    assert.equal(users.next, "/apis/shop/orders");
    assert.equal(users.current, "/apis/shop/users");
  });

  it("previous, next and Back change the address and the tag without loading a page", async () => {
    await open("/apis/shop/users", "Users");
    await click('[part~="tag-pagination-next"]');
    assert.equal((await settlesOn("/apis/shop/orders", "Orders")).current, "/apis/shop/orders");
    await click('[part~="tag-pagination-next"]');
    await settlesOn("/apis/shop/general", "General");
    await page.evaluate(() => history.back());
    await settlesOn("/apis/shop/orders", "Orders");
    await page.evaluate(() => history.back());
    assert.equal((await settlesOn("/apis/shop/users", "Users")).current, "/apis/shop/users");
    await page.evaluate(() => history.forward());
    await settlesOn("/apis/shop/orders", "Orders");
    assert.equal(page.loads, 1);
  });

  it("a link in a description, and one in the sidebar, go to the other tag's operation", async () => {
    await open("/apis/shop/users", "Users");
    await click('[part~="section-tag"] a.anchor-link');
    await settlesOn("/apis/shop/orders#refund-order", "Orders");
    await page.click('.portal-api-nav a[href="/apis/shop/users#add-user"]');
    await settlesOn("/apis/shop/users#add-user", "Users");
    await page.evaluate(() => history.back());
    await settlesOn("/apis/shop/orders#refund-order", "Orders");
    assert.equal(page.loads, 1);
  });

  it("a page that opens at an operation marks that operation in the sidebar", async () => {
    // Short enough for the pre-rendered page to scroll to the operation before <rapi-doc> takes over
    await page.setViewportSize({ width: 1280, height: 330 });
    const orders = await open("/apis/shop/orders#refund-order", "Orders");
    assert.ok((await page.evaluate(() => scrollY)) > 0, "the page is scrolled");
    assert.equal(orders.current, "/apis/shop/orders#refund-order");
  });

  it("the sidebar's list is as the reader left it after a page load", async () => {
    // Short enough for the list to scroll; the active item stays in view, so bindNavBar leaves it
    await page.setViewportSize({ width: 1280, height: 330 });
    await open("/apis/shop/users", "Users");
    const list = page.locator(".portal-api-nav .nav-scroll");
    const top = await list.evaluate((el) => {
      el.scrollTop = 30;
      return el.scrollTop;
    });
    assert.ok(top > 0, "the list scrolls in this viewport");
    await page.reload();
    assert.equal(await list.evaluate((el) => el.scrollTop), top);
    // And a tag they closed stays closed
    const closed = () =>
      list.evaluate((el) =>
        [...el.querySelectorAll(".nav-bar-tag-and-paths.collapsed .nav-bar-tag-title")].map(
          (a) => a.id,
        ),
      );
    await page.click(".portal-api-nav .nav-bar-tag:has(#link-tag--orders) .nav-bar-tag-icon");
    assert.deepEqual(await closed(), ["link-tag--orders"]);
    await page.reload();
    assert.deepEqual(await closed(), ["link-tag--orders"]);
    // Another version (or API) has a state of its own, and this one's is still there on the way back
    const left = await list.evaluate((el) => el.scrollTop);
    await page.goto(`${baseUrl}/apis/shop/v1/users`);
    assert.equal(await list.evaluate((el) => el.scrollTop), 0);
    assert.deepEqual(await closed(), []);
    await page.goto(`${baseUrl}/apis/shop/users`);
    assert.equal(await list.evaluate((el) => el.scrollTop), left);
    assert.deepEqual(await closed(), ["link-tag--orders"]);
    // A tag is open again once they open it, also when the page's HTML has it closed
    await page.route("**/apis/shop/users", async (route) => {
      const response = await route.fetch();
      const html = (await response.text()).replaceAll(
        "nav-bar-tag-and-paths expanded",
        "nav-bar-tag-and-paths collapsed",
      );
      await route.fulfill({ response, body: html });
    });
    await page.click(".portal-api-nav .nav-bar-tag:has(#link-tag--orders) .nav-bar-tag-icon");
    await page.reload();
    assert.deepEqual(await closed(), []);
  });

  it("an API's tab goes back to the operation the reader had open, and from the API to its first page", async () => {
    const tab = (label) => page.click(`.portal-tabs a:has-text("${label}")`);
    await open("/apis/shop/orders#refund-order", "Orders");
    await tab("Guide");
    await page.waitForURL("**/docs/guide/**");
    // Opened in a new tab first: the link still knows whose page it goes to
    await page.evaluate(() => {
      const link = document.querySelector(".portal-tabs a[href='/apis/shop']");
      link.addEventListener("click", (event) => event.preventDefault(), { once: true });
      link.click();
    });
    await tab("Shop");
    const back = await settlesOn("/apis/shop/orders#refund-order", "Orders");
    assert.equal(back.current, "/apis/shop/orders#refund-order");
    await tab("Shop");
    await settlesOn("/apis/shop", "");
  });

  it("an operation in two tags: its #hash is looked up in the tag of the address", async () => {
    // The short anchor is the first tag's; the sidebar links the second copy by its full ID
    const users = await open("/apis/shop/users#list-orders", "Users");
    assert.equal(users.current, "/apis/shop/users#list-orders");
    const full = "/apis/shop/orders#orders--list-orders";
    assert.equal((await open("/apis/shop/orders#list-orders", "Orders", full)).current, full);
  });

  it("operations without a tag have a page, and their old addresses still work", async () => {
    const general = await open("/apis/shop/general", "General");
    assert.deepEqual(general.operations, ["ping"]);
    await open("/apis/shop#ping", "General", "/apis/shop/general#ping");
  });

  it("the tag list of the first page links to the tags' pages", async () => {
    await open("/apis/shop", "");
    const links = await page
      .locator('rapi-doc [part~="section-tag-list"] a')
      .evaluateAll((all) => all.map((a) => a.getAttribute("href")));
    assert.deepEqual(links, ["/apis/shop/users", "/apis/shop/orders", "/apis/shop/general"]);
    await click('[part~="section-tag-list"] a[href$="/orders"]');
    await settlesOn("/apis/shop/orders", "Orders");
    assert.equal(page.loads, 1);
  });

  it("the version picker and note keep the tag the reader has moved to", async () => {
    await open("/apis/shop/users", "Users");
    await click('[part~="tag-pagination-next"]');
    await settlesOn("/apis/shop/orders", "Orders");
    await page.selectOption("#portal-api-version-select", "/apis/shop/v1");
    await settlesOn("/apis/shop/v1/orders", "Orders");
    await click('[part~="tag-pagination-previous"]');
    await settlesOn("/apis/shop/v1/users", "Users");
    await page.click("#portal-api-current-version");
    await settlesOn("/apis/shop/users", "Users");
    // A tag the other version doesn't have: its overview
    await open("/apis/shop/general", "General");
    await page.selectOption("#portal-api-version-select", "/apis/shop/v1");
    await settlesOn("/apis/shop/v1", "");
  });
});
