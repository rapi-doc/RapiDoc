# @rapidoc/mcp

## 3.0.0

### Minor Changes

- 5937ec2: `<rapi-flow animate>` now marks where a workflow starts and ends, and its controls are on the diagram. The first box shows START: press it to play the animation from the start, and it fills with green from the left as the path sets off; the buttons beside it, in the same pill, change the speed and, once it plays, pause and resume it. The dot sets off from that box, down its line into the first step. Where a path stops, the dot becomes END, green or red, on the top edge of the box it stopped at, held for two seconds before a loop restarts; a path cut short by a goto back shows an orange END, and one that leaves for another workflow shows GOTO. A workflow with no inputs gets a first box, titled "No inputs", while `animate` is on. The play, replay and speed buttons above the diagram are gone, and with them the CSS part `animation-replay`; `animation-play` and `animation-speed` are now segments of that pill, and `animation-pause` is new. The row above the diagram is gone: **Simulated** and the path's caption are plain text left of the first box (a workflow with one path has **Simulated** alone, under that box), and the view picker of `show-view-picker="true"` is three icons beside the diagram's top right corner, with or without `animate`. The CSS parts of that text are renamed, as one family: `animation` is now `animation-label` (all of it), `animation-label` is `animation-label-title` (**Simulated**), `animation-count` is `animation-label-count` and `animation-caption` is `animation-label-descr`; a rule that hid `animation-label` now hides all of it. "No recorded run to play" has a part of its own, `animation-empty`, so hiding the label leaves it in place. The animated SVG of `renderArazzoWorkflow` shows START and END too. In every diagram, an input takes one line of the first box: an enum's allowed values are in the row's tooltip, no longer on a line of their own, so a long list does not widen the boxes.

  Fixes in `<rapi-flow>`: an END pill inside a step box keeps its own color and border while the step runs and after a run; a custom `animate-speed` such as `1.25` fits its button; the end of a path ("Loops back to…") stays in the caption's tooltip after the animation ends; with reduced motion, START no longer sweeps and a running step's border no longer moves.

### Patch Changes

- f0f42be: Updated dependencies to their latest patch and minor releases: Astro 7.5.4, Hono 5.0.6, Ajv 8.21.0, marked 18.4.5, js-yaml 5.6.2, `@apidevtools/json-schema-ref-parser` 16.1.12 and `@clack/prompts` 1.9.1.

## 2.5.0

No changes in this release.

## 2.4.0

No changes in this release.

## 2.3.0

No changes in this release.

## 2.2.0

No changes in this release.

## 2.1.0

### Patch Changes

- 751411a: Tags whose names gave the same ID, or an empty one, have IDs of their own (`用户` is `tag--用户`, `C++` after `C` is `tag--c-2`), so each can be linked to and opened; every other ID is unchanged. A `<rapi-doc>` moved to another place in the page keeps its content. Links to the operations of a tag named "Overview" work in a spec with tag groups.

## 2.0.0

### Major Changes

- b4e5e15: RapiDoc 16. `sort-tags`, `sort-endpoints-by`, `sort-schemas` and `show-badges-in-nav-bar` in a portal's `rapidoc:` block are an error that says what to use instead; the options `sortTags`, `sortSchemas`, `sortEndpointsBy` and `showBadgesInNavBar` of `@rapidoc/prerender` are gone. `x-taggroups` in a spec is no longer read: use `x-tagGroups`. See [Upgrading from 1.x to 2.0](https://portal.rapidocui.com/docs/getting-started/upgrading-to-2-0/).

## 1.5.0

No changes in this release.

## 1.4.0

### Patch Changes

- 88198a9: The MCP export leaves out the operations of a tag or tag group marked `x-internal` or `x-hidden`, and operations whose mark is written as text (`x-internal: "true"`), as the page does. Before, they were exported as tools. An operation that is also in a shown tag is still exported.

## 1.3.0

### Patch Changes

- d0dac14: Updated dependencies, among them Astro 7.5, Starlight 0.43, Markdoc 0.7, Hono 5 (in the server and the mock server), marked 18.4, pdfmake 0.3.16 and the Scalar OpenAPI parser.

## 1.2.0

### Minor Changes

