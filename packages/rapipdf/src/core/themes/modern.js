import {
  contrast,
  darken,
  hexColor,
  isDark,
  lighten,
  readableOn,
  shadeOn,
  textOn,
} from "../colors.js";
import { placeLogo } from "../logo.js";
import { headingFont } from "./heading-font.js";
import { fitName, methodBar, operationHeading } from "./headings.js";
import {
  CONTENT_WIDTH,
  curve,
  fadedShapes,
  fillLayout,
  fitLine,
  fitWords,
  MARGIN,
  PAGE,
  polygon,
  rule,
  titleSize,
} from "./shapes.js";

// The two of the RapiDoc logo: its text and its orange leaf
const CHARCOAL = "#1f2430";
const EMBER = "#d9600a";

// Methods and status codes keep their colors in every brand: the color is what says DELETE
const GREY = "#5b6472";
const QUIET = "#4b5565";
const METHODS = {
  GET: "#0a6cbd",
  POST: "#15803d",
  PUT: "#7a3fc4",
  PATCH: "#7a3fc4",
  DELETE: "#c8322b",
};
const STATUSES = { 2: "#15803d", 3: "#0a6cbd", 4: "#a16207", 5: "#c8322b" };

const METHOD_WIDTH = 78;
const BAR_HEIGHT = 25;
const STATUS_HEIGHT = 18;
// Of the height: how far a slanted edge leans
const SLANT = 0.48;

// How wide the text on the dark shape of the cover can be
const ON_SHAPE = 200;

/** The start of a bar: a block with a slanted right edge. */
const slantedBlock = (color, width, height) =>
  polygon(color, [0, 0], [width, 0], [Math.max(0, width - height * SLANT), height], [0, height]);

/**
 * Fading shapes in the corners of a white cover, and slanted blocks across the page. The primary color is theirs, the
 * alternate that of the numbers, labels and lines; with only a primary color, everything has shades of it.
 */
