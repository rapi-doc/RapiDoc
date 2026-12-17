import fs from "node:fs";
import path from "node:path";
import { seconds, statusText } from "./model.js";

/*
 * GitHub Actions output of `flow run`, written when GITHUB_ACTIONS is "true" with no option to turn it
 * on: an ::error annotation for each failed workflow, on the line of its failed step in the Arazzo file
 * (the workflow's line for one that couldn't run, or that failed with no failed step), and a Markdown
 * summary appended to $GITHUB_STEP_SUMMARY. Built from the summary of model.js over the report, so
 * it is masked like everything else.
 */

/** A workflow command's message: %, CR and LF escaped. */
export const escapeData = (text) =>
  String(text).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

/** A workflow command's property: also : and , escaped. */
export const escapeProperty = (text) => escapeData(text).replace(/:/g, "%3A").replace(/,/g, "%2C");

/** The file as GitHub names it: relative to the workspace; none for an address. */
function workspacePath(file, env, cwd) {
  if (/^https?:\/\//i.test(file)) return undefined;
  const root = env.GITHUB_WORKSPACE || cwd;
  return path.relative(root, path.resolve(cwd, file)).split(path.sep).join("/");
}

function command(properties, message) {
  const props = Object.entries(properties)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `${k}=${escapeProperty(v)}`)
    .join(",");
  return `::error${props ? ` ${props}` : ""}::${escapeData(message)}`;
}

/** The ::error lines for a summary. */
export function annotations(summary, env = process.env, cwd = process.cwd()) {
  const out = [];
  for (const file of summary.files) {
    const filePath = workspacePath(file.file, env, cwd);
    if (file.error) {
      out.push(command({ file: filePath, title: "rapidoc flow run" }, file.error));
      continue;
    }
    for (const { workflow, failedStep } of file.workflows) {
      if (workflow.result === "passed" || workflow.result === "skipped") continue;
      if (workflow.result === "failed" && failedStep) {
        const failed = failedStep.last;
        const check = failedStep.failedCheck;
        // "expected …, got HTTP 503" already says what came back
        const status =
          failed.status === null ||
          failed.status === undefined ||
          check?.message?.includes(", got ")
            ? ""
            : ` (${statusText(failed)})`;
        out.push(
          command(
            {
              file: filePath,
              line: failed.line ?? workflow.line,
              title: `${workflow.workflowId} › ${failedStep.stepId} failed`,
            },
            `${check?.message || workflow.error || "failed"}${status}`,
          ),
        );
      } else {
        // Failed with no failed step (stopped by --max-steps), or could not run at all
        const what = workflow.result === "failed" ? "failed" : "could not run";
        out.push(
          command(
            { file: filePath, line: workflow.line, title: `${workflow.workflowId} ${what}` },
            workflow.error || what,
          ),
        );
      }
    }
  }
  return out;
}

const cell = (text) =>
  String(text ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\n/g, " ");
const mark = { passed: "✅ passed", failed: "❌ failed", error: "⚠️ error", skipped: "⏭️ skipped" };

/** The Markdown step summary for a summary of a report. */
export function stepSummary(summary) {
  const { totals } = summary;
  const lines = [
    `### RapiFlow: ${mark[summary.result] || summary.result}`,
    "",
    `${totals.passed} passed, ${totals.failed} failed, ${totals.errors} errors, ${totals.skipped} skipped in ${seconds(summary.durationMs, 1)} s`,
    "",
    "| Workflow | File | Result | Steps | Time | Why |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const file of summary.files) {
    if (file.error)
      lines.push(`| | ${cell(file.file)} | ${mark.error} | | | ${cell(file.error)} |`);
    for (const { workflow: w, steps } of file.workflows) {
      lines.push(
        `| ${cell(w.workflowId)} | ${cell(file.file)} | ${mark[w.result] || w.result} | ${steps.length} | ${seconds(w.durationMs, 2)} s | ${cell(w.error || "")} |`,
      );
    }
  }
  lines.push("");
  return lines.join("\n");
}

/** Prints the annotations and appends the summary, when running in GitHub Actions. */
export function writeGithub(summary, env = process.env) {
  if (env.GITHUB_ACTIONS !== "true") return;
  for (const line of annotations(summary, env)) process.stdout.write(`${line}\n`);
  if (env.GITHUB_STEP_SUMMARY) {
    try {
      fs.appendFileSync(env.GITHUB_STEP_SUMMARY, stepSummary(summary));
    } catch {
      // a summary that can't be written costs only the summary
    }
  }
}
