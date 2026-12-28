import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

const list = { type: "array", items: { type: "string" }, example: ["L"] };
const FIELDS = {
  text: { type: "string", example: "T" },
  list,
  choices: { type: "array", items: { type: "string", enum: ["C", "D"] }, example: ["C"] },
  object: { type: "object", properties: { a: { type: "string", example: "O" } } },
};
const FORMS = ["application/x-www-form-urlencoded", "multipart/form-data"];

// fill-request-fields-with-example and x-fill-example on the fields of a form body (#1003)
describe("E2E: Form fields and their examples", () => {
  let serverInstance;
  let browser;
  let page;

  before(async () => {
    serverInstance = await createTestServer();
    browser = await launchTestBrowser();
    page = await browser.newPage();
  });

  after(async () => {
    await browser?.close();
    serverInstance?.server?.close();
  });

  /** The fields' values, at the start and after FILL EXAMPLE */
  async function valuesOf(mimeType, fill, extension = {}) {
    await loadHarness(page, serverInstance.baseUrl, {
      spec: "/specs/06-examples.yaml",
      "render-style": "read",
      "fill-request-fields-with-example": fill,
    });
    const properties = Object.fromEntries(
      Object.entries(FIELDS).map(([name, schema]) => [name, { ...schema, ...extension }]),
    );
    return page.evaluate(
      async ([type, props]) => {
        const doc = document.getElementById("thedoc");
        await doc.loadSpec({
          openapi: "3.1.0",
          info: { title: "Form", version: "1" },
          paths: {
            "/form": {
              post: {
                operationId: "send-form",
                requestBody: {
                  content: { [type]: { schema: { type: "object", properties: props } } },
                },
                responses: { 200: { description: "OK" } },
              },
            },
          },
        });
        await new Promise((resolve) => setTimeout(resolve, 100));
        const element = doc.shadowRoot.getElementById("send-form").querySelector("api-request");
        const root = element.shadowRoot || element;
        const read = () =>
          Object.fromEntries(
            [...root.querySelectorAll("[data-pname]")].map((input) => [
              input.dataset.pname,
              Array.isArray(input.value) ? input.value.join() : input.value.replace(/\s/g, ""),
            ]),
          );
        const atStart = read();
        root.querySelector('[part~="btn-fill-example"]')?.click();
        await new Promise((resolve) => setTimeout(resolve, 50));
        return { atStart, filled: read() };
      },
      [mimeType, properties],
    );
  }

  const EXAMPLES = { text: "T", list: "L", choices: "C", object: '{"a":"O"}' };
  const EMPTY = { text: "", list: "", choices: "", object: "" };

  for (const mimeType of FORMS) {
    it(`${mimeType}: starts with the examples by default`, async () => {
      assert.deepEqual((await valuesOf(mimeType, "true")).atStart, EXAMPLES);
    });

    it(`${mimeType}: is empty with fill-request-fields-with-example="false"`, async () => {
      const { atStart, filled } = await valuesOf(mimeType, "false");
      assert.deepEqual(atStart, EMPTY);
      assert.deepEqual(filled, EXAMPLES, "FILL EXAMPLE still fills them");
    });

    it(`${mimeType}: is empty with x-fill-example: no on the fields`, async () => {
      const { atStart } = await valuesOf(mimeType, "true", { "x-fill-example": "no" });
      assert.deepEqual(atStart, EMPTY);
    });
  }

  it("multipart/form-data in the Try dialog: a list starts with its example, and is sent value by value", async () => {
    await loadHarness(page, serverInstance.baseUrl, {
      spec: "/specs/06-examples.yaml",
      "render-style": "read",
      "try-style": "dialog",
    });
    const sent = await page.evaluate(async (choices) => {
      const wait = () => new Promise((resolve) => setTimeout(resolve, 150));
      const doc = document.getElementById("thedoc");
      const schema = { type: "object", properties: { choices } };
      await doc.loadSpec({
        openapi: "3.1.0",
        info: { title: "Form", version: "1" },
        paths: {
          "/form": {
            post: {
              operationId: "send-form",
              requestBody: { content: { "multipart/form-data": { schema } } },
              responses: { 200: { description: "OK" } },
            },
          },
        },
      });
      await wait();
      const request = doc.shadowRoot.getElementById("send-form").querySelector("api-request");
      request.shadowRoot.querySelector('[part~="btn-try"]').click();
      await wait();
      const dialog = doc.shadowRoot.querySelector("api-try-dialog");
      const values = () => dialog.buildFetchBodyOptions().body.getAll("choices");
      const before = values();
      dialog.shadowRoot.querySelectorAll(".td-chip")[1].click();
      await wait();
      return [before, values()];
    }, FIELDS.choices);
    assert.deepEqual(sent, [["C"], ["C", "D"]]);
  });
});
