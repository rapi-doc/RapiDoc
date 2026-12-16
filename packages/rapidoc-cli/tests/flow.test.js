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

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(here, "../src/index.js");
const FIXTURES = path.join(here, "fixtures/flow");
const ARAZZO = path.join(FIXTURES, "shop.arazzo.yaml");
const TOKEN = "secret-token-42";

/** Runs the CLI without blocking, so the test's own API server can answer it. */
function run(args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn("node", [CLI_PATH, ...args], {
      env: { ...process.env, NO_COLOR: "1", ...env },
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
        JSON.stringify({ id: Number(match[1]), name: "Widget", auth: req.headers.authorization }),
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
    const json = JSON.parse(text);
    assert.equal(json.reportVersion, 1);
    assert.equal(json.result, "passed");
    assert.deepEqual(json.totals, { workflows: 1, passed: 1, failed: 0, errors: 0, skipped: 0 });
    assert.equal(json.servers.shop, api);
    const workflow = json.files[0].workflows[0];
    assert.equal(workflow.workflowId, "readItem");
    assert.deepEqual(workflow.inputs, { id: 7, pin: MASK }, "id=7 became the integer 7");
    assert.deepEqual(workflow.outputs, { name: "Widget" });
    const [step] = workflow.steps;
    assert.equal(step.status, 200);
    assert.equal(step.operation.operationId, "getItem");
    assert.equal(step.request.headers.Authorization, MASK);
    assert.equal(step.response.body.auth, `Bearer ${MASK}`, "a token echoed in a body is masked");
    assert.equal(typeof step.durationMs, "number");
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
    const json = JSON.parse(fs.readFileSync(report, "utf8"));
    assert.deepEqual(
      json.files[0].workflows.map((w) => [w.workflowId, w.result]),
      [
        ["missingItem", "failed"],
        ["afterMissing", "skipped"],
      ],
    );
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
    const result = await run(
      ["flow", "run", ARAZZO, "-w", "slowCall", "--server", `shop=${api}`, "--run-timeout", "200"],
      { RAPIDOC_FLOW_AUTH_BEARER_AUTH: TOKEN },
    );
    assert.equal(result.status, 3, result.stderr);
    assert.match(result.stderr, /slowCall could not run: the run took longer than 200 ms/);
  });

  await t.test("exit 3 when a source has no server", async () => {
    const result = await run(["flow", "run", ARAZZO, "-q"]);
    assert.equal(result.status, 3);
    assert.match(result.stderr, /no server for "shop".*--server shop=<url>/);
  });

  await t.test("exit 3 for a file that isn't there", async () => {
    const result = await run(["flow", "run", "missing.arazzo.yaml", "-q"]);
    assert.equal(result.status, 3);
    assert.match(result.stderr, /missing\.arazzo\.yaml: file not found/);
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
