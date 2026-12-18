import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  flattenAllOf,
  generateExample,
  schemaInObjectNotation,
  schemaToAST,
  schemaToSampleObj,
} from "../../packages/rapidoc/src/utils/schema-utils.js";
import { breakCircularRefs } from "../../packages/rapidoc/src/utils/spec-loader.js";
import ProcessSpec from "../../packages/rapidoc/src/utils/spec-parser.js";

// A property named __proto__ is an own key after JSON.parse; `obj[key] = value` would call the
// Object.prototype.__proto__ setter instead, drop the property and change the object's prototype.
const props = () => JSON.parse('{"__proto__":{"type":"string"},"name":{"type":"string"}}');
const objectSchema = () => ({ type: "object", required: ["__proto__"], properties: props() });

function assertPlain(obj) {
  assert.equal(Object.getPrototypeOf(obj), Object.prototype, "prototype is unchanged");
}

describe("a schema property named __proto__", () => {
  it("is kept by schemaToAST", () => {
    const node = schemaToAST(objectSchema());
    assert.deepEqual(
      node.properties.map((p) => [p.name, p.required]),
      [
        ["__proto__", true],
        ["name", false],
      ],
    );
  });

  it("is kept by schemaInObjectNotation", () => {
    const obj = schemaInObjectNotation(objectSchema(), {});
    assertPlain(obj);
    assert.ok(Object.hasOwn(obj, "__proto__*"), "required, so suffixed with *");
    assert.ok(Object.hasOwn(obj, "name"));

    const optional = schemaInObjectNotation({ type: "object", properties: props() }, {});
    assertPlain(optional);
    assert.ok(Object.hasOwn(optional, "__proto__"));
    assert.match(optional.__proto__, /^string~\|~/);
  });

  it("is kept by schemaInObjectNotation in an allOf with options", () => {
    const schema = {
      allOf: [{ type: "object", properties: props() }, { oneOf: [{ type: "string" }] }],
    };
    const obj = schemaInObjectNotation(schema, {});
    assertPlain(obj);
    assert.ok(Object.hasOwn(obj, "__proto__"));
  });

  it("is kept by schemaToSampleObj and generateExample", () => {
    const sample = schemaToSampleObj(objectSchema(), {})["example-0"];
    assertPlain(sample);
    assert.deepEqual(Object.keys(sample), ["__proto__", "name"]);

    const [json] = generateExample(objectSchema(), "application/json");
    assertPlain(json.exampleValue);
    assert.deepEqual(Object.keys(json.exampleValue), ["__proto__", "name"]);
    assert.equal(json.exampleValue.__proto__, "string");

    const [text] = generateExample(
      objectSchema(),
      "application/json",
      null,
      null,
      true,
      true,
      "text",
    );
    assert.deepEqual(
      JSON.parse(text.exampleValue),
      JSON.parse('{"__proto__":"string","name":"string"}'),
    );

    const [xml] = generateExample(objectSchema(), "application/xml");
    assert.match(xml.exampleValue, /<__proto__>string<\/__proto__>/);
  });

  it("is kept in the samples of allOf, oneOf and anyOf schemas", () => {
    for (const schema of [
      { allOf: [objectSchema(), { properties: { id: { type: "integer" } } }] },
      { type: "object", properties: props(), oneOf: [{ properties: { id: { type: "integer" } } }] },
      { type: "object", properties: props(), anyOf: [{ properties: { id: { type: "integer" } } }] },
    ]) {
      const sample = schemaToSampleObj(schema, {})["example-0"];
      assertPlain(sample);
      assert.ok(Object.hasOwn(sample, "__proto__"), JSON.stringify(Object.keys(sample)));
    }
  });

  it("is merged by flattenAllOf", () => {
    const merged = flattenAllOf({
      allOf: [{ properties: props() }, { properties: JSON.parse('{"__proto__":{"maxLength":3}}') }],
    });
    assertPlain(merged.properties);
    assert.deepEqual(Object.keys(merged.properties), ["__proto__", "name"]);
    assert.equal(merged.properties.__proto__.type, "string");
    assert.equal(merged.properties.__proto__.maxLength, 3);
  });

  it("survives breakCircularRefs and ProcessSpec", async () => {
    const cloned = breakCircularRefs(objectSchema());
    assertPlain(cloned.properties);
    assert.deepEqual(Object.keys(cloned.properties), ["__proto__", "name"]);

    const spec = {
      openapi: "3.1.0",
      info: { title: "Proto", version: "1.0.0" },
      paths: {
        "/things": {
          get: {
            responses: {
              200: {
                description: "OK",
                content: { "application/json": { schema: objectSchema() } },
              },
            },
          },
        },
      },
    };
    const parsed = await ProcessSpec(spec, false);
    assert.equal(parsed.specLoadError, false);
    const op = parsed.tags.flatMap((t) => t.paths)[0];
    const schema = op.responses[200].content["application/json"].schema;
    assertPlain(schema.properties);
    assert.deepEqual(Object.keys(schema.properties), ["__proto__", "name"]);
  });
});
