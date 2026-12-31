# RapiDoc Sub-Components

## Overview

Lit 3 elements that `<rapi-doc>` (and `@rapidoc/prerender`, which constructs the schema renderers
directly) composes into each operation's request and response panels. Each file is a TypeScript
class with `@customElement` / `@property` decorators and shadow DOM.

This folder owns the request panel (parameters, body, Try, cURL, live response), the response
panel, the schema tree/table renderers, the JSON example viewer and the tag editor. It does not own
the surrounding templates (`../templates/`), styles (`../styles/`), or the parsing, URL, cURL and
fetch helpers (`../utils/`). Callers: `../rapidoc.ts`, `../templates/*` and
`../static/render.js` (`renderSchema` uses `SchemaTable` / `SchemaTree`).

## Interface

- `<api-request>` [api-request.ts:ApiRequest] — request panel; the only component that calls
  `fetch`. Dispatches `before-try`, `after-try` and `request-aborted`, with `source: "inline"`
  (or `"dialog"`). With `try-style="dialog"` its fields are read-only documentation and its TRY
  button dispatches `try-dialog-open` (the operation's parameters, body, security and servers).
- `<api-try-dialog>` [api-try-dialog.ts:ApiTryDialog] — the Try dialog of `try-style="dialog"`;
  `<rapi-doc>` renders one and calls `openFor(op)`. It extends `ApiRequest` and overrides
  `buildFetchURL`, `buildFetchHeaders`, `buildFetchBodyOptions` and `generateCURLSyntax` to read
  its draft (`../utils/try-draft.js`) in place of input fields, so sending, streaming, the mock
  server and the Try events are the inline console's. Dispatches `try-dialog-close` with
  `{ key, method, path, draft, result }` when it closes, and `try-dialog-setup-auth` with
  `{ securitySchemeId }` from a scheme's "Set up": `<rapi-doc>` opens its Authorize modal over the
  dialog, and the dialog reads keys from the page's `securitySchemes`, so it sees what was set
  (`<rapi-doc>` updates the open dialog on each of its own updates). It lists only the schemes the
  operation's `security` names, like the inline console sends.
- `<api-response>` [api-response.ts:ApiResponse] — status buttons, MIME dropdown, Example/Schema
  tabs, response headers. `resetSelection()` is called by `<rapi-doc>` when focused mode reuses one
  instance. Dispatches no events.
- `SchemaBaseElement` [schema-base-element.ts:SchemaBaseElement] — unregistered base class for the
  schema renderers: config sync, hide rules, description cells, expand/collapse.
- `<schema-tree>` [schema-tree.ts:SchemaTree] and `<schema-table>` [schema-table.ts:SchemaTable] —
  render a schema AST (from `../utils/schema-utils.js`) as a bracketed tree or a
  Field/Type/Description table via `renderAST(node, parentType, schemaLevel, indentLevel)`.
- `<json-tree>` [json-tree.ts:JsonTree] — collapsible JSON viewer with a Copy button.
- `<tag-input>` [tag-input.ts:TagInput] — tag editor for array-valued parameters; dispatches
  `change` then `input` with `detail: { value }`.

The `before-try`, `after-try`, `request-aborted`, `try-dialog-open`, `try-dialog-close`,
`try-dialog-setup-auth`, `change` and `input` events are all
`bubbles: true, composed: true`. Property lists, CSS parts and event detail fields are in the code.

- `FlowAnimator` [flow-animator.js:FlowAnimator] — not an element: the playback engine of
  `<rapi-flow>`'s `animate`. Plays an animation path (`../utils/flow-animation/`) on the element's
  rendered diagram with one `requestAnimationFrame` loop, reading line and box positions every
  frame, so a redrawn diagram (selection, view switch) needs only `sync()`. Owns the `rf-anim-*`
  box classes (on the inputs and outputs boxes too), the overlay dot and the status chips
  (`.rf-anim-chips`, from `../utils/flow-animation/chip.js`) in the svg; END (or GOTO), which
  the dot becomes where a path stops (`.rf-anim-end-at`: the dot is hidden and END is drawn once, centred
  on the top edge of the box, where the dot rested); START on the first box (`.rf-anim-start`,
  drawn whenever it has a path, idle included, and redrawn only when it changes, so a focused
  chip keeps the focus): with `controls`, START is a button (`.rf-anim-start-btn`, part
  `animation-play`) with the speed (`.rf-anim-speed-btn`, part `animation-speed`) and, while
  playing or paused, pause (`.rf-anim-pause-btn`, part `animation-pause`) to its left, the
  segments of one pill (`controlsMarkup`), whose
  clicks and keys the element handles on the diagram (`.rf-anim-btn`), the engine only draws them; `rf-anim-on` on the svg while it plays (lines
  dimmed) and `rf-anim-lit` on each line travelled, the caption text and the edge pointer; never
  the run-state classes. Holds playback off-screen (IntersectionObserver), while the tab is
  hidden (a selected step pauses it
  instead: the element calls `pause()`, and its `playAnimation()` clears the selection). `rf-anim-paused`
  on the svg while paused fades the dot and the chips. Plays a path's variants in turn, clearing
  the boxes before each; the caption (left of the first box, under the Simulated label; with
  `info` "under", the label alone under the box) shows its label, its position in a tour and, as
  its tooltip, the whole caption;
  tells the element through its hooks (`onStep`, `onVariant`, `onEnd`), which fires the events
  (`animate-step`, `animate-path`, `after-animate`; a variant is what the events call a path).

## Invariants

- Flags passed from `<rapi-doc>` are strings, compared with `=== "true"` / `=== "false"`, not
  booleans (`allowTry`, `showCurlBeforeTry`, `webhook`, `callback`, the `schema*` flags).
- `<api-request>` takes input only while `tryInputsOn(this)` (`allowTry === "true"` and
  `tryStyle !== "dialog"`, `../templates/request-params-template.js`); in dialog mode its body
  textarea is read-only and it shows `lastTryResult` (set by `<rapi-doc>` when the dialog closes)
  beside its TRY button.
- `<api-try-dialog>` keeps nothing between operations itself: `<rapi-doc>` holds each operation's
  draft and last result by `"METHOD path"` while the page is open
  [rapidoc.ts:RapiDoc.onTryDialogClose].
- `<api-request>` omits the Try bar only when `allowTry === "false"`, and sets
  `allowTry = "false"` after every update while `webhook === "true"`
  [api-request.ts:ApiRequest.updated].
- `<api-request>` labels its button "TRY (Mock)" while `config.mockServer` is `"true"`:
  `<rapi-doc>` and `<rapi-doc-mini>` pass their `mock-server` in the config they hand every
  request panel.
- Config sync runs in `willUpdate` only when `config` is set and changed. `<api-request>` and
  `<api-response>` map a defined `config.schemaHide*` of `"never"` to `"false"` and any other value
  to the direction default (requests hide read-only, responses hide write-only; webhooks invert
  both) [api-request.ts:ApiRequest.willUpdate; api-response.ts:ApiResponse.willUpdate].
  `SchemaBaseElement` maps `"never"` to `"false"`, copies a literal `"true"` / `"false"`, and
  otherwise keeps the value the template set [schema-base-element.ts:hideFlagFromConfig].
- `SchemaBaseElement.willUpdate` resets a falsy or `< 1` `schemaExpandLevel` to `99999`, and
  resets `schemaDescriptionExpanded` to `"false"` and either hide flag to `"true"` when the value
  is not `"true"` or `"false"`.
- A click on a description opens its row when it has more to show, and a click on a field name opens
  it when the name is cut; either closes an open row. Both are measured at click time;
  nothing measures rows as they render [schema-base-element.ts:SchemaBaseElement.handleAllEvents].
- `isFieldHidden(node)` hides read-only / write-only nodes per the hide flags, and `renderAST`
  skips a hidden node's whole subtree [schema-base-element.ts:SchemaBaseElement.isFieldHidden].
- A node starts expanded iff `schemaLevel < schemaExpandLevel` and neither it nor, for an array,
  its items are marked `collapsed` by `schemaToAST` (the tree is past its node budget)
  [schema-base-element.ts:SchemaBaseElement.startsExpanded]; children render at
  `schemaLevel + 1`. A `truncated` node (a schema inside itself) is one row labelled
  `{recursive}` or `[recursive]`, with the schema's title when it has one
  [schema-base-element.ts:SchemaBaseElement.recursiveLabel]. A row that starts collapsed renders no contents until it is first opened
  (`showContents`; the row carries its node as `schemaNode`), so its lazily built subtree is not
  built before then [schema-base-element.ts:SchemaBaseElement.showContents].
- `<api-response>` renders a status's panel (examples, schema) only once that status is selected,
  then keeps it; panels of statuses never selected stay empty `display: none` placeholders
  [api-response.ts:ApiResponse.responseTemplate]. Union options stay at the parent's level in `<schema-tree>` but go one level
  deeper in `<schema-table>`.
- Markdown descriptions are passed through `sanitizeHTML` before `unsafeHTML`; plain-text schema
  descriptions skip markdown and rely on Lit escaping
  [schema-base-element.ts:SchemaBaseElement.renderDescrCell; api-response.ts:ApiResponse].
- Each Try gets its own `AbortController`; `before-try` listeners may change the request (`url`,
  `method`, `headers`, `credentials`, `body`) before the `Request` is built, and `loading` is reset
  in `finally` [api-request.ts:ApiRequest.onTryClick].
- `<tag-input value="a,b">` is a comma-separated list: blank parts are dropped, values are not
  trimmed, and removing the attribute sets `value` to `[]` [tag-input.ts:TagInput]. Events fire
  only after user edits (paste, Enter, Backspace/Delete on an empty input, blur), never on
  attribute or property sets.

## Side Effects

- Network: `ApiRequest.onTryClick` calls `fetch`; `disconnectedCallback` aborts an in-flight
  request.
- Object URLs for blob responses are revoked before each Try, in `clearResponseData`, and in
  `disconnectedCallback` (they are created in `../utils/response-utils.js`).
- `ApiRequest.updated` schedules `syncTryBarState` with `queueMicrotask` and calls
  `scheduleHighlight` on the host's shadow root; example selection uses `window.setTimeout`.
- `<api-request>` reads outside its shadow root: `buildFetchHeaders` takes `Accept` from the
  sibling `<api-response>`'s `selectedMimeType` via `this.closest(...)`.
- Direct DOM writes without reactive state: example fill/clear writes input values;
  `<api-response>` toggles `.example` panel `display`; expand/collapse swaps classes.
- Clipboard: `<json-tree>` copies JSON; `<tag-input>` reads pasted text and prevents the default.
- `renderMarkdownDescription` keeps a module-level cache shared by all schema renderers, cleared
  when it reaches 5000 entries [schema-base-element.ts:renderMarkdownDescription].
- `willUpdate` overwrites reactive properties from `config`, so a `config` change replaces values
  set by attribute.

## Verification

- Run `npm run test:unit` from the repo root (`tests/unit/*.test.js`, Node test runner).
- Unit tests that render or load these components: `semantic-markup.test.js` (heading outline,
  `exportparts`), `schema-modernization.test.js`, `schema-nullable.test.js`,
  `tag-input.test.js` (`<tag-input>` converter and keys), `static-renderer.test.js`;
  `css-variables.test.js` checks every `var(--x)` read here is defined.
- Template rendering is also covered by `npm run test:component` and `npm run test:e2e`.
