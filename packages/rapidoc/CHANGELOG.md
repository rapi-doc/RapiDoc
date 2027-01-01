# rapidoc

## 16.3.0

### Minor Changes

- 9af86fe: A code sample (`x-codeSamples`) of more than 20 lines shows its first 15, with "Show more" under it, so the request and response are not far down the page. Copy still copies all of it. In focused mode, the code samples of each operation start with the first language. The "Code samples" heading has more space above it.
- 5937ec2: `<rapi-flow animate>` now marks where a workflow starts and ends, and its controls are on the diagram. The first box shows START: press it to play the animation from the start, and it fills with green from the left as the path sets off; the buttons beside it, in the same pill, change the speed and, once it plays, pause and resume it. The dot sets off from that box, down its line into the first step. Where a path stops, the dot becomes END, green or red, on the top edge of the box it stopped at, held for two seconds before a loop restarts; a path cut short by a goto back shows an orange END, and one that leaves for another workflow shows GOTO. A workflow with no inputs gets a first box, titled "No inputs", while `animate` is on. The play, replay and speed buttons above the diagram are gone, and with them the CSS part `animation-replay`; `animation-play` and `animation-speed` are now segments of that pill, and `animation-pause` is new. The row above the diagram is gone: **Simulated** and the path's caption are plain text left of the first box (a workflow with one path has **Simulated** alone, under that box), and the view picker of `show-view-picker="true"` is three icons beside the diagram's top right corner, with or without `animate`. The CSS parts of that text are renamed, as one family: `animation` is now `animation-label` (all of it), `animation-label` is `animation-label-title` (**Simulated**), `animation-count` is `animation-label-count` and `animation-caption` is `animation-label-descr`; a rule that hid `animation-label` now hides all of it. "No recorded run to play" has a part of its own, `animation-empty`, so hiding the label leaves it in place. The animated SVG of `renderArazzoWorkflow` shows START and END too. In every diagram, an input takes one line of the first box: an enum's allowed values are in the row's tooltip, no longer on a line of their own, so a long list does not widen the boxes.

  Fixes in `<rapi-flow>`: an END pill inside a step box keeps its own color and border while the step runs and after a run; a custom `animate-speed` such as `1.25` fits its button; the end of a path ("Loops back to…") stays in the caption's tooltip after the animation ends; with reduced motion, START no longer sweeps and a running step's border no longer moves.

- 7a0282c: RapiDoc in other languages: `language="de"` on `<rapi-doc>` and `<rapi-doc-mini>` shows RapiDoc's own texts in German. Also Arabic (`ar`, laid out from right to left), Spanish (`es`), French (`fr`), Japanese (`ja`), Portuguese (`pt`), Russian (`ru`) and Chinese (`zh`); the default is English. `labels='{"overview": "Start"}'` replaces single texts; `lang/en.json` has them all, to translate into a language of your own. The languages are files of their own (`lang/de.js`, next to `rapidoc-min.js`), loaded only when used: if you host `rapidoc-min.js` yourself, copy the `lang` folder too. `@rapidoc/prerender` takes the same two options and writes the HTML in that language. RapiPdf only changes inside.
- cc9a99e: With `render-style="tag"`, the previous and next links at the end of a page are one bar: a quiet "Previous" button and the next page as a card, the same bar RapiDoc Portal draws under its guides. The card's title has a new part, `tag-pagination-title`. In a portal, the bar on API pages has the guides' corners and text sizes.
- 89c743f: A response example taller than `--resp-area-height` (400px by default) is cut there, with "Show more" under it. Folding a part of the example so that it fits takes the button away. It works in browsers with scroll-state container queries, such as Chrome and Edge; the others show the whole example, as before.
- 8019bcb: `show-tag-list` has a new value, `auto`: the list for up to 15 tags and whenever tags are nested, chips for more. With `chips`, nested tags are now a card for each tag of the first level, with its name, the first line of its description and the tags below it as chips (parts `tag-card` and `tag-card-title`), in place of indented rows of chips. A chip is one line: a long name is cut, and the whole name is in its tooltip.

### Patch Changes

- 4db4ad0: Clicking an allowed value of an array parameter or form field adds it to the list. Before, it replaced the values already there. An example still replaces the whole list.
- facd0b0: The Authentication item of the sidebar has a new key icon, in the style of the Phosphor icons.
- 3db89c0: With `render-style="focused"`, text typed in a request body, or a file chosen for it, no longer stays when you go to another operation, where Try could send it. In a form, object and list fields keep what you typed when you switch between its `EXAMPLE` and `SCHEMA` tabs.
- b6256bd: GET, POST and DELETE are a little brighter in the light color scheme (`#336dec`, `#048560`, `#dc2626`), still 4.5:1 or more on white.
- b6f3a37: `CLEAR ALL API KEYS` and `REMOVE` also empty the fields the keys were typed in. A key set by the page with `setApiKey()` now shows in its field, also after someone has typed there.
- f0f42be: Updated dependencies to their latest patch and minor releases: Astro 7.5.4, Hono 5.0.6, Ajv 8.21.0, marked 18.4.5, js-yaml 5.6.2, `@apidevtools/json-schema-ref-parser` 16.1.12 and `@clack/prompts` 1.9.1.
- 7df0443: `fill-request-fields-with-example="false"` leaves every field of a form body empty: lists on the page, and all form fields in the Try dialog, still started with their examples, and were sent. `x-fill-example: no` now also works on a property of a form body, and in the Try dialog.
- 0817ea7: In `<rapi-flow animate>` and the animated SVG, a path that an `end` action stops early with a pass shows END on the step it stopped at, where it jumped to the outputs, and the outputs stay unlit. The same goes for GOTO, when a path that passed leaves for another workflow.
- 57783e9: The `example` of a request or response body is shown as it is in the spec. Before, a JSON object was replaced by generated values, and text, XML, streams and lists were shown inside `{ "Example": { "value": … } }`. `examples` was not affected. The in-browser mock also uses an `example` that is a list or a single item for a stream described with `itemSchema`.
- 1155abb: The colors of the methods are easier to read and to tell apart. In dark color schemes, `GET`, `DELETE`, `QUERY` and `TRACE` are lighter. In light ones, `DELETE` is a brighter red, `PUT` is ochre, no longer close to that red, and `HEAD` is a darker brown. In RapiDoc Portal's search, the method badges have light colors in light mode.
- 2e23bd1: YAML specs are read with js-yaml, also by the spec parser inside the bundles. `rapidoc-min.js` is about 16 KB smaller (gzip) and reads a large YAML spec several times faster; `@rapidoc/prerender` no longer depends on `yaml`. Specs read to the same data. The message for a spec with invalid YAML is js-yaml's, with the line and column and the lines around the mistake.
- 35f23de: In a schema more than ten levels deep, each further level is indented by a quarter of a step, in the table and the tree style: a schema 40 levels deep keeps room for its field names and descriptions.
- 35f23de: The table style of a schema keeps 40% of its width for descriptions. In a deeply nested schema the field names took the whole width, so the Description column was missing, and with multiline descriptions the rows were tall and empty. A row with its description open also shows a long field name in full, on several lines, instead of cutting it. A click on a field name that is cut opens its row, also when the description fits on one line, in the table and the tree style.
- 63cd610: Markdown headings in the sidebar are no longer underlined on hover, like its other items; an item with keyboard focus shows only its outline.
- 871bb40: A sidebar bound with `bindNavBar` jumps to the current item when it is out of view, where it used to glide there, and marks the operation a pre-rendered page opens at, where the tag stayed marked. `@rapidoc/prerender` has a new function, `getNavStateScript(key)`: an inline script for sites with a page per tag that gives the sidebar back as the reader left it on the page before, with tags open or closed as they were and the list where it was, for each API. A portal's API sidebar uses it, so the item you click does not move when the click loads another tag's page, and an API's tab goes back to the operation you last had open there (the tab of the API you are in goes to its first page).
- 85845e0: An example written as an object is shown and sent as XML for an XML body, with the element names, attributes and lists its schema describes; it was JSON. Special characters such as `&` are escaped in XML examples. In the Try dialog, a list in a `multipart/form-data` body starts with its example and is sent value by value, and a stream such as JSON Lines is sent with one item per line.
- 42be9b8: With `render-style="view"`, a page opened with a link to an operation by its method and path (`#get-/users`, `#get-users`, also encoded as `#get-%2Fusers`) scrolls to the operation and opens it, as in the other styles.
- de1d80c: Generated XML examples show a property with `xml: { attribute: true }` as an attribute of its element (`<book id="0">`), also in lists.

