import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

// One page load per schema style; each test reads a different part of the same render.
describe("E2E: Schema Trees, Tables & Deep Nesting", () => {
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

  /** What the response's <schema-tree> or <schema-table> shows, or null when it is not rendered. */
  const readSchema = (tag) =>
    page.evaluate((tagName) => {
      const resp = document.getElementById("thedoc").shadowRoot.querySelector("api-response");
      const root = resp?.shadowRoot?.querySelector(tagName)?.shadowRoot;
      if (!root) return null;
      return {
        text: root.textContent,
        hasTable: !!root.querySelector("table"),
        deprecatedKeys: [...root.querySelectorAll(".td.key.deprecated")].map((td) =>
          td.textContent.trim(),
        ),
      };
    }, tag);

  describe('schema-style="tree" (descriptions expanded)', () => {
    before(async () => {
      await loadHarness(page, baseUrl, {
        spec: "/specs/03-schemas.yaml",
        "render-style": "read",
        "schema-style": "tree",
        "default-schema-tab": "schema",
        "schema-expand-level": "all",
        "schema-description-expanded": "true",
      });
    });

    it("renders the response schema as a <schema-tree>, not a table", async () => {
      const found = await page.evaluate(() => {
        const resp = document.getElementById("thedoc").shadowRoot.querySelector("api-response");
        return {
          tree: !!resp?.shadowRoot?.querySelector("schema-tree"),
          table: !!resp?.shadowRoot?.querySelector("schema-table"),
        };
      });
      assert.deepEqual(found, { tree: true, table: false });
    });

    it("renders markdown tables inside schema property descriptions", async () => {
      const tree = await readSchema("schema-tree");
      assert.equal(tree?.hasTable, true, "a markdown table inside a property description");
    });

    it("marks the deprecated property, and only that one, as deprecated", async () => {
      const deprecatedKeys = (await readSchema("schema-tree"))?.deprecatedKeys ?? [];
      assert.ok(
        deprecatedKeys.some((key) => key.includes("legacyRegistrationNumber")),
        `legacyRegistrationNumber is marked deprecated (deprecated keys: ${JSON.stringify(deprecatedKeys)})`,
      );
      assert.ok(
        !deprecatedKeys.some((key) => key.includes("legalName")),
        "legalName is not marked deprecated",
      );
    });

    it("renders the null marker on a nullable array", async () => {
      const tree = await readSchema("schema-tree");
      assert.ok(tree?.text.includes("null┃[string]"), "schema-tree renders null┃[string]");
    });
  });

  describe('schema-style="table"', () => {
    before(async () => {
      await loadHarness(page, baseUrl, {
        spec: "/specs/03-schemas.yaml",
        "render-style": "read",
        "schema-style": "table",
        "default-schema-tab": "schema",
      });
    });

    it("renders the response schema as a <schema-table>, not a tree", async () => {
      const found = await page.evaluate(() => {
        const resp = document.getElementById("thedoc").shadowRoot.querySelector("api-response");
        return {
          tree: !!resp?.shadowRoot?.querySelector("schema-tree"),
          table: !!resp?.shadowRoot?.querySelector("schema-table"),
        };
      });
      assert.deepEqual(found, { tree: false, table: true });
    });

    it("renders the null marker on a nullable array", async () => {
      const table = await readSchema("schema-table");
      assert.ok(table?.text.includes("[string] ┃ null"), "schema-table renders [string] ┃ null");
    });
  });
});
