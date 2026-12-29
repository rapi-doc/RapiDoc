import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseDocument,
  validateArazzo,
  collectRefs,
  indexOperations,
  indexResolvedSpec,
  resolveOperation,
  buildFlowGraph,
  renderArazzoWorkflow,
  describeAction,
} from "../../packages/rapidoc/src/utils/arazzo/index.js";
import {
  readCriteria,
  readActions,
  mergeActions,
} from "../../packages/rapidoc/src/utils/arazzo/actions.js";
import { getFlowCss } from "@rapidoc/prerender";

const specsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../sites/rapidoc/public/specs",
);
const arazzoText = fs.readFileSync(path.join(specsDir, "petstore.arazzo.yaml"), "utf8");
const petstoreText = fs.readFileSync(path.join(specsDir, "petstore.yaml"), "utf8");
// The authenticated order workflow: workflow-level failure actions, required and enum inputs
const ORDER = "authenticateAndOrderPet";
// The outputs box of a rendered diagram
const outputsBox = (svg) => svg.slice(svg.indexOf('class="rf-node rf-io rf-outputs"'));

function minimal(overrides = {}) {
  return {
    arazzo: "1.0.1",
    info: { title: "T", version: "1" },
    sourceDescriptions: [{ name: "api", url: "./api.yaml", type: "openapi" }],
    workflows: [{ workflowId: "w", steps: [{ stepId: "a", operationId: "getA" }] }],
    ...overrides,
  };
}

describe("arazzo: parsing and validation", () => {
  it("parses YAML and JSON text", () => {
    assert.equal(parseDocument("arazzo: 1.0.1\n").arazzo, "1.0.1");
    assert.equal(parseDocument('{"arazzo":"1.1.0"}').arazzo, "1.1.0");
    assert.throws(() => parseDocument("   "), /empty/);
  });

  it("accepts the sample petstore workflows", () => {
    assert.deepEqual(validateArazzo(parseDocument(arazzoText)), []);
  });

  it("reports missing fields, duplicates and bad step targets", () => {
    const doc = minimal({
      arazzo: "2.0",
      workflows: [
        {
          workflowId: "w",
          steps: [
            { stepId: "a", operationId: "getA", operationPath: "{$sourceDescriptions.api.url}#/x" },
            { stepId: "a" },
          ],
        },
      ],
    });
    const messages = validateArazzo(doc).map((p) => `${p.path} ${p.message}`);
    assert.ok(messages.includes("arazzo must be an Arazzo 1.x version string"));
    assert.ok(messages.includes("workflows[0].steps[1].stepId is a duplicate"));
    assert.equal(
      messages.filter((m) =>
        m.endsWith("needs exactly one of operationId, operationPath, workflowId or x-operation"),
      ).length,
      2,
    );
  });

  it("checks goto targets, retry on success and step references", () => {
    const doc = minimal({
      workflows: [
        {
          workflowId: "w",
          steps: [
            {
              stepId: "a",
              operationId: "getA",
              onSuccess: [{ name: "r", type: "retry" }],
              onFailure: [{ name: "g", type: "goto", stepId: "nowhere" }],
            },
            {
              stepId: "b",
              operationId: "getB",
              parameters: [{ name: "id", in: "path", value: "$steps.zzz.outputs.id" }],
            },
          ],
        },
      ],
    });
    const messages = validateArazzo(doc).map((p) => p.message);
    assert.ok(messages.includes("retry is only allowed on failure"));
    assert.ok(messages.includes('no step "nowhere"'));
    assert.ok(messages.includes('refers to unknown step "zzz"'));
  });

  it("resolves reusable actions from components", () => {
    const doc = minimal({
      components: { failureActions: { again: { name: "again", type: "retry", retryLimit: 2 } } },
      workflows: [
        {
          workflowId: "w",
          steps: [
            {
              stepId: "a",
              operationId: "getA",
              onFailure: [{ reference: "$components.failureActions.again" }],
            },
          ],
        },
      ],
    });
    assert.deepEqual(validateArazzo(doc), []);
    const graph = buildFlowGraph(doc);
    assert.equal(graph.steps[0].actions[0].type, "retry");
    assert.equal(graph.steps[0].actions[0].retryLimit, 2);
  });
});

describe("arazzo: criteria and actions as written", () => {
  const doc = {
    components: {
      failureActions: { again: { name: "again", type: "retry", retryLimit: 4 } },
    },
  };
  it("reads criteria with a condition, keeping each one's position", () => {
    assert.deepEqual(
      readCriteria([
        { condition: "$statusCode == 200" },
        null,
        { nope: 1 },
        { condition: "$.ok", context: "$response.body", type: { type: "jsonpath" } },
      ]),
      [
        { index: 0, condition: "$statusCode == 200", context: "", type: "simple" },
        { index: 3, condition: "$.ok", context: "$response.body", type: "jsonpath" },
      ],
    );
    assert.deepEqual(readCriteria(undefined), []);
  });
  it("resolves references and leaves out unknown types and unresolved references", () => {
    const read = readActions(
      doc,
      [
        { reference: "$components.failureActions.again" },
        { name: "odd", type: "explode" },
        { reference: "$components.failureActions.missing" },
        { type: "goto", stepId: "b", criteria: [{ condition: "$statusCode == 404" }] },
      ],
      "failureActions",
    );
    assert.deepEqual(
      read.map((a) => [a.index, a.type, a.name, a.stepId, a.retryLimit, a.retryAfter]),
      [
        [0, "retry", "again", "", 4, undefined],
        [3, "goto", "", "b", undefined, undefined],
      ],
    );
    assert.equal(read[1].criteria[0].condition, "$statusCode == 404");
  });
  it("merges the workflow's actions after the step's own, minus those overridden by name", () => {
    const own = [{ name: "again" }, { name: "" }];
    const inherited = [{ name: "again", from: "workflow" }, { name: "stop" }, { name: "" }];
    assert.deepEqual(mergeActions(own, inherited), [
      { name: "again" },
      { name: "" },
      { name: "stop" },
      { name: "" },
    ]);
  });
});

