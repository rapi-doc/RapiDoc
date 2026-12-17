import fs from "node:fs";
import path from "node:path";
import { ProblemError } from "../lib/errors.js";

/*
 * `flow run --from-report report.json`: runs again what a report ran. The report (CTRF, written by
 * ctrf.js) gives the Arazzo files (each test's filePath), the workflows (its name) and the inputs each
 * ran with (its parameters). Masked inputs (`********`) are left out: they come from --input or the
 * environment again, or the run stops for a missing input as usual. Servers are not taken from the
 * report: a replay goes where --server, --mock or the specs say, so a report from a mock run can be
 * run against a live server.
 */

const MASK = "********";

/** Exit code 3: a report that can't be read is a broken test setup. */
function couldNotRun(message) {
  const err = new ProblemError(message);
  err.exitCode = 3;
  return err;
}

/**
 * @param {string} file the report
 * @returns {{ files: string[], workflows: string[], inputs: Map<string, Record<string, unknown>> }}
 *   `files` in the report's order; `inputs` by `filePath#workflowId`
 */
export function readReport(file) {
  const location = path.resolve(file);
  if (!fs.existsSync(location)) throw couldNotRun(`--from-report ${file}: file not found`);
  let report;
  try {
    report = JSON.parse(fs.readFileSync(location, "utf8"));
  } catch (err) {
    throw couldNotRun(`--from-report ${file}: not JSON: ${err.message}`);
  }
  const tests = report?.results?.tests;
  if (report?.reportFormat !== "CTRF" || !Array.isArray(tests))
    throw couldNotRun(
      `--from-report ${file}: not a report of rapidoc flow run (a CTRF report with results.tests)`,
    );
  const files = [];
  const workflows = [];
  const inputs = new Map();
  for (const test of tests) {
    if (!test?.filePath || !test?.name) continue;
    if (!files.includes(test.filePath)) files.push(test.filePath);
    if (!workflows.includes(test.name)) workflows.push(test.name);
    const recorded = {};
    for (const [key, value] of Object.entries(test.parameters || {}))
      if (value !== MASK) recorded[key] = value;
    inputs.set(`${test.filePath}#${test.name}`, recorded);
  }
  if (!files.length) throw couldNotRun(`--from-report ${file}: it lists no workflows run`);
  return { files, workflows, inputs };
}

/**
 * A workflow's inputs for a replay: what the report recorded, under what --input gives (which wins).
 * @param {{ values: Record<string, unknown>, typed: Set<string> }} given --input, parsed
 * @param {Record<string, unknown> | undefined} recorded
 */
export function withRecorded(given, recorded) {
  if (!recorded) return given;
  const typed = new Set(given.typed);
  for (const key of Object.keys(recorded)) if (!(key in given.values)) typed.add(key);
  return { values: { ...recorded, ...given.values }, typed };
}
