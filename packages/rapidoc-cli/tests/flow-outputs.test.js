import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { toCtrf } from "../src/flow/ctrf.js";
import { annotations, escapeData, escapeProperty, stepSummary } from "../src/flow/github.js";
import { toHtml } from "../src/flow/html.js";
import { toJunit } from "../src/flow/junit.js";
import { clipBody, summarize } from "../src/flow/model.js";

/*
 * The outputs of `flow run` (model.js and the writers over it), mostly from hand-built run models:
 * the cases a real run reaches only with a contrived API. flow.test.js runs the command end to end.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(here, "../src/index.js");
const ARAZZO = path.join(here, "fixtures/flow/shop.arazzo.yaml");

function run(args) {
  return new Promise((resolve) => {
    const child = spawn("node", [CLI_PATH, ...args], {
      env: { ...process.env, NO_COLOR: "1", GITHUB_ACTIONS: "" },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-flow-outputs-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** One attempt of a step, as run.js records it. */
const attempt = (stepId, result, more = {}) => ({
  stepId,
  attempt: 1,
  result,
  operation: { source: "shop", method: "GET", path: "/items/{id}" },
  startedAt: "2026-01-01T00:00:00.000Z",
  durationMs: 10,
  status: result === "passed" ? 200 : 500,
  checks: [
    {
      check: "SUCCESS_CRITERIA_CHECK",
      passed: result === "passed",
      severity: "error",
      ...(result !== "passed" && { message: "expected $statusCode == 200, got HTTP 500" }),
    },
  ],
  outputs: null,
  action: null,
  request: { method: "GET", url: "https://api.example.com/items/1", headers: {} },
  response: { status: result === "passed" ? 200 : 500, headers: {}, body: "" },
  ...more,
});

const workflow = (workflowId, result, steps, more = {}) => ({
  workflowId,
  result,
  inputs: {},
  outputs: null,
  startedAt: "2026-01-01T00:00:00.000Z",
  durationMs: 1250,
  steps,
  ...more,
});

/** A run model with the totals run.js would give it. */
function report(files) {
  const all = files.flatMap((f) => f.workflows);
  const count = (result) => all.filter((w) => w.result === result).length;
  const totals = {
    workflows: all.length,
    passed: count("passed"),
    failed: count("failed"),
    errors: count("error") + files.filter((f) => f.error).length,
    skipped: count("skipped"),
  };
  return {
    tool: { name: "@rapidoc/cli", version: "1.0.0" },
    startedAt: "2026-01-01T00:00:00.000Z",
    durationMs: 2500,
    result: totals.errors ? "error" : totals.failed ? "failed" : "passed",
    totals,
    servers: { shop: "https://api.example.com" },
    files,
  };
}

const one = (...workflows) => summarize(report([{ file: "shop.arazzo.yaml", workflows }]));

/** Stopped by --max-steps in a goto loop: failed, though every step's last attempt passed. */
const looping = () =>
  workflow(
    "loop",
    "failed",
    [
      attempt("first", "passed"),
      attempt("second", "passed"),
      attempt("first", "passed", { attempt: 2 }),
    ],
    { error: "took more than 3 steps (--max-steps)", line: 12 },
  );