- 2c1c38c: `<rapi-flow>` can animate a workflow: with `animate="happy"` a dot travels the diagram and step boxes light up as they run, on a layer marked "Simulated" (nothing is sent). `animate="tour"` plays the default path, then each branch a run could take once (a retry twice: recovering, and running out), with a caption. A scenario tells one story: `animate="pay:503,200"` gives a step its status codes in turn, `animate="pay:bigOrder"` has it take one of its actions. `animate-loop`, `animate-speed`, `animate-start` and `animate-controls` set how it plays, `playAnimation()`, `pauseAnimation()` and `replayAnimation()` control it, and `animate-step`, `animate-path` and `after-animate` events follow it. It pauses off-screen, follows `prefers-reduced-motion`, and shows a pointer at the edge when the playing step is out of view, without scrolling the page. `animate="report"` replays the run of a loaded report as it happened. While it plays, each step shows a status chip (RUN, then ✓ 200, ✕ 503 or ↻ 503 for a retry), and lines are dimmed until the dot has travelled them. The row above the diagram shows a short label for what plays (Happy path, Retry · recovers, Goto · pickAnother), with play, pause, replay and a speed button (1×, 1.5×, 0.5×); selecting a step pauses it, and Play goes on. A new `view="minimal"` shows only each step's name, method and path, in smaller boxes. `renderArazzoWorkflow` of `@rapidoc/prerender` takes `animate` too, and writes an SVG that plays the workflow by itself, with CSS keyframes and no script, for READMEs and docs. The portal's `{% workflow %}` tag takes `view="minimal"` too.

## 1.1.3

No changes in this release.

## 1.1.2

No changes in this release.

## 1.1.1

No changes in this release.

## 1.1.0

### Minor Changes

