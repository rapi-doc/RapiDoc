import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

describe("E2E: Sections, Navigation & Client Routing", () => {
  let serverInstance;
  let browser;
  let page;
  let baseUrl;

  before(async () => {
    serverInstance = await createTestServer();
    baseUrl = serverInstance.baseUrl;
    browser = await launchTestBrowser();
    page = await browser.newPage();
  });

  after(async () => {
    if (page) await page.close();
    if (browser) await browser.close();
    if (serverInstance?.server) serverInstance.server.close();
  });

  it("shows tags in the order of the spec; the removed sort-tags has no effect", async () => {
    const tagsWith = async (attributes) => {
      await loadHarness(page, baseUrl, {
        spec: "/specs/01-sections.yaml",
        "render-style": "read",
        ...attributes,
      });
      return page.evaluate(() =>
        document.getElementById("thedoc").resolvedSpec.tags.map((tag) => tag.name),
      );
    };
    const names = await tagsWith({});
    assert.notDeepEqual(
      names,
      [...names].sort(),
      "the fixture's tags are not in alphabetical order",
    );
    assert.deepEqual(await tagsWith({ "sort-tags": "true", "sort-endpoints-by": "path" }), names);
  });

  it("updates route hash on endpoint navigation when update-route is true", async () => {
    await loadHarness(page, baseUrl, {
      spec: "/specs/01-sections.yaml",
      "render-style": "read",
      "update-route": "true",
    });

    // Click on nav item
    const clicked = await page.evaluate(() => {
      const doc = document.getElementById("thedoc");
      const navItem = doc.shadowRoot.querySelector(
        '.nav-bar-tag[data-action="navigate"], .nav-bar-path[data-action="navigate"]',
      );
      if (navItem) {
        navItem.click();
        return true;
      }
      return false;
    });
    assert.equal(clicked, true, "Nav item should be found and clicked");

    await page.waitForTimeout(400);
    const hash = await page.evaluate(() => window.location.hash);
    assert.ok(hash.startsWith("#"), `Hash should start with #, got: ${hash}`);
  });
});
