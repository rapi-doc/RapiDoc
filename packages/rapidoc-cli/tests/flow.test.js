import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { coerceInputs, parseInputs, parseServers, readRunOptions } from "../src/flow/options.js";
import { createMasker, MASK } from "../src/flow/mask.js";
import Ajv from "ajv";
import addFormats from "ajv-formats";

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(here, "../src/index.js");
const FIXTURES = path.join(here, "fixtures/flow");
const ARAZZO = path.join(FIXTURES, "shop.arazzo.yaml");
const TOKEN = "secret-token-42";

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validateCtrf = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(FIXTURES, "ctrf/ctrf.schema.json"), "utf8")),
);

/** report.json, checked against CTRF's JSON Schema. */
function readCtrf(file) {
  const doc = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.ok(validateCtrf(doc), ajv.errorsText(validateCtrf.errors));
  return doc;
}

/** RapiDoc's fields in a CTRF object's extra. */
const flowExtra = (node) => node.extra?.["rapidoc.flow"];

/** Runs the CLI without blocking, so the test's own API server can answer it. */
function run(args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn("node", [CLI_PATH, ...args], {
      // GITHUB_ACTIONS cleared: a run in CI would otherwise print annotations into every test's stdout
      env: { ...process.env, NO_COLOR: "1", GITHUB_ACTIONS: "", ...env },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

/** The API the fixture's workflows call: echoes the Authorization header into its body. */
async function startApi(t) {
  const server = http.createServer((req, res) => {
    if (req.url === "/slow") {
      setTimeout(() => res.end("{}"), 1500);
      return;
    }
    const match = /^\/items\/(\d+)$/.exec(req.url);
    if (match && match[1] !== "404") {
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          id: Number(match[1]),
          name: "Widget",
          auth: req.headers.authorization,
          hook: req.headers["x-hook"],
        }),
      );
      return;
    }
    res.statusCode = 404;
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-flow-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("rapidoc flow run", async (t) => {
  await t.test("a passing workflow: exit 0, a JSON report with secrets masked", async (t) => {
    const api = await startApi(t);
    const report = path.join(tempDir(t), "out/report.json");
    const result = await run(
      [
        "flow",
        "run",
        ARAZZO,
        "-w",
        "readItem",
        "--server",
        `shop=${api}`,
        "--input",
        "id=7",
        "--input",
        "pin=12345678",
        "--json-output",
        report,
      ],
      { RAPIDOC_FLOW_AUTH_BEARER_AUTH: TOKEN },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /getItem +GET \/items\/7 +200/);
    assert.match(result.stdout, /Workflows: 1 passed/);

    const text = fs.readFileSync(report, "utf8");
    assert.ok(!text.includes(TOKEN), "the token is in no part of the report");
    assert.ok(!text.includes("12345678"), "a format: password input is masked");
    const json = readCtrf(report);
    assert.equal(json.reportFormat, "CTRF");
    assert.equal(json.results.tool.name, "rapidoc flow run");
    const { summary } = json.results;
    assert.deepEqual(
      [summary.tests, summary.passed, summary.failed, summary.skipped, summary.other],
      [1, 1, 0, 0, 0],
    );
    const runExtra = flowExtra(json.results);
    assert.equal(runExtra.formatVersion, 1);
    assert.equal(runExtra.result, "passed");
    assert.equal(runExtra.servers.shop, api);
    const [test] = json.results.tests;
    assert.equal(test.name, "readItem");
    assert.equal(test.status, "passed");
    assert.equal(test.line, 10);
    assert.match(test.filePath, /shop\.arazzo\.yaml$/);
    assert.deepEqual(test.parameters, { id: 7, pin: MASK }, "id=7 became the integer 7");
    assert.deepEqual(flowExtra(test).outputs, { name: "Widget" });
    const [step] = test.steps;
    assert.equal(step.name, "getItem");
    assert.equal(step.status, "passed");
    assert.equal(flowExtra(step).line, 21);
    assert.equal(flowExtra(step).operation.operationId, "getItem");
    const [attempt] = flowExtra(step).attempts;
    assert.equal(attempt.status, 200);
    assert.equal(attempt.request.headers.Authorization, MASK);
    assert.equal(
      attempt.response.body.auth,
      `Bearer ${MASK}`,
      "a token echoed in a body is masked",
    );
    assert.equal(typeof attempt.durationMs, "number");
  });

  await t.test("--no-secrets-masking shows the token", async (t) => {
    const api = await startApi(t);
    const result = await run(
      [
        "flow",
        "run",
        ARAZZO,
        "-w",
        "readItem",
        "--server",
        `shop=${api}`,
        "-v",
        "--no-secrets-masking",
      ],
      { RAPIDOC_FLOW_AUTH_BEARER_AUTH: TOKEN },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes(TOKEN));
  });

  await t.test("a failed workflow: exit 1, the workflow that depends on it skipped", async (t) => {
    const api = await startApi(t);
    const report = path.join(tempDir(t), "report.json");
    // afterMissing alone: its dependsOn workflow runs first
    const result = await run(
      ["flow", "run", ARAZZO, "-w", "afterMissing", "--json-output", report],
      { RAPIDOC_FLOW_SERVER: `shop=${api}`, RAPIDOC_FLOW_AUTH_BEARER_AUTH: TOKEN },
    );
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /missingItem failed: at step getMissing: \$statusCode == 200/);
    assert.match(result.stderr, /afterMissing skipped: dependsOn missingItem/);
    const json = readCtrf(report);
    assert.deepEqual(
      json.results.tests.map((w) => [w.name, w.status]),
      [
        ["missingItem", "failed"],
        ["afterMissing", "skipped"],
      ],
    );
    assert.equal(json.results.tests[1].message, "dependsOn missingItem, which did not pass");
  });

  await t.test("--request-timeout fails the step that took too long", async (t) => {
    const api = await startApi(t);
    const result = await run(
      [
        "flow",
        "run",
        ARAZZO,
        "-w",
        "slowCall",
        "--server",
        `shop=${api}`,
        "--request-timeout",
        "200",
      ],
      { RAPIDOC_FLOW_AUTH_BEARER_AUTH: TOKEN },
    );
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /no response within 200 ms \(--request-timeout\)/);
  });

  await t.test("--run-timeout: exit 3, the run could not finish", async (t) => {
    const api = await startApi(t);
    const report = path.join(tempDir(t), "report.json");
    const result = await run(
      [
        "flow",
        "run",
        ARAZZO,
        "-w",
        "slowCall",
        "--server",
        `shop=${api}`,
        "--run-timeout",
        "200",
        "--json-output",
        report,
      ],
      { RAPIDOC_FLOW_AUTH_BEARER_AUTH: TOKEN },
    );
    assert.equal(result.status, 3, result.stderr);
    assert.match(result.stderr, /slowCall could not run: the run took longer than 200 ms/);
    const json = readCtrf(report);
    const [test] = json.results.tests;
    assert.equal(test.status, "other", "CTRF has no error status");
    assert.equal(test.rawStatus, "error");
    assert.equal(json.results.summary.other, 1);
    assert.equal(flowExtra(json.results).result, "error");
  });

  await t.test("exit 3 when a source has no server", async () => {
    const result = await run(["flow", "run", ARAZZO, "-q"]);
    assert.equal(result.status, 3);
    assert.match(result.stderr, /no server for "shop".*--server shop=<url>/);
  });

  await t.test("exit 3 for a file that isn't there", async (t) => {
    const report = path.join(tempDir(t), "report.json");
    const result = await run(["flow", "run", "missing.arazzo.yaml", "-q", "--json-output", report]);
    assert.equal(result.status, 3);
    assert.match(result.stderr, /missing\.arazzo\.yaml: file not found/);
    const json = readCtrf(report);
    assert.deepEqual(json.results.tests, []);
    assert.match(json.results.errors[0].message, /missing\.arazzo\.yaml: file not found/);
  });

  await t.test("exit 2 for an unknown workflow, with a suggestion", async () => {
    const result = await run(["flow", "run", ARAZZO, "-w", "readItme"]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /no such workflow in the files run\. Did you mean readItem\?/);
  });

  await t.test("a RAPIDOC_FLOW_AUTH_ variable no scheme reads is named", async (t) => {
    const api = await startApi(t);
    const result = await run(["flow", "run", ARAZZO, "-w", "readItem", "--server", `shop=${api}`], {
      RAPIDOC_FLOW_AUTH_BEARERAUTH: TOKEN,
    });
    assert.match(result.stderr, /Did you mean RAPIDOC_FLOW_AUTH_BEARER_AUTH\?/);
  });

  await t.test("without files outside a portal folder: exit 2", async (t) => {
    const result = await new Promise((resolve) => {
      const child = spawn("node", [CLI_PATH, "flow", "run"], { cwd: tempDir(t) });
      let stderr = "";
      child.stderr.on("data", (chunk) => (stderr += chunk));
      child.on("close", (status) => resolve({ status, stderr }));
    });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /Give the Arazzo files to run/);
  });
});

