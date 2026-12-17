import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateArazzo } from "../../packages/rapidoc/src/utils/arazzo/parse.js";
import { expressionProblems } from "../../packages/rapidoc/src/utils/arazzo/expressions.js";

/** A document with one workflow, `checkout`, whose first step `placeOrder` has the output `orderId`. */
function doc({ step = {}, second = {}, workflow = {}, ...rest } = {}) {
  return {
    arazzo: "1.0.1",
    info: { title: "T", version: "1" },
    sourceDescriptions: [{ name: "shop", url: "./api.yaml" }],
    workflows: [
      {
        workflowId: "checkout",
        inputs: { type: "object", properties: { sku: { type: "string" } } },
        steps: [
          {
            stepId: "placeOrder",
            operationId: "placeOrder",
            outputs: { orderId: "$response.body#/id" },
            ...step,
          },
          { stepId: "readOrder", operationId: "getOrder", ...second },
        ],
        ...workflow,
      },
    ],
    ...rest,
  };
}

const found = (d) => expressionProblems(d).map((p) => `${p.level} ${p.path} ${p.message}`);

describe("Arazzo runtime expressions", () => {
  it("passes the expressions the specification has", () => {
    const d = doc({
      step: {
        parameters: [
          { name: "a", in: "query", value: "$inputs.sku" },
          { name: "b", in: "header", value: "Bearer {$inputs.sku}" },
          { name: "c", in: "query", value: "$url" },
        ],
        requestBody: { payload: { sku: "$inputs.sku", note: "Costs $5 or $USD 5" } },
        successCriteria: [
          { condition: "$statusCode == 201 && $response.body#/status != 'failed'" },
          { context: "$response.body", condition: "$.items[?@.price < 10]", type: "jsonpath" },
          {
            context: "$response.header.Content-Type",
            condition: "^application/json$",
            type: "regex",
          },
        ],
        onFailure: [
          { name: "again", type: "retry", criteria: [{ condition: "$statusCode == 503" }] },
        ],
      },
      second: {
        operationPath: "{$sourceDescriptions.shop.url}#/paths/~1orders~1{orderId}/get",
        operationId: undefined,
        parameters: [{ name: "orderId", in: "path", value: "$steps.placeOrder.outputs.orderId" }],
        outputs: { method: "$method", sent: "$request.header.Accept", q: "$request.query.page" },
      },
      workflow: {
        outputs: {
          orderId: "$steps.placeOrder.outputs.orderId",
          own: "$workflows.checkout.inputs.sku",
        },
      },
    });
    assert.deepEqual(found(d), []);
    assert.deepEqual(validateArazzo(d), []);
  });

  it("catches a typo in an expression's syntax", () => {
    const d = doc({
      step: {
        successCriteria: [{ condition: "$statuscode == 201" }],
        outputs: { orderId: "$response.bdy#/id", code: "$statusCode.value" },
      },
      second: {
        parameters: [
          { name: "a", in: "path", value: "$steps.placeOrder.output.orderId" },
          { name: "b", in: "query", value: "$steps.placeOrder" },
          { name: "c", in: "query", value: "$input.sku" },
          { name: "d", in: "header", value: "$response.header" },
        ],
      },
    });
    const at = "workflows[0].steps";
    assert.deepEqual(found(d), [
      `error ${at}[0].successCriteria[0].condition unknown expression "$statuscode": did you mean "$statusCode"?`,
      `error ${at}[0].outputs.orderId "$response.bdy#/id": after $response comes header, query, path or body: did you mean "body"?`,
      `error ${at}[0].outputs.code "$statusCode.value": nothing comes after $statusCode`,
      `error ${at}[1].parameters[0].value "$steps.placeOrder.output.orderId": after the step id comes "outputs" ($steps.placeOrder.outputs.<name>)`,
      `error ${at}[1].parameters[1].value "$steps.placeOrder": after the step id comes "outputs" ($steps.placeOrder.outputs.<name>)`,
      `error ${at}[1].parameters[2].value unknown expression "$input.sku": did you mean "$inputs"?`,
      `error ${at}[1].parameters[3].value "$response.header": $response.header needs a name`,
    ]);
  });

  it("catches a name that does not exist: step, output, input, workflow, source, component", () => {
    const d = doc({
      step: { requestBody: { payload: { sku: "$inputs.skv" } } },
      second: {
        workflowId: "$sourceDescriptions.shp.refund",
        operationId: undefined,
        parameters: [
          { name: "a", in: "path", value: "$steps.placeOrdr.outputs.orderId" },
          { name: "b", in: "query", value: "$steps.placeOrder.outputs.orderID" },
          { reference: "$components.parameters.page", value: "$components.parameters.pag" },
        ],
        successCriteria: [{ condition: "$steps.gone.outputs.x == 1" }],
      },
      workflow: {
        outputs: {
          other: "$workflows.checkuot.outputs.x",
          mine: "$workflows.checkout.outputs.nope",
        },
      },
      components: { parameters: { page: { name: "page", in: "query", value: 1 } } },
    });
    const messages = expressionProblems(d).map((p) => p.message);
    assert.deepEqual(messages, [
      '"$workflows.checkuot.outputs.x": no workflow "checkuot": did you mean "checkout"?',
      '"$workflows.checkout.outputs.nope": workflow "checkout" has no output "nope"',
      '"$inputs.skv": workflow "checkout" has no input "skv": did you mean "sku"?',
      'refers to unknown step "placeOrdr": did you mean "placeOrder"?',
      '"$steps.placeOrder.outputs.orderID": step "placeOrder" has no output "orderID": did you mean "orderId"?',
      '"$components.parameters.pag": no parameters component "pag": did you mean "page"?',
      'refers to unknown step "gone"',
      '"$sourceDescriptions.shp.refund": no source description "shp": did you mean "shop"?',
    ]);
    assert.ok(expressionProblems(d).every((p) => p.level === "error"));
  });

  it("leaves a `$` of the text's own alone, and only warns about a likely typo in a payload", () => {
    const d = doc({
      step: {
        requestBody: { payload: { a: "pa$word", b: "$USD", c: "{$input.sku}" } },
        parameters: [{ name: "price", in: "query", value: "about US$price" }],
      },
      workflow: {
        "x-security": [
          { scheme: { type: "http", scheme: "bearer" }, values: { token: "t$ecret" } },
        ],
      },
    });
    assert.deepEqual(found(d), [
      'warning workflows[0].steps[0].requestBody.payload.c unknown expression "$input.sku": did you mean "$inputs"?',
    ]);
  });

  it("does not guess input names when the inputs schema leaves them open", () => {
    const open = doc({
      workflow: { inputs: { type: "object", additionalProperties: true, properties: {} } },
      step: { parameters: [{ name: "a", in: "query", value: "$inputs.anything" }] },
    });
    assert.deepEqual(found(open), []);
    const none = doc({
      workflow: { inputs: undefined },
      step: { parameters: [{ name: "a", in: "query", value: "$inputs.anything" }] },
    });
    assert.deepEqual(found(none), []);
  });

  it("takes $message and $self only in an Arazzo 1.1 document", () => {
    const step = { outputs: { orderId: "$message.payload#/id" } };
    assert.deepEqual(found(doc({ step })), [
      'error workflows[0].steps[0].outputs.orderId "$message" is an Arazzo 1.1 expression',
    ]);
    assert.deepEqual(found(doc({ step, arazzo: "1.1.0" })), [
      'error workflows[0].steps[0].outputs.orderId "$message.payload#/id": $message is what an AsyncAPI step receives; this step has a $response',
    ]);
    const receive = { ...step, operationId: undefined, channelPath: "x", action: "receive" };
    assert.deepEqual(found(doc({ step: receive, arazzo: "1.1.0" })), []);
    receive.outputs = { orderId: "$message.payload.id" };
    assert.deepEqual(found(doc({ step: receive, arazzo: "1.1.0" })), [
      'error workflows[0].steps[0].outputs.orderId "$message.payload.id": after $message.payload comes a JSON pointer ($message.payload#/id)',
    ]);
  });

  it("takes a step of another workflow, and its outputs, in an Arazzo 1.1 document", () => {
    const step = {
      dependsOn: ["$workflows.checkout.steps.placeOrder", "$workflows.checkout.steps.placeOrdr"],
      parameters: [
        { name: "a", in: "query", value: "$workflows.checkout.steps.placeOrder.outputs.orderId" },
        { name: "b", in: "query", value: "$workflows.checkout.steps.placeOrder.outputs.orderIdd" },
      ],
    };
    const messages = found(doc({ step, arazzo: "1.1.0" })).map((line) =>
      line.replace(/^error workflows\[0\]\.steps\[\d\]\.\S+ /, ""),
    );
    assert.equal(messages.length, 2, messages.join("\n"));
    assert.match(
      messages[0],
      /workflow "checkout" has no step "placeOrdr": did you mean "placeOrder"\?/,
    );
    assert.match(messages[1], /step "placeOrder" has no output "orderIdd"/);
    assert.match(
      found(doc({ step: { dependsOn: ["$workflows.checkout.steps.placeOrder"] } }))[0],
      /after the workflow id comes "inputs" or "outputs"/,
    );
  });
});
