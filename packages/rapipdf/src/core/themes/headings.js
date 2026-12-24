import { CONTENT_WIDTH, fitWords, titleSize } from "./shapes.js";

/* What the themes' headings have in common: what goes where, and how large. A theme draws the shapes. */

// Of the font size: Roboto Mono, and the widest digits of the heading fonts
const MONO_WIDTH = 0.6;
const DIGIT_WIDTH = 0.68;

/**
 * The number and summary of an operation, with its method and path on a bar below; without a summary, the
 * bar is the heading and has the number beside it. `bar(width)` makes the bar, `font(text)` the font.
 */
export function operationHeading(number, summary, { style, numberColor, bar, font = () => ({}) }) {
  const numberRun = { text: number, color: numberColor };
  if (!summary) {
    const width = number.length * DIGIT_WIDTH * style.fontSize + 4;
    const beside = { ...style, ...font(number), ...numberRun, width, margin: [0, 3, 0, 0] };
    return [{ columns: [beside, { stack: bar(CONTENT_WIDTH - width) }] }];
  }
  const top = summary[0]?.margin?.[1] ?? 0; // puts the number on the line of the summary
  return [
    {
      ...style,
      ...font(summary),
      columns: [{ ...numberRun, width: "auto", margin: [0, top, 0, 0] }, { stack: summary }],
      columnGap: 8,
      margin: [0, 0, 0, -2],
    },
    ...bar(CONTENT_WIDTH),
  ];
}

/** A path in lines of up to `max` characters, which end after a slash where there is one. */
function pathLines(path, max) {
  const lines = [""];
  for (const part of path.match(/[^/]*\/|[^/]+$/g) ?? []) {
    if (lines.at(-1).length + part.length > max) lines.push("");
    const pieces = part.match(new RegExp(`.{1,${max}}`, "gu"));
    lines[lines.length - 1] += pieces[0];
    lines.push(...pieces.slice(1));
  }
  return lines.filter(Boolean);
}

/**
 * A method and its path on a bar. The path gets smaller to fit; one that is still too long is printed on
 * more lines of a higher bar. `shapes(height)` draws the bar.
 */
export function methodBar(method, path, { width, height, methodWidth, colors, shapes }) {
  const room = width - methodWidth - 16;
  const fitting = Math.min(11, room / (path.length * MONO_WIDTH));
  const isLong = fitting < 8;
  const fontSize = isLong ? 10 : fitting;
  const lineHeight = fontSize * 1.32;
  const lines = isLong ? pathLines(path, Math.floor(room / (fontSize * MONO_WIDTH))) : [path];
  const total = height + (lines.length - 1) * lineHeight;
  const label = {
    text: method,
    width: methodWidth + 10,
    fontSize: 10.5,
    bold: true,
    color: colors.method,
    margin: [12, height / 2 - 6, 0, total - height / 2 - 2.5],
  };
  const beside = {
    text: lines.join("\n"),
    font: "RobotoMono",
    fontSize,
    color: colors.path,
    margin: [0, (height - lineHeight) / 2, 0, 0],
  };
  return [{ canvas: shapes(total) }, { margin: [0, -total, 0, 0], columns: [label, beside] }];
}

/** The font size and height of a tag's name in `room`; `letterWidth` is [lower case, capitals], of the size. */
export function fitName(name, room, sizes, letterWidth) {
  const isWide = /[\u1100-\uffff]/.test(name); // Chinese, Japanese, Korean
  const charWidth = isWide ? 1 : letterWidth[/\p{Ll}/u.test(name) ? 0 : 1];
  const fontSize = fitWords(name, titleSize(name, sizes), { width: room, charWidth });
  // Of most names, which is less than what the longest word is given
  const letters = Math.floor(room / (fontSize * charWidth * (isWide ? 1 : 0.86)));
  let [lines, used] = [1, 0];
  for (const { length } of name.split(/\s+/)) {
    const isNext = used > 0 && used + 1 + length > letters;
    lines += (isNext ? 1 : 0) + Math.ceil(length / letters) - 1; // more in a language without spaces
    used = isNext || !used ? length % letters || letters : used + 1 + length;
  }
  return { fontSize, height: lines * fontSize * 1.22 };
}
