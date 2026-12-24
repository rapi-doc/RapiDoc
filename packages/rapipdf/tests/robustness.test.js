import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildDocDefinition, generatePdf, loadSpecFile } from "../src/node.js";
import { fontLicenses } from "../font-licenses.js";

/*
 * What a spec may contain that a tidy one doesn't: every operation is listed, an empty or numeric value
 * does no harm, and a small spec can't ask for an endless PDF.
 */

const ok = { 200: { description: "ok" } };
const spec = (paths, extra = {}) => ({
  openapi: "3.1.0",
  info: { title: "T", version: "1" },
  paths,
  ...extra,
});
const withBody = (type, schema) =>
  spec({ "/a": { post: { requestBody: { content: { [type]: { schema } } }, responses: ok } } });

/** The strings printed in the operations, joined; the rest of the document is left out. */
async function printed(source, options = {}) {
  const out = [];
  const collect = (node, key) => {
    if (typeof node === "string") {
      if (key === "text") out.push(node);
    } else if (Array.isArray(node)) node.forEach((item) => collect(item, key));
    else if (node && typeof node === "object") {
      for (const [name, value] of Object.entries(node)) collect(value, name);
    }
  };
  const only = { includeInfo: false, includeToc: false, includeSecurity: false };
  collect(buildDocDefinition(await loadSpecFile(source), { ...only, ...options }).content, "");
  return out.join("|");
}
const count = (text, part) => text.split(part).length - 1;

describe("operations", () => {
  it("without tags, with an empty list of them, or with several are all listed", async () => {
    const text = await printed(
      spec({
        "/none": { get: { summary: "No tags", responses: ok } },
        "/empty": { get: { summary: "Empty tags", tags: [], responses: ok } },
        "/both": { get: { summary: "Two tags", tags: ["one", "two", "one"], responses: ok } },
      }),
    );
    assert.match(text, /No tags/);
    assert.match(text, /Empty tags/);
    assert.match(text, /\|\d\. ONE\|/);
    assert.match(text, /\|\d\. TWO\|/);
    assert.equal(count(text, "Two tags"), 2, "once under each of its tags");
  });

  it("of OpenAPI 3.2 are listed: query and additional methods", async () => {
    const item = {
      query: { summary: "Search", responses: ok },
      additionalOperations: { COPY: { summary: "Duplicate", responses: ok } },
    };
    const text = await printed({ ...spec({ "/a": item }), openapi: "3.2.0" });
    assert.match(text, /QUERY.*Search/);
    assert.match(text, /COPY.*Duplicate/);
  });

  it("webhooks are the last group, also in a spec with nothing else", async () => {
    const webhooks = { newOrder: { post: { summary: "An order came in", responses: ok } } };
    const paths = { "/zebra": { get: { responses: ok } } };
    const text = await printed(spec(paths, { webhooks }));
    assert.match(text, /1\. ZEBRA.*2\. WEBHOOKS.*newOrder.*An order came in/);
    const alone = { openapi: "3.1.0", info: { title: "T", version: "1" }, webhooks };
    assert.match(await printed(alone, { language: "ru" }), /1\. ВЕБХУКИ.*newOrder/);
  });

  it("that are deprecated say so, and so do parameters", async () => {
    const parameters = [{ name: "old", in: "query", deprecated: true, schema: { type: "string" } }];
    const text = await printed(
      spec({ "/a": { get: { deprecated: true, parameters, responses: ok } } }),
    );
    assert.equal(count(text, "Deprecated"), 2);
    const fine = await printed(spec({ "/a": { get: { responses: ok } } }));
    assert.equal(count(fine, "Deprecated"), 0);
  });
});

