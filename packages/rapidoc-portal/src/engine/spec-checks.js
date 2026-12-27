/**
 * Checks on the specs in `apis:` that do not stop a build. Shared by `rapidoc dev`, `rapidoc build`
 * and `rapidoc validate`.
 *
 * Operation links (/apis/<id>/<tag>#<operation>) use the operationId when there is one. Without it,
 * RapiDoc builds the anchor from the summary, so editing the summary breaks links to that operation.
 * (Every operation is also reachable by its method + path anchor, which only changes with the endpoint.)
 */

import fs from "node:fs";
import { methodPathSlug, operationAnchorSource } from "@rapidoc/prerender";
import { parseSpecTags } from "@rapidoc/prerender/internal";
import { compileWorkflows, indexOperations, parseArazzo, validateArazzo } from "@rapidoc/mcp";
import { readSpecFile, specOptionsOf } from "../config/spec-file.js";

const HTTP_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace", "query"];
const LISTED_OPERATIONS = 3;
/** From here on, operations without a tag make their one page long and slow */
const MANY_UNTAGGED_OPERATIONS = 50;

export { readSpecFile };

/**
 * Operations whose anchor is built from their summary.
 *
 * @param {object} spec - Parsed OpenAPI document
 * @returns {{method: string, path: string, alias: string}[]}
 */
export function summaryAnchoredOperations(spec) {
  const found = [];
  for (const group of [spec?.paths, spec?.webhooks]) {
    for (const [pathName, pathItem] of Object.entries(group || {})) {
      if (!pathItem || typeof pathItem !== "object") continue;
      for (const method of HTTP_METHODS) {
        const op = pathItem[method];
        if (!op || typeof op !== "object") continue;
        const summary = op.summary || op.description;
        if (operationAnchorSource({ operationId: op.operationId, summary }) === "summary") {
          found.push({ method, path: pathName, alias: methodPathSlug(method, pathName) });
        }
      }
    }
  }
  return found;
}

/**
 * Warnings for one API from `apis:` (normalized config entry). Remote specs are not checked.
 *
 * @param {{id: string, fullPath?: string, isRemote?: boolean}} api
 * @returns {string[]}
 */
export function checkApiSpec(api) {
  if (api.isRemote || !api.fullPath || !fs.existsSync(api.fullPath)) return [];
  let spec;
  try {
    spec = readSpecFile(api.fullPath);
  } catch {
    return []; // `rapidoc validate` reports specs that do not parse
  }
  const ops = summaryAnchoredOperations(spec);
  if (ops.length === 0) return [];
  const listed = ops
    .slice(0, LISTED_OPERATIONS)
    .map((op) => `${op.method.toUpperCase()} ${op.path}`);
  const more = ops.length > LISTED_OPERATIONS ? `, and ${ops.length - LISTED_OPERATIONS} more` : "";
  const count = ops.length === 1 ? "1 operation has" : `${ops.length} operations have`;
  return [
    `${api.id}: ${count} no operationId, so links to them change when their summary changes (${listed.join(", ")}${more}). ` +
      "Add an operationId to keep these links stable.",
  ];
}

/**
 * A note for an API with many operations without a tag: they share the "General" page, which is as long
 * and as slow as a page with the whole API. Advice, not a warning: nothing is wrong with the spec.
 *
 * @param {{id: string, fullPath?: string, isRemote?: boolean}} api
 * @param {object} [rapidoc] - The API's `rapidoc` (normalizer.js)
 * @returns {string} "" when there is nothing to say
 */
