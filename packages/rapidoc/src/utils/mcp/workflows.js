/**
 * Compiles the workflows of an Arazzo document into the manifest: one tool per workflow, and a
 * `workflows` entry whose steps name resolved operations (source, method, path), so the runtime
 * needs no Arazzo or OpenAPI document; an `x-operation` step's operation has its `url` (as written,
 * expressions filled in by the runtime) and no source or path instead. Each step's `security` holds its `x-security` entries (the
 * workflow's, then its own) with the scheme resolved. A step that calls another workflow of the same
 * document has `workflow` (its id) instead of an operation, and its parameters are that workflow's
 * inputs. A step that calls a workflow of another Arazzo document
 * (`$sourceDescriptions.<name>.<workflowId>`, `options.arazzoSources`) names it `<name>.<workflowId>`:
 * that document's workflows are compiled too, under that prefix, against its own OpenAPI sources,
 * and kept in `workflows` for calling, never as tools. A workflow that uses something the runtime
 * does not run (an action that goes to another workflow, a criterion other than simple, regex and
 * jsonpath, `$components` expressions), or that calls a workflow left out, is reported through
 * `onProblem` and left out.
 */
import { destructiveHintFor, sanitizeDescription, toSnakeCase } from "./common.js";
import { toJsonSchema } from "./schema.js";
import { resolveComponentRef } from "../arazzo/components.js";
import { resolveOperation } from "../arazzo/operations.js";
import { collectRefs, parseWorkflowRef } from "../arazzo/refs.js";
import { mergeActions, readActions, readCriteria } from "../arazzo/actions.js";
import { SECURITY_VALUES, securityKind, securityLabel, stepSecurity } from "../arazzo/security.js";
import {
  EXTERNAL_METHODS,
  isAbsoluteHttpUrl,
  isDynamicUrl,
  readExternalOperation,
} from "../arazzo/external.js";

const PARAM_LOCATIONS = new Set(["path", "query", "header", "cookie"]);
/**
 * Criteria from readCriteria the runtime evaluates: simple conditions as `{ condition }`, regex
 * and jsonpath ones with their `type` and `context` (a runtime expression); the rest reported.
 */
function criteria(read, where, problems) {
  const out = [];
  for (const c of read) {
    const p = `${where}[${c.index}]`;
    if (c.type === "simple") {
      out.push({ condition: c.condition });
      continue;
    }
    if (c.type !== "regex" && c.type !== "jsonpath") {
      problems.push(
        `${p}: criterion type ${c.type} is not supported, only simple, regex and jsonpath`,
      );
      continue;
    }
    if (!c.context) {
      problems.push(`${p}: a ${c.type} criterion needs a context`);
      continue;
    }
    if (c.type === "regex") {
      try {
        new RegExp(c.condition);
      } catch (err) {
        problems.push(`${p}: ${err.message}`);
        continue;
      }
    }
    out.push({ condition: c.condition, type: c.type, context: c.context });
  }
  return out;
}

/**
 * Actions from readActions as the runtime takes them: no goto or retry into another workflow, no
 * unknown step, retry limits defaulted (once, no wait).
 */
function actions(doc, list, kind, where, stepIds, problems) {
  const out = [];
  for (const a of readActions(doc, list, kind)) {
    const p = `${where}[${a.index}]`;
    if (a.workflowId) {
      problems.push(`${p}: ${a.type} to another workflow is not supported`);
      continue;
    }
    if (a.stepId && !stepIds.has(a.stepId)) {
      problems.push(`${p}: no step "${a.stepId}"`);
      continue;
    }
    const action = { name: a.name, type: a.type, criteria: criteria(a.criteria, p, problems) };
    if (a.stepId) action.stepId = a.stepId;
    if (a.type === "retry") {
      action.retryLimit = Number.isFinite(a.retryLimit) ? a.retryLimit : 1;
      action.retryAfter = Number.isFinite(a.retryAfter) ? a.retryAfter : 0;
    }
    out.push(action);
  }
  return out;
}

const workflowIdCache = new WeakMap();

/** The workflow ids of an Arazzo document. */
function workflowIdsOf(doc) {
  let ids = workflowIdCache.get(doc);
  if (!ids) {
    ids = new Set((doc?.workflows || []).map((w) => w?.workflowId).filter(Boolean));
    workflowIdCache.set(doc, ids);
  }
  return ids;
}

