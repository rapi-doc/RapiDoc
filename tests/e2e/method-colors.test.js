import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  assertNoPageErrors,
  createTestServer,
  launchTestBrowser,
  loadHarness,
} from "../helpers/test-harness.js";

const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace", "query"];

/** How different two `rgb()` colors look: 100 times their distance in OKLab. */
function distance(a, b) {
  const lab = (color) => {
    const [red, green, blue] = color.match(/[\d.]+/g).map((part) => {
      const value = part / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
    const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
    const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  };
  const [x, y] = [lab(a), lab(b)];
  return 100 * Math.hypot(...x.map((value, i) => value - y[i]));
}

// Every method of OpenAPI 3.2, with markdown in the descriptions (fixtures/specs/13-all-methods.yaml)
describe("E2E: Every HTTP method", () => {
  let serverInstance;
  let browser;
  let page;

  before(async () => {
    serverInstance = await createTestServer();
    browser = await launchTestBrowser();
    page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
  });

  after(async () => {
    await browser?.close();
    serverInstance?.server?.close();
  });

  const load = (params) =>
    loadHarness(page, serverInstance.baseUrl, {
      spec: "/specs/13-all-methods.yaml",
      "render-style": "read",
      "show-method-in-nav-bar": "as-colored-text",
      ...params,
    });

  // The least distance: in dark, QUERY is between the blue of GET and the violet of PATCH
  for (const [scheme, least] of [
    ["light", 6],
    ["dark", 4],
  ]) {
    it(`gives each method a color of its own, in the sidebar and on the page (${scheme})`, async () => {
      await load({ "color-scheme": scheme });
      const { nav, body, fallback } = await page.evaluate((methods) => {
        const root = document.getElementById("thedoc").shadowRoot;
        const colors = (selector) =>
          Object.fromEntries(
            methods.map((method) => {
              const element = root.querySelector(`${selector}.${method}`);
              return [method, element && getComputedStyle(element).color];
            }),
          );
        const probe = document.createElement("i");
        probe.style.color = "var(--method-default)";
        root.querySelector(".body, .main-content").append(probe);
        const fallback = getComputedStyle(probe).color;
        probe.remove();
        return {
          nav: colors(".nav-method"),
          body: colors(".expanded-endpoint-body .method-fg"),
          fallback,
        };
      }, METHODS);
      assert.deepEqual(nav, body, "the same color in both places");
      for (const [i, method] of METHODS.entries()) {
        assert.ok(body[method], `${method} is on the page`);
        assert.notEqual(body[method], fallback, `${method} has a color of its own`);
        for (const other of METHODS.slice(i + 1)) {
          const apart = distance(body[method], body[other]);
          assert.ok(apart >= least, `${method} and ${other} are ${apart.toFixed(1)} apart`);
        }
      }
      assertNoPageErrors(page);
    });
  }

  it("renders the markdown of the overview, the tag and the operations", async () => {
    await load();
    const found = await page.evaluate(() => {
      const root = document.getElementById("thedoc").shadowRoot;
      const has = (scope, selector) => Boolean(root.querySelector(`${scope} ${selector}`));
      return {
        overview: ["strong", "ol > li", "blockquote code", 'a[href$="#get-product"]'].map((s) =>
          has("#overview .m-markdown", s),
        ),
        rows: root.querySelectorAll('[id="tag--products"] .m-markdown tbody tr').length,
        get: ["em", "pre code", 'a[href$="#query-product"]'].map((s) => has("#get-product", s)),
        put: ["strong", "ul > li"].map((s) => has("#replace-product", `.m-markdown ${s}`)),
        delete: has("#remove-product", "blockquote"),
        patch: has("#change-product", "del code"),
      };
    });
    assert.deepEqual(found, {
      overview: [true, true, true, true],
      rows: 4,
      get: [true, true, true],
      put: [true, true],
      delete: true,
      patch: true,
    });
  });
});
