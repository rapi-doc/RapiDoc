// `language` and `labels` in the browser: the pack is loaded from the bundle's folder, the page waits for
// it, and pre-rendered HTML stays until the element has it.
import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import YAML from "yaml";
import ar from "../../packages/rapidoc/src/lang/ar.js";
import de from "../../packages/rapidoc/src/lang/de.js";
import en from "../../packages/rapidoc/src/lang/en.js";
import ja from "../../packages/rapidoc/src/lang/ja.js";
import ru from "../../packages/rapidoc/src/lang/ru.js";
import {
  assertNoPageErrors,
  createTestServer,
  launchTestBrowser,
  loadHarness,
  waitForRender,
} from "../helpers/test-harness.js";

const PRERENDER = new URL("../../packages/rapidoc-prerender/dist/index.js", import.meta.url);
const SPEC = "04-request-response.yaml";

/** The text of the page, with that of the elements inside */
function pageText() {
  const visit = (root) =>
    [...root.childNodes]
      .map((node) => {
        if (node.nodeType === Node.TEXT_NODE) return node.data;
        if (node.nodeType !== Node.ELEMENT_NODE || /^(STYLE|SCRIPT)$/.test(node.tagName)) return "";
        return visit(node.shadowRoot || node);
      })
      .join(" ");
  return visit(document.querySelector("rapi-doc").shadowRoot).replace(/\s+/g, " ");
}

