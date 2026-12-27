import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  createTestServer,
  launchTestBrowser,
  loadHarness,
  waitForRender,
} from "../helpers/test-harness.js";

// The single `example` of a media type, in the request body's field and in the response
describe("E2E: A media type's example", () => {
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
  });

  after(async () => {
    await browser?.close();
    serverInstance?.server?.close();
  });

  for (const [mimeType, example] of [
    ["application/json", { name: "Rex", value: 5 }],
    ["application/xml", "<pet>Rex</pet>"],
    ["text/event-stream", "event: tick\ndata: 1\n\nevent: tick\ndata: 2"],
  ]) {
    it(`shows what the spec has (${mimeType})`, async () => {
      const shown = await page.evaluate(
        async ([type, value]) => {
          const doc = document.getElementById("thedoc");
          const schema = { type: "object", properties: { generated: { type: "string" } } };
          const content = { [type]: { schema, example: value } };
          await doc.loadSpec({
            openapi: "3.1.0",
            info: { title: "Example", version: "1" },
            paths: {
              "/pets": {
                post: {
                  operationId: "example-pet",
                  requestBody: { content },
                  responses: { 200: { description: "OK", content } },
                },
              },
            },
          });
          await new Promise((resolve) => setTimeout(resolve, 100));
          const operation = doc.shadowRoot.getElementById("example-pet");
          const root = (selector) => {
            const element = operation.querySelector(selector);
            return element.shadowRoot || element;
          };
          const response = root("api-response");
          const tree = response.querySelector("json-tree");
          return {
            request: root("api-request").querySelector("textarea").value,
            response: tree ? tree.data : response.querySelector("pre").textContent.trim(),
          };
        },
        [mimeType, example],
      );
      await waitForRender(page);
      assert.deepEqual(shown, {
        request: typeof example === "string" ? example : JSON.stringify(example, null, 2),
        response: example,
      });
    });
  }
});
