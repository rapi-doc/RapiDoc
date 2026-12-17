import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createResponseChecker } from "../src/flow/checks.js";
import { createMasker, MASK } from "../src/flow/mask.js";
import { readRunOptions } from "../src/flow/options.js";
import { tlsFetch } from "../src/flow/tls.js";

/*
 * `flow run`'s checks on its own input and on responses: the schema check on combined schemas,
 * secrets in their encoded forms, option limits and names, sources with one name in two files.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(here, "../src/index.js");
const FIXTURES = path.join(here, "fixtures/flow");
const ARAZZO = path.join(FIXTURES, "shop.arazzo.yaml");

function run(args, env = {}, cwd) {
  return new Promise((resolve) => {
    const child = spawn("node", [CLI_PATH, ...args], {
      env: { ...process.env, NO_COLOR: "1", GITHUB_ACTIONS: "", ...env },
      cwd,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

async function listen(t, handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-flow-checks-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const jsonResponse = (schema) => ({
  responses: { 200: { description: "ok", content: { "application/json": { schema } } } },
});

test("SCHEMA_CHECK: fields a schema doesn't describe, on combined schemas", () => {
  const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
  const spec = {
    openapi: "3.1.0",
    paths: {
      "/poly": { get: jsonResponse(ref("Poly")) },
      "/base": { get: jsonResponse(ref("Base")) },
      "/dog": { get: jsonResponse(ref("Dog")) },
      "/free": { get: jsonResponse({ type: "object" }) },
      "/owner": {
        get: jsonResponse({ type: "object", properties: { pet: ref("Base") } }),
      },
      "/unreadable": { get: jsonResponse(ref("Nowhere")) },
    },
    components: {
      schemas: {
        Poly: {
          type: "object",
          properties: { type: { type: "string" } },
          oneOf: [
            { properties: { a: { type: "integer" } }, required: ["a"] },
            { properties: { b: { type: "integer" } }, required: ["b"] },
          ],
        },
        Base: { type: "object", properties: { id: { type: "integer" } } },
        Dog: { allOf: [ref("Base"), { properties: { bark: { type: "boolean" } } }] },
      },
    },
  };
  const check = createResponseChecker({ sources: [{ name: "api", spec }] });
  const schemaCheck = (route, body) =>
    check({
      operation: { source: "api", method: "GET", path: route },
      response: { status: 200, headers: { "content-type": "application/json" }, body },
    }).find((c) => c.check === "SCHEMA_CHECK");

  // A oneOf branch sees the fields of the schema around it
  assert.equal(schemaCheck("/poly", { type: "x", a: 1 }).passed, true);
  assert.match(schemaCheck("/poly", { type: "x", a: 1, more: 1 }).message, /a field "more"/);
  // A schema that is a branch of an allOf elsewhere is still closed as a response of its own
  assert.equal(schemaCheck("/base", { id: 1 }).passed, true);
  assert.match(schemaCheck("/base", { id: 1, more: 1 }).message, /a field "more"/);
  assert.equal(schemaCheck("/dog", { id: 1, bark: true }).passed, true);
  assert.match(schemaCheck("/dog", { id: 1, bark: true, more: 1 }).message, /a field "more"/);
  // A property's schema, given by $ref
  assert.match(schemaCheck("/owner", { pet: { id: 1, more: 1 } }).message, /a field "more"/);
  // An object schema that describes no properties takes any
  assert.equal(schemaCheck("/free", { anything: 1 }).passed, true);

  // A schema that can't be compiled is said, as a warning, not passed over
  const unreadable = schemaCheck("/unreadable", { id: 1 });
  assert.equal(unreadable.passed, false);
  assert.equal(unreadable.severity, "warn");
  assert.match(unreadable.message, /can't be read, so the body was not checked/);

  const open = createResponseChecker({
    sources: [{ name: "api", spec }],
    allowAdditionalProperties: true,
  });
  const allowed = open({
    operation: { source: "api", method: "GET", path: "/base" },
    response: {
      status: 200,
      headers: { "content-type": "application/json" },
      body: { id: 1, more: 1 },
    },
  }).find((c) => c.check === "SCHEMA_CHECK");
  assert.equal(allowed.passed, true);
});

test("masking: a secret as a URL, a form body and a JSON string write it", () => {
  const secret = 'p@ss w0rd/"x"';
  const masker = createMasker({ credentials: { bearerAuth: secret } });
  for (const written of [
    `https://api.example.com/login?password=${encodeURIComponent(secret)}`,
    `password=${new URLSearchParams({ p: secret }).toString().slice(2)}`,
    JSON.stringify({ password: secret }),
    `plain ${secret}`,
  ]) {
    const masked = masker.text(written);
    assert.ok(masked.includes(MASK), written);
    assert.ok(!masked.includes("w0rd"), masked);
  }

  // A secret that is part of a longer one doesn't leave the rest showing
  const both = createMasker({ credentials: { a: "token", b: "token-and-more" } });
  assert.equal(both.text("Bearer token-and-more"), `Bearer ${MASK}`);

  // What an authenticate hook returns as a number is sent as text, and masked as text
  const fromHook = createMasker({});
  fromHook.addCredential({ apiKey: 12345678 });
  assert.equal(fromHook.text("key=12345678"), `key=${MASK}`);
});

test("flow options: limits and variables", () => {
  assert.throws(
    () => readRunOptions({ "run-timeout": "3000000000" }, {}),
    /--run-timeout can be 2147483647 at most/,
  );
  assert.throws(
    () => readRunOptions({}, { RAPIDOC_FLOW_REQUEST_TIMEOUT: "3000000000" }),
    /--request-timeout can be 2147483647 at most/,
  );
  assert.equal(readRunOptions({}, { RAPIDOC_FLOW_VERBOSE: "1" }).verbose, true);
  assert.equal(readRunOptions({}, {}).verbose, false);
  // --secrets-masking has a default of true: the variable still turns it off
  const defaults = { "secrets-masking": true };
  assert.equal(readRunOptions(defaults, {}).maskSecrets, true);
  assert.equal(
    readRunOptions(defaults, { RAPIDOC_FLOW_SECRETS_MASKING: "false" }).maskSecrets,
    false,
  );
  assert.equal(readRunOptions({ "secrets-masking": false }, {}).maskSecrets, false);
  // An option given wins over the other one's variable
  const picked = readRunOptions({ workflow: ["a"] }, { RAPIDOC_FLOW_SKIP: "b" });
  assert.deepEqual([picked.workflows, picked.skip], [["a"], []]);
  assert.throws(
    () => readRunOptions({ workflow: ["a"], skip: ["b"] }, {}),
    /can't be used together/,
  );
});

test("the mTLS fetch keeps credentials from another origin a redirect names", async (t) => {
  let seen;
  const other = await listen(t, (req, res) => {
    seen = req.headers;
    res.end("{}");
  });
  const first = await listen(t, (req, res) => {
    res.statusCode = 302;
    res.setHeader("Location", `${other}/landed`);
    res.end();
  });
  const response = await tlsFetch({})(`${first}/start`, {
    headers: { Authorization: "Bearer secret-token-42", Cookie: "sid=1", "X-Trace": "t1" },
  });
  assert.equal(response.status, 200);
  assert.equal(seen.authorization, undefined);
  assert.equal(seen.cookie, undefined);
  assert.equal(seen["x-trace"], "t1");
});

test("--server and --input names are checked against the files run", async (t) => {
  const typo = await run(["flow", "run", ARAZZO, "--server", "shpo=http://127.0.0.1:9"]);
  assert.equal(typo.status, 2);
  assert.match(typo.stderr, /--server shpo=…: no source description is named shpo/);
  assert.match(typo.stderr, /Did you mean shop\?/);

  const api = await listen(t, (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ id: 1, name: "Widget" }));
  });
  const unused = await run([
    "flow",
    "run",
    ARAZZO,
    "-w",
    "readItem",
    "--server",
    `shop=${api}`,
    "--input",
    "idd=7",
  ]);
  assert.equal(unused.status, 0, unused.stderr);
  assert.match(unused.stderr, /--input idd: no workflow of the files run has an input idd/);
});

test("two files that give different APIs one source name: each keeps its own", async (t) => {
  const dir = tempDir(t);
  const spec = (title, route, operationId) =>
    `openapi: 3.1.0
info: { title: ${title}, version: 1.0.0 }
paths:
  ${route}:
    get:
      operationId: ${operationId}
      responses:
        "200": { description: ok }
`;
  const arazzo = (specFile, operationId) =>
    `arazzo: 1.0.1
info: { title: T, version: 1.0.0 }
sourceDescriptions:
  - { name: api, url: ./${specFile}, type: openapi }
workflows:
  - workflowId: call
    steps:
      - stepId: go
        operationId: ${operationId}
        successCriteria:
          - condition: $statusCode == 200
`;
  fs.writeFileSync(path.join(dir, "users.yaml"), spec("Users", "/users", "listUsers"));
  fs.writeFileSync(path.join(dir, "orders.yaml"), spec("Orders", "/orders", "listOrders"));
  fs.writeFileSync(path.join(dir, "users.arazzo.yaml"), arazzo("users.yaml", "listUsers"));
  fs.writeFileSync(path.join(dir, "orders.arazzo.yaml"), arazzo("orders.yaml", "listOrders"));
  const hits = { users: [], orders: [] };
  const users = await listen(t, (req, res) => (hits.users.push(req.url), res.end("{}")));
  const orders = await listen(t, (req, res) => (hits.orders.push(req.url), res.end("{}")));
  const report = path.join(dir, "out/report.json");
  const result = await run([
    "flow",
    "run",
    path.join(dir, "users.arazzo.yaml"),
    path.join(dir, "orders.arazzo.yaml"),
    "--server",
    `api=${users}`,
    "--server",
    `orders_api=${orders}`,
    "--coverage",
    "--json-output",
    report,
    "--har-output",
    path.join(dir, "out/run.har"),
  ]);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.deepEqual(hits, { users: ["/users"], orders: ["/orders"] });
  const extra = JSON.parse(fs.readFileSync(report, "utf8")).results.extra["rapidoc.flow"];
  assert.deepEqual(extra.servers, { api: users, orders_api: orders });
  assert.deepEqual(Object.keys(extra.coverage).sort(), ["api", "orders_api"]);
  const har = JSON.parse(fs.readFileSync(path.join(dir, "out/run.har"), "utf8"));
  assert.deepEqual(har.log._servers, { api: users, orders_api: orders });
  assert.deepEqual(
    har.log.entries.map((e) => e._source),
    ["api", "orders_api"],
  );
});

/** An API of items, and Arazzo text over it as source "shop". */
const ITEMS_API = `openapi: 3.1.0
info: { title: Items, version: 1.0.0 }
paths:
  /items/{id}:
    get:
      operationId: getItem
      parameters:
        - { name: id, in: path, required: true, schema: { type: integer } }
      responses:
        "200":
          description: The item
          content:
            application/json:
              schema: { type: object }
        "404": { description: No such item }
`;
const arazzoOver = (workflows, sources = "") => `arazzo: 1.0.1
info: { title: T, version: 1.0.0 }
sourceDescriptions:
  - { name: shop, url: ./api.yaml, type: openapi }
${sources}workflows:
${workflows}`;
const GET_ITEM = `      - stepId: getItem
        operationId: getItem
        parameters:
          - { name: id, in: path, value: 1 }
`;
const flowOf = (report) => JSON.parse(fs.readFileSync(report, "utf8")).results;