describe("arazzo: references and operations", () => {
  it("collects input, step and workflow references once each", () => {
    const refs = collectRefs({
      a: "$inputs.user",
      b: ["$steps.login.outputs.token", "Bearer {$steps.login.outputs.token}"],
      c: "$workflows.other.outputs.id",
    });
    assert.deepEqual(
      refs.map((r) => [r.kind, r.stepId || r.workflowId || "", r.name]),
      [
        ["input", "", "user"],
        ["step", "login", "token"],
        ["workflow", "other", "id"],
      ],
    );
  });

  it("finds operations by operationId, qualified operationId and operationPath", () => {
    const sources = new Map([["petstore", indexOperations(parseDocument(petstoreText))]]);
    assert.equal(resolveOperation({ operationId: "getPetById" }, sources).path, "/pet/{petId}");
    assert.equal(
      resolveOperation({ operationId: "$sourceDescriptions.petstore.placeOrder" }, sources).method,
      "post",
    );
    const op = resolveOperation(
      { operationPath: "{$sourceDescriptions.petstore.url}#/paths/~1store~1order~1{orderId}/get" },
      sources,
    );
    assert.equal(op.operationId, "getOrderById");
    assert.equal(resolveOperation({ operationId: "nope" }, sources), null);
  });
});

describe("arazzo: operations from <rapi-doc>'s resolved spec", () => {
  it("indexes tags[].paths[] like a raw document, skipping webhooks", () => {
    const index = indexResolvedSpec({
      tags: [
        {
          paths: [
            { method: "get", path: "/pet/{petId}", operationId: "getPetById", summary: "Find pet" },
            { method: "post", path: "/hook", operationId: "onEvent", isWebhook: true },
          ],
        },
        { paths: [{ method: "GET", path: "/pet/{petId}", operationId: "getPetById" }] },
      ],
    });
    assert.deepEqual(index.byId.get("getPetById"), {
      operationId: "getPetById",
      method: "get",
      path: "/pet/{petId}",
      summary: "Find pet",
    });
    assert.equal(index.byId.has("onEvent"), false);
    const sources = new Map([["petstore", index]]);
    assert.equal(resolveOperation({ operationId: "getPetById" }, sources).path, "/pet/{petId}");
    assert.equal(
      resolveOperation(
        { operationPath: "{$sourceDescriptions.petstore.url}#/paths/~1pet~1{petId}/get" },
        sources,
      ).operationId,
      "getPetById",
    );
  });
});

describe("arazzo: flow graph", () => {
  const doc = parseDocument(arazzoText);
  const sources = new Map([["petstore", indexOperations(parseDocument(petstoreText))]]);

  it("builds steps, values passed between them and actions", () => {
    const graph = buildFlowGraph(doc, "adoptPet", { sources });
    assert.deepEqual(
      graph.steps.map((s) => s.stepId),
      ["findAvailable", "checkPet", "placeOrder", "confirmOrder"],
    );
    assert.deepEqual(graph.inputs, ["quantity", "shipDate"]);
    assert.deepEqual(graph.steps[2].inputs, ["quantity", "shipDate"]);
    assert.ok(graph.dataEdges.some((e) => e.from === "findAvailable" && e.to === "placeOrder"));
    assert.ok(graph.dataEdges.some((e) => e.from === "placeOrder" && e.to === "outputs"));
    const retry = graph.steps[2].actions[0];
    assert.equal(retry.type, "retry");
    assert.equal(retry.conditional, true);
    assert.equal(graph.steps[1].actions[0].stepId, "findAvailable");
  });

  it("defaults to the first workflow and returns null for an unknown id", () => {
    assert.equal(buildFlowGraph(doc).workflowId, "adoptPet");
    assert.equal(buildFlowGraph(doc, "missing"), null);
  });

  it("falls back to workflow-level actions for steps without their own", () => {
    const graph = buildFlowGraph(
      minimal({
        workflows: [
          {
            workflowId: "w",
            failureActions: [{ name: "stop", type: "end" }],
            steps: [{ stepId: "a", operationId: "getA" }],
          },
        ],
      }),
    );
    assert.equal(graph.steps[0].actions[0].inherited, true);
  });

  it("merges workflow-level actions with a step's own, which override them by name", () => {
    const graph = buildFlowGraph(
      minimal({
        workflows: [
          {
            workflowId: "w",
            failureActions: [
              { name: "stop", type: "end", criteria: [{ condition: "$statusCode == 500" }] },
              { name: "again", type: "retry", retryLimit: 3 },
            ],
            steps: [
              {
                stepId: "a",
                operationId: "getA",
                onFailure: [{ name: "again", type: "retry", retryLimit: 1 }],
              },
            ],
          },
        ],
      }),
    );
    assert.deepEqual(
      graph.steps[0].actions.map((x) => [x.name, x.inherited, x.retryLimit]),
      [
        ["again", false, 1],
        ["stop", true, undefined],
      ],
    );
    assert.equal(graph.workflowActions.length, 2);
    assert.equal(graph.workflowActions[0].criteria[0].condition, "$statusCode == 500");
  });

  it("describes inputs, step parameters, criteria and outputs for the docs", () => {
    const order = parseDocument(arazzoText);
    const graph = buildFlowGraph(order, ORDER);
    assert.deepEqual(
      graph.inputDetails.map((i) => [i.name, i.type, i.required, i.default]),
      [
        ["username", "string", true, undefined],
        ["password", "string", true, undefined],
        ["preferredPetStatus", "string", false, "available"],
        ["orderQuantity", "integer", false, 1],
      ],
    );
    assert.deepEqual(graph.inputDetails[2].enum, ["available", "pending", "sold"]);
    const [login, find, place] = graph.steps;
    assert.deepEqual(login.parameters[0], {
      name: "username",
      in: "query",
      value: "$inputs.username",
    });
    assert.equal(place.requestBody.payload.status, "placed");
    assert.deepEqual(
      find.criteria.map((c) => c.condition),
      ["$statusCode == 200", "$response.body#/0 != null"],
    );
    assert.equal(login.outputExprs[0].expr, "$response.body");
    assert.equal(
      graph.outputs.find((o) => o.name === "sessionToken").expr,
      "$steps.loginUser.outputs.sessionToken",
    );
    // findAvailablePets has its own end, plus both workflow actions
    assert.deepEqual(
      find.actions.map((x) => x.name),
      ["noPetsAvailable", "orderFailed", "retryOnServiceUnavailable"],
    );
  });

  it("resolves an inputs $ref to components and parameter references", () => {
    const graph = buildFlowGraph(
      minimal({
        components: {
          inputs: {
            creds: { type: "object", required: ["user"], properties: { user: { type: "string" } } },
          },
          parameters: { page: { name: "page", in: "query", value: 1 } },
        },
        workflows: [
          {
            workflowId: "w",
            inputs: { $ref: "#/components/inputs/creds" },
            steps: [
              {
                stepId: "a",
                operationId: "getA",
                parameters: [{ reference: "$components.parameters.page", value: 2 }],
              },
            ],
          },
        ],
      }),
    );
    assert.deepEqual(
      graph.inputDetails.map((i) => [i.name, i.required]),
      [["user", true]],
    );
    assert.deepEqual(graph.steps[0].parameters, [{ name: "page", in: "query", value: 2 }]);
  });
});

