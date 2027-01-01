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
import { MAX_RETRIES_SHOWN } from "../../packages/rapidoc/src/utils/flow-animation/walker.js";
import {
  endRest,
  segmentMs,
  segmentsOf,
} from "../../packages/rapidoc/src/utils/flow-animation/timing.js";
import { chipOf, endChip } from "../../packages/rapidoc/src/utils/flow-animation/chip.js";
import { renderArazzoWorkflow } from "../../packages/rapidoc/src/utils/arazzo/index.js";
import { renderFlowDiagram } from "../../packages/rapidoc/src/utils/arazzo/svg.js";
import {
  findRecordedRun,
  readRunReport,
} from "../../packages/rapidoc/src/utils/arazzo/run-report.js";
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
        // No status meets both, so the called workflow fails
        steps: [
          { stepId: "c", operationId: "addPet", successCriteria: [status(418), status(419)] },
        ],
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

  it("gives each variant a short label: the kind of branch and the action's name", () => {
    const labels = buildAnimationPath(graph, "tour").variants.map((v) => v.label);
    assert.deepEqual(labels, [
      "Happy path",
      "Goto · big",
      "Retry · recovers",
      "Retry · gives up",
      "Goto · gone",
    ]);
  });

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

  it("happy and a scenario play one variant, with no caption, and a label", () => {
    for (const [value, label] of [
      ["happy", "Happy path"],
      ["order:503,200", "Scenario"],
    ]) {
      const path = buildAnimationPath(graph, value);
      assert.equal(path.variants.length, 1);
      assert.equal(path.variants[0].caption, "");
      assert.equal(path.variants[0].label, label);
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

  it("plays the branch of a step off the default path on a variant that reaches it", () => {
    // ship is reached only when find fails over to retry... here: only through order's goto
    const g = graphOf(
      {
        workflowId: "w",
        steps: [
          {
            stepId: "a",
            operationId: "getPetById",
            onSuccess: [
              {
                name: "special",
                type: "goto",
                stepId: "c",
                criteria: [{ condition: "$response.body#/special == true" }],
              },
              { name: "done", type: "end" },
            ],
          },
          { stepId: "b", operationId: "getPetById" },
          {
            stepId: "c",
            operationId: "getPetById",
            successCriteria: [status(200)],
            onFailure: [{ name: "stop", type: "end", criteria: [status(404)] }],
          },
        ],
      },
      "w",
    );
    const { variants } = tour(g, { responses: () => ["200", "404"] });
    assert.deepEqual(variants, [
      ["Default path", "a#1 200, end passed"],
      ["a: $response.body#/special == true → goto c", "a#1 200, c#1 200, end passed"],
      ["c: status 404 → stop the workflow", "a#1 200, c#1 404 failed, end failed"],
    ]);
  });
});

describe("flow animation: report", () => {
  const fixtures = path.join(here, "../fixtures/flow");
  const shop = parseYaml(fs.readFileSync(path.join(fixtures, "shop.arazzo.yaml"), "utf8"));
  const report = readRunReport(fs.readFileSync(path.join(fixtures, "report.json"), "utf8"));
  const play = (workflowId) => {
    const graph = buildFlowGraph(shop, workflowId);
    return trail(graph, "report", { run: findRecordedRun(report, workflowId) });
  };

  it("plays a recorded run as it happened: its statuses, retries on their line, its end", () => {
    assert.deepEqual(play("browse").text, [
      "list#1 200 passed",
      "→ read",
      "read#1 503 failed",
      "→ read (0)",
      "read#2 200 passed",
      "→ outputs",
      "end passed",
    ]);
    assert.deepEqual(play("checkout").text, ["read#1 404 failed", "end failed"]);
  });

  it("counts the retries that led to a step, as the walker does", () => {
    const graph = buildFlowGraph(shop, "browse");
    const run = {
      status: "failed",
      log: [
        { stepId: "list", attempt: 1, outcome: "success", response: { status: 200 } },
        ...[1, 2, 3].map((attempt) => ({
          stepId: "read",
          attempt,
          outcome: "failure",
          response: { status: 503 },
          ...(attempt < 3 && { action: { type: "retry", name: "again" } }),
        })),
      ],
    };
    const { moves } = buildAnimationPath(graph, "report", { run });
    assert.deepEqual(
      moves.filter((m) => m.kind === "step").map((m) => m.retry),
      [0, 0, 1, 2],
    );
    assert.deepEqual(moves.at(-1), { kind: "end", outcome: "failed" });
  });

  it("leaves out the steps of a called workflow, and plays nothing without a run", () => {
    const graph = buildFlowGraph(shop, "audit");
    const run = {
      status: "passed",
      log: [
        { stepId: "list › inner", attempt: 1, outcome: "success" },
        { stepId: "list", attempt: 1, outcome: "success", response: { status: 200 } },
      ],
    };
    assert.deepEqual(
      buildAnimationPath(graph, "report", { run }).moves.map((m) => m.kind),
      ["step", "line", "end"],
    );
    const none = buildAnimationPath(graph, "report", { run: null });
    assert.deepEqual(none.variants, []);
    assert.deepEqual(none.moves, []);
  });

  it("ends a run where a goto left for another workflow, or an end action stopped it", () => {
    const graph = graphOf({
      workflowId: "w",
      steps: [
        {
          stepId: "a",
          operationId: "getPetById",
          onSuccess: [{ name: "go", type: "goto", workflowId: "other" }],
          onFailure: [{ name: "stop", type: "end" }],
        },
        { stepId: "b", operationId: "getPetById" },
      ],
    });
    const run = (outcome, action, status) => ({
      status,
      log: [{ stepId: "a", attempt: 1, outcome, response: { status: 200 }, action }],
    });
    const left = run("success", { type: "goto", name: "go", workflowId: "other" }, "passed");
    assert.deepEqual(buildAnimationPath(graph, "report", { run: left }).moves.at(-1), {
      kind: "end",
      outcome: "passed",
      workflow: "other",
    });
    const stopped = run("failure", { type: "end", name: "stop" }, "failed");
    assert.deepEqual(
      buildAnimationPath(graph, "report", { run: stopped }).moves.map((m) => m.kind),
      ["step", "end"],
    );
  });
});

describe("flow animation: the animated SVG (renderFlowDiagram's animate)", () => {
  const arazzo = read("petstore.arazzo.yaml");
  const sources = { petstore: read("petstore.yaml") };
  const svgOf = (animate, view = "compact") =>
    renderArazzoWorkflow(arazzo, { workflowId: "orderOrReserve", sources, view, animate }).svg;

  it("adds a layer of keyframes, and nothing without animate", () => {
    const plain = svgOf("");
    assert.doesNotMatch(plain, /rf-anim/);
    const svg = svgOf("happy");
    assert.equal(svg.slice(0, svg.indexOf('<g class="rf-anim ')), plain.slice(0, -"</svg>".length));
    assert.match(
      svg,
      /<circle class="rf-anim-dot"[^>]*animation:rf-anim-dot [\d.]+s linear infinite/,
    );
    // A ring for each box the path passes through: the inputs, the three steps and the outputs
    assert.equal(svg.match(/class="rf-anim-ring"/g).length, 5);
    assert.match(svg, /prefers-reduced-motion:reduce/);
    assert.doesNotMatch(svg, /<script/);
  });

  it("moves the dot forward in time only", () => {
    const svg = svgOf("tour");
    const dot = svg.match(/@keyframes rf-anim-dot\{(.*?)\}\}/)[1];
    const at = [...dot.matchAll(/([\d.]+)%\{/g)].map((m) => Number(m[1]));
    assert.ok(at.length > 20);
    assert.ok(
      at.every((p, i) => i === 0 || p > at[i - 1]),
      "strictly increasing",
    );
    assert.ok(at.at(-1) <= 100);
  });

  it("makes room for a tour's captions under the diagram", () => {
    const height = (svg) => Number(svg.match(/height="([\d.]+)"/)[1]);
    assert.equal(height(svgOf("tour")), height(svgOf("")) + 30);
    assert.equal(height(svgOf("happy")), height(svgOf("")));
    assert.match(svgOf("tour"), /class="rf-anim-caption"[^>]*>1\/\d+ Default path</);
  });

  it("shows a status chip: RUN, then the result, with the attempt", () => {
    const svg = svgOf("checkInventory:inStock; placeOrder:503", "expanded");
    const chips = [...svg.matchAll(/rf-chip-(\w+)">.*?<text[^>]*>([^<]*)</g)].map(
      (m) => `${m[1]} ${m[2]}`,
    );
    assert.deepEqual(chips.slice(0, 4), [
      "running START",
      "passed START",
      "running RUN",
      "passed ✓ 200",
    ]);
    for (const chip of ["retry ↻ 503", "running RUN ×2", "retry ↻ 503 ×2", "failed ✕ 503 ×3"])
      assert.ok(chips.includes(chip), chip);
    assert.doesNotMatch(svg, /rf-anim-badge/);
  });

  it("shows START on the first box, and END where the dot stops: on the top edge of that box", () => {
    const chipsOf = (svg) =>
      [
        ...svg.matchAll(
          /rf-chip-(\w+)( rf-anim-end)?"><rect class="rf-chip-box" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)".*?<text[^>]*>([^<]*)</g,
        ),
      ].map((m) => ({
        chip: `${m[1]} ${m[6]}`,
        end: Boolean(m[2]),
        centre: [Number(m[3]) + Number(m[5]) / 2, Number(m[4]) + 10],
      }));
    const topOf = (svg, cls) => {
      const m = svg.match(
        new RegExp(
          `class="rf-node [^"]*${cls}[^>]*>(?:<title>[^<]*</title>)?<rect class="rf-box" x="([\\d.]+)" y="([\\d.]+)" width="([\\d.]+)"`,
        ),
      );
      return [Number(m[1]) + Number(m[3]) / 2, Number(m[2])];
    };
    // A pass ends on the outputs box
    const happy = svgOf("happy");
    const passed = chipsOf(happy);
    assert.deepEqual(
      passed.filter((c) => /START|END/.test(c.chip)).map((c) => c.chip),
      ["running START", "passed START", "passed END"],
    );
    assert.deepEqual(passed.find((c) => c.end).centre, topOf(happy, "rf-outputs"));
    // A failure ends on the step that failed: END on its top edge, its result still in the corner
    const broken = svgOf("checkInventory:inStock; placeOrder:503");
    const failed = chipsOf(broken);
    const end = failed.find((c) => c.end);
    assert.equal(end.chip, "failed END");
    assert.deepEqual(end.centre, topOf(broken, 'rf-step" data-step-id="placeOrder"'));
    const result = failed.find((c) => c.chip === "failed ✕ 503 ×3");
    const running = failed.find((c) => c.chip === "running RUN ×3");
    assert.equal(result.centre[1], running.centre[1]);
    // A path cut short because the workflow goes on: END in the retry color on the step a goto
    // went back to, GOTO where it leaves for another workflow
    assert.deepEqual(endChip({ kind: "end", outcome: "loop", loopsBackTo: "a" }), {
      state: "retry",
      text: "END",
    });
    assert.deepEqual(endChip({ kind: "end", outcome: "passed", workflow: "other" }), {
      state: "retry",
      text: "→ GOTO",
    });
    // adoptPet's pickAnother goes back to findAvailable: an orange END on that step's top edge
    const tour = renderArazzoWorkflow(arazzo, {
      workflowId: "adoptPet",
      sources,
      view: "compact",
      animate: "tour",
    }).svg;
    const back = chipsOf(tour).find((c) => c.chip === "retry END");
    assert.ok(back?.end, "a tour's goto back ends with END in the retry color");
    assert.deepEqual(back.centre, topOf(tour, 'rf-step" data-step-id="findAvailable"'));
    // The dot is hidden while END shows: END is what it became
    assert.match(broken, /@keyframes rf-anim-dot\{.*opacity:0\}\}/);
  });

  it("draws a first box for START when the workflow has no inputs, only with animate", () => {
    const doc = arazzoOf([
      { workflowId: "w", steps: [{ stepId: "a", operationId: "getPetById" }] },
    ]);
    const graph = buildFlowGraph(doc, "w");
    const svgWith = (options) => renderFlowDiagram(graph, { showSources: false, ...options }).svg;
    assert.doesNotMatch(svgWith({}), /rf-inputs/);
    assert.match(svgWith({ animate: "happy" }), /rf-io rf-inputs.*?>No inputs</);
    assert.match(svgWith({ animate: "happy" }), /data-line="inputs:seq"/);
    assert.match(svgWith({ startBox: true }), /rf-io rf-inputs/);
    assert.doesNotMatch(svgWith({ animate: "happy", startBox: false }), /rf-inputs/);
  });

  it("dims the lines while it plays and lights each once travelled", () => {
    const svg = svgOf("happy");
    assert.match(svg, /<path class="rf-seq" data-line="readPet:seq"/);
    const rules = svg.match(/prefers-reduced-motion:no-preference\)\{(.*?)\}\}/)[1];
    // Every line, the one into the first step too: the dot travels it first
    assert.ok(rules.startsWith("svg:has(>g.rf-anim-layer) :is(.rf-seq,.rf-goto){opacity:.35}"));
    // Lit: the default path's soldOut goto from checkInventory, then on to markWanted and the outputs
    for (const line of ["checkInventory:1", "findPending:seq", "markWanted:seq"])
      assert.match(
        rules,
        new RegExp(`path\\[data-line="${line}"\\]\\{animation:rf-anim-\\d+`),
        line,
      );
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

describe("flow animation: documents that are unusual or wrong", () => {
  const step = (stepId, more = {}) => ({ stepId, operationId: "getPetById", ...more });
  const svgOf = (steps, animate) =>
    renderArazzoWorkflow(arazzoOf([{ workflowId: "w", steps }]), {
      sources: { petstore },
      animate,
    }).svg;

  it("plays a step that expects a non-2xx status as passed", () => {
    const gone = graphOf({
      workflowId: "gone",
      steps: [step("check", { successCriteria: [status(404)] }), step("next")],
    });
    assert.deepEqual(trail(gone, "happy").text.slice(0, 3), [
      "check#1 404 passed",
      "→ next",
      "next#1 200 passed",
    ]);
    const moved = graphOf({
      workflowId: "moved",
      steps: [
        step("follow", {
          successCriteria: [{ condition: "$statusCode == 302 || $statusCode == 304" }],
        }),
      ],
    });
    assert.equal(trail(moved, "happy").text[0], "follow#1 302 passed");
  });

  it("ends a retry of a step the workflow doesn't have as failed, without throwing", () => {
    const steps = [
      step("a"),
      step("b", { onFailure: [{ name: "again", type: "retry", stepId: "nope", retryLimit: 2 }] }),
    ];
    const graph = graphOf({ workflowId: "w", steps });
    assert.deepEqual(trail(graph, "b:503").text.slice(-2), ["b#1 503 failed", "end failed"]);
    assert.ok(buildAnimationPath(graph, "tour").variants.length >= 1);
    assert.match(svgOf(steps, "tour"), /rf-anim-dot/);
  });

  it("keeps the animated SVG well-formed when a step id holds markup", () => {
    const id = 'a&b<c</style><script>alert(1)</script>"';
    const svg = svgOf(
      [step(id, { onFailure: [{ name: "again", type: "retry", retryLimit: 1 }] }), step("z")],
      "tour",
    );
    assert.doesNotMatch(svg, /<script/);
    const style = svg.match(/<style>([\s\S]*?)<\/style>/)[1];
    assert.doesNotMatch(style, /<|&(?!amp;|lt;)/);
    // The selector still names the line, once the style's text is read
    const css = style.replaceAll("&lt;", "<").replaceAll("&amp;", "&");
    assert.ok(css.includes('path[data-line="a&b<c</style><script>alert(1)</script>\\":0"]'));
  });

  it("plays at most MAX_RETRIES_SHOWN retries of an action, whatever its retryLimit", () => {
    const graph = graphOf({
      workflowId: "w",
      steps: [step("a", { onFailure: [{ name: "again", type: "retry", retryLimit: 100000 }] })],
    });
    const { moves } = buildAnimationPath(graph, "a:503");
    assert.equal(moves.filter((m) => m.kind === "step").length, MAX_RETRIES_SHOWN + 1);
    assert.deepEqual(moves.at(-1), { kind: "end", outcome: "failed" });
  });

  it("walks a workflow that calls itself once", () => {
    const doc = arazzoOf([
      {
        workflowId: "self",
        steps: ["a", "b", "c", "d"].map((stepId) => ({ stepId, workflowId: "self" })),
      },
    ]);
    let built = 0;
    const options = { graphOf: (id) => (built++, buildFlowGraph(doc, id)) };
    const { text } = trail(buildFlowGraph(doc, "self"), "happy", options);
    assert.equal(text.at(-1), "end passed");
    assert.equal(built, 1);
  });
});

describe("flow animation: what the element and the animated SVG share", () => {
  const step = (stepId, more = {}) => ({ stepId, operationId: "getPetById", ...more });

  it("shows a retry chip when the retry is of another step", () => {
    const graph = graphOf({
      workflowId: "w",
      steps: [
        step("a"),
        step("b", { onFailure: [{ name: "again", type: "retry", stepId: "a", retryLimit: 1 }] }),
      ],
    });
    const segments = segmentsOf(buildAnimationPath(graph, "b:503,200"));
    const chips = segments
      .filter((s) => s.kind === "step")
      .map((s) => `${s.stepId} ${chipOf(s, segments).text}`);
    assert.deepEqual(chips, ["a ✓ 200", "b ↻ 503", "a ✓ 200 ×2", "b ✓ 200 ×2"]);
  });

  it("rests the dot on the outputs when the path reached them, else on the last step that ran", () => {
    const steps = [{ kind: "step", stepId: "a" }, { kind: "line" }, { kind: "step", stepId: "b" }];
    const rest = (end, hasOutputs) => endRest(end, [...steps, end], hasOutputs);
    const through = { kind: "end", outcome: "passed" };
    const toOutputs = [...steps, { kind: "line", to: "outputs" }, through];
    assert.deepEqual(endRest(through, toOutputs), { box: "outputs" });
    assert.deepEqual(endRest(through, toOutputs, false), { box: "b" });
    // An end action, or a goto into another workflow: a pass that stops at its step
    assert.deepEqual(rest({ kind: "end", outcome: "passed" }), { box: "b" });
    assert.deepEqual(rest({ kind: "end", outcome: "failed" }), { box: "b" });
    assert.deepEqual(rest({ kind: "end", outcome: "loop" }), { box: "b" });
    // A goto back: on the step it went back to, where the dot has just arrived
    assert.deepEqual(rest({ kind: "end", outcome: "loop", loopsBackTo: "a" }), {
      box: "a",
    });
  });

  it("gives each kind of segment its duration, a line by its length", () => {
    assert.equal(segmentMs({ kind: "step" }), 1000);
    assert.equal(segmentMs({ kind: "line" }, 500), 2000);
    assert.equal(segmentMs({ kind: "line" }, 10), segmentMs({ kind: "line" }));
    assert.ok(segmentMs({ kind: "variant" }) < segmentMs({ kind: "end" }));
    // START is brief; the end is held long enough to read END before a loop clears it
    assert.ok(segmentMs({ kind: "start" }) < segmentMs({ kind: "step" }));
    assert.ok(segmentMs({ kind: "end" }) >= 2000);
  });

  it("plays the SVG twice as fast with animateSpeed 2", () => {
    const seconds = (animateSpeed) =>
      Number(
        renderArazzoWorkflow(arazzoOf([{ workflowId: "w", steps: [step("a"), step("b")] }]), {
          sources: { petstore },
          animate: "happy",
          animateSpeed,
        }).svg.match(/animation:rf-anim-dot ([\d.]+)s/)[1],
      );
    // The duration is written to a hundredth of a second
    assert.ok(Math.abs(seconds(2) - seconds(1) / 2) < 0.006, `${seconds(2)} and ${seconds(1)}`);
  });
});
