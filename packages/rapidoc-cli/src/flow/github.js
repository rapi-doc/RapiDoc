import fs from "node:fs";
import path from "node:path";

/*
 * GitHub Actions output of `flow run`, written when GITHUB_ACTIONS is "true" with no option to turn it
 * on: an ::error annotation for each failed workflow, on the line of its failed step in the Arazzo file
 * (the workflow's line for one that couldn't run), and a Markdown summary appended to
 * $GITHUB_STEP_SUMMARY. Built from the report, so it is masked like everything else.
 */

/** A workflow command's message: %, CR and LF escaped. */
const escapeData = (text) =>
  String(text).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

/** A workflow command's property: also : and , escaped. */
const escapeProperty = (text) => escapeData(text).replace(/:/g, "%3A").replace(/,/g, "%2C");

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

/** The ::error lines for a report. */
export function annotations(report, env = process.env, cwd = process.cwd()) {
  const out = [];
  for (const file of report.files) {
    const filePath = workspacePath(file.file, env, cwd);
    if (file.error) {
      out.push(command({ file: filePath, title: "rapidoc flow run" }, file.error));
      continue;
    }
    for (const workflow of file.workflows) {
      if (workflow.result === "passed" || workflow.result === "skipped") continue;
      const failed = [...workflow.steps].reverse().find((s) => s.result === "failed");
      if (workflow.result === "failed" && failed) {
        const check = failed.checks.find((c) => !c.passed);
        // "expected …, got HTTP 503" already says what came back
        const status =
          failed.status === null ||
          failed.status === undefined ||
          check?.message?.includes(", got ")
            ? ""
            : ` (HTTP ${failed.status})`;
        out.push(
          command(
            {
              file: filePath,
              line: failed.line ?? workflow.line,
              title: `${workflow.workflowId} › ${failed.stepId} failed`,
            },
            `${check?.message || workflow.error || "failed"}${status}`,
          ),
        );
      } else {
        out.push(
          command(
            { file: filePath, line: workflow.line, title: `${workflow.workflowId} could not run` },
            workflow.error || "could not run",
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

/** The Markdown step summary for a report. */
export function stepSummary(report) {
  const { totals } = report;
  const lines = [
    `### RapiFlow: ${mark[report.result] || report.result}`,
    "",
    `${totals.passed} passed, ${totals.failed} failed, ${totals.errors} errors, ${totals.skipped} skipped in ${(report.durationMs / 1000).toFixed(1)} s`,
    "",
    "| Workflow | File | Result | Steps | Time | Why |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const file of report.files) {
    if (file.error)
      lines.push(`| | ${cell(file.file)} | ${mark.error} | | | ${cell(file.error)} |`);
    for (const w of file.workflows) {
      const steps = new Set(w.steps.map((s) => s.stepId)).size;
      lines.push(
        `| ${cell(w.workflowId)} | ${cell(file.file)} | ${mark[w.result] || w.result} | ${steps} | ${(w.durationMs / 1000).toFixed(2)} s | ${cell(w.error || "")} |`,
      );
    }
  }
  lines.push("");
  return lines.join("\n");
}

/** Prints the annotations and appends the summary, when running in GitHub Actions. */
export function writeGithub(report, env = process.env) {
  if (env.GITHUB_ACTIONS !== "true") return;
  for (const line of annotations(report, env)) process.stdout.write(`${line}\n`);
  if (env.GITHUB_STEP_SUMMARY) {
    try {
      fs.appendFileSync(env.GITHUB_STEP_SUMMARY, stepSummary(report));
    } catch {
      // a summary that can't be written costs only the summary
    }
  }
}
