import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

// One page load; each test reads a different parameter of POST /records (fixtures/specs/02-datatypes.yaml).
describe("E2E: Datatypes, Constraints & Markdown Tables", () => {
  let serverInstance;
  let browser;
  let page;
  /** The request's query parameters by name: type label, deprecated, constraint limits and text. */
  let params;

  before(async () => {
    serverInstance = await createTestServer();
    browser = await launchTestBrowser();
    page = await browser.newPage();
    await loadHarness(page, serverInstance.baseUrl, {
      spec: "/specs/02-datatypes.yaml",
      "render-style": "read",
    });
    params = await page.evaluate(() => {
      const req = document.getElementById("thedoc").shadowRoot.querySelector("api-request");
      return Object.fromEntries(
        [...req.shadowRoot.querySelectorAll("li.param")].map((li) => {
          const name = li.querySelector(".param-name").textContent.replace("*", "").trim();
          return [
            name,
            {
              type: li.querySelector(".param-type")?.textContent.trim() ?? "",
              deprecated: li.classList.contains("deprecated"),
              limits: [...li.querySelectorAll(".value-list-items li")].map((v) =>
                v.textContent.trim(),
              ),
              text: li.textContent.replace(/\s+/g, " "),
            },
          ];
        }),
      );
    });
  });

  after(async () => {
    if (page) await page.close();
    if (browser) await browser.close();
    if (serverInstance?.server) serverInstance.server.close();
  });

  it("renders the parameters' formats and constraints", () => {
    assert.ok(
      params.filterId?.type.includes("uuid"),
      `filterId is a uuid: ${params.filterId?.type}`,
    );
    for (const limit of ["Min 1", "Max 100", "multiple of 5"]) {
      assert.ok(
        params.limit?.limits.includes(limit),
        `limit shows "${limit}": ${params.limit?.limits}`,
      );
    }
    assert.ok(params.legacyCode?.limits.includes("3 to 10 chars"), `${params.legacyCode?.limits}`);
    assert.match(params.legacyCode?.text ?? "", /Pattern:\s*\^\[A-Z0-9\]\+\$/);
  });

  it("marks the deprecated parameter, and only that one, as deprecated", () => {
    assert.equal(params.legacyCode?.deprecated, true, "legacyCode is marked deprecated");
    assert.deepEqual(
      Object.keys(params).filter((name) => params[name].deprecated),
      ["legacyCode"],
    );
  });

  it("renders a Markdown table in the operation description", async () => {
    const tables = await page.evaluate(() =>
      [...document.getElementById("thedoc").shadowRoot.querySelectorAll("table")].map(
        (table) => table.textContent,
      ),
    );
    assert.ok(
      tables.some((text) => text.includes("Target UUID filter")),
      "the Parameter Overview table, as a <table>",
    );
  });
});
