import { error, icon, info, warn } from "../lib/output.js";

/*
 * The terminal side of `flow run`: one line per step as it finishes, the reason a workflow failed, and
 * a summary. Results go to stdout (hidden by --quiet); failures and errors to stderr, so --quiet still
 * shows them. Everything printed has been masked by run.js.
 */

const BODY_LIMIT = 600;

const where = (step) => {
  if (step.request?.url) {
    try {
      const url = new URL(step.request.url);
      return `${url.pathname}${url.search}`;
    } catch {
      return step.request.url;
    }
  }
  if (step.calls) return `→ workflow ${step.calls}`;
  return step.operation?.path || step.operation?.url || "";
};

const body = (value) => {
  if (value === undefined || value === null || value === "") return "";
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return text.length > BODY_LIMIT
    ? `${text.slice(0, BODY_LIMIT)}… (${text.length} characters)`
    : text;
};

const indent = (text, by) =>
  text
    .split("\n")
    .map((line) => `${by}${line}`)
    .join("\n");

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function createPrinter({ verbose = false } = {}) {
  let lastFile = "";
  const header = (file) => {
    if (file.file === lastFile) return;
    lastFile = file.file;
    info(`\n${icon("📄")}${file.file}`);
  };

  return {
    warning(text) {
      warn(text);
    },
    fileError(file) {
      header(file);
      error(file.error, "   ");
    },
    workflowStart(entry, file) {
      header(file);
      info(`\n   ${entry.workflowId}`);
    },
    step(step) {
      const mark = step.result === "passed" ? icon("✔", "ok   ") : icon("✘", "FAIL ");
      const attempt = step.attempt > 1 ? `  (attempt ${step.attempt})` : "";
      const status = step.status ?? "---";
      info(
        `     ${mark}${step.stepId}  ${step.operation?.method || ""} ${where(step)}  ${status}  ${step.durationMs} ms${attempt}`,
      );
      if (verbose) {
        if (step.request)
          info(
            indent(
              `> ${step.request.method} ${step.request.url}\n${Object.entries(
                step.request.headers || {},
              )
                .map(([k, v]) => `> ${k}: ${v}`)
                .join(
                  "\n",
                )}${step.request.body !== undefined ? `\n${body(step.request.body)}` : ""}`,
              "         ",
            ),
          );
        if (step.response)
          info(
            indent(
              `< ${step.response.status}\n${Object.entries(step.response.headers || {})
                .map(([k, v]) => `< ${k}: ${v}`)
                .join("\n")}\n${body(step.response.body)}`,
              "         ",
            ),
          );
      }
      if (step.result === "failed") {
        const why = step.checks.find((c) => !c.passed)?.message;
        if (why) info(`         ${why}`);
      }
      // Checks set to warn: reported, the step still passes
      for (const check of step.checks)
        if (!check.passed && check.severity === "warn")
          warn(`${check.check}: ${check.message}`, "         ");
    },
    workflowEnd(entry, file) {
      header(file);
      if (entry.result === "passed") {
        info(
          `   ${icon("✅")}${entry.workflowId} passed  ${plural(entry.steps.length, "step")}  ${entry.durationMs} ms`,
        );
        return;
      }
      if (entry.result === "skipped") {
        warn(`${entry.workflowId} skipped: ${entry.error}`, "   ");
        return;
      }
      error(
        `${entry.workflowId} ${entry.result === "failed" ? "failed" : "could not run"}: ${entry.error}`,
        "   ",
      );
      const last = entry.steps.at(-1);
      if (entry.result === "failed" && last?.response && !verbose) {
        const text = body(last.response.body);
        process.stderr.write(
          `      ${last.stepId} answered HTTP ${last.response.status}${text ? `:\n${indent(text, "        ")}` : ""}\n`,
        );
      }
    },
    summary(report) {
      const { totals } = report;
      const parts = [
        `${totals.passed} passed`,
        totals.failed && `${totals.failed} failed`,
        totals.errors && `${plural(totals.errors, "error")}`,
        totals.skipped && `${totals.skipped} skipped`,
      ].filter(Boolean);
      if (report.coverage) {
        info("\nCoverage:");
        for (const [name, c] of Object.entries(report.coverage)) {
          info(
            `   ${name}  ${c.called} of ${plural(c.operations, "operation")} called (${c.percent}%)`,
          );
          if (verbose)
            for (const op of c.notCalled)
              info(
                `     not called  ${op.method} ${op.path}${op.operationId ? `  ${op.operationId}` : ""}`,
              );
        }
      }
      info(
        `\nWorkflows: ${parts.join(", ")} (${totals.workflows} run, ${(report.durationMs / 1000).toFixed(1)} s)`,
      );
    },
  };
}
