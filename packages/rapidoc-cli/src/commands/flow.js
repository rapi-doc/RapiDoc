import fs from "node:fs";
import path from "node:path";
import { loadPortal } from "../lib/engines.js";
import { UsageError } from "../lib/errors.js";
import { info } from "../lib/output.js";
import { hasPortalConfig } from "./mock.js";

/*
 * rapidoc flow run [arazzo files]: runs Arazzo workflows against an API, as tests in CI. The runner is
 * @rapidoc/mcp's workflow runtime (the one behind <rapi-flow>'s run panel); src/flow/ loads the files
 * (load.js), reads options and their RAPIDOC_FLOW_* variables (options.js), runs and builds the report
 * (run.js), masks secrets (mask.js) and prints (print.js).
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
    "json-output": {
      type: "string",
      value: "file",
      description: "Write the JSON report to this file",
    },
    "max-steps": {
      type: "string",
      value: "n",
      description: "Steps a workflow may take, retries and gotos included (default 2000)",
    },
    "request-timeout": {
      type: "string",
      value: "ms",
      description: "How long one request may take (default 40000)",
    },
    "run-timeout": {
      type: "string",
      value: "ms",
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
    "RAPIDOC_FLOW_AUTH_BEARERAUTH=$TOKEN rapidoc flow run",
  ],

  async run({ values, positionals }) {
    const [action, ...files] = positionals;
    if (action !== "run") {
      const what = action ? `Unknown action "${action}"` : "Missing action";
      throw new UsageError(`${what}: rapidoc flow run [arazzo files]`, { command: "flow" });
    }
    const { readRunOptions } = await import("../flow/options.js");
    const options = readRunOptions(values);
    const { loadTarget } = await import("../flow/load.js");
    const { runFlows } = await import("../flow/run.js");
    const { createPrinter } = await import("../flow/print.js");

    const targets = [];
    for (const { location, sourceFiles } of await targetsFor(files))
      targets.push(await loadTarget(location, sourceFiles));

    const printer = createPrinter({ verbose: options.verbose });
    const report = await runFlows(targets, options, printer);
    printer.summary(report);

    if (options.jsonOutput) {
      const file = path.resolve(options.jsonOutput);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`, "utf8");
      info(`Report: ${path.relative(process.cwd(), file)}`);
    }
    if (report.result === "error") process.exitCode = EXIT_COULD_NOT_RUN;
    else if (report.result === "failed") process.exitCode = EXIT_FAILED;
  },
};
