/**
 * What the spec validator reports and a lint rule does too, with a severity of its own: a repeated
 * operationId (`operation-operationId-unique`) or parameter (`operation-parameters-unique`). Such a spec is
 * still linted, so the rule can report it, as a warning or not at all where that is what the config says.
 */
export const hasLintRule = (problem) =>
  /^Duplicate (operationId|parameter) "/.test(problem.message);
