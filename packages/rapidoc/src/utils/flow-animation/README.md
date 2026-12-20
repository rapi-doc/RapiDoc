# Flow Animation: the Path Walker

## Overview

Works out the path `<rapi-flow>`'s animation plays (its `animate` attribute): from one workflow's
graph (`buildFlowGraph` in `../arazzo/graph.js`) and the `animate` value, the ordered moves of an
animation path. Headless and deterministic: the same graph and value always give the same path,
in Node and in the browser. Used only by `<rapi-flow>` (`src/rapi-flow.ts`), whose playback engine
(`src/components/flow-animator.js`) draws the path.

It lives outside `../arazzo/` on purpose: `@rapidoc/mcp` and `@rapidoc/prerender` bundle that
folder, and nothing they ship uses the walker, so a change here releases `rapidoc` only.

Not owned here: drawing anything (the playback engine), real runs (`runWorkflow` in
`../mcp/workflow-runtime.js`, which this code neither calls nor changes), and the mock statuses of
real runs: the walker never reads `x-mock-server-status-code` or `statusCodes`.

## Interface

- `parseAnimateValue(value) -> { mode, scenario, warnings }` [walker.js]: `happy`, `tour`,
  `report`, or `scenario` for a value with a colon (`pay:503,200; ship:409`, `pay:bigOrder`),
  its entries by step id. An empty value, `true` or an unknown word is `happy`.
- `buildAnimationPath(graph, value, { responses?, graphOf? }) -> { workflowId, mode, moves,
  warnings }` [walker.js]: the moves are `step`, `line` and a last `end` (see its doc comment).
  `responses(step)` gives the status codes the step's operation documents, for its default status;
  `graphOf(workflowId)` the graph of a workflow a step calls. `warnings` are for the console:
  unknown steps or actions in a scenario, `random:` lists, modes not played yet.

## Invariants

- The runner's action rules: the first action whose criteria are met runs; shadowed actions never
  run; a retry past its `retryLimit` (1 when unset) fails the step; retries are counted for the
  whole walk; a success action of type `retry` is ignored; no action on a failure ends it failed.
- Conditions are split at their top-level `||` and `&&`. A part that reads only `$statusCode` is
  evaluated (with `evaluateCondition` of `../mcp/workflow-runtime.js`); any other part is unclear,
  and counts as met in success criteria and as not met in action criteria. A step with no success
  criteria passes on a 2xx.
- A step's default status is the first 2xx that its documented responses, then its criteria,
  name and that passes its success criteria; else 200. A scenario's status list is used in turn
  per attempt and wraps around; `random:` is ignored with a warning. A scenario naming an action
  takes it on every attempt, with a status that makes it run.
- Line indexes follow `svg.js`'s drawing order (a step's goto and retry lines, success first,
  shadowed actions left out), so the playback engine finds the n-th `.rf-goto[data-from-step]`.
- The walk ends: a state (the step, each step's place in its status list, the retries counted)
  seen before ends it with `outcome: "loop"`.
- Phase 1 plays `tour` and `report` as `happy`, with a warning.

## Tests

`tests/unit/flow-animation.test.js`: the value parser, each rule, loops, called workflows, and
the walker against `runWorkflow` on status-only scenarios. `tests/unit/headless-boundary.test.js`
keeps the folder headless.
