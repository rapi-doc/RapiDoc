import { describe, it, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

const lines = (count) =>
  Array.from({ length: count }, (_, i) => `line_${i} = ${"x".repeat(200)}`).join("\n");
const operation = (operationId) => ({
  get: {
    operationId,
    "x-codeSamples": [
      { lang: "Python", source: lines(40) },
      { lang: "Shell", source: lines(20) },
    ],
    responses: { 200: { description: "OK" } },
  },
});
const SPEC = {
  openapi: "3.1.0",
  info: { title: "Code samples", version: "1" },
  paths: { "/one": operation("one"), "/two": operation("two") },
};

describe("Long code samples", () => {
  let harness, browser, page;

  before(async () => {
    harness = await createTestServer();
    browser = await launchTestBrowser();
  });
  beforeEach(async () => {
    page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.route("**/code-samples-long.json", (route) => route.fulfill({ json: SPEC }));
  });
  after(async () => {
    await browser?.close();
    harness?.server.close();
  });

  const load = (params) =>
    loadHarness(page, harness.baseUrl, { "spec-url": "/code-samples-long.json", ...params });
  const height = (locator) => locator.evaluate((el) => el.getBoundingClientRect().height);

  it("shows the first 15 lines until Show more, and only for a long sample", async () => {
    await load({ "render-style": "read" });
    const samples = page.locator(".code-samples-container").first();
    const [long, short] = [samples.locator("pre").nth(0), samples.locator("pre").nth(1)];
    const summary = samples.locator(".show-more summary");
    const lineHeight = await long
      .locator("code")
      .evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));

    const cut = await height(long);
    assert.ok(Math.abs(cut - (12 + 15 * lineHeight)) < 2, `15 lines, not ${cut}px`);
    assert.equal(await summary.innerText(), "Show more");
    assert.equal(await summary.count(), 1, "20 lines are short enough");

    await summary.press("Enter");
    assert.ok((await height(long)) > 40 * lineHeight, "all 40 lines");
    assert.equal(await summary.innerText(), "Show less");
    await summary.click();
    assert.equal(await height(long), cut);

    await samples.locator(".tab-btn").nth(1).click();
    assert.ok((await height(short)) > 20 * lineHeight, "all 20 lines");
  });

  it("keeps Copy and sideways scrolling in a sample that is cut short", async () => {
    await load({ "render-style": "read" });
    const samples = page.locator(".code-samples-container").first();
    const onTop = await samples
      .locator(".toolbar-btn")
      .first()
      .evaluate((el) => {
        el.scrollIntoView({ block: "center" });
        const box = el.getBoundingClientRect();
        const x = box.x + box.width / 2;
        return el.getRootNode().elementFromPoint(x, box.y + box.height / 2) === el;
      });
    assert.ok(onTop, "the sample must not cover Copy");
    const scrolled = await samples
      .locator("pre")
      .first()
      .evaluate((el) => {
        el.scrollLeft = 100;
        return [getComputedStyle(el).overflowX, el.scrollLeft];
      });
    assert.deepEqual(scrolled, ["auto", 100]);
  });

  it("starts fresh in the next operation of focused mode", async () => {
    await load({ "render-style": "focused", "show-info": "false" });
    await page.locator(".show-more summary").click();
    await page.locator(".code-samples-container .tab-btn").nth(1).click();
    await page.evaluate(() => document.querySelector("rapi-doc").scrollToPath("two"));
    await page.waitForFunction(() =>
      document
        .querySelector("rapi-doc")
        .shadowRoot.querySelector('.expanded-endpoint-body[id$="two"]'),
    );
    assert.equal(
      await page.locator(".code-samples-container .tab-btn.active").innerText(),
      "Python",
    );
    assert.equal(await page.locator(".show-more[open]").count(), 0);
    assert.equal(await page.locator(".show-more summary").innerText(), "Show more");
  });
});
