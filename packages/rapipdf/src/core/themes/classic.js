import { hexColor, readableOn } from "../colors.js";
import { placeLogo } from "../logo.js";
import { fitName, methodBar, operationHeading } from "./headings.js";
import {
  CONTENT_WIDTH,
  curve,
  fillLayout,
  MARGIN,
  PAGE,
  polygon,
  rule,
  titleSize,
} from "./shapes.js";

const BURGUNDY = "#7a2e2e";
const INK = "#26221f";
const QUIET = "#5d554d";
const LINE = "#cfc7bd";

// Muted, and the same in every brand, like modern's
const METHODS = {
  GET: "#2f5878",
  POST: "#3d6b4a",
  PUT: "#6a4a7c",
  PATCH: "#6a4a7c",
  DELETE: "#a8402f",
};
const STATUSES = { 2: "#3d6b4a", 3: "#2f5878", 4: "#8a5f14", 5: "#a8402f" };

const TAG_HEIGHT = 44;
const BAR_HEIGHT = 25;

/** The right side of a tab, from its top at `x` to the line `height` lower, `bend` further on. */
const tabSide = (x, height, bend) =>
  curve([x, 0], [x + bend * 0.3, 0], [x + bend * 0.35, height], [x + bend * 1.04, height]);

/**
 * A tab with curved sides that runs out into a line across the page. Its top is flat up to `tab`; `bend` is
 * how far the curves go sideways, which stays the same in a higher tab.
 */
const curvedTab = (color, { width = CONTENT_WIDTH, height: h, bend = h, tab, line, y = 0 }) => {
  const low = h - line;
  const corners = [
    [0, h],
    ...curve([0, bend * 0.87], [0, bend * 0.3], [bend * 0.22, 0], [bend * 0.74, 0]),
    ...tabSide(tab, low, bend),
    [width, low],
    [width, h],
  ];
  return [polygon(color, ...corners.map(([x, top]) => [x, top + y]))];
};

