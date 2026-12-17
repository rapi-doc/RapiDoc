import fs from "node:fs";
import path from "node:path";
import { loadPortal } from "../lib/engines.js";
import { UsageError } from "../lib/errors.js";
import { error, info } from "../lib/output.js";
import { hasPortalConfig } from "./mock.js";

/*
 * rapidoc flow run [arazzo files]: runs Arazzo workflows against an API, as tests in CI. The runner is
 * @rapidoc/mcp's workflow runtime (the one behind <rapi-flow>'s run panel); src/flow/ loads the files
 * (load.js), reads options and their RAPIDOC_FLOW_* variables (options.js), fills in what a step
 * leaves out (fill.js, --fill-requests), runs and builds the run model (run.js) with the response
 * checks (checks.js) and the operations called (coverage.js, --coverage), masks secrets (mask.js)
 * and prints (print.js). model.js then summarizes the run model once (steps, the check that failed
 * each, totals) for the outputs: the CTRF JSON report (ctrf.js), the page built from it (html.js),
 * JUnit XML (junit.js), the HAR file (har.js) and, in GitHub Actions, annotations and a step
 * summary (github.js). --mock runs against @rapidoc/mock (mock.js); --from-report runs a report's
 * workflows again (replay.js).
 *
 * Exit codes: 0 every workflow passed, 1 a workflow failed, 2 a wrong command line, 3 something could
 * not run (a file or spec that can't be read, a workflow the runtime can't run, a missing input or
 * server, the run timeout). 3 wins over 1: a broken test setup says nothing about the API.
 */

const EXIT_FAILED = 1;
const EXIT_COULD_NOT_RUN = 3;

async function targetsFor(files) {
  const { targetsFromConfig, targetsFromFiles } = await import("../flow/load.js");
  if (files.length) return targetsFromFiles(files);
  const folder = process.cwd();
  if (!hasPortalConfig(folder))
    throw new UsageError(
      "Give the Arazzo files to run (rapidoc flow run checkout.arazzo.yaml), or run in a portal folder whose rapidoc.config.yaml lists workflows:",
      { command: "flow" },
    );
  const portal = await loadPortal("flow run");
  const { config } = await portal.loadConfig(folder);
  const targets = targetsFromConfig(config);
  if (!targets.length)
    throw new UsageError(
      "rapidoc.config.yaml lists no workflows: give the Arazzo files to run, or add them under workflows:",
      { command: "flow" },
    );
  return targets;
}

/**
 * The files a report ran, read as then: a file the portal config lists gets its sources from the
 * portal's APIs again.
 */
async function replayTargets(reportFiles) {
  const { targetsFromFiles } = await import("../flow/load.js");
  const fromFiles = targetsFromFiles(reportFiles);
  if (!hasPortalConfig(process.cwd())) return fromFiles;
  let configured = [];
  try {
    configured = await targetsFor([]);
  } catch {
    // no portal engine, or no workflows: in it: the files as given
  }
  const byLocation = new Map(configured.map((t) => [t.location, t]));
  return fromFiles.map((t) => byLocation.get(t.location) ?? t);
}