- 6ced30f: Arazzo validation covers the rules the specification states in its text: a parameter repeated by name and `in`, a `reference` that does not resolve, an unqualified `operationId` with more than one source description, an `operationPath` or `channelPath` that is not a source and a JSON pointer, a `requestBody` on a step that calls a workflow, a `dependsOn` naming a step that does not exist, `in` on an action's parameter, a `jsonpath` condition that is a comparison instead of a query, and `action`, `correlationId` and `$message` on a step that is not an AsyncAPI step. `rapidoc validate` also checks an AsyncAPI step's `operationId` and `action` against its AsyncAPI document. Fixed: `$workflows.<id>.steps.<stepId>` (Arazzo 1.1) was reported as an error; a criterion `type` object in a 1.0 document and a non-string replacement `value` in a 1.1 document were called invalid; and an invalid Arazzo 1.1 step listed errors of step kinds it was not written as.
- a091af7: Arazzo documents are checked for mistakes in their runtime expressions. `rapidoc validate checkout.arazzo.yaml` validates one Arazzo file: the document against the specification's schema for Arazzo 1.0 or 1.1 (unknown and missing fields, types, allowed values; a 1.0 document is told which of its fields are Arazzo 1.1), its structure, each expression's syntax (`$steps.placeOrder.output.id` for `.outputs.`, `$statuscode`), the steps, outputs, inputs, workflows, source descriptions and components the expressions name, and each step's `operationId` or `operationPath` against its OpenAPI document, with file, line, column and a "did you mean" for a near miss, also as `--format json` or `sarif`. `rapidoc flow run` makes the same checks first: a workflow with such a mistake does not run (exit code 3) instead of running with empty values. `<rapi-flow>` and the portal build report them too, since `validateArazzo` of `@rapidoc/mcp` now includes them; it also exports `resolveOperation` and `parseWorkflowRef`. A step with `channelPath` (an AsyncAPI step of Arazzo 1.1) is a valid step that the runner reports as not supported.
- f528a0c: RapiFlow runs workflows of other Arazzo files: a step that calls `$sourceDescriptions.<name>.<workflowId>`, where `<name>` is a `type: arazzo` source, runs that workflow as a call within one file does, in `rapidoc flow run`, in `<rapi-flow>` and in exported MCP servers. The other file is loaded with its own OpenAPI sources (the same file as one already loaded shares its name and server) and its own Arazzo sources, up to 16 deep; a loop is reported. Its workflows run only when called. The diagram labels the step with the file and the workflow, and clicking it opens that file at that workflow, with a **Back to** button. `report.html` holds the called files too. A recorded run lists a calling step right after its own steps, also when it ended in the millisecond the next step started.
- 2fc8783: `rapidoc flow run` writes its report (`--json-output`) as CTRF, the open Common Test Report Format, so tools that read CTRF show a run; RapiDoc's own fields (attempts, requests, responses) are under `extra["rapidoc.flow"]`. It also writes JUnit XML (`--junit-output`) and a HAR file of every request and response (`--har-output`), or all outputs into one folder (`--output-dir`); in GitHub Actions it annotates the failed step's line in the Arazzo file and writes a job summary. New `beforeRequest` and `afterResponse` hooks change each request of a workflow run (sign it, say) and read each response, with one module for `rapidoc flow run --hooks` and `<rapi-flow>`'s new `hooks` property; `<rapi-flow>` also fires `before-step` and `step-end` events.
- b52cec3: RapiFlow runs `regex` and `jsonpath` success criteria (RFC 9535 queries), steps that call another workflow of the same document (`$outputs`, `$workflows.<id>.outputs`), and an `authenticate` hook that supplies a security scheme's credentials, asked once per run and again after a 401; `<rapi-flow>`'s `hooks` property takes it too. `rapidoc flow run` checks each response against the step's OpenAPI operation (status code, content type, required headers, schema), with `--severity` and `--allow-additional-properties`; adds `--fill-requests`, `--coverage`, mTLS with `--client-cert`, `--client-key` and `--ca-cert`, and Redocly Respect's `--max-fetch-timeout` and `--execution-timeout` as other names for the timeouts.
- 6f8833f: Failures say what was expected and what came back: a server that can't be reached says why ("connection refused", "host not found"), a schema mismatch gives each value found and what the schema expects, a step without criteria, the status, content type and header checks, a path parameter with no value (traced to the step's expression), a called workflow and missing inputs (with the `--input` to pass) are worded the same way. A failed success criterion now says what the step found: "expected $statusCode == 200, got HTTP 503", "expected $response.body#/status == 'approved', got 'placed'", in every output of `rapidoc flow run`, in `<rapi-flow>`'s run panel and in an exported MCP server's errors. RapiFlow shows recorded runs. `<rapi-flow report-url="report.json">` (or `run.har`, or `showReport()`) draws a `rapidoc flow run` result on the diagram, each step passed, failed or not reached with its number of attempts, and lists every attempt's request and response as the Recorded run; Run live switches to running in the page and Show recorded run switches back. The Live run panel says where the run's requests will go. Each log entry shows how long it took, and Expand all / Collapse all opens or closes every entry. The workflow dropdown is labelled Workflow. With a report, the workflow picker marks each workflow passed, failed or not run; `workflow-list="side"` lists the workflows, numbered, in a column beside the diagram (the dropdown where the element is narrow), and picking one fires `workflow-change`; `workflow-list="none"` leaves the choice to the page. `allow-report-drop="true"` takes a dropped report file. `rapidoc flow run --output-dir` also writes `report.html` (or `--html-output <file>`): one self-contained page, the "RapiFlow report", with a card per workflow (grouped by Arazzo file when the run has several) in a column beside `<rapi-flow>`, which shows the chosen one's run, expanded. Arazzo diagrams take step notes (`stepBadges`) and style `rf-passed`, `rf-failed` and `rf-skipped` steps.

### Patch Changes

