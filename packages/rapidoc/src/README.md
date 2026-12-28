# `src/` — Custom Element Entry Points

## Overview

Source root of the `rapidoc` package. It owns the three custom elements and the bundle entry:
`rapidoc.ts` (`<rapi-doc>`, the full viewer), `rapidoc-mini.ts` (`<rapi-doc-mini>`, the embeddable
subset) and `oauth-receiver.ts` (`<oauth-receiver>`, the OAuth 2 return page). `index.js` is the
entry Vite builds into `dist/rapidoc-min.js`. Two Node packages build on this source and are never imported from it:
`@rapidoc/prerender` (`packages/rapidoc-prerender`) renders these templates to HTML at build time, and
`@rapidoc/mcp` (`packages/rapidoc-mcp`) publishes the MCP code in `utils/`.
`rapi-flow.ts` (`<rapi-flow>`, the Arazzo workflow diagram) has its own entry, `flow.js`, built into
`dist/rapidoc-flow-min.js` (`rapidoc/flow`), so `rapidoc-min.js` carries no Arazzo code.

It does not own parsing, rendering or styling: a spec goes through `ProcessSpec`
([`utils/`](./utils/README.md)) into `this.resolvedSpec`, and `render()` hands it to
[`templates/main-body-template.js`](./templates/README.md), which composes
[`components/`](./components/README.md). Themes are in [`styles/`](./styles/README.md).

Dependents: page authors (attributes, methods, events), `@rapidoc/portal` and
`utils/bind-navbar.js` (navigation hooks), and the docs site, which renders the attribute, method
and event reference from the doc comments of `rapidoc.ts` (`scripts/rapidoc-api.js`), which the
build also turns into `dist/` metadata (`scripts/rapidoc-metadata.js`).

## Interface

What the doc comments of `rapidoc.ts` document (attributes with `@group`, methods with `@public`,
`@fires`, `@slot`) is the supported API, plus the portal hooks listed below. Every
other member is internal; templates call internal members freely through `this`.

- `index.js`: default export is the object `{ RapiDoc }` (not the class); named exports
  `RapiDocMini` and `OAuthReceiver`. Importing it registers all three elements.
- `<rapi-doc>` (`[rapidoc.ts:RapiDoc]`):
  - Documented methods: `loadSpec`, `scrollToPath`, `setApiKey`, `setHttpUserNameAndPassword`,
    `setApiServer`, `generateMcpServer`, `downloadMcpServer`, `getMcpBudget`.
  - Portal hooks: `bindNavBar(sidebar, options)`, `expandAndGotoOperation`, `getTargetElement`,
    `resolveOperationAlias`. The element does not override `Element.prototype.scrollTo`.
  - Events: `before-render` (from `ProcessSpec`, `detail: { spec }`); `spec-loaded` (`detail` is
    the live `resolvedSpec`; not bubbling); `nav-active-change` (`detail: { elementId, type,
    operationId? }`; bubbles, composed).
- `<rapi-doc-mini>` (`[rapidoc-mini.ts:RapiDocMini]`): `loadSpec`, `setApiKey`,
  `setHttpUserNameAndPassword`, `removeAllSecurityKeys`, `setApiServer`, `showOperation`
  (operationId or `METHOD /path`: expands it and scrolls it into view; resolves false when the
  element does not show it); event `spec-loaded`. `spec-url` and `filter-operations` changes
  queue one load for the end of the event loop (`[rapidoc-mini.ts:RapiDocMini.queueLoad]`), so
  both set together fetch the new spec once, filtered; a filter change alone reloads the spec
  loaded last.
- `<oauth-receiver>` (`[oauth-receiver.ts:OauthReceiver]`): plain `HTMLElement` for the page named
  by the `oauth-receiver` attribute; relays the provider's reply to the opener.
