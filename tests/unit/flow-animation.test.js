// The path walker of <rapi-flow>'s animation (packages/rapidoc/src/utils/flow-animation): the
// animation path a workflow and an `animate` value give, and that it agrees with runWorkflow.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { buildFlowGraph } from "../../packages/rapidoc/src/utils/arazzo/graph.js";
import {
  buildAnimationPath,
  parseAnimateValue,
} from "../../packages/rapidoc/src/utils/flow-animation/index.js";
import { buildMcpManifest } from "../../packages/rapidoc/src/utils/mcp/manifest.js";
import { createMcpWorkflowRuntime } from "../../packages/rapidoc/src/utils/mcp/workflow-runtime.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (name) =>
  fs.readFileSync(path.join(here, "../../sites/rapidoc/public/specs", name), "utf8");
const petstore = parseYaml(read("petstore.yaml"));

const status = (code) => ({ condition: `$statusCode == ${code}` });

/** An Arazzo document over the Petstore, its workflows given. */
const arazzoOf = (workflows) => ({
  arazzo: "1.0.1",
  info: { title: "Animation fixtures", version: "1" },
  sourceDescriptions: [{ name: "petstore", url: "./petstore.yaml", type: "openapi" }],
  workflows,
});

// find → order → ship → audit. order retries on 503 (twice at most), goes back to find on 404,
// and jumps to audit for a big order (a body condition: unclear); ship checks the body too.
const ORDERS = {
  workflowId: "orders",
  steps: [
    { stepId: "find", operationId: "findPetsByStatus", successCriteria: [status(200)] },
    {
      stepId: "order",
      operationId: "placeOrder",
      successCriteria: [status(200)],
      onSuccess: [
        {
          name: "big",
          type: "goto",
          stepId: "audit",
          criteria: [{ condition: "$response.body#/quantity > 10" }],
        },
      ],
      onFailure: [
        { name: "busy", type: "retry", retryLimit: 2, criteria: [status(503)] },
        { name: "gone", type: "goto", stepId: "find", criteria: [status(404)] },
      ],
    },
    {
      stepId: "ship",
      operationId: "getOrderById",
      successCriteria: [status(200), { condition: "$response.body#/status == 'placed'" }],
    },
    { stepId: "audit", operationId: "getPetById", successCriteria: [status(200)] },
  ],
};

const graphOf = (workflow, workflowId) => buildFlowGraph(arazzoOf([workflow]), workflowId);

/** The path as short strings: `order#2 503 failed`, `→ find (0)`, `end failed`. */
function trail(graph, value, options) {
  const { moves, warnings } = buildAnimationPath(graph, value, options);
  const text = moves.map((m) =>
    m.kind === "step"
      ? `${m.stepId}#${m.attempt} ${m.status} ${m.outcome}`
      : m.kind === "line"
        ? `→ ${m.to}${m.line === "seq" ? "" : ` (${m.line})`}`
        : `end ${m.outcome}${m.loopsBackTo ? ` ${m.loopsBackTo}` : ""}${m.workflow ? ` ${m.workflow}` : ""}`,
  );
  return { text, warnings };
}

describe("flow animation: the animate value", () => {
  it("reads modes, scenarios and unknown words", () => {
    assert.equal(parseAnimateValue("").mode, "happy");
    assert.equal(parseAnimateValue("true").mode, "happy");
    assert.equal(parseAnimateValue("Tour").mode, "tour");
    const unknown = parseAnimateValue("sometimes");
    assert.equal(unknown.mode, "happy");
    assert.equal(unknown.warnings.length, 1);
    const s = parseAnimateValue(" pay:503, 200 ; ship:409;");
    assert.equal(s.mode, "scenario");
    assert.deepEqual(
      [...s.scenario],
      [
        ["pay", "503, 200"],
        ["ship", "409"],
      ],
    );
  });
});

