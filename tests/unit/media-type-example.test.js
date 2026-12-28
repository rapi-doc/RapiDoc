import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { prepareResponseDefinitions } from "../../packages/rapidoc/src/utils/response-utils.js";
import { mockStreamChunks } from "../../packages/rapidoc/src/utils/mock-interceptor.js";
import { bodyTypes } from "../../packages/rapidoc/src/utils/try-draft.js";

const schema = { type: "object", properties: { name: { type: "string" } } };
const responseExample = (mimeType, media) => {
  const defs = prepareResponseDefinitions({ 200: { content: { [mimeType]: media } } });
  return defs.mimeResponsesForEachStatus["200"][mimeType].examples.map((ex) => ex.exampleValue);
};

describe("a media type's `example` is shown as it is in the spec", () => {
  const cases = {
    "application/json": [
      { name: "Rex" },
      { value: 5, unit: "kg" },
      ["a", "b"],
      [{ name: "Rex" }],
      [],
    ],
    "application/xml": ["<pet><name>Rex</name></pet>"],
    "text/plain": ["Hello"],
    "text/event-stream": ["event: tick\ndata: 1\n\nevent: tick\ndata: 2\n\n"],
    "application/x-ndjson": ['{"n":1}\n{"n":2}'],
  };
  for (const [mimeType, examples] of Object.entries(cases)) {
    it(`${mimeType}: in a response and in a request body`, () => {
      for (const example of examples) {
        assert.deepEqual(responseExample(mimeType, { schema, example }), [example]);
        const [body] = bodyTypes({ content: { [mimeType]: { schema, example } } });
        const text = typeof example === "string" ? example : JSON.stringify(example, null, 2);
        assert.deepEqual(
          body.examples.map((ex) => ex.value),
          [text],
        );
      }
    });
  }

  it("`examples` comes first, and no example gives generated values", () => {
    const examples = { one: { value: { name: "One" } } };
    assert.deepEqual(
      responseExample("application/json", { schema, example: { name: "x" }, examples }),
      [{ name: "One" }],
    );
    assert.deepEqual(responseExample("application/json", { schema }), [{ name: "string" }]);
  });
});

describe("the `example` of a stream described with `itemSchema`", () => {
  const itemSchema = { type: "object", properties: { data: { type: "string" } } };
  const show = (example) => responseExample("text/event-stream", { itemSchema, example });
  const mock = (example) => mockStreamChunks("text/event-stream", { itemSchema, example });

  it("a list is the stream's items, in one example", () => {
    const example = [{ data: "a" }, { data: "b" }];
    assert.deepEqual(show(example), ["data: a\n\ndata: b\n"]);
    assert.deepEqual(mock(example), ["data: a\n\n", "data: b\n\n"]);
  });

  it("an object is one item", () => {
    assert.deepEqual(show({ data: "a" }), ["data: a\n"]);
    assert.deepEqual(mock({ data: "a" }), ["data: a\n\n"]);
  });

  it("a string is the stream as sent", () => {
    assert.deepEqual(show("data: a\n\ndata: b\n\n"), ["data: a\n\ndata: b\n\n"]);
    assert.deepEqual(mock("data: a\n\ndata: b\n\n"), ["data: a\n\n", "data: b\n\n"]);
  });
});

describe("an example that is an object, for an XML body", () => {
  const pet = {
    type: "object",
    xml: { name: "pet" },
    properties: {
      id: { type: "integer", xml: { attribute: true } },
      name: { type: "string" },
      nick: {
        type: "array",
        xml: { wrapped: true },
        items: { type: "string", xml: { name: "n" } },
      },
    },
  };
  const example = { id: 7, name: "Tom & <Jerry>", nick: ["T", "J"] };
  const inside =
    ' id="7">\n  <name>Tom &amp; &lt;Jerry&gt;</name>\n  <nick>\n    <n>T</n>\n    <n>J</n>\n  </nick>\n</';
  const xmlOf = (media) => {
    const [body] = bodyTypes({ content: { "application/xml": media } });
    assert.deepEqual(
      responseExample("application/xml", media),
      body.examples.map((ex) => ex.value),
    );
    return body.examples[0].value.replace(/^<\?xml .*\n/, "");
  };

  it("is written as XML, with what the schema says about names, attributes and lists", () => {
    const xml = `<pet${inside}pet>`;
    assert.equal(xmlOf({ schema: pet, example }), xml);
    assert.equal(xmlOf({ schema: pet, examples: { one: { value: example } } }), xml);
    assert.equal(xmlOf({ schema: { ...pet, example } }), xml);
    assert.equal(xmlOf({ schema: { oneOf: [pet] }, example }), `<root${inside}root>`);
  });

  it("writes a list, and an example without a schema", () => {
    assert.equal(
      xmlOf({ schema: { type: "array", xml: { name: "pets" }, items: pet }, example: [{ id: 1 }] }),
      '<pets>\n  <pet id="1">\n  </pet>\n</pets>',
    );
    assert.equal(
      xmlOf({ example: { a: { b: 1 } } }),
      "<root>\n  <a>\n    <b>1</b>\n  </a>\n</root>",
    );
  });
});

describe("the body of a stream in the Try dialog", () => {
  const bodyOf = (mimeType, media) =>
    bodyTypes({ content: { [mimeType]: media } })[0].examples[0].value;

  it("has one item per line for JSON Lines, and events for server-sent events", () => {
    const itemSchema = { type: "object", properties: { id: { type: "integer" } } };
    const example = [{ id: 1 }, { id: 2 }];
    assert.equal(bodyOf("application/jsonl", { itemSchema, example }).trim(), '{"id":1}\n{"id":2}');
    assert.equal(bodyOf("application/jsonl", { itemSchema }).trim(), '{"id":0}');
    assert.match(bodyOf("text/event-stream", { itemSchema, example: [{ data: "x" }] }), /^data: x/);
  });
});
