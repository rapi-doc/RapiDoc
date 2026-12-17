import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkSpec } from "../src/validate/check.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(here, "../src/index.js");
const FIXTURES = path.join(here, "fixtures/validate");
const fixture = (name) => path.join(FIXTURES, name);

// spawn, not spawnSync: the --remote tests serve files from this process while the CLI runs.
function run(args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn("node", [CLI_PATH, ...args], { cwd: FIXTURES, ...options });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

/** One problem, as `file:line:col message`, for compact assertions. */
const brief = (problem) =>
  `${path.basename(problem.location)}:${problem.line}:${problem.column} ${problem.message}`;

test("checkSpec", async (t) => {
  await t.test(
    "a valid spec has no problems (path parameters defined through $ref count)",
    async () => {
      const result = await checkSpec(fixture("valid-3.1.yaml"));
      assert.equal(result.version, "3.1");
      assert.deepEqual(result.problems, []);
    },
  );

  await t.test("required fields are enforced, with line and column (YAML and JSON)", async () => {
    const yaml = await checkSpec(fixture("missing-version.yaml"));
    assert.deepEqual(yaml.problems.map(brief), [
      "missing-version.yaml:2:1 must have required property 'version'",
    ]);
    assert.deepEqual(yaml.problems[0].pointer, ["info"]);

    const json = await checkSpec(fixture("missing-version.json"));
    assert.deepEqual(json.problems.map(brief), [
      "missing-version.json:3:3 must have required property 'version'",
    ]);
  });

  await t.test("declared path parameters must be defined", async () => {
    const result = await checkSpec(fixture("path-parameter.yaml"));
    assert.equal(result.problems.length, 1);
    assert.match(result.problems[0].message, /Declared path parameter "orderId"/);
    assert.equal(result.problems[0].line, 7, "points at the operation");
  });

  await t.test("recursive schemas are checked without looping", async () => {
    const result = await checkSpec(fixture("recursive-3.0.yaml"));
    assert.ok(result.problems.length > 0);
    assert.ok(
      result.problems.every((problem) => problem.line === 27),
      result.problems.map(brief).join("\n"),
    );
    assert.deepEqual(result.problems[0].pointer, [
      "components",
      "schemas",
      "Node",
      "properties",
      "weight",
      "type",
    ]);
  });

  await t.test("errors in files reached through $ref point into those files", async () => {
    const result = await checkSpec(fixture("multi/root.yaml"));
    assert.deepEqual(result.problems.map(brief), [
      "responses.yaml:1:1 must have required property 'description'",
    ]);
    assert.deepEqual(result.problems[0].pointer, ["ok"]);
  });

  await t.test("$refs to nothing and to missing files are errors at the $ref", async () => {
    const result = await checkSpec(fixture("broken-refs.yaml"));
    const messages = result.problems.map(brief);
    assert.ok(
      messages.includes(
        'broken-refs.yaml:12:11 $ref "#/components/responses/Missing" points to nothing',
      ),
      messages.join("\n"),
    );
    assert.ok(
      messages.some((m) => m.startsWith("broken-refs.yaml:14:11") && m.includes("can't read")),
      messages.join("\n"),
    );
  });

  await t.test("a YAML syntax error is reported where it is", async () => {
    const result = await checkSpec(fixture("syntax-error.yaml"));
    assert.equal(result.problems.length, 1);
    assert.equal(result.problems[0].rule, "syntax");
    assert.equal(result.problems[0].line, 7);
  });
});

test("rapidoc validate", async (t) => {
  await t.test("pretty: file:line:col per error, exit 1", async () => {
    const result = await run(["validate", "missing-version.yaml"]);
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /missing-version\.yaml:2:1 {2}must have required property 'version' {2}\(#\/info\)/,
    );
    assert.match(result.stderr, /1 spec\(s\) checked: 1 error\(s\), 0 warning\(s\)/);
  });

  await t.test("a valid spec passes, exit 0", async () => {
    const result = await run(["validate", "valid-3.1.yaml"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Valid OpenAPI/);
  });

  await t.test("--format json: one JSON document on stdout", async () => {
    const result = await run(["validate", "multi/root.yaml", "--format", "json"]);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout);
    assert.equal(report.valid, false);
    assert.equal(report.errors, 1);
    assert.deepEqual(report.items[0].problems[0], {
      severity: "error",
      rule: "openapi",
      message: "must have required property 'description'",
      location: "multi/responses.yaml",
      line: 1,
      column: 1,
      pointer: "#/ok",
    });
  });

  await t.test("--format sarif: SARIF 2.1.0 with regions", async () => {
    const result = await run(["validate", "missing-version.yaml", "--format", "sarif"]);
    assert.equal(result.status, 1);
    const sarif = JSON.parse(result.stdout);
    assert.equal(sarif.version, "2.1.0");
    const [finding] = sarif.runs[0].results;
    assert.equal(finding.ruleId, "openapi");
    assert.equal(finding.level, "error");
    assert.deepEqual(finding.locations[0].physicalLocation, {
      artifactLocation: { uri: "missing-version.yaml" },
      region: { startLine: 2, startColumn: 1 },
    });
    assert.ok(sarif.runs[0].tool.driver.rules.some((rule) => rule.id === "openapi"));
  });

  await t.test("warnings pass, --strict fails on them", async () => {
    const loose = await run(["validate", "no-operation-id.yaml"]);
    assert.equal(loose.status, 0, loose.stderr);
    assert.match(loose.stderr, /no operationId/, "the portal's link check warns");

    const strict = await run(["validate", "no-operation-id.yaml", "--strict"]);
    assert.equal(strict.status, 1);
    assert.match(strict.stderr, /--strict fails on warnings/);
  });

  await t.test("--format is checked", async () => {
    const result = await run(["validate", "valid-3.1.yaml", "--format", "xml"]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /--format must be one of pretty, json, sarif/);
  });

  await t.test(
    "remote $refs: skipped with a warning, followed with --remote; URLs as the spec",
    async () => {
      const server = http.createServer((req, res) => {
        const file = path.join(FIXTURES, "multi", path.basename(req.url));
        if (!fs.existsSync(file)) return res.writeHead(404).end();
        res.writeHead(200, { "content-type": "application/yaml" }).end(fs.readFileSync(file));
      });
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      const base = `http://127.0.0.1:${server.address().port}`;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-validate-"));
      try {
        const spec = path.join(dir, "remote-ref.yaml");
        fs.writeFileSync(
          spec,
          fs.readFileSync(fixture("remote-ref.yaml"), "utf8").replace("REMOTE", base),
        );

        const skipped = await run(["validate", spec]);
        assert.equal(skipped.status, 0, skipped.stderr);
        assert.match(skipped.stderr, /not checked \(remote; use --remote\)/);

        const followed = await run(["validate", spec, "--remote", "--format", "json"]);
        assert.equal(followed.status, 1);
        const problem = JSON.parse(followed.stdout).items[0].problems[0];
        assert.equal(problem.location, `${base}/responses.yaml`);
        assert.equal(problem.line, 1);

        const url = await run(["validate", `${base}/root.yaml`, "--format", "json"]);
        assert.equal(url.status, 1, "a URL is fetched, its relative $refs too");
        assert.equal(
          JSON.parse(url.stdout).items[0].problems[0].location,
          `${base}/responses.yaml`,
        );
      } finally {
        server.close();
        fs.rmSync(dir, { recursive: true, force: true });
      }
    },
  );
});

test("rapidoc validate: an Arazzo document", async (t) => {
  const arazzo = (name) => path.join("arazzo", `${name}.arazzo.yaml`);

  await t.test(
    "a valid document passes; a `$` of the text's own is not an expression",
    async () => {
      const result = await run(["validate", arazzo("valid")]);
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /Valid Arazzo/);
      assert.match(result.stdout, /1 Arazzo file\(s\) checked: 0 error\(s\), 0 warning\(s\)/);
    },
  );

  await t.test("mistyped expressions, names and operationIds, each at its line", async () => {
    const result = await run(["validate", arazzo("mistakes"), "--format", "json"]);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout);
    assert.equal(report.items[0].kind, "arazzo");
    assert.deepEqual(
      report.items[0].problems.map((p) => `${p.line}:${p.column} ${p.rule} ${p.message}`),
      [
        '17:22 operation no operation "placeOrdr" in "shop": did you mean "placeOrder"?',
        '20:18 arazzo "$inputs.skew": workflow "checkout" has no input "skew"',
        '22:24 arazzo unknown expression "$statuscode": did you mean "$statusCode"?',
        '24:20 arazzo "$response.bdy#/id": after $response comes header, query, path or body: did you mean "body"?',
        '30:20 arazzo refers to unknown step "placeOrdr": did you mean "placeOrder"?',
        '33:20 arazzo "$steps.placeOrder.output.orderId": after the step id comes "outputs" ($steps.placeOrder.outputs.<name>)',
        '37:16 arazzo "$steps.placeOrder.outputs.orderID": step "placeOrder" has no output "orderID": did you mean "orderId"?',
        '38:14 arazzo unknown expression "$step.readOrder.outputs.total": did you mean "$steps"?',
      ],
    );
    assert.equal(report.items[0].problems[0].pointer, "#/workflows/0/steps/0/operationId");
  });

  await t.test("pretty and sarif point at the Arazzo file", async () => {
    const pretty = await run(["validate", arazzo("mistakes")]);
    assert.equal(pretty.status, 1);
    assert.match(pretty.stderr, /arazzo\/mistakes\.arazzo\.yaml:17:22 {2}no operation "placeOrdr"/);
    const sarif = JSON.parse(
      (await run(["validate", arazzo("mistakes"), "--format", "sarif"])).stdout,
    );
    const [first] = sarif.runs[0].results;
    assert.equal(first.ruleId, "operation");
    assert.equal(first.locations[0].physicalLocation.region.startLine, 17);
  });

  await t.test("valid Arazzo that flow run can't run yet is a warning", async () => {
    const result = await run(["validate", arazzo("xpath")]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /rapidoc flow run can't run "checkout": .*xpath is not supported/);
    assert.equal((await run(["validate", arazzo("xpath"), "--strict"])).status, 1);
  });

  await t.test("a source that can't be read, and YAML that can't be parsed", async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-validate-arazzo-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const text = fs.readFileSync(fixture(arazzo("valid")), "utf8");
    fs.writeFileSync(path.join(dir, "lost.arazzo.yaml"), text);
    const lost = await run(["validate", "lost.arazzo.yaml", "--format", "json"], { cwd: dir });
    assert.equal(lost.status, 1);
    assert.deepEqual(
      JSON.parse(lost.stdout).items[0].problems.map((p) => `${p.line} ${p.rule} ${p.message}`),
      ['7 ref source "shop": can\'t read api.yaml: file not found'],
    );
    fs.writeFileSync(path.join(dir, "broken.arazzo.yaml"), "arazzo: 1.0.1\ninfo: [\n");
    const broken = await run(["validate", "broken.arazzo.yaml", "--format", "json"], { cwd: dir });
    assert.equal(broken.status, 1);
    assert.equal(JSON.parse(broken.stdout).items[0].problems[0].rule, "syntax");
  });

  await t.test("a source at an address is read only with --remote", async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-validate-arazzo-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const text = fs
      .readFileSync(fixture(arazzo("valid")), "utf8")
      .replace("./api.yaml", "https://example.invalid/api.yaml");
    fs.writeFileSync(path.join(dir, "remote.arazzo.yaml"), text);
    const result = await run(["validate", "remote.arazzo.yaml"], { cwd: dir });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /source "shop" not read \(remote; use --remote\)/);
  });
});

