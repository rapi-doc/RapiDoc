---
"@rapidoc/cli": minor
"@rapidoc/mcp": minor
"@rapidoc/prerender": patch
"rapidoc": minor
---

Arazzo documents are checked for mistakes in their runtime expressions. `rapidoc validate checkout.arazzo.yaml` validates one Arazzo file: the document against the specification's schema for Arazzo 1.0 or 1.1 (unknown and missing fields, types, allowed values; a 1.0 document is told which of its fields are Arazzo 1.1), its structure, each expression's syntax (`$steps.placeOrder.output.id` for `.outputs.`, `$statuscode`), the steps, outputs, inputs, workflows, source descriptions and components the expressions name, and each step's `operationId` or `operationPath` against its OpenAPI document, with file, line, column and a "did you mean" for a near miss, also as `--format json` or `sarif`. `rapidoc flow run` makes the same checks first: a workflow with such a mistake does not run (exit code 3) instead of running with empty values. `<rapi-flow>` and the portal build report them too, since `validateArazzo` of `@rapidoc/mcp` now includes them; it also exports `resolveOperation` and `parseWorkflowRef`. A step with `channelPath` (an AsyncAPI step of Arazzo 1.1) is a valid step that the runner reports as not supported.