- 9c6619c: RapiFlow fixes after a review of `rapidoc flow run`. The run: a `--server` name that is no source of the files run is an error (exit 2), and an `--input` no workflow declares is a warning; two files that give different APIs the same source name each keep their own server, coverage and HAR entries (the second is `<file>_<name>`); the schema check no longer fails valid bodies of `oneOf`/`anyOf`/`allOf` schemas, and says when a schema can't be read; secrets are also masked where a URL, a form body or JSON writes them encoded; with `--client-cert`, a redirect to another origin gets no `Authorization` or `Cookie` header; `--har-output` without `--json-output` is written where asked; a step that reads `$workflows.<id>` of a workflow that has not run fails and says so, instead of sending an empty value; a hook that stops a called workflow stops the calling one; a timeout while a response body arrives is worded as a timeout; `RAPIDOC_FLOW_VERBOSE` and `RAPIDOC_FLOW_SECRETS_MASKING` are read; timeouts over 2,147,483,647 ms are refused. The reports: JUnit gives a failed workflow with no failed step a failure of its own, and its failure `type` is the check that failed; the terminal's `passed N steps` counts steps, not attempts. `<rapi-flow>`: a report that is removed or can't be read clears the recorded run; a report of another Arazzo file, a browser's HAR or another tool's CTRF is said to be that; a HAR shows a 401 re-send as one attempt and marks calling steps; an input that is not a value of its type is sent as typed, as the CLI sends it. `rapidoc mock --har` leaves out responses with a status that can't be played back. `@rapidoc/mcp` adds `loadOpenApiSources`, `loadArazzoSources`, `createSourceRegistry`, `SourceLoadError`, `coerceInput` and `pickStatusCode`, a `failure` object on a failed workflow result and `failedBy` on step events. A step of a workflow called from another Arazzo file now has its `operationId` in the reports, gets its `x-mock-server-status-code` with `--mock`, and is annotated on the line of the step that called it.

  Generated MCP servers word failures differently for the model that reads them: a request that could not be sent reads `could not reach <host>: <reason>` (was `Request failed: …`), a workflow's missing inputs read `missing inputs a, b` (was `Missing input a, b`), and a step without success criteria that gets an error status reads `expected a 2xx status (the step has no success criteria), got HTTP <status>`. A prompt or test that matches the old sentences needs the new ones.

## 1.0.0

### Major Changes

- aa3c878: RapiDoc and its family, in sync: RapiDoc Portal and the RapiDoc CLI (with the server, the mock, the prerenderer, the MCP builder and `create-rapidoc`), the integration contract (`@rapidoc/embed`) and RapiDoc for Hono, Express and Fastify were reviewed end to end together with `rapidoc` 15 and are 1.0.0, a new start for the family. The same names for the same things, one sidebar from `<rapi-doc>` to the portal, and safer defaults everywhere; names that were wrong or unclear were corrected once, with no old spellings kept: the portal site's "Upgrading from 0.2 to 1.0" page lists every change. From here they follow semver: a breaking change to the config, the CLI, the integration contract or an integration's options comes only in a new major version.

### Patch Changes

- aa3c878: `rapidoc/flow` (`<rapi-flow>`) is 41 KB smaller (283 KB to 242 KB minified, 89 KB to 76 KB gzipped): Arazzo documents are now read with `js-yaml`, half the size of `yaml`. Values are read the same way (YAML 1.2, merge keys, no dates); a tag the reader does not know keeps its plain value, and stray control characters are dropped. `@rapidoc/mcp` depends on `js-yaml` in place of `yaml`, and `@rapidoc/prerender` on both. OpenAPI specs are read as before. In `rapidoc-min.js`, the syntax highlighter no longer carries grammars for Astro, Svelte, Vue, Objective-C, Perl, R and TOML. The first three are drawn as HTML and Objective-C as C; Perl, R and TOML code shows as plain text.
- aa3c878: MCP servers read their settings from `MCP_` variables only, the same in an exported server, `rapidoc mcp serve` and the `/mcp` endpoint of `rapidoc serve`: a security scheme's credential is `MCP_AUTH_<SCHEME>` (`MCP_AUTH_<SCHEME>_USERNAME` and `MCP_AUTH_<SCHEME>_PASSWORD` for HTTP Basic), the base URL is `MCP_BASE_URL` (`MCP_BASE_URL_<SOURCE>` each when a server has several APIs) and the host allow-list is `MCP_EXTERNAL_HOSTS`. The old names (`<SCHEME>`, `API_KEY`, `API_BASE_URL`, `EXTERNAL_HOSTS`) are no longer read, so a scheme called `token` or `path` can no longer send `$TOKEN` or `$PATH` to an API, and two schemes that would share a variable stop the export with a message. Tool names are now always valid and stable: at most 64 characters, never empty for a non-Latin `operationId`, and a name two operations share ends in a short hash of the operation instead of `_2`, so reordering the spec renames nothing. Every operation is a tool with all its parameters; a `GET` becomes an MCP resource as well only with `x-mcp-resource: true`, no longer because of its path. Swagger 2.0 specs get HTTP Basic for `type: basic` and a form body for `formData` parameters. A spec with a relative server URL or none is resolved against the address it was loaded from; read from a file, the manifest has no base URL, `rapidoc mcp export` and `rapidoc mcp serve` say that one is required, and a tool call without one fails with that message instead of calling `http://localhost`. The runtime refuses a manifest version it does not know, `<rapi-doc>`'s `mcp` attribute shows the export button for `true` only, and `@rapidoc/mcp` no longer exports `parseMcpEnabled`.

