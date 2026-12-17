import { clipBody, seconds, statusText } from "./model.js";

/*
 * JUnit XML from the `flow run` report, for CI systems that show test results from it (GitLab's
 * artifacts:reports:junit, Jenkins, Azure Pipelines, GitHub through a reporter action).
 *
 * One <testsuite> per workflow (name `file#workflowId`, `file` its Arazzo file), one <testcase> per
 * step (name the stepId, time in seconds). A step's attempts are one test case: its time summed,
 * the attempts listed in <system-out>, and it fails when its last attempt failed, with the check
 * that failed it as the failure's type. A step the run never reached is <skipped/>. A workflow that
 * was skipped or couldn't run is one test case with <skipped/> or <error>; one that failed with no
 * failed step (stopped by --max-steps) is one more test case with a <failure>; and a file that
 * couldn't load is a suite of its own with one <error>. Built from the summary of model.js over
 * the report, so everything in it is already masked.
 */

const OUTPUT_LIMIT = 4000;
const DEFAULT_CHECK = "SUCCESS_CRITERIA_CHECK";

/** Text for XML; characters XML 1.0 doesn't allow are dropped. */
function escape(value) {
  return (
    String(value ?? "")
      // oxlint-disable-next-line no-control-regex -- the characters XML 1.0 does not allow
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  );
}

const time = (ms) => seconds(ms, 3);

function attemptLine(attempt) {
  // Any check that missed, one that only warns included: a passed attempt's line names it too
  const missed = attempt.checks.find((c) => !c.passed);
  return `attempt ${attempt.attempt}: ${attempt.result}, ${statusText(attempt)}, ${attempt.durationMs} ms${missed ? ` (${missed.message})` : ""}`;
}

function stepCase(classname, step) {
  const { last, attempts } = step;
  const lines = [
    `<testcase name="${escape(step.stepId)}" classname="${escape(classname)}" time="${time(step.durationMs)}">`,
  ];
  if (step.status === "failed") {
    const message = step.failedCheck?.message || "failed";
    const detail = [
      `${last.request?.method || ""} ${last.request?.url || ""}`.trim(),
      statusText(last),
      clipBody(last.response?.body, OUTPUT_LIMIT),
    ]
      .filter(Boolean)
      .join("\n");
    lines.push(
      `  <failure message="${escape(message)}" type="${escape(step.failedCheck?.check || DEFAULT_CHECK)}">${escape(detail)}</failure>`,
    );
  }
  if (attempts.length > 1) {
    lines.push(`  <system-out>${escape(attempts.map(attemptLine).join("\n"))}</system-out>`);
  }
  if (lines.length === 1) lines[0] = lines[0].replace(/>$/, "/>");
  else lines.push("</testcase>");
  return lines.map((l) => `    ${l}`).join("\n");
}

/** A test case that says one thing about the whole workflow, or about a step that never ran. */
const noteCase = (name, classname, tag) =>
  `    <testcase name="${escape(name)}" classname="${escape(classname)}" time="0.000">\n      ${tag}\n    </testcase>`;

/** @returns {{ xml: string, counts: { tests: number, failures: number, errors: number, skipped: number } }} */
function workflowSuite(file, entry) {
  const { workflow, steps } = entry;
  const name = `${file.file}#${workflow.workflowId}`;
  const cases = [];
  const counts = { tests: 0, failures: 0, errors: 0, skipped: 0 };
  const message = `message="${escape(workflow.error)}"`;
  if (workflow.result === "skipped") {
    counts.skipped++;
    cases.push(noteCase(workflow.workflowId, name, `<skipped ${message}/>`));
  } else if (workflow.result === "error" && !steps.length) {
    counts.errors++;
    cases.push(noteCase(workflow.workflowId, name, `<error ${message}/>`));
  } else {
    for (const step of steps) {
      if (step.status === "failed") counts.failures++;
      cases.push(stepCase(name, step));
    }
    // A run stopped by the run timeout: the workflow is an error, on top of its steps
    if (workflow.result === "error") {
      counts.errors++;
      cases.push(noteCase(workflow.workflowId, name, `<error ${message}/>`));
    }
    // Failed with every step passed (stopped by --max-steps): the workflow itself is the failure
    if (workflow.result === "failed" && !entry.failedStep) {
      counts.failures++;
      cases.push(noteCase(workflow.workflowId, name, `<failure ${message}/>`));
    }
    for (const stepId of entry.stepsNotRun) {
      counts.skipped++;
      cases.push(noteCase(stepId, name, "<skipped/>"));
    }
  }
  counts.tests = cases.length;
  const xml = [
    `  <testsuite name="${escape(name)}" tests="${counts.tests}" failures="${counts.failures}" errors="${counts.errors}" skipped="${counts.skipped}" time="${time(workflow.durationMs)}" timestamp="${escape(workflow.startedAt)}" file="${escape(file.file)}">`,
    ...cases,
    "  </testsuite>",
  ].join("\n");
  return { xml, counts };
}

function fileErrorSuite(file) {
  const xml = [
    `  <testsuite name="${escape(file.file)}" tests="1" failures="0" errors="1" skipped="0" time="0.000">`,
    `    <testcase name="${escape(file.file)}" classname="${escape(file.file)}" time="0.000">`,
    `      <error message="${escape(file.error)}"/>`,
    "    </testcase>",
    "  </testsuite>",
  ].join("\n");
  return { xml, counts: { tests: 1, failures: 0, errors: 1, skipped: 0 } };
}

/** @param {object} summary summarize() of the `flow run` report */
export function toJunit(summary) {
  const suites = [];
  for (const file of summary.files) {
    if (file.error) suites.push(fileErrorSuite(file));
    for (const entry of file.workflows) suites.push(workflowSuite(file, entry));
  }
  const count = (key) => suites.reduce((sum, s) => sum + s.counts[key], 0);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites name="rapidoc flow run" tests="${count("tests")}" failures="${count("failures")}" errors="${count("errors")}" skipped="${count("skipped")}" time="${time(summary.durationMs)}">`,
    ...suites.map((s) => s.xml),
    "</testsuites>",
    "",
  ].join("\n");
}