export function untaggedNote(api, rapidoc = {}) {
  if ((rapidoc["render-style"] || "tag") !== "tag") return "";
  if (api.isRemote || !api.fullPath || !fs.existsSync(api.fullPath)) return "";
  const untaggedOf = (options) => {
    const { tags } = parseSpecTags(readSpecFile(api.fullPath), specOptionsOf(options));
    // A spec can have a tag named General of its own
    const general = tags.find((tag) => tag.name === "General")?.paths || [];
    return { tags, untagged: general.filter((op) => !op.rawOperation?.tags?.length) };
  };
  try {
    const { untagged } = untaggedOf(rapidoc);
    if (untagged.length < MANY_UNTAGGED_OPERATIONS) return "";
    // Tags made from the paths help only when they split the operations (not when every path starts the same)
    const generated = untaggedOf({ ...rapidoc, "generate-missing-tags": "true" }).tags;
    const largest = Math.max(...generated.map((tag) => tag.paths.length));
    const generate =
      largest <= untagged.length / 2
        ? ", or set `generate-missing-tags: true` under this API's `rapidoc:` to group them by path"
        : "";
    return `${api.id}: ${untagged.length} operations have no tag, so they share one long page. Add tags to them${generate}.`;
  } catch {
    return ""; // `rapidoc validate` reports specs that do not parse
  }
}

/**
 * Warnings for one Arazzo file of `workflows:` (normalized entry): structural problems, source
 * descriptions that match no API, and workflows the runtime cannot run (an operation not found in
 * the API's spec, a step that calls another workflow, non-simple criteria). Each source resolves
 * against the default version of its API.
 *
 * @param {{id: string, fullPath: string, sources: Record<string, string>}} workflow
 * @param {{id: string, fullPath?: string, isRemote?: boolean}[]} apis normalized `apis:`
 * @returns {string[]}
 */
export function checkWorkflow(workflow, apis = []) {
  if (!fs.existsSync(workflow.fullPath)) return [];
  let doc;
  try {
    doc = parseArazzo(fs.readFileSync(workflow.fullPath, "utf8"));
  } catch (err) {
    return [`${workflow.id}: ${workflow.fullPath} cannot be parsed: ${err.message.split("\n")[0]}`];
  }
  const warnings = validateArazzo(doc)
    .filter((p) => p.level === "error")
    .map((p) => `${workflow.id}: ${p.path ? `${p.path} ` : ""}${p.message}`);
  const sources = new Map();
  for (const s of doc.sourceDescriptions || []) {
    if (!s?.name || (s.type && s.type !== "openapi")) continue;
    const apiId = workflow.sources?.[s.name];
    const api = apis.find((a) => a.id === apiId);
    if (!api) {
      warnings.push(
        `${workflow.id}: source "${s.name}" is not one of the portal's APIs; name it after an API id or map it in workflows[].sources`,
      );
      continue;
    }
    if (api.isRemote || !api.fullPath || !fs.existsSync(api.fullPath)) continue;
    try {
      sources.set(s.name, indexOperations(readSpecFile(api.fullPath)));
    } catch {
      // `rapidoc validate` reports specs that do not parse
    }
  }
  compileWorkflows(doc, {
    sources,
    onProblem: (p) => warnings.push(`${workflow.id}: ${p.message}`),
  });
  return warnings;
}

/**
 * Warnings for every API and workflow in a normalized portal config.
 *
 * @param {{apis?: object[], workflows?: object[]}} config
 * @returns {string[]}
 */
export function checkPortalSpecs(config) {
  return [
    ...apiVersions(config).flatMap((version) => checkApiSpec(version)),
    ...(config.workflows || []).flatMap((workflow) => checkWorkflow(workflow, config.apis)),
  ];
}

const apiVersions = (config) =>
  (config.apis || []).flatMap((api) =>
    api.versions.map((version) => ({
      ...version,
      id: api.versioned ? `${api.id} ${version.version}` : api.id,
      rapidoc: api.rapidoc,
    })),
  );

/** Prints checkPortalSpecs() warnings and the notes (used by `rapidoc dev` and `rapidoc build`). */
export function reportSpecWarnings(config) {
  for (const warning of checkPortalSpecs(config))
    console.warn(`[rapidoc-portal] Warning: ${warning}`);
  for (const version of apiVersions(config)) {
    const note = untaggedNote(version, version.rapidoc);
    if (note) console.log(`[rapidoc-portal] Note: ${note}`);
  }
}