/** `$workflows.<id>` expressions must name a workflow of the same document. */
function unsupportedRefs(doc, value, where, problems) {
  for (const ref of collectRefs(value)) {
    if (ref.kind === "workflow" && !workflowIdsOf(doc).has(ref.workflowId)) {
      problems.push(`${where}: ${ref.expr} names no workflow of this document`);
    }
  }
}

/**
 * A step's `x-security` entries (the workflow's, then its own) as the runtime takes them:
 * `{ scheme: { type, scheme?, in?, name? }, values }`, a `schemeName` resolved against the
 * security schemes of the step's source. The values keep their expressions; the runtime fills
 * them in for each request.
 */
function compileSecurity(doc, workflow, step, op, schemes, where, problems) {
  const out = [];
  for (const e of stepSecurity(workflow, step)) {
    const p = `${e.inherited ? "x-security" : `${where}.x-security`}[${e.index}]`;
    if (Boolean(e.schemeName) === Boolean(e.scheme)) {
      problems.push(`${p}: needs exactly one of schemeName or scheme`);
      continue;
    }
    if (e.schemeName && !op.source) {
      problems.push(`${p}: schemeName can't be used with x-operation: define the scheme inline`);
      continue;
    }
    const scheme = e.scheme || schemes?.[op.source]?.[e.schemeName];
    if (!scheme) {
      problems.push(`${p}: no security scheme "${e.schemeName}" in ${op.source}`);
      continue;
    }
    const kind = securityKind(scheme);
    if (!kind) {
      problems.push(`${p}: ${securityLabel(scheme)} security is not supported`);
      continue;
    }
    if (kind === "apiKey" && (!scheme.name || !["header", "query", "cookie"].includes(scheme.in))) {
      problems.push(`${p}: an apiKey scheme needs a name and in: header, query or cookie`);
      continue;
    }
    const expected = kind === "bearer" ? ["token", "accessToken"] : SECURITY_VALUES[kind];
    const values = {};
    for (const key of expected) if (e.values[key] !== undefined) values[key] = e.values[key];
    if (!Object.keys(values).length) {
      problems.push(`${p}: values needs ${SECURITY_VALUES[kind].join(" and ")}`);
      continue;
    }
    unsupportedRefs(doc, values, p, problems);
    const compiled = { type: scheme.type };
    for (const key of ["scheme", "in", "name"]) if (scheme[key]) compiled[key] = scheme[key];
    out.push({ scheme: compiled, values });
  }
  return out;
}

/**
 * The manifest id of the workflow a step calls: a workflow of the same document (its id, behind the
 * document's prefix), or `$sourceDescriptions.<name>.<workflowId>` of an Arazzo source the caller
 * loaded (`<prefix><name>.<workflowId>`). Null, with the reason in `problems`, otherwise.
 */
function calledWorkflowId(doc, scope, id, where, problems) {
  const other = parseWorkflowRef(id);
  if (!other) {
    if (workflowIdsOf(doc).has(id)) return `${scope.prefix}${id}`;
    problems.push(`${where}: calls workflow "${id}", which is not in this document`);
    return null;
  }
  const { source: name, workflowId } = other;
  const imported = scope.imports?.[name];
  if (!imported) {
    const described = (doc?.sourceDescriptions || []).find((s) => s?.name === name);
    problems.push(
      described?.type === "arazzo"
        ? `${where}: calls ${id}, but the Arazzo source "${name}" was not loaded`
        : `${where}: calls ${id}, but "${name}" is not an Arazzo source description`,
    );
    return null;
  }
  if (!workflowIdsOf(imported.arazzo).has(workflowId)) {
    problems.push(`${where}: calls ${id}, which is not a workflow of the Arazzo source "${name}"`);
    return null;
  }
  return `${scope.prefix}${name}.${workflowId}`;
}

