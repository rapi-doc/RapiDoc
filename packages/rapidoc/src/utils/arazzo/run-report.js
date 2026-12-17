/*
 * Reads the output of `rapidoc flow run` back as runs `<rapi-flow>` can show: the CTRF report
 * (report.json, RapiDoc's fields under extra["rapidoc.flow"]) or the HAR file (run.har, with its
 * `_workflowId`, `_stepId`, `_attempt`, `_result` and `_checks` fields). Both give, per workflow
 * run, a log in the shape of a live run's (one entry per attempt) and each step's result; only the
 * report has the inputs, the outputs, the steps the run never reached and a log entry for a step
 * that calls a workflow (the HAR, a list of requests, only says how such a step ended). No DOM, no
 * imports.
 */

const NS = "rapidoc.flow";
/** The version of the fields under extra["rapidoc.flow"] this reads (the CLI's FLOW_FORMAT_VERSION). */
const FORMAT_VERSION = 1;

/** A step of a called workflow is named `callingStep › step`: its own steps are not this diagram's. */
const SUB_STEP = " › ";

/**
 * @typedef {object} RunLogEntry one attempt of a step, as a live run's `onStep` gives it
 * @property {string} stepId
 * @property {number} attempt
 * @property {"success" | "failure"} outcome
 * @property {{ method: string, url: string, headers?: object, body?: unknown }} [request]
 * @property {{ status: number, headers?: object, body?: unknown }} [response]
 * @property {string} [failedCriterion] the first check that failed
 * @property {string} [got] what a live run's step found where a success criterion failed
 * @property {{ type: string, stepId?: string, workflowId?: string } | null} [action]
 * @property {object} [outputs]
 * @property {string} [source] the step's source description
 * @property {string} [workflow] the workflow a step calls; it sends no request of its own
 * @property {number} [durationMs] how long the attempt took: the request and its checks; for a step
 *   that calls a workflow, the steps it ran
 *
 * @typedef {object} RecordedRun one workflow run
 * @property {string} file the Arazzo file, as the run named it
 * @property {string} workflowId
 * @property {"passed" | "failed" | "skipped" | "error"} status
 * @property {string} [message] why it failed or could not run
 * @property {object} [inputs] the inputs it ran with (secrets masked); report only
 * @property {object} [outputs] its outputs; report only
 * @property {Record<string, { status: string, attempts: number }>} steps by step id
 * @property {RunLogEntry[]} log every attempt, in the order they ran
 *
 * @typedef {object} RunReport
 * @property {"ctrf" | "har"} format
 * @property {string} [tool] what wrote it, with its version
 * @property {number} [start] when the run started, ms since the epoch
 * @property {string[]} mocked the sources `flow run --mock` answered
 * @property {RecordedRun[]} runs
 */

/**
 * A report.json or run.har of `rapidoc flow run`, as text or parsed.
 * @returns {RunReport}
 * @throws {Error} worded for the reader, when it is neither, when another tool wrote it (a CTRF
 *   report without RapiDoc's fields, a browser's HAR) or when a newer `rapidoc` did
 */
export function readRunReport(input) {
  let data = input;
  if (typeof input === "string") {
    try {
      data = JSON.parse(input);
    } catch {
      throw new Error("not JSON: expected the report.json or run.har of rapidoc flow run");
    }
  }
  if (data?.reportFormat === "CTRF" && Array.isArray(data.results?.tests)) return fromCtrf(data);
  if (Array.isArray(data?.log?.entries)) return fromHar(data);
  throw new Error("expected the report.json (CTRF) or run.har of rapidoc flow run");
}

/**
 * The run of a workflow in a report, for the Arazzo document shown. A run's file must be that
 * document: at least its file name (the last path segment) is the shown one's, and of several such
 * runs the one whose path ends most like it. A run that names no file matches any document, after
 * those; without a document to compare with, the first run of that id.
 * @param {RunReport} report
 * @param {string} workflowId
 * @param {string} [arazzoUrl] the document shown
 * @returns {RecordedRun | null}
 */
