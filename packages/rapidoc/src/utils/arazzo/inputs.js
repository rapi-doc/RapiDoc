/*
 * A workflow input given as text (a form field of <rapi-flow>, `--input key=value` of
 * `rapidoc flow run`), as the value its schema type asks for. One function for both, so a workflow
 * gets the same inputs in the page and in CI. No DOM, no imports.
 */

/**
 * The first type of an input's schema: `type` as written (`"integer"`, `["integer", "null"]`) or
 * as the graph's `inputDetails` word it (`"integer | null"`).
 */
function firstType(schemaType) {
  const first = Array.isArray(schemaType) ? schemaType[0] : schemaType;
  return typeof first === "string" ? first.split("|")[0].trim() : "";
}

/**
 * Text to the type of an input. Text that is not a value of that type stays as it is, so the
 * workflow (or its API) gets what was typed and can say what is wrong with it, instead of a NaN or
 * a silent `false`:
 * - `integer`, `number`: a finite number (`"3"` → 3, `"1e3"` → 1000); anything else, blank text
 *   included, stays text. An integer is not rounded (`"3.5"` → 3.5).
 * - `boolean`: `"true"` → true, `"false"` → false, exactly; anything else stays text.
 * - `object`, `array`: parsed as JSON; text that is not JSON stays text.
 * - `string`, no type, any other type: the text.
 * Whether an empty value is an input at all is the caller's to decide: this returns `""` for it.
 * @param {string | string[] | undefined} schemaType the input schema's `type`; of several, the first
 * @param {unknown} raw the text; a value that is not a string is returned as it is
 * @returns {unknown}
 */
export function coerceInput(schemaType, raw) {
  if (typeof raw !== "string") return raw;
  const type = firstType(schemaType);
  if (type === "integer" || type === "number") {
    const number = Number(raw);
    return raw.trim() !== "" && Number.isFinite(number) ? number : raw;
  }
  if (type === "boolean") return raw === "true" ? true : raw === "false" ? false : raw;
  if (type === "object" || type === "array") {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}
