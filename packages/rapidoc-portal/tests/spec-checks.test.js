import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import YAML from "yaml";
import {
  checkApiSpec,
  checkWorkflow,
  summaryAnchoredOperations,
  untaggedNote,
} from "../src/index.js";

const SPEC = `openapi: 3.1.0
info: { title: Orders, version: 1.0.0 }
paths:
  /orders:
    get: { operationId: listOrders, summary: List orders, responses: { '200': { description: OK } } }
    post: { summary: Place an order, responses: { '201': { description: Created } } }
  /orders/{orderId}:
    parameters: [{ name: orderId, in: path, required: true, schema: { type: string } }]
    get: { operationId: operation1, description: Get one order, responses: { '200': { description: OK } } }
    delete: { responses: { '204': { description: Deleted } } }
`;

describe("spec checks (operation link stability)", () => {
  it("lists operations whose anchor comes from the summary, with their method + path anchor", () => {
    const ops = summaryAnchoredOperations(YAML.parse(SPEC));
    assert.deepEqual(ops, [
      { method: "post", path: "/orders", alias: "post-orders" },
      { method: "get", path: "/orders/{orderId}", alias: "get-orders-orderId" },
    ]);
  });

  it("checkWorkflow reports unmapped sources, unknown operations and unsupported features", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-workflow-checks-"));
    try {
      fs.writeFileSync(
        path.join(dir, "api.yaml"),
        "openapi: 3.1.0\ninfo: { title: A, version: '1' }\npaths:\n  /a:\n    get: { operationId: getA, responses: { '200': { description: ok } } }\n",
      );
      fs.writeFileSync(
        path.join(dir, "flow.yaml"),
        [
          "arazzo: 1.0.1",
          "info: { title: F, version: '1' }",
          "sourceDescriptions:",
          "  - { name: api, url: ./api.yaml, type: openapi }",
          "  - { name: other, url: ./other.yaml, type: openapi }",
          "workflows:",
          "  - workflowId: good",
          "    steps:",
          "      - { stepId: a, operationId: $sourceDescriptions.api.getA }",
          "  - workflowId: broken",
          "    steps:",
          "      - { stepId: a, operationId: $sourceDescriptions.api.nope }",
          "      - { stepId: b, operationId: $sourceDescriptions.api.getA, successCriteria: [{ condition: //x, type: xpath, context: $response.body }] }",
        ].join("\n"),
      );
      const warnings = checkWorkflow(
        { id: "flow", fullPath: path.join(dir, "flow.yaml"), sources: { api: "a" } },
        [{ id: "a", fullPath: path.join(dir, "api.yaml") }],
      );
      assert.equal(warnings.length, 2, warnings.join("\n"));
      assert.match(warnings[0], /source "other" is not one of the portal's APIs/);
      assert.match(
        warnings[1],
        /workflow broken is left out.*operation \$sourceDescriptions\.api\.nope was not found in api.*xpath is not supported/,
      );
      assert.deepEqual(
        checkWorkflow({ id: "gone", fullPath: path.join(dir, "missing.yaml"), sources: {} }),
        [],
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checkApiSpec warns once per API, and skips remote or missing specs", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-spec-checks-"));
    try {
      const fullPath = path.join(dir, "orders.yaml");
      fs.writeFileSync(fullPath, SPEC);
      const warnings = checkApiSpec({ id: "orders", fullPath });
      assert.equal(warnings.length, 1);
      assert.match(warnings[0], /^orders: 2 operations have no operationId/);
      assert.match(warnings[0], /POST \/orders, GET \/orders\/\{orderId\}/);

      assert.deepEqual(
        checkApiSpec({ id: "remote", fullPath: "https://example.com/spec.yaml", isRemote: true }),
        [],
      );
      assert.deepEqual(checkApiSpec({ id: "gone", fullPath: path.join(dir, "missing.yaml") }), []);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("untaggedNote suggests tags when many operations have none, and paths only when they group them", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-untagged-"));
    const noteOf = (count, pathOf, rapidoc, tags) => {
      const fullPath = path.join(dir, "api.json");
      const operation = { responses: {}, ...(tags && { tags }) };
      const paths = Object.fromEntries(
        Array.from({ length: count }, (_, i) => [pathOf(i), { get: operation }]),
      );
      const info = { title: "A", version: "1" };
      fs.writeFileSync(fullPath, JSON.stringify({ openapi: "3.1.0", info, paths }));
      return untaggedNote({ id: "a", fullPath }, rapidoc);
    };
    const grouped = (i) => `/${["users", "orders", "carts"][i % 3]}/${i}`;
    try {
      assert.match(noteOf(60, grouped), /^a: 60 operations have no tag.*generate-missing-tags/);
      const versioned = noteOf(60, (i) => `/v1${grouped(i)}`);
      assert.match(versioned, /generate-missing-tags/, "the version is not the tag");
      const same = noteOf(60, (i) => `/v1/things/${i}`);
      assert.match(same, /60 operations have no tag/);
      assert.doesNotMatch(same, /generate-missing-tags/, "all of them would be in one tag");
      assert.equal(noteOf(49, grouped), "");
      assert.equal(noteOf(60, grouped, { "generate-missing-tags": true }), "");
      assert.equal(noteOf(60, grouped, { "render-style": "read" }), "");
      assert.equal(noteOf(60, grouped, {}, ["General"]), "", "a tag of the spec's own");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
