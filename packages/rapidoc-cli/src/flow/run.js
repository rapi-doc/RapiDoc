import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CouldNotRunError, UsageError } from "../lib/errors.js";
import { closest } from "../lib/suggest.js";
import { isUrl } from "../validate/bundle.js";
import { createHarRecorder } from "./har.js";
import { createMasker } from "./mask.js";
import { coerceInputs, credentialEnv } from "./options.js";
import { withRecorded } from "./replay.js";
import { readTls, tlsFetch } from "./tls.js";

/*
 * Runs the workflows of loaded Arazzo files (load.js) with @rapidoc/mcp's workflow runtime, the same
 * one <rapi-flow>'s run panel uses, and collects what happened as the run model: files, workflows and
 * step attempts. The outputs are built from it: report.json (ctrf.js), JUnit XML (junit.js), the GitHub
 * output (github.js) and the terminal (print.js).
 * Timing comes from the runtime's onStepStart and onStep hooks; the request timeout and the run timeout
 * from a wrapped fetch (over node:https with mTLS, tls.js), which also records each exchange for the
 * HAR file (har.js). The user's beforeRequest, afterResponse and authenticate hooks (--hooks) go to
 * the runtime as they are, so they run as in <rapi-flow>; what authenticate returns is masked. The
 * response checks (checks.js) run through the runtime's checkResponse hook, request filling
 * (fill.js) changes the compiled manifest before the run, and coverage (coverage.js) is counted from
 * the steps afterwards. With --mock, @rapidoc/mock (mock.js) serves the sources without --server. Steps of a workflow that a step calls are recorded under the calling
 * workflow, named `callingStep › step`.
 *
 * Results: a workflow "passed", "failed" (a step's criterion, or the HTTP status of a step without
 * criteria), was "skipped" (a dependsOn workflow didn't pass), or is an "error": it couldn't run (the
 * runtime can't run it, an input is missing, the run timed out). A file that can't be loaded is an error.
 */

/** The dependsOn ids of a workflow; an entry that names another document can't run here. */
function dependencies(workflow) {
  const plain = [];
  const external = [];
  for (const entry of workflow.dependsOn || []) {
    if (typeof entry !== "string") continue;
    if (entry.startsWith("$")) external.push(entry);
    else plain.push(entry);
  }
  return { plain, external };
}

/** The workflows of one file to run, dependencies first, in the document's order otherwise. */
function selectWorkflows(arazzo, { workflows: only, skip }) {
  const all = (arazzo.workflows || []).filter((w) => w?.workflowId);
  const byId = new Map(all.map((w) => [w.workflowId, w]));
  const wanted = all.filter((w) =>
    only.length ? only.includes(w.workflowId) : !skip.includes(w.workflowId),
  );
  const ordered = [];
  const seen = new Set();
  const visit = (workflow, chain) => {
    if (seen.has(workflow.workflowId) || chain.has(workflow.workflowId)) return;
    chain.add(workflow.workflowId);
    for (const id of dependencies(workflow).plain) if (byId.has(id)) visit(byId.get(id), chain);
    chain.delete(workflow.workflowId);
    seen.add(workflow.workflowId);
    ordered.push(workflow);
  };
  for (const workflow of wanted) visit(workflow, new Set());
  return ordered;
}

/** Checks --workflow and --skip name workflows that exist in the files loaded. */
function checkSelection(targets, options) {
  const ids = new Set(
    targets.flatMap((t) => (t.arazzo?.workflows || []).map((w) => w?.workflowId).filter(Boolean)),
  );
  const unreadable = targets.some((t) => !t.arazzo);
  for (const [flag, list] of [
    ["--workflow", options.workflows],
    ["--skip", options.skip],
  ]) {
    for (const id of list) {
      if (ids.has(id) || unreadable) continue;
      if (flag === "--workflow" && options.recordedWorkflows?.has(id))
        throw new UsageError(
          `--from-report ${options.fromReport}: its workflow ${id} is no longer in the files it names`,
          { command: "flow" },
        );
      const suggestion = closest(id, [...ids]);
      throw new UsageError(
        `${flag} ${id}: no such workflow in the files run.${suggestion ? ` Did you mean ${suggestion}?` : ""}`,
        { command: "flow" },
      );
    }
  }
}

/**
 * fetch with the request timeout, stopped with the whole run when the run timeout passes. The
 * timeout covers the body too: it is read by whoever gets the response.
 */
