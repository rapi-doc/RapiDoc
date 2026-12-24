/*
 * The part of <rapi-pdf> that does the work: the spec loader, the core and pdfmake with its fonts.
 * The element imports it on first use, so in the ES build (dist/rapipdf.js) a page pays for these
 * two megabytes only when someone asks for a PDF. The single-file build inlines it.
 */
import { buildDocDefinition } from "./core/index.js";
import { loadLogoInBrowser, loadSpecInBrowser } from "./load-browser.js";
import { createPdf } from "./render-browser.js";

/**
 * A spec as pdfmake's output object (`open(win)`, `download(name)`, `getBlob()`).
 * @param {string | object} spec a URL (relative to the page), spec text or a spec object
 * @param {object} options the options of buildDocDefinition, with the logo's URL as `logo`
 */
export async function createPdfDocument(spec, options) {
  const [resolved, logo] = await Promise.all([
    loadSpecInBrowser(spec),
    options.logo ? loadLogoInBrowser(options.logo) : null,
  ]);
  return createPdf(buildDocDefinition(resolved, { ...options, logo }));
}
