import fs from "node:fs";
import path from "node:path";
import { closest } from "../lib/suggest.js";
import { bundleSpec, isUrl } from "./bundle.js";
import { displayPath } from "./report.js";

/*
 * rapidoc validate <arazzo file>: one Arazzo document checked on its own. @rapidoc/mcp's
 * validateArazzo (structure and runtime expressions, the checks <rapi-flow> and the portal build
 * run) with file:line:col for each problem, the specification's JSON Schema for the document's
 * version (arazzo-schema.js) for what those leave out, then each step's operation against the OpenAPI
 * (and, for its id and action, AsyncAPI) documents the source descriptions name, then what `rapidoc flow run` could not run (warnings).
 */

const YAML_KEY = /^["']?arazzo["']?\s*:/m;
const JSON_KEY = /^\s*\{\s*"arazzo"\s*:/;

/**
 * The text of `location` when it is an Arazzo document (a top-level `arazzo:`), else null. An
 * address is read only when its name says Arazzo, so an OpenAPI spec is not fetched twice.
 */
export async function readIfArazzo(location) {
  let text;
  if (isUrl(location)) {
    if (!/arazzo/i.test(location)) return null;
    const response = await fetch(location).catch(() => null);
    if (!response?.ok) return null;
    text = await response.text();
  } else {
    if (!/\.(ya?ml|json)$/i.test(location)) return null;
    text = fs.readFileSync(location, "utf8");
  }
  return YAML_KEY.test(text) || JSON_KEY.test(text) ? text : null;
}

/** `workflows[0].steps[1].outputs.id` as the keys to walk. */
function segmentsOf(pathText) {
  const out = [];
  for (const m of String(pathText).matchAll(/\[(\d+)\]|[^.[\]]+/g))
    out.push(m[1] === undefined ? m[0] : Number(m[1]));
  return out;
}

function sourceLocation(url, from) {
  if (isUrl(url)) return url;
  if (isUrl(from)) return new URL(url, from).href;
  return path.resolve(path.dirname(from), url);
}

async function readText(location) {
  if (!isUrl(location)) return fs.readFileSync(location, "utf8");
  const response = await fetch(location);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

/**
 * @param {string} location absolute path or address
 * @param {string} text its content
 * @param {{ remote?: boolean }} [options] remote: also read source descriptions at an address
 * @returns {Promise<object[]>} problems as validate/report.js takes them
 */
export async function checkArazzo(location, text, { remote = false } = {}) {
  const { LineCounter, parseDocument } = await import("yaml");
  const mcp = await import("@rapidoc/mcp");
  const counter = new LineCounter();
  const yamlDoc = parseDocument(text, { lineCounter: counter });
  if (yamlDoc.errors.length)
    return yamlDoc.errors.map((err) => ({
      severity: "error",
      rule: "syntax",
      message: err.message.split("\n")[0],
      location,
      ...(err.linePos?.[0] && { line: err.linePos[0].line, column: err.linePos[0].col }),
    }));
  const doc = yamlDoc.toJS();

  const problems = [];
  /** A problem at the deepest node of a path (as text, or its keys) the file has. */
  const add = (severity, rule, pathText, message) => {
    const segments = Array.isArray(pathText) ? pathText : segmentsOf(pathText);
    for (let k = segments.length; k >= 0; k--) {
      const node = k ? yamlDoc.getIn(segments.slice(0, k), true) : yamlDoc.contents;
      if (!node?.range) continue;
      const { line, col } = counter.linePos(node.range[0]);
      problems.push({ severity, rule, message, location, pointer: segments, line, column: col });
      return;
    }
    problems.push({ severity, rule, message, location, pointer: segments });
  };

  for (const p of mcp.validateArazzo(doc)) {
    // The path is not printed here as it is in the page: say which field
    const field = p.message === "is required" ? `"${segmentsOf(p.path).pop()}" ` : "";
    add(p.level === "warning" ? "warning" : "error", "arazzo", p.path, `${field}${p.message}`);
  }

  // The specification's schema, for what the checks above did not already say in their own words
  const { schemaProblems, SCHEMA_VERSIONS } = await import("./arazzo-schema.js");
  const schema = await schemaProblems(doc);
  const keyOf = (p) => p.pointer.join("/");
  const said = new Set(problems.filter((p) => p.severity === "error").map(keyOf));
  const fromSchema = schema.problems.filter((p) => !said.has(p.path.join("/")));
  // A warning the schema makes an error is said once, as the error
  const errors = new Set(fromSchema.map((p) => p.path.join("/")));
  for (let i = problems.length - 1; i >= 0; i--)
    if (errors.has(keyOf(problems[i]))) problems.splice(i, 1);
  for (const p of fromSchema) add("error", "arazzo", p.path, p.message);
  if (!schema.version && /^1\.\d+/.test(String(doc?.arazzo)))
    add(
      "warning",
      "arazzo",
      "arazzo",
      `checked without the specification's schema: this validates Arazzo ${SCHEMA_VERSIONS.join(" and ")}, and the document says ${doc.arazzo}`,
    );

  // The OpenAPI documents (as operation indexes) and Arazzo documents (their workflow ids) named
  const sources = new Map();
  const arazzoSources = new Map();
  // AsyncAPI documents (Arazzo 1.1): each operation's id and action, to check the steps' names
  const asyncSources = new Map();
  let complete = true;
  const descriptions = Array.isArray(doc?.sourceDescriptions) ? doc.sourceDescriptions : [];
  for (const [i, source] of descriptions.entries()) {
    if (!source?.name || typeof source.url !== "string") continue;
    const type = source.type || "openapi";
    const at = sourceLocation(source.url, location);
    const where = `sourceDescriptions[${i}].url`;
    if (type !== "openapi" && type !== "arazzo" && type !== "asyncapi") continue;
    if (isUrl(at) && !remote) {
      complete = false;
      add("warning", "ref", where, `source "${source.name}" not read (remote; use --remote)`);
      continue;
    }
    try {
      if (!isUrl(at) && !fs.existsSync(at)) throw new Error("file not found");
      if (type === "asyncapi") {
        asyncSources.set(source.name, asyncOperations(parseDocument(await readText(at)).toJS()));
      } else if (type === "openapi") {
        sources.set(source.name, mcp.indexOperations((await bundleSpec(at, { remote })).value));
      } else {
        const other = mcp.parseArazzo(await readText(at));
        arazzoSources.set(
          source.name,
          (other.workflows || []).map((w) => w?.workflowId).filter(Boolean),
        );
      }
    } catch (err) {
      complete = false;
      add(
        "error",
        "ref",
        where,
        `source "${source.name}": can't read ${displayPath(at)}: ${err.message.split("\n")[0]}`,
      );
    }
  }
  const allOpenApi = descriptions.every(
    (s) => !s?.name || (s.type || "openapi") !== "openapi" || sources.has(s.name),
  );

  (Array.isArray(doc?.workflows) ? doc.workflows : []).forEach((workflow, wi) => {
    (Array.isArray(workflow?.steps) ? workflow.steps : []).forEach((step, si) => {
      const at = `workflows[${wi}].steps[${si}]`;
      const called = typeof step?.workflowId === "string" && mcp.parseWorkflowRef(step.workflowId);
      if (called && arazzoSources.has(called.source)) {
        const ids = arazzoSources.get(called.source);
        if (!ids.includes(called.workflowId))
          add(
            "error",
            "operation",
            `${at}.workflowId`,
            `no workflow "${called.workflowId}" in the Arazzo source "${called.source}"${hint(called.workflowId, ids)}`,
          );
        return;
      }
      const ref = step?.operationId ?? step?.operationPath;
      if (typeof ref !== "string" || mcp.resolveOperation(step, sources)) return;
      const named = /\$sourceDescriptions\.([A-Za-z0-9_-]+)\./.exec(ref)?.[1];
      if (asyncSources.has(named) && step.operationId) {
        const operations = asyncSources.get(named);
        const id = ref.slice(ref.indexOf(named) + named.length + 1);
        const action = operations.get(id);
        if (!operations.has(id))
          add(
            "error",
            "operation",
            `${at}.operationId`,
            `no operation "${id}" in "${named}"${hint(id, [...operations.keys()])}`,
          );
        else if (action && step.action && step.action !== action)
          add(
            "error",
            "operation",
            `${at}.action`,
            `operation "${id}" of "${named}" is a ${action} operation`,
          );
        return;
      }
      // A source that was not read says nothing about its operations
      if (named ? !sources.has(named) : !allOpenApi || !sources.size) return;
      // (one not written as a source and a pointer is already reported)
      if (step.operationPath && !named) return;
      if (step.operationPath) {
        add(
          "error",
          "operation",
          `${at}.operationPath`,
          `names no operation of "${named}": write it as {$sourceDescriptions.${named}.url}#/paths/<path>/<method>`,
        );
        return;
      }
      const id = named ? ref.slice(ref.indexOf(named) + named.length + 1) : ref;
      const within = named ? [named] : [...sources.keys()];
      const known = within.flatMap((name) => [...sources.get(name).byId.keys()]);
      add(
        "error",
        "operation",
        `${at}.operationId`,
        `no operation "${id}" in ${within.map((n) => `"${n}"`).join(", ")}${hint(id, known)}`,
      );
    });
  });

  // What is valid Arazzo but `rapidoc flow run` does not run yet: only for a file with no errors,
  // where the reasons are not the errors again
  if (complete && sources.size && !problems.some((p) => p.severity === "error")) {
    const { compileTarget, loadTarget } = await import("../flow/load.js");
    const target = await loadTarget(location);
    if (!target.error) {
      const { problems: cannotRun } = await compileTarget(target).catch(() => ({ problems: [] }));
      for (const [workflowId, reasons] of cannotRun) {
        const wi = doc.workflows.findIndex((w) => w?.workflowId === workflowId);
        add(
          "warning",
          "runner",
          `workflows[${wi}]`,
          `rapidoc flow run can't run "${workflowId}": ${reasons}`,
        );
      }
    }
  }
  // In the file's order, whichever check found them
  return problems.sort(
    (a, b) => (a.line ?? 0) - (b.line ?? 0) || (a.column ?? 0) - (b.column ?? 0),
  );
}

/** An AsyncAPI document's operations: id → action ("send", "receive"; unknown before AsyncAPI 3). */
function asyncOperations(doc) {
  const operations = new Map();
  if (doc?.operations && typeof doc.operations === "object") {
    for (const [id, op] of Object.entries(doc.operations)) operations.set(id, op?.action || null);
  }
  // AsyncAPI 2: publish and subscribe of each channel
  for (const channel of Object.values(doc?.channels || {})) {
    for (const key of ["publish", "subscribe"]) {
      const id = channel?.[key]?.operationId;
      if (typeof id === "string") operations.set(id, null);
    }
  }
  return operations;
}

function hint(word, names) {
  const close = closest(word, names);
  return close ? `: did you mean "${close}"?` : "";
}
