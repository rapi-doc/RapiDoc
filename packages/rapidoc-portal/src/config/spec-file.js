import fs from "node:fs";
import YAML from "yaml";

/** As `<rapi-doc>` reads YAML: no limit on aliases (GitHub's spec has thousands), and `<<` merge keys. */
const YAML_OPTIONS = { maxAliasCount: -1, merge: true };

/** Reads a local spec (JSON or YAML). Throws when it cannot be read or parsed. */
export function readSpecFile(fullPath) {
  const text = fs.readFileSync(fullPath, "utf8");
  try {
    return JSON.parse(text);
  } catch {
    return YAML.parse(text, YAML_OPTIONS);
  }
}

const isTrue = (value) => value === true || value === "true";

/**
 * The attributes under `rapidoc:` that decide which operations and tags an API's pages show and in which
 * order, as options of `@rapidoc/prerender`. Everything that lists operations uses them, so the
 * sidebar, the page list and the search match what `<rapi-doc>` shows.
 *
 * @param {object} [rapidoc] - The config's `rapidoc:`
 */
export function specOptionsOf(rapidoc = {}) {
  return {
    generateMissingTags: isTrue(rapidoc["generate-missing-tags"]),
    sortTags: isTrue(rapidoc["sort-tags"]),
    sortEndpointsBy: rapidoc["sort-endpoints-by"] || "none",
    filterOperations: String(rapidoc["filter-operations"] || ""),
    showUnusedTags: isTrue(rapidoc["show-unused-tags"]),
  };
}
