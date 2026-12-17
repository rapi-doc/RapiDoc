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
 * An Arazzo source description, loaded: what @rapidoc/mcp's `arazzoSources` takes.
 * @typedef {object} LoadedArazzoSource
 * @property {object} arazzo the parsed document
 * @property {string} location its absolute path or address
 * @property {Record<string, string>} sourceNames each of its OpenAPI sources' name in the run
 * @property {Record<string, LoadedArazzoSource>} arazzoSources its own Arazzo sources
 */
/**
 * @typedef {object} FlowTarget
 * @property {string} file the Arazzo file as given (relative to the current folder) or its address
 * @property {string} location its absolute path or address
 * @property {object} [arazzo] the parsed document
 * @property {LoadedSource[]} [sources] OpenAPI sources in the document's order, then those of its
 *   Arazzo sources that are not the same files, under a name no other source has
 * @property {Record<string, LoadedArazzoSource>} [arazzoSources] its `type: arazzo` sources, whose
 *   workflows its steps can call
 * @property {string} [error] why it can't run
 * @property {Record<string, { line: number, steps: Record<string, number> }>} [lines] where each
 *   workflow and step starts in the file (1-based), by workflowId and stepId
 */

const shown = (location) => (isUrl(location) ? location : path.relative(process.cwd(), location));

