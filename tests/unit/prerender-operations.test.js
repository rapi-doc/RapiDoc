import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { dereference } from "@scalar/openapi-parser";
import { renderEndpoint, renderRapiDoc, renderSchema } from "@rapidoc/prerender";

const FIXTURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/specs");
const readFixture = (name) => YAML.parse(fs.readFileSync(path.join(FIXTURES, name), "utf8"));

const ENTITIES = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&amp;": "&" };

/** What a reader without JavaScript gets: the text, without styles, scripts and tags. */
const textOf = (html) =>
  html
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:lt|gt|quot|#39|amp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, " ");

const operationsOf = (spec) =>
  Object.entries(spec.paths).flatMap(([url, item]) =>
    Object.entries(item)
      .filter(([method]) => ["get", "post", "put", "patch", "delete"].includes(method))
      .map(([method, operation]) => ({ url, method, operation })),
  );

const spec = {
  openapi: "3.1.0",
  info: { title: "Cargo API", version: "1.0.0" },
  servers: [{ url: "https://api.example.com" }],
  tags: [{ name: "Shipments" }],
  components: {
    schemas: {
      Crate: {
        type: "object",
        properties: {
          crateLabel: { type: "string", description: "Printed on the crate." },
          isFragile: { type: "boolean", examples: [true] },
          innerCrate: { $ref: "#/components/schemas/Crate" },
          siblings: { type: "array", items: { $ref: "#/components/schemas/Crate" } },
        },
      },
      Problem: {
        type: "object",
        properties: { problemCode: { type: "string", description: "Machine-readable." } },
      },
    },
  },
  paths: {
    "/crates/{crateId}": {
      put: {
        operationId: "replaceCrate",
        summary: "Replace a crate",
        tags: ["Shipments"],
        parameters: [
          {
            name: "crateId",
            in: "path",
            required: true,
            description: "The crate to replace.",
            schema: { type: "string" },
          },
          {
            name: "dryRun",
            in: "query",
            description: "Checks **only**.",
            schema: { type: "boolean", default: false },
          },
          {
            name: "X-Trace",
            in: "header",
            description: "Trace of the call.",
            schema: { type: "string" },
          },
          {
            name: "session",
            in: "cookie",
            description: "Session of the user.",
            schema: { type: "string" },
          },
        ],
        requestBody: {
          description: "The new crate.",
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/Crate" } },
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  photo: { type: "string", format: "binary", description: "A photo." },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Crate replaced.",
            headers: {
              "X-Crate-Revision": { description: "New revision.", schema: { type: "integer" } },
            },
            content: { "application/json": { schema: { $ref: "#/components/schemas/Crate" } } },
          },
          404: {
            description: "No such crate.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Problem" } } },
          },
          409: {
            description: "Crate is in use.",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    {
                      title: "Locked",
                      type: "object",
                      properties: { lockedBy: { type: "string" } },
                    },
                    {
                      title: "Moving",
                      type: "object",
                      properties: { truckNumber: { type: "string" } },
                    },
                  ],
                },
              },
            },
          },
          422: {
            description: "Crate is not valid.",
            content: {
              "application/json": {
                schema: {
                  anyOf: [
                    { type: "object", properties: { badField: { type: "string" } } },
                    { type: "object", properties: { badSize: { type: "integer" } } },
                  ],
                },
              },
            },
          },
        },
        callbacks: {
          onReplaced: {
            "{$request.body#/url}": {
              post: {
                requestBody: {
                  content: {
                    "application/json": {
                      schema: { type: "object", properties: { replacedAt: { type: "string" } } },
                    },
                  },
                },
                responses: { 204: { description: "Callback received." } },
              },
            },
          },
        },
      },
    },
  },
  webhooks: {
    crateLost: {
      post: {
        summary: "A crate was lost",
        requestBody: {
          content: {
            "application/json": {
              schema: { type: "object", properties: { lastSeenAt: { type: "string" } } },
            },
          },
        },
        responses: { 202: { description: "Loss noted." } },
      },
    },
  },
};

const EXPECTED = {
  parameters: ["crateId", "The crate to replace.", "dryRun", "Checks only", "X-Trace", "session"],
  "parameter descriptions": ["Trace of the call.", "Session of the user."],
  "request body": ["The new crate.", "crateLabel", "Printed on the crate.", "photo", "A photo."],
  responses: ["Crate replaced.", "No such crate.", "Crate is in use.", "Crate is not valid."],
  "response headers": ["X-Crate-Revision", "New revision."],
  "response schemas": ["problemCode", "Machine-readable.", "innerCrate", "siblings"],
  "oneOf and anyOf": ["Locked", "lockedBy", "Moving", "truckNumber", "badField", "badSize"],
  callbacks: ["onReplaced", "replacedAt", "Callback received."],
  webhooks: ["A crate was lost", "lastSeenAt", "Loss noted."],
};

function assertHas(text, expected, where) {
  for (const [what, items] of Object.entries(expected)) {
    for (const item of items) {
      const found = text.includes(item) || text.replace(/ ([.,])/g, "$1").includes(item);
      assert.ok(found, `${where}: ${what} lack "${item}"`);
    }
  }
}

