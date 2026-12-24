/* The colors of the themes: a user's brand color in, tints and readable text colors out. */

const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

function parse(color) {
  const text = String(color).trim();
  const short = text.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (short) return short.slice(1).map((digit) => parseInt(digit + digit, 16));
  const long = text.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (long) return long.slice(1).map((pair) => parseInt(pair, 16));
  throw new Error(`"${text}" is not a color a PDF theme can use: write it as #rrggbb`);
}

const toHex = (rgb) =>
  `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

const blend = (from, to, amount) => from.map((value, i) => value + (to[i] - value) * amount);

/** WCAG relative luminance. */
function luminance(rgb) {
  const [r, g, b] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** `color` as #rrggbb. Throws when it is not a hex color. */
export const hexColor = (color) => toHex(parse(color));

/** The WCAG contrast ratio of two colors, 1 to 21. */
export const contrast = (a, b) => ratio(parse(a), parse(b));

/** `color` mixed with white: 0 keeps it, 1 is white. */
export const lighten = (color, amount) => toHex(blend(parse(color), WHITE, amount));

/** `color` mixed with black: 0 keeps it, 1 is black. */
export const darken = (color, amount) => toHex(blend(parse(color), BLACK, amount));

/** Whether text on `background` is white: as long as it is readable, also where black has more contrast. */
export const isDark = (background) => ratio(parse(background), WHITE) >= 4;

/** The color of text on `background`: white or near-black. */
export const textOn = (background) => (isDark(background) ? "#ffffff" : "#1b1f24");

/** `color` moved towards the background's text color by `amount`: a shade that shows on it. */
export const shadeOn = (background, amount) =>
  toHex(blend(parse(background), isDark(background) ? WHITE : BLACK, amount));

/** `color`, made darker or lighter until text in it is readable on `background`. */
export function readableOn(color, background = "#ffffff", minimum = 4.5) {
  const from = parse(color);
  const behind = parse(background);
  const towards = isDark(background) ? WHITE : BLACK;
  for (let amount = 0; amount < 1; amount += 0.05) {
    const candidate = blend(from, towards, amount);
    // Compared as it will be written: rounding may cost the last hundredth
    if (ratio(parse(toHex(candidate)), behind) >= minimum) return toHex(candidate);
  }
  return toHex(towards);
}
