import { describe, it } from "node:test";
import assert from "node:assert/strict";
import TagInput from "../../packages/rapidoc/src/components/tag-input.js";
import { EMPTY_ARRAY } from "../../packages/rapidoc/src/utils/schema-utils.js";

// <tag-input>, the input for array parameters
describe("TagInput", () => {
  it("hasChanged should not trigger update for arrays with identical values", () => {
    const hasChanged = TagInput.properties.value.hasChanged;
    assert.equal(hasChanged(["alpha", "beta"], ["alpha", "beta"]), false);
    assert.equal(hasChanged([], []), false);
    assert.equal(hasChanged(["alpha"], ["beta"]), true);
    assert.equal(hasChanged(["alpha"], ["alpha", "beta"]), true);
    assert.equal(hasChanged(["alpha"], undefined), true);
  });

  it("EMPTY_ARRAY, its shared empty value, should be frozen and empty", () => {
    assert.equal(Array.isArray(EMPTY_ARRAY), true);
    assert.equal(EMPTY_ARRAY.length, 0);
    assert.equal(Object.isFrozen(EMPTY_ARRAY), true);
  });

  describe("TagInput keyboard tag deletion and creation", () => {
    function createMockTagInput(initialValue = []) {
      const el = {
        value: [...initialValue],
        events: [],
        dispatchEvents() {
          this.events.push({ type: "change", value: this.value });
        },
      };
      el.afterKeyDown = TagInput.prototype.afterKeyDown.bind(el);
      return el;
    }

    it("should remove previous entire tag on Backspace when editable tag has no letters", () => {
      const el = createMockTagInput(["tag1", "tag2", "tag3"]);
      const prevVal = el.value;
      let prevented = false;

      el.afterKeyDown({
        key: "Backspace",
        keyCode: 8,
        target: { value: "" },
        preventDefault() {
          prevented = true;
        },
        stopPropagation() {},
      });

      assert.deepEqual(el.value, ["tag1", "tag2"]);
      assert.equal(prevented, true);
      assert.equal(el.events.length, 1);
      // Ensure hasChanged detects the change for Lit dirty checking
      assert.equal(TagInput.properties.value.hasChanged(el.value, prevVal), true);
    });

    it("should NOT remove tag on Backspace if editable tag has letters (regular backspace)", () => {
      const el = createMockTagInput(["tag1", "tag2"]);
      let prevented = false;

      el.afterKeyDown({
        key: "Backspace",
        keyCode: 8,
        target: { value: "abc" },
        preventDefault() {
          prevented = true;
        },
        stopPropagation() {},
      });

      // Tags remain untouched; browser handles regular backspacing within target input
      assert.deepEqual(el.value, ["tag1", "tag2"]);
      assert.equal(prevented, false);
      assert.equal(el.events.length, 0);
    });

    it("should remove previous entire tag on Delete when editable tag has no letters", () => {
      const el = createMockTagInput(["tag1", "tag2"]);
      let prevented = false;

      el.afterKeyDown({
        key: "Delete",
        keyCode: 46,
        target: { value: "" },
        preventDefault() {
          prevented = true;
        },
        stopPropagation() {},
      });

      assert.deepEqual(el.value, ["tag1"]);
      assert.equal(prevented, true);
      assert.equal(el.events.length, 1);
    });

    it("should handle Backspace gracefully when tag list is already empty", () => {
      const el = createMockTagInput([]);
      let prevented = false;

      el.afterKeyDown({
        key: "Backspace",
        keyCode: 8,
        target: { value: "" },
        preventDefault() {
          prevented = true;
        },
        stopPropagation() {},
      });

      assert.deepEqual(el.value, []);
      assert.equal(prevented, false);
      assert.equal(el.events.length, 0);
    });

    it("should create new tag on Enter and clear editable input", () => {
      const el = createMockTagInput(["tag1"]);
      const target = { value: "  new-tag  " };
      let prevented = false;
      let stopped = false;

      el.afterKeyDown({
        key: "Enter",
        keyCode: 13,
        target,
        preventDefault() {
          prevented = true;
        },
        stopPropagation() {
          stopped = true;
        },
      });

      assert.deepEqual(el.value, ["tag1", "new-tag"]);
      assert.equal(target.value, "");
      assert.equal(prevented, true);
      assert.equal(stopped, true);
      assert.equal(el.events.length, 1);
    });
  });
});

describe("TagInput value attribute", () => {
  const { converter } = TagInput.properties.value;

  it("reads a comma-separated list, dropping blank parts", () => {
    assert.deepEqual(converter.fromAttribute("a,b,,c"), ["a", "b", "c"]);
    assert.deepEqual(converter.fromAttribute(""), []);
  });

  it("clears the value when the attribute is removed", () => {
    assert.deepEqual(converter.fromAttribute(null), []);
  });

  it("serializes an array back to a comma-separated list", () => {
    assert.equal(converter.toAttribute(["a", "b"]), "a,b");
  });
});