/** A step that calls another workflow: its parameters are that workflow's inputs. */
function compileWorkflowStep(doc, scope, step, workflow, stepIds, problems) {
  const where = `steps.${step.stepId}`;
  const id = calledWorkflowId(doc, scope, String(step.workflowId), where, problems);
  if (!id) return null;
  const parameters = [];
  for (const [i, raw] of (Array.isArray(step.parameters) ? step.parameters : []).entries()) {
    const p = resolveComponentRef(doc, raw, "parameters");
    if (!p?.name) continue;
    parameters.push({ name: p.name, value: p.value });
    unsupportedRefs(doc, p.value, `${where}.parameters[${i}]`, problems);
  }
  const outputs = {};
  for (const [name, expr] of Object.entries(step.outputs || {})) {
    outputs[name] = expr;
    unsupportedRefs(doc, expr, `${where}.outputs.${name}`, problems);
  }
  const act = (list, kind, at) => actions(doc, list, kind, `${where}.${at}`, stepIds, problems);
  return {
    stepId: step.stepId,
    description: step.description || "",
    workflow: id,
    parameters,
    successCriteria: criteria(
      readCriteria(step.successCriteria),
      `${where}.successCriteria`,
      problems,
    ),
    onSuccess: mergeActions(
      act(step.onSuccess, "successActions", "onSuccess"),
      workflow.successActions,
    ),
    onFailure: mergeActions(
      act(step.onFailure, "failureActions", "onFailure"),
      workflow.failureActions,
    ),
    outputs,
  };
}

function compileStep(doc, scope, step, workflow, sources, stepIds, problems, schemes) {
  const where = `steps.${step.stepId}`;
  if (step.workflowId) return compileWorkflowStep(doc, scope, step, workflow, stepIds, problems);
  const external = readExternalOperation(step);
  if (external) {
    if (!EXTERNAL_METHODS.includes(external.method)) {
      problems.push(`${where}.x-operation.method: "${external.method}" is not an HTTP method`);
      return null;
    }
    if (!isDynamicUrl(external.url) && !isAbsoluteHttpUrl(external.url)) {
      problems.push(`${where}.x-operation.url: must be an absolute http or https URL`);
      return null;
    }
    unsupportedRefs(doc, external.url, `${where}.x-operation.url`, problems);
  }
  // An x-operation step has no source: its operation is the URL and method it names
  const found = external
    ? { source: "", method: external.method, url: external.url }
    : resolveOperation(step, sources);
  // In another Arazzo document, its source names become the manifest's
  const op = found && scope.names ? { ...found, source: scope.names[found.source] } : found;
  if (!op) {
    if (step.channelPath) {
      problems.push(`${where}: AsyncAPI steps (channelPath) are not supported`);
      return null;
    }
    const ref = step.operationId || step.operationPath || "(no operation)";
    problems.push(
      `${where}: operation ${ref} was not found in ${[...sources.keys()].join(", ") || "any source"}`,
    );
    return null;
  }
  const params = [];
  const parameters = [];
  for (const [i, raw] of (Array.isArray(step.parameters) ? step.parameters : []).entries()) {
    const p = resolveComponentRef(doc, raw, "parameters");
    if (!p?.name) continue;
    if (!PARAM_LOCATIONS.has(p.in)) {
      problems.push(`${where}.parameters[${i}]: "in" must be path, query, header or cookie`);
      continue;
    }
    // x-allowReserved (Redocly Respect) on the step's parameter, else the operation's allowReserved
    const reserved =
      typeof p["x-allowReserved"] === "boolean"
        ? p["x-allowReserved"]
        : Boolean(op.allowReserved?.includes(p.name));
    if (op.url && p.in === "path" && !op.url.includes(`{${p.name}}`)) {
      problems.push(`${where}.parameters[${i}]: the x-operation URL has no {${p.name}}`);
      continue;
    }
    params.push(
      p.in === "query" && reserved
        ? { name: p.name, in: p.in, allowReserved: true }
        : { name: p.name, in: p.in },
    );
    parameters.push({ name: p.name, in: p.in, value: p.value });
    unsupportedRefs(doc, p.value, `${where}.parameters[${i}]`, problems);
  }
  let requestBody = null;
  if (step.requestBody && typeof step.requestBody === "object") {
    const contentType = step.requestBody.contentType || "application/json";
    requestBody = { contentType, payload: step.requestBody.payload ?? null };
    if (Array.isArray(step.requestBody.replacements)) {
      requestBody.replacements = step.requestBody.replacements
        .filter((r) => r && typeof r.target === "string")
        .map((r) => ({ target: r.target, value: r.value }));
    }
    params.push({ name: "body", in: "body", contentType });
    unsupportedRefs(doc, step.requestBody, `${where}.requestBody`, problems);
  }
  const onSuccess = actions(
    doc,
    step.onSuccess,
    "successActions",
    `${where}.onSuccess`,
    stepIds,
    problems,
  );
  const onFailure = actions(
    doc,
    step.onFailure,
    "failureActions",
    `${where}.onFailure`,
    stepIds,
    problems,
  );
  const outputs = {};
  for (const [name, expr] of Object.entries(step.outputs || {})) {
    outputs[name] = expr;
    unsupportedRefs(doc, expr, `${where}.outputs.${name}`, problems);
  }
  return {
    stepId: step.stepId,
    description: step.description || "",
    operation: {
      source: op.source,
      method: op.method.toUpperCase(),
      ...(op.url ? { url: op.url } : { path: op.path }),
      params,
      security: Array.isArray(op.security)
        ? op.security.filter((s) => s && typeof s === "object")
        : [],
    },
    parameters,
    requestBody,
    security: compileSecurity(doc, workflow.raw, step, op, schemes, where, problems),
    successCriteria: criteria(
      readCriteria(step.successCriteria),
      `${where}.successCriteria`,
      problems,
    ),
    onSuccess: mergeActions(onSuccess, workflow.successActions),
    onFailure: mergeActions(onFailure, workflow.failureActions),
    outputs,
  };
}

