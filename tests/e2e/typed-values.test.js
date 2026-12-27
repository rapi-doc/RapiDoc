import { describe, it, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

const body = { type: "object", properties: { n: { type: "string" } } };
// Two operations with the same example, and two with the same form
const json = { "application/json": { schema: body, example: { n: "A" } } };
const form = {
  "multipart/form-data": {
    schema: {
      type: "object",
      properties: {
        text: { type: "string", example: "T" },
        off: { type: "string", example: "T", "x-fill-example": "no" },
        list: { type: "array", items: { type: "string" }, example: ["L"] },
        object: { type: "object", properties: { a: { type: "string", example: "O" } } },
        file: { type: "string", format: "binary" },
      },
    },
  },
};
const operation = (operationId, content) => ({
  post: { operationId, requestBody: { content }, responses: { 200: { description: "OK" } } },
});
const SPEC = {
  openapi: "3.1.0",
  info: { title: "Typed values", version: "1" },
  components: {
    securitySchemes: {
      // named like the scheme type, which is also a class of every API key's input
      apiKey: { type: "apiKey", in: "header", name: "X-Key" },
      other: { type: "apiKey", in: "header", name: "X-Other" },
      token: { type: "http", scheme: "bearer" },
      basic: { type: "http", scheme: "basic" },
      oauth: {
        type: "oauth2",
        flows: { clientCredentials: { tokenUrl: "https://example.com/token", scopes: {} } },
      },
    },
  },
  paths: {
    "/json-1": operation("json-1", json),
    "/json-2": operation("json-2", json),
    "/form-1": operation("form-1", form),
    "/form-2": operation("form-2", form),
    "/one": {
      post: {
        operationId: "one",
        requestBody: {
          content: {
            "application/json": {
              schema: body,
              examples: {
                a: { value: { n: "A" } },
                b: { value: { n: "B" } },
                c: { value: { n: "B" } },
              },
            },
            "text/plain": { schema: { type: "string" }, example: "\n  two  \n\nlines " },
          },
        },
        responses: { 200: { description: "OK" } },
      },
    },
  },
};

// Lit skips a value it has already written, even when a person has typed over it since: these fields
// have to change anyway, and must not change while someone is typing
describe("E2E: Fields a person has typed in", () => {
  let serverInstance;
  let browser;
  let page;

  before(async () => {
    serverInstance = await createTestServer();
    browser = await launchTestBrowser();
    page = await browser.newPage();
  });

  beforeEach(async () => {
    await loadHarness(page, serverInstance.baseUrl, {
      spec: "/specs/05-auth.yaml",
      "render-style": "read",
    });
    await page.evaluate((spec) => document.getElementById("thedoc").loadSpec(spec), SPEC);
    await page.locator("#one textarea").first().waitFor();
  });

  after(async () => {
    await browser?.close();
    serverInstance?.server?.close();
  });

  const settle = () =>
    page.evaluate(async () => {
      await document.getElementById("thedoc").updateComplete;
      await new Promise((resolve) => setTimeout(resolve, 30));
    });

  describe("API keys (#902)", () => {
    const scheme = (id) => page.locator(`#security-scheme-${id}`);
    const type = (id, text, nth = 0) => scheme(id).locator("input").nth(nth).fill(text);
    const valueOf = (id, nth = 0) => scheme(id).locator("input").nth(nth).inputValue();
    const press = async (parent, name) => {
      await parent.getByRole("button", { name, exact: true }).click();
      await settle();
    };
    const clearAll = () => press(page.locator("#auth"), "CLEAR ALL API KEYS");

    it("CLEAR ALL API KEYS empties the fields, also the second time", async () => {
      for (let i = 0; i < 2; i++) {
        await type("apiKey", "K1");
        await press(scheme("apiKey"), "SET");
        await clearAll();
        assert.equal(await valueOf("apiKey"), "");
      }
    });

    it("empties Basic credentials and text that was not set", async () => {
      await type("basic", "user", 0);
      await type("basic", "pass", 1);
      await press(scheme("basic"), "SET");
      assert.equal(await valueOf("basic", 0), "user", "SET leaves them in the fields");
      await type("token", "T1");
      await clearAll();
      assert.deepEqual(
        [await valueOf("basic", 0), await valueOf("basic", 1), await valueOf("token")],
        ["", "", ""],
      );
    });

    it("leaves the OAuth client ID and secret", async () => {
      await scheme("oauth").locator(".oauth-client-id").fill("client");
      await type("apiKey", "K1");
      await press(scheme("apiKey"), "SET");
      await clearAll();
      assert.equal(await scheme("oauth").locator(".oauth-client-id").inputValue(), "client");
    });

    it("REMOVE empties only its own scheme", async () => {
      await type("apiKey", "K1");
      await press(scheme("apiKey"), "SET");
      await type("other", "K2");
      await press(scheme("apiKey"), "REMOVE");
      assert.deepEqual([await valueOf("apiKey"), await valueOf("other")], ["", "K2"]);
    });

    it("keeps a half-typed key when the page renders", async () => {
      await type("apiKey", "K");
      await page.evaluate(() => document.getElementById("thedoc").requestUpdate());
      await settle();
      assert.equal(await valueOf("apiKey"), "K");
    });

    it("shows a key set by the host page over a typed one", async () => {
      await type("apiKey", "K1");
      await page.evaluate(() => document.getElementById("thedoc").setApiKey("apiKey", "HOST"));
      await settle();
      assert.equal(await valueOf("apiKey"), "HOST");
    });
  });

  describe("request body", () => {
    const editor = () => page.locator("#one textarea.request-body-param-user-input");
    const pick = async (label, value) => {
      await page.locator(`#one select[aria-label="${label}"]`).selectOption(value);
      await settle();
    };

    it("shows the example that is picked, also one with the same text", async () => {
      await editor().fill("typed");
      await pick("request body examples", "b");
      assert.deepEqual(JSON.parse(await editor().inputValue()), { n: "B" });
      await editor().fill("typed");
      await pick("request body examples", "c");
      assert.deepEqual(JSON.parse(await editor().inputValue()), { n: "B" });
    });

    it("shows the example of the media type that is picked, with its spaces and lines", async () => {
      await editor().fill("typed");
      await pick("request body media type", "text/plain");
      assert.equal(await editor().inputValue(), "\n  two  \n\nlines ");
      await editor().fill("typed");
      await pick("request body media type", "application/json");
      assert.deepEqual(JSON.parse(await editor().inputValue()), { n: "A" });
    });
  });

  // Focused mode shows every operation in the same <api-request>, with the same inputs
  describe("request body of the next operation, in focused mode", () => {
    const field = (name) => page.locator(`api-request [data-pname="${name}"]`);
    const valuesOf = async (...names) => {
      const values = await Promise.all(names.map((n) => field(n).evaluate((el) => `${el.value}`)));
      return values.map((value) => value.replace(/\s/g, ""));
    };
    const editor = () => page.locator("api-request textarea.request-body-param-user-input");
    const open = async (id) => {
      await page.evaluate(
        (elementId) => document.getElementById("thedoc").scrollToPath(elementId),
        id,
      );
      await page.locator(`api-request[path="/${id}"]`).waitFor();
      await settle();
    };
    const focused = async (fill) => {
      await page.evaluate((value) => {
        const doc = document.getElementById("thedoc");
        doc.setAttribute("fill-request-fields-with-example", value);
        doc.setAttribute("render-style", "focused");
      }, fill);
      await settle();
    };
    const typeInForm = async () => {
      for (const name of ["text", "off", "object"]) await field(name).fill("typed");
      await field("list").evaluate((el) => (el.value = ["typed"]));
      await field("file").setInputFiles({
        name: "a.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("a"),
      });
    };

    for (const fill of ["true", "false"]) {
      it(`starts with its own values, with examples ${fill === "true" ? "on" : "off"}`, async () => {
        await focused(fill);
        await open("json-1");
        await editor().fill("typed");
        await open("json-2");
        assert.equal(
          (await editor().inputValue()).replace(/\s/g, ""),
          fill === "true" ? '{"n":"A"}' : "",
        );

        await open("form-1");
        await typeInForm();
        await open("form-2");
        assert.deepEqual(
          await valuesOf("text", "off", "list", "object", "file"),
          fill === "true" ? ["T", "", "L", '{"a":"O"}', ""] : ["", "", "", "", ""],
        );
      });
    }

    it("keeps what was typed and chosen while the operation stays", async () => {
      await focused("true");
      await open("form-1");
      await typeInForm();
      for (const tab of ["schema", "example"]) {
        await page.locator(`api-request button[data-tab="${tab}"]`).first().click();
        await settle();
      }
      assert.deepEqual(await valuesOf("text", "off", "list", "object"), Array(4).fill("typed"));
      assert.equal(await field("file").evaluate((el) => el.files.length), 1);
    });
  });
});