function timedFetch(options, runSignal, fetchImpl = fetch) {
  return async (url, init = {}) => {
    const timeout = AbortSignal.timeout(options.requestTimeout);
    const signal = AbortSignal.any([timeout, runSignal]);
    const worded = (err) => {
      if (runSignal.aborted)
        return new Error(`the run took longer than ${options.runTimeout} ms (--run-timeout)`);
      if (timeout.aborted || err?.name === "TimeoutError")
        return new Error(`no response within ${options.requestTimeout} ms (--request-timeout)`);
      return err;
    };
    try {
      const response = await fetchImpl(url, { ...init, signal });
      const readText = response.text.bind(response);
      response.text = () =>
        readText().catch((err) => {
          throw worded(err);
        });
      return response;
    } catch (err) {
      throw worded(err);
    }
  };
}

/** Exit code 3: the test setup is broken, not the API. */
const couldNotRun = (message) => new CouldNotRunError(message);

/** --server names a source of the files run; --input, an input some workflow declares. */
function checkNames(targets, options, reporter) {
  if (targets.some((t) => !t.sources)) return;
  const sources = [...new Set(targets.flatMap((t) => t.sources.map((s) => s.name)))];
  for (const name of Object.keys(options.servers)) {
    if (sources.includes(name)) continue;
    const suggestion = closest(name, sources);
    throw new UsageError(
      `--server ${name}=…: no source description is named ${name} in the files run (${sources.join(", ")}).${suggestion ? ` Did you mean ${suggestion}?` : ""}`,
      { command: "flow" },
    );
  }
  const workflows = targets.flatMap((t) => t.arazzo.workflows || []);
  // Inputs given by a $ref can't be listed here
  if (workflows.some((w) => w?.inputs && !w.inputs.properties)) return;
  const declared = new Set(workflows.flatMap((w) => Object.keys(w?.inputs?.properties || {})));
  for (const name of Object.keys(options.inputs.values)) {
    if (!declared.has(name))
      reporter.warning?.(`--input ${name}: no workflow of the files run has an input ${name}`);
  }
}

const HOOKS = ["beforeRequest", "afterResponse", "authenticate"];

/**
 * The --hooks module: `beforeRequest`, `afterResponse` and `authenticate`, as named exports or on the
 * default export (the module <rapi-flow>'s hooks property takes). One that can't be loaded stops the
 * run (exit 3).
 * @returns {Promise<{ beforeRequest?: Function, afterResponse?: Function, authenticate?: Function }>}
 */
async function loadHooks(file) {
  if (!file) return {};
  const location = path.resolve(file);
  if (!fs.existsSync(location)) throw couldNotRun(`--hooks ${file}: file not found`);
  let module;
  try {
    module = await import(pathToFileURL(location).href);
  } catch (err) {
    throw couldNotRun(`--hooks ${file}: ${err.message}`);
  }
  const source = module.default && typeof module.default === "object" ? module.default : module;
  const hooks = {};
  for (const name of HOOKS) {
    if (source[name] === undefined) continue;
    if (typeof source[name] !== "function")
      throw couldNotRun(`--hooks ${file}: ${name} is not a function`);
    hooks[name] = source[name];
  }
  if (!Object.keys(hooks).length)
    throw couldNotRun(`--hooks ${file} exports none of ${HOOKS.join(", ")}`);
  return hooks;
}

/**
 * Builds each loadable file's manifest and runtime; a file that fails gets `error`.
 * @param {{ urlOf: (location: string) => string | undefined } | null} flowMock with --mock
 */