describe("servers and response headers", () => {
  const server = {
    url: "https://{region}.example.com",
    variables: {
      region: { default: "eu", enum: ["eu", "us"], description: "Near **you**" },
      n: null,
    },
  };
  for (const theme of ["plain", "modern", "classic"]) {
    it(`an operation's own servers are printed with it, in ${theme}`, async () => {
      const files = { url: "https://files.example.com", description: "For files" };
      const servers = [{ url: "https://api.example.com" }];
      const own = { servers: [server, { url: "https://b.example.com" }], responses: ok };
      const paths = {
        "/api": { get: { responses: ok } },
        "/same": { get: { servers: [{ ...servers[0] }], responses: ok } },
        "/files": { servers: [files], get: { responses: ok }, post: own },
      };
      const text = await printed(spec(paths, { servers }), { theme });
      assert.equal(count(text, "SERVERS"), 2, "not where they are the API's");
      assert.match(text, /SERVERS\|.*https:\/\/files\.example\.com\|For files/);
      assert.match(text, /\{region\}\.example\.com.*region.*Default: \|eu.*Allowed: \|eu, us/);
      assert.match(text, /b\.example\.com/);
    });
  }

  it("the variables of the API's servers are printed on the page about it", async () => {
    const text = await printed(spec({}, { servers: [server] }), { includeInfo: true });
    assert.match(text, /region\|.*Default: \|eu\|.*Allowed: \|eu, us\|Near \|you/);
  });

  it("several servers are numbered, a single one is not", async () => {
    const two = [{ url: "https://a.example.com" }, { url: "https://b.example.com" }];
    const of = (servers) => printed(spec({ "/a": { get: { servers, responses: ok } } }));
    assert.match(await of(two), /1\.\|https:\/\/a\..*2\.\|https:\/\/b\./);
    assert.doesNotMatch(await of(two.slice(0, 1)), /1\.\|https/);
  });

  it("the headers of a response are printed like the fields of a body, above it", async () => {
    const list = { type: "array", items: { type: "string" } };
    const headers = {
      "X-Left": { description: "Calls left", schema: { type: "integer", minimum: 0 }, example: 0 },
      "X-Old": { deprecated: true, required: true, schema: { type: "string" } },
      "X-List": { schema: list, example: ["a", "b"] },
      "X-Empty": null,
    };
    const content = { "application/json": { schema: { type: "string" } } };
    const responses = { 200: { description: "ok", headers, content }, 204: { headers: {} } };
    const source = spec({ "/a": { get: { responses } } });
    const text = await printed(source);
    assert.match(text, /HEADERS.*X-Left.*integer.*Min 0.*Calls left.*X-Old\|\*.*Deprecated.*BODY/s);
    assert.equal(count(text, "HEADERS"), 1);
    assert.doesNotMatch(text, /NAME|Example/);
    const withExamples = await printed(source, { includeExamples: true });
    assert.match(withExamples, /Example: \|0\|.*Example: \|\["a","b"\]/);
    assert.match(await printed(source, { language: "de" }), /HEADER\|/);
  });
});

it("examples of parameters are printed whatever their value", async () => {
  const values = { zero: 0, no: false, object: { a: 1 }, list: ["x", "y"] };
  const parameters = Object.entries(values).map(([name, example]) => ({
    name,
    in: "query",
    example,
    schema: {},
  }));
  const text = await printed(spec({ "/a": { get: { parameters, responses: ok } } }), {
    includeExamples: true,
  });
  for (const value of ["|0|", "|false|", '|{"a":1}|', '|["x","y"]|'])
    assert.ok(text.includes(value));
});

describe("request bodies", () => {
  it("form fields have their type, limits, default and allowed values", async () => {
    const text = await printed(
      withBody("multipart/form-data", {
        type: "object",
        required: ["file"],
        properties: {
          file: { type: "string", format: "binary" },
          size: { type: "integer", minimum: 3, default: 0 },
          color: { type: "string", enum: ["red", "green"] },
          tags: { type: "array" },
          ids: { type: "array", items: { type: "integer" } },
          any: null,
        },
      }),
    );
    assert.match(text, /file\|\*/);
    assert.match(text, /Min 3/);
    assert.match(text, /Default: \|0/);
    assert.match(text, /red, green/);
    assert.match(text, /array of integer/);
    assert.doesNotMatch(text, /undefined|missing-type-info/);
  });

  it("a file in a Swagger 2.0 form is printed as one", async () => {
    const parameters = [{ name: "doc", in: "formData", type: "file", required: true }];
    const text = await printed({
      swagger: "2.0",
      info: { title: "T", version: "1" },
      paths: { "/a": { post: { consumes: ["multipart/form-data"], parameters, responses: ok } } },
    });
    assert.match(text, /doc\|\*\|binary/);
  });

  it("a form with objects or a choice in it is printed as a schema", async () => {
    const address = { type: "object", properties: { street: { type: "string" } } };
    const nested = { type: "object", properties: { address } };
    assert.match(await printed(withBody("multipart/form-data", nested)), /address.*street/);
    const choice = {
      oneOf: [nested, { type: "object", properties: { code: { type: "string" } } }],
    };
    assert.match(
      await printed(withBody("application/x-www-form-urlencoded", choice)),
      /street.*code/,
    );
  });

  it('a content type that only has "form" in its name is not a form', async () => {
    const list = {
      type: "array",
      items: { type: "object", properties: { deep: { type: "string" } } },
    };
    assert.match(await printed(withBody("application/vnd.platform+json", list)), /deep/);
  });
});