test("the model: steps from attempts, the step a workflow failed at, totals", () => {
  const retried = workflow("retry", "failed", [
    attempt("a", "failed"),
    attempt("a", "passed", { attempt: 2 }),
    attempt("b › inner", "passed"),
    attempt("b", "failed", {
      checks: [
        { check: "SUCCESS_CRITERIA_CHECK", passed: true, severity: "error" },
        { check: "HEADER_CHECK", passed: false, severity: "warn", message: "only a warning" },
        { check: "SCHEMA_CHECK", passed: false, severity: "error", message: "/id is missing" },
      ],
    }),
  ]);
  const summary = summarize(
    report([
      { file: "a.arazzo.yaml", workflows: [retried, workflow("ok", "passed", [])] },
      { file: "broken.arazzo.yaml", error: "file not found", workflows: [] },
      {
        file: "b.arazzo.yaml",
        workflows: [
          workflow("later", "skipped", [], { error: "dependsOn retry, which did not pass" }),
          workflow("noServer", "error", [], { error: "can't run: no server" }),
          workflow("timedOut", "error", [attempt("slow", "passed")], { error: "took too long" }),
        ],
      },
    ]),
  );
  const [entry] = summary.files[0].workflows;
  assert.deepEqual(
    entry.steps.map((s) => [s.stepId, s.status, s.attempts.length, s.durationMs]),
    [
      ["a", "passed", 2, 20],
      ["b › inner", "passed", 1, 10],
      ["b", "failed", 1, 10],
    ],
  );
  assert.equal(entry.failedStep.stepId, "b");
  assert.equal(entry.failedStep.failedCheck.check, "SCHEMA_CHECK", "a check that warns fails none");
  assert.equal(
    summarize(report([{ file: "f", workflows: [looping()] }])).files[0].workflows[0].failedStep,
    undefined,
  );
  assert.deepEqual(summary.totals, {
    workflows: 5,
    ran: 3,
    passed: 1,
    failed: 1,
    skipped: 1,
    couldNotRun: 2,
    fileErrors: 1,
    errors: 3,
  });
  assert.equal(summary.result, "error");
  assert.equal(summary.files[1].totals.errors, 1);
  assert.equal(summary.files[2].totals.skipped, 1);

  assert.equal(clipBody({ a: 1 }, 600), '{\n  "a": 1\n}');
  assert.equal(clipBody("abcdef", 3), "abc… (6 characters)");
  assert.equal(clipBody(null, 3), "");
});

test("JUnit: a workflow that failed with no failed step is a failure of its own", () => {
  const xml = toJunit(one(looping()));
  assert.match(
    xml,
    /<testsuite name="shop\.arazzo\.yaml#loop" tests="3" failures="1" errors="0" skipped="0" time="1\.250" timestamp="2026-01-01T00:00:00\.000Z" file="shop\.arazzo\.yaml">/,
  );
  assert.match(
    xml,
    /<testcase name="loop" classname="shop\.arazzo\.yaml#loop" time="0\.000">\n {6}<failure message="took more than 3 steps \(--max-steps\)"\/>\n {4}<\/testcase>/,
  );
  assert.match(xml, /<testsuites name="rapidoc flow run" tests="3" failures="1" errors="0"/);
  // a workflow that failed at a step has that step's failure only
  const atStep = toJunit(one(workflow("w", "failed", [attempt("s", "failed")], { error: "x" })));
  assert.match(atStep, /<testsuite name="[^"]*#w" tests="1" failures="1"/);
  assert.doesNotMatch(atStep, /<testcase name="w"/);
});

test("JUnit: the failure's type is the check that failed the step", () => {
  const schema = attempt("s", "failed", {
    checks: [
      { check: "SUCCESS_CRITERIA_CHECK", passed: true, severity: "error" },
      { check: "SCHEMA_CHECK", passed: false, severity: "error", message: "/id is missing" },
    ],
  });
  assert.match(
    toJunit(one(workflow("w", "failed", [schema], { error: "x" }))),
    /<failure message="\/id is missing" type="SCHEMA_CHECK">/,
  );
  assert.match(
    toJunit(one(workflow("w", "failed", [attempt("s", "failed")], { error: "x" }))),
    /<failure message="expected \$statusCode == 200, got HTTP 500" type="SUCCESS_CRITERIA_CHECK">/,
  );
  // no check says why: the constant, and "failed"
  assert.match(
    toJunit(one(workflow("w", "failed", [attempt("s", "failed", { checks: [] })], { error: "x" }))),
    /<failure message="failed" type="SUCCESS_CRITERIA_CHECK">/,
  );
});