async function prepare(targets, options, env, flowMock) {
  const mcp = await import("@rapidoc/mcp");
  const prepared = [];
  for (const target of targets) {
    if (target.error) {
      prepared.push({ target, error: target.error });
      continue;
    }
    const [first, ...rest] = target.sources;
    const problems = new Map();
    // A source another file of the run took the name of goes by its name in the run
    const renamed = Object.entries(target.sourceNames || {}).some(([own, name]) => own !== name);
    let manifest;
    try {
      manifest = mcp.buildMcpManifest(first.spec, {
        arazzo: target.arazzo,
        arazzoSources: target.arazzoSources,
        sourceName: first.name,
        sources: Object.fromEntries(rest.map((s) => [s.name, s.spec])),
        ...(isUrl(first.location) && { specUrl: first.location }),
        sourceUrls: Object.fromEntries(
          rest.filter((s) => isUrl(s.location)).map((s) => [s.name, s.location]),
        ),
        includeOperations: false,
        ...(renamed && { sourceNames: target.sourceNames }),
        onProblem: (p) => {
          if (p.workflowId) problems.set(p.workflowId, p.reasons.join("; "));
        },
      });
    } catch (err) {
      prepared.push({ target, error: `${target.file}: ${err.message}` });
      continue;
    }
    const baseUrls = {};
    const mocked = new Set();
    const locationOf = new Map(target.sources.map((s) => [s.name, s.location]));
    for (const name of Object.keys(manifest.sources || {})) {
      const mockUrl = !options.servers[name] && flowMock?.urlOf(locationOf.get(name));
      if (options.servers[name]) baseUrls[name] = options.servers[name];
      else if (mockUrl) {
        baseUrls[name] = mockUrl;
        mocked.add(name);
      }
    }
    const missing = mcp.sourcesWithoutBaseUrl(manifest, baseUrls);
    if (missing.length) {
      prepared.push({
        target,
        error: `no server for ${missing.map((n) => `"${n}"`).join(", ")}: its OpenAPI document names no absolute server URL. Pass ${missing.map((n) => `--server ${n}=<url>`).join(" ")}`,
      });
      continue;
    }
    if (options.fillRequests) {
      const { fillRequests } = await import("./fill.js");
      fillRequests(manifest, target.sources);
    }
    const credentials = mcp.credentialsFromEnv(manifest, credentialEnv(env));
    prepared.push({ target, manifest, problems, baseUrls, credentials, mocked });
  }
  return prepared;
}

/**
 * Warnings about credentials: a RAPIDOC_FLOW_AUTH_* variable that no security scheme reads (a typo, a
 * scheme id spelled as written rather than in UPPER_SNAKE), and files whose API has security schemes
 * when no variable gives them a credential.
 */
function credentialWarnings(prepared, env, mcp, hasAuthenticate) {
  const warnings = [];
  const known = new Set();
  for (const p of prepared) {
    if (!p.manifest) continue;
    const names = Object.values(mcp.credentialEnvNames(p.manifest))
      .flat()
      .map((name) => name.replace(/^MCP_AUTH_/, "RAPIDOC_FLOW_AUTH_"));
    for (const name of names) known.add(name);
    if (names.length && !Object.keys(p.credentials).length && !hasAuthenticate)
      warnings.push(`${p.target.file}: no credentials set; its API reads ${names.join(", ")}`);
  }
  for (const key of Object.keys(env)) {
    if (!key.startsWith("RAPIDOC_FLOW_AUTH_") || known.has(key) || !known.size) continue;
    const suggestion = closest(key, [...known]);
    warnings.push(
      `${key} is read by no security scheme of the APIs run.${suggestion ? ` Did you mean ${suggestion}?` : ""}`,
    );
  }
  return warnings;
}

/**
 * @param {import("./load.js").FlowTarget[]} targets
 * @param {ReturnType<import("./options.js").readRunOptions>} options
 * @param {object} [reporter] terminal callbacks: fileError, workflowStart, step, workflowEnd
 * @param {object} [env]
 * @returns {Promise<{ report: object, har: object }>} the run model and the HAR document
 */
export async function runFlows(targets, options, reporter = {}, env = process.env) {
  checkSelection(targets, options);
  checkNames(targets, options, reporter);
  const mcp = await import("@rapidoc/mcp");
  const pkg = (await import("../../package.json", { with: { type: "json" } })).default;
  const userHooks = await loadHooks(options.hooks);
  const tls = readTls(options.tls);
  const { createResponseChecker } = await import("./checks.js");
  const started = Date.now();
  let flowMock = null;
  if (options.mock) {
    const { startFlowMock } = await import("./mock.js");
    try {
      flowMock = await startFlowMock(
        targets.filter((t) => !t.error),
        options.servers,
        reporter,
      );
    } catch (err) {
      throw couldNotRun(`--mock: ${err.message}`);
    }
  }
  try {
    return await runPrepared(targets, options, reporter, env, {
      mcp,
      pkg,
      userHooks,
      tls,
      createResponseChecker,
      started,
      flowMock,
    });
  } finally {
    await flowMock?.close();
  }
}

