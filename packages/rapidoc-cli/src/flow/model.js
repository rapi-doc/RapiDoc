/*
 * What every output of `flow run` reads from the run model of run.js, worked out once: a workflow's
 * attempts grouped into steps, each step's status and the check that failed it, the step a workflow
 * failed at, and the totals of each file and of the run. print.js, ctrf.js, junit.js and github.js
 * are built on it, so a rule such as "a step's status is that of its last attempt" is written here
 * only. No I/O, and nothing here changes the report.
 */

/** The check that failed an attempt: the first one not passed, those that only warn left out. */
export function failedCheck(attempt) {
  return (attempt.checks || []).find((c) => !c.passed && c.severity !== "warn");
}

/** What came back, in words: "HTTP 404", or "no response". */
export function statusText(attempt) {
  return attempt.status === null || attempt.status === undefined
    ? "no response"
    : `HTTP ${attempt.status}`;
}

/** A body as text, cut at `limit` characters with a note of its full length. */
export function clipBody(body, limit) {
  if (body === undefined || body === null || body === "") return "";
  const text = typeof body === "string" ? body : JSON.stringify(body, null, 2);
  return text.length > limit ? `${text.slice(0, limit)}… (${text.length} characters)` : text;
}

/** Milliseconds as seconds with `digits` decimals: "1.250". */
export const seconds = (ms, digits) => (Math.max(0, ms || 0) / 1000).toFixed(digits);

/**
 * A workflow's attempts as steps, in the order each step first ran. A step's status is its last
 * attempt's, so one that failed and then passed on a retry passed.
 * @returns {Array<{ stepId: string, attempts: object[], first: object, last: object,
 *   status: "passed" | "failed", failedCheck?: object, durationMs: number }>}
 */
export function groupSteps(attempts) {
  const byStep = new Map();
  for (const attempt of attempts || []) {
    if (!byStep.has(attempt.stepId)) byStep.set(attempt.stepId, []);
    byStep.get(attempt.stepId).push(attempt);
  }
  return [...byStep].map(([stepId, list]) => {
    const last = list.at(-1);
    const status = last.result === "passed" ? "passed" : "failed";
    return {
      stepId,
      attempts: list,
      first: list[0],
      last,
      status,
      ...(status === "failed" && { failedCheck: failedCheck(last) }),
      durationMs: list.reduce((sum, a) => sum + (a.durationMs || 0), 0),
    };
  });
}

/**
 * One workflow of the report. `failedStep` is the step it failed at: the one whose last attempt
 * is the latest failed attempt that no retry made good. A failed workflow can have none (stopped
 * by --max-steps with every step passed).
 */
export function summarizeWorkflow(workflow) {
  const steps = groupSteps(workflow.steps);
  const lasts = new Map(steps.map((step) => [step.last, step]));
  const failedAttempt = (workflow.steps || []).findLast(
    (a) => a.result !== "passed" && lasts.has(a),
  );
  return {
    workflow,
    steps,
    failedStep: lasts.get(failedAttempt),
    stepsNotRun: workflow.stepsNotRun || [],
  };
}

/**
 * Workflows by result. `errors` adds the files that could not load (`fileErrors`) to the workflows
 * that could not run (`couldNotRun`); `ran` counts the workflows that sent something or finished.
 */
function totalsOf(workflows, fileErrors) {
  const count = (result) => workflows.filter((w) => w.result === result).length;
  const couldNotRun = count("error");
  return {
    workflows: workflows.length,
    ran: workflows.filter(
      (w) => w.result === "passed" || w.result === "failed" || (w.steps || []).length > 0,
    ).length,
    passed: count("passed"),
    failed: count("failed"),
    skipped: count("skipped"),
    couldNotRun,
    fileErrors,
    errors: couldNotRun + fileErrors,
  };
}

/**
 * @param {object} report the run model from runFlows
 * @returns {{ report: object, result: string, durationMs: number, totals: object,
 *   files: Array<{ file: string, error?: string, totals: object, workflows: object[] }> }}
 */
export function summarize(report) {
  const files = report.files.map((file) => ({
    file: file.file,
    ...(file.error && { error: file.error }),
    totals: totalsOf(file.workflows, file.error ? 1 : 0),
    workflows: file.workflows.map(summarizeWorkflow),
  }));
  const totals = totalsOf(
    report.files.flatMap((f) => f.workflows),
    report.files.filter((f) => f.error).length,
  );
  return {
    report,
    result: report.result ?? (totals.errors ? "error" : totals.failed ? "failed" : "passed"),
    durationMs: report.durationMs,
    totals,
    files,
  };
}
