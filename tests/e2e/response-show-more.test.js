import { describe, it, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

const orders = (count) => ({
  orders: Array.from({ length: count }, (_, id) => ({ id, status: "shipped", total: 42.5 })),
});
const text = Array.from({ length: 60 }, (_, i) => `line ${i}`).join("\n");
const json = (media) => ({ description: "OK", content: { "application/json": media } });
const SPEC = {
  openapi: "3.1.0",
  info: { title: "Long responses", version: "1" },
  paths: {
    "/one": {
      get: {
        operationId: "one",
        responses: {
          200: json({ example: orders(20) }),
          201: json({ example: orders(1) }),
          202: json({ examples: { a: { value: orders(20) }, b: { value: orders(30) } } }),
          203: { description: "OK", content: { "text/plain": { example: text } } },
        },
      },
    },
    "/two": { get: { operationId: "two", responses: { 200: json({ example: orders(25) }) } } },
  },
};

describe("Long response examples", () => {
  let harness, browser, page;

  before(async () => {
    harness = await createTestServer();
    browser = await launchTestBrowser();
  });
  beforeEach(async () => {
    page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.route("**/long-responses.json", (route) => route.fulfill({ json: SPEC }));
  });
  after(async () => {
    await browser?.close();
    harness?.server.close();
  });

  const load = (params) =>
    loadHarness(page, harness.baseUrl, { "spec-url": "/long-responses.json", ...params });
  const response = () => page.locator("api-response").first();
  const example = () => response().locator(".cut-short:visible");
  const button = () => example().locator(".show-more summary");
  const height = () => example().evaluate((el) => Math.round(el.getBoundingClientRect().height));
  const status = (code) => response().locator(".status-btn", { hasText: code }).click();

  it("cuts a long example until Show more, and leaves a short one alone", async () => {
    await load({ "render-style": "read" });
    await button().waitFor();
    assert.equal(await height(), 400);
    assert.equal(await button().innerText(), "Show more");
    await button().press("Enter");
    assert.ok((await height()) > 1000, "the whole example");
    assert.equal(await button().innerText(), "Show less");

    await status("201");
    assert.ok((await height()) < 400);
    assert.equal(await button().isVisible(), false);

    await status("203");
    await button().waitFor();
    assert.equal(await height(), 400, "plain text too, at the same height");
  });

  it("takes the button away when folding makes the example fit", async () => {
    await load({ "render-style": "read" });
    await button().waitFor();
    await example().locator(".open-bracket").nth(1).click();
    await button().waitFor({ state: "hidden" });
    assert.ok((await height()) < 400);
    await example().locator(".open-bracket").nth(1).click();
    await button().waitFor();
  });

  it("cuts each of several examples on its own", async () => {
    await load({ "render-style": "read" });
    await status("202");
    await button().click();
    await response().locator(".example-select").selectOption({ index: 1 });
    await button().waitFor();
    assert.equal(await height(), 400);
  });

  it("starts cut short in the next operation of focused mode", async () => {
    await load({ "render-style": "focused", "show-info": "false" });
    await button().click();
    await page.evaluate(() => document.querySelector("rapi-doc").scrollToPath("two"));
    await page.locator('.expanded-endpoint-body[id$="two"]').waitFor();
    await button().waitFor();
    assert.equal(await button().innerText(), "Show more");
    assert.equal(await height(), 400);
  });

  it("shows the whole example and no button without scroll-state queries", async () => {
    await load({ "render-style": "read" });
    await button().waitFor();
    // What such a browser does with the @supports block: ignores it
    await response().evaluate((el) => {
      for (const sheet of el.shadowRoot.adoptedStyleSheets) {
        for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
          if (sheet.cssRules[i].conditionText?.includes("scroll-state")) sheet.deleteRule(i);
        }
      }
    });
    assert.ok((await height()) > 1000);
    assert.equal(await button().isVisible(), false);
  });
});