## 16.2.0

### Minor Changes

- 741d0de: `schema-style="table"` and the parameter lists have a new look, to sit on the page like the schema tree: no box or background. The table has a small header, types in the code font, and lines that show the levels; the line of a field's children stands out when you point at the field. The options of a `oneOf` or `anyOf` line up with their field. Form fields, response headers and server variables look like the parameters. The star of a required field is always right after its name. In the tree, a nullable array on one line reads `[string]┃null`, in the order of `string┃null`.
- 310e4d0: The list of tags on the first page (`show-tag-list="list"`) has one line for each tag: its name, its description after it, and its number of operations. What does not fit ends with "…", the description before the name, and the icon beside the title shows it in full, as before. A tag without operations looks like the others, and pointing at a tag makes the line of the tags below it stand out. With `show-tag-list="chips"` too, a tag without operations has the shape of the others, in place of a heading, and pointing at it makes the line of its tags stand out.

### Patch Changes

- 025465c: The star of a required parameter is after its name (`status*`), like in form fields and schemas.

## 16.1.0

### Minor Changes

- 43dfced: `show-tag-list` and `show-tag-operations` now take the same values: `list`, `count`, `chips` and `false`. Their defaults stay as they were. `show-tag-list="count"` shows one line at the end of the first page, such as "80 tags · 644 operations", in place of the list of tags. `chips`, new for both, fills the width with small links: each tag with its number of operations, or each operation with its method. `show-tag-list="true"`, the old name of `list`, still works.

## 16.0.2

### Patch Changes

- c59af6f: `filter-operations` now applies to webhooks too: an element that names some operations, such as `GET /pet/{petId}` or `/pet/**`, no longer lists every webhook of the spec below them. Select a webhook by its name, operationId, tag or badge; `/**` still stands for everything, webhooks included.

## 16.0.1

### Patch Changes

- 0c2aceb: A pre-rendered `<rapi-doc>` keeps the reader's place when the element takes it over, also with `auto-height`, where the page scrolls.
- 751411a: Tags whose names gave the same ID, or an empty one, have IDs of their own (`用户` is `tag--用户`, `C++` after `C` is `tag--c-2`), so each can be linked to and opened; every other ID is unchanged. A `<rapi-doc>` moved to another place in the page keeps its content. Links to the operations of a tag named "Overview" work in a spec with tag groups.

## 16.0.0

### Major Changes

