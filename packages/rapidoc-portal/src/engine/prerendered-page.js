/**
 * What a page of the API reference has in its HTML before RapiDoc's script runs, for search engines and
 * tools that run none: the overview, or a tag with its operations. <rapi-doc> takes it over in the browser,
 * where it shows everything whatever the page has.
 */
import { toKebabCase } from "@rapidoc/prerender";
import {
  customThemeStyle,
  getPrerenderCss,
  renderReferencePage,
  sectionLinks,
} from "@rapidoc/prerender/internal";
import { plainSummary } from "../config/normalizer.js";

/** The most a page has of its operations. */
const MAX_CONTENT_BYTES = 1_500_000;
/**
 * The most a page may be with its sidebar and before the header, footer and head: Googlebot reads the first
 * 2 MB of a page. The sidebar of an API with a thousand operations is about 1 MB.
 */
const MAX_PAGE_BYTES = 1_900_000;

/** The styles of the pre-rendered pages, one file for all of them. */
export const PRERENDER_CSS_PATH = "/assets/rapidoc-prerender.css";

/**
 * Until its script runs, <rapi-doc> does not know the page's theme (`color-scheme="auto"`): the light colors
 * also apply to the `data-page-scheme` the page sets on it (pages/api-reference.astro). The content is
 * hidden by the page until these styles are there.
 */
export function prerenderCss() {
  const css = getPrerenderCss()
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\n\s*/g, "\n")
    .replaceAll(
      "[color-scheme='light']",
      ":is([color-scheme='light'], [data-page-scheme='light'])",
    );
  return `${css}\n#the-main-body { visibility: visible; }\n`;
}

const DETAIL = {
  parameters: "titles, descriptions and parameters",
  descriptions: "titles and descriptions",
  partial: "the titles and descriptions of its first operations",
  none: "no operations",
};

const reported = new Set();
function report(page, message) {
  const line = `[rapidoc-portal] ${page}: ${message}`;
  if (!reported.has(line)) console.log(line);
  reported.add(line);
}

const tagOf = (spec, tagSlug) => spec.tags.find((tag) => toKebabCase(tag.name) === tagSlug);

/**
 * The API's servers with the addresses <rapi-doc> gives them in the browser: a relative one resolved against
 * the spec's address, and the site's origin for a spec without any. Without `site.url` they stay relative.
 */
function serversAt(servers, specAddress) {
  return servers.map((server) => {
    if (server.isPlaceholder) {
      const url = specAddress ? new URL(specAddress).origin : "/";
      return { ...server, url, computedUrl: url };
    }
    const isRelative = !/^([a-z][a-z\d+.-]*:|\/\/|\{)/i.test(server.computedUrl);
    if (!specAddress || !isRelative) return server;
    return { ...server, computedUrl: new URL(server.computedUrl || "/", specAddress).href };
  });
}

/**
 * The HTML for the shadow root of a page's <rapi-doc>, without its styles; "" when the page has none.
 *
 * @param {object} spec - The parsed model of `loadVersionSpec`
 * @param {object} page
 * @param {string} page.path - The page's address in the portal, for the build's messages
 * @param {string} page.basePath - The address of the API's version, with the portal's base path
 * @param {string} [page.tagSlug] - "" for the overview
 * @param {Record<string, unknown>} page.attributes - Those of the page's <rapi-doc>
 * @param {string} page.sidebarHtml
 * @param {"auto" | boolean} [page.prerender] - `apis[].prerender`: within the limits, all of it, or nothing
 * @param {string} [page.specAddress] - The spec's full address, when it is known
 */
export function prerenderPage(
  spec,
  { path, basePath, tagSlug = "", attributes, sidebarHtml, prerender = "auto", specAddress },
) {
  if (prerender === false) return "";
  const sidebarBytes = Buffer.byteLength(sidebarHtml);
  const shown = { ...spec, servers: serversAt(spec.servers, specAddress) };
  const { html, detail } = renderReferencePage(shown, {
    ...attributes,
    tagId: tagSlug ? tagOf(spec, tagSlug)?.elementId : undefined,
    sectionHref: sectionLinks(spec, basePath),
    maxBytes:
      prerender === true ? Infinity : Math.min(MAX_CONTENT_BYTES, MAX_PAGE_BYTES - sidebarBytes),
  });
  if (detail !== "full") {
    report(
      path,
      `too large for all of it, its HTML has ${DETAIL[detail]} (readers see everything)`,
    );
  } else if (prerender === true && Buffer.byteLength(html) + sidebarBytes > MAX_PAGE_BYTES) {
    const megabytes = ((Buffer.byteLength(html) + sidebarBytes) / 1e6).toFixed(1);
    report(path, `${megabytes} MB of HTML with prerender: true; Googlebot reads the first 2 MB`);
  }
  return html;
}

/** `theme` and `style` as <rapi-doc> sets them on itself for a hex accent, so the first paint has it. */
export function accentAttributes(attributes) {
  const color = attributes["primary-color"];
  const style = color && customThemeStyle(color);
  return style ? { theme: color, style } : {};
}

const MAX_DESCRIPTION = 160;
function shorten(text) {
  if (text.length <= MAX_DESCRIPTION) return text;
  return `${text.slice(0, MAX_DESCRIPTION - 1).replace(/\s+\S*$/, "")}…`;
}

/**
 * The title and description of a page, for its <head>: of a tag its name with the API's, and the first
 * paragraph of its description, else what its operations are.
 *
 * @param {object} spec - The parsed model
 * @param {object} api - A normalized entry of `apis:`
 * @param {object} version - One of its versions
 * @param {string} [tagSlug] - "" for the overview
 * @returns {{ title: string, description: string | undefined }}
 */
export function pageMeta(spec, api, version, tagSlug = "") {
  const apiTitle = `${api.title}${version.isDefault ? "" : ` ${version.label}`}`;
  const tag = tagSlug && tagOf(spec, tagSlug);
  if (!tag) return { title: apiTitle, description: shorten(api.summary) || undefined };
  const name = tag.displayName || tag.name;
  const operations = tag.paths.map(
    ({ summary, shortSummary, method, path }) =>
      summary || shortSummary || `${method.toUpperCase()} ${path}`,
  );
  const description =
    plainSummary(tag.description) ||
    (operations.length > 0 ? `${name} in ${apiTitle}: ${operations.join(", ")}` : "") ||
    api.summary;
  return { title: `${name} - ${apiTitle}`, description: shorten(description) || undefined };
}
