/* What stays together when a page ends. */

const PAGE_LINES = 55; // of small print, with room for the headings above it
const LINE = 13; // points, for a line of main text
const NARROW_COLUMN = 33; // characters in a line of a narrow table column

/** About how many lines the text in a node takes in a narrow column. */
function lineCount(node) {
  if (Array.isArray(node)) return node.reduce((sum, item) => sum + lineCount(item), 0);
  if (node && typeof node === "object") {
    const { text, stack, ul, ol, columns, table } = node;
    if (Array.isArray(text)) return lineCount({ text: textOf(text) });
    return lineCount([text, stack, ul, ol, columns, table?.body].filter(Boolean));
  }
  return String(node ?? "")
    .split("\n")
    .reduce((sum, line) => sum + Math.ceil(line.length / NARROW_COLUMN), 0);
}

const textOf = (runs) =>
  runs.map((run) => (Array.isArray(run?.text) ? textOf(run.text) : (run?.text ?? run))).join("");

/**
 * Whether content may be taller than a page. pdfmake prints only the first page of what it is told to keep
 * together (`unbreakable`, `dontBreakRows`, `keepWithHeaderRows`), so such content must be free to break.
 */
export const isTall = (content) => lineCount(content) > PAGE_LINES;

const gap = (height) => ({ text: "", lineHeight: 0, margin: [0, height, 0, 0] });

/** The most height that the text in a node takes. */
const textHeight = (node) => Math.max(lineCount(node), 1) * LINE;

/**
 * A row of cells that is not divided between two pages, for a table with other rows that must be (pdfmake's
 * `dontBreakRows` is for all rows of a table). Every cell first asks for the same space, the height of the
 * row, so that all of them go to the next page or none does.
 */
export function wholeRow(cells) {
  if (cells.some(isTall)) return cells;
  const space = Math.max(...cells.map(textHeight)) + 2;
  return cells.map((cell) => ({ stack: [...keepWithNext([], space), cell] }));
}

/** A heading in a table cell and the rows of the table under it, which starts on the page of the heading. */
export function headedRows(heading, table) {
  if (isTall(heading)) return [heading, table];
  return [...keepWithNext([], textHeight(heading) + startHeight(table)), heading, table];
}

/**
 * Blocks that never end up alone at the bottom of a page: they move to the next one unless `space`
 * points are left under them. The space is taken back by the last block.
 */
export function keepWithNext(blocks, space) {
  return [{ unbreakable: true, space, stack: [...blocks, gap(space)] }, gap(-space)];
}

/**
 * How much space the start of `block` needs, at the most: the part of it that is not divided between two
 * pages. It is what a heading above it has to keep free (`keepWithNext`).
 */
export function startHeight(block) {
  if (Array.isArray(block)) return startHeight(block[0]);
  if (block?.unbreakable && block.space) return lineCount(block.stack) * LINE + 14 + block.space;
  if (block?.stack) return startHeight(block.stack);
  if (block?.table && !block.table.headerRows) {
    const first = block.table.body.find((row) => lineCount(row) > 0);
    return first ? startHeight(first) : 45;
  }
  if (!block?.titled) return 45;
  const { headerRows, keepWithHeaderRows = 1, body } = block.table;
  const rows = body.slice(1, headerRows + keepWithHeaderRows);
  const height = (row) => Math.max(...row.map(lineCount), 1) * LINE + 14;
  return rows.reduce((sum, row) => sum + (isTall(row) ? 40 : height(row)), 30);
}

/**
 * A table with `title` as its first row, so that the two are never on different pages; on every page the
 * table continues on, the title is repeated with the header. `dressContent` gives it a layout for that.
 */
export function titledTable(title, { table, margin: [left, , right, bottom], ...node }) {
  const { margin: [, top] = [0, 0], ...heading } = title;
  const columns = table.body[0].length;
  const titleRow = [{ ...heading, colSpan: columns }, ...Array(columns - 1).fill("")];
  return {
    ...node,
    titled: true,
    margin: [left, top, right, bottom],
    table: { ...table, headerRows: table.headerRows + 1, body: [titleRow, ...table.body] },
  };
}

const TITLE_GAP = 4;

/** The layout of a titled table: `layout` for the rows under the title, and no lines or shade on the title. */
export function titledLayout(layout) {
  const under = (value, title) => (i, node) =>
    i === 0
      ? title
      : value(i - 1, { ...node, table: { body: { length: node.table.body.length - 1 } } });
  const padding =
    (value = () => 2, title) =>
    (i, node) =>
      i === 0 ? title : value(i - 1, node);
  return {
    ...layout,
    hLineWidth: under(layout.hLineWidth, 0),
    ...(layout.hLineColor ? { hLineColor: under(layout.hLineColor, null) } : {}),
    ...(layout.fillColor ? { fillColor: under(layout.fillColor, null) } : {}),
    paddingTop: padding(layout.paddingTop, 0),
    paddingBottom: padding(layout.paddingBottom, TITLE_GAP),
  };
}

/** Keeps the header of a table with the row after it, and lets rows break that are too tall for a page. */
export function keepRows({ keepWithHeaderRows = 1, dontBreakRows, ...table }) {
  const { headerRows = 0, body } = table;
  const first = body.slice(headerRows, headerRows + keepWithHeaderRows);
  return {
    ...table,
    ...(headerRows && first.length && !isTall(first) ? { keepWithHeaderRows: first.length } : {}),
    ...(dontBreakRows && !body.some(isTall) ? { dontBreakRows } : {}),
  };
}
