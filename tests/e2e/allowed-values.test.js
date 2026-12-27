import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

const items = { type: "string", enum: ["one", "two", "three"] };
const list = { type: "array", items };
const SCHEMAS = { list, single: items, filled: { ...list, example: ["two"] } };
const PARAMETERS = [
  ...Object.entries(SCHEMAS).map(([name, schema]) => ({ name, in: "query", schema })),
  { name: "nullable", in: "query", schema: { ...list, type: ["array", "null"] } },
];
const SPEC = {
  openapi: "3.1.0",
  info: { title: "Allowed values", version: "1" },
  paths: {
    "/list": {
      get: {
        operationId: "in-parameters",
        parameters: PARAMETERS,
        responses: { 200: { description: "OK" } },
      },
      post: {
        operationId: "in-form",
        requestBody: {
          content: {
            "application/x-www-form-urlencoded": {
              schema: { type: "object", properties: SCHEMAS },
            },
          },
        },
        responses: { 200: { description: "OK" } },
      },
    },
  },
};

// Clicking the allowed values and examples of a field (#1092)
describe("E2E: Allowed values and examples", () => {
  let serverInstance;
  let browser;
  let page;

  before(async () => {
    serverInstance = await createTestServer();
    browser = await launchTestBrowser();
    page = await browser.newPage();
    await loadHarness(page, serverInstance.baseUrl, {
      spec: "/specs/06-examples.yaml",
      "render-style": "read",
    });
    await page.evaluate((spec) => document.getElementById("thedoc").loadSpec(spec), SPEC);
    await page.locator("#in-form [data-pname]").first().waitFor();
  });

  after(async () => {
    await browser?.close();
    serverInstance?.server?.close();
  });

  const field = (operation, name) =>
    page.locator(`#${operation} li.param:has([data-pname="${name}"])`);
  const valueOf = (operation, name) =>
    field(operation, name)
      .locator("[data-pname]")
      .evaluate((el) => el.value);
  const click = (operation, name, part, text) =>
    field(operation, name).locator(`button[part~="${part}"]`, { hasText: text }).click();
  const allowed = (operation, name, text) =>
    click(operation, name, "anchor-param-constraint", text);

  for (const operation of ["in-parameters", "in-form"]) {
    it(`${operation}: adds an allowed value to a list, once`, async () => {
      await allowed(operation, "list", "one");
      await allowed(operation, "list", "three");
      await allowed(operation, "list", "one");
      assert.deepEqual(await valueOf(operation, "list"), ["one", "three"]);
    });

    it(`${operation}: replaces the value of a field that takes one`, async () => {
      await allowed(operation, "single", "one");
      await allowed(operation, "single", "two");
      assert.equal(await valueOf(operation, "single"), "two");
    });

    it(`${operation}: adds to the example, and an example replaces the list`, async () => {
      await allowed(operation, "filled", "three");
      assert.deepEqual(await valueOf(operation, "filled"), ["two", "three"]);
      await click(operation, "filled", "anchor-param-example", "two");
      assert.deepEqual(await valueOf(operation, "filled"), ["two"]);
    });
  }

  it("adds to a list that can be null", async () => {
    await allowed("in-parameters", "nullable", "one");
    await allowed("in-parameters", "nullable", "two");
    assert.deepEqual(await valueOf("in-parameters", "nullable"), ["one", "two"]);
  });
});
