import { describe, it, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { getNavBarHtml } from "@rapidoc/prerender";
import {
  assertNoPageErrors,
  createTestServer,
  launchTestBrowser,
  loadHarness,
  waitForRender,
} from "../helpers/test-harness.js";

const NESTED = "/specs/12-nested-tags.yaml";

describe('E2E: render-style="tag"', () => {
  let server;
  let browser;
  let page;
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await createTestServer());
    browser = await launchTestBrowser();
  });

  // A tab for each test: a tab keeps 50 history entries, after which `history.length` stops counting
  beforeEach(async () => {
    page = await browser.newPage();
  });

  afterEach(async () => {
    await page.close();
  });

  after(async () => {
    await browser?.close();
    server?.close();
  });

  const load = (attributes) =>
    loadHarness(page, baseUrl, { spec: NESTED, "render-style": "tag", ...attributes });

  /** What is on screen: the tag, its operations, what is above the title, and the links at the end. */
  const shown = () =>
    page.evaluate(() => {
      const root = document.getElementById("thedoc").shadowRoot;
      const text = (selector) =>
        root.querySelector(selector)?.innerText.replace(/\s+/g, " ").trim() || "";
      const link = (side) => root.querySelector(`[part="tag-pagination-${side}"]`);
      return {
        title: text('[part~="section-tag-title"]'),
        operations: [...root.querySelectorAll('[part~="section-operation"]')].map((el) => el.id),
        parents: text('[part="section-tag-parents"]'),
        introductions: [...root.querySelectorAll('[part="section-tag-group"]')].map((el) =>
          el.innerText.replace(/\s+/g, " ").trim(),
        ),
        summary: text('[part="section-tag-operations"]'),
        previous: link("previous")?.getAttribute("href") || "",
        next: link("next")?.getAttribute("href") || "",
      };
    });

  const hash = () => page.evaluate(() => location.hash);

  /** Waits until the page of this tag (or section) is on screen and the scroll has ended. */
  async function waitForPage(id) {
    await page.waitForFunction(
      (pageId) => document.getElementById("thedoc").shadowRoot.getElementById(pageId),
      id,
      { timeout: 4000 },
    );
    await waitForRender(page);
    await page.waitForTimeout(150);
  }

  const goTo = async (id, pageId = id) => {
    await page.evaluate((target) => document.getElementById("thedoc").scrollToPath(target), id);
    await waitForPage(pageId);
  };

  const distanceFromTop = (id) =>
    page.evaluate((elementId) => {
      const root = document.getElementById("thedoc").shadowRoot;
      const content = root.querySelector(".main-content");
      return Math.round(
        root.getElementById(elementId).getBoundingClientRect().top -
          content.getBoundingClientRect().top,
      );
    }, id);

  it("starts on the overview and shows one tag at a time, with its operations in full", async () => {
    await load();
    const overview = await page.evaluate(() => {
      const root = document.getElementById("thedoc").shadowRoot;
      return [
        Boolean(root.getElementById("overview")),
        root.querySelectorAll("api-request").length,
      ];
    });
    assert.deepEqual(overview, [true, 0]);
    assert.equal(await hash(), "#overview");

    await page.locator("rapi-doc a#link-tag--orders").click();
    await waitForPage("tag--orders");
    const orders = await shown();
    assert.equal(orders.title, "Orders");
    assert.deepEqual(orders.operations, ["list-orders", "create-order", "get-order"]);
    assert.equal(orders.summary, "3 operations · 2 GET · 1 POST");
    assert.equal(await hash(), "#tag--orders");
    assertNoPageErrors(page);
  });

  it("gives every tag with operations a page, and shows where it is in nested tags", async () => {
    await load({ "show-unused-tags": "true" });
    await goTo("tag--orders");
    const orders = await shown();
    assert.equal(orders.parents, "Store › Orders");
    assert.deepEqual(orders.introductions, ["STORE Everything about the store."]);

    // "Returns" has no operations: its description is on the first page below it
    await goTo("tag--refunds");
    const refunds = await shown();
    assert.equal(refunds.parents, "Store › Returns › Refunds");
    assert.deepEqual(refunds.introductions, ["RETURNS What comes back."]);
    assert.deepEqual(refunds.operations, ["list-refunds"], "only the tag's own operations");
    assert.equal(refunds.summary, "", "one operation needs no count");

    await goTo("tag--exchanges");
    assert.deepEqual((await shown()).introductions, []);

    await goTo("tag--guide");
    const guide = await shown();
    assert.equal(guide.title, "Guide");
    assert.deepEqual(guide.operations, []);
    assert.equal(guide.parents, "");
  });

  it("goes through every page with previous and next, in the order of the sidebar", async () => {
    await load();
    const visited = [];
    for (let i = 0; i < 12; i++) {
      const { next } = await shown();
      if (!next) break;
      visited.push(next);
      await page.locator('rapi-doc [part="tag-pagination-next"]').click();
      await waitForPage(next.slice(1));
    }
    assert.deepEqual(visited, [
      "#tag--orders",
      "#tag--refunds",
      "#tag--exchanges",
      "#tag--shipping",
    ]);
    assert.equal((await shown()).previous, "#tag--exchanges");
    // The link that was clicked is gone, so the focus is on the new title
    const focused = await page.evaluate(() =>
      document.getElementById("thedoc").shadowRoot.activeElement?.innerText.trim(),
    );
    assert.equal(focused, "Shipping");
  });

  for (const style of ["tag", "focused"]) {
    it(`shows the overview, servers and authentication on one page (${style})`, async () => {
      await page.setViewportSize({ width: 1280, height: 250 });
      await load({ "render-style": style });
      const sections = () =>
        page.evaluate(() => {
          const root = document.getElementById("thedoc").shadowRoot;
          return [...root.querySelectorAll("#overview, #servers, #auth")].map((el) => el.id);
        });
      const waitForActive = (id) =>
        page.waitForFunction(
          (linkId) =>
            document
              .getElementById("thedoc")
              .shadowRoot.querySelector('.nav-bar [aria-current="true"]')?.id === linkId,
          id,
          { timeout: 3000 },
        );
      assert.deepEqual(await sections(), ["overview", "servers", "auth"]);
      const before = await page.evaluate(() => history.length);
      await page.locator("rapi-doc #link-auth").click();
      await page.waitForFunction(() => location.hash === "#auth", null, { timeout: 3000 });
      assert.deepEqual(await sections(), ["overview", "servers", "auth"]);
      await waitForActive("link-auth");
      assert.equal(await page.evaluate(() => history.length), before, "the same page");

      // The sidebar follows the scroll
      await page.waitForTimeout(1200);
      await page.mouse.move(900, 200);
      for (let i = 0; i < 10; i++) {
        await page.mouse.wheel(0, -120);
        await page.waitForTimeout(40);
      }
      await page.waitForFunction(() => location.hash === "#overview", null, { timeout: 3000 });
      await waitForActive("link-overview");

      // Without the overview, a link to the servers still opens them
      await load({ "render-style": style, "show-info": "false", "goto-path": "servers" });
      await waitForPage("servers");
      assert.deepEqual(await sections(), ["servers", "auth"]);
      assertNoPageErrors(page);
      await page.setViewportSize({ width: 1280, height: 720 });
    });
  }

  it("lists the tags on the first page, with every level of nesting", async () => {
    await load();
    const list = page.locator('rapi-doc [part="section-tag-list"]');
    // Each row with its depth: parents without operations have a row too, but no link
    const rows = await list.locator(".tag-list-row").evaluateAll((els) =>
      els.map((el) => {
        let depth = 0;
        for (let ul = el.closest("ul"); ul; ul = ul.parentElement.closest("ul")) depth += 1;
        const text = el.innerText.replace(/\s+/g, " ").trim();
        return `${depth} ${el.getAttribute("href") || "-"} ${text}`;
      }),
    );
    assert.deepEqual(rows, [
      "1 - Store Everything about the store.",
      "2 #tag--orders Orders Orders of the store. See ship. 3 operations",
      "2 - Returns What comes back.",
      "3 #tag--refunds Refunds Money back. 1 operation",
      "3 #tag--exchanges Exchanges 1 operation",
      "1 #tag--shipping Shipping Parcels. 2 operations",
    ]);

    // One line per tag: the description goes on after the name, which looks the same on every tag
    const layout = await list.locator(".tag-list-row").evaluateAll((els) =>
      els.map((el) => {
        const [name, text] = [".tag-list-name", ".tag-list-description"].map((part) =>
          el.querySelector(part),
        );
        const [a, b] = [name.getBoundingClientRect(), text.getBoundingClientRect()];
        return {
          color: getComputedStyle(name).color,
          gap: text.textContent ? Math.round(b.left - a.right) : 10,
          oneLine: !text.textContent || Math.abs(a.top - b.top) < 2,
        };
      }),
    );
    for (const row of layout) assert.deepEqual(row, { ...layout[0], gap: 10, oneLine: true });

    // Pointing at a parent makes the line of its own children stand out, and no other
    const lines = () =>
      list
        .locator(".tag-list-children")
        .evaluateAll((els) => els.map((el) => getComputedStyle(el).borderInlineStartColor));
    const [store, returns] = await lines();
    assert.equal(store, returns);
    await list.locator('.tag-list-row:has-text("Returns")').hover();
    const hovered = await lines();
    assert.equal(hovered[0], store);
    assert.notEqual(hovered[1], returns);
    // A tag with a page of its own also gets the primary color, as the link it is
    const colorOf = (label) =>
      list
        .locator(`.tag-list-name:text-is("${label}")`)
        .evaluate((el) => getComputedStyle(el).color);
    assert.equal(await colorOf("Returns"), await colorOf("Orders"));
    await list.locator('.tag-list-row:has-text("Orders")').hover();
    assert.notEqual(await colorOf("Returns"), await colorOf("Orders"));

    // Multiline: whole descriptions with their links, outside the row's own link; like on schemas
    const toggle = list.locator("button");
    assert.equal(await toggle.getAttribute("aria-label"), "Show full descriptions");
    assert.equal(await list.locator(".m-markdown").count(), 0);
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-label"), "Show one line of each description");
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    assert.equal(await list.locator(".tag-list-row").count(), 6, "the same rows");
    assert.equal(await list.locator(".m-markdown").count(), 5, "one for each description");
    assert.equal(await list.locator("a a").count(), 0);
    await list.locator('.m-markdown a:has-text("ship")').click();
    await waitForPage("ship-parcel");
    await goTo("overview");
    await toggle.click();
    assert.equal(await list.locator(".m-markdown").count(), 0);

    await list.locator('a[href="#tag--refunds"]').click();
    await waitForPage("tag--refunds");
    assert.equal(await list.count(), 0);
    assert.equal(await hash(), "#tag--refunds");

    await load({ "show-tag-list": "false" });
    assert.equal(await list.count(), 0, "show-tag-list");
    await load({ "show-tag-list": "count" });
    assert.equal((await list.innerText()).trim(), "4 tags · 7 operations");
    assert.equal(await list.locator("a, h2").count(), 0, "one line in place of the list");
    await load({ "show-tag-list": "chips" });
    // Nested tags: a card for each tag of the first level, and every tag below it as a chip in it
    const cards = await list.locator(".tag-card").evaluateAll((els) =>
      els.map((el) => ({
        title: el.querySelector(".tag-card-title").innerText.replace(/\s+/g, " ").trim(),
        href: el.querySelector(".tag-card-title a")?.getAttribute("href") || null,
        chips: [...el.querySelectorAll(".tag-chip")].map(
          (chip) => `${chip.getAttribute("href")} ${chip.innerText.replace(/\s+/g, " ").trim()}`,
        ),
      })),
    );
    assert.deepEqual(cards, [
      {
        title: "Store",
        href: null,
        chips: [
          "#tag--orders Orders 3",
          "#tag--refunds Returns / Refunds 1",
          "#tag--exchanges Returns / Exchanges 1",
        ],
      },
      { title: "Shipping 2", href: "#tag--shipping", chips: [] },
    ]);
    assert.equal(
      await list.locator('a[href="#tag--refunds"]').getAttribute("aria-label"),
      "Returns / Refunds 1 operation",
    );
    // The name of a card is a link, marked with a dotted line, only when the tag has a page
    const underline = await list
      .locator(".tag-card-title a")
      .evaluate((el) => getComputedStyle(el).textDecorationStyle);
    assert.equal(underline, "dotted");
    // A long name: the chip stays one line and inside its card, the parents cut before the name
    await page.evaluate(async () => {
      const get = (tag) => ({ get: { tags: [tag], responses: {} } });
      const parent = "Enterprise organization administration and identity management";
      const child = "Self-hosted runner groups for an organization";
      const tags = [{ name: "Short" }, { name: parent }, { name: child, parent }];
      tags.push({ name: "Repository access to a runner group", parent: child });
      await document.getElementById("thedoc").loadSpec({
        openapi: "3.2.0",
        info: { title: "T", version: "1" },
        tags,
        paths: Object.fromEntries(tags.map(({ name }, i) => [`/p${i}`, get(name)])),
      });
    });
    const longCard = list.locator(".tag-card:has(.tag-chip)");
    await longCard.locator(".tag-chip").nth(1).waitFor();
    const long = await longCard.evaluate((card) => {
      const { right } = card.getBoundingClientRect();
      const chips = [...card.querySelectorAll(".tag-chip")];
      const isCut = (el) => el.scrollWidth > el.clientWidth;
      return {
        heights: [...new Set(chips.map((chip) => Math.round(chip.getBoundingClientRect().height)))],
        inside: chips.every((chip) => chip.getBoundingClientRect().right <= right),
        parentsCut: isCut(chips[1].querySelector(".tag-chip-parents")),
        title: chips[1].getAttribute("title"),
      };
    });
    assert.equal(long.heights.length, 1, `one line each: ${long.heights}`);
    assert.ok(long.heights[0] < 30, `one line: ${long.heights[0]}px`);
    assert.ok(long.inside, "inside the card");
    assert.ok(long.parentsCut, "the parents are cut first");
    assert.equal(
      long.title,
      "Self-hosted runner groups for an organization / Repository access to a runner group",
    );
    // auto: the list for a few tags or nested ones, chips for many (the test below loads 31)
    await load({ "show-tag-list": "auto" });
    assert.equal(await list.locator(".tag-list-row").count(), 6, "auto: a list for 4 tags");
    await page.evaluate(async () => {
      const get = (tag) => ({ get: { tags: [tag], responses: {} } });
      const names = Array.from({ length: 20 }, (_, i) => `t${i}`);
      await document.getElementById("thedoc").loadSpec({
        openapi: "3.2.0",
        info: { title: "T", version: "1" },
        tags: names.map((name, i) => ({ name, ...(i > 0 ? { parent: "t0" } : {}) })),
        paths: Object.fromEntries(names.map((name) => [`/${name}`, get(name)])),
      });
    });
    assert.equal(await list.locator(".tag-list-row").count(), 20, "auto: a list for nested tags");
    assert.equal(await list.locator(".tag-chip").count(), 0);
    await load({ "show-tag-list": "chips" });
    await list.locator('a[href="#tag--refunds"]').click();
    await waitForPage("tag--refunds");
    await load({ "show-tag-list": "true" });
    assert.equal(await list.locator(".tag-list-row").count(), 6, "true is the same as list");
    await load({ "show-info": "false", "goto-path": "servers" });
    await waitForPage("servers");
    assert.equal(await list.count(), 0, "only with the overview");
  });

  it("offers whole descriptions when the width cuts one, and not when they fit", async () => {
    await page.setViewportSize({ width: 1400, height: 800 });
    await load();
    const toggle = page.locator('rapi-doc [part="tag-list-toggle"]');
    const loadTags = (...descriptions) =>
      page.evaluate(async (texts) => {
        const tags = texts.map((description, i) => ({ name: `t${i}`, description }));
        const paths = Object.fromEntries(
          tags.map(({ name }) => [`/${name}`, { get: { tags: [name], responses: {} } }]),
        );
        const info = { title: "T", version: "1" };
        await document.getElementById("thedoc").loadSpec({ openapi: "3.1.0", info, tags, paths });
      }, descriptions);
    // One line at this width, and too long for a phone
    await loadTags("Short.", "Some thirteen characters. ".repeat(3));
    await page.waitForTimeout(300);
    assert.equal(await toggle.count(), 0, "it fits");
    await page.setViewportSize({ width: 390, height: 800 });
    await toggle.waitFor({ timeout: 3000 });
    await toggle.click();
    await page.waitForTimeout(200);
    assert.equal(await page.locator("rapi-doc .tag-list-markdown").count(), 2);
    assert.equal(await toggle.count(), 1, "stays, to go back");
    await toggle.click();
    await page.setViewportSize({ width: 1400, height: 800 });
    await toggle.waitFor({ state: "detached", timeout: 3000 });

    // A long name is cut too, with the whole one in its tooltip, and is whole when expanded
    const longName = "a-tag-with-a-very-long-name-that-does-not-fit-on-one-line".repeat(3);
    await page.evaluate(async (name) => {
      const paths = {
        "/a": { get: { tags: [name], responses: {} } },
        "/b": { get: { tags: ["b"], responses: {} } },
      };
      const spec = { openapi: "3.1.0", info: { title: "T", version: "1" }, paths };
      await document
        .getElementById("thedoc")
        .loadSpec({ ...spec, tags: [{ name }, { name: "b" }] });
    }, longName);
    await toggle.waitFor({ timeout: 3000 });
    const name = page.locator("rapi-doc .tag-list-name").first();
    const isCut = () => name.evaluate((el) => el.scrollWidth > el.clientWidth);
    assert.equal(await isCut(), true);
    assert.equal(await name.getAttribute("title"), longName);
    await toggle.click();
    await page.waitForTimeout(200);
    assert.equal(await isCut(), false);
    assertNoPageErrors(page);
  });

  it("has the tag list, a tag's operations and the top link in focused style too", async () => {
    const focused = { "render-style": "focused" };
    const list = page.locator('rapi-doc [part="section-tag-list"]');
    const top = page.locator('rapi-doc [part="tag-pagination-top"]');
    const topLink = async () => (await top.innerText()).replace(/\s+/g, " ").trim();
    await load({ ...focused, "show-tag-list": "false" });
    assert.equal(await list.count(), 0);

    await load({ ...focused, "show-tag-operations": "list" });
    assert.equal(await list.locator("a").count(), 4);
    assert.equal(await top.count(), 0, "nothing comes before the first page");
    await list.locator('a[href="#tag--orders"]').click();
    await waitForPage("tag--orders");
    assert.equal(await topLink(), "← Overview");
    const operations = page.locator('rapi-doc [part="section-tag-operations"] a');
    assert.equal(await operations.count(), 3);

    // An operation: the link is in view, and goes to the operation before, then to the tag
    await page.setViewportSize({ width: 1280, height: 420 });
    await operations.nth(1).click();
    await waitForPage("create-order");
    const box = await top.boundingBox();
    assert.ok(box.y >= 0 && box.y < 200, `the link is at ${box.y}px`);
    await top.click();
    await waitForPage("list-orders");
    assert.equal(await topLink(), "← Orders");
    await top.click();
    await waitForPage("tag--orders");
    assert.equal(await hash(), "#tag--orders");

    await load({ ...focused, "show-tag-operations": "false", "goto-path": "tag--orders" });
    assert.equal((await shown()).summary, "");
    // The tag has one operation, and it is not on the page
    await load({ ...focused, "goto-path": "tag--refunds" });
    assert.equal((await shown()).summary, "1 operation · 1 GET");

    // The address does not follow the reader: the same link works a second time
    await load({ ...focused, "update-route": "false", "goto-path": "create-order" });
    for (let i = 0; i < 2; i += 1) {
      await goTo("create-order");
      await top.click();
      await waitForPage("list-orders");
    }
    assertNoPageErrors(page);
  });

  it("has a small link to the page before at the top of a tag", async () => {
    await load();
    const top = page.locator('rapi-doc [part="tag-pagination-top"]');
    assert.equal(await top.count(), 0, "nothing comes before the first page");
    await goTo("tag--refunds");
    assert.equal((await top.innerText()).replace(/\s+/g, " ").trim(), "← Orders");
    await top.click();
    await waitForPage("tag--orders");
    assert.equal(await hash(), "#tag--orders");
    assert.equal(
      await page.evaluate(
        () => document.getElementById("thedoc").shadowRoot.querySelector(".main-content").scrollTop,
      ),
      0,
    );
    assert.equal((await top.innerText()).replace(/\s+/g, " ").trim(), "← Overview");
    await page.goBack();
    await waitForPage("tag--refunds");
  });

  it("does not underline the previous and next links on hover", async () => {
    await load();
    const next = page.locator('rapi-doc [part="tag-pagination-next"]');
    await next.hover();
    assert.equal(await next.evaluate((el) => getComputedStyle(el).textDecorationLine), "none");
  });

  it("goes to an operation of another tag from a description, and Back returns to the tag before", async () => {
    await load();
    await page.locator('rapi-doc #overview a[href$="#tag--orders"]').click();
    await waitForPage("tag--orders");
    await page.locator('rapi-doc #tag--orders a[href$="#ship-parcel"]').click();
    await waitForPage("ship-parcel");
    assert.equal((await shown()).title, "Shipping");
    assert.equal(await hash(), "#ship-parcel");
    await goTo("list-parcels");
    await page.goBack();
    await waitForPage("tag--orders");
    assert.equal(await hash(), "#tag--orders", "moving inside a tag adds no history entry");
    await page.goBack();
    await waitForPage("overview");
    await page.goForward();
    await waitForPage("tag--orders");
    assert.equal(await hash(), "#tag--orders");
  });

  it("opens the tag of a link in the address, of goto-path and of an operation's method and path", async () => {
    await load({ "goto-path": "create-order" });
    await waitForPage("tag--orders");
    assert.ok(Math.abs(await distanceFromTop("create-order")) < 3);

    await goTo("get-refunds", "tag--refunds");
    assert.equal(await hash(), "#list-refunds");

    await page.goto("about:blank");
    await page.goto(`${baseUrl}/test-harness.html?spec=${NESTED}&render-style=tag#get-order`);
    await waitForPage("tag--orders");
    assert.equal(await hash(), "#get-order");
    assert.equal((await shown()).title, "Orders");

    // The group's own ID opens its first tag; a link to nothing leaves the page as it is
    await goTo("tag--shipping");
    await goTo("tag-group--store", "tag--orders");
    await goTo("no-such-operation", "tag--orders");
    assert.equal((await shown()).title, "Orders");
  });

  it("keeps the two copies of an operation in two tags apart", async () => {
    await load({ spec: "/specs/11-shared-operations.yaml" });
    await goTo("users--orders-of-user", "tag--users");
    assert.equal((await shown()).title, "Users");
    await goTo("orders-of-user", "tag--orders");
    assert.equal((await shown()).title, "Orders");
    assert.equal(await hash(), "#orders-of-user");
  });

  it("marks the operation in view while scrolling, also right after a tag change", async () => {
    await load();
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.locator("rapi-doc a#link-tag--orders").click();
    await waitForPage("tag--orders");
    await page.mouse.move(900, 400);
    for (let i = 0; i < 12; i++) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(40);
    }
    await page.waitForFunction(() => !location.hash.startsWith("#tag--"), null, { timeout: 3000 });
    const [active, address] = await page.evaluate(() => [
      document.getElementById("thedoc").shadowRoot.querySelector('.nav-bar [aria-current="true"]')
        .id,
      location.hash,
    ]);
    assert.equal(active, `link-${address.slice(1)}`);
  });

  for (const style of ["tag", "read"]) {
    it(`keeps the current item in view in a long sidebar while scrolling (${style})`, async () => {
      await page.setViewportSize({ width: 1280, height: 420 });
      await load({ "render-style": style });
      await goTo("tag--shipping");
      await page.waitForTimeout(1200);
      await page.mouse.move(900, 200);
      const scrollUntil = async (operation) => {
        for (let i = 0; i < 40; i++) {
          if ((await hash()) === `#${operation}`) return;
          await page.mouse.wheel(0, 60);
          await page.waitForTimeout(40);
        }
        assert.fail(`${operation} did not become current`);
      };
      // The first operations of a tag far down the sidebar
      for (const operation of ["list-parcels", "ship-parcel"]) {
        await scrollUntil(operation);
        await page.waitForTimeout(700); // the sidebar scrolls smoothly
        const [top, bottom, navTop, navBottom] = await page.evaluate((id) => {
          const root = document.getElementById("thedoc").shadowRoot;
          const item = root.getElementById(`link-${id}`);
          const nav = item.closest(".nav-scroll").getBoundingClientRect();
          const rect = item.getBoundingClientRect();
          return [rect.top, rect.bottom, nav.top, nav.bottom];
        }, operation);
        assert.ok(top >= navTop && bottom <= navBottom, `${operation} is at ${top}px`);
      }
      await page.setViewportSize({ width: 1280, height: 720 });
    });
  }

  it("goes straight to what was clicked, in the same tag or another, with the sidebar in sync", async () => {
    await page.setViewportSize({ width: 1280, height: 420 });
    await load({ "show-tag-operations": "list" });
    await page.waitForTimeout(300);
    /** Clicks, and returns the places the content and the sidebar went through, and the current item */
    const click = (selector) =>
      page.evaluate(async (target) => {
        const root = document.getElementById("thedoc").shadowRoot;
        const content = root.querySelector(".main-content");
        const nav = root.querySelector(".nav-scroll");
        const seen = [new Set(), new Set()];
        root.querySelector(target).click();
        const start = performance.now();
        while (performance.now() - start < 900) {
          await new Promise(requestAnimationFrame);
          seen[0].add(Math.round(content.scrollTop));
          seen[1].add(Math.round(nav.scrollTop));
        }
        const item = root.querySelector('.nav-bar [aria-current="true"]');
        const rect = item.getBoundingClientRect();
        const box = nav.getBoundingClientRect();
        return {
          content: seen[0].size,
          nav: seen[1].size,
          current: item.id,
          inView: rect.top >= box.top && rect.bottom <= box.bottom,
        };
      }, selector);
    for (const [selector, current] of [
      ['[part="section-tag-list"] a[href="#tag--orders"]', "link-tag--orders"],
      ['[part="section-tag-operations"] a[href="#get-order"]', "link-get-order"], // the same tag
      ['#tag--orders a[href$="#ship-parcel"]', "link-ship-parcel"], // Markdown, another tag
      ['.nav-bar [id="link-list-parcels"]', "link-list-parcels"], // the sidebar
    ]) {
      const result = await click(selector);
      assert.equal(result.current, current);
      assert.ok(result.inView, `${current} is in view`);
      // Where it was before the click, and where it went: nothing in between
      assert.ok(result.content <= 2 && result.nav <= 2, `${selector} ${JSON.stringify(result)}`);
    }
  });

  it("shows a list, chips, a count or nothing above the operations (show-tag-operations)", async () => {
    await load({ "show-tag-operations": "list", "goto-path": "tag--orders" });
    await waitForPage("tag--orders");
    assert.match(
      (await shown()).summary,
      /^GET \/orders List orders POST \/orders Create an order/,
    );
    await page.locator('rapi-doc [part="section-tag-operations"] a[href="#get-order"]').click();
    await page.waitForFunction(() => location.hash === "#get-order", null, { timeout: 3000 });

    await load({ "show-tag-operations": "chips", "goto-path": "tag--orders" });
    await waitForPage("tag--orders");
    const chips = page.locator('rapi-doc [part="section-tag-operations"] a');
    assert.deepEqual(
      (await chips.allInnerTexts()).slice(0, 2).map((text) => text.replace(/\s+/g, " ").trim()),
      ["GET List orders", "POST Create an order"],
    );
    assert.equal(await chips.first().getAttribute("title"), "List orders\nGET /orders");
    await chips.nth(2).click();
    await page.waitForFunction(() => location.hash === "#get-order", null, { timeout: 3000 });

    await load({ "show-tag-operations": "false", "goto-path": "tag--orders" });
    await waitForPage("tag--orders");
    assert.equal((await shown()).summary, "");
  });

  it("fills the width with chips: rows of tags, and equal columns of operations", async () => {
    await page.setViewportSize({ width: 1400, height: 800 });
    await load({ "show-tag-operations": "chips", "show-tag-list": "auto" });
    await page.evaluate(async () => {
      const names = Array.from({ length: 30 }, (_, i) => `tag-${"x".repeat(i % 7)}${i}`);
      const long = "A summary that needs much more room than one column has, for an organization";
      const get = (tag, summary) => ({ get: { tags: [tag], summary, responses: {} } });
      const paths = Object.fromEntries([
        ...names.map((name) => [`/${name}`, get(name, name)]),
        ...["Short", long, "Short", long, "Short"].map((text, i) => [`/a/${i}`, get("a", text)]),
      ]);
      const info = { title: "T", version: "1" };
      await document.getElementById("thedoc").loadSpec({ openapi: "3.1.0", info, paths });
    });
    const measure = (selector) =>
      page.locator(`rapi-doc ${selector}`).evaluate((el) => {
        const { left, right, bottom } = el.getBoundingClientRect();
        const rows = new Map();
        for (const chip of el.querySelectorAll(".tag-chip")) {
          const box = chip.getBoundingClientRect();
          rows.set(box.top, [...(rows.get(box.top) || []), box]);
        }
        const all = [...rows.values()];
        const names = [...el.querySelectorAll(".tag-chip-name")];
        return {
          perRow: all.map((row) => row.length),
          starts: all.map((row) => Math.round(row[0].left - left)),
          ends: all.map((row) => Math.round(right - row.at(-1).right)),
          widths: [...new Set(all.flat().map((box) => Math.round(box.width)))],
          heights: [...new Set(all.flat().map((box) => Math.round(box.height)))],
          below: Math.round(bottom - Math.max(...all.at(-1).map((box) => box.bottom))),
          cut: names.filter((name) => name.scrollWidth > name.clientWidth).length,
        };
      });

    const tags = await measure('[part="section-tag-list"] > ul');
    assert.ok(tags.perRow.length > 1, "several rows");
    assert.ok(tags.starts.every((start) => start === 0));
    assert.ok(
      tags.ends.slice(0, -1).every((end) => end === 0),
      `full rows: ${tags.ends}`,
    );
    assert.equal(tags.below, 0, "no empty row at the end");

    await page.locator('rapi-doc [part="section-tag-list"] a[href="#tag--a"]').click();
    await waitForPage("tag--a");
    const operations = '[part="section-tag-operations"]';
    const wide = await measure(operations);
    assert.ok(wide.perRow[0] >= 3, `columns: ${wide.perRow}`);
    assert.equal(wide.widths.length, 1, `one width: ${wide.widths}`);
    assert.equal(wide.ends[0], 0);
    assert.equal(wide.heights.length, 1, `one line each: ${wide.heights}`);
    assert.equal(wide.cut, 2, "the two long names");

    await page.setViewportSize({ width: 320, height: 800 });
    const narrow = await measure(operations);
    assert.deepEqual(narrow.perRow, [1, 1, 1, 1, 1]);
    assert.ok(narrow.ends.every((end) => end === 0));
    assert.deepEqual(narrow.heights, wide.heights);
  });

  it("starts on the first tag without the overview, and leaves the address alone with update-route=false", async () => {
    await load({ "show-info": "false", "update-route": "false" });
    await waitForPage("tag--orders");
    // A link in a description is not left to the browser either
    await page.locator('rapi-doc #tag--orders a[href$="#ship-parcel"]').click();
    await waitForPage("tag--shipping");
    assert.equal(await hash(), "");
    await goTo("tag--orders");
    const before = await page.evaluate(() => history.length);
    await page.locator('rapi-doc [part="tag-pagination-next"]').click();
    await waitForPage("tag--refunds");
    assert.deepEqual(await page.evaluate(() => [location.hash, history.length]), ["", before]);
  });

  it("leaves out what is turned off, and puts components last", async () => {
    await load({
      "allow-server-selection": "false",
      "allow-authentication": "false",
      "show-components": "true",
      spec: "/specs/03-schemas.yaml",
    });
    const pages = [];
    for (let i = 0; i < 20; i++) {
      const { next } = await shown();
      if (!next) break;
      pages.push(next);
      await goTo(next.slice(1));
    }
    assert.ok(!pages.includes("#servers") && !pages.includes("#auth"));
    assert.match(pages.at(-1), /^#cmp--/);
  });

  it("follows filter-operations: a tag that is filtered out gives way to the start page", async () => {
    await load();
    await goTo("list-parcels", "tag--shipping");
    await page.evaluate(() =>
      document.getElementById("thedoc").setAttribute("filter-operations", "!tag:shipping"),
    );
    await waitForPage("overview");
    assert.equal(await hash(), "#overview");
    assert.equal(
      await page.evaluate(
        () =>
          document.getElementById("thedoc").shadowRoot.querySelectorAll('[id^="link-tag--"]')
            .length,
      ),
      3,
    );
  });

  it("switches from and to other styles on the reader's section", async () => {
    await load({ "render-style": "read" });
    await goTo("list-refunds", "tag--refunds");
    await page.evaluate(() => {
      document.getElementById("thedoc").renderStyle = "tag";
      document.getElementById("thedoc").setAttribute("render-style", "tag");
    });
    await page.waitForFunction(
      () =>
        document.getElementById("thedoc").shadowRoot.querySelectorAll("api-request").length === 1,
      null,
      { timeout: 4000 },
    );
    assert.equal((await shown()).title, "Refunds");
    await page.evaluate(() =>
      document.getElementById("thedoc").setAttribute("render-style", "read"),
    );
    await waitForPage("tag--shipping");
    assertNoPageErrors(page);
  });

  it("stays on the reader's section through every change of style", async () => {
    await page.setViewportSize({ width: 1280, height: 420 });
    for (const id of ["tag--shipping", "list-parcels"]) {
      await load({ "goto-path": id });
      await waitForPage("tag--shipping");
      for (const style of ["read", "focused", "tag", "view", "focused", "read", "tag"]) {
        await page.evaluate(
          (value) => document.getElementById("thedoc").setAttribute("render-style", value),
          style,
        );
        await page.waitForTimeout(500);
        assert.equal(await hash(), `#${id}`, `the address in ${style}`);
        const top = await distanceFromTop(id);
        assert.ok(top > -5 && top < 400, `${id} is at ${top}px in ${style}`);
      }
    }
    assertNoPageErrors(page);
  });

  it("auto-height: the page does not move when it opens on a tag that is in view", async () => {
    await load({ "auto-height": "true", "goto-path": "tag--orders", style: "margin-top: 60px" });
    await waitForPage("tag--orders");
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.scrollY), 0);
  });

  it("generate-missing-tags: makes the tags from paths, without the parts it lists", async () => {
    await load({ "generate-missing-tags": "rest, 3" });
    const tags = await page.evaluate(async () => {
      const el = document.getElementById("thedoc");
      const get = { responses: { 200: { description: "OK" } } };
      const loaded = new Promise((resolve) => {
        el.addEventListener("spec-loaded", resolve, { once: true });
      });
      await el.loadSpec({
        openapi: "3.1.0",
        info: { title: "T", version: "1" },
        paths: { "/rest/api/3/issue/{id}": { get }, "/rest/api/3/project": { get } },
      });
      await loaded;
      return el.resolvedSpec.tags.map((tag) => tag.name);
    });
    assert.deepEqual(tags, ["issue", "project"]);
    assertNoPageErrors(page);
  });

  it("starts a new tag at the top when the page scrolls instead of the element (auto-height)", async () => {
    await page.setViewportSize({ width: 1280, height: 500 });
    await load({ "auto-height": "true", "goto-path": "tag--orders" });
    await waitForPage("tag--orders");
    await page.locator('rapi-doc [part="tag-pagination-next"]').click();
    await waitForPage("tag--refunds");
    const top = await page.evaluate(
      () =>
        document
          .getElementById("thedoc")
          .shadowRoot.getElementById("tag--refunds")
          .getBoundingClientRect().top,
    );
    assert.ok(top >= -2 && top < 300, `the tag starts at ${top}px`);
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  it("follows a sidebar outside the element, with one history entry for each click", async () => {
    await load({ "show-side-nav": "false" });
    await page.evaluate(
      (html) => {
        const nav = document.createElement("div");
        nav.id = "outside";
        nav.innerHTML = html;
        document.body.prepend(nav);
        document.getElementById("thedoc").bindNavBar(nav);
      },
      await getNavBarHtml(
        fileURLToPath(new URL("../fixtures/specs/12-nested-tags.yaml", import.meta.url)),
      ),
    );
    await page.waitForTimeout(250);
    const before = await page.evaluate(() => history.length);
    await page.evaluate(() => document.querySelector("#outside #link-get-order").click());
    await waitForPage("tag--orders");
    await page.evaluate(() => document.querySelector("#outside #link-list-refunds").click());
    await waitForPage("tag--refunds");
    assert.equal(await page.evaluate(() => history.length), before + 2);
    await page.goBack();
    await waitForPage("tag--orders");
    assert.equal(await hash(), "#get-order");
  });

  it("bindNavBar: an item out of view is brought into view in one jump, not a glide", async () => {
    await load({ "show-side-nav": "false" });
    const tops = await page.evaluate(
      (html) => {
        const nav = document.createElement("div");
        nav.id = "outside";
        nav.innerHTML = html;
        document.body.prepend(nav);
        const list = nav.querySelector(".nav-scroll");
        list.style.cssText = "display:block; height:60px; overflow:auto";
        document.getElementById("thedoc").bindNavBar(nav);
        const before = list.scrollTop;
        nav.querySelector("#link-list-refunds").click();
        // In the same task as the click: a smooth scroll has not moved yet
        return [before, list.scrollTop];
      },
      await getNavBarHtml(
        fileURLToPath(new URL("../fixtures/specs/12-nested-tags.yaml", import.meta.url)),
      ),
    );
    assert.equal(tops[0], 0);
    assert.ok(tops[1] > 0, `the list is at ${tops[1]}px`);
  });

  it("bindNavBar: in focused, a link in the page has the sidebar's address and adds a history entry", async () => {
    await load({
      "render-style": "focused",
      "show-side-nav": "false",
      "update-route": "false",
      "show-tag-operations": "list",
      "goto-path": "tag--orders",
    });
    const nav = await getNavBarHtml(
      fileURLToPath(new URL("../fixtures/specs/12-nested-tags.yaml", import.meta.url)),
      { basePath: "/apis/shop", routingMode: "tag-pages" },
    );
    await page.evaluate((html) => {
      const sidebar = document.createElement("div");
      sidebar.innerHTML = html;
      document.body.prepend(sidebar);
      document.getElementById("thedoc").bindNavBar(sidebar);
      window.notReloaded = true;
    }, nav);
    const link = page.locator('rapi-doc [part="section-tag-operations"] a').first();
    const href = "/apis/shop/orders#list-orders";
    assert.equal(await link.getAttribute("href"), href);
    const address = () => page.evaluate(() => location.pathname + location.hash);
    const operationOnPage = () => page.locator("rapi-doc #list-orders").count();
    const entries = await page.evaluate(() => history.length);
    await link.click();
    await page.waitForTimeout(300);
    assert.deepEqual([await address(), await operationOnPage()], [href, 1]);
    assert.equal(await page.evaluate(() => history.length), entries + 1);
    assert.ok(await page.evaluate(() => window.notReloaded));
    await page.click('a[href="/apis/shop/refunds"]');
    await page.waitForTimeout(300);
    await page.evaluate(() => history.back());
    await page.waitForTimeout(500);
    assert.deepEqual([await address(), await operationOnPage()], [href, 1]);
  });

  it("forgets typed values when the tag changes", async () => {
    await load({ "goto-path": "get-order" });
    await waitForPage("tag--orders");
    const input = page.locator('rapi-doc input[data-pname="id"]');
    await input.fill("42");
    await goTo("tag--refunds");
    await goTo("tag--orders");
    assert.equal(await input.inputValue(), "");
  });

  it("works with tag groups, right-to-left and on a narrow screen", async () => {
    await load({ spec: "/specs/10-tag-groups.yaml", "page-direction": "rtl" });
    await goTo("list-ships", "tag--fleet"); // without its tag's prefix
    const fleet = await shown();
    assert.equal(fleet.parents, "Operations › Fleet");
    assert.ok(fleet.operations.includes("fleet--list-ships"));
    await page.setViewportSize({ width: 390, height: 800 });
    await waitForRender(page);
    const overflow = await page.evaluate(() => {
      const content = document.getElementById("thedoc").shadowRoot.querySelector(".main-content");
      return content.scrollWidth - content.clientWidth;
    });
    assert.ok(overflow <= 1, `the page is ${overflow}px too wide`);
    await page.setViewportSize({ width: 1280, height: 720 });
  });
});
