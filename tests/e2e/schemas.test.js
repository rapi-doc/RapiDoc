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

    it("opens a row by a click on its field name when the name is cut, and only then", async () => {
      const found = await page.evaluate(async () => {
        const resp = document.getElementById("thedoc").shadowRoot.querySelector("api-response");
        const tree = resp.shadowRoot.querySelector("schema-tree");
        // Rows open one by one only while descriptions are on one line
        tree.schemaDescriptionExpanded = "false";
        await tree.updateComplete;
        const key = [...tree.shadowRoot.querySelectorAll(".tr.primitive > .key")].find((cell) =>
          cell.querySelector(".key-label"),
        );
        const isCut = () => key.scrollWidth > key.clientWidth;
        const isOpen = () => key.parentElement.classList.contains("expanded-descr");
        const clickName = () => key.querySelector(".key-label").click();

        const fits = !isCut();
        clickName();
        const openedAFittingName = isOpen();

        // A narrow cell cuts the name and its type
        key.style.minWidth = "40px";
        key.style.maxWidth = "40px";
        const cut = isCut();
        clickName();
        const opened = isOpen();
        const wholeNameShown = !isCut();
        clickName();
        const closedAgain = !isOpen();

        tree.schemaDescriptionExpanded = "true";
        await tree.updateComplete;
        return { fits, openedAFittingName, cut, opened, wholeNameShown, closedAgain };
      });
      assert.deepEqual(found, {
        fits: true,
        openedAFittingName: false,
        cut: true,
        opened: true,
        wholeNameShown: true,
        closedAgain: true,
      });
    });

    it("renders the null marker on a nullable array", async () => {
      const tree = await readSchema("schema-tree");
      assert.ok(tree?.text.includes("[string]┃null"), "schema-tree renders [string]┃null");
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

    it("opens a row by a click on its field name when the name is cut, and only then", async () => {
      const found = await page.evaluate(() => {
        const resp = document.getElementById("thedoc").shadowRoot.querySelector("api-response");
        const root = resp.shadowRoot.querySelector("schema-table").shadowRoot;
        const container = root.querySelector(".table-container");
        const keys = [...root.querySelectorAll(".tr:not(.table-header) > .key")].filter(
          (key) => key.querySelector(".key-label")?.textContent,
        );
        const isCut = (key) => key.scrollWidth > key.clientWidth;
        const isOpen = (key) => key.parentElement.classList.contains("expanded-descr");
        const clickName = (key) => key.querySelector(".key-label").click();

        // At the page's width every name fits: a click on one does nothing
        const fitting = keys.find((key) => !isCut(key) && !isOpen(key));
        clickName(fitting);
        const openedAFittingName = isOpen(fitting);

        // A narrow field column cuts the long names
        container.style.gridTemplateColumns = "90px 100px 1fr";
        const cut = keys.find((key) => isCut(key));
        clickName(cut);
        const opened = isOpen(cut);
        const wholeNameShown = !isCut(cut);
        clickName(cut);
        const closedAgain = !isOpen(cut);
        container.style.gridTemplateColumns = "";
        return { openedAFittingName, opened, wholeNameShown, closedAgain };
      });
      assert.deepEqual(found, {
        openedAFittingName: false,
        opened: true,
        wholeNameShown: true,
        closedAgain: true,
      });
    });

    it("indents a level by a full step up to the tenth, and a quarter step after it", async () => {
      const paddings = await page.evaluate(() => {
        const resp = document.getElementById("thedoc").shadowRoot.querySelector("api-response");
        const root = resp.shadowRoot.querySelector("schema-table").shadowRoot;
        const key = root.querySelector(".tr.primitive > .key:not(.option)");
        const level = key.style.getPropertyValue("--level");
        const paddingAt = (value) => {
          key.style.setProperty("--level", value);
          return getComputedStyle(key).paddingInlineStart;
        };
        const found = [0, 3, 10, 11, 40].map(paddingAt);
        key.style.setProperty("--level", level);
        return found;
      });
      // 16px per level and one more for the toggle; past level 10, 4px per level
      assert.deepEqual(paddings, ["16px", "64px", "176px", "180px", "296px"]);
    });

    it("sits on the page like the tree: no box, and names of one level in one line", async () => {
      const found = await page.evaluate(() => {
        const resp = document.getElementById("thedoc").shadowRoot.querySelector("api-response");
        const root = resp.shadowRoot.querySelector("schema-table").shadowRoot;
        const container = getComputedStyle(root.querySelector(".table-container"));
        const starts = {};
        // A deprecated field has an icon before its name
        for (const key of root.querySelectorAll(".tr:not(.table-header) > .key:not(.deprecated)")) {
          const label = key.querySelector(".key-label");
          if (!label?.textContent) continue;
          const text = document.createRange();
          text.selectNodeContents(label);
          const start = Math.round(
            text.getBoundingClientRect().left - key.getBoundingClientRect().left,
          );
          (starts[key.style.getPropertyValue("--level")] ??= new Set()).add(start);
        }
        const row = root.querySelector(".tr.primitive");
        const columns = (tr) => [...tr.children].map((td) => td.getBoundingClientRect().left);
        // The type with the longest text ends before the next column
        const text = document.createRange();
        const gaps = [...root.querySelectorAll(".tr:not(.table-header) > .key-type")].map(
          (type) => {
            text.selectNodeContents(type);
            return (
              type.nextElementSibling.getBoundingClientRect().left -
              text.getBoundingClientRect().right
            );
          },
        );
        return {
          header: columns(root.querySelector(".table-header")),
          row: columns(row),
          gap: Math.min(...gaps),
          border: container.borderTopWidth,
          background: container.backgroundColor,
          starts: Object.entries(starts).map(([level, all]) => [Number(level), ...all]),
        };
      });
      assert.deepEqual(found.header, found.row, "the header's columns");
      assert.ok(found.gap >= 11, `space after a type: ${found.gap}px`);
      assert.equal(found.border, "0px");
      assert.equal(found.background, "rgba(0, 0, 0, 0)");
      assert.ok(found.starts.length > 1, "several levels");
      for (const [level, ...starts] of found.starts) {
        assert.deepEqual(starts, [16 * (level + 1)], `level ${level}`);
      }
    });

    it("lines up the options of a oneOf with its field, and nests their content", async () => {
      const found = await page.evaluate(async () => {
        const table = document.createElement("schema-table");
        const field = { kind: "primitive", name: "number", type: "string" };
        table.data = {
          kind: "object",
          properties: [
            {
              kind: "union",
              name: "payment",
              operator: "oneOf",
              options: [
                {
                  kind: "object",
                  name: "Card",
                  optionIndex: 1,
                  optionTitle: "Card",
                  properties: [field],
                },
                { kind: "primitive", type: "string", optionIndex: 2, optionTitle: "Voucher" },
              ],
            },
          ],
        };
        document.body.append(table);
        await table.updateComplete;
        const left = (text) => {
          const all = [...table.shadowRoot.querySelectorAll(".key .key-label, .key .xxx-of-key")];
          return all.find((el) => el.textContent === text).getBoundingClientRect().left;
        };
        const lefts = ["payment", "OPT 1", "OPT 2", "Card", "number"].map(left);
        table.remove();
        return lefts.map((x) => Math.round(x - lefts[0]));
      });
      assert.deepEqual(found, [0, 0, 0, 16, 32]);
    });

    it("highlights the line of the fields inside the row under the pointer", async () => {
      const table = page.locator("rapi-doc api-response schema-table").first();
      const parent = table.locator(".tr.expanded.object").first();
      const inside = parent.locator("xpath=following-sibling::*[1]").locator(".tr > .key").first();
      const line = () => inside.evaluate((key) => getComputedStyle(key).backgroundPosition);
      const before = await line();
      await parent.hover();
      const level = await parent
        .locator(".key")
        .evaluate((key) => key.style.getPropertyValue("--level"));
      assert.match(before, /^-1px/);
      assert.ok((await line()).startsWith(`${16 * level + 6}px`), await line());
    });

    it("renders the null marker on a nullable array", async () => {
      const table = await readSchema("schema-table");
      assert.ok(table?.text.includes("[string] ┃ null"), "schema-table renders [string] ┃ null");
    });
  });
});