test("rapidoc flow run: outputs and hooks", async (t) => {
  const failing = (api, extra = []) => [
    "flow",
    "run",
    ARAZZO,
    "-s",
    "slowCall",
    "--server",
    `shop=${api}`,
    "--input",
    "id=7",
    ...extra,
  ];

  await t.test("--output-dir writes the report, JUnit XML and a masked HAR file", async (t) => {
    const api = await startApi(t);
    const dir = path.join(tempDir(t), "flow-results");
    const result = await run(failing(api, ["--output-dir", dir]), {
      RAPIDOC_FLOW_AUTH_BEARER_AUTH: TOKEN,
    });
    assert.equal(result.status, 1, result.stderr);
    for (const name of ["report.json", "junit.xml", "run.har"])
      assert.ok(fs.existsSync(path.join(dir, name)), name);

    const report = readCtrf(path.join(dir, "report.json"));
    const [readItem, missingItem, afterMissing] = report.results.tests;
    assert.equal(flowExtra(readItem.steps[0]).attempts[0].harEntry, 0);
    assert.equal(flowExtra(missingItem.steps[0]).attempts[0].harEntry, 1);
    assert.deepEqual(readItem.attachments, [
      { name: "run.har", contentType: "application/json", path: "run.har" },
    ]);
    assert.equal(afterMissing.attachments, undefined, "a skipped workflow sent nothing");

    const harText = fs.readFileSync(path.join(dir, "run.har"), "utf8");
    assert.ok(!harText.includes(TOKEN), "the token is in no part of the HAR file");
    const { log } = JSON.parse(harText);
    assert.equal(log.version, "1.2");
    const file = readItem.filePath;
    assert.deepEqual(
      log.pages.map((p) => p.id),
      [`${file}#readItem`, `${file}#missingItem`],
    );
    assert.equal(log.entries.length, 2, "one entry per request; the skipped workflow sent none");
    const [ok, missing] = log.entries;
    assert.equal(ok._stepId, "getItem");
    assert.equal(ok._result, "passed");
    assert.equal(ok.pageref, log.pages[0].id);
    assert.equal(ok.request.method, "GET");
    assert.equal(ok.request.url, `${api}/items/7`);
    assert.equal(ok.request.headers.find((h) => h.name === "Authorization").value, MASK);
    assert.equal(ok.response.status, 200);
    assert.match(ok.response.content.mimeType, /application\/json/);
    assert.equal(JSON.parse(ok.response.content.text).auth, `Bearer ${MASK}`);
    assert.equal(missing.response.status, 404);
    assert.equal(missing._result, "failed");
    assert.equal(missing._checks[0].passed, false);

    const junit = fs.readFileSync(path.join(dir, "junit.xml"), "utf8");
    assert.ok(!junit.includes(TOKEN));
    assert.match(
      junit,
      /<testsuites name="rapidoc flow run" tests="3" failures="1" errors="0" skipped="1"/,
    );
    assert.match(junit, /<testcase name="getItem" classname="[^"]*#readItem"/);
    assert.match(
      junit,
      /<testcase name="getMissing"[^>]*>\s*<failure message="\$statusCode == 200"/,
    );
    assert.match(
      junit,
      /<testcase name="afterMissing"[^>]*>\s*<skipped message="dependsOn missingItem, which did not pass"/,
    );
  });

  await t.test(
    "in GitHub Actions: an annotation on the failed step's line, and a step summary",
    async (t) => {
      const api = await startApi(t);
      const summary = path.join(tempDir(t), "summary.md");
      const result = await run(failing(api), {
        GITHUB_ACTIONS: "true",
        GITHUB_STEP_SUMMARY: summary,
        GITHUB_WORKSPACE: path.resolve(here, ".."),
      });
      assert.equal(result.status, 1, result.stderr);
      assert.match(
        result.stdout,
        /^::error file=tests\/fixtures\/flow\/shop\.arazzo\.yaml,line=35,title=missingItem › getMissing failed::\$statusCode == 200 \(HTTP 404\)$/m,
      );
      assert.equal(
        result.stdout.match(/^::error/gm).length,
        1,
        "one annotation: one workflow failed",
      );
      const text = fs.readFileSync(summary, "utf8");
      assert.match(text, /### RapiFlow: ❌ failed/);
      assert.match(text, /\| missingItem \| [^|]+ \| ❌ failed \| 1 \|/);
      assert.match(text, /\| afterMissing \| [^|]+ \| ⏭️ skipped \|/);
    },
  );

  await t.test(
    "--hooks: beforeRequest changes the request, afterResponse sees each response",
    async (t) => {
      const api = await startApi(t);
      const dir = tempDir(t);
      const seen = path.join(dir, "seen.txt");
      const hooks = path.join(dir, "flow-hooks.mjs");
      fs.writeFileSync(
        hooks,
        `import fs from "node:fs";
export default {
  beforeRequest(ctx) {
    ctx.request.headers["X-Hook"] = "signed-" + ctx.stepId;
  },
  async afterResponse(ctx) {
    fs.appendFileSync(${JSON.stringify(seen)}, ctx.stepId + " " + ctx.response.status + " " + ctx.outcome + "\\n");
  },
};
`,
      );
      const report = path.join(dir, "report.json");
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
        "--hooks",
        hooks,
        "--json-output",
        report,
      ]);
      assert.equal(result.status, 0, result.stderr);
      const [attempt] = flowExtra(readCtrf(report).results.tests[0].steps[0]).attempts;
      assert.equal(attempt.request.headers["X-Hook"], "signed-getItem");
      assert.equal(attempt.response.body.hook, "signed-getItem", "the API got the header");
      assert.equal(fs.readFileSync(seen, "utf8"), "getItem 200 success\n");
    },
  );

  await t.test("--hooks: beforeRequest returning false fails the step, exit 1", async (t) => {
    const api = await startApi(t);
    const hooks = path.join(tempDir(t), "stop.mjs");
    fs.writeFileSync(hooks, "export const beforeRequest = () => false;\n");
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
      "--hooks",
      hooks,
    ]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /stopped by beforeRequest/);
  });

  await t.test("--hooks: a missing or empty module can't run, exit 3", async (t) => {
    const dir = tempDir(t);
    const missing = await run(["flow", "run", ARAZZO, "--hooks", path.join(dir, "nope.mjs")]);
    assert.equal(missing.status, 3, missing.stderr);
    assert.match(missing.stderr, /--hooks .*nope\.mjs: file not found/);
    const empty = path.join(dir, "empty.mjs");
    fs.writeFileSync(empty, "export const unrelated = 1;\n");
    const none = await run(["flow", "run", ARAZZO, "--hooks", empty]);
    assert.equal(none.status, 3, none.stderr);
    assert.match(none.stderr, /exports neither beforeRequest nor afterResponse/);
  });
});

