import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

describe("E2E: auto-height", () => {
  let serverInstance;
  let browser;
  let page;

  before(async () => {
    serverInstance = await createTestServer();
    browser = await launchTestBrowser();
    page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    await loadHarness(page, serverInstance.baseUrl, { "render-style": "read" });
  });

  after(async () => {
    await browser?.close();
    serverInstance?.server.close();
  });

  /** Whether the element is taller than the 400px it is given, and whether its content scrolls inside. */
  const measure = (value) =>
    page.evaluate((autoHeight) => {
      const doc = document.getElementById("thedoc");
      if (autoHeight === null) doc.removeAttribute("auto-height");
      else doc.setAttribute("auto-height", autoHeight);
      const wrapper = doc.parentElement;
      wrapper.style.height = "400px";
      const main = doc.shadowRoot.querySelector(".main-content");
      return {
        grows: doc.shadowRoot.querySelector(".body").offsetHeight > 1000,
        scrollsInside: main.scrollHeight > main.clientHeight + 100,
      };
    }, value);

  for (const [value, name] of [
    ["true", '"true"'],
    ["", "a bare attribute"],
  ]) {
    it(`grows with its content with ${name}`, async () => {
      assert.deepEqual(await measure(value), { grows: true, scrollsInside: false });
    });
  }

  for (const [value, name] of [
    ["false", '"false"'],
    [null, "no attribute"],
  ]) {
    it(`scrolls inside its own height with ${name}`, async () => {
      assert.deepEqual(await measure(value), { grows: false, scrollsInside: true });
    });
  }
});