- `<rapi-flow>` (`[rapi-flow.ts:RapiFlow]`): attributes `arazzo-url`, `openapi-url` (replaces the
  first OpenAPI source's URL, resolved against the page), `workflow-id` (defaults to the first
  workflow), `for` (ids of `<rapi-doc>` or `<rapi-doc-mini>` elements, separated by spaces, paired
  one per OpenAPI source by `[rapi-flow.ts:RapiFlow.pairElements]`: the source an element's
  `arazzo-source` attribute names, else the source whose URL it shows, else the next free source.
  Clicking a step calls `showOperation` on a mini, `scrollToPath` on a `<rapi-doc>`. A paired
  `<rapi-doc>`'s processed spec stands in for its source, read again on each of its `spec-loaded`
  events (not the first source's when `openapi-url` is set). A paired mini gets `filter-operations`
  (the shown workflow's operations of its source as `METHOD /path`, in step order, `!/**` for
  none), and its source is loaded by `<rapi-flow>` itself, since the mini's spec is filtered.
  Runs send each source's requests to its element's selected server (`server-url` replaces the
  first source's), merge every element's credentials, set the per-operation mock status codes on
  each element whose `mock-server` is on for the steps of its source only (put back afterwards),
  and mark a step mocked when its source's element mocks it), `view` (`expanded`, the default, `compact` or `minimal`;
  the Minimal / Compact / Expanded picker sets it: in the header, or with `animate` at the end of
  the animation's row), `show-view-picker` (`"true"` shows that
  picker; hidden by default), `show-source-panel` (`"true"` shows the source panel, the Arazzo
  URL and the API sources, part `source-panel`; hidden by default, but the URL box of
  `allow-arazzo-url-load` shows either way), `theme`, `color-scheme`; method `load`; events `after-load` (`detail: { doc,
  problems }`), `step-click` (`detail: { workflowId, stepId, operation, workflowRef }`) and
  `view-change` (`detail: { view }`, fired only by the picker), all bubbling and composed;
  getter `arazzoDocument` (the parsed document, null until loaded); slots `header` (above the
  source panel) and `footer` (below the run panel), both `display: block` with no spacing of
  their own. `animate` (`happy`, `tour`, `report` (the run of a loaded report), or a scenario such as `pay:503,200; ship:409`,
  `pay:bigOrder`)
  plays the shown workflow on the diagram, with `animate-loop`, `animate-speed`, `animate-start`
  and `animate-controls` (all inert while `animate` is empty) and methods `playAnimation`, `pauseAnimation`,
  `replayAnimation`: the path from `[utils/flow-animation/walker.js:buildAnimationPath]`, drawn by
  `[components/flow-animator.js:FlowAnimator]` on its own layer (`rf-anim-*` classes, an overlay
  dot), never touching the run-state classes; its controls are on the diagram: START on the first
  box plays from the start (`replayAnimation`), and the chips beside it cycle the speed and
  pause or resume, so the diagram gets a first box also when the workflow has no inputs
  (`startBox`); where a path stops the dot becomes END; it sends nothing, never scrolls the page, holds
  while off-screen, while the tab is hidden or a step is selected, and stops for a real run; it
  fires `animate-step`, `animate-path` (each path of a tour starts) and `after-animate`. Live runs
  (`allow-try`, default on) fire `before-step`, `after-step` and `after-workflow`; `workflow-picker`
  (`dropdown`, `sidebar` or `none`) is how the reader picks a workflow. With
  `update-route="true"` the
  shown workflow and selected step are kept in the query string (`?workflow=&step=`, never the
  hash, which `<rapi-doc>` owns) by `history.replaceState(history.state, …)` on a pick or a step
  click; a load not from the box applies them (`[rapi-flow.ts:RapiFlow.readRoute]`), and a linked
  step whose element has not loaded yet shows its operation on that element's `spec-loaded`, 150ms
  later, after `<rapi-doc>` has gone to its own hash. With `allow-arazzo-url-load="true"` a box above the
  diagram loads any Arazzo document by URL; loading one from it resets the workflow and drops a
  page-set `openapi-url`. With the box on, every document load (from the box or `arazzo-url`) has each
  paired element load its source unless it already shows that URL: a `<rapi-doc>` by `loadSpec`,
  a mini by `spec-url` once its filter is set. The elements are paired after `after-load` is
  fired, so a listener can change `for` first (the docs example adds one mini per API), and a
  `for` change after a load pairs again and fetches only sources no element supplies and not
  loaded yet. A `<rapi-doc>`'s source is then taken only from it (indexed once it holds that spec,
  on its `spec-loaded` or right away), so it is fetched once; it can start without a `spec-url`.
  Without the box the page decides what the elements show. A box load that fails keeps
  the document shown (and so the `<rapi-doc>`, which only follows one that loaded), puts the
  previous `arazzo-url` back, and says why under the box. With `show-source-panel="true"`, the
  URL shows as text when there is no box. The box (or that text) sits in the source panel above
  the diagram (part `source-panel`): with one OpenAPI source, as a pair of rows with the
  OpenAPI spec's URL; with several, above the list of API sources (part `source-list`). In both,
  the Arazzo URL as text is part `arazzo-url` and each OpenAPI URL part `openapi-url`.
  Each URL is the one read (`openapi-url`, a paired `<rapi-doc>`'s spec, or the source's URL
  against the Arazzo spec; a same-origin URL as its path), and the diagram is drawn with
  `showSources: false`; without `show-source-panel`, only the box
  shows. Parts are named by area (`arazzo-url-*`, `workflow-*`, `run-*`, `animation-*`), and
  as on `<rapi-doc>` every button also has `btn` with `btn-primary` or `btn-outline`, every text
  field `textbox`, and every heading `heading heading-N`. The
  element does not store the chosen view; a page that wants it remembered listens for
  `view-change`. There is no legend: next-step arrows and gotos on success are green, gotos on
  failure red, retries orange, and every goto or retry line carries a label. Hovering a step, one of its value lines or its rows in the outputs box highlights all of
  them. Clicking a step name in the outputs box (focusable, Enter works too) or a value line that
  reads a step selects that step and scrolls its nearest scrolling ancestor (or the window) to
  center it. Clicking a step selects it; clicking a step that calls another workflow of the same document switches to
  it. Errors and sources that failed to load are listed under the diagram; the graph's authoring
  warnings are not shown. **Run** builds the MCP manifest for the shown workflow
  (`utils/mcp/manifest.js` with the tied `<rapi-doc>`'s processed spec, else the first source this
  element loaded) and runs it in the browser with `utils/mcp/workflow-runtime.js`. The run panel
  under the diagram is always open: the inputs form (defaults filled, values coerced by type), the
  Run workflow button (a Stop button while it runs), then the inputs the run was given, a log of every step's request,
  response and outputs (each entry folds, with a bordered + / − in its corner) and the workflow's outputs or the error. A run in the page stops after 50 steps (`MAX_RUN_STEPS`), so a goto loop a
  mock never breaks ends with a message saying where it went round. While a step's request is out its box carries `rf-running`;
  results are not drawn on the diagram. A Mock Response Status section (folded until a status is set)
  takes the status codes a mock answers with (`503`, or a list used in turn or at random), and is
  shown only when a mock answers: with the tied `<rapi-doc>`'s `mock-server="true"` the codes are
  set on its `mock-server-status-code` for the run and restored after; with
  `server-is-mock="true"` (a mock server such as `rapidoc mock`) they go out as `Prefer: code=`.
  Either way the button reads "RUN WORKFLOW (Mock)" and the log heading says "(mocked responses)" when every entry was mocked, else each mocked entry says `mocked`. Credentials are the tied `<rapi-doc>`'s
  entered ones (API keys, Basic, Bearer and OAuth tokens); a standalone element shows one
  password field per security scheme of the first source instead (kept in memory only).
  A workflow the runtime cannot run says why instead of a form.

## Invariants

- **String flags.** Boolean-like attributes are the strings `"true"` / `"false"`, compared exactly,
  never by truthiness. `[rapidoc.ts:connectedCallback]` replaces an unknown enumerated value with a
  fixed fallback so templates can compare with `===`. `<rapi-doc-mini>` normalizes a smaller set
  (`[rapidoc-mini.ts:connectedCallback]`): its `layout` falls back to `row`, and it does not move `theme="light|dark"` into `color-scheme`.
- **Rewrites in `<rapi-doc>`.** `theme="light"|"dark"` moves into `color-scheme`;
  `color-scheme="auto"` is resolved by `AutoColorSchemeController` before normalization; a missing
  or invalid `layout` is derived from `render-style` (`column` for `read`/`focused`, `row` for
  `view`) and written back, while an author-set `row`/`column` is kept; an empty `mcp` becomes
  `none`. `mcp` defaults to `"false"`: the Export MCP Server button shows only for `"true"` (or
  any value that is not `false`/`none`, such as the old language names). The export includes
  workflow tools when `<rapi-flow>` is loaded on the page: the one whose `for` names this
  element, else one without `for`, supplies its `arazzoDocument` (`options.arazzo` overrides).
- **Spec loading** (`[rapidoc.ts:loadSpec]`). Each load takes a token from `_specLoadSeq`; a load
  whose token is no longer current applies nothing (no `resolvedSpec`, no `loadFailed`, no
  `spec-loaded`), so the newest call wins. `connectedCallback` owns the initial load: an inlined
  `<script type="application/json" slot="rapidoc-spec">` wins over `spec-url`, and the `spec-url`
  value present at connect is then skipped by `attributeChangedCallback`. An inlined spec that
  fails `JSON.parse` is ignored, with no fallback to `spec-url`. A falsy argument is ignored. On
  failure `loadFailed` is set and `resolvedSpec` cleared. `<rapi-doc-mini>` uses the same token
  but loads only from `attributeChangedCallback`.
- **`spec-loaded`** (`[rapidoc.ts:afterSpecParsedAndValidated]`) fires once per applied load, after
  `updateComplete` resolves true in a loop; `updated()` must not set a reactive property on every
  cycle, or the event never fires. Initial navigation follows: `location.hash`, else `goto-path`,
  else (focused mode) `overview` or the first operation.
- **Server selection.** `default-api-server` equal to `server-url` selects the added server;
  otherwise the spec server with that `url`; otherwise `resolvedSpec.servers[0]`.
- **Section ids.** Operation ids come from `OperationSlugger` (`utils/slugger.js`);
  `[rapidoc.ts:getTargetElement]` also accepts a `data-op-slug`, a `<tag>--<op>` suffix or a
  method+path alias. Every `nav-active-change` is fired by `[rapidoc.ts:dispatchNavActiveChange]`
  with one detail: `elementId` is the section's DOM id (also when `scrollToPath` was given an
  alias), `type` is `"operation"`, `"tag"` or `"section"`, and `operationId` is the spec's own
  operationId, present only for an operation that has one.