/**
 * One document's workflows as drafts (`{ id, imported, doc, wi, w, problems, steps, outputs }`),
 * then those of each Arazzo source it loaded, under `<prefix><name>.`. In such a source, a
 * step's source names are its own (`scope.names` maps them to the manifest's).
 */
function compileDocument(doc, scope, allSources, schemes, drafts) {
  if (scope.chain.has(doc)) return;
  const chain = new Set(scope.chain).add(doc);
  const sources = scope.names
    ? new Map(
        Object.entries(scope.names)
          .filter(([, name]) => allSources.has(name))
          .map(([local, name]) => [local, allSources.get(name)]),
      )
    : allSources;
  const list = Array.isArray(doc?.workflows) ? doc.workflows : [];
  for (const [wi, w] of list.entries()) {
    if (!w?.workflowId) continue;
    const problems = [];
    const stepsRaw = Array.isArray(w.steps) ? w.steps : [];
    const stepIds = new Set(stepsRaw.map((s) => s?.stepId).filter(Boolean));
    const shared = {
      raw: w,
      successActions: actions(
        doc,
        w.successActions,
        "successActions",
        "successActions",
        stepIds,
        problems,
      ),
      failureActions: actions(
        doc,
        w.failureActions,
        "failureActions",
        "failureActions",
        stepIds,
        problems,
      ),
    };
    const steps = stepsRaw
      .filter((s) => s?.stepId)
      .map((s) => compileStep(doc, scope, s, shared, sources, stepIds, problems, schemes))
      .filter(Boolean);
    if (!steps.length) problems.push("has no runnable step");
    const outputs = {};
    for (const [name, expr] of Object.entries(w.outputs || {})) {
      outputs[name] = expr;
      unsupportedRefs(doc, expr, `outputs.${name}`, problems);
    }
    // The runtime keeps one $workflows for the run, by manifest id: another document's own ids
    // would read the caller's
    if (scope.prefix && collectRefs(w).some((r) => r.kind === "workflow")) {
      problems.push("$workflows expressions are not supported in a workflow of another document");
    }
    const id = `${scope.prefix}${w.workflowId}`;
    drafts.push({ id, imported: Boolean(scope.prefix), doc, wi, w, problems, steps, outputs });
  }
  for (const [name, imported] of Object.entries(scope.imports || {})) {
    if (!imported?.arazzo) continue;
    compileDocument(
      imported.arazzo,
      {
        prefix: `${scope.prefix}${name}.`,
        names: imported.sourceNames || {},
        imports: imported.arazzoSources || {},
        chain,
      },
      allSources,
      schemes,
      drafts,
    );
  }
}