describe("flow animation: the path walker", () => {
  const graph = graphOf(ORDERS);

  it("plays the default path: a body condition in success criteria counts as met, in an action's as not met", () => {
    assert.deepEqual(trail(graph, "happy").text, [
      "find#1 200 passed",
      "→ order",
      "order#1 200 passed",
      "→ ship",
      "ship#1 200 passed",
      "→ audit",
      "audit#1 200 passed",
      "→ outputs",
      "end passed",
    ]);
  });

  it("uses a scenario's statuses in turn, then the default status", () => {
    const { text } = trail(graph, "order:503,200");
    assert.deepEqual(text.slice(2, 6), [
      "order#1 503 failed",
      "→ order (1)",
      "order#2 200 passed",
      "→ ship",
    ]);
  });

  it("fails the step once the retries run out", () => {
    const { text } = trail(graph, "order:503");
    assert.deepEqual(text.slice(2), [
      "order#1 503 failed",
      "→ order (1)",
      "order#2 503 failed",
      "→ order (1)",
      "order#3 503 failed",
      "end failed",
    ]);
  });

  it("counts the retries that led to a step", () => {
    const { moves } = buildAnimationPath(graph, "order:503,503,200");
    assert.deepEqual(
      moves.filter((m) => m.stepId === "order").map((m) => m.retry),
      [0, 1, 2],
    );
  });

  it("ends failed on a failure no action handles", () => {
    assert.deepEqual(trail(graph, "ship:500").text.slice(-2), ["ship#1 500 failed", "end failed"]);
  });

  it("takes the action a scenario names, with a status that makes it run", () => {
    assert.deepEqual(trail(graph, "order:big").text.slice(2, 5), [
      "order#1 200 passed",
      "→ audit (0)",
      "audit#1 200 passed",
    ]);
    assert.deepEqual(trail(graph, "order:gone").text.slice(2, 4), [
      "order#1 404 failed",
      "→ find (2)",
    ]);
  });

  it("stops a loop when it comes back to a state it has been in", () => {
    assert.deepEqual(trail(graph, "order:404").text, [
      "find#1 200 passed",
      "→ order",
      "order#1 404 failed",
      "→ find (2)",
      "end loop find",
    ]);
    // Retries are counted for the whole run, as runWorkflow counts them: each time round the
    // loop uses one, so the state changes until they run out
    const { text } = trail(graph, "order:404,503");
    assert.equal(text.at(-1), "end failed");
    assert.equal(text.filter((t) => t === "→ order (1)").length, 2);
  });

  it("warns about unknown steps, unknown actions and random lists, and ignores them", () => {
    const { text, warnings } = trail(graph, "nope:500; order:random:503,200; ship:later");
    assert.equal(warnings.length, 3);
    assert.equal(text.at(-1), "end passed");
  });

  it("picks the default status from the documented responses and the success criteria", () => {
    const created = {
      workflowId: "create",
      steps: [{ stepId: "add", operationId: "addPet", successCriteria: [status(201)] }],
    };
    const g = graphOf(created);
    assert.equal(trail(g, "happy").text[0], "add#1 201 passed");
    const responses = () => ["400", "201", "2XX"];
    assert.equal(trail(g, "happy", { responses }).text[0], "add#1 201 passed");
    // No success criteria: a 2xx passes
    const plain = graphOf({ workflowId: "p", steps: [{ stepId: "a", operationId: "addPet" }] });
    assert.equal(trail(plain, "happy", { responses: () => ["204"] }).text[0], "a#1 204 passed");
  });

  it("evaluates the status parts of a mixed condition", () => {
    const mixed = graphOf({
      workflowId: "mixed",
      steps: [
        {
          stepId: "a",
          operationId: "addPet",
          successCriteria: [{ condition: "$statusCode == 200 && $response.body#/ok == true" }],
          onFailure: [
            {
              name: "later",
              type: "goto",
              stepId: "b",
              criteria: [{ condition: "$statusCode == 503 || $response.header.X == 'y'" }],
            },
          ],
        },
        { stepId: "b", operationId: "getPetById" },
      ],
    });
    assert.equal(trail(mixed, "happy").text[0], "a#1 200 passed");
    assert.deepEqual(trail(mixed, "a:503").text.slice(0, 2), ["a#1 503 failed", "→ b (0)"]);
    assert.deepEqual(trail(mixed, "a:500").text, ["a#1 500 failed", "end failed"]);
  });

  it("ends with the workflow a goto goes to", () => {
    const g = graphOf({
      workflowId: "hand-off",
      steps: [
        {
          stepId: "a",
          operationId: "addPet",
          onSuccess: [{ name: "next", type: "goto", workflowId: "other" }],
        },
      ],
    });
    assert.deepEqual(trail(g, "happy").text, ["a#1 200 passed", "end passed other"]);
  });

  it("decides a workflow step by walking the workflow it calls", () => {
    const doc = arazzoOf([
      {
        workflowId: "main",
        steps: [
          { stepId: "sub", workflowId: "child" },
          { stepId: "after", operationId: "getPetById" },
        ],
      },
      {
        workflowId: "child",
        steps: [{ stepId: "c", operationId: "addPet", successCriteria: [status(418)] }],
      },
    ]);
    const options = { graphOf: (id) => buildFlowGraph(doc, id) };
    assert.deepEqual(trail(buildFlowGraph(doc, "main"), "happy", options).text.slice(0, 2), [
      "sub#1  failed",
      "end failed",
    ]);
    // Without the called workflow's graph, the step passes
    assert.equal(trail(buildFlowGraph(doc, "main"), "happy").text[0], "sub#1  passed");
  });
});

