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
