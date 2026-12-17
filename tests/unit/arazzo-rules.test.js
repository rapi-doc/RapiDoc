import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ruleProblems } from "../../packages/rapidoc/src/utils/arazzo/rules.js";

const doc = (steps, rest = {}) => ({
  arazzo: "1.1.0",
  info: { title: "T", version: "1" },
  sourceDescriptions: [{ name: "shop", url: "./api.yaml" }],
  workflows: [{ workflowId: "w", steps }],
  ...rest,
});
const found = (d) => ruleProblems(d).map((p) => `${p.path} ${p.message}${p.runs ? " (runs)" : ""}`);

describe("Arazzo rules stated in the specification's text", () => {
  it("passes a document that keeps them", () => {
    const d = doc([
      {
        stepId: "a",
        operationId: "placeOrder",
        parameters: [
          { name: "id", in: "query", value: "1" },
          { name: "id", in: "header", value: "1" },
        ],
        successCriteria: [
          { context: "$response.body", condition: "$.items[?@.price < 10]", type: "jsonpath" },
        ],
      },
      { stepId: "b", operationPath: "{$sourceDescriptions.shop.url}#/paths/~1a/get" },
      { stepId: "c", workflowId: "w", dependsOn: ["a"] },
    ]);
    assert.deepEqual(found(d), []);
  });

  it("marks what the runner does not trip over, and leaves the rest as plain errors", () => {
    const d = doc(
      [
        {
          stepId: "a",
          operationId: "placeOrder",
          parameters: [
            { name: "id", in: "query", value: "1" },
            { name: "id", in: "query", value: "2" },
            { reference: "$components.parameters.gone" },
          ],
          successCriteria: [{ context: "$response.body", condition: "$.a == 1", type: "jsonpath" }],
        },
        { stepId: "b", operationPath: "/a", dependsOn: ["z"] },
      ],
      {
        sourceDescriptions: [
          { name: "shop", url: "./api.yaml" },
          { name: "pay", url: "./pay.yaml" },
        ],
      },
    );
    assert.deepEqual(found(d), [
      "workflows[0].steps[0].parameters[1] repeats parameters[0]: a parameter is unique by name and in (runs)",
      "workflows[0].steps[0].parameters[2].reference unresolved reference $components.parameters.gone",
      "workflows[0].steps[0].successCriteria[0].condition a jsonpath condition is a JSONPath query; write a comparison as a filter ($[?@.status == 'ok'])",
      "workflows[0].steps[0].operationId with more than one source description, write it as $sourceDescriptions.<name>.placeOrder (runs)",
      'workflows[0].steps[1].dependsOn[0] no step "z" (runs)',
      "workflows[0].steps[1].operationPath must be {$sourceDescriptions.<name>.url}#/paths/<path>/<method>, the path's slashes written ~1",
    ]);
  });
});