describe("Pre-rendered operations", () => {
  for (const options of [
    {},
    { schemaStyle: "table" },
    { renderStyle: "view" },
    { layout: "row", defaultSchemaTab: "schema" },
    { allowTry: false },
    { tryStyle: "dialog" },
    { outputMode: "html" },
    { outputMode: "html", schemaStyle: "table" },
    { outputMode: "light" },
  ]) {
    it(`has everything of an operation with ${JSON.stringify(options)}`, async () => {
      const html = await renderRapiDoc({ spec, inlineSpec: false, ...options });
      assertHas(textOf(html), EXPECTED, JSON.stringify(options));
      const markup = html.replace(/<style\b[\s\S]*?<\/style>/g, "");
      assert.doesNotMatch(
        markup,
        /<(api-request|api-response|schema-tree|schema-table|json-tree|tag-input)\b/,
      );
      assert.doesNotMatch(markup, /\[object Object\]|>undefined</);
    });
  }

  it("has everything of one operation from renderEndpoint", async () => {
    const { webhooks: _, ...expected } = EXPECTED;
    const html = await renderEndpoint({ spec, path: "/crates/{crateId}", method: "put" });
    assertHas(textOf(html), expected, "renderEndpoint");
    assert.match(html, /<details\b/, "tabs and statuses open without a script");
    assert.doesNotMatch(html, /<button[^>]*>\s*(TRY|Copy)/, "no button that needs one");
  });

  for (const name of [
    "02-datatypes.yaml",
    "03-schemas.yaml",
    "04-request-response.yaml",
    "06-examples.yaml",
    "08-oneof-polymorphism.yaml",
  ]) {
    it(`has the parameters, responses and properties of every operation in ${name}`, async () => {
      const source = readFixture(name);
      const { schema: resolved } = await dereference(structuredClone(source));
      for (const { url, method, operation } of operationsOf(resolved)) {
        const text = textOf(await renderEndpoint({ spec: source, path: url, method }));
        const properties = (schema, depth = 0) =>
          !schema || depth > 1
            ? []
            : [
                ...Object.entries(schema.properties || {}).flatMap(([key, property]) => [
                  key,
                  ...properties(property, depth + 1),
                ]),
                ...["allOf", "anyOf", "oneOf"].flatMap((key) =>
                  (schema[key] || []).flatMap((part) => properties(part, depth)),
                ),
                ...properties(schema.items, depth),
              ];
        const contents = [
          operation.requestBody,
          ...Object.values(operation.responses || {}),
        ].flatMap((body) => Object.values(body?.content || {}));
        assertHas(
          text,
          {
            parameters: (operation.parameters || []).map((parameter) => parameter.name),
            responses: Object.keys(operation.responses || {}),
            properties: contents.flatMap(({ schema }) => properties(schema)),
          },
          `${method} ${url}`,
        );
      }
    });
  }

  it("hides in <rapi-doc>'s HTML what the element does not show at first", async () => {
    const html = await renderRapiDoc({ spec, inlineSpec: false });
    const hiddenAt = html.indexOf('<div style="display:none">');
    assert.ok(hiddenAt > 0);
    assert.ok(html.indexOf("Crate replaced.") < html.indexOf("No such crate."));
    const beforeHidden = html.slice(0, html.indexOf("No such crate."));
    assert.ok(
      beforeHidden.lastIndexOf('<div style="display:none">') >
        beforeHidden.indexOf("Crate replaced."),
    );
  });

  it("adds the styles of the elements once, however many operations there are", async () => {
    const paths = Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [
        `/crates${i}`,
        { get: { responses: { 200: { description: "ok" } } } },
      ]),
    );
    const html = await renderRapiDoc({ spec: { ...spec, paths }, inlineSpec: false });
    assert.equal(html.match(/<style\b/g).length, 1);
    assert.equal(html.match(/<template shadowrootmode/g).length, 1);
  });

  it("escapes text of the spec", async () => {
    const evil = structuredClone(spec);
    const put = evil.paths["/crates/{crateId}"].put;
    put.parameters[0].name = '"><img src=x onerror=alert(1)>';
    put.parameters[0].description = "<script>alert(1)</script>";
    put.responses[200].description = "<img src=x onerror=alert(2)>";
    evil.components.schemas.Crate.properties["<b onclick=x>"] = { type: "string" };
    evil.components.schemas.Crate.example = { "</pre><script>alert(3)</script>": "</script>" };
    for (const outputMode of ["dsd", "html"]) {
      const html = await renderRapiDoc({ spec: evil, inlineSpec: false, outputMode });
      assert.doesNotMatch(html, /<script|<img[^>]*onerror|<b onclick/i, outputMode);
    }
  });

  it("writes booleans of an example, as the element does", async () => {
    const withExample = structuredClone(spec);
    withExample.components.schemas.Problem.example = { retry: false, fatal: true };
    const text = textOf(
      await renderEndpoint({ spec: withExample, path: "/crates/{crateId}", method: "put" }),
    );
    assert.match(text, /"retry": false/);
    assert.match(text, /"fatal": true/);
  });

  it("renders a circular schema with renderSchema", async () => {
    const html = await renderSchema({ spec, schema: "Crate" });
    assert.match(textOf(html), /crateLabel.*innerCrate/);
  });

  it("leaves the caller's spec as it was, and keeps the authentication of a Swagger 2 one", async () => {
    const swagger = {
      swagger: "2.0",
      info: { title: "Old", version: "1" },
      host: "api.example.com",
      securityDefinitions: { key: { type: "apiKey", in: "header", name: "X-Key" } },
      paths: { "/a": { get: { responses: { 200: { description: "ok" } } } } },
    };
    const before = structuredClone(swagger);
    const html = await renderRapiDoc({ spec: swagger });
    assert.deepEqual(swagger, before);
    assert.match(html, /slot="rapidoc-spec">\{"swagger":"2.0"/);
  });
});
