/**
 * A recorded run of `rapidoc flow run` (a run of readRunReport, utils/arazzo/run-report.js) as an
 * animation path, so `animate="report"` plays it like any other path. The moves are those the run
 * made, in order; the lines between them come from the action each attempt took.
 */
import { lineIndexOf } from "../arazzo/action-lines.js";

/** A step of a called workflow is named `callingStep › step`: not a box of this diagram. */
const SUB_STEP = " › ";

/**
 * @param {object} graph from buildFlowGraph
 * @param {object | null} run a RecordedRun: `{ status, log: [{ stepId, attempt, outcome,
 *   response?, action? }] }`
 * @returns {object[] | null} the moves (see buildAnimationPath), or null when the run has no step
 *   of this workflow to play
 */
export function pathFromRun(graph, run) {
  const steps = graph?.steps || [];
  const stepIds = new Set(steps.map((s) => s.stepId));
  const log = (run?.log || []).filter((e) => !e.stepId.includes(SUB_STEP) && stepIds.has(e.stepId));
  if (!log.length) return null;
  const moves = [];
  const retries = new Map();
  let retryRun = 0;
  for (let i = 0; i < log.length; i++) {
    const e = log[i];
    const step = steps.find((s) => s.stepId === e.stepId);
    const passed = e.outcome === "success";
    moves.push({
      kind: "step",
      stepId: e.stepId,
      attempt: e.attempt || 1,
      status: e.response?.status ?? "",
      outcome: passed ? "passed" : "failed",
      retry: retryRun,
    });
    retryRun = 0;
    const next = log[i + 1];
    // The diagram's action this attempt took: by name, else by type and target
    const taken = e.action
      ? step.actions.find((a) => a.name && a.name === e.action.name) ||
        step.actions.find(
          (a) =>
            a.type === e.action.type &&
            (a.stepId || "") === (e.action.stepId || "") &&
            a.outcome === (passed ? "success" : "failure"),
        )
      : null;
    if (!next) {
      const at = steps.indexOf(step);
      if (e.action?.type === "goto" && !stepIds.has(e.action.stepId)) {
        const workflow = taken?.workflowId || e.action.stepId || e.action.workflowId || "";
        moves.push({ kind: "end", outcome: passed ? "passed" : "failed", workflow });
      } else if (run.status === "passed" && !e.action && at === steps.length - 1) {
        moves.push({ kind: "line", from: e.stepId, to: "outputs", line: "seq" });
        moves.push({ kind: "end", outcome: "passed" });
      } else {
        moves.push({ kind: "end", outcome: run.status === "passed" ? "passed" : "failed" });
      }
      break;
    }
    const line = taken ? lineIndexOf(step, stepIds, taken) : -1;
    if (e.action?.type === "retry") {
      const key = `${e.stepId}:${e.action.name || ""}`;
      retryRun = (retries.get(key) || 0) + 1;
      retries.set(key, retryRun);
    }
    if (line >= 0 && (e.action.type === "retry" || e.action.type === "goto")) {
      moves.push({ kind: "line", from: e.stepId, to: next.stepId, line });
    } else if (steps[steps.indexOf(step) + 1]?.stepId === next.stepId) {
      moves.push({ kind: "line", from: e.stepId, to: next.stepId, line: "seq" });
    }
    // Otherwise no line joins them in the diagram: the dot goes straight to the next box
  }
  return moves;
}