- **Internal state.** `loading`, `focusedElementId`, `searchVal`, `advancedSearchMatches` and
  `specFileError` are `@state`: reactive, but not attributes and not part of the public API.
- **Saved keys.** With `persist-auth="true"` the saved keys are applied once per spec load, in
  `afterSpecParsedAndValidated` before `spec-loaded` fires, never during render.
- **Mock across a move.** `disconnectedCallback` disables the element's mock;
  `connectedCallback` enables it again when a spec is already loaded (`[rapidoc.ts:enableMock]`,
  same in `rapidoc-mini.ts`).
- **Auto height.** Scroll handling treats the element as page-scrolled when `auto-height` is
  `"true"` or a bare attribute; `"false"` is off, like no attribute (`[rapidoc.ts:growsWithContent]`,
  and the same selector in `layout-styles.js`).
- **DSD hydration** (`[rapidoc.ts:_clearDsdIfNeeded]`). With a pre-rendered shadow root, `render()`
  returns `noChange` until `resolvedSpec` is set, then replaces all shadow children before Lit's
  first render. With auto height, a reader who has scrolled stays where they are: the section they see
  first keeps its place on the screen, also when the pre-rendered page had only a part of the API
  (`[rapidoc.ts:placeOfReader]`), and neither the address nor `goto-path` scrolls the page.