test("a step of a workflow of another Arazzo file: its operation, its mock status, a line", async (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(path.join(dir, "api.yaml"), ITEMS_API);
  fs.writeFileSync(
    path.join(dir, "lib.arazzo.yaml"),
    arazzoOver(`  - workflowId: find
    steps:
      - stepId: getItem
        operationId: getItem
        x-mock-server-status-code: 404
        parameters:
          - { name: id, in: path, value: 1 }
        successCriteria:
          - condition: $statusCode == 404
`),
  );
  const main = path.join(dir, "main.arazzo.yaml");
  fs.writeFileSync(
    main,
    arazzoOver(
      `  - workflowId: buy
    steps:
      - stepId: lookUp
        workflowId: $sourceDescriptions.lib.find
`,
      "  - { name: lib, url: ./lib.arazzo.yaml, type: arazzo }\n",
    ),
  );
  const report = path.join(dir, "report.json");
  const result = await run(["flow", "run", main, "--mock", "--json-output", report]);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const [called, calling] = flowOf(report).tests[0].steps.map((s) => ({
    name: s.name,
    ...s.extra["rapidoc.flow"],
  }));
  assert.equal(called.name, "lookUp › getItem");
  // The mock was asked for the status the called file's step names
  assert.equal(called.attempts[0].status, 404);
  assert.equal(called.operation.operationId, "getItem");
  // Its line is in another file: the report has the line of the step that called it
  assert.equal(calling.name, "lookUp");
  assert.ok(calling.line > 0);
  assert.equal(called.line, calling.line);
});