describe("the language of <rapi-doc>", () => {
  let browser;
  let page;
  let harness;
  let renderRapiDoc;

  before(async () => {
    ({ renderRapiDoc } = await import(PRERENDER.href));
    harness = await createTestServer();
    browser = await launchTestBrowser();
  });

  after(async () => {
    await browser?.close();
    harness?.server.close();
  });

  beforeEach(async () => {
    await page?.close();
    page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  });

  const load = (attributes) =>
    loadHarness(page, harness.baseUrl, { "spec-url": `/specs/${SPEC}`, ...attributes });

  for (const renderStyle of ["read", "view", "focused", "tag"]) {
    it(`shows German in render-style="${renderStyle}"`, async () => {
      await load({ language: "de", "render-style": renderStyle });
      const text = await page.evaluate(pageText);
      assert.ok(text.includes(de.authentication), "the sections");
      assert.ok(!text.includes(en.overview), "nothing is left in English");
    });
  }

  it("loads only the pack it needs, and none for English", async () => {
    const packs = [];
    page.on("request", (request) => {
      if (request.url().includes("/lang/")) packs.push(new URL(request.url()).pathname);
    });
    await load({});
    assert.deepEqual(packs, []);
    await load({ language: "pt-BR" });
    assert.deepEqual(packs, ["/lang/pt.js"]);
  });

  it("changes with the attribute, and back", async () => {
    await load({ language: "ja" });
    const overview = () =>
      page.evaluate(() =>
        document.querySelector("rapi-doc").shadowRoot.querySelector(".nav-bar").textContent.trim(),
      );
    assert.ok((await overview()).includes(ja.overview));
    for (const [language, texts] of [
      ["ru", ru],
      ["en", en],
      ["ja", ja],
    ]) {
      await page.evaluate((code) => {
        document.querySelector("rapi-doc").language = code;
      }, language);
      await page.waitForFunction(
        (text) =>
          document
            .querySelector("rapi-doc")
            .shadowRoot.querySelector(".nav-bar")
            .textContent.includes(text),
        texts.overview,
      );
    }
    assertNoPageErrors(page);
  });

  it("shows the status of a request in the language", async () => {
    await page.route("**/download", (route) => route.fulfill({ status: 200, body: "{}" }));
    await load({ language: "de", "server-url": harness.baseUrl });
    await page.locator('api-request[path="/download"] button[part~="btn-try"]').click();
    const status = page.locator('api-request[path="/download"] .response-message');
    await status.waitFor();
    const text = (await status.textContent()).replace(/\s+/g, " ");
    const [before, after] = de.responseStatusIs.split("{status}");
    assert.match(
      text,
      new RegExp(`${before}(OK:)?200 · ${de.took.replace("{time}", ".+")}${after}`),
    );
  });

  it("lays the page out from right to left in Arabic, but not paths and code", async () => {
    await load({ language: "ar" });
    const layout = () =>
      page.evaluate(() => {
        const root = document.querySelector("rapi-doc").shadowRoot;
        const left = (selector) => root.querySelector(selector).getBoundingClientRect().left;
        const path = root.querySelector('[part~="label-operation-path"]');
        // Where "/" is drawn: the first character of the path
        const range = document.createRange();
        range.setStart(path.firstChild, 0);
        range.setEnd(path.firstChild, 1);
        const json = [...root.querySelectorAll("api-response, api-request")]
          .map((el) => el.shadowRoot.querySelector("textarea, json-tree"))
          .find(Boolean);
        return {
          navIsRight: left(".nav-bar") > left(".main-content"),
          slashIsLeft: range.getBoundingClientRect().left <= path.getBoundingClientRect().left + 1,
          json: getComputedStyle(json.shadowRoot?.querySelector(".json-tree") || json).direction,
        };
      });
    assert.ok((await page.evaluate(pageText)).includes(ar.authentication));
    assert.deepEqual(await layout(), { navIsRight: true, slashIsLeft: true, json: "ltr" });

    // page-direction wins over the language
    await page.evaluate(() =>
      document.querySelector("rapi-doc").setAttribute("page-direction", "ltr"),
    );
    await waitForRender(page, "rapi-doc");
    assert.equal((await layout()).navIsRight, false);
  });

  it("puts labels over the texts of the language", async () => {
    await load({ language: "de", labels: '{"authentication": "Anmeldung nötig"}' });
    const text = await page.evaluate(pageText);
    assert.ok(text.includes("Anmeldung nötig"));
    assert.ok(!text.includes(de.authentication));
    assert.ok(text.includes(de.response));
  });

  it("shows English for a language without a pack, and when the pack can't be loaded", async () => {
    await load({ language: "xx" });
    assert.ok((await page.evaluate(pageText)).includes(en.authentication));

    await page.route("**/lang/de.js", (route) => route.fulfill({ status: 404, body: "" }));
    await load({ language: "de" });
    assert.ok((await page.evaluate(pageText)).includes(en.authentication));
  });

  it("does not show English first while the pack loads", async () => {
    const release = Promise.withResolvers();
    await page.route("**/lang/de.js", async (route) => {
      await release.promise;
      await route.continue();
    });
    await page.goto(`${harness.baseUrl}/test-harness.html?language=de&spec-url=/specs/${SPEC}`);
    await page.waitForTimeout(500);
    assert.ok(!(await page.evaluate(pageText)).includes(en.authentication));
    release.resolve();
    await page.waitForFunction(() => document.querySelector("rapi-doc").resolvedSpec);
    await waitForRender(page, "rapi-doc");
    assert.ok((await page.evaluate(pageText)).includes(de.authentication));
  });

  describe("pre-rendered", () => {
    const spec = YAML.parse(
      fs.readFileSync(new URL(`../fixtures/specs/${SPEC}`, import.meta.url), "utf8"),
    );
    spec.servers = [{ url: "https://api.example.com" }];

    const serve = async (options) => {
      const html = await renderRapiDoc({ spec, ...options });
      await page.route("**/prerendered", (route) =>
        route.fulfill({
          contentType: "text/html; charset=utf-8",
          body: `<!doctype html><style>body{margin:0;height:100vh}</style><script type="module" src="/rapidoc-min.js"></script>${html}`,
        }),
      );
    };
    const takenOver = async () => {
      await page.waitForFunction(() => document.querySelector("rapi-doc").resolvedSpec);
      await waitForRender(page, "rapi-doc");
    };

    for (const [language, texts] of Object.entries({ de, ja })) {
      it(`keeps the ${language} HTML until its pack is there`, async () => {
        await serve({ language });
        const release = Promise.withResolvers();
        await page.route(`**/lang/${language}.js`, async (route) => {
          await release.promise;
          await route.continue();
        });
        await page.goto(`${harness.baseUrl}/prerendered`);
        await page.waitForFunction(() => customElements.get("rapi-doc"));
        await page.waitForTimeout(300);
        assert.ok((await page.evaluate(pageText)).includes(texts.authentication));
        release.resolve();
        await takenOver();
        assert.ok((await page.evaluate(pageText)).includes(texts.authentication));
        assertNoPageErrors(page);
      });
    }

    it("goes on in English when the pack is missing", async () => {
      await serve({ language: "de" });
      await page.route("**/lang/de.js", (route) => route.fulfill({ status: 404, body: "" }));
      await page.goto(`${harness.baseUrl}/prerendered`);
      await takenOver();
      assert.ok((await page.evaluate(pageText)).includes(en.overview));
      assertNoPageErrors(page);
    });
  });
});
