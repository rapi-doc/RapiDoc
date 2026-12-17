/**
 * Checks the runtime expressions of an Arazzo document: that each is written as the specification
 * has it (`$steps.<id>.outputs.<name>`, not `.output.`), and that the step, output, input,
 * workflow, source description or component it names exists.
 */
import { resolveComponentRef } from "./components.js";

const ROOTS = [
  "url",
  "method",
  "statusCode",
  "request",
  "response",
  "inputs",
  "outputs",
  "steps",
  "workflows",
  "sourceDescriptions",
  "components",
];
// Arazzo 1.1
const ROOTS_1_1 = ["message", "self"];
const HTTP_PARTS = ["header", "query", "path", "body"];
const MESSAGE_PARTS = { request: HTTP_PARTS, response: HTTP_PARTS, message: ["header", "payload"] };
const COMPONENT_KINDS = ["inputs", "parameters", "successActions", "failureActions"];

// `$name`, its dotted segments, and a `#/json/pointer`; ends at whitespace or an operator
const EXPRESSION =
  /\$([A-Za-z][A-Za-z0-9_]*)((?:\.[^\s.#{}()[\]'"=!<>&|,]+)*)(#[^\s{}'"=!<>&|,)]*)?/g;

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row[j];
      row[j] = next;
    }
  }
  return row[b.length];
}

/** The name of `names` a mistyped `word` most likely means, or "". */
export function closest(word, names) {
  const lower = String(word).toLowerCase();
  let best = "";
  let bestDistance = Infinity;
  for (const name of names) {
    const d = distance(lower, String(name).toLowerCase());
    if (d < bestDistance) [best, bestDistance] = [name, d];
  }
  return bestDistance <= (lower.length >= 5 ? 2 : 1) ? best : "";
}

const meant = (word, names, prefix = "") => {
  const hit = closest(word, names);
  return hit ? `: did you mean "${prefix}${hit}"?` : "";
};

