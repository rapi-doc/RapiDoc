---
"@rapidoc/cli": minor
"@rapidoc/mcp": minor
"@rapidoc/prerender": patch
"rapidoc": minor
---

Arazzo validation covers the rules the specification states in its text: a parameter repeated by name and `in`, a `reference` that does not resolve, an unqualified `operationId` with more than one source description, an `operationPath` or `channelPath` that is not a source and a JSON pointer, a `requestBody` on a step that calls a workflow, a `dependsOn` naming a step that does not exist, `in` on an action's parameter, a `jsonpath` condition that is a comparison instead of a query, and `action`, `correlationId` and `$message` on a step that is not an AsyncAPI step. `rapidoc validate` also checks an AsyncAPI step's `operationId` and `action` against its AsyncAPI document. Fixed: `$workflows.<id>.steps.<stepId>` (Arazzo 1.1) was reported as an error; a criterion `type` object in a 1.0 document and a non-string replacement `value` in a 1.1 document were called invalid; and an invalid Arazzo 1.1 step listed errors of step kinds it was not written as.