test("--skip leaves a workflow out, and --max-steps stops a workflow that loops", async (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(path.join(dir, "api.yaml"), ITEMS_API);
  const file = path.join(dir, "w.arazzo.yaml");
  fs.writeFileSync(
    file,
    arazzoOver(`  - workflowId: once
    steps:
${GET_ITEM}  - workflowId: forever
    steps:
${GET_ITEM}        onSuccess:
          - { name: again, type: goto, stepId: getItem }
`),
  );
  const hits = [];
  const api = await listen(t, (req, res) => {
    hits.push(req.url);
    res.setHeader("Content-Type", "application/json");
    res.end("{}");
  });
  const report = path.join(dir, "report.json");
  const base = ["flow", "run", file, "--server", `shop=${api}`, "--json-output", report];

  const skipped = await run([...base, "--skip", "forever"]);
  assert.equal(skipped.status, 0, skipped.stderr + skipped.stdout);
  assert.equal(hits.length, 1);
  assert.deepEqual(
    flowOf(report).tests.map((x) => `${x.name} ${x.status}`),
    ["once passed"],
  );

  hits.length = 0;
  const looped = await run([...base, "-w", "forever", "--max-steps", "5"]);
  assert.equal(looped.status, 1, looped.stderr + looped.stdout);
  assert.equal(hits.length, 5);
  assert.match(looped.stdout + looped.stderr, /more than 5 steps|5 steps/);
  assert.match(
    looped.stdout + looped.stderr,
    /it kept going back from getItem to getItem \(again\)/,
  );
});

