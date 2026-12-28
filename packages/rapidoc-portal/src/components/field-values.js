/**
 * The `values` of a field: `ALLOWED:paid,sent` → { label: "ALLOWED", values: ["paid", "sent"] }. The label is the
 * text before the first colon, as the author typed it; without a colon, or with nothing before it, there is none.
 *
 * @param {string} [text]
 */
export function fieldValues(text = "") {
  const colon = text.indexOf(":");
  const values = text.slice(colon + 1).split(",");
  return {
    label: text.slice(0, Math.max(colon, 0)).trim(),
    values: values.map((value) => value.trim()).filter(Boolean),
  };
}