export function findRecordedRun(report, workflowId, arazzoUrl = "") {
  const runs = (report?.runs || []).filter((r) => r.workflowId === workflowId);
  const shown = arazzoUrl ? pathSegments(arazzoUrl) : [];
  if (!shown.length) return runs[0] || null;
  let best = null;
  let bestScore = -1;
  for (const run of runs) {
    let score = 0;
    if (run.file) {
      const file = pathSegments(run.file);
      while (
        score < file.length &&
        score < shown.length &&
        file[file.length - 1 - score] === shown[shown.length - 1 - score]
      )
        score++;
      // another file's workflow of the same id
      if (score < 1) continue;
    }
    if (score > bestScore) [best, bestScore] = [run, score];
  }
  return best;
}

function pathSegments(location) {
  let path = String(location);
  try {
    path = decodeURIComponent(new URL(path, "file:///").pathname);
  } catch {
    // a path as it is
  }
  return path.split(/[\\/]/).filter((s) => s && s !== "." && s !== "..");
}

function fromCtrf(doc) {
  const results = doc.results;
  const extra = results.extra?.[NS];
  // Another tool's CTRF report has tests, not workflow runs: no attempts, requests or responses
  if (!extra || typeof extra !== "object")
    throw new Error(
      `this CTRF report was not written by rapidoc flow run (it has no "${NS}" fields)`,
    );
  if (extra.formatVersion > FORMAT_VERSION)
    throw new Error(
      `this report was written by a newer rapidoc (format ${extra.formatVersion}, this one reads ${FORMAT_VERSION}): update rapidoc to show it`,
    );
  const runs = results.tests.map((test) => {
    const steps = {};
    const log = [];
    for (const step of test.steps || []) {
      // a step is known by its id
      if (!step || typeof step.name !== "string" || !step.name) continue;
      const flow = step.extra?.[NS] || {};
      const attempts = Array.isArray(flow.attempts) ? flow.attempts : [];
      if (!step.name.includes(SUB_STEP))
        steps[step.name] = { status: step.status, attempts: attempts.length };
      for (const a of attempts) {
        log.push({
          stepId: step.name,
          attempt: a.attempt,
          outcome: a.result === "passed" ? "success" : "failure",
          ...(a.request && { request: a.request }),
          ...(a.response && { response: a.response }),
          ...(failedCheck(a.checks) && { failedCriterion: failedCheck(a.checks) }),
          ...(a.action && { action: a.action }),
          ...(a.outputs && { outputs: a.outputs }),
          ...(flow.operation?.source && { source: flow.operation.source }),
          // A step that calls a workflow, as a live run's event names it
          ...(flow.calls && { workflow: flow.calls }),
          ...(typeof a.durationMs === "number" && { durationMs: a.durationMs }),
          // By when it started; a calling step starts before its sub-steps (moved after them below)
          order: [Date.parse(a.startedAt) || 0, flow.calls ? 0 : 1, a.harEntry ?? log.length],
        });
      }
    }
    // The report lists a step once with all its attempts: put the attempts back in the order they ran
    log.sort(
      (x, y) => x.order[0] - y.order[0] || x.order[1] - y.order[1] || x.order[2] - y.order[2],
    );
    for (const entry of log) delete entry.order;
    // A calling step is listed after its sub-steps, as a live run's log has it: it ends after them.
    // Each attempt moves past its own sub-steps only: they end where the next entry of another
    // step, or the calling step's next attempt, begins.
    const moved = new Set();
    for (let i = 0; i < log.length;) {
      const entry = log[i];
      const prefix = `${entry.stepId}${SUB_STEP}`;
      let end = i;
      if (entry.workflow && !moved.has(entry))
        while (log[end + 1]?.stepId.startsWith(prefix)) end++;
      if (end === i) {
        i++;
        continue;
      }
      moved.add(entry);
      // the entry now at i is its first sub-step, which may call a workflow itself: looked at next
      log.splice(end, 0, ...log.splice(i, 1));
    }
    const testExtra = test.extra?.[NS] || {};
    return {
      file: test.filePath || test.suite?.[0] || "",
      workflowId: test.name,
      status: test.rawStatus === "error" ? "error" : test.status,
      ...(test.message && { message: test.message }),
      ...(test.parameters && { inputs: test.parameters }),
      ...(testExtra.outputs && { outputs: testExtra.outputs }),
      steps,
      log,
    };
  });
  return {
    format: "ctrf",
    tool: [results.tool?.name, results.tool?.version].filter(Boolean).join(" "),
    ...(results.summary?.start && { start: results.summary.start }),
    mocked: extra.mocked || [],
    runs,
  };
}