describe("flow animation: tour", () => {
  const graph = graphOf(ORDERS, "orders");
  /** Each variant as its caption and its steps: `order#2 503 failed`, then how it ends. */
  const tour = (g, options) => {
    const { variants, warnings } = buildAnimationPath(g, "tour", options);
    return {
      variants: variants.map(({ caption, moves }) => [
        caption,
        moves
          .filter((m) => m.kind !== "line")
          .map((m) =>
            m.kind === "step"
              ? `${m.stepId}#${m.attempt} ${m.status}${m.outcome === "failed" ? " failed" : ""}`
              : `end ${m.outcome}${m.loopsBackTo ? ` ${m.loopsBackTo}` : ""}`,
          )
          .join(", "),
      ]),
      warnings,
    };
  };

  it("plays the default path, then each branch once: two for a retry, body-only ones too", () => {
    const { variants, warnings } = tour(graph);
    assert.deepEqual(variants, [
      ["Default path", "find#1 200, order#1 200, ship#1 200, audit#1 200, end passed"],
      [
        "order: $response.body#/quantity > 10 → goto audit",
        "find#1 200, order#1 200, audit#1 200, end passed",
      ],
      [
        "order: status 503 → retry 2×, then succeeds",
        "find#1 200, order#1 503 failed, order#2 200, ship#1 200, audit#1 200, end passed",
      ],
      [
        "order: status 503 → retry 2×, until retries run out",
        "find#1 200, order#1 503 failed, order#2 503 failed, order#3 503 failed, end failed",
      ],
      ["order: status 404 → goto find", "find#1 200, order#1 404 failed, end loop find"],
    ]);
    assert.deepEqual(warnings, []);
  });

  it("happy and a scenario play one variant, with no caption", () => {
    for (const value of ["happy", "order:503,200"]) {
      const path = buildAnimationPath(graph, value);
      assert.equal(path.variants.length, 1);
      assert.equal(path.variants[0].caption, "");
      assert.equal(path.moves, path.variants[0].moves);
    }
  });

  it("drops a variant whose path repeats an earlier one", () => {
    // An end action on failure plays like a failure no action handles: one variant, not two
    const g = graphOf(
      {
        workflowId: "w",
        steps: [
          {
            stepId: "a",
            operationId: "getPetById",
            successCriteria: [status(200)],
            onFailure: [
              { name: "stop", type: "end", criteria: [status(404)] },
              { name: "stop2", type: "end", criteria: [status(400)] },
            ],
          },
        ],
      },
      "w",
    );
    const { variants } = tour(g, { responses: () => ["200", "400", "404"] });
    assert.deepEqual(
      variants.map((v) => v[0]),
      ["Default path", "a: status 404 → stop the workflow"],
    );
  });

  it("leaves out an action that can never run, with a warning", () => {
    const g = graphOf(
      {
        workflowId: "w",
        steps: [
          {
            stepId: "a",
            operationId: "getPetById",
            successCriteria: [status(200)],
            onFailure: [
              { name: "any5xx", type: "retry", criteria: [{ condition: "$statusCode >= 500" }] },
              // always taken by any5xx first
              { name: "busy", type: "goto", stepId: "a", criteria: [status(503)] },
              { name: "rest", type: "end" },
              // after one with no criteria: shadowed
              { name: "never", type: "end", criteria: [status(418)] },
            ],
          },
        ],
      },
      "w",
    );
    const { variants, warnings } = tour(g);
    assert.deepEqual(
      variants.map((v) => v[0]),
      [
        "Default path",
        "a: $statusCode >= 500 → retry, then succeeds",
        "a: $statusCode >= 500 → retry, until retries run out",
        "a: otherwise → stop the workflow",
      ],
    );
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /"busy" can never run/);
    assert.match(warnings[1], /"never" can never run/);
  });

  it("gives a failure action with no status condition the first documented non-2xx, or 500", () => {
    const step = {
      stepId: "a",
      operationId: "getPetById",
      successCriteria: [status(200)],
      onFailure: [{ name: "stop", type: "end" }],
    };
    const g = graphOf({ workflowId: "w", steps: [step] }, "w");
    assert.deepEqual(
      tour(g, { responses: () => ["200", "404"] }).variants[1][1],
      "a#1 404 failed, end failed",
    );
    assert.deepEqual(tour(g).variants[1][1], "a#1 500 failed, end failed");
  });

  it("skips success actions of type retry, which a run ignores", () => {
    const g = graphOf(
      {
        workflowId: "w",
        steps: [
          {
            stepId: "a",
            operationId: "getPetById",
            onSuccess: [{ name: "again", type: "retry", criteria: [status(200)] }],
          },
        ],
      },
      "w",
    );
    assert.deepEqual(
      tour(g).variants.map((v) => v[0]),
      ["Default path"],
    );
  });

  it("still plays report as happy, with a warning", () => {
    const path = buildAnimationPath(graph, "report");
    assert.equal(path.variants.length, 1);
    assert.match(path.warnings[0], /not supported yet/);
  });
});