test("rapidoc validate: an Arazzo document against the specification's schema", async (t) => {
  const problemsOf = async (file, options) => {
    const result = await run(["validate", file, "--format", "json"], options);
    return JSON.parse(result.stdout).items[0].problems.map(
      (p) => `${p.line} ${p.severity} ${p.message}`,
    );
  };

  await t.test("unknown, missing and wrong fields, each said once", async () => {
    assert.deepEqual(await problemsOf(path.join("arazzo", "schema.arazzo.yaml")), [
      '3 error "version" is required',
      "5 error must match the pattern ^[A-Za-z0-9_\\-]+$",
      '7 error must be "arazzo" or "openapi"',
      '10 error unknown field "summery"',
      '12 error "stepId" is required',
      '12 error unknown field "stepID"',
      '15 error "in" is required',
      "18 error must have property context when property type is present",
      "18 error a jsonpath condition is a JSONPath query; write a comparison as a filter ($[?@.status == 'ok'])",
      "22 error must be end, goto or retry",
      "23 error needs exactly one of operationId, operationPath, workflowId or x-operation",
      "25 error must be {$sourceDescriptions.<name>.url}#/paths/<path>/<method>, the path's slashes written ~1",
      '29 error "value" is required',
      "31 error goto needs a stepId or a workflowId",
      "34 error needs at least one step",
    ]);
  });

  await t.test("Arazzo: the rules the specification states in its text", async () => {
    assert.deepEqual(await problemsOf(path.join("arazzo", "rules.arazzo.yaml")), [
      "16 error with more than one source description, write it as $sourceDescriptions.<name>.placeOrder",
      "21 error repeats parameters[0]: a parameter is unique by name and in",
      "24 error unresolved reference $components.parameters.missing",
      "27 error a jsonpath condition is a JSONPath query; write a comparison as a filter ($[?@.status == 'ok'])",
      '35 error a parameter of an action takes no "in": it is an input of the workflow the action goes to',
      '41 error no operation "onOrdr" in "events": did you mean "onOrder"?',
      '44 error no step "nowhere"',
      '45 error "$workflows.notify.steps.ghost": workflow "notify" has no step "ghost"',
      '48 error operation "sendOrder" of "events" is a send operation',
      '50 error "$message.payload.id": after $message.payload comes a JSON pointer ($message.payload#/id)',
      "52 error must be {$sourceDescriptions.<name>.url}#/paths/<path>/<method>, the path's slashes written ~1",
      '55 error "action" is for a step of an AsyncAPI source; this step\'s source is OpenAPI',
      "61 error a step that calls a workflow takes no requestBody: pass its inputs as parameters",
    ]);
  });

  await t.test(
    "Arazzo: what the text allows and a published schema rejects is valid",
    async (t) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-validate-arazzo-"));
      t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
      fs.copyFileSync(fixture(path.join("arazzo", "api.yaml")), path.join(dir, "api.yaml"));
      const text = (version, step) =>
        [
          `arazzo: ${version}`,
          'info: { title: T, version: "1" }',
          "sourceDescriptions: [{ name: shop, url: ./api.yaml, type: openapi }]",
          "workflows:",
          "  - workflowId: w",
          "    steps:",
          "      - stepId: a",
          "        operationId: placeOrder",
          ...step.map((line) => `        ${line}`),
          "",
        ].join("\n");
      // 1.0: the schema rejects every criterion whose type is an object
      fs.writeFileSync(
        path.join(dir, "type.arazzo.yaml"),
        text("1.0.1", [
          "successCriteria:",
          "  - context: $response.body",
          "    condition: $.id",
          "    type: { type: jsonpath, version: draft-goessner-dispatch-jsonpath-00 }",
        ]),
      );
      assert.deepEqual(await problemsOf("type.arazzo.yaml", { cwd: dir }), []);
      // 1.1: the schema of 2026-04-15 takes only a string as a replacement's value
      fs.writeFileSync(
        path.join(dir, "value.arazzo.yaml"),
        text("1.1.0", [
          "requestBody:",
          "  payload: { sku: a, quantity: 1 }",
          "  replacements:",
          "    - { target: /quantity, value: 2 }",
          "    - { target: /sku, value: null }",
        ]),
      );
      assert.deepEqual(await problemsOf("value.arazzo.yaml", { cwd: dir }), []);
      // A broken 1.1 step is reported as the kind of step it was written as, not as all three
      fs.writeFileSync(
        path.join(dir, "step.arazzo.yaml"),
        text("1.1.0", ["timeout: soon", "parameters: [{ name: q, value: a }]"]),
      );
      assert.deepEqual(await problemsOf("step.arazzo.yaml", { cwd: dir }), [
        "9 error must be an integer",
        '10 error "in" is required',
      ]);
    },
  );

  await t.test("Arazzo 1.1: AsyncAPI steps, querystring, selector objects and $self", async (t) => {
    const file = path.join("arazzo", "v1.1.arazzo.yaml");
    const valid = await run(["validate", file]);
    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /Valid Arazzo/);
    assert.match(valid.stderr, /flow run can't run "w": .*AsyncAPI steps \(channelPath\) are not/);

    // The same document marked 1.0: what only 1.1 has is said so
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-validate-arazzo-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    for (const name of ["api.yaml", "events.yaml"])
      fs.copyFileSync(fixture(path.join("arazzo", name)), path.join(dir, name));
    const text = fs.readFileSync(fixture(file), "utf8");
    fs.writeFileSync(path.join(dir, "old.arazzo.yaml"), text.replace("1.1.0", "1.0.1"));
    const is11 = ": this is Arazzo 1.1, and the document says 1.0.1";
    assert.deepEqual(await problemsOf("old.arazzo.yaml", { cwd: dir }), [
      `2 error unknown field "$self"${is11}`,
      `12 error must be "arazzo" or "openapi"${is11}`,
      `20 error must be "path", "query", "header" or "cookie"${is11}`,
      `24 error must be a string${is11}`,
      `27 error needs one of "operationId", "operationPath" or "workflowId"${is11}`,
      `28 error unknown field "channelPath"${is11}`,
      `29 error unknown field "action"${is11}`,
      `30 error unknown field "correlationId"${is11}`,
      `31 error unknown field "timeout"${is11}`,
    ]);

    // A version with no schema here is checked without one, and says so
    fs.writeFileSync(path.join(dir, "new.arazzo.yaml"), text.replace("1.1.0", "1.9.0"));
    assert.equal(
      (await problemsOf("new.arazzo.yaml", { cwd: dir }))[0],
      "1 warning checked without the specification's schema: this validates Arazzo 1.0 and 1.1, and the document says 1.9.0",
    );
  });
});

test("rapidoc flow run: a workflow with a mistake in the file does not run", async () => {
  const result = await run([
    "flow",
    "run",
    path.join("arazzo", "mistakes.arazzo.yaml"),
    "--server",
    "shop=http://127.0.0.1:9",
  ]);
  assert.equal(result.status, 3);
  assert.match(result.stderr, /checkout could not run: can't run: outputs\.orderId "\$steps/);
  assert.match(result.stderr, /and 4 more \(rapidoc validate arazzo\/mistakes\.arazzo\.yaml\)/);
});