- b4e5e15: The sorting attributes are removed: `sort-tags`, `sort-endpoints-by` and `sort-schemas`. Tags, operations and schemas have the order of the spec, as they did without them, and `filter-operations` can give operations and tags another order (`filter-operations="tag:orders /**"`). `show-badges-in-nav-bar` is removed too: hide the dots with `rapi-doc::part(nav-badge-dot) { display: none; }`. Spec extensions have one spelling: `x-tagGroups` or `x-tag-groups` (not `x-taggroups`), `x-tag-expanded` (not `x-tagExpanded`, `x-expanded` or `expanded`), and `name` or `x-displayName` on a tag group (not `displayName`); `x-additionalPropertiesName` is no longer read. See the [v15 to v16 guide](https://rapidocui.com/docs/rapidoc/migration/v15-to-v16/).

## 15.6.0

### Minor Changes

- 4cd93c6: Large APIs open faster in a portal: each tag's page has only its part of the spec, with the schemas it uses, instead of loading the whole spec. A tag of GitHub's API (an 8.6 MB spec) shows in about 0.2 seconds instead of 1.2. It is on for spec files over 1 MB; `apis[].splitByTag: true` or `false` decides for one API. With it, moving to another tag loads that tag's page, and the built site is larger.

### Patch Changes

- 017f8dd: The attribute reference and types say which attributes RapiDoc 16 removes: `sort-tags`, `sort-endpoints-by`, `sort-schemas` and `show-badges-in-nav-bar`. They also give the right default of `sort-endpoints-by`: without it, operations have the order of the spec, not the order of their paths.

## 15.5.0

### Minor Changes

- c147766: `bindNavBar` with `render-style="tag"` or `"focused"`: the element's own links (previous, next, tag lists) have the addresses of the connected sidebar, so they work in a new tab, and following one adds a history entry, so Back returns. A short `#operation` of an operation in two tags opens it in the tag of the address.

  `getNavBarHtml` with `routingMode: "tag-pages"`: operations without a tag link to a page of their own, `<basePath>/general`. Before, they linked to `<basePath>`, so a site that writes a page per tag has to add that one.

- d1e138b: `generate-missing-tags` skips a version or `api` at the start of a path: `/v1/customers/{id}` goes under `customers`, not `v1`. An API whose paths all start with `/v1` gets a tag for each resource. If you use the option with such paths, links to the old tag (`#tag--v1`, or `/apis/<id>/v1` in a portal) no longer lead to one.

  It also takes a list of other path parts to skip: with `generate-missing-tags="rest, 3"`, `/rest/api/3/issue` goes under `issue`. Before, any value but `true` turned the option off; now only `false` or an empty value does.

  The types and the JSON Schema of the attributes accept such a list, and the terms `allow-try` takes (`!deprecated`). They allowed only `true` and `false`.

- b6c47bb: New `render-style="tag"`: one tag at a time, with its description and then all its operations on one page. The sidebar, links, and previous and next links at the end go to another tag, and Back returns to the one before. Only one tag is rendered, so large specs show much sooner than with `read`. Every tag with operations has a page, also in nested tags.

  The overview, API servers and authentication are on one page, also in `render-style="focused"`, which showed each on a page of its own. Their sidebar links and addresses (`#overview`, `#servers`, `#auth`) work as before and scroll to the section. In both styles a list of the tags follows, with links to them and every level of nested tags. It has one line of each description, and, when one has more, an icon beside its title shows them in full; `show-tag-list="false"` hides it.

  `show-tag-operations` sets what a tag's page shows below its description, in both styles: `count` (default), `list` or `false`. A small link at the top goes to the previous page, in `focused` to the previous operation or tag. New CSS parts: `section-tag-list`, `section-tag-list-title`, `tag-list-toggle`, `section-tag-operations`, `section-tag-parents`, `section-tag-pagination`, `tag-pagination-top`, `tag-pagination-previous` and `tag-pagination-next`. `renderRapiDoc` in `@rapidoc/prerender` takes `renderStyle: "tag"`, `showTagOperations` and `showTagList`.

### Patch Changes

- 88198a9: The MCP export leaves out the operations of a tag or tag group marked `x-internal` or `x-hidden`, and operations whose mark is written as text (`x-internal: "true"`), as the page does. Before, they were exported as tools. An operation that is also in a shown tag is still exported.
- b6c47bb: The sidebar no longer jumps back to its top while you scroll through the first operations of a tag: the current item stays in view. This also happened in `render-style="read"`.

  Changing `render-style` at runtime keeps the reader's place: the same operation or tag is shown in the new style. Before, `read` could go back to the overview, and `focused` always opened its first page.

- bc11e01: Operations marked `x-internal` or `x-hidden` are now left out of the page too, in every render style and in the advanced search. Before, only the sidebar and the MCP export left them out. `<rapi-doc-mini>` still shows one that its page names.

  Other fixes:

  - An operation in two tags has a link of its own in each: the first keeps its ID, the others start with their tag (`users--list-orders`). Before, both had the same ID, and a click in the second tag went to the first.
  - When a change of `filter-operations` removes the operation on screen, the page goes to that operation's tag, or to the start, and the address no longer keeps the old link.
  - `render-style="focused"` shows the `tag--{tag-name}` slot.
  - With a sidebar connected by `bindNavBar`, Back and Forward also follow links to a tag's page, which have no `#`.

## 15.4.0

### Minor Changes

- d26d14a: New `<rapi-flow>` attribute `show-info`: `false` hides the workflow's title and description above the diagram, for a page that has its own heading. The workflow picker stays; with `workflow-picker="none"` as well, and no other control above the diagram, nothing is left there.
- d1e20c3: New CSS part `try-info` on `<rapi-doc>` and `<rapi-doc-mini>`: the API Server and Authentication lines beside the TRY button, for example to hide them where only mock responses are used: `rapi-doc::part(try-info) { display: none; }`.

### Patch Changes

- d1e20c3: `auto-height="false"` on `<rapi-doc>` is off, as when the attribute is not set. It was treated as on: the element's content ran past its height instead of scrolling inside.
- d0dac14: Updated dependencies, among them Astro 7.5, Starlight 0.43, Markdoc 0.7, Hono 5 (in the server and the mock server), marked 18.4, pdfmake 0.3.16 and the Scalar OpenAPI parser.
- 3009438: New CSS variable `--endpoint-body-left-border-width` (default `5px`) sets the width of the method-colored stripe on the left of each operation in view mode and in `<rapi-doc-mini>`, from `1px` to `5px`: `rapi-doc-mini { --endpoint-body-left-border-width: 2px; }`.
- 5c1c4be: `<rapi-flow>` no longer throws when `animate` or `animate-loop` is removed from it: a removed `animate` stops the animation and a removed `animate-loop` plays it once, as when they were never set.
- 5bf7c71: In `render-style="focused"`, the heading above an operation shows its tag's display name (`x-displayName`, else the OpenAPI 3.2 `summary`, else `name`), as the navigation does, not the tag's `name`.
- 21bf14a: `<rapi-doc-mini>` rounds its own background with the same radius as its card, so no square corners of its background show outside the card on a page of another color.
- bc4baae: `<rapi-doc-mini>` no longer leaves a 16px strip of its background under the last expanded operation. Operations in a list keep their spacing.
- b05d74d: `<rapi-doc>` and `<rapi-doc-mini>` no longer list the `response-area-height` attribute, which has had no effect since 12.1.1. Set the height of the Try response box with the CSS variable `--resp-area-height` (default `400px`).

## 15.3.0

### Minor Changes

- 2c1c38c: `<rapi-flow>` can animate a workflow: with `animate="happy"` a dot travels the diagram and step boxes light up as they run, on a layer marked "Simulated" (nothing is sent). `animate="tour"` plays the default path, then each branch a run could take once (a retry twice: recovering, and running out), with a caption. A scenario tells one story: `animate="pay:503,200"` gives a step its status codes in turn, `animate="pay:bigOrder"` has it take one of its actions. `animate-loop`, `animate-speed`, `animate-start` and `animate-controls` set how it plays, `playAnimation()`, `pauseAnimation()` and `replayAnimation()` control it, and `animate-step`, `animate-path` and `after-animate` events follow it. It pauses off-screen, follows `prefers-reduced-motion`, and shows a pointer at the edge when the playing step is out of view, without scrolling the page. `animate="report"` replays the run of a loaded report as it happened. While it plays, each step shows a status chip (RUN, then ✓ 200, ✕ 503 or ↻ 503 for a retry), and lines are dimmed until the dot has travelled them. The row above the diagram shows a short label for what plays (Happy path, Retry · recovers, Goto · pickAnother), with play, pause, replay and a speed button (1×, 1.5×, 0.5×); selecting a step pauses it, and Play goes on. A new `view="minimal"` shows only each step's name, method and path, in smaller boxes. `renderArazzoWorkflow` of `@rapidoc/prerender` takes `animate` too, and writes an SVG that plays the workflow by itself, with CSS keyframes and no script, for READMEs and docs. The portal's `{% workflow %}` tag takes `view="minimal"` too.
- 60801ff: `<rapi-flow>` has a `loadArazzo(arazzo, { url, sources })` method: it shows an Arazzo document, and the OpenAPI specs it names, that the page already holds as text or objects, without fetching them.
- 9f1e58c: `<rapi-flow>`: `spec-url` is now `openapi-url`, `allow-run` is `allow-try`, `workflow-list` is `workflow-picker` (`dropdown`, `sidebar`, `none`), and the events `flow-loaded`, `step-end` and `workflow-run` are `after-load`, `after-step` and `after-workflow`. `show-view-toggle` is `show-view-picker` (part `view-picker`), and with the new `show-source-panel` (part `source-panel`, was `document`) both are hidden unless set to `true`. Its CSS parts are named by area (`arazzo-url-*`, `workflow-header`, `workflow-picker`, `workflow-select`, `workflow-title`, `workflow-description`, `back-button`, `run-panel`, `run-log-toggle`), and, as on `<rapi-doc>`, buttons also have the parts `btn` and `btn-primary` or `btn-outline`, text fields `textbox`, and headings `heading heading-N`. Upgrade `@rapidoc/portal` and `@rapidoc/cli` together with `rapidoc`: their 1.1 releases write the old names.

## 15.2.1

### Patch Changes

- f9d42c8: An optional field written as `anyOf` (or `oneOf`) of a schema and `null`, as FastAPI and Pydantic write `X | None`, now shows as that type marked nullable (`string┃null`) instead of an ANY OF block, and its generated example uses the field's own `examples`. A union property with its own `examples` (such as `int | str` with examples) now uses them in the generated example, instead of a value made from its first option.

## 15.2.0

### Minor Changes

- 3f23682: Relative server URLs resolve against the address the spec is served at, as OpenAPI defines, in every case: `loadSpec(spec, { url })` gives a spec object its address (also used by the download and view buttons), an inlined `rapidoc-spec` uses `spec-url`, path- and operation-level `servers` are resolved too, and a URL that starts with a variable (`{basePath}/api`) is resolved once its variables are filled in, also when a reader changes them.

## 15.1.1

### Patch Changes

- 1003943: A schema property named `__proto__` is no longer dropped from the schema tree, examples and object notation.

## 15.1.0

### Minor Changes

- 6ced30f: Arazzo validation covers the rules the specification states in its text: a parameter repeated by name and `in`, a `reference` that does not resolve, an unqualified `operationId` with more than one source description, an `operationPath` or `channelPath` that is not a source and a JSON pointer, a `requestBody` on a step that calls a workflow, a `dependsOn` naming a step that does not exist, `in` on an action's parameter, a `jsonpath` condition that is a comparison instead of a query, and `action`, `correlationId` and `$message` on a step that is not an AsyncAPI step. `rapidoc validate` also checks an AsyncAPI step's `operationId` and `action` against its AsyncAPI document. Fixed: `$workflows.<id>.steps.<stepId>` (Arazzo 1.1) was reported as an error; a criterion `type` object in a 1.0 document and a non-string replacement `value` in a 1.1 document were called invalid; and an invalid Arazzo 1.1 step listed errors of step kinds it was not written as.
- a091af7: Arazzo documents are checked for mistakes in their runtime expressions. `rapidoc validate checkout.arazzo.yaml` validates one Arazzo file: the document against the specification's schema for Arazzo 1.0 or 1.1 (unknown and missing fields, types, allowed values; a 1.0 document is told which of its fields are Arazzo 1.1), its structure, each expression's syntax (`$steps.placeOrder.output.id` for `.outputs.`, `$statuscode`), the steps, outputs, inputs, workflows, source descriptions and components the expressions name, and each step's `operationId` or `operationPath` against its OpenAPI document, with file, line, column and a "did you mean" for a near miss, also as `--format json` or `sarif`. `rapidoc flow run` makes the same checks first: a workflow with such a mistake does not run (exit code 3) instead of running with empty values. `<rapi-flow>` and the portal build report them too, since `validateArazzo` of `@rapidoc/mcp` now includes them; it also exports `resolveOperation` and `parseWorkflowRef`. A step with `channelPath` (an AsyncAPI step of Arazzo 1.1) is a valid step that the runner reports as not supported.
- f528a0c: RapiFlow runs workflows of other Arazzo files: a step that calls `$sourceDescriptions.<name>.<workflowId>`, where `<name>` is a `type: arazzo` source, runs that workflow as a call within one file does, in `rapidoc flow run`, in `<rapi-flow>` and in exported MCP servers. The other file is loaded with its own OpenAPI sources (the same file as one already loaded shares its name and server) and its own Arazzo sources, up to 16 deep; a loop is reported. Its workflows run only when called. The diagram labels the step with the file and the workflow, and clicking it opens that file at that workflow, with a **Back to** button. `report.html` holds the called files too. A recorded run lists a calling step right after its own steps, also when it ended in the millisecond the next step started.
- 2fc8783: `rapidoc flow run` writes its report (`--json-output`) as CTRF, the open Common Test Report Format, so tools that read CTRF show a run; RapiDoc's own fields (attempts, requests, responses) are under `extra["rapidoc.flow"]`. It also writes JUnit XML (`--junit-output`) and a HAR file of every request and response (`--har-output`), or all outputs into one folder (`--output-dir`); in GitHub Actions it annotates the failed step's line in the Arazzo file and writes a job summary. New `beforeRequest` and `afterResponse` hooks change each request of a workflow run (sign it, say) and read each response, with one module for `rapidoc flow run --hooks` and `<rapi-flow>`'s new `hooks` property; `<rapi-flow>` also fires `before-step` and `step-end` events.
- 4020fd6: `<rapi-flow>` with a report marks the workflows the report has no run of (○, "Not in the recorded run") in the dropdown and the side list, counts the report's results under **Workflow run report**, the report's file name and when the run started (part `report-tally`) and says so above such a workflow's diagram (part `not-run`), so a report of a few of a file's workflows doesn't read as the rest failing. A workflow that could not run (missing inputs, a server it can't reach, something in the file that can't run) is marked with an orange ⚠ instead of the red ✗ of a failed one, also in `report.html`.
- b52cec3: RapiFlow runs `regex` and `jsonpath` success criteria (RFC 9535 queries), steps that call another workflow of the same document (`$outputs`, `$workflows.<id>.outputs`), and an `authenticate` hook that supplies a security scheme's credentials, asked once per run and again after a 401; `<rapi-flow>`'s `hooks` property takes it too. `rapidoc flow run` checks each response against the step's OpenAPI operation (status code, content type, required headers, schema), with `--severity` and `--allow-additional-properties`; adds `--fill-requests`, `--coverage`, mTLS with `--client-cert`, `--client-key` and `--ca-cert`, and Redocly Respect's `--max-fetch-timeout` and `--execution-timeout` as other names for the timeouts.
- 6f8833f: Failures say what was expected and what came back: a server that can't be reached says why ("connection refused", "host not found"), a schema mismatch gives each value found and what the schema expects, a step without criteria, the status, content type and header checks, a path parameter with no value (traced to the step's expression), a called workflow and missing inputs (with the `--input` to pass) are worded the same way. A failed success criterion now says what the step found: "expected $statusCode == 200, got HTTP 503", "expected $response.body#/status == 'approved', got 'placed'", in every output of `rapidoc flow run`, in `<rapi-flow>`'s run panel and in an exported MCP server's errors. RapiFlow shows recorded runs. `<rapi-flow report-url="report.json">` (or `run.har`, or `showReport()`) draws a `rapidoc flow run` result on the diagram, each step passed, failed or not reached with its number of attempts, and lists every attempt's request and response as the Recorded run; Run live switches to running in the page and Show recorded run switches back. The Live run panel says where the run's requests will go. Each log entry shows how long it took, and Expand all / Collapse all opens or closes every entry. The workflow dropdown is labelled Workflow. With a report, the workflow picker marks each workflow passed, failed or not run; `workflow-list="side"` lists the workflows, numbered, in a column beside the diagram (the dropdown where the element is narrow), and picking one fires `workflow-change`; `workflow-list="none"` leaves the choice to the page. `allow-report-drop="true"` takes a dropped report file. `rapidoc flow run --output-dir` also writes `report.html` (or `--html-output <file>`): one self-contained page, the "RapiFlow report", with a card per workflow (grouped by Arazzo file when the run has several) in a column beside `<rapi-flow>`, which shows the chosen one's run, expanded. Arazzo diagrams take step notes (`stepBadges`) and style `rf-passed`, `rf-failed` and `rf-skipped` steps.
- 89c1321: New attribute `try-style`: `inline` (the default) keeps the Try console in each operation; `dialog` opens a request dialog from the operation's TRY button. The dialog has the parameters, headers and body in one scrolling form, takes headers and query parameters the spec doesn't list, shows a long enum as a filterable list, builds the cURL as you type, and shows the response beside the request. It keeps what was typed for each operation while the page is open, and the operation shows its last response (`Last: 200 · 142 ms`), which reopens the dialog. The `before-try`, `after-try` and `request-aborted` events carry `source: "inline"` or `"dialog"`. A scheme's "Set up" in the dialog opens an Authorize modal over it, with the same form as the Authentication section.

