import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { getNavBarHtml } from "@rapidoc/prerender";
import {
  assertNoPageErrors,
  createTestServer,
  launchTestBrowser,
  loadHarness,
  waitForRender,
} from "../helpers/test-harness.js";

const SPEC = "/specs/11-shared-operations.yaml";

describe("E2E: operations in two tags, hidden operations and filter changes", () => {
  let server;
  let browser;
  let page;
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await createTestServer());
    browser = await launchTestBrowser();
    page = await browser.newPage();
  });

  after(async () => {
    await browser?.close();
    server?.close();
  });

  const load = (attributes) => loadHarness(page, baseUrl, { spec: SPEC, ...attributes });
  const waitForActive = (id) =>
    page.waitForFunction(
      (link) =>
        document
          .getElementById("thedoc")
          .shadowRoot.querySelector('[aria-current="true"]')
          ?.id.endsWith(link),
      id,
      { timeout: 4000 },
    );

  it("gives each copy of an operation in two tags its own id, and a click goes to that copy", async () => {
    await load({ "render-style": "read" });
    const ids = await page.evaluate(() =>
      [...document.getElementById("thedoc").shadowRoot.querySelectorAll("[id]")].map((el) => el.id),
    );
    assert.deepEqual(
      ids.filter((id, i) => id.includes("orders-of-user") && ids.indexOf(id) !== i),
      [],
      "no id is used twice",
    );
    await page.locator('rapi-doc a[href="#users--orders-of-user"]').click();
    await waitForActive("link-users--orders-of-user");
    assert.equal(await page.evaluate(() => location.hash), "#users--orders-of-user");
  });

  it("leaves x-internal and x-hidden operations and tags out of the body in every style", async () => {
    for (const style of ["read", "view", "focused"]) {
      await load({ "render-style": style });
      const text = await page.evaluate(
        () => document.getElementById("thedoc").shadowRoot.querySelector(".main-content").innerText,
      );
      assert.doesNotMatch(text, /purge users|audit|Staff only|invoices/i, style);
      if (style !== "focused") assert.match(text, /List users/, style);
    }
    // focused: a link to a hidden operation shows the start page
    await page.evaluate(() => document.getElementById("thedoc").scrollToPath("purge-users"));
    await waitForRender(page);
    const heading = await page.evaluate(
      () => document.getElementById("thedoc").shadowRoot.querySelector(".main-content").innerText,
    );
    assert.doesNotMatch(heading, /purge users/i);
    assert.match(heading, /Shared and hidden operations/);
  });

  it("shows the tag slot in focused", async () => {
    await load({ "render-style": "focused" });
    const shown = await page.evaluate(async () => {
      const doc = document.getElementById("thedoc");
      doc.innerHTML = '<p slot="tag--orders">About ordering</p>';
      await doc.scrollToPath("tag--orders");
      return Boolean(doc.querySelector("p").assignedSlot);
    });
    assert.ok(shown);
  });

  for (const style of ["read", "focused"]) {
    it(`${style}: when filter-operations removes the operation shown, goes to its tag, else to the start`, async () => {
      await load({ "render-style": style });
      const filter = async (value) => {
        await page.evaluate(
          (v) =>
            new Promise((resolve) => {
              const doc = document.getElementById("thedoc");
              doc.addEventListener("spec-loaded", resolve, { once: true });
              doc.setAttribute("filter-operations", v);
            }),
          value,
        );
        await waitForRender(page);
      };
      await page.evaluate(() => document.getElementById("thedoc").scrollToPath("create-order"));
      await waitForActive("link-create-order");
      await filter("!createOrder");
      await waitForActive("link-tag--orders");
      assert.equal(await page.evaluate(() => location.hash), "#tag--orders");

      // still there: the reader stays
      await page.evaluate(() => document.getElementById("thedoc").scrollToPath("list-orders"));
      await waitForActive("link-list-orders");
      await filter("listOrders, listUsers");
      await waitForActive("link-list-orders");

      await filter("listUsers");
      await waitForActive("link-overview");
      assert.equal(await page.evaluate(() => location.hash), "#overview");
      assertNoPageErrors(page);
    });
  }

  it("bindNavBar: Back returns to the tag, and to the operation, of the address", async () => {
    await load({ "show-side-nav": "false", "update-route": "false", "auto-height": "true" });
    const nav = await getNavBarHtml("tests/fixtures/specs/11-shared-operations.yaml", {
      basePath: "/apis/shop",
      routingMode: "tag-pages",
    });
    await page.evaluate((html) => {
      const sidebar = document.createElement("div");
      sidebar.id = "sidebar";
      sidebar.innerHTML = html;
      document.body.prepend(sidebar);
      document.getElementById("thedoc").bindNavBar(sidebar);
    }, nav);
    const go = (href) =>
      page.evaluate((h) => document.querySelector(`#sidebar a[href="${h}"]`).click(), href);
    const isCurrent = async (href) => {
      await page.waitForFunction(
        (h) => document.querySelector('#sidebar [aria-current="true"]')?.getAttribute("href") === h,
        href,
        { timeout: 4000 },
      );
      await page.waitForTimeout(400); // the scroll settles; the highlight must stay
      assert.deepEqual(
        await page.evaluate(() => [
          location.pathname + location.hash,
          document.querySelector('#sidebar [aria-current="true"]').getAttribute("href"),
        ]),
        [href, href],
      );
    };
    const stops = [
      "/apis/shop/orders",
      "/apis/shop/orders#orders-of-user",
      "/apis/shop/users",
      "/apis/shop/users#users--orders-of-user",
    ];
    for (const href of stops) {
      await go(href);
      await isCurrent(href);
    }
    for (const href of stops.slice(0, -1).reverse()) {
      await page.evaluate(() => history.back());
      await isCurrent(href);
    }
  });
});
