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
import { describeAction } from "../arazzo/svg.js";
import { pathFromRun } from "./report.js";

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
 * A step's default status: the first status that meets its success criteria, of the 2xx its
 * operation documents or its criteria name, 200, then the other codes its criteria name (a step
 * that expects a 404 or a 302) and its operation documents. When none does, the first of them.
 */
function defaultStatus(step, documented) {
  const ok = (c) => c >= 200 && c < 300;
  const named = codesIn(step.criteria);
  const candidates = [
    ...documented.filter(ok),
    ...named.filter(ok),
    200,
    ...named.filter((c) => !ok(c)),
    ...documented.filter((c) => !ok(c)),
  ];
  return candidates.find((c) => stepPasses(step, c)) ?? candidates[0];
}

/**
 * A status that makes an action run, or null when none can: the step passes (a success action) or
 * fails (a failure action) at it, the action's criteria are met, and no action listed before it
 * for the same outcome is met by the status alone. Tried in turn: the codes its criteria name,
 * the documented ones (non-2xx first for a failure action), then 200, or 500 and 400. Unclear condition
 * parts count as met for this action (they are switches: this is the branch being shown).
 */
function statusForAction(step, action, documented) {
  const passes = action.outcome === "success";
  const ok = (c) => c >= 200 && c < 300;
  const named = codesIn(action.criteria);
  const candidates = passes
    ? [...named, ...documented.filter(ok), ...documented.filter((c) => !ok(c)), 200]
    : [...named, ...documented.filter((c) => !ok(c)), 500, 400, ...documented.filter(ok)];
  const canPass = (c) => (step.criteria.length ? allMet(step.criteria, c, true) : ok(c));
  const canFail = (c) => (step.criteria.length ? !allMet(step.criteria, c, false) : !ok(c));
  const before = step.actions
    .slice(0, step.actions.indexOf(action))
    .filter((b) => b.outcome === action.outcome && !b.shadowed);
  const fits = (c) =>
    (passes ? canPass(c) : canFail(c)) &&
    allMet(action.criteria, c, true) &&
    !before.some((b) => allMet(b.criteria, c, false));
  return candidates.find(fits) ?? null;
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
export function lineIndexOf(step, stepIds, action) {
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
/** The retries of one action a path plays: a larger retryLimit runs out after this many */
export const MAX_RETRIES_SHOWN = 10;

/**
 * The animation path of one workflow.
 *
 * @param {object} graph from buildFlowGraph
 * @param {string} value the `animate` attribute's value
 * @param {object} [options]
 * @param {(step: object) => string[]} [options.responses] the status codes a step's operation
 *   documents (`["200", "404"]`), for its default status; none known gives 200
 * @param {(workflowId: string) => object|null} [options.graphOf] the graph of a workflow a step
 *   calls, to decide that step's outcome; without it a workflow step passes
 * @param {object|null} [options.run] for `report`: the recorded run of this workflow (a run of
 *   readRunReport); without one, `report` has no variant to play
 * @returns {{ workflowId: string, mode: string,
 *   variants: { label: string, caption: string, moves: object[] }[], moves: object[],
 *   warnings: string[] }} `variants` are played in turn: one (caption "") for `happy`, a scenario
 *   and `report` (none for `report` without a run), the default path then one per branch for
 *   `tour`, each with a caption; `label` is the variant's short name ("Happy path", "Scenario",
 *   "Recorded run"; in a tour "Retry · recovers", "Goto · pickAnother"...);
 *   `moves` are the first variant's. Moves are
 *   `{ kind: "step", stepId, attempt, status, outcome: "passed"|"failed", retry }` (a box runs;
 *   `retry` counts the retries of one action that led here), `{ kind: "line", from, to, line }`
 *   (the dot travels: `line` is "seq" for the next-step arrow, or the index of the action's line
 *   among the step's action lines), and last `{ kind: "end", outcome, loopsBackTo, workflow }`:
 *   `outcome` is "passed", "failed" or "loop" (the walk came back to a state it had been in, so
 *   it stopped: `loopsBackTo` is the step it went back to), `workflow` the workflow a goto went to.
 */
export function buildAnimationPath(graph, value, given = {}) {
  // The outcome of each workflow a step calls, walked once for this path
  const options = { ...given, outcomes: new Map() };
  const parsed = parseAnimateValue(value);
  const { warnings } = parsed;
  let variants;
  if (parsed.mode === "report") {
    // The recorded run, as it happened; none (no report, or no run of this workflow): nothing
    const moves = pathFromRun(graph, options.run);
    variants = moves ? [{ label: "Recorded run", caption: "", moves }] : [];
  } else if (parsed.mode === "tour") {
    variants = [];
    const seen = new Set();
    const played = [];
    for (const v of tourVariants(graph, options, warnings)) {
      // A step the paths so far never reach: its branch plays on the first one that reaches it
      const reaches = (p) => p.moves.some((m) => m.kind === "step" && m.stepId === v.stepId);
      const via = v.stepId && !reaches(played[0] || { moves: [] }) ? played.find(reaches) : null;
      const forced = via ? new Map([...via.forced, ...v.forced]) : v.forced;
      const { moves } = walk(graph, forced, options, warnings, 0);
      // What the reader sees: the boxes and lines, not the status codes
      const key = JSON.stringify(moves.map(({ status: _status, ...shown }) => shown));
      if (seen.has(key)) continue;
      seen.add(key);
      played.push({ forced, moves });
      variants.push({ label: v.label, caption: v.caption, moves });
    }
  } else {
    const forced = forcedOf(graph, parsed.scenario, warnings);
    const label = parsed.mode === "happy" ? "Happy path" : "Scenario";
    variants = [{ label, caption: "", moves: walk(graph, forced, options, warnings, 0).moves }];
  }
  return {
    workflowId: graph?.workflowId || "",
    mode: parsed.mode,
    variants,
    moves: variants[0]?.moves || [],
    warnings,
  };
}

/**
 * The variants of `tour`: the default path, then, for each action a run could take, the default
 * path with that one step changed so the action runs (two for a retry: it recovers, its retries
 * run out). An action that can never run is left out, with a warning. The caller plays the
 * branch of a step the default path never reaches on the first variant that reaches it, and drops
 * a variant that looks like an earlier one (the same boxes and lines).
 */
function tourVariants(graph, options, warnings) {
  const variants = [{ label: "Happy path", caption: "Default path", forced: new Map() }];
  for (const step of graph?.steps || []) {
    const documented = documentedCodes(options.responses?.(step));
    for (const outcome of ["success", "failure"]) {
      const listed = step.actions.filter((a) => a.outcome === outcome);
      // describeAction numbers an outcome's actions that can run, as the diagram does
      const runnable = listed.filter((a) => !a.shadowed);
      for (const action of listed) {
        // A success action of type retry is ignored by the runner: nothing to show
        if (outcome === "success" && action.type === "retry") continue;
        const name = action.name || `${outcome} action ${listed.indexOf(action) + 1}`;
        if (action.shadowed || statusForAction(step, action, documented) === null) {
          warnings.push(
            `animate="tour": ${step.stepId}'s action "${name}" can never run (an action before it always runs first)`,
          );
          continue;
        }
        const d = describeAction(action, step.criteria.length, runnable.indexOf(action));
        const caption = `${step.stepId}: ${d.when} → ${d.does}`;
        const forced = (times) => new Map([[step.stepId, { action, times }]]);
        const { stepId } = step;
        if (action.type === "retry") {
          variants.push({
            label: "Retry · recovers",
            caption: `${caption}, then succeeds`,
            forced: forced(1),
            stepId,
          });
          variants.push({
            label: "Retry · gives up",
            caption: `${caption}, until retries run out`,
            forced: forced(Infinity),
            stepId,
          });
        } else {
          const label = `${action.type === "end" ? "Ends early" : "Goto"} · ${name}`;
          variants.push({ label, caption, forced: forced(Infinity), stepId });
        }
      }
    }
  }
  return variants;
}

/** A scenario, checked against the workflow: per step, a status list or one of its actions. */
function forcedOf(graph, scenario, warnings) {
  const steps = graph?.steps || [];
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
  return forced;
}

/**
 * Walks one workflow. `forced` maps a step id to `{ statuses }` (a status list, one per attempt)
 * or `{ action, times }` (the step takes that action on its first `times` attempts, default all,
 * then plays as usual).
 */
function walk(graph, forced, options, warnings, depth) {
  const steps = graph?.steps || [];
  const moves = [];
  if (!steps.length) return { moves: [{ kind: "end", outcome: "passed" }] };
  const stepIds = new Set(steps.map((s) => s.stepId));
  const indexOf = (id) => steps.findIndex((s) => s.stepId === id);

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
      const f = forced.get(s.stepId);
      const n = attempts.get(s.stepId) || 0;
      if (f?.statuses) return n % parseStatusCodes(f.statuses).codes.length;
      return f?.action && f.times !== undefined && f.times !== Infinity ? Math.min(n, f.times) : 0;
    })}|${[...retries]}`;
    if (seen.has(state)) {
      moves.push({ kind: "end", outcome: "loop", loopsBackTo: step.stepId });
      break;
    }
    seen.add(state);

    const attempt = (attempts.get(step.stepId) || 0) + 1;
    attempts.set(step.stepId, attempt);
    const documented = documentedCodes(options.responses?.(step));
    let entry = forced.get(step.stepId);
    if (entry?.action && attempt > (entry.times ?? Infinity)) entry = null;
    let status;
    let passed;
    if (entry?.action) {
      passed = entry.action.outcome === "success";
      status =
        step.kind === "workflow"
          ? ""
          : (statusForAction(step, entry.action, documented) ??
            (passed ? defaultStatus(step, documented) : 500));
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
    if (tried > Math.min(action.retryLimit ?? 1, MAX_RETRIES_SHOWN)) {
      moves.push({ kind: "end", outcome: "failed" });
      break;
    }
    const target = action.stepId || step.stepId;
    // A retry of a step this workflow doesn't have: no line to follow, the run fails there
    if (!stepIds.has(target)) {
      moves.push({ kind: "end", outcome: "failed" });
      break;
    }
    line(target, lineIndexOf(step, stepIds, action));
    index = indexOf(target);
    retryRun = tried;
  }
  return { moves };
}

/**
 * The outcome of the workflow a step calls, walked with no scenario: "passed" or "failed". Each
 * workflow is walked once for a path; one that calls itself, directly or through others, counts
 * as passed where it does.
 */
function calledOutcome(step, options, warnings, depth) {
  const { outcomes } = options;
  const id = step.workflowId;
  if (outcomes.has(id)) return outcomes.get(id);
  const called = depth < MAX_DEPTH ? options.graphOf?.(id) : null;
  if (!called) return "passed";
  outcomes.set(id, "passed");
  const { moves } = walk(called, new Map(), options, warnings, depth + 1);
  const outcome = moves.at(-1)?.outcome === "failed" ? "failed" : "passed";
  outcomes.set(id, outcome);
  return outcome;
}
