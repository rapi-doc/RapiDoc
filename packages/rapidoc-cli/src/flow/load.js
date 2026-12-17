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
 *   Arazzo sources that are not the same files, under a name no other source of the run has
 * @property {Record<string, string>} [sourceNames] the document's name for each of its OpenAPI
 *   sources → its name in the run (they differ when another file took the name first)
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
async function arazzoLines(text) {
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

/**
 * How @rapidoc/mcp's source loader reads this run's files: from disk or an address, OpenAPI
 * documents bundled (other-file $refs inlined).
 */
async function sourceIo() {
  const { parseArazzo } = await import("@rapidoc/mcp");
  const { bundleSpec } = await import("../validate/bundle.js");
  return {
    resolve: sourceLocation,
    async readSpec(location) {
      if (!isUrl(location) && !fs.existsSync(location))
        throw new Error(`${shown(location)} not found`);
      try {
        return (await bundleSpec(location)).value;
      } catch (err) {
        throw new Error(`can't read ${shown(location)}: ${err.message}`);
      }
    },
    async readArazzo(location) {
      if (!isUrl(location) && !fs.existsSync(location))
        throw new Error(`${shown(location)} not found`);
      try {
        return parseArazzo(await readText(location));
      } catch (err) {
        throw new Error(`can't read ${shown(location)}: ${err.message}`);
      }
    },
  };
}

/** As @rapidoc/mcp's MAX_ARAZZO_DEPTH, for the message. */
const MAX_ARAZZO_DEPTH = 16;

/** A source that could not load, in this command's words. */
function sourceError(err) {
  if (!err?.kind) return err;
  if (err.kind === "openapi")
    return new Error(`source "${err.description.name}": ${err.cause.message}`);
  const at = `Arazzo source "${err.description.name}"`;
  if (err.kind === "cycle")
    return new Error(`${at}: ${shown(err.location)} loads ${shown(err.from)}, which loads it`);
  if (err.kind === "depth")
    return new Error(`${at}: Arazzo files load each other more than ${MAX_ARAZZO_DEPTH} deep`);
  return new Error(`${at}: ${err.cause.message}`);
}

/** "shop" of /work/flows/shop.arazzo.yaml: what a source is renamed after when its name is taken. */
function fileStem(location) {
  const name = location.split(/[?#]/)[0].split(/[\\/]/).pop() || "file";
  return name.replace(/(\.arazzo)?\.(ya?ml|json)$/i, "").replace(/[^A-Za-z0-9_-]/g, "_") || "file";
}

/** The run's names of the sources one file uses: its own, then those of its Arazzo sources. */
function usedNames(names, arazzoSources) {
  const used = new Set(Object.values(names));
  const visit = (loaded) => {
    for (const source of Object.values(loaded || {})) {
      for (const name of Object.values(source.sourceNames || {})) used.add(name);
      visit(source.arazzoSources);
    }
  };
  visit(arazzoSources);
  return used;
}

/**
 * The OpenAPI sources of a run: pass one to every loadTarget, so a name means one document across
 * the files (a second file's source under a taken name becomes `<file>_<name>`).
 */
export async function createRunSources() {
  return (await import("@rapidoc/mcp")).createSourceRegistry();
}

/**
 * Loads one Arazzo file, its OpenAPI sources and its Arazzo sources (with theirs).
 * @param {string} location absolute path or address
 * @param {Record<string, string>} [sourceFiles] source name → spec location, replacing the `url` the
 *   document gives (a portal config maps sources to its APIs)
 * @param {object} [registry] createRunSources(), shared by the files of a run
 * @returns {Promise<FlowTarget>}
 */
export async function loadTarget(location, sourceFiles = {}, registry) {
  const mcp = await import("@rapidoc/mcp");
  const target = { file: shown(location), location };
  if (!isUrl(location) && !fs.existsSync(location))
    return { ...target, error: `${target.file}: file not found` };
  let arazzo;
  let text;
  try {
    text = await readText(location);
    arazzo = mcp.parseArazzo(text);
  } catch (err) {
    return { ...target, error: `can't read ${target.file}: ${err.message}` };
  }
  target.lines = await arazzoLines(text);
  if (!Array.isArray(arazzo.workflows) || !arazzo.workflows.length)
    return { ...target, arazzo, error: `${target.file} has no workflows` };
  // The sources of every file of the run share one list (createRunSources), so a name means one
  // OpenAPI document in the report, the HAR and --server
  const sources = registry || mcp.createSourceRegistry();
  const io = await sourceIo();
  let names;
  let arazzoSources;
  try {
    names = await mcp.loadOpenApiSources(arazzo, location, sources, io, {
      prefix: fileStem(location),
      overrides: sourceFiles,
    });
    arazzoSources = await mcp.loadArazzoSources(arazzo, location, sources, io);
  } catch (err) {
    return { ...target, arazzo, error: sourceError(err).message };
  }
  const used = usedNames(names, arazzoSources);
  // A file whose workflows only call those of other files still needs their APIs
  if (!used.size)
    return { ...target, arazzo, error: `${target.file} names no OpenAPI source description` };
  return {
    ...target,
    arazzo,
    sourceNames: names,
    sources: [...used].map((name) => sources.sources.find((s) => s.name === name)),
    arazzoSources,
  };
}

/** A workflow path of validateArazzo ("workflows[2].steps[0].outputs.id") as its index and the rest. */
const WORKFLOW_PATH = /^workflows\[(\d+)\]\.?(.*)$/;

/**
 * A loaded target compiled for the runtime: the manifest, and why each workflow that can't run
 * can't (its id → the reasons as one text): what is wrong in the file (validateArazzo's errors
 * within that workflow) or, for a valid one, what the runtime does not run.
 * @param {FlowTarget} target from loadTarget, without `error`
 * @returns {Promise<{ manifest: object, problems: Map<string, string> }>}
 */
export async function compileTarget(target) {
  const mcp = await import("@rapidoc/mcp");
  const [first, ...rest] = target.sources;
  const cannotRun = new Map();
  // A source another file of the run took the name of goes by its name in the run
  const renamed = Object.entries(target.sourceNames || {}).some(([own, name]) => own !== name);
  const manifest = mcp.buildMcpManifest(first.spec, {
    arazzo: target.arazzo,
    arazzoSources: target.arazzoSources,
    sourceName: first.name,
    sources: Object.fromEntries(rest.map((s) => [s.name, s.spec])),
    ...(isUrl(first.location) && { specUrl: first.location }),
    sourceUrls: Object.fromEntries(
      rest.filter((s) => isUrl(s.location)).map((s) => [s.name, s.location]),
    ),
    includeOperations: false,
    ...(renamed && { sourceNames: target.sourceNames }),
    onProblem: (p) => {
      if (p.workflowId) cannotRun.set(p.workflowId, p.reasons.join("; "));
    },
  });
  const invalid = new Map();
  for (const p of mcp.validateArazzo(target.arazzo)) {
    // `runs`: a mistake in the file that the runner does not trip over
    const m = p.level === "error" && !p.runs && WORKFLOW_PATH.exec(p.path);
    const id = m && target.arazzo.workflows[Number(m[1])]?.workflowId;
    if (!id) continue;
    invalid.set(id, [...(invalid.get(id) || []), `${m[2] ? `${m[2]} ` : ""}${p.message}`]);
  }
  const problems = new Map(cannotRun);
  // The first few say enough to stop the run; `rapidoc validate` lists them all, with their lines
  for (const [id, messages] of invalid) {
    const more = messages.length - 3;
    problems.set(
      id,
      `${messages.slice(0, 3).join("; ")}${more > 0 ? `; and ${more} more (rapidoc validate ${target.file})` : ""}`,
    );
  }
  return { manifest, problems };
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