## 0.2.6

No changes in this release.

## 0.2.5

No changes in this release.

## 0.2.4

### Patch Changes

- a84c379: `mock-server-status-code` takes the strategy in front of the codes (`random:200, 500`, `cycle:503, 503, 200`), also per operation in its JSON map, and a list without a prefix is now used in turn (`cycle`) instead of always answering its first code; each operation's cycle starts again when the codes change. `mock-server-status-strategy` (now defaulting to `cycle`) and its `first` value are deprecated. In RapiFlow, an Arazzo step's `x-mock-server-status-code` prefills its Mock Response Status field, each field takes the same prefix, and the separate "in turn / at random" select is gone.

## 0.2.3

No changes in this release.

## 0.2.2

No changes in this release.

## 0.2.1

### Patch Changes

- 69f5544: Workflow runs and MCP tools honor `allowReserved` on OpenAPI query parameters, and `<rapi-flow>` supports the `x-allowReserved` extension of Arazzo (as Redocly Respect defines it) on a step's query parameter: reserved characters such as `:` and `/` in the value are sent unencoded (all but `#`).
- 69f5544: `<rapi-flow>` supports the `x-operation` extension of Arazzo (as Redocly Respect defines it): a step that calls a URL outside the workflow's API sources, written out or taken from an input or an earlier step's response. The diagram draws it dashed with an "external" tag; runs and MCP exports call it. In an exported MCP server, a URL computed at run time goes only to a host the workflow names, unless `EXTERNAL_HOSTS` (or the runtime's `externalHosts` option) allows more.
- 69f5544: `<rapi-flow>` supports the `x-security` extension of Arazzo (as Redocly Respect defines it): credentials on a workflow or a step, naming a scheme of the OpenAPI source or defining one inline (API key, HTTP Basic, bearer), with values from inputs or earlier steps. Runs and MCP exports send them; the diagram lists them under Security without showing secrets; inputs with `format: password` get a password field and are masked in the run log.
- 69f5544: `rapidoc mcp serve` and `rapidoc serve` read `EXTERNAL_HOSTS`, as the exported MCP server does: the hosts, comma-separated (`*` for any), that a workflow step's `x-operation` URL computed at run time may call besides those the workflow names. `@rapidoc/mcp` exports `externalHostsFromEnv`.
- d6837bc: MCP export: safer defaults and a host configuration that works as copied.

  - The host configuration file in the export is now `mcp.json` (was `claude_desktop_config.json`): the same `mcpServers` entry, under a name that is not tied to one app.
  - `mcp.json` gives `server.ts` an absolute path (a placeholder to replace in the browser export; the real path from `rapidoc mcp export`). A host starts the server from its own directory, so the relative path was not found.
  - `POST` tools no longer carry `destructiveHint: false`: the hint is left out, so hosts assume the tool may be destructive and can ask first.
  - `API_KEY` is a fallback only when the API has one security scheme. With several, each scheme needs its own variable, so one key is never sent as every scheme's credential.
  - A path argument of `.` or `..` is rejected, since URL parsing would resolve it to another path.
  - A server name that already ends in `-mcp` downloads as `<name>.zip`, not `<name>-mcp.zip` twice over (`my-api-mcp-mcp.zip`).
  - `/status` is no longer treated as reference data, and `x-mcp-resource: true | false` on an operation decides whether it is a resource or a tool.

## 0.2.0

### Patch Changes

- 3777ceb: `<rapi-flow>`: a step's values are grouped under Path params, Query params, Header params, Cookie params and Request body (with its content type) headings, body fields without the `body.` prefix, and a value from an earlier step reads `← from <step>.<output>`; gotos and retries draw lines from their action line (a goto's labelled with its name, a retry's with "retry 3× @ 2s", looping back into its step); an end action is an END pill, red on failure and green on success; the outputs box reads `<output> ← <step>.<output>` like a step's values, without the From step column; actions a step inherits from the workflow are tagged "Inherited" in violet, and the compact view draws their goto and retry lines too, a retry loop around the height of its step; neither view draws lines for values passed between steps any more (each value names its step), the compact view lists each step's values under the same headings as the expanded view, lines have rounded corners, and the On success / On failure headings say when they apply ("if all checks pass", "if any check fails"), and a step with no failure action shows the default, an outlined END pill marked "(default)". The diagram has no legend any more (next-step arrows are green like gotos on success, gotos on failure red, retries orange, and every goto or retry line is labelled), which also fixes the portal's `{% workflow %}` tag failing the build on a workflow with a retry; a literal value reads `const`, as Arazzo calls it. An action's `→` is in the color of what it leads to (orange retry, green on success, red on failure), and the `←` before a value from a step in the step color. A workflow run in `<rapi-flow>` has a Stop button and stops after 50 steps, saying which goto it kept going round; the MCP workflow runtime takes `maxStepRuns` and an AbortSignal (`signal`) for the same. The run log starts with the inputs the run was given, its entries show a bordered + / − to unfold and fold them, and the Mock Response Status section says how to use it and starts folded. A colored dot on the step box marks where each goto or retry line leaves it. In `<rapi-doc>`, the menu button of narrow layouts is a smaller button with a drawn icon that turns into an × while the menu is open, and the open menu casts a shadow over the content. While `mock-server="true"`, `<rapi-doc>`'s button reads "TRY (Mock)", and `<rapi-flow>`'s reads "Run workflow (Mock) →" while its tied `<rapi-doc>` mocks; the run button ends in → instead of starting with ▶. `<rapi-flow>` has a new `server-is-mock` attribute for runs against a mock server (`rapidoc mock`, Prism); Mock Response Status shows only when a mock answers, the tied `<rapi-doc>`'s or that server. `<rapi-flow>`'s header puts the workflow picker (or id) and the view switch on one row, above the summary and description. `<rapi-doc>`'s `show-side-nav` takes `floating`: the menu button and slide-over menu at every width, so the content takes the whole width. A `<rapi-flow>` diagram shrinks to fit a narrow pane only down to 85%, then scrolls, so its text stays readable; `renderArazzoWorkflow` takes `minScale` for the same. `<rapi-flow>` has a new `allow-arazzo-url-load` attribute: a box to load any Arazzo document by URL, with a tied `<rapi-doc>` loading its first OpenAPI source. A URL that fails to load keeps the current document and `<rapi-doc>`, with the error under the box; without the box, the document's URL shows as text above the diagram. `<rapi-flow>` has `mcp` and `mcp-server-name` attributes and an Export MCP Server button: an MCP server with one tool per workflow, across every API source of the Arazzo document, and no tool per operation (`generateMcpServer()` / `downloadMcpServer()` from code). `<rapi-doc>`'s `downloadMcpServer({ includeOperations: false })` names its file `<server-name>-workflows-mcp.zip`. The Arazzo URL box, and `<rapi-doc>`'s spec URL and filter boxes in its header, no longer show the browser's autocomplete history, and keep their colors when a browser autofills them. The MCP workflow runtime fills in inputs the caller left out from their `default`, as the run form does. The diagram's first box lists the document's API sources (`sourceDescriptions`: name, type, URL) above the inputs, and the flow graph has them as `sources`. `renderFlowDiagram` takes `stepClasses` to add classes to step boxes by step id. The diagram and the MCP workflow compiler read criteria and actions with the same code, so they agree on which actions apply. The run panel's buttons, inputs and selects use `<rapi-doc>`'s control styles (`.btn` sizes and variants), and compact step boxes are at least as wide as expanded ones. A `<rapi-doc>` or `<rapi-doc-mini>` with no spec (no `spec-url`, nothing loading) shows a hint after a moment (`Set spec-url, or call loadSpec()`, part `no-spec`) instead of a blank.

## 0.1.7

No changes in this release.

## 0.1.6

No changes in this release.

## 0.1.5

No changes in this release.

## 0.1.4

No changes in this release.

## 0.1.3

No changes in this release.

## 0.1.2

No changes in this release.
