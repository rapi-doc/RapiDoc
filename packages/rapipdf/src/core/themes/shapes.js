/* Drawing helpers of the themes, on an A4 page with 40 points at each side. */

export const PAGE = { width: 595.28, height: 841.89 };
export const MARGIN = 40;
export const CONTENT_WIDTH = 515;

const zero = () => 0;

/** The layout of a table that is a filled block: no lines, `padding` as [left, top, right, bottom]. */
export function fillLayout(fill, [left, top, right, bottom] = [0, 0, 0, 0]) {
  return {
    hLineWidth: zero,
    vLineWidth: zero,
    fillColor: () => fill,
    paddingLeft: () => left,
    paddingTop: () => top,
    paddingRight: () => right,
    paddingBottom: () => bottom,
  };
}

export const roundedRect = (width, height, radius, color) => ({
  canvas: [{ type: "rect", x: 0, y: 0, w: width, h: height, r: radius, color }],
});

/**
 * What makes the corners of a filled block of any width and height round: white shapes on its corners, in
 * a row above its content and one below (`isEnd`), drawn upwards so that it takes no space. Pages are white.
 */
function roundCorners(radius, isEnd) {
  const out = -0.5; // over the edge, which is blurred on a screen
  const shape = [
    [out, out],
    [radius, out],
    ...curve([radius, 0], [radius * 0.45, 0], [0, radius * 0.45], [0, radius]),
    [out, radius],
  ];
  const corner = (isRight) => ({
    width: radius,
    canvas: [
      polygon(
        "#ffffff",
        ...shape.map(([x, y]) => [isRight ? radius - x : x, isEnd ? Math.min(0, -y) : y]),
      ),
    ],
  });
  return { columns: [corner(false), { text: "", lineHeight: 0 }, corner(true)] };
}

/** Code on a filled block as wide as the text; the block can go on to the next page. */
export function codeBlock(code, { fill, radius }) {
  if (!radius) {
    return { table: { widths: ["*"], body: [[code]] }, layout: fillLayout(fill, [12, 9, 12, 9]) };
  }
  const inside = { ...code, margin: [12, 9 - radius, 12, 9] };
  return {
    table: {
      widths: ["*"],
      body: [[{ stack: [roundCorners(radius), inside, roundCorners(radius, true)] }]],
    },
    layout: fillLayout(fill),
  };
}

/**
 * Blocks of the same width beside each other, as high as the highest. With a `fill`, each is on that color,
 * with a padding inside its width.
 */
export function sideBySide(blocks, { width, gap, fill }) {
  const padding = fill ? 14 : 0;
  const isGap = (i) => i % 2 === 1;
  const side = (i) => (isGap(i) ? 0 : padding);
  return {
    table: {
      widths: blocks.flatMap((_, i) => [...(i ? [gap] : []), width - 2 * padding]),
      dontBreakRows: true,
      body: [blocks.flatMap((block, i) => [...(i ? [""] : []), block])],
    },
    layout: {
      ...fillLayout(null, [0, padding, 0, padding]),
      paddingLeft: side,
      paddingRight: side,
      fillColor: (_row, _table, i) => (fill && !isGap(i) ? fill : null),
    },
  };
}

/** A filled shape in a canvas, by its corners as [x, y]. */
export const polygon = (color, ...corners) => ({
  type: "polyline",
  closePath: true,
  color,
  points: corners.map(([x, y]) => ({ x, y })),
});

/** Points along a Bézier curve from `a` to `d`: a canvas draws only straight lines next to each other. */
export function curve(a, b, c, d, steps = 16) {
  const at = (t, i) =>
    (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t ** 2 * c[i] + t ** 3 * d[i];
  return Array.from({ length: steps + 1 }, (_, n) => [at(n / steps, 0), at(n / steps, 1)]);
}

/** A horizontal line across the text, or part of it. */
export const rule = (color, { width = CONTENT_WIDTH, thickness = 0.5, x = 0, y = 0 } = {}) => ({
  type: "line",
  x1: x,
  x2: x + width,
  y1: y,
  y2: y,
  lineWidth: thickness,
  lineColor: color,
});

/**
 * Shapes that fade from one color to another: each has its corners as [x, y], and `from` and
 * `to` as [x, y, color]. An SVG, because pdfmake's canvas only fades rectangles, and only sideways.
 */
export function fadedShapes(shapes, { width, height }) {
  const drawn = shapes.map(({ corners, from: [x1, y1, start], to: [x2, y2, end] }, i) => {
    const line = `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`;
    const stops = `<stop offset="0" stop-color="${start}"/><stop offset="1" stop-color="${end}"/>`;
    return (
      `<linearGradient id="fade${i}" gradientUnits="userSpaceOnUse" ${line}>${stops}</linearGradient>` +
      `<polygon fill="url(#fade${i})" points="${corners.map((at) => at.join(",")).join(" ")}"/>`
    );
  });
  const size = `width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${size}>${drawn.join("")}</svg>`;
  return { svg, width };
}

/** `size`, or as much less as it takes to print the longest word of `text` on one line. */
export function fitWords(text, size, { width, charWidth }) {
  const longest = Math.max(1, ...text.split(/[\s-]+/).map((word) => word.length));
  return Math.min(size, Math.floor(width / (longest * charWidth)));
}

/** `size`, or as much less as it takes to print `text` on one line of `width`, down to 8. */
export const fitLine = (text, size, width) =>
  Math.max(8, Math.min(size, width / Math.max(1, text.length * 0.58)));

/** A font size for a title of any length: long ones get smaller. */
export function titleSize(title, [large, medium, small]) {
  if (title.length <= 22) return large;
  return title.length <= 48 ? medium : small;
}
