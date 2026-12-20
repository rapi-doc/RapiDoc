import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

describe("E2E: Request Payloads & Response Status Tabs", () => {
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

  describe("POST /files/upload in read mode", () => {
    // One page load; each test reads a different part of the operation.
    before(async () => {
      await loadHarness(page, baseUrl, {
        spec: "/specs/04-request-response.yaml",
        "render-style": "read",
      });
    });

    it("renders file input for multipart/form-data payload", async () => {
      const hasFileInput = await page.evaluate(() => {
        const doc = document.getElementById("thedoc");
        const apiReq = doc.shadowRoot.querySelector("api-request");
        if (!apiReq || !apiReq.shadowRoot) return false;
        const fileInput = apiReq.shadowRoot.querySelector('input[type="file"]');
        return fileInput !== null;
      });
      assert.equal(
        hasFileInput,
        true,
        "File input should be rendered for multipart binary property",
      );
    });

    it("renders multiple response status code tabs", async () => {
      const statusTabs = await page.evaluate(() => {
        const doc = document.getElementById("thedoc");
        const apiResp = doc.shadowRoot.querySelector("api-response");
        if (!apiResp || !apiResp.shadowRoot) return [];
        const tabs = Array.from(
          apiResp.shadowRoot.querySelectorAll('[part*="btn-response-status"]'),
        );
        return tabs.map((t) => t.textContent.trim()).filter(Boolean);
      });

      // Check that 201 or other status codes are rendered
      assert.ok(
        statusTabs.length >= 2,
        `Expected multiple response status buttons, found: ${statusTabs.join(", ")}`,
      );
      assert.ok(
        statusTabs.some((t) => t.includes("201")),
        "Expected 201 status code tab",
      );
    });

    it("renders response headers when specified in spec", async () => {
      const headersRendered = await page.evaluate(() => {
        const doc = document.getElementById("thedoc");
        const apiResp = doc.shadowRoot.querySelector("api-response");
        if (!apiResp || !apiResp.shadowRoot) return false;
        const text = apiResp.shadowRoot.textContent;
        return text.includes("X-Upload-Id");
      });
      assert.equal(headersRendered, true, "Response headers should be rendered in api-response");
    });
  });

  it("preserves response schema and example display in focused mode after navigation or selection reset", async () => {
    await loadHarness(page, baseUrl, {
      spec: "/specs/04-request-response.yaml",
      "render-style": "focused",
      "show-info": "false",
    });

    const isSchemaVisible = await page.evaluate(async () => {
      const doc = document.getElementById("thedoc");
      await doc.scrollToPath("post-/files/upload");
      const apiResp = doc.shadowRoot.querySelector("api-response");
      if (!apiResp || !apiResp.shadowRoot) return false;
      const tabPanels = Array.from(apiResp.shadowRoot.querySelectorAll('[part="tab-panel"]'));
      return tabPanels.some((panel) => {
        const style = window.getComputedStyle(panel.closest('div[style*="display"]'));
        return style.display !== "none";
      });
    });
    assert.equal(
      isSchemaVisible,
      true,
      "Response schema tabs should remain visible after scrollToPath in focused mode",
    );
  });

  // The callback's request and response, down to the TRY button, stay inside the callback's border.
  // In row layout the callback sits in the request column, so its request and response stack.
  for (const [layout, width] of [
    ["row", 1400],
    ["column", 1400],
    ["row", 420],
  ]) {
    it(`keeps callback content inside the callback box (layout="${layout}", ${width}px)`, async () => {
      await page.setViewportSize({ width, height: 900 });
      await loadHarness(page, baseUrl, {
        spec: "/specs/04-request-response.yaml",
        "render-style": "read",
        layout,
      });
      const overflow = await page.evaluate(() => {
        const doc = document.getElementById("thedoc");
        const box = [...doc.shadowRoot.querySelectorAll(".tiny-title")].find((el) =>
          el.querySelector(".callback-name"),
        );
        if (!box) return ["no callback box"];
        const inner =
          box.getBoundingClientRect().right - parseFloat(getComputedStyle(box).paddingRight);
        const offenders = [
          box.querySelector(".callback-operation-list"),
          ...box.querySelectorAll("api-request, api-response"),
        ];
        for (const host of box.querySelectorAll("api-request, api-response"))
          offenders.push(...host.shadowRoot.querySelectorAll("*"));
        return offenders
          .filter(
            (el) =>
              el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > inner + 1,
          )
          .slice(0, 5)
          .map(
            (el) =>
              `${el.tagName.toLowerCase()}.${[...el.classList].join(".")} ${Math.round(el.getBoundingClientRect().right - inner)}px`,
          );
      });
      await page.setViewportSize({ width: 1280, height: 720 });
      assert.deepEqual(overflow, []);
    });
  }
});