async function runPrepared(targets, options, reporter, env, context) {
  const { mcp, pkg, userHooks, tls, createResponseChecker, started, flowMock } = context;
  const { createMcpRuntime } = mcp;
  const prepared = await prepare(targets, options, env, flowMock);

  for (const text of credentialWarnings(prepared, env, mcp, Boolean(userHooks.authenticate)))
    reporter.warning?.(text);

  const masker = createMasker({
    manifests: prepared.filter((p) => p.manifest).map((p) => p.manifest),
    credentials: Object.assign({}, ...prepared.map((p) => p.credentials || {})),
    enabled: options.maskSecrets,
  });
  const servers = {};
  for (const p of prepared) {
    for (const [name, source] of Object.entries(p.manifest?.sources || {}))
      servers[name] ??= p.baseUrls[name] || source.baseUrl;
  }

  const run = new AbortController();
  const timer = setTimeout(() => run.abort(), options.runTimeout);
  timer.unref?.();
  const recorder = createHarRecorder({ masker });
  const fetchImpl = recorder.wrap(timedFetch(options, run.signal, tls ? tlsFetch(tls) : fetch));
  // What authenticate returns is a credential like any other: masked everywhere
  const hooks = { ...userHooks };
  if (userHooks.authenticate) {
    hooks.authenticate = async (info) => {
      const result = await userHooks.authenticate(info);
      masker.addCredential(result);
      return result;
    };
  }
  // Asked once per run for the files of the same APIs; a file of other APIs asks again, since a
  // scheme of the same name there is another credential
  const authCaches = new Map();
  const authCacheFor = (sources) => {
    const key = sources
      .map((s) => s.name)
      .sort()
      .join("\n");
    if (!authCaches.has(key)) authCaches.set(key, new Map());
    return authCaches.get(key);
  };

  const files = [];
  try {
    for (const p of prepared) {
      const file = { file: p.target.file, workflows: [] };
      files.push(file);
      if (p.error) {
        file.error = p.error;
        reporter.fileError?.(file);
        continue;
      }
      const runtime = createMcpRuntime(p.manifest, {
        credentials: p.credentials,
        baseUrls: p.baseUrls,
        externalHosts: ["*"],
        fetch: fetchImpl,
      });
      const results = new Map();
      const checkResponse = createResponseChecker({
        sources: p.target.sources,
        severity: options.severity,
        allowAdditionalProperties: options.allowAdditionalProperties,
      });
      // The workflows of this file that finished, for $workflows.<id> expressions
      const workflowsCtx = {};
      const authCache = authCacheFor(p.target.sources);
      // A mocked step's x-mock-server-status-code, asked of the mock with Prefer: code=
      const mockHeaders = p.mocked.size ? mockStatusHeaders(p, mcp.pickStatusCode) : {};
      for (const workflow of selectWorkflows(p.target.arazzo, options)) {
        const entry = await runOne({
          workflow,
          file,
          prepared: p,
          runtime,
          options,
          masker,
          results,
          signal: run.signal,
          reporter,
          recorder,
          describeFailure: mcp.describeFailure,
          hooks: { ...hooks, checkResponse, authCache, workflows: workflowsCtx, ...mockHeaders },
        });
        results.set(workflow.workflowId, entry.result);
        file.workflows.push(entry);
        reporter.workflowEnd?.(entry, file);
      }
    }
  } finally {
    clearTimeout(timer);
  }

  const all = files.flatMap((f) => f.workflows);
  const count = (result) => all.filter((w) => w.result === result).length;
  const totals = {
    workflows: all.length,
    passed: count("passed"),
    failed: count("failed"),
    errors: count("error") + files.filter((f) => f.error).length,
    skipped: count("skipped"),
  };
  const report = {
    tool: { name: "@rapidoc/cli", version: pkg.version },
    startedAt: new Date(started).toISOString(),
    durationMs: Date.now() - started,
    result: totals.errors ? "error" : totals.failed ? "failed" : "passed",
    totals,
    servers: masker.deep(servers),
    ...(flowMock?.mocked.length && { mocked: flowMock.mocked }),
    files,
  };
  if (options.coverage) {
    const { coverageOf } = await import("./coverage.js");
    report.coverage = coverageOf(
      prepared.filter((p) => p.manifest).flatMap((p) => p.target.sources),
      all,
    );
  }
  return { report, har: recorder.toHar(pkg.version, report.servers) };
}

