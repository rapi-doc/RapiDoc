# Arazzo Workflow Diagrams

## Overview

Reads Arazzo 1.x documents and draws one workflow as an SVG string: the workflow's inputs and
outputs, its steps in order, the values passed between steps, and each step's success and failure
actions. The inputs box (a line an input: its type, required flag and default; a string enum's type
reads `enum`, as `<rapi-doc>` labels it, with the allowed values in the row's tooltip) and the
outputs box are the same in both views, which differ in the step boxes: `expanded` (the
default) lists each step's values under a heading per location (Path params, Query params,
Header params, Cookie params, Request body with its content type; body fields without their `body.` prefix) with a keyword for
where they come from (`input`, `← from` for a step's output, `const` for a literal, `expr`; the `←` in a column
of its own, so values passed in from an earlier step stand apart), its checks (the success criteria,
unnumbered), its actions that draw no line as "condition → what happens" under "On success" /
"On failure", each heading saying when it applies ("· if all checks pass" / "· if any check fails", or "the check" with one check; a step succeeds only when all its checks pass), with "· first match runs" when the step has more than one action for that outcome; an action
without criteria that comes first has no condition (the heading says when it applies), and an
`end` reads as an END pill (red on failure, green on success); a step with no failure action
(its own or inherited) gets an "On failure" section with an outlined END pill and "(default)",
Arazzo's default being to end the workflow (no success action shows nothing: the next-step arrow
says it), and the outputs something reads; `compact` shows each step's name, method, path, number of checks
and the values that carry data into the step (from an input or an earlier step, an expression
reading `$inputs` or `$steps` included; constants are counted in one "+N const values" line), plus
the actions that draw a line (gotos and retries) under their On
success / On failure heading; no checks, ends or outputs. Neither view draws lines for
values passed between steps: each value names the step it comes from. `minimal` shows only each
step's name, method and path (gotos and retries leave below the title, still labelled), in boxes
whose width the content sets (`BOX_MIN_MINIMAL`). An unknown view draws expanded. Lines carry
`data-line="<from>:seq"` or `"<from>:<n>"` (the n-th action line of a step; `inputs:seq` is the
line from the inputs box), for the animation. Used by `<rapi-flow>` (`src/rapi-flow.ts`, bundled as `dist/rapidoc-flow-min.js`) and by
the build-time renderer (`@rapidoc/prerender`: `renderArazzoWorkflow`, `getFlowCss`).

Not owned here: running workflows (nothing here makes a request), the element's loading and
events (`src/rapi-flow.ts`), and the diagram's look (`src/styles/flow-styles.js`). `dist/rapidoc-min.js`
imports only the YAML-free modules `actions.js`, `components.js`, `operations.js`, `refs.js` and
`security.js`, through
`utils/mcp/workflows.js`, which compiles workflows into the MCP manifest; `parse.js` (the `yaml`
package) stays out of it.

## Interface

- `parseDocument(input)` [parse.js]: JSON or YAML text to an object; an object passes through.
  Throws on empty input or a non-object.
- `validateArazzo(doc) -> { level, path, message, runs? }[]` [parse.js]: structural checks the
  diagram relies on, then `expressionProblems(doc)` and `ruleProblems(doc)`; an empty list means
  valid.
- `ruleProblems(doc)` [rules.js]: rules the specification states in its text and its schema does
  not check: parameters unique by name and `in`, references that resolve, a qualified
  `operationId` with several sources, `operationPath` / `channelPath` as a source and a pointer,
  no `requestBody` on a workflow step, `dependsOn` step ids, no `in` on an action's parameters, a
  jsonpath condition that is a query, `action` / `correlationId` only on AsyncAPI steps. `runs:
  true` marks a mistake the runner does not trip over (`rapidoc flow run` still runs the
  workflow; `rapidoc validate` reports it). `stepSourceType(doc, step)` [expressions.js] says
  whether a step's source is OpenAPI or AsyncAPI.