/** Every string inside a JSON value, with its path. */
function strings(value, path, out = []) {
  if (typeof value === "string") out.push({ text: value, path });
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${path}[${i}]`, out));
  else if (value && typeof value === "object")
    for (const [key, v] of Object.entries(value)) strings(v, `${path}.${key}`, out);
  return out;
}

/** The input names a workflow declares, or null when its schema leaves the names open. */
function declaredInputs(doc, workflow) {
  let schema = workflow?.inputs;
  const ref =
    typeof schema?.$ref === "string" && schema.$ref.match(/^#\/components\/inputs\/(.+)$/);
  if (ref) schema = doc?.components?.inputs?.[ref[1]];
  if (!schema || typeof schema !== "object" || schema.$ref) return null;
  if (!schema.properties || typeof schema.properties !== "object") return null;
  if (schema.allOf || schema.anyOf || schema.oneOf || schema.patternProperties) return null;
  if (schema.additionalProperties) return null;
  return Object.keys(schema.properties);
}

/**
 * @param {object} doc a parsed Arazzo document
 * @returns {{ level: 'error'|'warning', path: string, message: string }[]}
 */
export function expressionProblems(doc) {
  const problems = [];
  const minor = Number(String(doc?.arazzo || "").match(/^1\.(\d+)/)?.[1] || 0);
  const roots = minor >= 1 ? [...ROOTS, ...ROOTS_1_1] : ROOTS;
  const workflows = (Array.isArray(doc?.workflows) ? doc.workflows : []).filter(Boolean);
  const workflowsById = new Map(workflows.map((w) => [w.workflowId, w]));
  const sourceNames = (Array.isArray(doc?.sourceDescriptions) ? doc.sourceDescriptions : [])
    .map((s) => s?.name)
    .filter(Boolean);
  const outputsOf = (owner) =>
    owner?.outputs && typeof owner.outputs === "object" ? Object.keys(owner.outputs) : [];

  /** One expression of `text`, in the workflow `scope`. */
  function checkOne(expr, root, segs, scope, path, lenient) {
    const add = (message, level = "error") => problems.push({ level, path, message });
    if (!roots.includes(root)) {
      if (ROOTS_1_1.includes(root)) return add(`"$${root}" is an Arazzo 1.1 expression`);
      // Text sent as it is may hold a `$` of its own ("$USD"): only what looks like a typo
      const hint = meant(root, roots, "$");
      if (lenient && !hint) return undefined;
      return add(`unknown expression "${expr}"${hint}`, lenient ? "warning" : "error");
    }
    const [a, b, c] = segs;
    switch (root) {
      case "statusCode":
      case "url":
      case "method":
        if (segs.length) add(`"${expr}": nothing comes after $${root}`);
        break;
      case "request":
      case "response":
      case "message": {
        const parts = MESSAGE_PARTS[root];
        if (a === "headers") {
          add(`"${expr}": the specification writes $${root}.header.<name>`, "warning");
        } else if (!parts.includes(a)) {
          add(
            `"${expr}": after $${root} comes ${parts.join(", ").replace(/, ([^,]+)$/, " or $1")}${a ? meant(a, parts) : ""}`,
          );
        } else if (!b && a !== "body" && a !== "payload") {
          add(`"${expr}": $${root}.${a} needs a name`);
        }
        break;
      }
      case "inputs": {
        if (!a) return add(`"${expr}": $inputs needs a name`);
        const names = scope.inputs;
        if (names && !names.includes(a))
          add(`"${expr}": workflow "${scope.id}" has no input "${a}"${meant(a, names)}`);
        break;
      }
      case "outputs":
        if (!a) add(`"${expr}": $outputs needs a name`);
        break;
      case "steps": {
        if (!a) return add(`"${expr}": $steps needs a step id`);
        const step = scope.steps.get(a);
        if (!step) return add(`refers to unknown step "${a}"${meant(a, [...scope.steps.keys()])}`);
        if (b !== "outputs")
          return add(`"${expr}": after the step id comes "outputs" ($steps.${a}.outputs.<name>)`);
        if (!c) return add(`"${expr}": needs the output's name ($steps.${a}.outputs.<name>)`);
        const names = outputsOf(step);
        if (!names.includes(c))
          add(`"${expr}": step "${a}" has no output "${c}"${meant(c, names)}`);
        break;
      }
      case "workflows": {
        if (!a) return add(`"${expr}": $workflows needs a workflow id`);
        const workflow = workflowsById.get(a);
        if (!workflow)
          return add(`"${expr}": no workflow "${a}"${meant(a, [...workflowsById.keys()])}`);
        if (b !== "outputs" && b !== "inputs")
          return add(`"${expr}": after the workflow id comes "inputs" or "outputs"`);
        if (!c) return add(`"${expr}": needs a name after ${b}`);
        const names = b === "outputs" ? outputsOf(workflow) : declaredInputs(doc, workflow);
        if (names && !names.includes(c))
          add(`"${expr}": workflow "${a}" has no ${b.slice(0, -1)} "${c}"${meant(c, names)}`);
        break;
      }
      case "sourceDescriptions":
        if (!a) add(`"${expr}": $sourceDescriptions needs a name`);
        else if (!sourceNames.includes(a))
          add(`"${expr}": no source description "${a}"${meant(a, sourceNames)}`);
        break;
      case "components": {
        if (!COMPONENT_KINDS.includes(a))
          return add(
            `"${expr}": after $components comes inputs, parameters, successActions or failureActions`,
          );
        // A component's name may hold dots
        const name = segs.slice(1).join(".");
        if (!name) return add(`"${expr}": needs the component's name`);
        const names = Object.keys(doc?.components?.[a] || {});
        if (!names.includes(name))
          add(`"${expr}": no ${a} component "${name}"${meant(name, names)}`);
        break;
      }
      // no default: every root is listed
    }
    return undefined;
  }

  /**
   * Every expression in the strings of `value`. `mode` says how much of the text is expressions:
   * "expression" (a condition, a context, an output: every `$name` is one), "value" (a value
   * sent: one at the start or as `{$name}`; a `$` elsewhere may be the text's own) or "text" (a
   * payload or a credential, sent as written).
   */
  function check(value, path, scope, mode = "expression") {
    for (const { text, path: at } of strings(value, path)) {
      const seen = new Set();
      for (const m of text.matchAll(EXPRESSION)) {
        if (seen.has(m[0])) continue;
        seen.add(m[0]);
        const segs = m[2] ? m[2].slice(1).split(".") : [];
        const placed = m.index === 0 || text[m.index - 1] === "{";
        const lenient = mode === "text" || (mode === "value" && !placed);
        checkOne(m[0], m[1], segs, scope, at, lenient);
      }
    }
  }

  function checkCriteria(list, path, scope) {
    if (!Array.isArray(list)) return;
    list.forEach((criterion, i) => {
      if (!criterion || typeof criterion !== "object") return;
      const p = `${path}[${i}]`;
      check(criterion.context, `${p}.context`, scope);
      const type = typeof criterion.type === "object" ? criterion.type?.type : criterion.type;
      // A regex or a JSONPath or XPath query is not an expression: `$.items`, `^\d+$`
      if (!type || type === "simple") check(criterion.condition, `${p}.condition`, scope);
    });
  }

  function checkActions(list, kind, path, scope) {
    if (!Array.isArray(list)) return;
    list.forEach((raw, i) => {
      const action = resolveComponentRef(doc, raw, kind);
      if (!action) return;
      checkCriteria(action.criteria, `${path}[${i}].criteria`, scope);
      if (typeof action.workflowId === "string" && action.workflowId.startsWith("$"))
        check(action.workflowId, `${path}[${i}].workflowId`, scope);
    });
  }

  const parameterValues = (list) =>
    (Array.isArray(list) ? list : []).map((raw) =>
      raw && typeof raw === "object"
        ? resolveComponentRef(doc, raw, "parameters")?.value
        : undefined,
    );

  (Array.isArray(doc?.workflows) ? doc.workflows : []).forEach((w, wi) => {
    if (!w || typeof w !== "object") return;
    const wp = `workflows[${wi}]`;
    const steps = (Array.isArray(w.steps) ? w.steps : []).filter(Boolean);
    const scope = {
      id: w.workflowId,
      inputs: declaredInputs(doc, w),
      steps: new Map(steps.filter((s) => s.stepId).map((s) => [s.stepId, s])),
    };
    check(w.outputs, `${wp}.outputs`, scope);
    check(w.dependsOn, `${wp}.dependsOn`, scope);
    parameterValues(w.parameters).forEach((v, i) =>
      check(v, `${wp}.parameters[${i}].value`, scope, "value"),
    );
    checkActions(w.successActions, "successActions", `${wp}.successActions`, scope);
    checkActions(w.failureActions, "failureActions", `${wp}.failureActions`, scope);
    check(w["x-security"], `${wp}.x-security`, scope, "text");

    (Array.isArray(w.steps) ? w.steps : []).forEach((s, si) => {
      if (!s || typeof s !== "object") return;
      const sp = `${wp}.steps[${si}]`;
      parameterValues(s.parameters).forEach((v, i) =>
        check(v, `${sp}.parameters[${i}].value`, scope, "value"),
      );
      check(s.requestBody?.payload, `${sp}.requestBody.payload`, scope, "text");
      (Array.isArray(s.requestBody?.replacements) ? s.requestBody.replacements : []).forEach(
        (r, i) => check(r?.value, `${sp}.requestBody.replacements[${i}].value`, scope, "value"),
      );
      checkCriteria(s.successCriteria, `${sp}.successCriteria`, scope);
      checkActions(s.onSuccess, "successActions", `${sp}.onSuccess`, scope);
      checkActions(s.onFailure, "failureActions", `${sp}.onFailure`, scope);
      check(s.outputs, `${sp}.outputs`, scope);
      check(s["x-security"], `${sp}.x-security`, scope, "text");
      check(s["x-operation"], `${sp}.x-operation`, scope, "value");
      if (typeof s.workflowId === "string" && s.workflowId.startsWith("$"))
        check(s.workflowId, `${sp}.workflowId`, scope);
      if (typeof s.operationId === "string" && s.operationId.startsWith("$"))
        check(s.operationId, `${sp}.operationId`, scope);
      if (typeof s.operationPath === "string") check(s.operationPath, `${sp}.operationPath`, scope);
    });
  });
  return problems;
}
