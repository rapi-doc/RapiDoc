/** `renderReferencePage`: a page of the portal's API reference, and how much of it fits in a size limit. */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  customThemeStyle,
  renderReferencePage,
  resolveSpecInput,
  sectionLinks,
} from "../../packages/rapidoc-prerender/src/internal.js";

const NAMES = ["listCrates", "addCrate", "dropCrate", "countCrates"];
const operation = (name, tag) => ({
  operationId: name,
  summary: `Summary of ${name}`,
  description: `Description of ${name}`,
  tags: [tag],
  parameters: [
    { name: `${name}Param`, in: "query", description: "d".repeat(300), schema: { type: "string" } },
  ],
  requestBody: {
    content: { "application/json": { schema: { $ref: `#/components/schemas/${name}Body` } } },
  },
  responses: {
    200: { description: `Answer of ${name}` },
  },
});
const body = (name) => ({
  type: "object",
  properties: { [`${name}Field`]: { type: "string", description: "x".repeat(600) } },
});
const spec = await resolveSpecInput({
  openapi: "3.1.0",
  info: { title: "Cargo", version: "1", description: "About cargo." },
  tags: [
    { name: "Crates", description: "All about crates." },
    { name: "Ships", description: "All about ships." },
  ],
  paths: {
    ...Object.fromEntries(NAMES.map((name) => [`/${name}`, { post: operation(name, "Crates") }])),
    "/ships": { post: operation("listShips", "Ships") },
  },
  components: {
    schemas: Object.fromEntries([...NAMES, "listShips"].map((name) => [`${name}Body`, body(name)])),
  },
});
const attributes = { "show-side-nav": "false", "show-header": "false", "schema-style": "table" };
const page = (options) =>
  renderReferencePage(spec, {
    ...attributes,
    "render-style": "tag",
    tagId: "tag--crates",
    ...options,
  });
const has = (html, what) => NAMES.filter((name) => html.includes(what(name))).length;
const parts = (html) => ({
  titles: has(html, (name) => `Summary of ${name}`),
  descriptions: has(html, (name) => `Description of ${name}`),
  parameters: has(html, (name) => `${name}Param`),
  schemas: has(html, (name) => `${name}Field`),
  responses: has(html, (name) => `Answer of ${name}`),
});

describe("renderReferencePage", () => {
  const all = { titles: 4, descriptions: 4, parameters: 4, schemas: 4, responses: 4 };

  for (const style of ["tag", "read", "view", "focused"]) {
    it(`${style}: a tag's page has its operations in full, and no other tag's`, () => {
      const { html, detail } = page({ "render-style": style });
      assert.equal(detail, "full");
      assert.deepEqual(parts(html), all);
      assert.ok(html.includes("All about crates."));
      assert.ok(!html.includes("listShipsField"));
    });

    it(`${style}: the overview has the API's description and no operation in full`, () => {
      const { html } = page({ "render-style": style, tagId: undefined });
      assert.ok(html.includes("About cargo."));
      assert.equal(parts(html).schemas, 0);
    });

    it(`${style}: over the limit, every operation has less, in the same steps`, () => {
      const size = (options) => Buffer.byteLength(page({ "render-style": style, ...options }).html);
      const seen = [];
      let maxBytes = size() - 1;
      while (seen.length < 20) {
        const { html, detail } = page({ "render-style": style, maxBytes });
        assert.ok(Buffer.byteLength(html) <= maxBytes, `${detail} is within ${maxBytes}`);
        seen.push(detail);
        if (detail === "none") {
          assert.equal(html, "");
          break;
        }
        const { titles, descriptions, parameters, schemas, responses } = parts(html);
        assert.deepEqual([schemas, responses], [0, 0], detail);
        assert.equal(parameters, detail === "parameters" ? 4 : 0, detail);
        if (detail !== "partial") assert.deepEqual([titles, descriptions], [4, 4], detail);
        else assert.ok(descriptions < 4);
        maxBytes = Buffer.byteLength(html) - 1;
      }
      assert.deepEqual([...new Set(seen)], ["parameters", "descriptions", "partial", "none"]);
    });
  }

  it("writes a page of less, and quickly, for schemas that would be gigabytes", async () => {
    // Each level uses the next ten times: 10 million properties
    const level = (n) => ({
      type: "object",
      properties: Object.fromEntries(
        Array.from({ length: 10 }, (_, i) => [`p${i}`, { $ref: `#/components/schemas/L${n + 1}` }]),
      ),
    });
    const schemas = Object.fromEntries(Array.from({ length: 7 }, (_, n) => [`L${n}`, level(n)]));
    const heavy = await resolveSpecInput({
      openapi: "3.1.0",
      info: { title: "Heavy", version: "1" },
      paths: {
        "/a": {
          get: {
            tags: ["t"],
            responses: {
              200: {
                description: "ok",
                content: { "application/json": { schema: { $ref: "#/components/schemas/L0" } } },
              },
            },
          },
        },
      },
      components: { schemas: { ...schemas, L7: { type: "string" } } },
    });
    for (const maxBytes of [1_500_000, Infinity]) {
      const start = Date.now();
      const { detail } = renderReferencePage(heavy, {
        "render-style": "tag",
        tagId: "tag--t",
        maxBytes,
      });
      assert.equal(detail, "parameters");
      assert.ok(Date.now() - start < 5000);
    }
  });

  it("does not change the model", () => {
    page({ maxBytes: 20000 });
    assert.deepEqual(parts(page().html), all);
  });

  it("links to the pages of the sections", () => {
    const sectionHref = sectionLinks(spec, "/base/apis/cargo");
    assert.equal(sectionHref("tag--ships"), "/base/apis/cargo/ships");
    assert.equal(sectionHref("overview"), "/base/apis/cargo#overview");
    assert.match(
      sectionHref(spec.tags[1].paths[0].elementId),
      /^\/base\/apis\/cargo\/ships#.*list-ships$/,
    );
    assert.ok(page({ sectionHref }).html.includes('href="/base/apis/cargo/ships"'));
  });

  it("customThemeStyle is what the element sets for a hex accent", () => {
    assert.match(customThemeStyle("#f59e0b"), /^--primary:#f59e0b;--primary-foreground:#000000;/);
    assert.equal(customThemeStyle("cobalt"), "");
  });
});