- `expressionProblems(doc) -> { level, path, message }[]`, `closest(word, names)`
  [expressions.js]: the document's runtime expressions, checked for how they are written
  (`$steps.<id>.outputs.<name>`, the parts of `$request` / `$response`, nothing after
  `$statusCode`) and for what they name: a step of the workflow and an output it declares, an
  input the workflow's `inputs` lists (only when the schema has `properties` and leaves no other
  name open), a workflow and its output, a source description, a component. A near miss gets
  "did you mean". `$message` and `$self` pass only in an Arazzo 1.1 document. Each problem's
  `path` is the field that holds the expression (`workflows[0].steps[1].parameters[0].value`).
- `resolveComponentRef(doc, obj, kind)` [components.js, re-exported by parse.js]: `{ reference: "$components.<kind>.<name>" }`
  to the component, or null.
- `readCriteria(list)`, `readActions(doc, list, kind)`, `mergeActions(own, inherited)`,
  `ACTION_TYPES` [actions.js]: criteria and actions as written, read once for the diagram
  (`graph.js`, which adds `outcome`, `conditional`, `inherited` and `shadowed`) and the MCP
  compiler (`utils/mcp/workflows.js`, which reports what its runtime cannot run and defaults the
  retry fields). References are resolved, unknown action types and criteria without a condition
  left out, criterion `type` defaulted to "simple", and each entry keeps its `index` in the list
  as written, for problem paths. `mergeActions` is the order a runner checks: the step's own, then
  the workflow's it does not override by `name`.
- `readExternalOperation(step)`, `externalProblems(step, path)`, `isDynamicUrl(url)`,
  `isAbsoluteHttpUrl(text)`, `EXTERNAL_METHODS` [external.js]: the `x-operation` extension
  (Redocly Respect), a step that calls `{ url, method }` outside the source descriptions.
- `readSecurity(list)`, `stepSecurity(workflow, step)`, `securityProblems(list, path)`,
  `securityKind(scheme)`, `securityLabel(scheme)` [security.js]: the `x-security` extension
  (Redocly Respect), read once for the validator, the diagram and the MCP compiler. A step's
  entries are the workflow's (`inherited`), then its own, the order a runner applies them.
- `collectRefs(value)` [refs.js]: `$inputs`, `$steps` and `$workflows` expressions anywhere in a
  JSON value, distinct, in first-seen order.
- `indexOperations(openapi)`, `indexResolvedSpec(resolvedSpec)` (the same index from
  `<rapi-doc>`'s processed `tags[].paths[]`, webhooks skipped, the first entry kept for an
  operation with several tags), `resolveOperation(step, sources)` [operations.js]: operation lookup
  by operationId (plain or `$sourceDescriptions.<name>.` qualified) and by `operationPath`. An
  entry's `allowReserved` names its query parameters with `allowReserved: true`, for the MCP
  compiler.
- `buildFlowGraph(doc, workflowId?, { sources })` [graph.js]: the graph the SVG draws; null when
  the workflow does not exist. A step that calls a workflow has `workflowLabel`, the text the box
  shows: the id, or `<file> › <workflowId>` for a workflow of another Arazzo document, whose
  source, file and workflow are in `calledDocument`.
- `renderFlowDiagram(graph, { view, idPrefix, interactive, stepClasses, stepBadges }) -> { svg, legend }` [svg.js]:
  `minScale` (0.85 for 85%) sets the SVG's `min-width`, so with the flow CSS's `max-width: 100%`
  it shrinks to fit a narrower container only that far and the container scrolls past it
  (`<rapi-flow>` uses 0.85); step boxes list `x-security` values first, under "Security" with
  their schemes (`bearer, apiKey header X-Key`); `stepClasses` adds classes to step boxes by step id (`<rapi-flow>` marks the selected step and
  the running one, `rf-selected` / `rf-running`, and after a run `rf-passed` / `rf-failed` /
  `rf-skipped`, this way); `stepBadges` puts a short note at the top right of a step's box, after
  the compact view's number of checks (`<rapi-flow>`: "3 attempts"); `animate` (`happy`, `tour`,
  `report` or a scenario, with `animateSpeed` and `animateOptions`: `responses`, `graphOf`, `run`)
  adds a CSS keyframes layer that plays the animation path of `../flow-animation/`, looping, with
  no script (`renderArazzoWorkflow` passes `animate`, `animateSpeed` and `run` on, and the
  documented responses of `sources`); `startBox` draws the first box (`rf-inputs`) also when the
  workflow has no inputs and no sources are listed, titled "No inputs", for the animation's START
  chip: on by default with `animate`, and `<rapi-flow>` sets it while its `animate` is on;
  `startControls` makes that box taller at the top, for the controls `<rapi-flow>` puts in it;
  `legend` names the kinds of lines drawn (`seq`, `success`, `failure`, `retry`). Neither
  `<rapi-flow>` nor the portal shows a legend: the colors (next step and goto on success green, goto
  on failure red, retry orange) and the line labels say it;
  `renderFlowSvg` returns only the SVG. `actionLabel` (short: "✗ retry 3× after 2s (if)"),
  `actionSentence` (with criteria), `describeAction(action, checks, index)` (`{ when, does, name, tag }`, the
  wording of the expanded boxes; an action without criteria reads "checks
  fail" / "check fails" / "request fails" by the step's number of checks, or "otherwise" after
  other actions) and `escapeXml` are exported too.
