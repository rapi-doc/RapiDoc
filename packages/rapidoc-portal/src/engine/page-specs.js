/**
 * Which spec a page of the API reference shows: the whole file (`spec-url`), or only the page's part of
 * it, written into the page (`apis[].splitByTag`, spec-parts.js).
 */
import fs from "node:fs";
import { toKebabCase } from "@rapidoc/prerender";
import { parseSpecTags } from "@rapidoc/prerender/internal";
import { readSpecFile, specOptionsOf } from "../config/spec-file.js";
import { createSpecSplitter, operationKey } from "./spec-parts.js";

/** `splitByTag: auto` splits files larger than this */
const LARGE_SPEC_BYTES = 1024 * 1024;
/** A part larger than this share of the spec is no gain over the file, which the browser caches */
const LARGEST_SHARE = 0.5;

const isOn = (value) => value === true || value === "true";
const megabytes = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/**
 * Why an API's pages have the whole spec, or "" when they get their part.
 *
 * @param {object} api - A normalized entry of `apis:`
 * @param {object} version - One of its versions
 * @param {object} rapidoc - The config's `rapidoc:`
 */
function reasonForWholeSpec(api, version, rapidoc) {
  if (api.splitByTag === false) return "splitByTag is false";
  if (version.isRemote) return "its spec is a URL, which readers load in its latest version";
  if (!version.fullPath || !fs.existsSync(version.fullPath)) return "its spec cannot be read";
  if ((rapidoc["render-style"] || "tag") !== "tag") return "render-style is not tag";
  if (isOn(rapidoc["show-components"])) return "show-components lists the schemas of the whole API";
  if (isOn(rapidoc.mcp)) return "the MCP export needs the whole API";
  if (api.splitByTag !== true && fs.statSync(version.fullPath).size <= LARGE_SPEC_BYTES)
    return "its spec is small";
  return "";
}

const splitters = new Map(); // by file, its time and what decides its tags

function splitterOf(api, version, rapidoc) {
  const { mtimeMs } = fs.statSync(version.fullPath);
  const options = specOptionsOf(rapidoc);
  const key = JSON.stringify([version.fullPath, mtimeMs, options]);
  if (!splitters.has(key)) {
    const spec = readSpecFile(version.fullPath);
    const operations = new Map(); // tag slug -> its operations
    // A copy: filter-operations takes operations out of the spec it is given
    for (const tag of parseSpecTags(structuredClone(spec), options).tags) {
      const slug = toKebabCase(tag.name);
      operations.set(slug, [...(operations.get(slug) || []), ...tag.paths.map(operationKey)]);
    }
    splitters.set(key, {
      size: JSON.stringify(spec).length,
      operations,
      partOf: createSpecSplitter(spec).partOf,
    });
  }
  return splitters.get(key);
}

const reported = new Set();
function report(api, version, text) {
  const name = api.versioned ? `${api.id} ${version.version}` : api.id;
  const line = `[rapidoc-portal] ${name}: ${text}`;
  if (!reported.has(line)) console.log(line);
  reported.add(line);
}

/**
 * The part of the spec for a page, as JSON that can be written into a `<script>`; "" when the page is to
 * load the whole spec.
 *
 * @param {object} api - A normalized entry of `apis:`
 * @param {object} version - One of its versions
 * @param {object} [rapidoc] - The config's `rapidoc:`
 * @param {string} [tagSlug] - The page's tag; "" for the overview
 */
export function pageSpecOf(api, version, rapidoc = {}, tagSlug = "") {
  const reason = reasonForWholeSpec(api, version, rapidoc);
  if (reason) {
    if (api.splitByTag === true) report(api, version, `not split by tag: ${reason}`);
    return "";
  }
  try {
    const { size, operations, partOf } = splitterOf(api, version, rapidoc);
    const part = JSON.stringify(partOf(new Set(operations.get(tagSlug) || [])));
    report(api, version, `split by tag, each page has its part of the ${megabytes(size)} spec`);
    // `<` as an escape: the text can't end the script element
    return part.length <= size * LARGEST_SHARE ? part.replaceAll("<", "\\u003c") : "";
  } catch (err) {
    report(api, version, `not split by tag: ${err.message}`);
    return "";
  }
}