/**
 * @param {object} arazzo A parsed Arazzo document
 * @param {object} options
 * @param {Map<string, {byId: Map, byPath: Map}>} options.sources operation indexes by Arazzo
 *   source description name (`indexOperations` / `indexResolvedSpec`); a step resolves against
 *   them and its `operation.source` is the index's name
 * @param {(problem: { level: string, path: string, message: string, workflowId?: string, reasons?: string[] }) => void} [options.onProblem]
 *   called once per workflow that is left out, with every reason joined
 * @param {Record<string, Record<string, object>>} [options.schemes] the security schemes of each
 *   source by scheme id (the manifest's `sources.<name>.securitySchemes`), for `x-security`
 *   entries that name one
 * @param {Record<string, { arazzo: object, sourceNames: Record<string, string>, arazzoSources?: object }>} [options.arazzoSources]
 *   the Arazzo source descriptions loaded, by name: each document, the manifest name of each of
 *   its OpenAPI sources (the operation indexes in `options.sources` are by manifest name), and
 *   its own Arazzo sources, the same way
 * @param {Record<string, string>} [options.sourceNames] the document's own name for each of its
 *   OpenAPI sources → its name in `options.sources`, when a caller keeps them under other names
 *   (`rapidoc flow run`, where the files of a run share one list of sources)
 * @returns {{ tools: object[], workflows: Record<string, object> }} a tool is
 *   `{ name, description, inputSchema, annotations, workflow }`; a workflow is
 *   `{ workflowId, summary, description, inputs, steps, outputs }`
 */
export function compileWorkflows(arazzo, options = {}) {
  const sources = options.sources || new Map();
  // First every workflow on its own, those of loaded Arazzo sources included; then those that
  // call a workflow left out are left out too
  const drafts = [];
  compileDocument(
    arazzo,
    {
      prefix: "",
      names: options.sourceNames || null,
      imports: options.arazzoSources || {},
      chain: new Set(),
    },
    sources,
    options.schemes,
    drafts,
  );
  const runnable = (d) => !d.problems.length;
  const byId = new Map(drafts.map((d) => [d.id, d]));
  for (let changed = true; changed;) {
    changed = false;
    for (const d of drafts.filter(runnable)) {
      for (const step of d.steps) {
        const called = step.workflow && byId.get(step.workflow);
        if (called && !runnable(called)) {
          // Another document's workflow is reported only here, so say why
          d.problems.push(
            `steps.${step.stepId}: calls workflow "${step.workflow}", which can't run${called.imported ? `: ${called.problems.join("; ")}` : ""}`,
          );
          changed = true;
        }
      }
    }
  }
  // The methods a workflow sends, those of the workflows it calls included
  const methodsOf = (d, seen = new Set()) => {
    if (seen.has(d)) return [];
    seen.add(d);
    return d.steps.flatMap((s) =>
      s.workflow ? methodsOf(byId.get(s.workflow), seen) : [s.operation.method],
    );
  };

  const tools = [];
  const workflows = {};
  for (const d of drafts) {
    const { id, imported, doc, wi, w, problems } = d;
    // Another document's workflows run only when called: not reported, no tool
    if (imported) {
      if (!problems.length) workflows[id] = compiledWorkflow(d, doc);
      continue;
    }
    if (problems.length) {
      options.onProblem?.({
        level: "error",
        path: `workflows[${wi}]`,
        message: `workflow ${w.workflowId} is left out of the MCP export: ${problems.join("; ")}`,
        // The same as data, for a caller with wording of its own (`rapidoc flow run`, <rapi-flow>)
        workflowId: w.workflowId,
        reasons: problems,
      });
      continue;
    }
    const entry = compiledWorkflow(d, doc);
    const { inputs } = entry;
    const methods = methodsOf(d);
    tools.push({
      name: toSnakeCase(w.workflowId),
      description: sanitizeDescription(w.summary || w.description || w.workflowId),
      inputSchema: inputs,
      annotations: {
        readOnlyHint: methods.every((m) => m === "GET"),
        ...destructiveHintFor(methods),
        idempotentHint: false,
      },
      workflow: w.workflowId,
    });
    workflows[id] = entry;
  }
  return { tools, workflows };
}

/** A runnable draft as the manifest keeps it; `workflowId` is its manifest id. */
function compiledWorkflow({ id, w, steps, outputs }, doc) {
  const inputs = w.inputs ? toJsonSchema(w.inputs, doc) : { type: "object", properties: {} };
  if (!inputs.type) inputs.type = "object";
  if (!inputs.properties) inputs.properties = {};
  return {
    workflowId: id,
    summary: w.summary || "",
    description: w.description || "",
    inputs,
    steps,
    outputs,
  };
}
