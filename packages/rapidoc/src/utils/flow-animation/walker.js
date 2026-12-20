/**
 * The path walker of `<rapi-flow>`'s animation: turns a workflow's graph (buildFlowGraph) and the
 * `animate` value into an animation path, the list of moves the playback engine plays. Headless and
 * deterministic: the same graph and value always give the same path. It makes no request and
 * never reads `x-mock-server-status-code`, which belongs to real runs.
 *
 * Its rules for choosing actions are those of runWorkflow (utils/mcp/workflow-runtime.js), with
 * one difference: a condition it can't decide (it reads the response body, a header, ...) counts
 * as met in success criteria and as not met in action criteria.
 */
import { evaluateCondition } from "../mcp/workflow-runtime.js";
import { parseStatusCodes, pickStatusCode } from "../status-codes.js";

const MODES = new Set(["happy", "tour", "report"]);

/**
 * The `animate` value: a mode, or a scenario (`pay:503,200; ship:409`, `pay:bigOrder`).
 * @returns {{ mode: string, scenario: Map<string, string>, warnings: string[] }} `mode` is `happy`,
 *   `tour`, `report` or `scenario`; an empty value or an unknown word is `happy`, with a warning
 *   for the unknown word. Each scenario entry is the step id and the text after its colon.
 */
export function parseAnimateValue(value) {
  const text = String(value ?? "").trim();
  const scenario = new Map();
  const warnings = [];
  if (!text.includes(":")) {
    const word = text.toLowerCase();
    if (word && !MODES.has(word) && word !== "true") {
      warnings.push(`animate="${text}" is not a mode or a scenario: playing "happy"`);
    }
    return { mode: MODES.has(word) ? word : "happy", scenario, warnings };
  }
  for (const entry of text.split(";")) {
    const at = entry.indexOf(":");
    const stepId = entry.slice(0, at).trim();
    const rest = entry.slice(at + 1).trim();
    if (at < 0 || !stepId || !rest) {
      if (entry.trim())
        warnings.push(`animate: "${entry.trim()}" is not "step:statuses" or "step:action"`);
      continue;
    }
    scenario.set(stepId, rest);
  }
  return { mode: "scenario", scenario, warnings };
}

// ---- Conditions: what can be decided from the status code alone ----