/** White pages with curved tabs and thin lines, for print. The primary color is theirs, the alternate the labels'. */
export function classicTheme({ primaryColor, alternateColor }) {
  const primary = readableOn(hexColor(primaryColor || BURGUNDY));
  const accent = readableOn(hexColor(alternateColor || primaryColor || BURGUNDY));

  const tableLayout = {
    ...fillLayout(null, [4, 4, 8, 4]),
    hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 1 : 0.5),
    hLineColor: (i, node) => (i <= 1 || i === node.table.body.length ? INK : LINE),
  };

  // The text on white, and below it the tab of the headings as large as a folder's, with the version on it
  const cover = ({ title, name, version, summary, contact, logo }) => {
    const mark = logo && placeLogo(logo, 220, 70);
    const [top, tabHeight] = [PAGE.height - 170, 56];
    const versionSize = Math.min(13, 420 / (version.length * 0.6 || 1));
    const tab = Math.max(170, MARGIN + version.length * versionSize * 0.56 + 6);
    const folder = polygon(
      primary,
      [0, 0],
      ...tabSide(tab, tabHeight, tabHeight),
      [PAGE.width, tabHeight],
      [PAGE.width, PAGE.height - top],
      [0, PAGE.height - top],
    );
    return [
      { canvas: [folder], absolutePosition: { x: 0, y: top } },
      ...(mark ? [{ ...mark, absolutePosition: { x: MARGIN, y: 60 } }] : []),
      {
        text: title.toUpperCase(),
        fontSize: 11,
        characterSpacing: 3,
        color: primary,
        margin: [0, 210, 0, 12],
      },
      { text: name, fontSize: titleSize(name, [42, 34, 26]), color: INK },
      {
        text: summary,
        italics: true,
        fontSize: 14,
        lineHeight: 1.2,
        color: QUIET,
        margin: [0, 12, 0, 0],
      },
      {
        text: version,
        fontSize: versionSize,
        color: "#ffffff",
        absolutePosition: { x: MARGIN, y: top + 24 },
      },
      {
        text: contact,
        fontSize: 11,
        color: "#ffffff",
        absolutePosition: { x: MARGIN, y: PAGE.height - 80 },
      },
    ];
  };

  return {
    name: "classic",
    styles: {
      primary: { color: INK },
      alternate: { color: accent },
      tableHeader: { color: accent },
      blue: { color: accent },
    },
    accent,
    ink: INK,
    tableLayout,
    cover,

    pageTitle: (text) => [
      { text, fontSize: 22, color: INK },
      { canvas: [rule(primary, { thickness: 1 })], margin: [0, 6, 0, 16] },
    ],
    card: (title, blocks, width) => ({
      unbreakable: true,
      stack: [
        { text: title, fontSize: 9, bold: true, characterSpacing: 1.5, color: accent },
        { canvas: [rule(LINE, { width })], margin: [0, 4, 0, 1] },
        ...blocks,
      ],
    }),

    // The tab is at the foot of a long name, on the line
    tagHeading: (number, name) => {
      const left = 126;
      const { fontSize, height } = fitName(name, CONTENT_WIDTH - left, [22, 18, 15], [0.6, 0.72]);
      const top = Math.max(0, height + 16 - TAG_HEIGHT);
      const total = TAG_HEIGHT + top;
      return [
        { canvas: curvedTab(primary, { height: TAG_HEIGHT, tab: 78, line: 2, y: top }) },
        {
          margin: [0, -total, 0, 8],
          table: {
            widths: [94, CONTENT_WIDTH - 94],
            heights: total,
            body: [
              [
                {
                  text: number,
                  fontSize: 22,
                  color: "#ffffff",
                  alignment: "center",
                  margin: [0, top + 10, 0, 0],
                },
                {
                  text: name,
                  fontSize,
                  color: INK,
                  verticalAlignment: "bottom",
                  margin: [left - 94, 0, 0, 7],
                },
              ],
            ],
          },
          layout: fillLayout(null),
        },
      ];
    },
    operationHeading: ({ number, method, path }, summary) =>
      operationHeading(number, summary, {
        style: { fontSize: 14, color: INK },
        numberColor: primary,
        bar: (width) =>
          methodBar(method, path, {
            width,
            height: BAR_HEIGHT,
            methodWidth: 80,
            colors: { method: "#ffffff", path: INK },
            shapes: (height) =>
              curvedTab(METHODS[method] ?? QUIET, {
                width,
                height,
                bend: BAR_HEIGHT,
                tab: 60,
                line: 1,
              }),
          }),
      }),
    sectionLabel: (text) => [
      { text, fontSize: 10, bold: true, characterSpacing: 2, color: accent, margin: [0, 14, 0, 0] },
    ],
    authorization: (label, text) => ({
      text: [
        { text: `${label}   `, fontSize: 9, bold: true, color: accent },
        { text, fontSize: 10 },
      ],
      margin: [0, 6, 0, 0],
    }),
    // A line of a table, as high as the description
    status: (code, description, isListed) => ({
      margin: [0, isListed ? 0 : 8, 0, 0],
      table: {
        widths: [Math.max(26, code.length * 6), "*"],
        body: [
          [
            { text: code, bold: true, fontSize: 10, color: STATUSES[code[0]] ?? QUIET },
            { ...description, style: ["small"] },
          ],
        ],
      },
      layout: {
        ...fillLayout(null, [4, 2, 4, 4]),
        hLineWidth: (i) => (i === 1 ? 0.5 : 0),
        hLineColor: () => LINE,
      },
    }),
    codeFill: "#f6f3ee",
    methodColor: (method) => METHODS[method] ?? QUIET,
    footer: (text, page, pages) => ({
      margin: [MARGIN, 14, MARGIN, 0],
      fontSize: 8,
      color: QUIET,
      columns: [
        { text, italics: true },
        { text: `${page} / ${pages}`, width: 60, alignment: "right", color: accent },
      ],
    }),
  };
}
