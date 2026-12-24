import { dataUrlBytes, readLogo } from "./core/index.js";

/** The logo behind an http(s) or data: URL, as `readLogo` returns it. */
export async function loadLogoFromUrl(url) {
  if (/^data:/i.test(url)) return readLogo(dataUrlBytes(url));
  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new Error(
      `The logo could not be loaded from ${url}. In a browser, a logo on another site needs CORS headers.`,
      { cause: err },
    );
  }
  if (!response.ok) throw new Error(`The logo could not be loaded from ${url}: ${response.status}`);
  return readLogo(new Uint8Array(await response.arrayBuffer()));
}
