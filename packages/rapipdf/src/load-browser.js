import { isUrlLike, pageUrl } from "../../rapidoc/src/utils/spec-loader.js";
import { loadLogoFromUrl } from "./load-logo.js";
import { fetchText, loadSpec } from "./load-spec.js";

/** Loads a spec in the browser: `spec` is a URL (relative to the page), spec text or a spec object. */
export function loadSpecInBrowser(spec) {
  // Resolved against the page once, so the spec and its relative $refs are fetched from the same base
  const input =
    typeof spec === "string" && isUrlLike(spec) ? new URL(spec.trim(), pageUrl()).href : spec;
  return loadSpec(input, { read: fetchText, isLocation: isUrlLike });
}

/** Loads the cover's logo in the browser: `url` is relative to the page, or a data: URL. */
export function loadLogoInBrowser(url) {
  return loadLogoFromUrl(new URL(url.trim(), pageUrl()).href);
}
