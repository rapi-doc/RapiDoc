import { placeLogo } from "../logo.js";
import { rowLinesTableLayout } from "../table-layouts.js";
import { methodBar, operationHeading } from "./headings.js";
import { MARGIN, PAGE, roundedRect, rule, titleSize } from "./shapes.js";

const INK = "#1b1f24";
const QUIET = "#5f6773";
const LINE = "#d5d9e0";
// Behind paths, response codes and code
const SHADE = "#eef0f3";
const RADIUS = 3;

/** The default design: simple, with rounded shades of grey. The primary color is the titles', the alternate the labels'. */
export function plainTheme({ primaryColor, alternateColor }) {
  // Not read or changed, unlike in the other themes, so a color name works too
  const primary = primaryColor || "#b44646";
  const accent = alternateColor || "#005b96";

  return {
    name: "plain",
    styles: {
      primary: { color: primary },
      alternate: { color: accent },
      tableHeader: { color: accent },
      blue: { color: accent },
    },
    accent,
    ink: INK,
    tableLayout: rowLinesTableLayout,
    cover: ({ title, name, version, summary, server, logo }) => {
      const mark = logo && placeLogo(logo, 220, 70);
      const foot = PAGE.height - 100;
      return [
        ...(mark ? [{ ...mark, absolutePosition: { x: MARGIN, y: 60 } }] : []),
        { text: title, fontSize: 14, bold: true, color: primary, margin: [0, 210, 0, 8] },
        { text: name, fontSize: titleSize(name, [38, 32, 26]), bold: true, color: INK },
        { canvas: [rule(LINE, { thickness: 1 })], margin: [0, 14, 0, 14] },
        { text: summary, fontSize: 13, lineHeight: 1.2, color: QUIET },
        {
          text: version,
          fontSize: 11,
          bold: true,
          color: accent,
          absolutePosition: { x: MARGIN, y: foot },
        },
        { text: server, fontSize: 10, color: QUIET, absolutePosition: { x: MARGIN, y: foot + 18 } },
      ];
    },

    pageTitle: (text) => [
      { text, fontSize: 22, bold: true, color: primary },
      { canvas: [rule(LINE, { thickness: 1 })], margin: [0, 6, 0, 14] },
    ],
    card: (title, blocks) => ({
      stack: [{ text: title, fontSize: 9, bold: true, color: accent }, ...blocks],
    }),
    tagHeading: (number, name) => [
      {
        fontSize: 22,
        bold: true,
        color: primary,
        columns: [{ text: number, width: "auto" }, { text: name }],
        columnGap: 10,
      },
      { canvas: [rule(LINE, { thickness: 1 })], margin: [0, 6, 0, 8] },
    ],
    operationHeading: ({ number, method, path }, summary) =>
      operationHeading(number, summary, {
        style: { fontSize: 14, bold: true, color: INK },
        numberColor: primary,
        bar: (width) =>
          methodBar(method, path, {
            width,
            height: 26,
            methodWidth: 62,
            colors: { method: accent, path: INK },
            shapes: (height) => roundedRect(width, height, RADIUS, SHADE).canvas,
          }),
      }),
    sectionLabel: (text) => [
      { text, fontSize: 11, bold: true, color: accent, margin: [0, 12, 0, 0] },
    ],
    authorization: (label, text) => ({
      text: [
        { text: `${label}   `, fontSize: 9, bold: true },
        { text, fontSize: 10 },
      ],
      margin: [0, 6, 0, 0],
    }),
    // The code on a rounded shade, smaller and quieter than the path's
    status: (code, description, isListed) => {
      const width = code.length * 5.6 + 16;
      return {
        margin: [0, isListed ? 4 : 10, 0, 0],
        columnGap: 8,
        columns: [
          {
            width,
            stack: [
              roundedRect(width, 16, RADIUS, SHADE),
              { text: code, bold: true, fontSize: 9.5, margin: [8, -13.6, 0, 2.4] },
            ],
          },
          { ...description, width: "*", style: ["small"], margin: [0, 2, 0, 0] },
        ],
      };
    },
    codeFill: SHADE,
    codeRadius: RADIUS,
    methodColor: () => accent,
    footer: (text, page, pages) => ({
      margin: [MARGIN, 14, MARGIN, 0],
      fontSize: 8,
      color: QUIET,
      columns: [{ text }, { text: `${page} / ${pages}`, width: 60, alignment: "right" }],
    }),
  };
}