test("--hooks: a hook that throws fails the step with what it threw", async (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(path.join(dir, "api.yaml"), ITEMS_API);
  const file = path.join(dir, "w.arazzo.yaml");
  fs.writeFileSync(file, arazzoOver(`  - workflowId: once\n    steps:\n${GET_ITEM}`));
  const hooks = path.join(dir, "hooks.mjs");
  fs.writeFileSync(
    hooks,
    `export function afterResponse() {\n  throw new Error("the ledger is closed");\n}\n`,
  );
  let hits = 0;
  const api = await listen(t, (req, res) => (hits++, res.end("{}")));
  const result = await run(["flow", "run", file, "--server", `shop=${api}`, "--hooks", hooks]);
  assert.equal(result.status, 1, result.stderr + result.stdout);
  assert.equal(hits, 1);
  assert.match(result.stdout + result.stderr, /afterResponse.*the ledger is closed/);
});

test("HTTP Basic and API key credentials stay out of every output", async (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(
    path.join(dir, "api.yaml"),
    `${ITEMS_API}security:
  - basicAuth: []
    queryKey: []
components:
  securitySchemes:
    basicAuth: { type: http, scheme: basic }
    queryKey: { type: apiKey, in: query, name: api_key }
`,
  );
  const file = path.join(dir, "w.arazzo.yaml");
  fs.writeFileSync(file, arazzoOver(`  - workflowId: once\n    steps:\n${GET_ITEM}`));
  const seen = [];
  const api = await listen(t, (req, res) => {
    seen.push([
      req.headers.authorization,
      new URL(req.url, "http://x").searchParams.get("api_key"),
    ]);
    res.setHeader("Content-Type", "application/json");
    // An API that echoes what it was sent
    res.end(JSON.stringify({ key: "key-98765", user: "ada" }));
  });
  const out = path.join(dir, "out");
  const result = await run(
    ["flow", "run", file, "--server", `shop=${api}`, "--verbose", "--output-dir", out],
    {
      RAPIDOC_FLOW_AUTH_BASIC_AUTH_USERNAME: "ada",
      RAPIDOC_FLOW_AUTH_BASIC_AUTH_PASSWORD: "pass-43210",
      RAPIDOC_FLOW_AUTH_QUERY_KEY: "key-98765",
    },
  );
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const basic = `Basic ${Buffer.from("ada:pass-43210").toString("base64")}`;
  assert.deepEqual(seen, [[basic, "key-98765"]]);
  const written = fs
    .readdirSync(out)
    .map((name) => fs.readFileSync(path.join(out, name), "utf8"))
    .join("\n");
  for (const text of [result.stdout, result.stderr, written]) {
    for (const secret of ["pass-43210", "key-98765", basic.slice(6)])
      assert.ok(!text.includes(secret), `${secret} is in the output`);
  }
  assert.ok(written.includes(MASK));
});

test("in a portal folder, flow run takes the workflows and their APIs from the config", async (t) => {
  const dir = tempDir(t);
  fs.mkdirSync(path.join(dir, "specs"));
  fs.mkdirSync(path.join(dir, "workflows"));
  fs.writeFileSync(path.join(dir, "specs/items.yaml"), ITEMS_API);
  // The source is named after the portal's API, and gives no file of its own that exists
  fs.writeFileSync(
    path.join(dir, "workflows/w.arazzo.yaml"),
    `arazzo: 1.0.1
info: { title: T, version: 1.0.0 }
sourceDescriptions:
  - { name: items, url: ./nowhere.yaml, type: openapi }
workflows:
  - workflowId: once
    steps:
${GET_ITEM}`,
  );
  fs.writeFileSync(
    path.join(dir, "rapidoc.config.yaml"),
    `site: { title: Items }
apis:
  - { id: items, spec: ./specs/items.yaml, title: Items API }
workflows:
  - file: ./workflows/w.arazzo.yaml
`,
  );
  const hits = [];
  const api = await listen(t, (req, res) => {
    hits.push(req.url);
    res.setHeader("Content-Type", "application/json");
    res.end("{}");
  });
  const result = await run(["flow", "run", "--server", `items=${api}`], {}, dir);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.deepEqual(hits, ["/items/1"]);
});