describe("flow animation: the walker and runWorkflow take the same path", () => {
  // Conditions on the status only, so the walker and the runner must agree
  const PET = [{ name: "petId", in: "path", value: 1 }];
  const STATUS_ONLY = {
    workflowId: "statusOnly",
    steps: [
      { stepId: "find", operationId: "findPetsByStatus", successCriteria: [status(200)] },
      {
        stepId: "order",
        operationId: "placeOrder",
        successCriteria: [status(200)],
        onFailure: [
          { name: "busy", type: "retry", retryLimit: 2, criteria: [status(503)] },
          { name: "gone", type: "goto", stepId: "find", criteria: [status(404)] },
          { name: "stop", type: "end", criteria: [status(500)] },
        ],
      },
      {
        stepId: "ship",
        operationId: "getOrderById",
        parameters: [{ name: "orderId", in: "path", value: 1 }],
        successCriteria: [status(200)],
        onSuccess: [{ name: "skip", type: "goto", stepId: "done", criteria: [status(200)] }],
      },
      {
        stepId: "audit",
        operationId: "getPetById",
        parameters: PET,
        successCriteria: [status(200)],
      },
      {
        stepId: "done",
        operationId: "getPetById",
        parameters: PET,
        successCriteria: [status(200)],
      },
    ],
  };
  const doc = arazzoOf([STATUS_ONLY]);
  const manifest = buildMcpManifest(petstore, { arazzo: doc });
  const tool = manifest.tools.find((t) => t.workflow === "statusOnly");
  const PATHS = {
    find: "GET /pet/findByStatus",
    order: "POST /store/order",
    ship: "GET /store/order/1",
    audit: "GET /pet/1",
    done: "GET /pet/1",
  };

  /** The runner's steps with each step answered by its scenario statuses in turn (else 200). */
  async function runnerTrail(scenario) {
    const lists = Object.fromEntries(
      Object.entries(scenario).map(([id, codes]) => [PATHS[id], { codes, n: 0 }]),
    );
    const fetch = async (url, init) => {
      const key = `${init.method} ${new URL(url).pathname.replace("/api/v3", "")}`;
      const list = lists[key];
      const code = list ? list.codes[list.n++ % list.codes.length] : 200;
      return {
        ok: code < 300,
        status: code,
        headers: new Map([["content-type", "application/json"]]),
        text: async () => JSON.stringify({ id: 1 }),
      };
    };
    const seen = [];
    const runtime = createMcpWorkflowRuntime(manifest, { fetch, sleep: async () => {} });
    await runtime.callTool(
      tool.name,
      { status: "available", petId: 1, orderId: 1 },
      {
        onStep: (s) =>
          seen.push(`${s.stepId}#${s.attempt} ${s.outcome === "success" ? "passed" : "failed"}`),
      },
    );
    return seen;
  }

  const walkerTrail = (scenario) => {
    const value = Object.entries(scenario)
      .map(([id, codes]) => `${id}:${codes.join(",")}`)
      .join(";");
    const { moves } = buildAnimationPath(buildFlowGraph(doc, "statusOnly"), value || "happy");
    return moves
      .filter((m) => m.kind === "step")
      .map((m) => `${m.stepId}#${m.attempt} ${m.outcome}`);
  };

  for (const scenario of [
    {},
    { order: [503, 200] },
    { order: [503] },
    { order: [500] },
    { order: [404, 200] },
    { ship: [500] },
  ]) {
    it(`agrees on ${JSON.stringify(scenario)}`, async () => {
      assert.deepEqual(walkerTrail(scenario), await runnerTrail(scenario));
    });
  }
});
