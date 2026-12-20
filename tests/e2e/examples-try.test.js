import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser, loadHarness } from "../helpers/test-harness.js";

describe("E2E: Example Values & Try-It-Out Console", () => {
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

  it('pre-populates form inputs when fill-request-fields-with-example="true"', async () => {
    await loadHarness(page, baseUrl, {
      spec: "/specs/06-examples.yaml",
      "render-style": "read",
      "fill-request-fields-with-example": "true",
    });

    const inputValue = await page.evaluate(() => {
      const doc = document.getElementById("thedoc");
      const req = doc.shadowRoot.querySelector("api-request");
      const input =
        req && req.shadowRoot ? req.shadowRoot.querySelector('input[type="text"]') : null;
      return input ? input.value : null;
    });
    assert.equal(
      inputValue,
      "CUST-9876",
      "Parameter input should be pre-filled with example value",
    );
  });

  it('leaves form inputs empty when fill-request-fields-with-example="false"', async () => {
    await loadHarness(page, baseUrl, {
      spec: "/specs/06-examples.yaml",
      "render-style": "read",
      "fill-request-fields-with-example": "false",
    });

    const inputValue = await page.evaluate(() => {
      const doc = document.getElementById("thedoc");
      const req = doc.shadowRoot.querySelector("api-request");
      const input =
        req && req.shadowRoot ? req.shadowRoot.querySelector('input[type="text"]') : null;
      return input ? input.value : null;
    });
    assert.equal(
      inputValue,
      "",
      "Parameter input should be blank when fill-request-fields-with-example is false",
    );
  });

  it('displays cURL preview prior to request when show-curl-before-try="true"', async () => {
    await loadHarness(page, baseUrl, {
      spec: "/specs/07-mock-try.yaml",
      "render-style": "read",
      "show-curl-before-try": "true",
    });

    const hasCurl = await page.evaluate(() => {
      const doc = document.getElementById("thedoc");
      const req = doc.shadowRoot.querySelector("api-request");
      return req && req.shadowRoot ? req.shadowRoot.textContent.includes("curl") : false;
    });
    assert.equal(hasCurl, true, "cURL command preview should be visible in request panel");
  });

  it("sends the request with TRY and shows the server's response", async () => {
    // The spec's servers are not reachable: point Try at the test server's echo endpoint
    const server = `${baseUrl}/api/v1`;
    await loadHarness(page, baseUrl, {
      spec: "/specs/07-mock-try.yaml",
      "render-style": "read",
      "allow-try": "true",
      "server-url": server,
      "default-api-server": server,
    });

    const echo = page.locator('api-request[method="get"][path="/echo"]');
    await echo.locator('button[part~="btn-try"]').click();

    const status = echo.locator(".response-message");
    await status.waitFor({ state: "visible" });
    assert.ok((await status.textContent()).includes("200"), "the echo endpoint answered 200");

    // The body only the test server sends (createTestServer in helpers/test-harness.js)
    const body = echo.locator(".tab-panel code.language-json");
    await body.waitFor({ state: "visible" });
    const text = await body.textContent();
    assert.ok(text.includes('"received": "Hello RapiDoc"'), text);
    assert.ok(text.includes('"trace": "trace-abc-123"'), text);
  });
});
