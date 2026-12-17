/*
 * JUnit XML from the `flow run` report, for CI systems that show test results from it (GitLab's
 * artifacts:reports:junit, Jenkins, Azure Pipelines, GitHub through a reporter action).
 *
 * One <testsuite> per workflow (name `file#workflowId`), one <testcase> per step (name the stepId,
 * time in seconds). A step's attempts are one test case: its time summed, the attempts listed in
 * <system-out>, and it fails when its last attempt failed. A step the run never reached is
 * <skipped/>. A workflow that was skipped or couldn't run is one test case with <skipped/> or
 * <error>, and a file that couldn't load is a suite of its own with one <error>. Built from the
 * report, so everything in it is already masked.
 */

const OUTPUT_LIMIT = 4000;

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

const seconds = (ms) => (Math.max(0, ms || 0) / 1000).toFixed(3);

function bodyText(body) {
  if (body === undefined || body === null || body === "") return "";
  const text = typeof body === "string" ? body : JSON.stringify(body, null, 2);
  return text.length > OUTPUT_LIMIT
    ? `${text.slice(0, OUTPUT_LIMIT)}… (${text.length} characters)`
    : text;
}

function attemptLine(step) {
  const status =
    step.status === null || step.status === undefined ? "no response" : `HTTP ${step.status}`;
  const failed = step.checks.find((c) => !c.passed);
  return `attempt ${step.attempt}: ${step.result}, ${status}, ${step.durationMs} ms${failed ? ` (${failed.message})` : ""}`;
}

function stepCase(classname, stepId, attempts) {
  const last = attempts.at(-1);
  const time = attempts.reduce((sum, s) => sum + (s.durationMs || 0), 0);
  const lines = [
    `<testcase name="${escape(stepId)}" classname="${escape(classname)}" time="${seconds(time)}">`,
  ];
  if (last.result !== "passed") {
    const failed = last.checks.find((c) => !c.passed);
    const message = failed?.message || "failed";
    const detail = [
      `${last.request?.method || ""} ${last.request?.url || ""}`.trim(),
      last.status === null || last.status === undefined ? "no response" : `HTTP ${last.status}`,
      bodyText(last.response?.body),
    ]
      .filter(Boolean)
      .join("\n");
    lines.push(
      `  <failure message="${escape(message)}" type="SUCCESS_CRITERIA_CHECK">${escape(detail)}</failure>`,
    );
  }
  if (attempts.length > 1) {
    lines.push(`  <system-out>${escape(attempts.map(attemptLine).join("\n"))}</system-out>`);
  }
  if (lines.length === 1) lines[0] = lines[0].replace(/>$/, "/>");
  else lines.push("</testcase>");
  return lines.map((l) => `    ${l}`).join("\n");
}

function workflowSuite(file, workflow) {
  const name = `${file.file}#${workflow.workflowId}`;
  const cases = [];
  let failures = 0;
  let errors = 0;
  let skipped = 0;
  if (workflow.result === "skipped" || (workflow.result === "error" && !workflow.steps.length)) {
    const tag =
      workflow.result === "skipped"
        ? `<skipped message="${escape(workflow.error)}"/>`
        : `<error message="${escape(workflow.error)}"/>`;
    if (workflow.result === "skipped") skipped++;
    else errors++;
    cases.push(
      `    <testcase name="${escape(workflow.workflowId)}" classname="${escape(name)}" time="0.000">\n      ${tag}\n    </testcase>`,
    );
  } else {
    const byStep = new Map();
    for (const step of workflow.steps) {
      if (!byStep.has(step.stepId)) byStep.set(step.stepId, []);
      byStep.get(step.stepId).push(step);
    }
    for (const [stepId, attempts] of byStep) {
      if (attempts.at(-1).result !== "passed") failures++;
      cases.push(stepCase(name, stepId, attempts));
    }
    // A run stopped by the run timeout: the workflow is an error, on top of its steps
    if (workflow.result === "error") {
      errors++;
      cases.push(
        `    <testcase name="${escape(workflow.workflowId)}" classname="${escape(name)}" time="0.000">\n      <error message="${escape(workflow.error)}"/>\n    </testcase>`,
      );
    }
    for (const stepId of workflow.stepsNotRun || []) {
      skipped++;
      cases.push(
        `    <testcase name="${escape(stepId)}" classname="${escape(name)}" time="0.000">\n      <skipped/>\n    </testcase>`,
      );
    }
  }
  const tests = cases.length;
  return [
    `  <testsuite name="${escape(name)}" tests="${tests}" failures="${failures}" errors="${errors}" skipped="${skipped}" time="${seconds(workflow.durationMs)}" timestamp="${escape(workflow.startedAt)}"${workflow.line ? ` file="${escape(file.file)}"` : ""}>`,
    ...cases,
    "  </testsuite>",
  ].join("\n");
}

function fileErrorSuite(file) {
  return [
    `  <testsuite name="${escape(file.file)}" tests="1" failures="0" errors="1" skipped="0" time="0.000">`,
    `    <testcase name="${escape(file.file)}" classname="${escape(file.file)}" time="0.000">`,
    `      <error message="${escape(file.error)}"/>`,
    "    </testcase>",
    "  </testsuite>",
  ].join("\n");
}

/** @param {object} report the `flow run` report */
export function toJunit(report) {
  const suites = [];
  for (const file of report.files) {
    if (file.error) suites.push(fileErrorSuite(file));
    for (const workflow of file.workflows) suites.push(workflowSuite(file, workflow));
  }
  const count = (attr) =>
    suites.reduce((sum, s) => sum + Number(new RegExp(` ${attr}="(\\d+)"`).exec(s)[1]), 0);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites name="rapidoc flow run" tests="${count("tests")}" failures="${count("failures")}" errors="${count("errors")}" skipped="${count("skipped")}" time="${seconds(report.durationMs)}">`,
    ...suites,
    "</testsuites>",
    "",
  ].join("\n");
}