- `renderArazzoWorkflow(arazzo, options)` [index.js]: parse, validate, index `options.sources`,
  build and draw in one call; returns `{ svg, legend, graph, problems, workflowIds }`.
- `readRunReport(input) -> { format, tool, start, mocked, runs }` [run-report.js]: the
  `report.json` (CTRF) or `run.har` of `rapidoc flow run`, as text or parsed, read back as runs
  `<rapi-flow>` shows (`report-url`): per workflow run its file, status, message, inputs and
  outputs (report only), each step's status and number of attempts, and a log of every attempt in
  the shape of a live run's `onStep` entries, in the order they ran, each with its `durationMs`
  (the report's attempt, the HAR entry's `time`). Steps of a called workflow
  (`callingStep › step`) are in the log, not in `steps`. From a report, each attempt of the
  calling step comes right after the sub-steps that attempt ran, as in a live run, whatever the
  timestamps say; a HAR has no entry for a calling step (it sends no request), only its `steps`
  record, taken from the last attempt of its sub-steps. A HAR attempt sent twice (a 401, then
  again with new credentials) is one log entry, the last exchange. Throws an `Error` worded for
  the reader: for anything else (a `junit.xml` included), a CTRF report without the
  `rapidoc.flow` fields (another tool's), one whose `formatVersion` is newer than this reads, and
  a HAR whose entries name no workflow (a browser's).
- `findRecordedRun(report, workflowId, arazzoUrl)` [run-report.js]: the run of a workflow for the
  shown document, or null. A run's file must have the shown document's file name (the last path
  segment), and of several the path that ends most like it wins; a run that names no file matches
  any document; without `arazzoUrl`, the first run of that id. So a report of another Arazzo file
  with a workflow of the same id is not drawn on this one. No imports, and not exported from
  `index.js`: only `<rapi-flow>` reads reports. The format it reads is the CLI's
  (`packages/rapidoc-cli/src/flow/ctrf.js`, `har.js`): change them together.
- `coerceInput(schemaType, raw)` [inputs.js]: a workflow input given as text, as the value its
  schema `type` asks for (the first of several types; `"integer | null"` as the graph's
  `inputDetails` word it): a finite number, `true` / `false`, JSON for an object or array. Text
  that is not a value of that type is returned as it is (never NaN), and so is a value that is not
  a string. `<rapi-flow>`'s inputs form uses it, so a workflow gets the same inputs in the page as
  from `rapidoc flow run --input key=value`. No imports.
- `createSourceRegistry()`, `loadOpenApiSources(doc, location, registry, io, options)`,
  `loadArazzoSources(doc, location, registry, io, options)`, `SourceLoadError`,
  `MAX_ARAZZO_DEPTH` [sources.js]: loads what a document's source descriptions name, its OpenAPI
  documents and its `type: arazzo` sources with theirs, as `buildMcpManifest`'s `arazzoSources`
  takes them. The registry gives each OpenAPI document one name in a run (a document loaded
  twice keeps its first name; a taken name gets the Arazzo source's as a prefix). Headless: the
  caller injects `resolve`, `readSpec` and `readArazzo`, so `<rapi-flow>` (fetch) and
  `rapidoc flow run` (files or addresses, through `@rapidoc/mcp`) name a run's sources the same
  way. A source that cannot load is a `SourceLoadError` with a `kind` (`cycle`, `depth`,
  `arazzo`, `openapi`) the caller words.
- `parseWorkflowRef(ref)` [refs.js]: a step's `$sourceDescriptions.<name>.<workflowId>` as
  `{ source, workflowId }`, or null for a workflow of the same document.

## Invariants

- **No DOM, no network.** Text widths are estimated from character counts, so output is the same
  in Node and the browser and long labels are cut with `…` rather than measured.
- **OpenAPI is not dereferenced.** Only `paths.<path>.<method>.operationId`, `summary`,
  `security` and its query parameters' `allowReserved` are read (a parameter's local `$ref` to
  `#/components/parameters/` is followed), so an operation reached through a path-item `$ref` is
  not found.
- **External steps.** A step with `x-operation` has `kind: "external"`, `operation: null` and
  `external: { method, url }` (`operationRef` is the URL). Its box is dashed
  (`rf-step-external`), shows the method and the URL without `https://` (the full URL a
  tooltip) with an `external` tag (`rf-tag rf-external`), and is never clickable. A URL with
  expressions is also a binding (`in: "url"`, under "URL"), so the step it reads draws its
  `← from` line and data edge.
- **Validation is structural.** It checks required fields, that `x-operation` has a `url`
  (absolute http(s) or an expression) and an HTTP `method` and is not combined with an
  `x-security` `schemeName`, that a step parameter's
  `x-allowReserved` is a boolean, duplicate ids, exactly one of
  `operationId` / `operationPath` / `workflowId` / `x-operation` per step, the shape of `x-security` (a list;
  each entry exactly one of `schemeName` / `scheme`, with `values`; an inline scheme apiKey with
  `in` and `name`, http basic or bearer, oauth2 or openIdConnect), action types (retry only on failure),
  goto and `dependsOn` targets. Runtime expressions are checked by `expressions.js`, wherever a
  document has them: parameter values, request bodies and replacements, criteria (a `simple`
  condition and every `context`; a regex or a JSONPath query is not an expression), outputs,
  `x-security` and `x-operation`. Text that is sent as written (a payload, a credential, a
  parameter value past its start) may hold a `$` of its own: there, an unknown `$name` is
  reported only when it is close to an expression's name, as a warning. It does not check the
  `inputs` JSON Schema, a condition's operators, or the document against the specification's
  schema.
- **Edges.** The graph's `dataEdges` go from a step to a later step (or to the outputs box)
  whenever a `$steps.<id>.outputs.<name>` expression appears in the later step's `parameters` or
  `requestBody` (or a workflow output), for callers. The diagram draws none: each value line in a
  step box or the outputs box names the step it comes from (`← from <step>.<output>`).
- **API sources.** The graph's `sources` are the document's `sourceDescriptions` as written
  (`{ name, type, url }`, type defaulting to `openapi`). The first box lists them under "API
  sources" (`rf-src-type`, `rf-src-url`), with the inputs below a rule under an "Inputs" heading;
  without sources the box is the inputs under its own "Inputs" title. `showSources: false`
  (`[svg.js:renderFlowDiagram]`) leaves them out: `<rapi-flow>` lists them in its source panel,
  under the Arazzo URL, instead.
- **Step outputs.** Each step's `usedOutputs` are its outputs that a later step or the workflow
  reads. Expanded boxes end with an Outputs section listing them, the source shortened
  (`$response.body#/status` reads `response body /status`, the full expression a tooltip), and
  "+N unused" for the rest.
- **Outputs box.** The same in both views: one row per output, read as a step's value lines are:
  the output's name, then `← <step>.<output>` for a step's output (the step in the step color,
  no `from` keyword, no step column), or the source keyword and value (`input`, `const`, `expr`)
  with the `←` column blank. Rows are grouped by step, in the order each step first appears, with
  a rule between groups; outputs not taken from a step come last.
- **Arrows in rows.** The `←` before a value from a step is in the step color. The `→` after an
  action's condition is in the color of what it leads to, as the action's line or END pill:
  orange for a retry, green on success, red on failure (`rf-act-arrow rf-<kind>`).
- **Step names** (box titles, the step in `←` value lines in step boxes and the outputs box) share one
  color, `--primary` mixed toward the text color so it passes 4.5:1 on light cards; variable
  names keep the text color.
- **Linking.** Step boxes carry `data-step-id`; output rows and value lines carry
  `data-from-step`, so a caller can highlight a step with everything it feeds (`<rapi-flow>` does
  on hover, with the `rf-linked` class). With `interactive`, those rows are also `rf-jump` links
  (the outputs box's rows focusable, `role="link"`) for a caller to scroll to the step.
- **Actions.** A step's actions are its own `onSuccess` / `onFailure`, then the workflow's
  `successActions` / `failureActions` (marked `inherited`) minus any the step overrides by `name`.
  The graph also lists the workflow's actions once as `workflowActions`. Compact shows only
  the actions that draw a line (`[svg.js:lineActionSections]`); expanded lists a step's own actions and the inherited ones in one list per outcome, in merge order, each with its name in parentheses after
  what it does; inherited ones also carry an `Inherited` tag on the right (`rf-tag rf-inherited`, a light violet: `--purple` mixed with `--foreground`). A runner takes the first action whose criteria match, so every action after
  one without criteria is marked `shadowed` (it never runs). Shadowed actions are left out of the
  boxes and draw no goto line; the graph's `warnings` (`{ level, path,
  message }`, one per step and outcome) name them, for author tooling;
  `<rapi-flow>` does not show them. A `goto` with a `stepId` in the same workflow and a `retry` (into its
  own step, or its `stepId`) draw a line from their action line, in both views, a loop when a retry
  retries its own step. A goto's line reads "→ goto <step>" (the
  step in the step color) and its line is labelled with the action's name, which the box does not
  repeat; a retry's line reads "→ retry 3×, 2s apart (<name>)" and its line is labelled
  "retry 3× @ 2s". Each label's tooltip is the whole action. A dot in the line's color
  (`rf-line-start`) marks where each line leaves its box, just inside the box's left edge. Both views draw inherited actions' lines too, with their action rows. All lines between boxes have rounded corners (`roundedPath`).
  `end` and goto to a workflow draw none.
- **Details.** The graph carries more than the boxes show, for callers that render their own
  documentation: `inputDetails` (type,
  format, required, default, enum, description, from `inputs` or a `$ref` to
  `#/components/inputs/<name>`), each step's `parameters` (component references resolved, their
  `value` overriding), `requestBody`, `criteria` and `outputExprs`, and each output's `expr`.
  Each step's `bindings` are the values it sends: parameters by name, request body fields as
  `body.<path>` (objects flattened, arrays kept whole) and `x-security` values by key
  (`in: "security"`, with the entry's `scheme` label; a value written into the document reads
  `••••••`, so the diagram never shows a secret), each with a `source` (`input`, `step`,
  `expression` or `value`) and the steps it reads (`fromSteps`). Expanded boxes show at most ten.
  Input descriptions and step descriptions are tooltips (`<title>`) on their lines and boxes.
- **Next-step arrows.** A step falls through to the next one unless it has a success action of type
  `end` or `goto` without `criteria`; then no arrow is drawn into the next step, which is reached
  only through goto lines. The last step always gets an arrow into the outputs box.
- **Ids.** Marker ids are `<idPrefix>-<name>`; pages with several diagrams pass distinct prefixes.
  Steps carry `data-step-id`; with `interactive`, steps whose operation or workflow is known get
  `tabindex="0" role="button"` and the `rf-clickable` class.

## Side Effects

- None. `parseDocument` uses the `yaml` package, which is why `dist/rapidoc-flow-min.js` carries it.

## Verification

- `npm run test:unit` from the repo root; `tests/unit/arazzo-flow.test.js` covers parsing,
  validation, lookup, the graph and the SVG, using `sites/rapidoc/public/specs/petstore.arazzo.yaml`;
  `tests/unit/arazzo-expressions.test.js` covers `expressionProblems`;
  `tests/unit/flow-run-report.test.js` covers `readRunReport` and `findRecordedRun`,
  `tests/unit/arazzo-inputs.test.js` covers `coerceInput`; `tests/e2e/flow-recorded-run.test.js`
  shows a report and a HAR in `<rapi-flow>`.
- The docs page `/examples/arazzo-flow` shows `<rapi-flow>` tied to a `<rapi-doc>`.
- After editing, `npm run lint` and `npm run format-fix`.
