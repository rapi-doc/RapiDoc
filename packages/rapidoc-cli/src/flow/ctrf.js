import { randomUUID } from "node:crypto";

/*
 * report.json of `flow run`: a CTRF report (Common Test Report Format, https://ctrf.io), so the tools that
 * read CTRF show a run with no work of ours (GitHub's test reporter, Slack, Jenkins, ...).
 *
 * One CTRF test per workflow: `name` its workflowId, `suite` and `filePath` its Arazzo file, `line`
 * where it starts. Its steps are CTRF steps, one per stepId (status of its last attempt; a step never
 * reached is skipped). A workflow that couldn't run is `other`, with rawStatus "error"; a file that
 * couldn't load is an entry of results.errors.
 *
 * What CTRF has no field for is under `extra["rapidoc.flow"]` (CTRF allows unknown fields only inside
 * `extra`, under a namespace): on results the format version, result, servers and coverage (with
 * --coverage); on a test its outputs;
 * on a step its line, operation and attempts, each with checks, request, response and harEntry (the
 * index of its request in the HAR file, which each test lists as an attachment). Built from the run
 * model of run.js, which is already masked.
 */

export const CTRF_SPEC_VERSION = "0.3.0";
/** The namespace of RapiDoc's fields in `extra`. */
export const NAMESPACE = "rapidoc.flow";
/** The version of what is under extra["rapidoc.flow"]: bumped when it changes incompatibly. */
export const FLOW_FORMAT_VERSION = 1;

const STATUS = { passed: "passed", failed: "failed", skipped: "skipped", error: "other" };

const ms = (iso) => Date.parse(iso);
const whole = (n) => Math.max(0, Math.round(n || 0));
const ns = (value) => ({ [NAMESPACE]: value });

/** A step attempt without what its CTRF step already says. */
function attemptOf(attempt) {
  const out = { ...attempt };
  delete out.stepId;
  delete out.line;
  delete out.operation;
  delete out.calls;
  delete out.workflowId;
  delete out.filled;
  return out;
}

function stepsOf(workflow) {
  const byStep = new Map();
  for (const attempt of workflow.steps) {
    if (!byStep.has(attempt.stepId)) byStep.set(attempt.stepId, []);
    byStep.get(attempt.stepId).push(attempt);
  }
  const steps = [...byStep].map(([stepId, attempts]) => {
    const first = attempts[0];
    return {
      name: stepId,
      status: attempts.at(-1).result === "passed" ? "passed" : "failed",
      extra: ns({
        ...(first.line && { line: first.line }),
        ...(first.calls ? { calls: first.calls } : { operation: first.operation }),
        ...(first.workflowId && { workflowId: first.workflowId }),
        ...(first.filled && { filled: first.filled }),
        attempts: attempts.map(attemptOf),
      }),
    };
  });
  for (const stepId of workflow.stepsNotRun || []) steps.push({ name: stepId, status: "skipped" });
  return steps;
}

function testOf(file, workflow, attachments) {
  const start = ms(workflow.startedAt);
  const test = {
    testId: `${file.file}#${workflow.workflowId}`,
    name: workflow.workflowId,
    status: STATUS[workflow.result] || "other",
    ...(workflow.result === "error" && { rawStatus: "error" }),
    duration: whole(workflow.durationMs),
    start,
    stop: start + whole(workflow.durationMs),
    suite: [file.file],
    filePath: file.file,
    ...(workflow.line && { line: workflow.line }),
    type: "api",
    ...(workflow.error && { message: workflow.error }),
    parameters: workflow.inputs || {},
  };
  const steps = stepsOf(workflow);
  if (steps.length) test.steps = steps;
  if (attachments.length && workflow.steps.length) test.attachments = attachments;
  test.extra = ns({ outputs: workflow.outputs ?? null });
  return test;
}

/**
 * @param {object} run the run model from runFlows
 * @param {{ harPath?: string }} [options] the HAR file as the report should name it (relative to
 *   the report), when one is written
 * @returns {object} the CTRF document
 */
export function toCtrf(run, { harPath } = {}) {
  const attachments = harPath
    ? [{ name: "run.har", contentType: "application/json", path: harPath }]
    : [];
  const tests = run.files.flatMap((file) =>
    file.workflows.map((workflow) => testOf(file, workflow, attachments)),
  );
  const count = (status) => tests.filter((t) => t.status === status).length;
  const start = ms(run.startedAt);
  const errors = run.files
    .filter((f) => f.error)
    .map((f) => ({ message: f.error, extra: ns({ file: f.file }) }));
  return {
    reportFormat: "CTRF",
    specVersion: CTRF_SPEC_VERSION,
    reportId: randomUUID(),
    timestamp: new Date(start + whole(run.durationMs)).toISOString(),
    generatedBy: `${run.tool.name} ${run.tool.version}`,
    results: {
      tool: { name: "rapidoc flow run", version: run.tool.version },
      summary: {
        tests: tests.length,
        passed: count("passed"),
        failed: count("failed"),
        skipped: count("skipped"),
        pending: 0,
        other: count("other"),
        suites: run.files.length,
        start,
        stop: start + whole(run.durationMs),
        duration: whole(run.durationMs),
      },
      tests,
      ...(errors.length && { errors }),
      extra: ns({
        formatVersion: FLOW_FORMAT_VERSION,
        result: run.result,
        totals: run.totals,
        servers: run.servers,
        ...(run.mocked && { mocked: run.mocked }),
        ...(run.coverage && { coverage: run.coverage }),
      }),
    },
  };
}