### Patch Changes

- 4780430: Schemas nested more than 8 levels deep are no longer cut off: the schema tree and table, generated examples, the request body that Fill Example writes, and the PDF show every level. In a very large schema, an object or array nested more than 4 levels deep still stops expanding once the schema has drawn 8000 fields, but it now shows as a collapsed row that opens on click, instead of an empty `{ }` or `[{ }]`; a PDF prints it as `{…}`. A schema that contains itself is labelled `{recursive}` where it repeats.
- 9c6619c: RapiFlow fixes after a review of `rapidoc flow run`. The run: a `--server` name that is no source of the files run is an error (exit 2), and an `--input` no workflow declares is a warning; two files that give different APIs the same source name each keep their own server, coverage and HAR entries (the second is `<file>_<name>`); the schema check no longer fails valid bodies of `oneOf`/`anyOf`/`allOf` schemas, and says when a schema can't be read; secrets are also masked where a URL, a form body or JSON writes them encoded; with `--client-cert`, a redirect to another origin gets no `Authorization` or `Cookie` header; `--har-output` without `--json-output` is written where asked; a step that reads `$workflows.<id>` of a workflow that has not run fails and says so, instead of sending an empty value; a hook that stops a called workflow stops the calling one; a timeout while a response body arrives is worded as a timeout; `RAPIDOC_FLOW_VERBOSE` and `RAPIDOC_FLOW_SECRETS_MASKING` are read; timeouts over 2,147,483,647 ms are refused. The reports: JUnit gives a failed workflow with no failed step a failure of its own, and its failure `type` is the check that failed; the terminal's `passed N steps` counts steps, not attempts. `<rapi-flow>`: a report that is removed or can't be read clears the recorded run; a report of another Arazzo file, a browser's HAR or another tool's CTRF is said to be that; a HAR shows a 401 re-send as one attempt and marks calling steps; an input that is not a value of its type is sent as typed, as the CLI sends it. `rapidoc mock --har` leaves out responses with a status that can't be played back. `@rapidoc/mcp` adds `loadOpenApiSources`, `loadArazzoSources`, `createSourceRegistry`, `SourceLoadError`, `coerceInput` and `pickStatusCode`, a `failure` object on a failed workflow result and `failedBy` on step events. A step of a workflow called from another Arazzo file now has its `operationId` in the reports, gets its `x-mock-server-status-code` with `--mock`, and is annotated on the line of the step that called it.

  Generated MCP servers word failures differently for the model that reads them: a request that could not be sent reads `could not reach <host>: <reason>` (was `Request failed: …`), a workflow's missing inputs read `missing inputs a, b` (was `Missing input a, b`), and a step without success criteria that gets an error status reads `expected a 2xx status (the step has no success criteria), got HTTP <status>`. A prompt or test that matches the old sentences needs the new ones.