async function readText(location) {
  if (!isUrl(location)) return fs.readFileSync(location, "utf8");
  const response = await fetch(location);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

/**
 * The line each workflow and step starts on, for annotations that point at the Arazzo file. Read
 * with `yaml` (JSON is YAML); a file it can't read gets no lines, which only costs the annotations.
 */
export async function arazzoLines(text) {
  const { LineCounter, parseDocument } = await import("yaml");
  const counter = new LineCounter();
  const lines = {};
  try {
    const doc = parseDocument(text, { lineCounter: counter });
    const lineOf = (node) => (node?.range ? counter.linePos(node.range[0]).line : undefined);
    const workflows = doc.get("workflows", true);
    for (const workflow of workflows?.items || []) {
      const id = workflow.get?.("workflowId");
      if (typeof id !== "string") continue;
      const steps = {};
      for (const step of workflow.get("steps", true)?.items || []) {
        const stepId = step.get?.("stepId");
        if (typeof stepId === "string") steps[stepId] = lineOf(step);
      }
      lines[id] = { line: lineOf(workflow), steps };
    }
  } catch {
    // no lines
  }
  return lines;
}

/** Where a source description's `url` points, relative to the Arazzo file. */
function sourceLocation(url, arazzoLocation) {
  if (isUrl(url)) return url;
  if (isUrl(arazzoLocation)) return new URL(url, arazzoLocation).href;
  return path.resolve(path.dirname(arazzoLocation), url);
}

/** Arazzo files can load each other this deep, as workflows call each other. */
const MAX_ARAZZO_DEPTH = 16;

/**
 * The OpenAPI sources of every file in a run share one list: a file already loaded (the same
 * location) keeps its first name; another under a taken name is renamed `<arazzo source>_<name>`.
 */
function sourceRegistry() {
  const byLocation = new Map();
  const names = new Set();
  const sources = [];
  return {
    sources,
    has: (location) => byLocation.has(location),
    nameOf: (location) => byLocation.get(location),
    add(name, location, spec, prefix) {
      let unique = name;
      if (names.has(unique)) unique = `${prefix}_${name}`;
      for (let n = 2; names.has(unique); n++) unique = `${prefix}_${name}_${n}`;
      names.add(unique);
      byLocation.set(location, unique);
      sources.push({ name: unique, location, spec });
      return unique;
    },
  };
}

/** Loads the OpenAPI sources a document describes into the registry; their names in the run. */
async function loadOpenApiSources(arazzo, location, registry, prefix, sourceFiles = {}) {
  const { bundleSpec } = await import("../validate/bundle.js");
  const names = {};
  const descriptions = (arazzo.sourceDescriptions || []).filter(
    (s) => s?.name && (!s.type || s.type === "openapi"),
  );
  for (const description of descriptions) {
    const specLocation =
      sourceFiles[description.name] || sourceLocation(String(description.url || ""), location);
    if (registry.has(specLocation)) {
      names[description.name] = registry.nameOf(specLocation);
      continue;
    }
    if (!isUrl(specLocation) && !fs.existsSync(specLocation))
      throw new Error(`source "${description.name}": ${shown(specLocation)} not found`);
    let value;
    try {
      ({ value } = await bundleSpec(specLocation));
    } catch (err) {
      throw new Error(
        `source "${description.name}": can't read ${shown(specLocation)}: ${err.message}`,
      );
    }
    names[description.name] = registry.add(description.name, specLocation, value, prefix);
  }
  return names;
}

/**
 * Loads the `type: arazzo` sources of a document, each with its OpenAPI sources and its own
 * Arazzo sources. A file that loads a file loading it back, or a chain deeper than
 * MAX_ARAZZO_DEPTH, is an error.
 * @param {string[]} chain the locations of the documents loading this one, outermost first
 */
async function loadArazzoSources(arazzo, location, registry, chain, prefix = "") {
  const { parseArazzo } = await import("@rapidoc/mcp");
  const loaded = {};
  for (const description of arazzo.sourceDescriptions || []) {
    if (!description?.name || description.type !== "arazzo") continue;
    const at = `Arazzo source "${description.name}"`;
    const fileLocation = sourceLocation(String(description.url || ""), location);
    if (chain.includes(fileLocation) || fileLocation === location)
      throw new Error(`${at}: ${shown(fileLocation)} loads ${shown(location)}, which loads it`);
    if (chain.length >= MAX_ARAZZO_DEPTH)
      throw new Error(`${at}: Arazzo files load each other more than ${MAX_ARAZZO_DEPTH} deep`);
    if (!isUrl(fileLocation) && !fs.existsSync(fileLocation))
      throw new Error(`${at}: ${shown(fileLocation)} not found`);
    let doc;
    try {
      doc = parseArazzo(await readText(fileLocation));
    } catch (err) {
      throw new Error(`${at}: can't read ${shown(fileLocation)}: ${err.message}`);
    }
    const name = prefix ? `${prefix}_${description.name}` : description.name;
    const sourceNames = await loadOpenApiSources(doc, fileLocation, registry, name);
    const arazzoSources = await loadArazzoSources(
      doc,
      fileLocation,
      registry,
      [...chain, location],
      name,
    );
    loaded[description.name] = { arazzo: doc, location: fileLocation, sourceNames, arazzoSources };
  }
  return loaded;
}

/**
 * Loads one Arazzo file, its OpenAPI sources and its Arazzo sources (with theirs).
 * @param {string} location absolute path or address
 * @param {Record<string, string>} [sourceFiles] source name → spec location, replacing the `url` the
 *   document gives (a portal config maps sources to its APIs)
 * @returns {Promise<FlowTarget>}
 */
export async function loadTarget(location, sourceFiles = {}) {
  const { parseArazzo } = await import("@rapidoc/mcp");
  const target = { file: shown(location), location };
  if (!isUrl(location) && !fs.existsSync(location))
    return { ...target, error: `${target.file}: file not found` };
  let arazzo;
  let text;
  try {
    text = await readText(location);
    arazzo = parseArazzo(text);
  } catch (err) {
    return { ...target, error: `can't read ${target.file}: ${err.message}` };
  }
  target.lines = await arazzoLines(text);
  if (!Array.isArray(arazzo.workflows) || !arazzo.workflows.length)
    return { ...target, arazzo, error: `${target.file} has no workflows` };
  const registry = sourceRegistry();
  let arazzoSources;
  try {
    await loadOpenApiSources(arazzo, location, registry, "", sourceFiles);
    arazzoSources = await loadArazzoSources(arazzo, location, registry, []);
  } catch (err) {
    return { ...target, arazzo, error: err.message };
  }
  // A file whose workflows only call those of other files still needs their APIs
  if (!registry.sources.length)
    return { ...target, arazzo, error: `${target.file} names no OpenAPI source description` };
  return { ...target, arazzo, sources: registry.sources, arazzoSources };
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