- **`<oauth-receiver>`** does no validation; `templates/security-scheme-template.js` in the opener
  checks `state`, origin and source and must stay the sole validator.

## Side Effects

- Importing `index.js` defines `rapi-doc`, `rapi-doc-mini` and `oauth-receiver` globally, and
  evaluates `utils/markdown-utils.js`, which configures the global `marked`.
- `<rapi-doc>` `connectedCallback` sets inline size and margin on a zero-size parent `<body>`; adds
  one capturing `hashchange` listener and first-interaction listeners on `window` (both removed on
  disconnect). Programmatic scrolls add temporary `scroll` / `scrollend` listeners.
- `[rapidoc.ts:render]` clones the page `<link>` whose `href` contains `css-file` (passed through
  `CSS.escape`) into the shadow root once per `css-file` value (the earlier copy is removed when the value changes).
- `history.replaceState` rewrites the hash on navigation only when `update-route="true"`, passing
  the current `history.state` on, so a router's data there (Vue Router's position and scroll) stays.
- `mock-server="true"` makes `utils/mock-interceptor.js` replace `window.fetch` and
  `XMLHttpRequest` methods page-wide; disconnect restores them only when the flag is still `"true"`.
- `AutoColorSchemeController` observes `<html>`/`<body>` and a `matchMedia` query while
  `color-scheme="auto"`, removed on disconnect.
- `downloadMcpServer` zips the exported project (`utils/mcp/zip.js`) into a Blob URL and clicks a
  temporary `<a>`; the file input uses `FileReader`.
- `console.error` on load or parse failure (not for superseded loads); `console.warn` when
  `scroll-container` is not an ancestor.
- `<rapi-flow>` fetches `arazzo-url` and each OpenAPI source description (relative to the Arazzo
  URL); a source that fails to load becomes a warning, not an error. A run sends the workflow's
  requests from the browser with `fetch`, as Try-it does, so the API must allow cross-origin
  requests. A source paired with a `<rapi-doc>` is not fetched (unless it is the first and
  `openapi-url` is set); `<rapi-flow>` listens to the `spec-loaded` events and `mock-server` attribute
  of every element `for` names until it disconnects, and sets `filter-operations` and `spec-url`
  on paired minis.
- `<oauth-receiver>` clears its URL with `history.replaceState`, posts the reply to
  `window.opener` (when set) with `location.origin` as target, and to
  `BroadcastChannel("rapidoc-oauth")` when that global exists.

## Verification

- `npm run test:unit` (repo root; tests in `tests/unit/`): `spec-load-sequence.test.js` (load
  tokens, inlined spec first, one load per `spec-url`), `semantic-markup.test.js` and
  `static-renderer.test.js` (static render path). These run in Node, not a browser.
- `npm run test:e2e` / `npm run test:component` run the elements in a browser, e.g.
  `tests/e2e/dynamic-attributes.test.js`, `scroll-offset.test.js`, `color-scheme-auto.test.js`,
  `sections-routing.test.js`.
- After changes: `npm run build:rapidoc`, `npm run lint`, `npm run format-fix`.