- 01dac35: Spaces the minified bundle (`rapidoc-min.js`, `rapidoc-flow-min.js`) dropped are back: before the read-only and write-only badges of schema fields (`string 🆁`), between a deprecated field's ✕ and its name (the ✕ covered the name's first letter), between an OAuth scope and its description, before a security scheme's Deprecated badge, and in RapiFlow before "(mocked responses)" and after a problem's path. The bundle's HTML minifier removed whitespace at the start and end of the templates that render them. Allowed and example values that fill a parameter no longer carry a space inside the link in pre-rendered pages, so they match the bundle.

## 15.0.0

### Major Changes

- aa3c878: The sidebar has a new look with three levels: upper-case section labels (Overview, tag groups, Components, or the tags themselves when there are no tag groups), rows with icons for the API title, servers and authentication, and compact operation rows under a guide line with the method first. The current item is a filled block. A tag's name opens a closed tag as well as going to its section. `nav-item-spacing` is removed (set `--sidebar-item-padding` instead), tag groups no longer collapse, and `show-method-in-nav-bar` now defaults to `as-colored-text`. See the v14 to v15 migration guide. RapiDoc Portal's docs sidebar takes the same three levels: a tab's top-level groups are section labels, their items rows with icons, deeper items compact rows under a guide line.

### Patch Changes