test("JUnit: text is escaped for XML, and the totals add up over the suites", () => {
  const body = '<a href="x">Tom & Jerry</a>\u0001';
  const summary = summarize(
    report([
      { file: "broken.arazzo.yaml", error: 'no "arazzo" field & more', workflows: [] },
      {
        file: "shop.arazzo.yaml",
        workflows: [
          workflow(
            "buy<1>",
            "failed",
            [
              attempt("get", "failed", { status: null, response: null }),
              attempt("get", "failed", {
                attempt: 2,
                response: { status: 500, headers: {}, body },
              }),
            ],
            { error: "x", stepsNotRun: ["pay", "ship"] },
          ),
          workflow("after", "skipped", [], { error: "dependsOn buy<1>, which did not pass" }),
          workflow("noServer", "error", [], { error: "can't run: no server" }),
          workflow("timedOut", "error", [attempt("slow", "passed")], { error: "took too long" }),
          looping(),
        ],
      },
    ]),
  );
  const xml = toJunit(summary);
  assert.match(xml, /<testsuite name="shop\.arazzo\.yaml#buy&lt;1&gt;" tests="3" failures="1" /);
  assert.ok(
    xml.includes(
      'type="SUCCESS_CRITERIA_CHECK">GET https://api.example.com/items/1\nHTTP 500\n&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/a&gt;</failure>',
    ),
    xml,
  );
  assert.ok(
    xml.includes(
      "<system-out>attempt 1: failed, no response, 10 ms (expected $statusCode == 200, got HTTP 500)\nattempt 2: failed, HTTP 500, 10 ms (expected $statusCode == 200, got HTTP 500)</system-out>",
    ),
    xml,
  );
  assert.match(xml, /<error message="no &quot;arazzo&quot; field &amp; more"\/>/);
  assert.match(xml, /<skipped message="dependsOn buy&lt;1&gt;, which did not pass"\/>/);
  // broken file 1 error; buy: 1 failure, 2 skipped; after: 1 skipped; noServer: 1 error;
  // timedOut: 1 step and 1 error; loop: 2 steps and 1 failure
  assert.match(
    xml,
    /<testsuites name="rapidoc flow run" tests="11" failures="2" errors="3" skipped="3" time="2\.500">/,
  );
  // what the root says is the sum of what the suites say
  const sum = (attr) =>
    [...xml.matchAll(new RegExp(`<testsuite [^>]* ${attr}="(\\d+)"`, "g"))].reduce(
      (n, m) => n + Number(m[1]),
      0,
    );
  assert.deepEqual(["tests", "failures", "errors", "skipped"].map(sum), [11, 2, 3, 3]);
  assert.equal(xml.match(/<testcase /g).length, 11);
});

test("GitHub: annotations escape %, line breaks, : and , and say why a workflow failed", () => {
  assert.equal(escapeData("50% done\r\nnext: a,b"), "50%25 done%0D%0Anext: a,b");
  assert.equal(escapeProperty("50%: a,b\nc"), "50%25%3A a%2Cb%0Ac");

  const env = { GITHUB_WORKSPACE: "/work" };
  const summary = summarize(
    report([
      {
        file: "flows/a,b.arazzo.yaml",
        workflows: [
          workflow(
            "pay: 100%, now",
            "failed",
            [
              attempt("charge", "failed", {
                line: 7,
                checks: [
                  {
                    check: "SUCCESS_CRITERIA_CHECK",
                    passed: false,
                    severity: "error",
                    message: "body is 100% wrong:\nline two, really",
                  },
                ],
              }),
            ],
            { error: "x", line: 3 },
          ),
          looping(),
          workflow("noServer", "error", [], { error: "can't run: no server", line: 30 }),
          workflow("fine", "passed", [attempt("s", "passed")]),
        ],
      },
      { file: "https://example.com/x.arazzo.yaml", error: "HTTP 404", workflows: [] },
    ]),
  );
  assert.deepEqual(annotations(summary, env, "/work"), [
    "::error file=flows/a%2Cb.arazzo.yaml,line=7,title=pay%3A 100%25%2C now › charge failed::body is 100%25 wrong:%0Aline two, really (HTTP 500)",
    "::error file=flows/a%2Cb.arazzo.yaml,line=12,title=loop failed::took more than 3 steps (--max-steps)",
    "::error file=flows/a%2Cb.arazzo.yaml,line=30,title=noServer could not run::can't run: no server",
    "::error title=rapidoc flow run::HTTP 404",
  ]);
});

test("GitHub: the step summary counts steps, not attempts, and keeps its table whole", () => {
  const text = stepSummary(
    one(
      workflow(
        "a|b",
        "failed",
        [attempt("s", "failed"), attempt("s", "failed", { attempt: 2 }), attempt("t", "passed")],
        { error: "50%: one,\ntwo | three" },
      ),
    ),
  );
  assert.deepEqual(text.split("\n"), [
    "### RapiFlow: ❌ failed",
    "",
    "0 passed, 1 failed, 0 errors, 0 skipped in 2.5 s",
    "",
    "| Workflow | File | Result | Steps | Time | Why |",
    "| --- | --- | --- | --- | --- | --- |",
    "| a\\|b | shop.arazzo.yaml | ❌ failed | 2 | 1.25 s | 50%: one, two \\| three |",
    "",
  ]);
});