export function modernTheme({ primaryColor, alternateColor }) {
  const primary = hexColor(primaryColor || CHARCOAL);
  const alternate = hexColor(alternateColor || primaryColor || EMBER);
  const ink = readableOn(primary, "#ffffff", 14);
  const accent = readableOn(alternate);
  const hasOneColor = alternate === primary;
  const onPrimary = textOn(primary);
  const edge = hasOneColor ? lighten(primary, 0.4) : alternate;
  const line = lighten(ink, 0.82);

  const tableLayout = {
    ...fillLayout(null, [8, 5, 8, 5]),
    hLineWidth: (i) => (i === 0 ? 0 : i === 1 ? 1 : 0.5),
    hLineColor: (i) => (i === 1 ? accent : line),
  };

  /** A short thick line with slanted ends. */
  const dash = (color, margin) => ({
    canvas: [polygon(color, [4, 0], [52, 0], [48, 4], [0, 4])],
    margin,
  });

  /** The title and version on the dark shape, the logo and the rest on white. */
  const cover = ({ title, name, versionNumber, summary, server, contact, logo }) => {
    const mark = logo && placeLogo(logo, 200, 64);
    const label = readableOn(edge, primary);
    const heading = [
      {
        text: title.toUpperCase(),
        fontSize: fitWords(title, 12, { width: ON_SHAPE, charWidth: 0.9 }),
        bold: true,
        characterSpacing: 2.5,
        color: label,
      },
      dash(label, [0, 10, 0, 10]),
      { text: versionNumber, fontSize: fitLine(versionNumber, 12, ON_SHAPE), color: onPrimary },
    ];
    const details = [
      { text: contact, fontSize: fitLine(contact, 12, 275), bold: true, color: ink },
      { text: server, fontSize: server.length > 90 ? 8 : 11, color: QUIET, margin: [0, 4, 0, 0] },
    ].filter(({ text }) => text);
    const atRight = (stack, width, y) => ({
      columns: [
        { width: "*", text: "" },
        { width, alignment: "right", stack },
      ],
      absolutePosition: { x: MARGIN, y },
    });
    return [
      ...(mark ? [{ ...mark, absolutePosition: { x: MARGIN, y: 236 } }] : []),
      atRight(heading, ON_SHAPE, 50),
      {
        text: name,
        ...headingFont(name),
        fontSize: fitWords(name, titleSize(name, [44, 34, 26]), {
          width: CONTENT_WIDTH,
          charWidth: 0.7,
        }),
        bold: true,
        color: ink,
        margin: [0, 355, 0, 0],
      },
      { text: summary, fontSize: 15, lineHeight: 1.25, color: QUIET, margin: [0, 10, 0, 0] },
      atRight(details, 275, 738),
    ];
  };

  // At 45 degrees, in the corners: the logo is on white, as most logos are made for a white page. The dark
  // shape fades away from the color of the text on it
  const { width: w, height: h } = PAGE;
  const soft = shadeOn(primary, 0.16);
  const deep = isDark(primary) ? darken(primary, 0.18) : lighten(primary, 0.18);
  const pale = lighten(edge, 0.62);
  const coverBackground = () => ({
    ...fadedShapes(
      [
        {
          corners: [
            [0, 0],
            [330, 0],
            [135, 195],
            [0, 60],
          ],
          from: [0, 60, edge],
          to: [165, 60, lighten(edge, 0.22)],
        },
        {
          corners: [
            [330, 0],
            [135, 195],
            [91, 151],
            [242, 0],
          ],
          from: [286, -45, lighten(edge, 0.2)],
          to: [91, 151, pale],
        },
        {
          corners: [
            [384, 0],
            [w, 0],
            [w, w - 200],
            [292, 92],
          ],
          from: [292, 92, soft],
          to: [w, 92, deep],
        },
        {
          corners: [
            [384, 0],
            [w, 0],
            [w, w - 320],
            [352, 32],
          ],
          from: [352, 32, primary],
          to: [w, w - 320, deep],
        },
        {
          corners: [
            [63, h - 172],
            [77, h - 186],
            [263, h],
            [230, h],
          ],
          from: [84, h - 179, "#ffffff"], // out of the page, without an edge at its tip
          to: [263, h, edge],
        },
        {
          corners: [
            [63, h - 172],
            [0, h - 109],
            [0, h],
            [235, h],
          ],
          from: [63, h - 172, soft],
          to: [63, h, deep],
        },
      ],
      PAGE,
    ),
    absolutePosition: { x: 0, y: 0 },
  });

  const numberFill = hasOneColor ? darken(primary, 0.35) : alternate;
  // 3: what WCAG asks of text as large as the number
  const onNumber = contrast("#ffffff", numberFill) >= 3 ? "#ffffff" : textOn(numberFill);

  /** The number and the name of a tag on a block across the page, as high as the name needs. */
  const banner = (number, name) => {
    const [left, right] = [104, 44]; // of the name: the number's part, and the end of the fade
    const room = CONTENT_WIDTH - left - right;
    const { fontSize, height: textHeight } = fitName(name, room, [22, 18, 15], [0.7, 0.85]);
    const height = Math.max(54, textHeight + 24);
    const slant = height * SLANT;
    const end = CONTENT_WIDTH;
    const fade = end - 150;
    // Side by side, 1 point over each other: a color behind another shows as a line along its edges
    const shapes = [
      {
        corners: [
          [91, 0],
          [fade + 1, 0],
          [fade + 1 - slant, height],
          [91 - slant, height],
        ],
        from: [0, 0, primary],
        to: [end, 0, primary],
      },
      {
        corners: [
          [fade, 0],
          [end, 0],
          [end, height],
          [fade - slant, height],
        ],
        from: [fade - slant, 0, shadeOn(primary, 0.05)],
        to: [end, 0, shadeOn(primary, 0.3)],
      },
    ];
    const text = { fontSize, bold: true, color: onPrimary, verticalAlignment: "middle" };
    return [
      fadedShapes(shapes, { width: end, height }),
      { canvas: [slantedBlock(numberFill, 92, height)], margin: [0, -height, 0, 0] },
      {
        margin: [0, -height, 0, 8],
        table: {
          widths: [92 - slant, left - 92 + slant + room],
          heights: height,
          body: [
            [
              {
                ...text,
                ...headingFont(number),
                text: number,
                fontSize: 22,
                alignment: "center",
                color: onNumber,
              },
              { ...text, ...headingFont(name), text: name, margin: [left - 92 + slant, 0, 0, 0] },
            ],
          ],
        },
        layout: fillLayout(null),
      },
    ];
  };

  /** The method on its color and the path on a tint of it. */
  const operationBar = (method, path, width) => {
    const color = METHODS[method] ?? GREY;
    const tint = lighten(color, 0.9);
    return methodBar(method, path, {
      width,
      height: BAR_HEIGHT,
      methodWidth: METHOD_WIDTH,
      colors: { method: "#ffffff", path: ink },
      shapes: (height) => [
        { type: "rect", x: 0, y: 0, w: width, h: height, color: tint },
        slantedBlock(color, METHOD_WIDTH, height),
      ],
    });
  };

  // An outline: a body and an open bow. Made anew each time: pdfmake moves the shapes it draws
  const lock = () => {
    const line = { lineWidth: 1.1, lineColor: ink };
    const bow = [[2.6, 5.2], ...curve([2.6, 3.2], [2.6, 0], [7.4, 0], [7.4, 3.2]), [7.4, 5.2]].map(
      ([x, y]) => ({ x, y }),
    );
    return {
      width: 10,
      canvas: [
        { type: "polyline", points: bow, ...line },
        { type: "rect", x: 0.6, y: 5.2, w: 8.8, h: 6, r: 1.4, ...line },
      ],
    };
  };

  return {
    name: "modern",
    headingFont,
    styles: {
      primary: { color: ink },
      alternate: { color: accent },
      tableHeader: { color: ink },
      blue: { color: accent },
    },
    accent,
    ink,
    tableLayout,
    cover,
    coverBackground,

    pageTitle: (text) => [
      { text, ...headingFont(text), fontSize: 24, bold: true, color: ink },
      dash(accent, [0, 6, 0, 18]),
    ],
    card: (title, blocks) => ({
      stack: [
        { text: title, fontSize: 9, bold: true, characterSpacing: 1, color: accent },
        ...blocks,
      ],
    }),
    cardFill: lighten(ink, 0.96),

    tagHeading: banner,
    operationHeading: ({ number, method, path }, summary) =>
      operationHeading(number, summary, {
        style: { fontSize: 15, bold: true, color: ink },
        numberColor: accent,
        font: headingFont,
        bar: (width) => operationBar(method, path, width),
      }),
    sectionLabel: (text) => [
      { text, fontSize: 11, bold: true, characterSpacing: 1, color: accent, margin: [0, 14, 0, 0] },
    ],
    // A lock in place of the label, unless the operation is open to everyone
    authorization: (label, text, isRequired) => ({
      columns: [
        ...(isRequired ? [lock()] : []),
        {
          text: isRequired ? text : [{ text: `${label}  `, fontSize: 9, bold: true }, text],
          fontSize: 10,
          color: QUIET,
        },
      ],
      columnGap: 6,
      margin: [0, 5, 0, 0],
    }),
    // A bar like the method's, but smaller and pale, so that the paths stand out; as high as the description
    status: (code, description, isListed) => {
      const color = STATUSES[code[0]] ?? GREY;
      const shade = lighten(color, 0.76);
      const width = Math.max(44, code.length * 5.6 + 27);
      const tag = [
        { canvas: [slantedBlock(shade, width, STATUS_HEIGHT)] },
        {
          text: code,
          fontSize: 9.5,
          bold: true,
          color: readableOn(color, shade, 7),
          margin: [9, 3.4 - STATUS_HEIGHT, 0, 3.4],
        },
      ];
      return {
        margin: [0, isListed ? 2 : 10, 0, 0],
        table: {
          widths: [width, "*"],
          body: [[{ stack: tag }, { ...description, style: ["small"], margin: [8, 3, 8, 3] }]],
        },
        layout: fillLayout(lighten(color, 0.92)),
      };
    },
    codeFill: lighten(ink, 0.96),
    methodColor: (method) => METHODS[method] ?? GREY,
    footer: (text, page, pages) => ({
      margin: [MARGIN, 8, MARGIN, 0],
      stack: [
        { canvas: [rule(accent, { thickness: 1.5 })], margin: [0, 0, 0, 6] },
        {
          fontSize: 8,
          color: GREY,
          columns: [{ text }, { text: `${page} / ${pages}`, width: 60, alignment: "right" }],
        },
      ],
    }),
  };
}