/** The requestHeaders hook that sends a mocked step's x-mock-server-status-code as Prefer: code=. */
function mockStatusHeaders(prepared, pickStatusCode) {
  const steps = new Map();
  for (const [key, step] of rawStepsOf(prepared.target)) {
    if (step["x-mock-server-status-code"] !== undefined)
      steps.set(key, step["x-mock-server-status-code"]);
  }
  if (!steps.size) return {};
  return {
    requestHeaders: ({ workflowId, stepId, attempt, operation }) => {
      if (!prepared.mocked.has(operation?.source)) return undefined;
      const code = pickStatusCode(steps.get(`${workflowId}#${stepId}`) ?? "", attempt - 1);
      return code ? { Prefer: `code=${code}` } : undefined;
    },
  };
}

/**
 * A file's steps as written, by `workflowId#stepId`, with those of the Arazzo files it calls under
 * the ids the manifest gives their workflows (`<source name>.<workflowId>`, nested sources adding
 * theirs), which are the ids the runtime reports.
 */
function rawStepsOf(target) {
  const steps = new Map();
  const visit = (arazzo, arazzoSources, prefix) => {
    for (const workflow of arazzo?.workflows || []) {
      for (const step of workflow?.steps || [])
        if (step?.stepId) steps.set(`${prefix}${workflow.workflowId}#${step.stepId}`, step);
    }
    for (const [name, source] of Object.entries(arazzoSources || {}))
      visit(source.arazzo, source.arazzoSources, `${prefix}${name}.`);
  };
  visit(target.arazzo, target.arazzoSources, "");
  return steps;
}