test("flow options", async (t) => {
  await t.test("inputs: key=value, JSON, and the workflow's types", () => {
    const inputs = parseInputs(["count=3", "flag=true", 'tags=["a"]', '{"nested": {"a": 1}}']);
    const schema = {
      properties: {
        count: { type: "integer" },
        flag: { type: "boolean" },
        tags: { type: "array" },
        nested: { type: "object" },
      },
    };
    assert.deepEqual(coerceInputs(schema, inputs), {
      count: 3,
      flag: true,
      tags: ["a"],
      nested: { a: 1 },
    });
    assert.deepEqual(
      coerceInputs({ properties: { other: {} } }, inputs),
      {},
      "undeclared inputs stay out",
    );
  });

  await t.test("servers need source=url", () => {
    assert.deepEqual(parseServers(["api=https://x.test/v1"]), { api: "https://x.test/v1" });
    assert.throws(
      () => parseServers(["https://x.test"]),
      /--server takes <source>=<http\(s\) URL>/,
    );
  });

  await t.test("environment variables fill options not given", () => {
    const options = readRunOptions(
      { workflow: ["a"] },
      {
        RAPIDOC_FLOW_WORKFLOW: "b,c",
        RAPIDOC_FLOW_SERVER: "x=http://a.test,y=http://b.test",
        RAPIDOC_FLOW_MAX_STEPS: "9",
      },
    );
    assert.deepEqual(options.workflows, ["a"], "the option wins");
    assert.deepEqual(options.servers, { x: "http://a.test", y: "http://b.test" });
    assert.equal(options.maxSteps, 9);
    assert.throws(
      () => readRunOptions({ workflow: ["a"], skip: ["b"] }, {}),
      /can't be used together/,
    );
  });

  await t.test(
    "the masker hides credential headers, apiKey query parameters and secret values",
    () => {
      const masker = createMasker({
        manifests: [
          {
            sources: {
              api: { securitySchemes: { key: { type: "apiKey", in: "query", name: "api_key" } } },
            },
          },
        ],
        credentials: { bearer: "tok-1234", basic: { username: "u", password: "pw-5678" } },
      });
      const request = masker.request({
        method: "GET",
        url: "https://x.test/a?api_key=abc&q=1",
        headers: { Authorization: "Bearer tok-1234", Accept: "*/*" },
        body: { note: "pw-5678 inside" },
      });
      assert.equal(request.url, `https://x.test/a?api_key=${MASK}&q=1`);
      assert.equal(request.headers.Authorization, MASK);
      assert.equal(request.headers.Accept, "*/*");
      assert.deepEqual(request.body, { note: `${MASK} inside` });
    },
  );
});
