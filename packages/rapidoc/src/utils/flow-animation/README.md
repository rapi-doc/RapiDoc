# Flow Animation: the Path Walker and the Animated SVG

## Overview

Works out the path `<rapi-flow>`'s animation plays (its `animate` attribute): from one workflow's
graph (`buildFlowGraph` in `../arazzo/graph.js`) and the `animate` value, the ordered moves of an
animation path. Headless and deterministic: the same graph and value always give the same path,
in Node and in the browser. `<rapi-flow>` (`src/rapi-flow.ts`) plays the path with its playback
engine (`src/components/flow-animator.js`); `renderFlowDiagram`'s `animate` option
(`../arazzo/svg.js`) writes it into the SVG as CSS keyframes (keyframes.js), for a diagram that
animates with no script, in an `<img>` or a README. Both play at the pace of timing.js.

`../arazzo/svg.js` imports this folder, so `@rapidoc/mcp` and `@rapidoc/prerender`, which bundle
`../arazzo/`, bundle it too: a change here releases them as well as `rapidoc`.

Not owned here: drawing in the page (the playback engine), reading run reports
(`../arazzo/run-report.js`), real runs (`runWorkflow` in
`../mcp/workflow-runtime.js`, which this code neither calls nor changes), and the mock statuses of
real runs: the walker never reads `x-mock-server-status-code` or `statusCodes`.

## Interface

- `parseAnimateValue(value) -> { mode, scenario, warnings }` [walker.js]: `happy`, `tour`,
  `report`, or `scenario` for a value with a colon (`pay:503,200; ship:409`, `pay:bigOrder`),
  its entries by step id. An empty value, `true` or an unknown word is `happy`.
- `buildAnimationPath(graph, value, { responses?, graphOf?, run? }) -> { workflowId, mode,
  variants, moves, warnings }` [walker.js]: `variants` (`{ label, caption, moves }`) are played in
  turn: one, with no caption, for `happy`, a scenario and `report` (none for `report` without
  `run`); for `tour` the default path then one per branch. `label` is the short name the
  element's caption shows (Happy path, Scenario, Recorded run; in a tour Retry · recovers, Retry ·
  gives up, Goto · <action>, Ends early · <action>); the exported SVG shows `caption`.
  `moves` are the first variant's: `step`, `line` and a last `end` (see its doc comment).
  `responses(step)` gives the status codes the step's operation documents, for its default status;
  `graphOf(workflowId)` the graph of a workflow a step calls; `run`, for `report`, the recorded
  run of this workflow (a run of `readRunReport`). `warnings` are for the console:
  unknown steps or actions in a scenario, `random:` lists, actions `tour` can't reach.
- `pathFromRun(graph, run) -> moves | null` [report.js]: a recorded run's attempts as moves, in
  the order they ran, each line from the action the attempt took (matched to the diagram's by
  name, else by type and target).
- `animationLayer(path, geo, { idPrefix?, speed? }) -> { markup, extraHeight }` [keyframes.js]:
  the keyframes layer `renderFlowDiagram` puts last in its SVG, from the diagram's geometry
  (`geo`: boxes, next-step arrows and action lines as points), and the room the captions need.
- chip.js: the status chip both the playback engine and the animated SVG show on a step:
  `chipOf(seg, segments)` (RUN, then ✓ / ✕ / ↻ with the status and, after the first attempt, ×n;
  ↻ when the next step move is the same step), `chipMarkup(box, state, text)` (its SVG, at the
  box's top right) and `CHIP_CSS` (its look, from the theme tokens).
- timing.js: `segmentMs(seg, lineLength)` (each segment's duration, a line's by its length; `FAST`
  speeds up later retries), `segmentsOf(path)` (the variants' moves in turn, each tour variant led
  by a `variant` segment), `endRest(seg, segments, hasOutputs)` (where the dot rests at an end, and
  whether it fades) and `endNote(move)`.

## Invariants

- The runner's action rules: the first action whose criteria are met runs; shadowed actions never
  run; a retry past its `retryLimit` (1 when unset) fails the step; retries are counted for the
  whole walk; a success action of type `retry` is ignored; no action on a failure ends it failed.
- Conditions are split at their top-level `||` and `&&`. A part that reads only `$statusCode` is
  evaluated (with `evaluateCondition` of `../mcp/workflow-runtime.js`); any other part is unclear,
  and counts as met in success criteria and as not met in action criteria. A step with no success
  criteria passes on a 2xx.
- A step's default status is the first status that passes its success criteria: of the 2xx its
  documented responses, then its criteria, name; 200; then the other codes its criteria name (a
  step that expects a 404) and its responses document. When none passes, the first of them. A scenario's status list is used in turn
  per attempt and wraps around; `random:` is ignored with a warning. A scenario naming an action
  takes it on every attempt, with a status that makes it run.
- Line indexes follow `svg.js`'s drawing order (a step's goto and retry lines, success first,
  shadowed actions left out). `svg.js` names every line `data-line="<from>:<n>"` (`<from>:seq`
  for the next-step arrow), which is how the playback engine and the animated SVG find a move's
  line.
- The walk ends: a state (the step, each step's place in its status list, the retries counted)
  seen before ends it with `outcome: "loop"`.
- Bounds, for documents that would make a path without end: a path plays at most
  `MAX_RETRIES_SHOWN` retries of one action, whatever its `retryLimit`; a workflow a step calls
  is walked once per path, and counts as passed where it calls itself.
- `tour` [walker.js:tourVariants]: the default path, then one variant per action a run could
  take, each the default path with that one step forced to take it (a retry gets two: it
  recovers after one retry; its status every time, so its retries run out). The forced status is
  one that makes the action run and that no earlier action of the same outcome takes on the
  status alone ([walker.js:statusForAction]); unclear parts count as met for that action. An
  action with no such status, or shadowed, is left out with a warning; success actions of type
  `retry` are skipped. The branch of a step the default path never reaches plays on the first
  variant that reaches it, its forced steps kept. A variant with the same boxes and lines as an
  earlier one (status codes aside) is dropped. Captions use `describeAction` of `../arazzo/svg.js`.
- `report` plays only what the run did: the steps of a called workflow (`step › sub`) are left
  out, the calling step is one box; a run that passed ends at the outputs.
- The animated SVG has no script and loops forever; under `prefers-reduced-motion: reduce` its
  layer stays hidden. It moves the dot with `transform` keyframes along the lines' corner points
  (their rounded corners aside), and uses the same theme tokens as the diagram (`--primary`,
  `--green`, `--destructive`, `--orange`, `--muted-foreground`). Its lines are the diagram's own
  paths, dimmed and lit by rules scoped to its svg with `:has()` (`.rf-from-inputs`, the line into
  the first step, stays as it is), inside `prefers-reduced-motion: no-preference`.

## Tests

`tests/unit/flow-animation.test.js`: the value parser, each rule, loops, called workflows,
`tour`, `report` from the fixture report, the animated SVG, and the walker against `runWorkflow`
on status-only scenarios; `tests/e2e/flow-animate.test.js` plays them in `<rapi-flow>`. `tests/unit/headless-boundary.test.js`
keeps the folder headless.