async function runOne({
  workflow,
  file,
  prepared,
  runtime,
  options,
  masker,
  results,
  signal,
  reporter,
  recorder,
  describeFailure,
  hooks,
}) {
  const { manifest, problems } = prepared;
  const lines = prepared.target.lines?.[workflow.workflowId];
  const id = workflow.workflowId;
  const compiled = manifest.workflows?.[id];
  const schema = compiled?.inputs || {};
  // A replay (--from-report) starts from the inputs the report recorded
  const recorded = options.recordedInputs?.get(`${file.file}#${id}`);
  const inputs = coerceInputs(schema, withRecorded(options.inputs, recorded));
  masker.addSecretInputs(schema, inputs);
  const entry = {
    workflowId: id,
    result: "passed",
    inputs: masker.inputs(schema, inputs),
    outputs: null,
    ...(lines?.line && { line: lines.line }),
    startedAt: new Date().toISOString(),
    durationMs: 0,
    steps: [],
  };
  const stop = (result, reason) => {
    entry.result = result;
    entry.error = reason;
    return entry;
  };

  const deps = dependencies(workflow);
  if (deps.external.length)
    return stop(
      "error",
      `dependsOn ${deps.external.join(", ")}: another document's workflows can't run here`,
    );
  const notPassed = deps.plain.filter((d) => results.has(d) && results.get(d) !== "passed");
  if (notPassed.length)
    return stop("skipped", `dependsOn ${notPassed.join(", ")}, which did not pass`);
  if (problems.has(id)) return stop("error", `can't run: ${problems.get(id)}`);
  const tool = manifest.tools.find((t) => t.workflow === id);
  if (!tool) return stop("error", "can't run: not in the compiled workflows");
  if (signal.aborted)
    return stop("error", `the run took longer than ${options.runTimeout} ms (--run-timeout)`);

  reporter.workflowStart?.(entry, file);
  const pageref = `${file.file}#${id}`;
  recorder.page(pageref, entry.startedAt);
  const rawSteps = rawStepsOf(prepared.target);
  const began = Date.now();
  // When each step started: a step that calls a workflow is still running while that one's run
  const startedAt = new Map();
  // Where each step of a called workflow was called from, to name it `callingStep › step`
  const calledFrom = new Map();
  const nameOf = (e) => {
    const parts = [e.stepId];
    for (let from = e.calledFrom; from; from = calledFrom.get(`${from.workflowId}#${from.stepId}`))
      parts.unshift(from.stepId);
    return parts.join(" › ");
  };
  const result = await runtime.callTool(tool.name, inputs, {
    signal,
    maxStepRuns: options.maxSteps,
    ...hooks,
    onStepStart: (e) => {
      if (e.calledFrom) calledFrom.set(`${e.workflowId}#${e.stepId}`, e.calledFrom);
      startedAt.set(`${e.workflowId}#${e.stepId}`, Date.now());
      recorder.take();
    },
    onStep: (e) => {
      const compiledStep = manifest.workflows?.[e.workflowId]?.steps?.find(
        (s) => s.stepId === e.stepId,
      );
      const op = compiledStep?.operation;
      const raw = rawSteps.get(`${e.workflowId}#${e.stepId}`) || {};
      const passed = e.outcome === "success";
      // The response checks, the one that failed the step first; then those that only warn
      const responseChecks = masker.deep(e.checks || []);
      const blocking = responseChecks.find((c) => !c.passed && c.severity === "error");
      // The runtime says what failed the step: a check, when the success criteria passed
      const criteriaPassed = passed || e.failedBy === "check";
      const checks = [
        {
          check: "SUCCESS_CRITERIA_CHECK",
          passed: criteriaPassed,
          severity: "error",
          ...(!criteriaPassed && {
            message: masker.text(
              e.failedCriterion ? describeFailure(e.failedCriterion, e.got) : "failed",
            ),
          }),
        },
        ...responseChecks.filter((c) => c === blocking),
        ...responseChecks.filter((c) => c !== blocking),
      ];
      const stepId = nameOf(e);
      const stepStarted = startedAt.get(`${e.workflowId}#${e.stepId}`) ?? Date.now();
      // The step's request, and a first one a 401 had sent again; harEntry is the last
      let harEntry;
      for (const exchange of recorder.take()) {
        harEntry = recorder.add(exchange, {
          pageref,
          workflowId: id,
          stepId,
          attempt: e.attempt,
          result: passed ? "passed" : "failed",
          checks,
          source: op?.source,
        });
      }
      // The step's line in the file run. A step of a workflow of another Arazzo file has none
      // there: it gets the line of the step that called it, which is where to look in this file
      let line;
      for (let at = e; at && !line; at = calledFrom.get(`${at.workflowId}#${at.stepId}`))
        line = prepared.target.lines?.[at.workflowId]?.steps?.[at.stepId];
      const step = {
        stepId,
        attempt: e.attempt,
        ...(line && { line }),
        ...(e.calledFrom && { workflowId: e.workflowId }),
        result: passed ? "passed" : "failed",
        ...(e.workflow
          ? { calls: e.workflow, operation: null }
          : {
              operation: {
                source: op?.source,
                ...(raw.operationId && { operationId: raw.operationId }),
                method: op?.method,
                ...(op?.url ? { url: op.url } : { path: op?.path }),
              },
            }),
        ...(compiledStep?.filled && { filled: compiledStep.filled }),
        startedAt: new Date(stepStarted).toISOString(),
        durationMs: Date.now() - stepStarted,
        status: e.response?.status ?? null,
        checks,
        outputs: e.outputs === undefined ? null : masker.deep(e.outputs),
        action: e.action || null,
        request: masker.request(e.request) || null,
        response: masker.response(e.response) || null,
        ...(harEntry !== undefined && { harEntry }),
      };
      entry.steps.push(step);
      reporter.step?.(step, entry);
    },
  });
  entry.durationMs = Date.now() - began;
  const reached = new Set(entry.steps.map((s) => s.stepId));
  const notRun = (workflow.steps || []).map((s) => s.stepId).filter((s) => !reached.has(s));
  if (notRun.length) entry.stepsNotRun = notRun;
  // A run that timed out says nothing about the API: the test setup has to change
  if (signal.aborted)
    return stop("error", `the run took longer than ${options.runTimeout} ms (--run-timeout)`);
  if (result.isError) {
    const failure = result.failure || {};
    const message = masker.text(
      failure.kind === "step"
        ? `at step ${failure.stepId}: ${failure.reason}`
        : (result.content?.[0]?.text || "failed").split("\n")[0],
    );
    // Nothing was sent: an input is missing, or the run was stopped before the first step
    const hint = failure.missingInputs
      ? `: pass ${failure.missingInputs.map((name) => `--input ${name}=…`).join(" ")}`
      : "";
    return stop(entry.steps.length ? "failed" : "error", message + hint);
  }
  entry.outputs = masker.deep(result.structuredContent ?? null);
  return entry;
}
