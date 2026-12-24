import { keepRows, titledLayout } from "../page-breaks.js";
import { rowLinesTableLayout } from "../table-layouts.js";
import { classicTheme } from "./classic.js";
import { modernTheme } from "./modern.js";
import { plainTheme } from "./plain.js";
import { codeBlock } from "./shapes.js";

/*
 * A theme is how the PDF looks, never what it says: the pages, their content, its text sizes and where
 * a fixed-width font is used are the same in every theme (sections.js). A theme draws the cover, the
 * headings, labels and blocks around that content, and the tables and code in it (dressContent). Every
 * theme has the same functions; only `coverBackground`, `cardFill`, `codeRadius` and `headingFont` are optional.
 */
const THEMES = { plain: plainTheme, modern: modernTheme, classic: classicTheme };

export const THEME_NAMES = Object.keys(THEMES);

/** The theme `options.theme` names, in the colors of `options`. */
export function createTheme(options) {
  const name = options.theme || "modern";
  if (!Object.hasOwn(THEMES, name)) {
    throw new Error(`No PDF theme "${name}": use ${THEME_NAMES.join(", ")}`);
  }
  return THEMES[name](options);
}

const QUIET_TEXT = { gray: { color: "#5f6773" }, lightGray: { color: "#6b7280" } };

/** The named styles a theme changes. */
export const themeStyles = (theme) => ({ ...QUIET_TEXT, ...theme.styles });

/**
 * Puts a theme on what the sections and the markdown in them leave neutral: tables, code blocks, links
 * and the headings of a description.
 */
export function dressContent(node, theme) {
  if (Array.isArray(node)) return node.map((item) => dressContent(item, theme));
  if (node === null || typeof node !== "object") return node;

  const dressed = { ...node };
  if (dressed.link && dressed.color === "blue") dressed.color = theme.accent;
  if (Array.isArray(dressed.text)) dressed.text = dressContent(dressed.text, theme);
  // Only markdown's headings have a marginBottom and a size of their own
  if (dressed.marginBottom === 5 && dressed.fontSize && dressed.text !== undefined) {
    const { marginBottom: _bottom, ...heading } = dressed;
    const fontSize = Math.max(11, dressed.fontSize * 0.7);
    const font = theme.headingFont?.(dressed) ?? {};
    return { ...heading, ...font, fontSize, color: theme.ink, margin: [0, 8, 0, 4] };
  }
  for (const list of ["stack", "columns", "ul", "ol"]) {
    if (dressed[list]) dressed[list] = dressContent(dressed[list], theme);
  }
  if (dressed.table) {
    const fromMarkdown = !dressed.layout;
    const body = dressed.table.body.map((row) =>
      row.map((cell) => {
        const inner = dressContent(cell, theme);
        if (!fromMarkdown) return inner;
        const { fillColor: _fill, ...plain } = inner; // the header's grey
        return plain;
      }),
    );
    dressed.table = keepRows({ ...dressed.table, body });
    if (fromMarkdown || dressed.layout === rowLinesTableLayout) dressed.layout = theme.tableLayout;
    if (dressed.titled) {
      const left = theme.tableLayout.paddingLeft?.() ?? 4; // 4: pdfmake's own
      body[0][0] = { ...body[0][0], margin: [-left, 0, 0, 0] };
      dressed.layout = titledLayout(theme.tableLayout);
      delete dressed.titled;
    }
  }
  // Examples, and code blocks in full-size text; in a table cell a code block stays plain
  const isCode = [dressed.style].flat().includes("monoSub");
  if (isCode && (typeof dressed.style === "string" || dressed.margin?.[3])) {
    const { margin, ...code } = dressed;
    return {
      ...codeBlock(
        { ...code, color: theme.ink },
        { fill: theme.codeFill, radius: theme.codeRadius },
      ),
      margin,
    };
  }
  return dressed;
}
