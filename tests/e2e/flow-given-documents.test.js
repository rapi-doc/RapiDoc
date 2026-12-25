import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser } from "../helpers/test-harness.js";

// <rapi-flow>.loadArazzo(): documents the page read itself (a Confluence attachment, a file
// picker), given as text or objects at an address nothing serves. The page (fixtures/html/
// flow-given.html) reads tests/fixtures/flow/ and hands it over under /given/, which 404s, so
// anything shown came from memory.

describe("E2E: <rapi-flow> loadArazzo", () => {
  let serverInstance;
  let browser;
  let page;
  let baseUrl;
  const pageErrors = [];
  const givenRequests = [];

  before(async () => {
    serverInstance = await createTestServer();
    baseUrl = serverInstance.baseUrl;
    browser = await launchTestBrowser();
    page = await browser.newPage();
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("request", (req) => {
      if (new URL(req.url()).pathname.startsWith("/given/")) givenRequests.push(req.url());
    });
    await page.goto(`${baseUrl}/flow-given.html`, { waitUntil: "load" });
    await page.waitForFunction(() =>
      ["rapi-flow", "rapi-doc", "rapi-doc-mini"].every((t) => customElements.get(t)),
    );
  });

  after(async () => {
    if (page) await page.close();
    if (browser) await browser.close();
    if (serverInstance?.server) serverInstance.server.close();
  });

  /**
   * Calls loadArazzo with the fixture files as text; `keyBy` names the source or gives its URL.
   * allow-arazzo-url-load="true" has the element follow the document: it hands each paired
   * element its source (without it the page decides what they show, as with arazzo-url).
   */
  const loadGiven = (forIds, keyBy) =>
    page.evaluate(
      async ({ forIds, keyBy }) => {
        const flow = document.getElementById("flow");
        flow.setAttribute("for", forIds);
        flow.setAttribute("allow-arazzo-url-load", "true");
        const [arazzo, shop] = await Promise.all(
          ["/flow/shop.arazzo.yaml", "/flow/shop.yaml"].map((u) => fetch(u).then((r) => r.text())),
        );
        let loaded = 0;
        flow.addEventListener("after-load", () => loaded++, { once: true });
        await flow.loadArazzo(arazzo, {
          url: "/given/shop.arazzo.yaml",
          sources: { [keyBy === "name" ? "shop" : "./shop.yaml"]: shop },
        });
        return {
          loaded,
          arazzoUrl: flow.arazzoUrl,
          workflows: flow.workflowIds,
          sources: [...flow.sources.keys()],
          problems: flow.problems.map((p) => p.message),
        };
      },
      { forIds, keyBy },
    );

  it("shows a given document and its source keyed by name, and a paired mini gets the spec", async () => {
    const result = await loadGiven("mini", "name");
    assert.equal(result.loaded, 1, "after-load fired before loadArazzo resolved");
    assert.equal(result.arazzoUrl, "/given/shop.arazzo.yaml");
    assert.deepEqual(result.workflows, ["browse", "checkout", "audit"]);
    assert.deepEqual(result.sources, ["shop"]);
    assert.deepEqual(result.problems, []);
    // The mini shows the shown workflow's operations, from the spec handed over
    await page.waitForFunction(() =>
      document.getElementById("mini").shadowRoot?.textContent.includes("/items/{id}"),
    );
    const filter = await page.evaluate(() =>
      document.getElementById("mini").getAttribute("filter-operations"),
    );
    assert.equal(filter, "GET /items GET /items/{id}");
    assert.deepEqual(givenRequests, [], "nothing was fetched from the given addresses");
  });

  it("a paired mini lists the workflow's calls, not the spec's webhooks", async () => {
    await page.evaluate(async () => {
      const [arazzo, shop] = await Promise.all(
        ["/flow/shop.arazzo.yaml", "/flow/shop.yaml"].map((u) => fetch(u).then((r) => r.text())),
      );
      const hook =
        "\nwebhooks:\n  itemSold:\n    post:\n      summary: Item sold\n      responses: { '200': { description: OK } }\n";
      await document.getElementById("flow").loadArazzo(arazzo, {
        url: "/given/shop.arazzo.yaml",
        sources: { shop: `${shop.replace(/^(\s*title:).*$/m, "$1 Shop with a webhook")}${hook}` },
      });
    });
    const operations = () =>
      page.evaluate(() =>
        document
          .getElementById("mini")
          .resolvedSpec?.tags.flatMap((t) => t.paths.map((p) => `${p.method} ${p.path}`)),
      );
    await page.waitForFunction(
      () => document.getElementById("mini").resolvedSpec?.info?.title === "Shop with a webhook",
    );
    assert.deepEqual(await operations(), ["get /items", "get /items/{id}"]);
    // The webhook is there: `/**` shows it
    await page.evaluate(() =>
      document.getElementById("mini").setAttribute("filter-operations", "/**"),
    );
    await page.waitForFunction(() =>
      document.getElementById("mini").shadowRoot.textContent.includes("itemSold"),
    );
    assert.ok((await operations()).includes("post itemSold"));
  });

  it("takes a source keyed by its URL, and a paired <rapi-doc> keeps that URL", async () => {
    const result = await loadGiven("doc", "url");
    assert.deepEqual(result.problems, []);
    // A paired <rapi-doc> supplies its source: indexed once it has processed the spec handed over
    await page.waitForFunction(() => document.getElementById("flow").sources.has("shop"));
    const specUrl = await page.evaluate(() => document.getElementById("doc").specUrl);
    assert.equal(specUrl, `${baseUrl}/given/shop.yaml`);
    assert.deepEqual(givenRequests, []);
  });

  it("hands a paired element a newer document given at the same address", async () => {
    await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const [arazzo, shop] = await Promise.all(
        ["/flow/shop.arazzo.yaml", "/flow/shop.yaml"].map((u) => fetch(u).then((r) => r.text())),
      );
      await flow.loadArazzo(arazzo, {
        url: "/given/shop.arazzo.yaml",
        sources: { shop: shop.replace(/^(\s*title:).*$/m, "$1 Edited shop") },
      });
    });
    await page.waitForFunction(() =>
      document.getElementById("doc").shadowRoot?.textContent.includes("Edited shop"),
    );
    assert.deepEqual(givenRequests, []);
  });

  it("fetches a source that was not given, as before", async () => {
    const problems = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      flow.removeAttribute("for");
      flow.removeAttribute("allow-arazzo-url-load");
      const arazzo = await fetch("/flow/shop.arazzo.yaml").then((r) => r.text());
      await flow.loadArazzo(arazzo, { url: "/given/other.arazzo.yaml" });
      return flow.problems.map((p) => p.message);
    });
    // Listed once: the pairing after the load does not fetch it again
    assert.equal(problems.length, 1);
    assert.match(problems[0], /could not load \.\/shop\.yaml: 404/);
    assert.ok(givenRequests.some((u) => u.endsWith("/given/shop.yaml")));
    givenRequests.length = 0;
  });

  it("rejects a document that is not YAML or JSON", async () => {
    const error = await page.evaluate(() =>
      document
        .getElementById("flow")
        .loadArazzo("")
        .then(
          () => "",
          (err) => err.message,
        ),
    );
    assert.match(error, /empty/);
  });

  it("raised no page errors", () => {
    assert.deepEqual(pageErrors, []);
  });
});
