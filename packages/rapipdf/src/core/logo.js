/*
 * The logo on the cover. readLogo() takes the bytes of an SVG, PNG or JPEG file and returns what the
 * sections need: the image as pdfmake takes it, and its size. Loading the file is up to the caller.
 */

const PNG = [0x89, 0x50, 0x4e, 0x47];
const startsWith = (bytes, signature) => signature.every((byte, i) => bytes[i] === byte);
const uint16 = (bytes, at) => bytes[at] * 256 + bytes[at + 1];

function base64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function pngSize(bytes) {
  return {
    width: uint16(bytes, 16) * 65536 + uint16(bytes, 18),
    height: uint16(bytes, 20) * 65536 + uint16(bytes, 22),
  };
}

/** A JPEG's size is in its first "start of frame" segment (C0 to CF, but C4, C8 and CC mean others). */
function jpegSize(bytes) {
  let at = 2;
  while (at + 9 < bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: uint16(bytes, at + 7), height: uint16(bytes, at + 5) };
    }
    at += marker === 0xff ? 1 : 2 + uint16(bytes, at + 2);
  }
  return {};
}

/**
 * An SVG and its size, from the viewBox or else from width and height in absolute units. The size is
 * written back to the root element: pdfmake reads width="100%" as 100.
 */
function readSvg(source) {
  const text = source.replace(/<!--[\s\S]*?-->/g, "");
  const root = text.match(/<svg\b(?:"[^"]*"|'[^']*'|[^>"'])*>/i)?.[0];
  if (!root) throw new Error("The logo is not a valid SVG");
  const attribute = (name) =>
    root
      .match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`))
      ?.slice(1)
      .find(Boolean);
  const length = (value) => (/%|em$/.test(value ?? "") ? NaN : parseFloat(value));
  const box = (attribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const width = box.length === 4 ? box[2] : length(attribute("width"));
  const height = box.length === 4 ? box[3] : length(attribute("height"));
  if (!(width > 0 && height > 0)) {
    throw new Error("The logo has no size: give its <svg> a viewBox, or a width and a height");
  }
  const sized = root
    .replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/g, "")
    .replace(/^<svg/i, `<svg width="${width}" height="${height}"`);
  return { svg: text.slice(text.indexOf(root)).replace(root, () => sized), width, height };
}

/**
 * @param {Uint8Array} bytes an SVG, PNG or JPEG file
 * @returns {{ svg?: string, image?: string, width: number, height: number }}
 */
export function readLogo(bytes) {
  const isPng = startsWith(bytes, PNG);
  if (isPng || startsWith(bytes, [0xff, 0xd8])) {
    const { width, height } = isPng ? pngSize(bytes) : jpegSize(bytes);
    if (!(width > 0 && height > 0)) throw new Error("The logo is not a valid PNG or JPEG");
    return { image: `data:image/${isPng ? "png" : "jpeg"};base64,${base64(bytes)}`, width, height };
  }
  const text = new TextDecoder().decode(bytes);
  if (/<svg\b/i.test(text)) return readSvg(text);
  throw new Error("The logo is not an SVG, PNG or JPEG");
}

/**
 * A logo as a pdfmake node, as large as fits in a space and in its own proportions. A PNG or JPEG is
 * not enlarged past one point per pixel, where it would look blurred.
 */
export function placeLogo({ svg, image, width, height }, maxWidth, maxHeight) {
  const fit = Math.min(maxWidth / width, maxHeight / height);
  const scale = svg ? fit : Math.min(fit, 1);
  return { ...(svg ? { svg } : { image }), width: width * scale, height: height * scale };
}

/** The bytes of a `data:` URL. */
export function dataUrlBytes(url) {
  const [, encoding, data] = url.match(/^data:[^,]*?(;base64)?,(.*)$/is) ?? [];
  if (data === undefined) throw new Error("The logo is not a valid data: URL");
  if (!encoding) return new TextEncoder().encode(decodeURIComponent(data));
  return Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
}