describe("empty and numeric values", () => {
  const messy = `
openapi: 3.1.0
info:
  title: 2024
  version: 1.0
  summary:
  description: 5
  contact:
  license:
servers: [null, { url: 7, description: 8 }]
tags: [null, { name: 1, description: 2 }, { name: }]
components:
  securitySchemes: { empty: null, key: { type: apiKey, name: 5, in: header, flows: } }
webhooks: { hook: null }
paths:
  /null:
  /a:
    summary:
    parameters: [null, { name: 1, in: query, description: 3, schema: }]
    get:
      tags: [1, null]
      summary: 6
      description: 7
      parameters:
      requestBody:
      responses:
        200:
        201: { description: 9, content: }
        202: { content: { application/json: } }
        203: { content: { application/json: { schema: } } }
        204:
          content:
            application/json:
              schema:
                title: 1
                description: 2
                properties: { a: null, b: { oneOf: [null, { type: string }] }, c: { anyOf: }, d: { type: array, items: }, e: { type: 12, format: 3, pattern: 4 } }
        x-note: { description: hidden }
    post:
  x-internal: { get: { responses: {} } }
`;
  for (const theme of ["plain", "modern", "classic"]) {
    it(`make a PDF in the ${theme} theme`, async () => {
      const options = { theme, includeExamples: true, includeApiList: true };
      for (const schemaStyle of ["tree", "table"]) {
        const pdf = await generatePdf(messy, { ...options, schemaStyle });
        assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
      }
      const text = await printed(messy, { ...options, includeInfo: true });
      assert.match(text, /1\.0/, "the version as it is written");
      assert.doesNotMatch(text, /hidden|x-internal|undefined|\[object/);
    });
  }

  it("does not change the spec it is given", async () => {
    const source = await loadSpecFile(messy);
    const before = JSON.stringify(source);
    buildDocDefinition(source);
    assert.equal(JSON.stringify(source), before);
  });
});

describe("a schema with no end", () => {
  const sizeOf = (schema) => {
    const definition = buildDocDefinition(withBody("application/json", schema));
    return JSON.stringify(definition).length;
  };

  it("is printed as deep as fits, the same depth everywhere", async () => {
    let schema = { type: "object", properties: { leaf: { type: "string" } } };
    for (let level = 5; level > 0; level--) {
      const fields = Array.from({ length: 14 }, (_, i) => [`l${level}f${i}`, schema]);
      schema = { type: "object", properties: Object.fromEntries(fields) };
    }
    for (const schemaStyle of ["tree", "table"]) {
      const text = await printed(withBody("application/json", schema), { schemaStyle });
      assert.equal(count(text, "l1f"), 14);
      assert.equal(count(text, "l2f"), 14 * 14);
      assert.equal(count(text, "l3f"), 0);
      assert.equal(count(text, "{…}"), 14 * 14);
    }
  });

  it("keeps every field of its first level", async () => {
    const fields = Array.from({ length: 3000 }, (_, i) => [`f${i}`, { type: "string" }]);
    const schema = { type: "object", properties: Object.fromEntries(fields) };
    assert.equal(count(await printed(withBody("application/json", schema)), "|f"), 3000);
  });

  it("is cut when alternatives double at every step", () => {
    for (const key of ["oneOf", "anyOf", "allOf"]) {
      let direct = { type: "object", properties: { leaf: { type: "string" } } };
      let through = direct;
      for (let i = 0; i < 40; i++) {
        direct = { [key]: [direct, direct] };
        through = {
          [key]: ["a", "b"].map((p) => ({ type: "object", properties: { [p]: through } })),
        };
      }
      assert.ok(sizeOf(direct) < 2e6, `${key} in ${key}`);
      assert.ok(sizeOf(through) < 2e6, `${key} through properties`);
    }
  });
});

it("every embedded font has its license and copyright in the notices", () => {
  const notices = Object.values(fontLicenses).flat();
  assert.deepEqual(notices.map(({ name }) => name).sort(), ["Montserrat", "Roboto", "Roboto Mono"]);
  for (const { name, text } of notices) assert.match(text, /Copyright[\s\S]*License/i, name);
});
