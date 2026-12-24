const sides = (margin) => (Array.isArray(margin) ? margin : [margin ?? 0, 0, 0, 0]);

/**
 * Blocks moved to the right by `left`, with the indent on each text, table and list instead of on the
 * stacks around them. pdfmake resets the width of the page when a table crosses to the next one, and
 * knows only that table's own margin: under a stack with an indent of its own, everything after such a
 * table would be too wide.
 */
export function indentBlocks(node, left) {
  if (Array.isArray(node)) return node.map((item) => indentBlocks(item, left));
  if (node === null || typeof node !== "object") return node;
  const [own, top, right, bottom] = sides(node.margin);
  if (node.stack) {
    const stack = indentBlocks(node.stack, left + own);
    return { ...node, stack, margin: [0, top, right, bottom] };
  }
  return { ...node, margin: [left + own, top, right, bottom] };
}