/** Splits at `sep` (`||` or `&&`) outside parentheses and quotes. */
function splitTop(text, sep) {
  const parts = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (c === "'" || c === '"') quote = c;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (depth === 0 && text.startsWith(sep, i)) {
      parts.push(text.slice(start, i));
      start = i + sep.length;
      i += sep.length - 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** True when the only runtime expression a condition reads is `$statusCode`. */
function readsOnlyStatus(text) {
  const exprs = text.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, "").match(/\$[^\s()&|=!<>]+/g);
  return Boolean(exprs) && exprs.every((e) => e === "$statusCode");
}

/**
 * Whether one criterion is met at `status`. Parts split at the top-level `||` and `&&`; a part
 * that reads only `$statusCode` is evaluated, any other counts as `unclear` (true or false).
 */
function criterionMet(criterion, status, unclear) {
  const ctx = { response: { status } };
  const type = criterion.type || "simple";
  if (type === "regex" && String(criterion.context).trim() === "$statusCode") {
    try {
      return new RegExp(criterion.condition).test(String(status));
    } catch {
      return unclear;
    }
  }
  if (type !== "simple") return unclear;
  return splitTop(criterion.condition, "||").some((group) =>
    splitTop(group, "&&").every((part) => {
      if (!readsOnlyStatus(part)) return unclear;
      try {
        return evaluateCondition(part, ctx);
      } catch {
        return unclear;
      }
    }),
  );
}

const allMet = (criteria, status, unclear) =>
  criteria.every((c) => criterionMet(c, status, unclear));

/** A step passes when its success criteria are met; with none, on a 2xx. Unclear counts as met. */
function stepPasses(step, status) {
  if (!step.criteria.length) return status >= 200 && status < 300;
  return allMet(step.criteria, status, true);
}

/** The status codes a list of criteria names (`$statusCode == 503` gives 503). */
function codesIn(criteria) {
  const codes = criteria.flatMap((c) => String(c.condition).match(/\b[1-5]\d\d\b/g) || []);
  return [...new Set(codes.map(Number))];
}

/**
 * A step's default status: the first 2xx its operation documents, or that its criteria name, that
 * meets its success criteria; 200 when none does.
 */
function defaultStatus(step, documented) {
  const twoXX = (codes) => codes.filter((c) => c >= 200 && c < 300);
  const candidates = [...twoXX(documented), ...twoXX(codesIn(step.criteria)), 200];
  return candidates.find((c) => stepPasses(step, c)) ?? candidates[0];
}

/**
 * The status that makes an action run (a scenario naming it): one its criteria name, else a
 * documented one, else 500 for a failure action and the default status for a success one.
 */
function statusForAction(step, action, documented) {
  const passes = action.outcome === "success";
  const candidates = [...codesIn(action.criteria), ...documented, passes ? 200 : 500];
  const fits = (c) => stepPasses(step, c) === passes && allMet(action.criteria, c, true);
  return candidates.find(fits) ?? (passes ? defaultStatus(step, documented) : 500);
}

/** The status codes an OpenAPI operation documents, as numbers (`2XX` reads as 200). */
function documentedCodes(responses) {
  return (responses || [])
    .map((code) =>
      String(code)
        .toUpperCase()
        .replace(/^(\d)XX$/, "$100"),
    )
    .map(Number)
    .filter((n) => n >= 100 && n < 600);
}

// ---- The walk ----

/**
 * The actions of a step that draw a line, in the order svg.js draws them (success, then failure;
 * shadowed ones left out): `.rf-goto[data-from-step]` paths come in this order.
 */
function lineIndexOf(step, stepIds, action) {
  const draws = (a) =>
    a.type === "goto"
      ? a.stepId && stepIds.has(a.stepId)
      : a.type === "retry"
        ? !a.stepId || stepIds.has(a.stepId)
        : false;
  const lines = ["success", "failure"].flatMap((o) =>
    step.actions.filter((a) => a.outcome === o && !a.shadowed && draws(a)),
  );
  return lines.indexOf(action);
}

const MAX_DEPTH = 8;

/**
 * Walks one workflow.
 *
 * @param {object} graph from buildFlowGraph
 * @param {string} value the `animate` attribute's value
 * @param {object} [options]
 * @param {(step: object) => string[]} [options.responses] the status codes a step's operation
 *   documents (`["200", "404"]`), for its default status; none known gives 200
 * @param {(workflowId: string) => object|null} [options.graphOf] the graph of a workflow a step
 *   calls, to decide that step's outcome; without it a workflow step passes
 * @returns {{ workflowId: string, mode: string, moves: object[], warnings: string[] }} Moves are
 *   `{ kind: "step", stepId, attempt, status, outcome: "passed"|"failed", retry }` (a box runs;
 *   `retry` counts the retries of one action that led here), `{ kind: "line", from, to, line }`
 *   (the dot travels: `line` is "seq" for the next-step arrow, or the index of the action's line
 *   among the step's action lines), and last `{ kind: "end", outcome, loopsBackTo, workflow }`:
 *   `outcome` is "passed", "failed" or "loop" (the walk came back to a state it had been in, so
 *   it stopped: `loopsBackTo` is the step it went back to), `workflow` the workflow a goto went to.
 */
export function buildAnimationPath(graph, value, options = {}) {
  const parsed = parseAnimateValue(value);
  // Phase 1 plays `tour` and `report` as `happy`
  if (parsed.mode === "tour" || parsed.mode === "report") {
    parsed.warnings.push(`animate="${parsed.mode}" is not supported yet: playing "happy"`);
  }
  const result = walk(graph, parsed.scenario, options, parsed.warnings, 0);
  return {
    workflowId: graph?.workflowId || "",
    mode: parsed.mode,
    ...result,
    warnings: parsed.warnings,
  };
}

function walk(graph, scenario, options, warnings, depth) {
  const steps = graph?.steps || [];
  const moves = [];
  if (!steps.length) return { moves: [{ kind: "end", outcome: "passed" }] };
  const stepIds = new Set(steps.map((s) => s.stepId));
  const indexOf = (id) => steps.findIndex((s) => s.stepId === id);

  // The scenario, checked once: a status list, or one of the step's actions
  const forced = new Map();
  for (const [stepId, text] of scenario) {
    const step = steps.find((s) => s.stepId === stepId);
    if (!step) {
      warnings.push(`animate: workflow ${graph.workflowId} has no step "${stepId}"`);
      continue;
    }
    const action = step.actions.find((a) => a.name && a.name === text && !a.shadowed);
    if (action) {
      forced.set(stepId, { action });
      continue;
    }
    const { strategy, codes } = parseStatusCodes(text);
    if (strategy === "random") {
      warnings.push(`animate: ${stepId}:${text} picks at random; scenarios use fixed status lists`);
    } else if (codes.length && codes.every((c) => /^[1-5]\d\d$/.test(c))) {
      forced.set(stepId, { statuses: text });
    } else {
      warnings.push(`animate: step ${stepId} has no action "${text}", and it is not a status list`);
    }
  }

  const attempts = new Map();
  const retries = new Map();
  const seen = new Set();
  let index = 0;
  let retryRun = 0;
  for (;;) {
    if (index >= steps.length) {
      moves.push({ kind: "line", from: steps.at(-1).stepId, to: "outputs", line: "seq" });
      moves.push({ kind: "end", outcome: "passed" });
      break;
    }
    const step = steps[index];
    // A state seen before: everything from here repeats, so the path stops after the jump back
    // (where each step is in its status list, and the retries counted so far)
    const state = `${index}|${steps.map((s) => {
      const list = forced.get(s.stepId)?.statuses;
      return list ? (attempts.get(s.stepId) || 0) % parseStatusCodes(list).codes.length : 0;
    })}|${[...retries]}`;
    if (seen.has(state)) {
      moves.push({ kind: "end", outcome: "loop", loopsBackTo: step.stepId });
      break;
    }
    seen.add(state);

    const attempt = (attempts.get(step.stepId) || 0) + 1;
    attempts.set(step.stepId, attempt);
    const documented = documentedCodes(options.responses?.(step));
    const entry = forced.get(step.stepId);
    let status;
    let passed;
    if (entry?.action) {
      status = step.kind === "workflow" ? "" : statusForAction(step, entry.action, documented);
      passed = entry.action.outcome === "success";
    } else if (entry?.statuses) {
      status = Number(pickStatusCode(entry.statuses, attempt - 1));
      passed = stepPasses(step, status);
    } else if (step.kind === "workflow") {
      status = "";
      passed = calledOutcome(step, options, warnings, depth) !== "failed";
    } else {
      status = defaultStatus(step, documented);
      passed = stepPasses(step, status);
    }
    moves.push({
      kind: "step",
      stepId: step.stepId,
      attempt,
      status,
      outcome: passed ? "passed" : "failed",
      retry: retryRun,
    });
    retryRun = 0;

    const outcome = passed ? "success" : "failure";
    const candidates = step.actions.filter((a) => a.outcome === outcome && !a.shadowed);
    const action = entry?.action
      ? entry.action
      : candidates.find((a) => allMet(a.criteria, Number(status) || 0, false));
    const line = (to, which) => moves.push({ kind: "line", from: step.stepId, to, line: which });

    if (!action || (passed && action.type === "retry")) {
      if (!passed) {
        moves.push({ kind: "end", outcome: "failed" });
        break;
      }
      if (index + 1 < steps.length) line(steps[index + 1].stepId, "seq");
      index++;
      continue;
    }
    if (action.type === "end") {
      moves.push({ kind: "end", outcome: passed ? "passed" : "failed" });
      break;
    }
    if (action.type === "goto") {
      if (action.workflowId || !stepIds.has(action.stepId)) {
        moves.push({
          kind: "end",
          outcome: passed ? "passed" : "failed",
          workflow: action.workflowId || action.stepId,
        });
        break;
      }
      line(action.stepId, lineIndexOf(step, stepIds, action));
      index = indexOf(action.stepId);
      continue;
    }
    // retry
    const key = `${step.stepId}:${action.name}`;
    const tried = (retries.get(key) || 0) + 1;
    retries.set(key, tried);
    if (tried > (action.retryLimit ?? 1)) {
      moves.push({ kind: "end", outcome: "failed" });
      break;
    }
    const target = action.stepId || step.stepId;
    line(target, lineIndexOf(step, stepIds, action));
    index = indexOf(target);
    retryRun = tried;
  }
  return { moves };
}

/** The outcome of the workflow a step calls, walked with no scenario: "passed" or "failed". */
function calledOutcome(step, options, warnings, depth) {
  const called = depth < MAX_DEPTH ? options.graphOf?.(step.workflowId) : null;
  if (!called) return "passed";
  const { moves } = walk(called, new Map(), options, warnings, depth + 1);
  return moves.at(-1)?.outcome === "failed" ? "failed" : "passed";
}
