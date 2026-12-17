import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { coerceInput } from "../../packages/rapidoc/src/utils/arazzo/inputs.js";

// Text to a workflow input's type, the same for <rapi-flow>'s form and `rapidoc flow run --input`.
describe("coerceInput", () => {
  it("reads numbers, and keeps text that is not one", () => {
    assert.equal(coerceInput("integer", "3"), 3);
    assert.equal(coerceInput("number", " 2.5 "), 2.5);
    assert.equal(coerceInput("number", "1e3"), 1000);
    assert.equal(coerceInput("integer", "-0"), -0);
    // an integer is not rounded: the API says what is wrong with it
    assert.equal(coerceInput("integer", "3.5"), 3.5);
    // never NaN or Infinity, which JSON sends as null
    assert.equal(coerceInput("integer", "abc"), "abc");
    assert.equal(coerceInput("number", "12px"), "12px");
    assert.equal(coerceInput("number", "Infinity"), "Infinity");
    assert.equal(coerceInput("number", "NaN"), "NaN");
    // blank text is not 0
    assert.equal(coerceInput("integer", ""), "");
    assert.equal(coerceInput("number", "  "), "  ");
  });

  it("reads true and false, exactly", () => {
    assert.equal(coerceInput("boolean", "true"), true);
    assert.equal(coerceInput("boolean", "false"), false);
    for (const text of ["yes", "True", "1", "0", "", " true"])
      assert.equal(coerceInput("boolean", text), text);
  });

  it("reads objects and arrays as JSON, and keeps text that is not JSON", () => {
    assert.deepEqual(coerceInput("object", '{"a":1}'), { a: 1 });
    assert.deepEqual(coerceInput("array", "[1, 2]"), [1, 2]);
    assert.equal(coerceInput("array", "a,b"), "a,b");
    assert.equal(coerceInput("object", ""), "");
    // JSON of another type is taken as written
    assert.equal(coerceInput("array", "5"), 5);
  });

  it("leaves strings, unknown types and no type alone", () => {
    assert.equal(coerceInput("string", "3"), "3");
    assert.equal(coerceInput("string", "true"), "true");
    assert.equal(coerceInput(undefined, "3"), "3");
    assert.equal(coerceInput("", "3"), "3");
    assert.equal(coerceInput("null", "3"), "3");
    assert.equal(coerceInput("enum", "3"), "3");
  });

  it("goes by the first of several types, as a list or as the graph words it", () => {
    assert.equal(coerceInput(["integer", "null"], "3"), 3);
    assert.equal(coerceInput(["string", "integer"], "3"), "3");
    assert.equal(coerceInput("integer | null", "3"), 3);
    assert.equal(coerceInput("boolean | null", "false"), false);
    assert.equal(coerceInput([], "3"), "3");
  });

  it("returns a value that is not text as it is", () => {
    assert.equal(coerceInput("integer", 3), 3);
    assert.equal(coerceInput("boolean", null), null);
    assert.equal(coerceInput("string", undefined), undefined);
    const list = [1];
    assert.equal(coerceInput("integer", list), list);
  });
});