export default {
  name: "flow",
  usage: "flow run [arazzo files...]",
  summary: "Runs Arazzo workflows against an API and reports what passed, for CI",
  description:
    "Without files, runs the workflows: of the rapidoc.config.yaml in this folder, each source read from its portal API.\nEvery option can also be set as RAPIDOC_FLOW_<OPTION> (RAPIDOC_FLOW_SERVER, RAPIDOC_FLOW_INPUT, …; lists comma-separated).\nCredentials come only from the environment, never from options:\n  RAPIDOC_FLOW_AUTH_<SCHEME>   a security scheme's API key or token, <SCHEME> its id in UPPER_SNAKE\n                               (HTTP Basic: RAPIDOC_FLOW_AUTH_<SCHEME>_USERNAME and _PASSWORD)\nExit codes: 0 all passed, 1 a workflow failed, 2 a wrong command line, 3 something could not run.",
  positionals: { name: "action", max: 1000, choices: ["run"] },
  options: {
    workflow: {
      type: "string",
      short: "w",
      multiple: true,
      value: "id",
      description: "Run only this workflow (repeatable); its dependsOn workflows run first",
    },
    skip: {
      type: "string",
      short: "s",
      multiple: true,
      value: "id",
      description: "Don't run this workflow (repeatable); not with --workflow",
    },
    input: {
      type: "string",
      multiple: true,
      value: "key=value",
      description: "A workflow input (repeatable), or a JSON object of inputs",
    },
    server: {
      type: "string",
      multiple: true,
      value: "source=url",
      description: "Where a source description's API is (repeatable), instead of its spec's server",
    },
    "output-dir": {
      type: "string",
      value: "dir",
      description: "Write report.json, junit.xml, run.har and report.html in this folder",
    },
    "json-output": {
      type: "string",
      value: "file",
      description: "Write the report to this file, as CTRF JSON",
    },
    "junit-output": {
      type: "string",
      value: "file",
      description: "Write JUnit XML to this file",
    },
    "har-output": {
      type: "string",
      value: "file",
      description: "Write every request and response as a HAR file",
    },
    "html-output": {
      type: "string",
      value: "file",
      description: "Write the run as one page to open in a browser, with its workflow diagrams",
    },
    mock: {
      type: "boolean",
      description:
        "Run against @rapidoc/mock, started for every source without --server, from its spec",
    },
    "from-report": {
      type: "string",
      value: "file",
      description:
        "Run again the files, workflows and inputs of a report.json (masked inputs come from --input again)",
    },
    hooks: {
      type: "string",
      value: "file",
      description: "A JavaScript module with beforeRequest, afterResponse and authenticate hooks",
    },
    severity: {
      type: "string",
      value: "json",
      description:
        'Level of each response check: error, warn or off, as {"SCHEMA_CHECK":"warn"} (STATUS_CODE_CHECK, CONTENT_TYPE_CHECK, RESPONSE_HEADER_CHECK, SCHEMA_CHECK; all error by default)',
    },
    "allow-additional-properties": {
      type: "boolean",
      description: "Let response fields the schema doesn't describe pass the schema check",
    },
    "fill-requests": {
      type: "boolean",
      description:
        "Fill in a required parameter or request body a step leaves out, from the OpenAPI example or schema",
    },
    coverage: {
      type: "boolean",
      description: "Print which operations of each API the run called; also in the report",
    },
    "client-cert": {
      type: "string",
      value: "file",
      description: "Client certificate for mTLS (PEM), with --client-key",
    },
    "client-key": {
      type: "string",
      value: "file",
      description: "Private key of the client certificate (PEM)",
    },
    "ca-cert": {
      type: "string",
      value: "file",
      description: "CA certificate to trust for the API's server (PEM)",
    },
    "max-steps": {
      type: "string",
      value: "n",
      description: "Steps a workflow may take, retries and gotos included (default 2000)",
    },
    "request-timeout": {
      type: "string",
      value: "ms",
      aliases: ["max-fetch-timeout"],
      description: "How long one request may take (default 40000)",
    },
    "run-timeout": {
      type: "string",
      value: "ms",
      aliases: ["execution-timeout"],
      description: "How long the whole run may take (default 3600000)",
    },
    "secrets-masking": {
      type: "boolean",
      negatable: true,
      default: true,
      description: "Show credentials and secret inputs in the output and the report",
    },
    verbose: {
      type: "boolean",
      short: "v",
      description: "Print every request and response",
    },
  },
  examples: [
    "rapidoc flow run checkout.arazzo.yaml",
    "rapidoc flow run checkout.arazzo.yaml --server api=https://staging.example.com",
    "rapidoc flow run checkout.arazzo.yaml -w placeOrder --input sku=A-100 --json-output report.json",
    "rapidoc flow run checkout.arazzo.yaml --output-dir flow-results --hooks ./flow-hooks.js",
    `rapidoc flow run checkout.arazzo.yaml --severity '{"SCHEMA_CHECK":"warn"}' --coverage`,
    "rapidoc flow run checkout.arazzo.yaml --mock --output-dir flow-results",
    "rapidoc flow run --from-report flow-results/report.json --server api=https://staging.example.com",
    "RAPIDOC_FLOW_AUTH_BEARER_AUTH=$TOKEN rapidoc flow run",
  ],

  async run({ values, positionals }) {
    const [action, ...files] = positionals;
    if (action !== "run") {
      const what = action ? `Unknown action "${action}"` : "Missing action";
      throw new UsageError(`${what}: rapidoc flow run [arazzo files]`, { command: "flow" });
    }
    const { readRunOptions } = await import("../flow/options.js");
    const options = readRunOptions(values);
    const { createRunSources, loadTarget } = await import("../flow/load.js");
    const { runFlows } = await import("../flow/run.js");
    const { createPrinter } = await import("../flow/print.js");

    let where;
    if (options.fromReport) {
      if (files.length)
        throw new UsageError("Give Arazzo files or --from-report, not both", { command: "flow" });
      const { readReport } = await import("../flow/replay.js");
      const replay = readReport(options.fromReport);
      // --workflow picks among them; --skip leaves some out
      if (!options.workflows.length)
        options.workflows = replay.workflows.filter((id) => !options.skip.includes(id));
      options.skip = [];
      options.recordedInputs = replay.inputs;
      options.recordedWorkflows = new Set(replay.workflows);
      where = await replayTargets(replay.files);
    } else where = await targetsFor(files);
    const targets = [];
    // One list of OpenAPI sources for the run: a name means one document in every output
    const sources = await createRunSources();
    for (const { location, sourceFiles } of where)
      targets.push(await loadTarget(location, sourceFiles, sources));

    const printer = createPrinter({ verbose: options.verbose });
    const { report, har } = await runFlows(targets, options, printer);
    const { summarize } = await import("../flow/model.js");
    const summary = summarize(report);
    printer.summary(summary);

    // Before the files are written: an output that can't be written must not hide how the run went
    if (report.result === "error") process.exitCode = EXIT_COULD_NOT_RUN;
    else if (report.result === "failed") process.exitCode = EXIT_FAILED;

    const { toJunit } = await import("../flow/junit.js");
    const { writeGithub } = await import("../flow/github.js");
    const { outputs } = options;
    // Each output on its own: one that can't be written is reported, and the others still are
    const write = (location, label, text) => {
      if (!location) return;
      const file = path.resolve(location);
      try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, typeof text === "function" ? text() : text, "utf8");
        info(`${label}: ${path.relative(process.cwd(), file)}`);
      } catch (err) {
        error(`${label} not written to ${location}: ${err.message}`);
        process.exitCode ||= EXIT_FAILED;
      }
    };
    if (outputs.json || outputs.html) {
      const { toCtrf } = await import("../flow/ctrf.js");
      // The HAR file as the report names it: relative to the report (the page, when only the page
      // is written), as CTRF attachments are
      const harPath =
        outputs.har &&
        path
          .relative(
            path.dirname(path.resolve(outputs.json || outputs.html)),
            path.resolve(outputs.har),
          )
          .split(path.sep)
          .join("/");
      const ctrf = toCtrf(summary, { harPath });
      write(outputs.json, "Report", `${JSON.stringify(ctrf, null, 2)}\n`);
      if (outputs.html) {
        const { toHtml, readFlowBundle } = await import("../flow/html.js");
        write(outputs.html, "HTML", () => toHtml(ctrf, targets, readFlowBundle()));
      }
    }
    write(outputs.junit, "JUnit", toJunit(summary));
    write(outputs.har, "HAR", `${JSON.stringify(har, null, 2)}\n`);
    writeGithub(summary);
  },
};
