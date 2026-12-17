import fs from "node:fs";
import path from "node:path";
import { isUrl } from "../validate/bundle.js";

/*
 * What `flow run` runs: Arazzo files, each with the OpenAPI documents of its source descriptions,
 * ready for @rapidoc/mcp's buildMcpManifest. A target that can't be loaded comes back with `error`
 * instead of throwing, so the other files still run and the run ends with exit 3.
 */

/** @typedef {{ name: string, location: string, spec: object }} LoadedSource */
/**
 * @typedef {object} FlowTarget
 * @property {string} file the Arazzo file as given (relative to the current folder) or its address
 * @property {string} location its absolute path or address
 * @property {object} [arazzo] the parsed document
 * @property {LoadedSource[]} [sources] OpenAPI sources in the document's order
 * @property {string} [error] why it can't run
 */

const shown = (location) => (isUrl(location) ? location : path.relative(process.cwd(), location));

async function readText(location) {
  if (!isUrl(location)) return fs.readFileSync(location, "utf8");
  const response = await fetch(location);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

/** Where a source description's `url` points, relative to the Arazzo file. */
function sourceLocation(url, arazzoLocation) {
  if (isUrl(url)) return url;
  if (isUrl(arazzoLocation)) return new URL(url, arazzoLocation).href;
  return path.resolve(path.dirname(arazzoLocation), url);
}

/**
 * Loads one Arazzo file and its OpenAPI sources.
 * @param {string} location absolute path or address
 * @param {Record<string, string>} [sourceFiles] source name → spec location, replacing the `url` the
 *   document gives (a portal config maps sources to its APIs)
 * @returns {Promise<FlowTarget>}
 */
export async function loadTarget(location, sourceFiles = {}) {
  const { parseArazzo } = await import("@rapidoc/mcp");
  const { bundleSpec } = await import("../validate/bundle.js");
  const target = { file: shown(location), location };
  if (!isUrl(location) && !fs.existsSync(location))
    return { ...target, error: `${target.file}: file not found` };
  let arazzo;
  try {
    arazzo = parseArazzo(await readText(location));
  } catch (err) {
    return { ...target, error: `can't read ${target.file}: ${err.message}` };
  }
  if (!Array.isArray(arazzo.workflows) || !arazzo.workflows.length)
    return { ...target, arazzo, error: `${target.file} has no workflows` };
  const descriptions = (arazzo.sourceDescriptions || []).filter(
    (s) => s?.name && (!s.type || s.type === "openapi"),
  );
  if (!descriptions.length)
    return { ...target, arazzo, error: `${target.file} names no OpenAPI source description` };

  const sources = [];
  for (const description of descriptions) {
    const specLocation =
      sourceFiles[description.name] || sourceLocation(String(description.url || ""), location);
    if (!isUrl(specLocation) && !fs.existsSync(specLocation))
      return {
        ...target,
        arazzo,
        error: `source "${description.name}": ${shown(specLocation)} not found`,
      };
    try {
      const { value } = await bundleSpec(specLocation);
      sources.push({ name: description.name, location: specLocation, spec: value });
    } catch (err) {
      return {
        ...target,
        arazzo,
        error: `source "${description.name}": can't read ${shown(specLocation)}: ${err.message}`,
      };
    }
  }
  return { ...target, arazzo, sources };
}

/** The Arazzo files given on the command line, as absolute paths or addresses. */
export function targetsFromFiles(files) {
  return files.map((file) => ({
    location: isUrl(file) ? file : path.resolve(file),
    sourceFiles: {},
  }));
}

/**
 * The `workflows:` of a portal config, each source that names a portal API read from that API's
 * default spec (`sources:` in the config, or a source named like an API id).
 * @param {{ workflows?: object[], apis?: object[] }} config normalized by @rapidoc/portal's loadConfig
 */
export function targetsFromConfig(config) {
  const specs = new Map();
  for (const api of config.apis || []) {
    const fullPath = api.versions?.[0]?.fullPath || api.fullPath;
    if (fullPath) specs.set(api.id, fullPath);
  }
  return (config.workflows || []).map((workflow) => {
    const sourceFiles = {};
    for (const [name, apiId] of Object.entries(workflow.sources || {})) {
      if (specs.has(apiId)) sourceFiles[name] = specs.get(apiId);
    }
    return { location: workflow.fullPath, sourceFiles };
  });
}