- aa3c878: `rapidoc/flow` (`<rapi-flow>`) is 41 KB smaller (283 KB to 242 KB minified, 89 KB to 76 KB gzipped): Arazzo documents are now read with `js-yaml`, half the size of `yaml`. Values are read the same way (YAML 1.2, merge keys, no dates); a tag the reader does not know keeps its plain value, and stray control characters are dropped. `@rapidoc/mcp` depends on `js-yaml` in place of `yaml`, and `@rapidoc/prerender` on both. OpenAPI specs are read as before. In `rapidoc-min.js`, the syntax highlighter no longer carries grammars for Astro, Svelte, Vue, Objective-C, Perl, R and TOML. The first three are drawn as HTML and Objective-C as C; Perl, R and TOML code shows as plain text.
- aa3c878: MCP servers read their settings from `MCP_` variables only, the same in an exported server, `rapidoc mcp serve` and the `/mcp` endpoint of `rapidoc serve`: a security scheme's credential is `MCP_AUTH_<SCHEME>` (`MCP_AUTH_<SCHEME>_USERNAME` and `MCP_AUTH_<SCHEME>_PASSWORD` for HTTP Basic), the base URL is `MCP_BASE_URL` (`MCP_BASE_URL_<SOURCE>` each when a server has several APIs) and the host allow-list is `MCP_EXTERNAL_HOSTS`. The old names (`<SCHEME>`, `API_KEY`, `API_BASE_URL`, `EXTERNAL_HOSTS`) are no longer read, so a scheme called `token` or `path` can no longer send `$TOKEN` or `$PATH` to an API, and two schemes that would share a variable stop the export with a message. Tool names are now always valid and stable: at most 64 characters, never empty for a non-Latin `operationId`, and a name two operations share ends in a short hash of the operation instead of `_2`, so reordering the spec renames nothing. Every operation is a tool with all its parameters; a `GET` becomes an MCP resource as well only with `x-mcp-resource: true`, no longer because of its path. Swagger 2.0 specs get HTTP Basic for `type: basic` and a form body for `formData` parameters. A spec with a relative server URL or none is resolved against the address it was loaded from; read from a file, the manifest has no base URL, `rapidoc mcp export` and `rapidoc mcp serve` say that one is required, and a tool call without one fails with that message instead of calling `http://localhost`. The runtime refuses a manifest version it does not know, `<rapi-doc>`'s `mcp` attribute shows the export button for `true` only, and `@rapidoc/mcp` no longer exports `parseMcpEnabled`.
- f0c81ab: The navigation bar's filter area has its frosted-glass background again in Chrome and Edge: the minified bundle had kept only the `-webkit-` prefixed `backdrop-filter`. In the navigation bar, colored method badges have 2px corners and operation names are 1px smaller. The `amber` theme's light scheme has a deeper copper accent, `#ab6534`, with white text on it (was `#ff791a` with black text).
- aa3c878: `<rapi-doc>` 15 clean-up. Removed: the `scrollTo(elementId)` method (use `scrollToPath`; `scrollTo` is the browser's own method again), `mock-server-status-strategy` (write the strategy in front of the codes: `mock-server-status-code="random:200, 500"`), `theme="light"` and `theme="dark"` (use `color-scheme`), `default-schema-tab="model"` (use `schema`), `mcp="none"` (use `false`), the hidden "Operations" sidebar row with its part `section-navbar-operations-top`, and `loading`, `focusedElementId`, `searchVal` and `advancedSearchMatches` as attributes. `nav-active-change` has one detail from every source, `{ elementId, type, operationId? }`: `id` is gone, `type` is `operation`, `tag` or `section`, and `operationId` is the spec's own operationId. `persist-auth` saves keys per API (by spec URL, else title), so two APIs on one site no longer share a token; keys saved by v14 are not carried over, and saved keys are applied once per spec load, so a key set with `setApiKey` on `spec-loaded` stays. Relative server URLs (`api/v1`, `../v2`, `/v1`) resolve against the spec's address. Fixed: the mock stays on after the element is moved in the page; OAuth with a scheme name that has a dot or starts with a digit; the Authentication section with a server URL such as `//host` or `{scheme}://host`; `css-file` copied once instead of on every render; the header's local file button reads YAML and reports a file it cannot read. The sidebar follows right-to-left pages, strikes deprecated operations through, and applies `nav-item-overflow` to description headings. The API reference, types and schema no longer list removed attributes; the docs have a "Removed attributes" page instead. `@rapidoc/starlight` and `@rapidoc/docusaurus` read `detail.elementId` only.

  The sidebar is usable with a keyboard and a screen reader: every item is a real link (so it is announced as one, opens in a new tab with a middle click, and shows its address), a tag's arrow is a separate button that answers Enter and Space, the current item is marked with `aria-current`, and the menu button of narrow layouts says whether the menu is open and Escape closes it. The look, class names and CSS parts are unchanged.

- aa3c878: Security fixes. `@rapidoc/server`: the sign-in cookie, which `/_rapidoc/auth/login` gives any visitor, was accepted as a session, opening pages for all signed-in readers without signing in (pages limited to groups or emails were not affected); every sealed cookie and token now has one use. The server also refuses a build whose `protected/` folder has no `rapidoc-server.json`, needs a public URL (`site.url` or `RAPIDOC_PUBLIC_URL`) to sign readers in anywhere but `localhost`, limits request bodies, and sends `frame-ancestors` (`RAPIDOC_FRAME_ANCESTORS`), referrer and HSTS headers. `rapidoc` and `@rapidoc/prerender`: HTML in descriptions is reduced to a fixed list of elements and attributes, in every browser and in pre-rendered pages, where it was not sanitized at all; `javascript:` addresses from a spec are no longer links; a spec value can no longer pass for a template in the prerenderer. `rapidoc build` refuses an output folder that is, holds or is inside a source folder (`--out-dir public` emptied `public/`). `rapidoc mock` and `rapidoc dev` listen on `localhost` by default (`--host 0.0.0.0` for a container or a shared server; `dev` has `--host` now), and the mock takes an imported spec only from a program on its machine or its own page, never from another site's page or through a proxy, and does not let it read other local files.

## 14.2.1

### Patch Changes

- e18c68f: `<rapi-flow>` calls the file it loads an "Arazzo spec" throughout: its reference, events and the URL box's label and placeholder ("Arazzo spec URL"), so it can't be mistaken for the OpenAPI spec of a paired `<rapi-doc>`.

## 14.2.0

### Minor Changes

- 5f050fe: `allow-try` takes the terms of `filter-operations` besides `true` and `false`: `allow-try="!deprecated !tag:pending-implementation"` keeps Try on only for the operations they select; the others keep their request documentation and show a disabled TRY DISABLED button (CSS part `btn-try-disabled`) with the reason next to it in grey, such as "Try is off for operations tagged pending-implementation" (part `try-disabled-reason`). `badge:` terms (in `filter-operations` and `allow-try`) also match OpenAPI 3.2 tags of `kind: badge`, by label or name.
- a84c379: `mock-server-status-code` takes the strategy in front of the codes (`random:200, 500`, `cycle:503, 503, 200`), also per operation in its JSON map, and a list without a prefix is now used in turn (`cycle`) instead of always answering its first code; each operation's cycle starts again when the codes change. `mock-server-status-strategy` (now defaulting to `cycle`) and its `first` value are deprecated. In RapiFlow, an Arazzo step's `x-mock-server-status-code` prefills its Mock Response Status field, each field takes the same prefix, and the separate "in turn / at random" select is gone.
- 90d213f: The in-browser mock streams OpenAPI 3.2 `itemSchema` responses (Server-Sent Events, JSON Lines): it sends one item at a time, `mock-server-delay` apart (300 ms when 0), so Try shows the stream arriving; generated items are repeated five times with numbered ids.
- 5f050fe: Sidebar items whose operation shows a badge (`x-badges`, or an OpenAPI 3.2 tag of `kind: badge`) get a small dot in the first badge's color, with the badges in its tooltip and accessible label: `show-badges-in-nav-bar`, `dot` by default, `false` to turn it off (CSS part `nav-badge-dot`). Badges with `color: none` are left out. `@rapidoc/prerender`'s `getNavBarHtml` draws the same dot (`showBadgesInNavBar`).
- 90d213f: OpenAPI 3.2: streamed bodies (`itemSchema` on Server-Sent Events, JSON Lines and JSON Text Sequences) show the schema of one item and the example as a stream, and Try shows a streamed response as it arrives, with a STOP button. Also shown: a response's `summary`, a server's `name`, deprecated security schemes, and XML `nodeType: element` wrapping arrays.
- 90d213f: OpenAPI 3.2 tags: a tag's `summary` is its name in the navigation, tags with a `parent` are grouped under it (as with `x-tagGroups`), tags of a `kind` other than `nav` no longer become sections (`badge` tags show as badges), and Example Objects' `dataValue` is shown as the example.

### Patch Changes

- 90d213f: `--destructive` (errors, required markers, DEPRECATED labels) is `#f05050` on dark (it was `#ef4444`; `#f25a5a` with the cobalt theme and `#f98080` with amber, whose surfaces are lighter, so every dark theme keeps 4.5:1) and `#c81e1e` on light (it was `#dc2626`), which keeps 4.5:1 on the light themes' tinted cards. The Deprecated badge on security schemes uses `--destructive` too (it used `--method-delete`), like every other deprecation marker. The named badge colour `--red` (`x-badges` `color: red`) is `#f98080` on dark and `#c81e1e` on light.
- cc15663: Faster rendering of large specs: a schema's nested fields are built and rendered only when they are shown, so with `schema-expand-level` a collapsed field costs nothing until it is opened, and a response status's example and schema render only once that status is selected. The Stripe spec in read mode with `schema-expand-level="1"` now renders in under 5 seconds instead of over 20. Very large schemas are cut below depth 4 as they grow past the node budget, instead of being rebuilt shallower.
- 90d213f: The mock's badge in the API Server section reads MOCKING, with a pulsing light blue dot beside it (still when the reader prefers reduced motion); the "(Mocked)" note after the selected server is gone.
- 90d213f: Operation badges (`x-badges` and OpenAPI 3.2 `kind: badge` tags) use the shared badge style (2px radius, 4px padding, weight 500) in the badge's colour, with the same 15% tint in every render style; the base badge's padding, radius and weight change accordingly, and the unused `.badge-sm` and `.btn-destructive` styles are gone.
- 90d213f: RapiFlow's run log is the **Execution Log**: each entry is one row of number, step, method and URL, HTTP status, ✓ or ✗, and an expander; opening it shows "Check Failed: <criterion>" (the label in red) with its action, the attempt and "mocked response". A Single line / Multiline switch (CSS part `log-toggle`) keeps rows on one line with fixed columns and the URL shortened, or lets them wrap. The workflow's error text under the log sits on a darker background.
- 90d213f: `--green` takes the values of `--method-post` (`#68cc97` dark, `#047857` light). In RapiFlow, a step under the pointer or keyboard focus gets a grey border, so only the selected (or running) step has the accent border, and the next-step arrows are as thick as the action lines.
- 90d213f: RapiFlow's action labels on lines and its END pills are outlined instead of filled (a border in the action's colour, the surface behind them, text mixing the colour with the foreground), so they read at 4.5:1 or more on every theme in both colour schemes; a step's default END keeps a dashed border.
- 90d213f: The server selection's radio buttons are drawn by RapiDoc (a ring in `--muted-foreground`, `--primary` when selected), so they look the same in every browser and OS.
- 90d213f: Try shows where a request is: a status line ("Waiting for <url>… 3.4 s", "The server is taking a while" after 10 s, "Streaming… 3 events") with a spinner on the same line, and a CANCEL button (STOP for streams). A request that fails no longer leaves the ⌛ in the response; it says the server couldn't be reached (or blocked the page with CORS). The response area only ever holds what the server sent. CSS parts: `btn-stop` (was `btn-stop-stream`), `response-status-line`, `response-spinner`.
- 90d213f: XML examples name array items by the items' `xml.name` (else the property's name) instead of their index (`<0>`), also when the array or its items have an example; unwrapped arrays put the items directly in the parent element.

## 14.1.0

### Minor Changes

- 98324b0: New `amber` theme preset: an amber accent (`#f6a821`) over slate-grey surfaces, with lighter cards, a darker sidebar and white headings in dark mode, for a higher-contrast look; in light mode the accent is the orange `#ff791a`. Set it with `theme="amber"`.

### Patch Changes

- c291fe9: Describe the tag and operation slot names as they are: `tag--` and the tag name in kebab-case, and the operation's element ID (its operationId in kebab-case), in the API reference and the published types.

  Point the live-demo links of `filter-operations`, `allow-advanced-search`, `show-method-in-nav-bar`, `use-path-in-nav-bar` and `nav-item-spacing` at pages that exist.

