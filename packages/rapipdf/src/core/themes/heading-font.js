export const HEADING_FONT = "Montserrat";

/** The characters of fonts/montserrat.js, as ranges of code points. */
export const COVERED = [
  [0x0020, 0x007e],
  [0x00a0, 0x00ac],
  [0x00ae, 0x0183],
  [0x0186, 0x018c],
  [0x018e, 0x0194],
  [0x0196, 0x01a1],
  [0x01a4, 0x01a6],
  [0x01a9, 0x01a9],
  [0x01ac, 0x01b9],
  [0x01c0, 0x01f5],
  [0x01f8, 0x0220],
  [0x0222, 0x0223],
  [0x0226, 0x0233],
  [0x0237, 0x0237],
  [0x023a, 0x023e],
  [0x0241, 0x024f],
  [0x0400, 0x045f],
  [0x0462, 0x0463],
  [0x046a, 0x046b],
  [0x0472, 0x0475],
  [0x048a, 0x04ff],
  [0x1e80, 0x1e9b],
  [0x1e9e, 0x1e9e],
  [0x1ea0, 0x1ef9],
  [0x2010, 0x2010],
  [0x2012, 0x2015],
  [0x2018, 0x201a],
  [0x201c, 0x201e],
  [0x2020, 0x2022],
  [0x2026, 0x2026],
  [0x2030, 0x2030],
  [0x2032, 0x2033],
  [0x2039, 0x203a],
  [0x20ac, 0x20ac],
  [0x2116, 0x2116],
  [0x2122, 0x2122],
  [0x2212, 0x2212],
];

const isCovered = (char) => {
  const code = char.codePointAt(0);
  return char === "\n" || COVERED.some(([first, last]) => code >= first && code <= last);
};

/** All text in a node or a list of nodes. */
function textOf(content) {
  if (Array.isArray(content)) return content.map(textOf).join("");
  if (content === null || typeof content !== "object") return String(content ?? "");
  return textOf(content.text) + textOf(content.stack) + textOf(content.ul) + textOf(content.ol);
}

/**
 * The heading font, to spread into a heading's node. pdfmake does not look for a missing character in
 * another font, so a heading with one that Montserrat lacks (Greek, Japanese) stays in the text's font.
 */
export const headingFont = (content) =>
  [...textOf(content)].every(isCovered) ? { font: HEADING_FONT } : {};