describe("arazzo: SVG rendering", () => {
  it("draws every step with its method and path (compact)", () => {
    const { svg, problems, workflowIds } = renderArazzoWorkflow(arazzoText, {
      view: "compact",
      sources: { petstore: petstoreText },
    });
    assert.deepEqual(problems, []);
    assert.deepEqual(workflowIds, ["adoptPet", "orderOrReserve", "registerUser", ORDER]);
    assert.ok(svg.startsWith("<svg"));
    for (const id of ["findAvailable", "checkPet", "placeOrder", "confirmOrder"]) {
      assert.ok(svg.includes(`data-step-id="${id}"`), id);
    }
    assert.ok(svg.includes('class="rf-method rf-method-post"'));
    assert.ok(svg.includes("/store/order/{orderId}"));
    // no action pills, but checkPet's own goto still draws its line
    assert.ok(!svg.includes("rf-action"));
    assert.equal((svg.match(/class="rf-goto rf-failure"/g) || []).length, 1);
    assert.ok(outputsBox(svg).includes('<tspan class="rf-step-name" x="'));
    assert.ok(svg.includes(">orderId</tspan>"));
  });

  it("draws branches as goto lines and no next-step arrow after an end or a goto", () => {
    const { svg, graph } = renderArazzoWorkflow(arazzoText, {
      workflowId: "orderOrReserve",
      sources: { petstore: petstoreText },
    });
    const [check, readPet, placeOrder] = graph.steps;
    assert.deepEqual(
      check.actions.map((a) => [a.type, a.stepId, a.conditional]),
      [
        ["goto", "readPet", true],
        ["goto", "findPending", false],
      ],
    );
    assert.equal(placeOrder.actions[0].type, "end");
    assert.equal((svg.match(/class="rf-goto rf-success"/g) || []).length, 2);
    // inputs → checkInventory, readPet → placeOrder, findPending → markWanted, markWanted → outputs
    assert.equal((svg.match(/class="rf-seq[ "]/g) || []).length, 4);
    assert.ok(readPet.operation.path === "/pet/{petId}");
  });

  it("shows only the operation in a smaller box, lines and labels kept (minimal)", () => {
    const render = (view) =>
      renderArazzoWorkflow(arazzoText, {
        workflowId: ORDER,
        view,
        sources: { petstore: petstoreText },
      }).svg;
    const svg = render("minimal");
    const compact = render("compact");
    const size = (s) =>
      s
        .match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
        .slice(1)
        .map(Number);
    assert.match(svg, /class="rf-svg rf-minimal"/);
    const place = svg.slice(
      svg.indexOf('data-step-id="placeOrder"'),
      svg.indexOf('data-step-id="retrieveOrderedPetDetails"'),
    );
    // name, method and path; no sections, no checks in the corner
    assert.ok(place.includes(">placeOrder</text>") && place.includes(">POST</text>"));
    assert.ok(!place.includes('class="rf-row"') && !place.includes('class="rf-sep"'));
    assert.ok(!place.includes("check"));
    // the retry line and its label stay
    assert.ok(
      svg.includes('class="rf-goto rf-retry"') && svg.includes('class="rf-goto-label rf-retry"'),
    );
    // shorter and narrower than compact
    assert.ok(size(svg)[1] < size(compact)[1] * 0.8);
    assert.ok(size(svg)[0] <= size(compact)[0]);
    // an unknown view draws expanded
    assert.match(render("nope"), /class="rf-svg rf-expanded"/);
  });

  it("lists each step's values, and draws no value lines (compact)", () => {
    const { svg, graph, legend } = renderArazzoWorkflow(arazzoText, {
      workflowId: ORDER,
      view: "compact",
      sources: { petstore: petstoreText },
    });
    assert.ok(svg.includes(">required</tspan>"));
    assert.ok(!svg.includes(">From step</text>"));
    assert.ok(svg.includes(">.confirmedOrderStatus</tspan>"));
    assert.ok(!svg.includes("…"));
    // no lines for values passed between steps or to the outputs: the values name their step
    assert.ok(!svg.includes('class="rf-data'));
    assert.ok(!svg.includes("rf-data-label"));
    assert.deepEqual(legend, ["seq", "retry"]);
    // the values a step sends, under the same headings as in the expanded view
    const place = svg.slice(
      svg.indexOf('data-step-id="placeOrder"'),
      svg.indexOf('data-step-id="retrieveOrderedPetDetails"'),
    );
    assert.ok(place.includes(">Request body</tspan>"));
    assert.ok(
      place.includes(
        '>findAvailablePets</tspan><tspan class="rf-bind-val">.bestMatchPetId</tspan>',
      ),
    );
    // no checks or outputs in a compact box, but the actions that draw a line: placeOrder's retry,
    // under its On failure heading, and no END pills (ends draw no line)
    assert.ok(!place.includes(">Checks</tspan>") && !place.includes(">Outputs</tspan>"));
    assert.ok(place.includes(">On failure</tspan>"));
    assert.ok(/retry \d+×/.test(place));
    assert.ok(!svg.includes("rf-end-pill"));
    assert.ok(place.includes("2 checks"));
    // values that carry data stay (from a step above); constants fold into one line, which the
    // expanded view lists one by one
    assert.ok(!place.includes(">const</tspan>"));
    assert.match(place, />\+\d+ const values? in the expanded view</);
    const expandedSvg = renderArazzoWorkflow(arazzoText, {
      workflowId: ORDER,
      sources: { petstore: petstoreText },
    }).svg;
    const expandedPlace = expandedSvg.slice(
      expandedSvg.indexOf('data-step-id="placeOrder"'),
      expandedSvg.indexOf('data-step-id="retrieveOrderedPetDetails"'),
    );
    assert.ok(expandedPlace.includes(">const</tspan>"));
    assert.ok(!expandedPlace.includes("in the expanded view"));
    // the retry's line leaves from its action row: its dot is on that row's baseline - 4
    const rowY = Number(
      place.match(/<text class="rf-row" y="([\d.]+)">(?:(?!<\/text>).)*retry \d+×/)[1],
    );
    const dotY = Number(
      svg.match(
        /<circle class="rf-line-start rf-retry" data-from-step="placeOrder"[^>]*cy="([\d.]+)"/,
      )[1],
    );
    assert.equal(dotY, rowY - 4);
    assert.equal(graph.steps.length, 5);
  });

  it("lists step bindings, actions and typed inputs in the expanded view", () => {
    const { svg, graph, legend } = renderArazzoWorkflow(arazzoText, {
      workflowId: ORDER,
      sources: { petstore: petstoreText },
    });
    assert.ok(svg.includes('class="rf-svg rf-expanded"'));
    const place = graph.steps.find((s) => s.stepId === "placeOrder");
    assert.deepEqual(
      place.bindings.map((b) => [b.name, b.source.kind, b.source.text]),
      [
        ["body.petId", "step", "findAvailablePets.bestMatchPetId"],
        ["body.quantity", "input", "orderQuantity"],
        ["body.status", "value", "placed"],
        ["body.complete", "value", "false"],
      ],
    );
    assert.deepEqual(place.bindings[0].fromSteps, ["findAvailablePets"]);
    // every value has a keyword: input, step, const or expr
    // a step's output reads "← from <step>.<output>", the arrow in a column of its own
    assert.ok(svg.includes('<tspan class="rf-kw rf-kw-step" x="'));
    assert.ok(
      /<tspan class="rf-from-arrow" x="[\d.]+">←<\/tspan><tspan class="rf-kw rf-kw-step" x="[\d.]+">from<\/tspan>/.test(
        svg,
      ),
    );
    assert.ok(!/class="rf-kw rf-kw-step" x="[\d.]+">step</.test(svg));
    assert.ok(
      svg.includes('>findAvailablePets</tspan><tspan class="rf-bind-val">.bestMatchPetId</tspan>'),
    );
    assert.ok(svg.includes('rf-kw rf-kw-value"'));
    assert.ok(svg.includes(">placed</tspan>"));
    assert.ok(svg.includes(">required</tspan>"));
    // An enum's values are in the row's tooltip, never a line of their own
    assert.ok(svg.includes("One of: available, pending, sold</title>"));
    assert.ok(!svg.includes("available | pending | sold"));
    // a string enum is labelled "enum", as <rapi-doc> does; the other inputs keep their type
    assert.equal((svg.match(/class="rf-in-type"[^>]*>enum<\/tspan>/g) || []).length, 1);
    assert.equal((svg.match(/class="rf-in-type"[^>]*>string<\/tspan>/g) || []).length, 2);
    // actions read "condition → what happens", tagged with their name or "Inherited"
    // the heading says when the section applies (a step succeeds only when all its checks pass),
    // and "first match runs" only where there is a choice: findAvailablePets' own end shadows the
    // workflow's actions, so it has one failure action
    assert.equal((svg.match(/>On failure<\/tspan>/g) || []).length, 5);
    assert.equal((svg.match(/ · first match runs<\/tspan>/g) || []).length, 4);
    assert.ok(
      svg.includes(
        '>On failure</tspan><tspan class="rf-sec-note" dx="6">· if any check fails</tspan>',
      ),
    );
    assert.ok(
      svg.includes(
        '<tspan class="rf-sec-note" dx="6">· if the check fails · first match runs</tspan>',
      ),
    );
    assert.ok(
      svg.includes(
        '<tspan class="rf-sec-note" dx="6">· if any check fails · first match runs</tspan>',
      ),
    );
    // an action without criteria that comes first has no condition: the heading says it
    assert.ok(!svg.includes(">checks fail</tspan>"));
    // after a condition, "→" in the color of what it leads to: red to an END on failure
    assert.ok(svg.includes('>status 500</tspan><tspan class="rf-act-arrow rf-failure" x="'));
    // the checks, numbered, in place of the count in the header
    assert.equal((svg.match(/>Checks<\/tspan>/g) || []).length, 5);
    assert.ok(svg.includes(">$response.body#/0 != null</tspan>"));
    assert.ok(!svg.includes("2 checks"));
    assert.ok(!svg.includes("rf-check-num"));
    // END sits at a fixed x inside its pill, 5 from the rect's left edge, after an arrow too (a dx
    // would follow the arrow's drawn width, not the pill's)
    const endPairs = [
      ...svg.matchAll(
        /<rect class="rf-end-pill rf-failure" x="([\d.]+)"[^>]*\/><text(?:(?!<\/text>).)*?<tspan class="rf-end rf-failure" x="([\d.]+)"/g,
      ),
    ];
    assert.ok(endPairs.length >= 2);
    for (const m of endPairs) assert.equal(Number(m[2]) - Number(m[1]), 5);
    assert.ok(!/<tspan class="rf-end[^"]*" dx=/.test(svg));
    // an end is a red END pill, not words
    assert.ok(!svg.includes("stop the workflow</tspan>"));
    assert.ok(svg.includes('<tspan class="rf-end rf-failure" x="'));
    assert.ok(
      /<rect class="rf-end-pill rf-failure" x="[\d.]+" y="[\d.]+" width="[\d.]+" height="16" rx="3"\/>/.test(
        svg,
      ),
    );
    // a retry is an action line under "On failure" (condition, what it does, its name) and a
    // line from there back into the step, labelled with how many times and how far apart
    assert.ok(svg.includes('>status 503</tspan><tspan class="rf-act-arrow rf-retry"'));
    // a retry's arrow is orange, as its line
    assert.ok(
      svg.includes('<tspan class="rf-act-arrow rf-retry" x="') &&
        svg.includes('>→ </tspan><tspan class="rf-act-then">retry 3×, 1s apart</tspan>'),
    );
    assert.ok(svg.includes(">(retryOnServiceUnavailable)</tspan>"));
    assert.ok(svg.includes('class="rf-goto rf-retry"'));
    assert.ok(svg.includes("<title>status 503 → retry 3×, 1s apart (retryOnServiceUnavailable)"));
    assert.ok(svg.includes('text-anchor="middle">retry 3× @ 1s</text>'));
    // the retry line leaves the box at the height of its action line
    const retryRowY = Number(
      svg.match(/<text class="rf-row" y="([\d.]+)">(?:(?!<\/text>).)*>retry 3×/)[1],
    );
    const retryLineYs = [...svg.matchAll(/class="rf-goto rf-retry"[^>]*d="M[\d.]+ ([\d.]+)L/g)].map(
      (m) => Number(m[1]),
    );
    assert.ok(retryLineYs.includes(retryRowY - 4));
    // every action shows its name beside it; only inherited ones carry the "Inherited" tag
    assert.ok(svg.includes('<tspan class="rf-act-name" dx="13">(noPetsAvailable)</tspan>'));
    assert.ok(!svg.includes(">noPetsAvailable</text>"));
    // findAvailablePets' own end has no criteria, so the workflow's two actions never run there
    const find = graph.steps.find((s) => s.stepId === "findAvailablePets");
    assert.deepEqual(
      find.actions.map((a) => a.shadowed),
      [false, true, true],
    );
    // they are left out of the box and named once in the graph's warnings
    const findBox = svg.slice(
      svg.indexOf('data-step-id="findAvailablePets"'),
      svg.indexOf('data-step-id="placeOrder"'),
    );
    assert.ok(!findBox.includes("orderFailed") && !findBox.includes(">Inherited</text>"));
    // the inherited end and retry are listed in four steps each, tagged "Inherited"
    assert.equal(
      (svg.match(/<text class="rf-tag rf-inherited"[^>]*>Inherited<\/text>/g) || []).length,
      8,
    );
    // the compact view draws the inherited retry loops too, one per step that inherits it
    const compact = renderArazzoWorkflow(arazzoText, { workflowId: ORDER, view: "compact" }).svg;
    assert.equal(
      (compact.match(/<path class="rf-goto rf-retry"/g) || []).length,
      (svg.match(/<path class="rf-goto rf-retry"/g) || []).length,
    );
    assert.ok(compact.includes("inherited from the workflow</title>"));
    assert.deepEqual(graph.warnings, [
      {
        level: "warning",
        path: "workflows[3].steps[1].onFailure",
        message:
          "findAvailablePets: the workflow's orderFailed and retryOnServiceUnavailable never run, because noPetsAvailable has no criteria and always matches first",
      },
    ]);
    // outputs grouped by step, each row as a step's value lines read: "<name> ← <step>.<output>",
    // the step in the step color, with no step column
    const outBox = outputsBox(svg);
    assert.ok(!outBox.includes(">From step</text>") && !outBox.includes("rf-tag"));
    assert.ok(
      /<text class="rf-row" y="[\d.]+" data-from-step="verifyOrderConfirmation"><tspan class="rf-out-name" x="[\d.]+">\w+<\/tspan><tspan class="rf-from-arrow" x="[\d.]+">←<\/tspan><tspan class="rf-step-name" x="[\d.]+">verifyOrderConfirmation<\/tspan><tspan class="rf-bind-val">\.confirmedOrderStatus<\/tspan><\/text>/.test(
        outBox,
      ),
    );
    assert.ok(svg.includes('<tspan class="rf-step-name" x="'));
    assert.ok(svg.includes('data-from-step="placeOrder" d="M'));
    // with interactive, step names in the outputs box and value lines link to the step
    const live = renderArazzoWorkflow(arazzoText, { workflowId: ORDER, interactive: true }).svg;
    // output rows are focusable links; value lines in step boxes are not
    assert.ok(
      /<text class="rf-row rf-jump" y="[\d.]+" data-from-step="loginUser" tabindex="0" role="link" aria-label="Go to step loginUser">/.test(
        outputsBox(live),
      ),
    );
    assert.ok(
      !live.slice(0, live.indexOf('class="rf-node rf-io rf-outputs"')).includes('role="link"'),
    );
    assert.ok(live.includes('class="rf-row rf-jump" y="'));
    assert.ok(!svg.includes("rf-jump"));
    // the step output's own name always shows: "← <step>.<output>"
    assert.ok(outBox.includes('<tspan class="rf-bind-val">.petName</tspan>'));
    // no value lines in the expanded view: each value names the step it comes from
    assert.ok(!svg.includes('class="rf-data'));
    // lines between boxes have rounded corners
    assert.ok(/class="rf-goto rf-retry"[^>]*d="M[\d.]+ [\d.]+L[\d.]+ [\d.]+Q/.test(svg));
    // each step lists the outputs something reads, and the lines start there
    assert.deepEqual(
      graph.steps.map((st) => st.usedOutputs.map((o) => o.name)),
      [
        ["sessionToken"],
        ["bestMatchPetId"],
        ["orderId", "orderQuantity", "orderShipDate"],
        ["petName", "petCategory", "petId"],
        ["confirmedOrderStatus"],
      ],
    );
    assert.equal(place.bindings[0].fromOutputs[0].name, "bestMatchPetId");
    assert.ok(svg.includes(">response body /0/id</tspan>"));
    assert.ok(svg.includes(">+3 unused</tspan>"));
    assert.ok(svg.includes("<title>$response.body#/status</title>"));
    // input descriptions as tooltips
    assert.ok(svg.includes("<title>User login identifier</title>"));
    assert.deepEqual(legend, ["seq", "retry"]);
    // values are grouped by where they go, body fields without their "body." prefix
    const placeBox = svg.slice(
      svg.indexOf('data-step-id="placeOrder"'),
      svg.indexOf("</g>", svg.indexOf('data-step-id="placeOrder"')),
    );
    assert.ok(
      placeBox.includes(
        '>Request body</tspan><tspan class="rf-sec-note" dx="6">(application/json)</tspan>',
      ),
    );
    assert.ok(placeBox.includes('class="rf-bind-name" x="'));
    assert.ok(placeBox.includes(">petId</tspan>") && !placeBox.includes(">body.petId</tspan>"));
  });

  it("words catch-all actions after the step's checks and shows typed checks", () => {
    const base = { type: "end", outcome: "failure", criteria: [] };
    assert.equal(describeAction(base, 2).when, "checks fail");
    assert.equal(describeAction(base, 1).when, "check fails");
    assert.equal(describeAction(base, 0).when, "request fails");
    assert.equal(describeAction({ ...base, outcome: "success" }, 1).when, "check passes");
    assert.equal(describeAction(base, 2, 1).when, "otherwise");
    assert.deepEqual(
      [
        describeAction({ ...base, name: "stop" }).name,
        describeAction({ ...base, name: "stop" }).tag,
      ],
      ["stop", ""],
    );
    assert.equal(describeAction({ ...base, inherited: true }).tag, "Inherited");
    const { svg } = renderArazzoWorkflow(arazzoText, {
      workflowId: "registerUser",
      sources: { petstore: petstoreText },
    });
    assert.ok(svg.includes(">jsonpath on $response.body:</tspan>"));
  });

  it("starts goto lines at their action line, labelled with the action's name (expanded)", () => {
    const { svg, legend } = renderArazzoWorkflow(arazzoText, {
      workflowId: "orderOrReserve",
      sources: { petstore: petstoreText },
    });
    assert.equal((svg.match(/class="rf-goto rf-success"/g) || []).length, 2);
    // each goto has its line in the box, "→ goto <step>" with the step in the step color, and
    // its line starts there, labelled with the action's name (not repeated in the box)
    assert.ok(svg.includes(">$response.body#/available &gt; 0</tspan>"));
    assert.ok(
      svg.includes('<tspan class="rf-act-arrow rf-success" x="') &&
        svg.includes(
          '>→ </tspan><tspan class="rf-act-then">goto </tspan><tspan class="rf-step-name">readPet</tspan></text>',
        ),
    );
    assert.ok(!svg.includes("(inStock)</tspan>"));
    assert.ok(
      svg.includes("<title>$response.body#/available &gt; 0 → goto readPet (inStock)</title>"),
    );
    assert.ok(svg.includes('text-anchor="middle">inStock</text>'));
    // the line leaves the box at the height of its action line
    const rowY = Number(
      svg.match(
        /<text class="rf-row" y="([\d.]+)">(?:(?!<\/text>).)*goto <\/tspan><tspan class="rf-step-name">readPet/,
      )[1],
    );
    const lineY = Number(svg.match(/class="rf-goto rf-success"[^>]*d="M[\d.]+ ([\d.]+)L/)[1]);
    assert.equal(lineY, rowY - 4);
    assert.ok(legend.includes("success") && !legend.includes("failure"));
    // the kinds of lines drawn, retry included; the diagram shows no legend, its lines being
    // green (next step, goto on success), red (goto on failure) and orange (retry)
    assert.deepEqual(legend, ["seq", "success", "retry"]);
    assert.ok(!svg.includes("flow-legend") && !getFlowCss().includes(".flow-legend"));
    assert.ok(/\.rf-seq \{[^}]*stroke: var\(--green\)/.test(getFlowCss()));
    // "const" for a literal value, as Arazzo calls it
    assert.ok(svg.includes('<tspan class="rf-kw rf-kw-value" x="'));
    assert.ok(/class="rf-kw rf-kw-value" x="[\d.]+">const</.test(svg));
    assert.ok(!svg.includes(">fixed<"));
    // "→" takes its kind's color, "←" the step color
    assert.ok(/\.rf-act-arrow,[^{]*\{\s*fill: var\(--rf-kind\)/.test(getFlowCss()));
    // a dot in the line's color marks where each action line leaves its box
    const lineStarts = [
      ...svg.matchAll(
        /<path class="rf-goto rf-(\w+)" data-from-step="([^"]+)" d="M([\d.]+) ([\d.]+)L/g,
      ),
    ].map((m) => `${m[1]} ${m[2]} ${m[3]} ${m[4]}`);
    const dots = [
      ...svg.matchAll(
        /<circle class="rf-line-start rf-(\w+)" data-from-step="([^"]+)" cx="([\d.]+)" cy="([\d.]+)" r="4"\/>/g,
      ),
      // just inside the box: 6 to the right of where the line meets its edge
    ].map((m) => `${m[1]} ${m[2]} ${Number(m[3]) - 6} ${m[4]}`);
    assert.ok(lineStarts.length >= 2);
    assert.deepEqual(dots, lineStarts);
    assert.ok(/\.rf-from-arrow,[^{]*\{\s*fill: var\(--rf-step\)/.test(getFlowCss()));
    // arrowheads take their kind's color from the same class as the line
    assert.ok(svg.includes('<path d="M0 0L10 5L0 10z" class="rf-head rf-retry"/>'));
    assert.ok(getFlowCss().includes("--rf-kind") && !getFlowCss().includes("rf-head-success"));
    // a caller adds classes to step boxes (<rapi-flow>: the selected step, the running one)
    const marked = renderArazzoWorkflow(arazzoText, {
      workflowId: "orderOrReserve",
      stepClasses: { placeOrder: ["rf-selected", "rf-running"] },
    }).svg;
    assert.ok(
      marked.includes('class="rf-node rf-step rf-selected rf-running" data-step-id="placeOrder"'),
    );
    assert.equal((marked.match(/rf-selected/g) || []).length, 1);
    // and a note at the top right of a box (<rapi-flow>: a step's attempts after a run)
    const badged = renderArazzoWorkflow(arazzoText, {
      workflowId: "orderOrReserve",
      stepBadges: { placeOrder: "3 attempts" },
    }).svg;
    const placeOrder = badged.slice(badged.indexOf('data-step-id="placeOrder"'));
    assert.ok(placeOrder.includes('text-anchor="end">3 attempts</text>'));
    const badgedCompact = renderArazzoWorkflow(arazzoText, {
      workflowId: "orderOrReserve",
      view: "compact",
      stepBadges: { placeOrder: "3 attempts" },
    }).svg;
    assert.match(badgedCompact, /text-anchor="end">\d+ checks? · 3 attempts<\/text>/);
    // an end on success is a green END pill
    assert.ok(svg.includes('<rect class="rf-end-pill rf-success"'));
    assert.ok(svg.includes('<tspan class="rf-end rf-success" x="'));
    // a step with no failure action shows Arazzo's default, an outlined END pill: the workflow
    // ends; placeOrder and findPending have their own failure actions, so the other three get one
    assert.equal((svg.match(/<rect class="rf-end-pill rf-failure rf-default"/g) || []).length, 3);
    // findPending ends on its own when no pet is pending (noPending), a filled END
    const pending = svg.slice(
      svg.indexOf('data-step-id="findPending"'),
      svg.indexOf('data-step-id="markWanted"'),
    );
    assert.ok(pending.includes(">(noPending)</tspan>") && !pending.includes("rf-default"));
    const mark = svg.slice(svg.indexOf('data-step-id="markWanted"'));
    assert.ok(
      mark.includes(
        '>On failure</tspan><tspan class="rf-sec-note" dx="6">· if the check fails</tspan>',
      ),
    );
    assert.ok(mark.includes("<title>No failure action: the workflow ends</title>"));
    assert.ok(mark.includes('>END</tspan><tspan class="rf-act-name" dx="13">(default)</tspan>'));
    // no success action draws no section: the next-step arrow says it
    assert.ok(!mark.includes(">On success</tspan>"));
    // the compact view lists no actions, default or not
    const compact = renderArazzoWorkflow(arazzoText, {
      workflowId: "orderOrReserve",
      view: "compact",
    });
    assert.ok(!compact.svg.includes("rf-default"));
  });

  it("lists the API sources above the inputs in the first box", () => {
    const { svg, graph } = renderArazzoWorkflow(arazzoText, { workflowId: ORDER });
    assert.deepEqual(graph.sources, [
      { name: "petstore", type: "openapi", url: "./petstore.yaml" },
    ]);
    const box = svg.slice(
      svg.indexOf('class="rf-node rf-io rf-inputs"'),
      svg.indexOf("</g>", svg.indexOf('class="rf-node rf-io rf-inputs"')),
    );
    assert.ok(box.includes('class="rf-io-title"') && box.includes(">API sources</text>"));
    assert.ok(box.includes('<tspan class="rf-src-type" x="'));
    assert.ok(
      box.includes('>openapi</tspan><tspan class="rf-src-url" dx="8">./petstore.yaml</tspan>'),
    );
    // the inputs follow under a heading of their own, below a rule
    assert.ok(
      /<path class="rf-sep"[^>]*\/><text class="rf-row" y="[\d.]+"><tspan class="rf-io-title" x="[\d.]+">Inputs<\/tspan>/.test(
        box,
      ),
    );
    assert.ok(box.indexOf(">username</tspan>") > box.indexOf(">Inputs</tspan>"));
    // a document without sources keeps the plain Inputs box
    const plain = renderArazzoWorkflow({
      arazzo: "1.0.1",
      workflows: [
        {
          workflowId: "w",
          inputs: { type: "object", properties: { a: { type: "string" } } },
          steps: [{ stepId: "s", operationId: "x" }],
        },
      ],
    }).svg;
    assert.ok(plain.includes(">Inputs</text>") && !plain.includes("API sources"));
    // showSources: false (<rapi-flow>, which lists them in its source panel) leaves them out
    const hidden = renderArazzoWorkflow(arazzoText, { workflowId: ORDER, showSources: false }).svg;
    assert.ok(hidden.includes(">Inputs</text>") && !hidden.includes("API sources"));
    assert.ok(!hidden.includes("rf-src-url"));
  });

  it("writes a cut step name and path in full in the step's tooltip, and only then", () => {
    const longPath = `/stores/{storeId}/orders/{orderId}/${"items/".repeat(20)}{itemId}`;
    const longId = `ship${"TheParcel".repeat(10)}`;
    const api = {
      openapi: "3.1.0",
      info: { title: "t", version: "1" },
      paths: {
        [longPath]: { get: { operationId: "long", summary: "Get the item", responses: {} } },
        "/short": { get: { operationId: "short", responses: {} } },
      },
    };
    const doc = {
      arazzo: "1.0.1",
      info: { title: "t", version: "1" },
      sourceDescriptions: [{ name: "api", url: "./api.yaml", type: "openapi" }],
      workflows: [
        {
          workflowId: "w",
          steps: [
            { stepId: longId, operationId: "long" },
            { stepId: "plain", operationId: "short" },
          ],
        },
      ],
    };
    const { svg } = renderArazzoWorkflow(doc, { sources: { api } });
    // The box's own tooltip: the title right after its group opens (rows have their own)
    const stepTip = (id) => {
      const start = svg.indexOf(`data-step-id="${id}"`);
      const open = svg.slice(start, svg.indexOf(">", start) + 1);
      const after = svg.slice(start + open.length);
      return after.startsWith("<title>") ? after.slice(7, after.indexOf("</title>")) : null;
    };
    const tip = stepTip(longId).split("\n");
    assert.equal(tip[0], longId);
    assert.equal(tip[1], `GET ${longPath}`);
    assert.equal(tip[2], "Get the item", "the summary follows");
    assert.ok(svg.includes("…</text>"), "the box shows the cut text");
    assert.equal(stepTip("plain"), null, "nothing cut, no tooltip of its own");
  });

  it("lets the diagram shrink only down to minScale, then scroll", () => {
    const plain = renderArazzoWorkflow(arazzoText).svg;
    assert.ok(!plain.slice(0, plain.indexOf(">")).includes("style="));
    const svg = renderArazzoWorkflow(arazzoText, { minScale: 0.85 }).svg;
    const tag = svg.slice(0, svg.indexOf(">"));
    const width = Number(tag.match(/ width="([\d.]+)"/)[1]);
    const min = Number(tag.match(/style="min-width:([\d.]+)px"/)[1]);
    assert.ok(Math.abs(min - width * 0.85) < 0.01);
  });

  it("marks steps whose operation is missing only when sources were loaded", () => {
    const without = renderArazzoWorkflow(arazzoText).svg;
    assert.ok(!without.includes("(not found)"));
    const doc = minimal();
    const withSources = renderArazzoWorkflow(doc, { sources: { api: { paths: {} } } }).svg;
    assert.ok(withSources.includes("getA (not found)"));
  });

  it("escapes text and makes steps focusable only when interactive", () => {
    const doc = minimal({
      workflows: [{ workflowId: "w", steps: [{ stepId: "a<b>", operationId: "getA" }] }],
    });
    const sources = { api: { paths: { "/a": { get: { operationId: "getA" } } } } };
    const plain = renderArazzoWorkflow(doc, { sources }).svg;
    assert.ok(plain.includes("a&lt;b&gt;"));
    assert.ok(!plain.includes("tabindex"));
    assert.ok(
      renderArazzoWorkflow(doc, { sources, interactive: true }).svg.includes('tabindex="0"'),
    );
  });

  it("uses the id prefix for markers and exports the diagram CSS", () => {
    const { svg } = renderArazzoWorkflow(arazzoText, { idPrefix: "x9" });
    assert.ok(svg.includes('id="x9-seq"'));
    assert.ok(!svg.includes('id="rf-seq"'));
    assert.ok(getFlowCss().includes(".rf-goto"));
    assert.ok(!getFlowCss().includes(".rf-data"));
  });
});

describe("arazzo: x-security", () => {
  const secured = (workflowSecurity, stepSecurity) =>
    minimal({
      workflows: [
        {
          workflowId: "w",
          ...(workflowSecurity && { "x-security": workflowSecurity }),
          steps: [
            { stepId: "a", operationId: "getA", outputs: { t: "$response.body#/t" } },
            {
              stepId: "b",
              operationId: "getA",
              ...(stepSecurity && { "x-security": stepSecurity }),
            },
          ],
        },
      ],
    });

  it("validates each entry's shape and inline scheme", () => {
    const doc = secured({ schemeName: "x" }, [
      { schemeName: "k", scheme: { type: "apiKey" }, values: {} },
      { scheme: { type: "http", scheme: "digest" }, values: {} },
      { scheme: { type: "apiKey", in: "body", name: "k" }, values: {} },
      { schemeName: "k", values: { apiKey: "$steps.nope.outputs.k" } },
    ]);
    const messages = validateArazzo(doc).map((p) => `${p.path} ${p.message}`);
    assert.deepEqual(messages, [
      "workflows[0].steps[1].x-security[0] needs exactly one of schemeName or scheme",
      "workflows[0].steps[1].x-security[0].scheme an apiKey scheme needs a name and in: header, query or cookie",
      "workflows[0].steps[1].x-security[1].scheme digest is not supported: use apiKey, http basic or http bearer",
      "workflows[0].steps[1].x-security[2].scheme an apiKey scheme needs a name and in: header, query or cookie",
      "workflows[0].x-security must be a list",
      'workflows[0].steps[1].x-security[3].values.apiKey refers to unknown step "nope"',
    ]);
    const valid = secured(
      [{ scheme: { type: "http", scheme: "bearer" }, values: { token: "$inputs.token" } }],
      [{ schemeName: "k", values: { apiKey: "$steps.a.outputs.t" } }],
    );
    assert.deepEqual(validateArazzo(valid), []);
  });

  it("lists the workflow's entries then the step's, and their values as Security bindings", () => {
    const graph = buildFlowGraph(
      secured(
        [{ scheme: { type: "http", scheme: "bearer" }, values: { token: "$inputs.token" } }],
        [
          { schemeName: "api_key", values: { apiKey: "$steps.a.outputs.t" } },
          {
            scheme: { type: "http", scheme: "basic" },
            values: { username: "ann", password: "pw" },
          },
        ],
      ),
    );
    const b = graph.steps[1];
    assert.deepEqual(
      b.security.map((s) => `${s.label}${s.inherited ? " (inherited)" : ""}`),
      ["bearer (inherited)", "api_key", "basic"],
    );
    const rows = b.bindings.filter((x) => x.in === "security");
    assert.deepEqual(
      rows.map((r) => `${r.name} ${r.scheme} ${r.source.kind} ${r.source.text}`),
      [
        "token bearer input token",
        "apiKey api_key step a.t",
        "username basic value ••••••",
        "password basic value ••••••",
      ],
    );
    assert.deepEqual(graph.dataEdges, [{ from: "a", to: "b", labels: ["t"] }]);
    assert.deepEqual(graph.steps[0].usedOutputs, [{ name: "t", expr: "$response.body#/t" }]);
  });

  it("draws a Security section with its schemes, never a secret written in the document", () => {
    const { svg } = renderArazzoWorkflow(
      secured(null, [
        { scheme: { type: "http", scheme: "bearer" }, values: { token: "$inputs.token" } },
        { scheme: { type: "apiKey", in: "header", name: "X-Key" }, values: { apiKey: "s3cret" } },
      ]),
    );
    assert.ok(svg.includes(">Security<"));
    assert.ok(svg.includes("(bearer, apiKey header X-Key)"));
    assert.ok(!svg.includes("s3cret"));
  });
});

describe("arazzo: x-allowReserved", () => {
  it("must be a boolean", () => {
    const doc = minimal({
      workflows: [
        {
          workflowId: "w",
          steps: [
            {
              stepId: "a",
              operationId: "getA",
              parameters: [
                { name: "q", in: "query", value: "x", "x-allowReserved": "yes" },
                { name: "r", in: "query", value: "x", "x-allowReserved": true },
              ],
            },
          ],
        },
      ],
    });
    assert.deepEqual(
      validateArazzo(doc).map((p) => `${p.path} ${p.message}`),
      ["workflows[0].steps[0].parameters[0].x-allowReserved must be true or false"],
    );
  });

  it("indexes the query parameters an operation allows reserved characters in", () => {
    const { byId } = indexOperations({
      components: { parameters: { F: { name: "filter", in: "query", allowReserved: true } } },
      paths: {
        "/a": {
          parameters: [{ name: "p", in: "query", allowReserved: true }],
          get: {
            operationId: "getA",
            parameters: [
              { $ref: "#/components/parameters/F" },
              { name: "h", in: "header", allowReserved: true },
            ],
          },
          post: { operationId: "postA" },
        },
      },
    });
    assert.deepEqual(byId.get("getA").allowReserved, ["p", "filter"]);
    assert.deepEqual(byId.get("postA").allowReserved, ["p"]);
  });
});

describe("arazzo: x-operation", () => {
  const withExternal = (ext, extra = {}) =>
    minimal({
      workflows: [
        {
          workflowId: "w",
          steps: [
            { stepId: "a", operationId: "getA", outputs: { link: "$response.body#/link" } },
            { stepId: "b", "x-operation": ext, ...extra },
          ],
        },
      ],
    });
  const messages = (doc) => validateArazzo(doc).map((p) => `${p.path} ${p.message}`);

  it("accepts it as a step's target and checks its URL, method and security", () => {
    assert.deepEqual(messages(withExternal({ url: "https://a.example/x", method: "get" })), []);
    assert.deepEqual(messages(withExternal({ url: "$steps.a.outputs.link", method: "POST" })), []);
    assert.deepEqual(
      messages(
        withExternal(
          { url: "/relative", method: "fetch" },
          { operationId: "getA", "x-security": [{ schemeName: "k", values: {} }] },
        ),
      ),
      [
        "workflows[0].steps[1] needs exactly one of operationId, operationPath, workflowId or x-operation",
        "workflows[0].steps[1].x-operation.url must be an absolute http or https URL, or a runtime expression",
        "workflows[0].steps[1].x-operation.method must be one of GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS, CONNECT, TRACE",
        "workflows[0].steps[1].x-security[0].schemeName can't be used with x-operation, which has no source: define the scheme inline",
      ],
    );
    assert.deepEqual(messages(withExternal({})), [
      "workflows[0].steps[1].x-operation.url is required",
      "workflows[0].steps[1].x-operation.method is required",
    ]);
    assert.deepEqual(messages(withExternal({ url: "$steps.nope.outputs.x", method: "get" })), [
      'workflows[0].steps[1].x-operation.url refers to unknown step "nope"',
    ]);
  });

  it("is an external step, its computed URL a value from the step it reads", () => {
    const graph = buildFlowGraph(withExternal({ url: "$steps.a.outputs.link", method: "GET" }));
    const b = graph.steps[1];
    assert.equal(b.kind, "external");
    assert.deepEqual(b.external, { method: "get", url: "$steps.a.outputs.link" });
    assert.equal(b.operation, null);
    assert.equal(b.operationRef, "$steps.a.outputs.link");
    assert.deepEqual(
      b.bindings.map((x) => `${x.in} ${x.name} ${x.source.kind} ${x.source.text}`),
      ["url url step a.link"],
    );
    assert.deepEqual(graph.dataEdges, [{ from: "a", to: "b", labels: ["link"] }]);
    assert.deepEqual(graph.steps[0].usedOutputs, [{ name: "link", expr: "$response.body#/link" }]);
    const fixed = buildFlowGraph(withExternal({ url: "https://a.example/x", method: "get" }));
    assert.deepEqual(fixed.steps[1].bindings, []);
  });

  it("draws the step dashed, with its method, URL and an external tag, not clickable", () => {
    const { svg } = renderArazzoWorkflow(
      withExternal({ url: "https://files.example.com/report.pdf", method: "get" }),
      { interactive: true },
    );
    const box = svg.slice(svg.indexOf('data-step-id="b"'));
    assert.ok(svg.includes('class="rf-node rf-step rf-step-external" data-step-id="b"'));
    assert.ok(box.includes(">files.example.com/report.pdf<"));
    assert.ok(box.includes("<title>https://files.example.com/report.pdf</title>"));
    assert.ok(box.includes('class="rf-tag rf-external"'));
    assert.ok(getFlowCss().includes(".rf-step-external > rect:first-of-type"));
  });
});