## 14.0.0

### Major Changes

- 43a6655: RapiDoc 14: the code of `<rapi-doc>` that loads a spec and reads its schemas is now shared with RapiPdf. `rapipdf` 3 (the `<rapi-pdf>` element and the `rapidoc pdf` command) is built on the same loader and the same schema tree, so a PDF and the page read a spec the same way, and a fix to either reaches both.

  Nothing changes for a page that uses `<rapi-doc>`, `<rapi-doc-mini>` or `<rapi-flow>`: no attribute, method, event, slot, part or CSS variable was added, renamed or removed. Upgrade from 13 without edits; the packages that depend on `rapidoc` move to `^14.0.0` with it.

### Patch Changes

- a6748e6: A schema that contains itself is marked as recursive at the property that refers back to it. In some specs the marker landed one level down, so the property was drawn as an object with a single `$ref` member.

## 13.1.0

### Minor Changes

- 69f5544: Workflow runs and MCP tools honor `allowReserved` on OpenAPI query parameters, and `<rapi-flow>` supports the `x-allowReserved` extension of Arazzo (as Redocly Respect defines it) on a step's query parameter: reserved characters such as `:` and `/` in the value are sent unencoded (all but `#`).
- 69f5544: `<rapi-flow>` supports the `x-operation` extension of Arazzo (as Redocly Respect defines it): a step that calls a URL outside the workflow's API sources, written out or taken from an input or an earlier step's response. The diagram draws it dashed with an "external" tag; runs and MCP exports call it. In an exported MCP server, a URL computed at run time goes only to a host the workflow names, unless `EXTERNAL_HOSTS` (or the runtime's `externalHosts` option) allows more.
- 69f5544: `<rapi-flow>` supports the `x-security` extension of Arazzo (as Redocly Respect defines it): credentials on a workflow or a step, naming a scheme of the OpenAPI source or defining one inline (API key, HTTP Basic, bearer), with values from inputs or earlier steps. Runs and MCP exports send them; the diagram lists them under Security without showing secrets; inputs with `format: password` get a password field and are masked in the run log.

### Patch Changes

- bccc7a7: `x-badges` with `color: primary-color` are drawn in the theme's accent color again, instead of the default text color.
- d6837bc: MCP export: safer defaults and a host configuration that works as copied.

  - The host configuration file in the export is now `mcp.json` (was `claude_desktop_config.json`): the same `mcpServers` entry, under a name that is not tied to one app.
  - `mcp.json` gives `server.ts` an absolute path (a placeholder to replace in the browser export; the real path from `rapidoc mcp export`). A host starts the server from its own directory, so the relative path was not found.
  - `POST` tools no longer carry `destructiveHint: false`: the hint is left out, so hosts assume the tool may be destructive and can ask first.
  - `API_KEY` is a fallback only when the API has one security scheme. With several, each scheme needs its own variable, so one key is never sent as every scheme's credential.
  - A path argument of `.` or `..` is rejected, since URL parsing would resolve it to another path.
  - A server name that already ends in `-mcp` downloads as `<name>.zip`, not `<name>-mcp.zip` twice over (`my-api-mcp-mcp.zip`).
  - `/status` is no longer treated as reference data, and `x-mcp-resource: true | false` on an operation decides whether it is a resource or a tool.

## 13.0.0

### Major Changes

- 5066e13: `<rapi-doc>` and `<rapi-doc-mini>` choose which operations to show with one attribute, `filter-operations`, replacing `match-paths`, `match-type` and `remove-endpoints-with-badge-label-as` (removed). Terms are operationIds, `GET /path`, paths, `*` / `**` path globs, `tag:`, `badge:` and `deprecated`, with `!` to leave out; shown operations keep the order of the first term they match. Matching is exact: a v12 `match-paths` prefix becomes a glob (`/pet/**`). `@rapidoc/prerender` takes `filterOperations` in place of `matchPaths`, `matchType` and `removeEndpointsWithBadgeLabelAs`, and the portal's `{% api-operation %}` tag uses `filter-operations`. See the v12 to v13 migration guide.

### Minor Changes

- 2a645cc: `<rapi-flow>` shows the Arazzo document's URL (the URL box with its Load button, or the URL as text) and the API sources it names in one card above the diagram (parts `document` and `sources`); the diagram's first box holds the workflow's inputs alone. `renderArazzoWorkflow` takes `showSources: false` to leave the sources out of the diagram; by default they are still listed above the inputs.
- 2a645cc: `<rapi-flow>` has `header` and `footer` slots: page markup at the top, above the Arazzo document card (a logo, a title, a server switch), and at the bottom, below the run panel.
- 3777ceb: `<rapi-flow>`: a step's values are grouped under Path params, Query params, Header params, Cookie params and Request body (with its content type) headings, body fields without the `body.` prefix, and a value from an earlier step reads `← from <step>.<output>`; gotos and retries draw lines from their action line (a goto's labelled with its name, a retry's with "retry 3× @ 2s", looping back into its step); an end action is an END pill, red on failure and green on success; the outputs box reads `<output> ← <step>.<output>` like a step's values, without the From step column; actions a step inherits from the workflow are tagged "Inherited" in violet, and the compact view draws their goto and retry lines too, a retry loop around the height of its step; neither view draws lines for values passed between steps any more (each value names its step), the compact view lists each step's values under the same headings as the expanded view, lines have rounded corners, and the On success / On failure headings say when they apply ("if all checks pass", "if any check fails"), and a step with no failure action shows the default, an outlined END pill marked "(default)". The diagram has no legend any more (next-step arrows are green like gotos on success, gotos on failure red, retries orange, and every goto or retry line is labelled), which also fixes the portal's `{% workflow %}` tag failing the build on a workflow with a retry; a literal value reads `const`, as Arazzo calls it. An action's `→` is in the color of what it leads to (orange retry, green on success, red on failure), and the `←` before a value from a step in the step color. A workflow run in `<rapi-flow>` has a Stop button and stops after 50 steps, saying which goto it kept going round; the MCP workflow runtime takes `maxStepRuns` and an AbortSignal (`signal`) for the same. The run log starts with the inputs the run was given, its entries show a bordered + / − to unfold and fold them, and the Mock Response Status section says how to use it and starts folded. A colored dot on the step box marks where each goto or retry line leaves it. In `<rapi-doc>`, the menu button of narrow layouts is a smaller button with a drawn icon that turns into an × while the menu is open, and the open menu casts a shadow over the content. While `mock-server="true"`, `<rapi-doc>`'s button reads "TRY (Mock)", and `<rapi-flow>`'s reads "Run workflow (Mock) →" while its tied `<rapi-doc>` mocks; the run button ends in → instead of starting with ▶. `<rapi-flow>` has a new `server-is-mock` attribute for runs against a mock server (`rapidoc mock`, Prism); Mock Response Status shows only when a mock answers, the tied `<rapi-doc>`'s or that server. `<rapi-flow>`'s header puts the workflow picker (or id) and the view switch on one row, above the summary and description. `<rapi-doc>`'s `show-side-nav` takes `floating`: the menu button and slide-over menu at every width, so the content takes the whole width. A `<rapi-flow>` diagram shrinks to fit a narrow pane only down to 85%, then scrolls, so its text stays readable; `renderArazzoWorkflow` takes `minScale` for the same. `<rapi-flow>` has a new `allow-arazzo-url-load` attribute: a box to load any Arazzo document by URL, with a tied `<rapi-doc>` loading its first OpenAPI source. A URL that fails to load keeps the current document and `<rapi-doc>`, with the error under the box; without the box, the document's URL shows as text above the diagram. `<rapi-flow>` has `mcp` and `mcp-server-name` attributes and an Export MCP Server button: an MCP server with one tool per workflow, across every API source of the Arazzo document, and no tool per operation (`generateMcpServer()` / `downloadMcpServer()` from code). `<rapi-doc>`'s `downloadMcpServer({ includeOperations: false })` names its file `<server-name>-workflows-mcp.zip`. The Arazzo URL box, and `<rapi-doc>`'s spec URL and filter boxes in its header, no longer show the browser's autocomplete history, and keep their colors when a browser autofills them. The MCP workflow runtime fills in inputs the caller left out from their `default`, as the run form does. The diagram's first box lists the document's API sources (`sourceDescriptions`: name, type, URL) above the inputs, and the flow graph has them as `sources`. `renderFlowDiagram` takes `stepClasses` to add classes to step boxes by step id. The diagram and the MCP workflow compiler read criteria and actions with the same code, so they agree on which actions apply. The run panel's buttons, inputs and selects use `<rapi-doc>`'s control styles (`.btn` sizes and variants), and compact step boxes are at least as wide as expanded ones. A `<rapi-doc>` or `<rapi-doc-mini>` with no spec (no `spec-url`, nothing loading) shows a hint after a moment (`Set spec-url, or call loadSpec()`, part `no-spec`) instead of a blank.
- 2a645cc: `<rapi-flow for="…">` takes several element ids, one `<rapi-doc>` or `<rapi-doc-mini>` per OpenAPI source of the Arazzo document (paired by an `arazzo-source` attribute, else by spec URL). Each element supplies its API's spec, server, credentials and in-browser mock, so a workflow that calls several APIs runs fully mocked in the page; a paired mini is filtered to the workflow's calls to its API, in step order, and clicking a step shows its operation there. New `showOperation(operation)` method on `<rapi-doc-mini>`, and a `spec-url` and `filter-operations` set together load the spec once.
- 2a645cc: `<rapi-flow update-route="true">` keeps the shown workflow and the selected step in the page's address as `?workflow=<id>&step=<id>`, so a link opens that workflow with the step selected, scrolled into view and its operation shown in the paired `<rapi-doc>` or `<rapi-doc-mini>`. It uses the query string, leaving the hash to `<rapi-doc>`, and keeps `history.state` for routers.
- 2a645cc: `<rapi-doc-mini>` has a `show-tags` attribute. `true` shows each tag's name and description above its operations; the default, `false`, shows the operations alone. Minis no longer show tag descriptions unless it is set, since a mini usually shows only some of a tag's operations.

### Patch Changes

- 2a645cc: The compact view of a workflow diagram lists only the values that carry data into a step, from the workflow's inputs or an earlier step; its constants are counted in one "+N const values in the expanded view" line, so compact boxes stay short.
- 2a645cc: The compact view of a workflow diagram (`<rapi-flow view="compact">`, and `{% workflow %}` diagrams in compact view) lists the actions that draw a line, its gotos and retries, under their On success / On failure heading, and each line leaves from its action row, so a line always says when it is taken. Ends, checks and outputs stay in the expanded view.
- 2a645cc: `<rapi-flow>`'s run log says "(mocked responses)" once in its heading when every response was mocked, instead of on each entry (a run with only some mocked still tags those entries). The Mock Response Status section is a bordered box with the log's + / − toggle and a hover, so it reads as something to open.
- 2a645cc: `<rapi-doc-mini>` indents a tag's description (shown with `show-tags="true"`) to line up with the method badges below it, so it no longer touches the edge of a container with no padding; the description has a new CSS part, `section-tag-description`.
- 2a645cc: `<rapi-doc-mini>`'s Try button reads "TRY (Mock)" while `mock-server="true"`, as `<rapi-doc>`'s does.
- 2a645cc: `<rapi-doc>` (with `update-route`) and the portal's prerendered sidebar (`bindNavBar`) keep `history.state` when they rewrite the address hash. A single-page app's router (Vue Router, React Router) keeps its history data, such as scroll positions, and Vue Router no longer warns that `history.state` was replaced.

## 12.3.0

### Minor Changes

- 53ac5d2: Links and clickable values follow one style. Links in descriptions use the theme's accent instead of blue, with a quiet underline that turns solid on hover and focus; other links (contact, license, external docs) are underlined on hover. Allowed values and examples that fill a parameter are compact accent links with a dotted underline, and plain text when Try is off. A new `--primary-text` token (`--primary-text-dark`, `--primary-text-light`) is the accent as readable text, computed for every theme and for a hex `primary-color`. In the portal, links in guides keep an underline, but a quiet one that turns solid on hover.

## 12.2.1

### Patch Changes

- e5cd554: `<rapi-doc-mini>` and `<rapi-flow>` are now in the published types and the Custom Elements Manifest: `RapiDocMiniElement` and `RapiDocMiniAttributes` from `rapidoc`, `RapiFlowElement` and `RapiFlowAttributes` from `rapidoc/flow`, and both elements in `rapidoc/react` and `rapidoc/vue`.

## 12.2.0

### Minor Changes

- 5a1e064: `rapidoc` now publishes metadata for tools and integrations in `dist/`: TypeScript types (`rapidoc`, `rapidoc/react`, `rapidoc/vue`), a JSON Schema of every attribute (`rapidoc/options.schema.json`), a Custom Elements Manifest, `oauth-receiver.html`, and `integration.json` with the SRI hash of each file. New package `@rapidoc/embed`: the shared core for RapiDoc plugins (frameworks, docs sites, tools), which renders the standard host page for `<rapi-doc>` and comes with conformance fixtures for ports in other languages.

## 12.1.2

### Patch Changes

- 7f698d8: After `loadSpec()`, the Download / View OpenAPI spec buttons and the header's spec URL box point at the spec just loaded, not the `spec-url` attribute. A spec loaded as an object hides the spec download buttons, and a `match-paths` change re-filters the spec loaded last instead of reloading `spec-url`.
- 5931b08: Try It sends object query parameters as their `style` and `explode` say: `pageNo=1&pageSize=20` for the default exploded `form`, `request=pageNo,1,pageSize,20` with `explode: false`, and `request[pageNo]=1` only for `style: deepObject` (before, every object was sent with brackets).
- 11e945c: `persist-auth="true"` keeps an OAuth access token across page reloads, until it expires (`expires_in`). Only the token is stored, never the client secret or Basic credentials.
- 2ddb480: With `default-schema-tab="schema"`, the tabs of request bodies, responses and object parameters read SCHEMA | EXAMPLE, the default tab first. Object parameters now also open on the `default-schema-tab` tab (before, they always opened on SCHEMA).
- 6283526: Parameters, form fields and schema trees and tables label a type the same way. A format that implies its type is shown in its place (`int64`, `date-time`). Any other format (`string` with `format: decimal`) keeps the type and is shown as **Format: decimal**. Types are colored by their declared type, so a string is never colored like a number.
- 0095bb9: Try It sends `application/x-www-form-urlencoded` bodies as the media type's `encoding` says, with the OpenAPI default (`style: form`, `explode: true`) when it says nothing: an array repeats its name (`tag=a&tag=b`, before `tag=a,b`), an object sends one field per property (`a=1`, before JSON), `explode: false` and the delimited and `deepObject` styles are followed, and `contentType: application/json` sends the field as JSON.

## 12.1.1

### Patch Changes

- 691aeff: Schemas with `allOf` show every field once: the schema's own `properties` and `required` next to `allOf` are no longer dropped (#1168), a property defined in several members is one row with the merged definition (#1169), and `allOf` wrapping a single composed schema keeps its fields (#1170).
- 9deb938: In the sidebar, a click on a tag's name goes to the tag and its description, and a click on its arrow expands or collapses it (#1166).