test("report.html: names are escaped, and the header counts a file that could not load", () => {
  const name = "<script>alert(1)</script>";
  const ctrf = toCtrf(
    summarize(
      report([
        {
          file: "shop.arazzo.yaml",
          workflows: [
            workflow(name, "passed", [attempt("<!-- s", "passed")]),
            workflow("b", "passed", []),
            workflow("c", "passed", []),
          ],
        },
        { file: "broken.arazzo.yaml", error: "<b>file</b> not found", workflows: [] },
      ]),
    ),
  );
  assert.equal(ctrf.results.summary.other, 0, "CTRF's summary has only tests");
  const page = toHtml(ctrf, [], { code: "", license: "a <!-- b </script> c" });
  assert.ok(!page.includes("<script>alert"), "no markup from a workflow's name");
  assert.ok(page.includes('<span class="name">&lt;script&gt;alert(1)&lt;/script&gt;</span>'));
  assert.ok(page.includes("\\u003cscript>alert(1)\\u003c/script>"), "the report, as JSON");
  assert.ok(page.includes('<li class="load-error">&lt;b&gt;file&lt;/b&gt; not found</li>'));
  assert.ok(page.includes("a <\\!-- b <\\/script> c"));
  assert.equal(page.match(/<!--/g), null, "nothing opens a comment inside a script element");
  assert.match(page, /<span class="badge error">Could not run<\/span>/);
  assert.match(page, /<p class="run-meta">3 passed, 1 could not run · 2 Arazzo files · /);

  // a report from before extra.totals: the summary's counts
  delete ctrf.results.extra["rapidoc.flow"].totals;
  assert.match(toHtml(ctrf, [], { code: "", license: "" }), /<p class="run-meta">3 passed · /);
});

/** An API with the fixture's one item. */
async function startApi(t) {
  const server = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ id: 7, name: "Widget" }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

test("--html-output with --har-output and no JSON report writes both", async (t) => {
  const api = await startApi(t);
  const dir = tempDir(t);
  const html = path.join(dir, "out", "r.html");
  const har = path.join(dir, "out", "hars", "r.har");
  const result = await run([
    "flow",
    "run",
    ARAZZO,
    "-w",
    "readItem",
    "--server",
    `shop=${api}`,
    "--input",
    "id=7",
    "--html-output",
    html,
    "--har-output",
    har,
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(fs.readFileSync(har, "utf8")).log.entries.length, 1);
  const page = fs.readFileSync(html, "utf8");
  const embedded = /<script type="application\/json" id="rapiflow-report">(.*?)<\/script>/s.exec(
    page,
  );
  // the HAR file as the page's report names it: relative to the page
  assert.deepEqual(JSON.parse(embedded[1]).results.tests[0].attachments, [
    { name: "run.har", contentType: "application/json", path: "hars/r.har" },
  ]);
  assert.deepEqual(fs.readdirSync(path.dirname(html)).sort(), ["hars", "r.html"]);
});

test("an output that can't be written is reported; the exit code and the others stand", async (t) => {
  const dir = tempDir(t);
  const blocker = path.join(dir, "a-file");
  fs.writeFileSync(blocker, "");
  const json = path.join(dir, "report.json");
  // could not run (exit 3): the Arazzo file is missing
  const failed = await run([
    "flow",
    "run",
    path.join(dir, "missing.arazzo.yaml"),
    "--junit-output",
    path.join(blocker, "junit.xml"),
    "--json-output",
    json,
  ]);
  assert.equal(failed.status, 3, failed.stderr);
  assert.match(failed.stderr, /JUnit not written to .*junit\.xml: /);
  assert.equal(JSON.parse(fs.readFileSync(json, "utf8")).results.errors.length, 1);

  // every workflow passed, but an output asked for is missing: not a success
  const api = await startApi(t);
  const passed = await run([
    "flow",
    "run",
    ARAZZO,
    "-w",
    "readItem",
    "--server",
    `shop=${api}`,
    "--junit-output",
    path.join(blocker, "junit.xml"),
  ]);
  assert.equal(passed.status, 1, passed.stderr);
  assert.match(passed.stdout, /Workflows: 1 passed \(1 run, /);
});