function fromHar(har) {
  const byPage = new Map();
  // A browser's HAR has requests, but nothing says which step of which workflow sent them
  if (har.log.entries.length && !har.log.entries.some((e) => e?._workflowId))
    throw new Error(
      "this HAR was not written by rapidoc flow run (its entries name no workflow or step)",
    );
  for (const entry of har.log.entries) {
    if (!entry?._workflowId || typeof entry._stepId !== "string" || !entry._stepId) continue;
    const page = entry.pageref || entry._workflowId;
    if (!byPage.has(page)) byPage.set(page, []);
    byPage.get(page).push(entry);
  }
  const runs = [...byPage].map(([page, entries]) => {
    const at = page.lastIndexOf("#");
    const steps = {};
    // An attempt whose request got a 401 and was sent again with new credentials has two entries,
    // one after the other with the same step and attempt: the last exchange is the attempt's
    const exchanges = entries.filter((entry, i) => {
      const next = entries[i + 1];
      return !(
        next &&
        next._stepId === entry._stepId &&
        (next._attempt || 1) === (entry._attempt || 1)
      );
    });
    const log = exchanges.map((entry) => {
      const outcome = entry._result === "passed" ? "success" : "failure";
      const status = outcome === "success" ? "passed" : "failed";
      const sub = entry._stepId.indexOf(SUB_STEP);
      if (sub < 0) {
        steps[entry._stepId] = { status, attempts: (steps[entry._stepId]?.attempts || 0) + 1 };
      } else {
        // A step that calls a workflow sends no request, so it has no entry of its own: it ended
        // as the last attempt of the steps it ran did
        const parent = entry._stepId.slice(0, sub);
        steps[parent] = { status, attempts: 1 };
      }
      const failed = failedCheck(entry._checks);
      return {
        stepId: entry._stepId,
        attempt: entry._attempt || 1,
        outcome,
        ...(entry.time >= 0 && { durationMs: Math.round(entry.time) }),
        request: {
          method: entry.request?.method,
          url: entry.request?.url,
          headers: headerObject(entry.request?.headers),
          ...(entry.request?.postData?.text !== undefined && {
            body: parseBody(entry.request.postData.text),
          }),
        },
        ...(entry.response?.status > 0 && {
          response: {
            status: entry.response.status,
            headers: headerObject(entry.response.headers),
            body: harResponseBody(entry.response.content),
          },
        }),
        ...(failed && { failedCriterion: failed }),
        ...(entry._source && { source: entry._source }),
      };
    });
    const last = log.at(-1);
    return {
      file: at > 0 ? page.slice(0, at) : "",
      workflowId: entries[0]._workflowId,
      status: last?.outcome === "success" ? "passed" : "failed",
      steps,
      log,
    };
  });
  const start = Date.parse(har.log.pages?.[0]?.startedDateTime || "");
  return {
    format: "har",
    tool: [har.log.creator?.name, har.log.creator?.version].filter(Boolean).join(" "),
    ...(Number.isFinite(start) && { start }),
    mocked: [],
    runs,
  };
}

/** The first check that failed at error level: its message (the criterion), else its name. */
function failedCheck(checks) {
  const failed = (checks || []).find((c) => c && c.passed === false && c.severity !== "warn");
  return failed ? failed.message || failed.check : "";
}

function headerObject(list) {
  const headers = {};
  for (const h of list || []) if (h?.name) headers[h.name] = h.value;
  return headers;
}

function parseBody(text) {
  if (typeof text !== "string" || !text) return text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function harResponseBody(content) {
  if (!content || content.text === undefined) return undefined;
  if (content.encoding === "base64") return `(${content.mimeType || "binary"}, base64)`;
  return parseBody(content.text);
}
