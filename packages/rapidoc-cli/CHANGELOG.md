# @rapidoc/cli

## 3.0.0

### Patch Changes

- f0f42be: Updated dependencies to their latest patch and minor releases: Astro 7.5.4, Hono 5.0.6, Ajv 8.21.0, marked 18.4.5, js-yaml 5.6.2, `@apidevtools/json-schema-ref-parser` 16.1.12 and `@clack/prompts` 1.9.1.
- Updated dependencies [4db4ad0]
- Updated dependencies [facd0b0]
- Updated dependencies [3db89c0]
- Updated dependencies [b6256bd]
- Updated dependencies [b6f3a37]
- Updated dependencies [9af86fe]
- Updated dependencies [f0f42be]
- Updated dependencies [7df0443]
- Updated dependencies [0817ea7]
- Updated dependencies [5937ec2]
- Updated dependencies [9da0406]
- Updated dependencies [7a0282c]
- Updated dependencies [7a0282c]
- Updated dependencies [57783e9]
- Updated dependencies [1155abb]
- Updated dependencies [2e23bd1]
- Updated dependencies [cc9a99e]
- Updated dependencies [5d8f14d]
- Updated dependencies [89c743f]
- Updated dependencies [35f23de]
- Updated dependencies [35f23de]
- Updated dependencies [9da0406]
- Updated dependencies [9da0406]
- Updated dependencies [bad2bcb]
- Updated dependencies [63cd610]
- Updated dependencies [871bb40]
- Updated dependencies [8019bcb]
- Updated dependencies [85845e0]
- Updated dependencies [42be9b8]
- Updated dependencies [de1d80c]
  - rapidoc@16.3.0
  - @rapidoc/portal@3.0.0
  - rapipdf@4.0.2
  - @rapidoc/server@3.0.0
  - @rapidoc/mock@3.0.0
  - @rapidoc/mcp@3.0.0
  - create-rapidoc@3.0.0

## 2.5.0

### Patch Changes

- Updated dependencies [741d0de]
- Updated dependencies [025465c]
- Updated dependencies [310e4d0]
  - rapidoc@16.2.0
  - create-rapidoc@2.5.0
  - @rapidoc/mcp@2.5.0
  - @rapidoc/mock@2.5.0
  - @rapidoc/portal@2.5.0
  - @rapidoc/server@2.5.0

## 2.4.0

### Patch Changes

- cc2a575: An API can have its own RapiDoc attributes, under `apis[].rapidoc`: for example `generate-missing-tags` for the one spec without tags, or `allow-try: false` for one API. They are added to those of the portal's `rapidoc:` and win over them.
- Updated dependencies [cc2a575]
- Updated dependencies [43dfced]
  - @rapidoc/portal@2.4.0
  - create-rapidoc@2.4.0
  - rapidoc@16.1.0
  - @rapidoc/mcp@2.4.0
  - @rapidoc/mock@2.4.0
  - @rapidoc/server@2.4.0

## 2.3.0

### Patch Changes

- Updated dependencies [9322807]
- Updated dependencies [4e0fd69]
- Updated dependencies [9537fdc]
- Updated dependencies [4e0fd69]
- Updated dependencies [e4caa41]
- Updated dependencies [2876f17]
- Updated dependencies [a268df1]
- Updated dependencies [1460e5d]
  - @rapidoc/portal@2.3.0
  - create-rapidoc@2.3.0
  - @rapidoc/mcp@2.3.0
  - @rapidoc/mock@2.3.0
  - @rapidoc/server@2.3.0

## 2.2.0

### Patch Changes

- Updated dependencies [c59af6f]
- Updated dependencies [372c2fd]
  - rapidoc@16.0.2
  - @rapidoc/portal@2.2.0
  - create-rapidoc@2.2.0
  - @rapidoc/mcp@2.2.0
  - @rapidoc/mock@2.2.0
  - @rapidoc/server@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [0c2aceb]
- Updated dependencies [c8995a9]
- Updated dependencies [751411a]
- Updated dependencies [751411a]
  - rapidoc@16.0.1
  - @rapidoc/portal@2.1.0
  - @rapidoc/mcp@2.1.0
  - create-rapidoc@2.1.0
  - @rapidoc/mock@2.1.0
  - @rapidoc/server@2.1.0

## 2.0.0

### Major Changes

- b4e5e15: RapiDoc 16. `sort-tags`, `sort-endpoints-by`, `sort-schemas` and `show-badges-in-nav-bar` in a portal's `rapidoc:` block are an error that says what to use instead; the options `sortTags`, `sortSchemas`, `sortEndpointsBy` and `showBadgesInNavBar` of `@rapidoc/prerender` are gone. `x-taggroups` in a spec is no longer read: use `x-tagGroups`. See [Upgrading from 1.x to 2.0](https://portal.rapidocui.com/docs/getting-started/upgrading-to-2-0/).

### Patch Changes

- Updated dependencies [b4e5e15]
- Updated dependencies [b4e5e15]
- Updated dependencies [b4e5e15]
  - @rapidoc/portal@2.0.0
  - @rapidoc/mcp@2.0.0
  - rapipdf@4.0.1
  - rapidoc@16.0.0
  - @rapidoc/server@2.0.0
  - create-rapidoc@2.0.0
  - @rapidoc/mock@2.0.0

## 1.5.0

### Patch Changes

- Updated dependencies [4cd93c6]
- Updated dependencies [017f8dd]
  - @rapidoc/portal@1.5.0
  - rapidoc@15.6.0
  - create-rapidoc@1.5.0
  - @rapidoc/mcp@1.5.0
  - @rapidoc/mock@1.5.0
  - @rapidoc/server@1.5.0

## 1.4.0

### Minor Changes

- c147766: API reference pages show one tag at a time: the default `render-style` is now `tag`. A tag's page has its description and all its operations, with links to the previous and next tag, and big APIs show much sooner. Moving to another tag changes the address without loading a page, and Back returns. For the whole API on one page, as before, set `render-style: read` under `rapidoc:`. Portals that set `render-style` keep theirs.

  - Operations without a tag have a page, `/apis/<id>/general`. Before, they were linked on the API's overview; those links still work. When 50 or more operations of an API have no tag, `rapidoc build`, `dev` and `validate` print a note.
  - The version picker, and the link to the current version, go to the tag the reader has moved to, not the one the page was opened on.
  - New portals from `rapidoc init` and `npm create rapidoc` start with `render-style: tag`.

- b6c47bb: `rapidoc preview --render-style <read|view|focused|tag>` picks how the spec is laid out.

### Patch Changes

- Updated dependencies [c147766]
- Updated dependencies [d1e138b]
- Updated dependencies [88198a9]
- Updated dependencies [c147766]
- Updated dependencies [bc11e01]
- Updated dependencies [b6c47bb]
- Updated dependencies [b6c47bb]
- Updated dependencies [bc11e01]
  - rapidoc@15.5.0
  - @rapidoc/portal@1.4.0
  - @rapidoc/mcp@1.4.0
  - create-rapidoc@1.4.0
  - @rapidoc/mock@1.4.0
  - @rapidoc/server@1.4.0

## 1.3.0

### Minor Changes

- 3f10b8c: `rapidoc pdf` names its options as `<rapi-pdf>` does: `--cover-title` for the cover's title, and `--schema-style tree` for the default. `--title` and `--schema-style object` keep working.
- 3f10b8c: `rapidoc pdf` has `--theme` (`modern`, the default, `plain` or `classic`) and `--logo` (an SVG, PNG or JPEG file or URL for the cover page). The command now needs `rapipdf` 4, whose default PDF also looks different: see its release notes.
- 3f10b8c: The PDF's own words, such as "Request" and "Contents", can be in German, French, Spanish, Portuguese (Brazil) or Russian: `language="de"` on `<rapi-pdf>`, `language` in `rapipdf/node`, and `rapidoc pdf --language de`. Your own `labels` go over them. The titles of the parameter tables have a label each (`pathParameters`, `queryParameters`, `headerParameters`, `cookieParameters`), so they can be translated in full.
- 3f10b8c: Loading a spec is safer and tells you what went wrong:

  - **Security:** a spec loaded from a URL with `rapipdf/node` or `rapidoc pdf` can no longer put a local file into the PDF through a `$ref` such as `../../../file.yaml`.
  - The relative `$ref`s of a spec loaded from a URL are followed, and there is no limit of 20 files any more.
  - **Breaking:** when a `$ref` points to a file that can't be loaded, or to a part that isn't in it, no PDF is made and the error names each one. Before, the PDF was made without them. The same goes for a relative `$ref` in a spec given as text or as an object, which has no location to start from.
  - An error says why: the server's status, the line of a YAML mistake, or that the page is not a spec.

- 3f10b8c: The PDF's table of contents can list operations by summary instead of method and path: `toc-style="summary"` on `<rapi-pdf>`, `tocStyle` in `rapipdf/node`, and `rapidoc pdf --toc-style summary`. The default stays `path`. Operations have their number in the contents, the same as in their headings (`1.2`). A long path in the contents now continues under the path instead of under the method, and the methods are a little smaller.

### Patch Changes

- c7864ea: `rapidoc pdf` stops with an error when `-o` names the spec, or another file the PDF is made from, instead of overwriting it.
- d0dac14: Updated dependencies, among them Astro 7.5, Starlight 0.43, Markdoc 0.7, Hono 5 (in the server and the mock server), marked 18.4, pdfmake 0.3.16 and the Scalar OpenAPI parser.
- d0dac14: `rapidoc lint` lints a spec with a repeated operationId or parameter again. Since version 0.1.21 of the spec validator, such a spec was reported as invalid and its other rules did not run, whatever severity you gave `operation-operationId-unique` and `operation-parameters-unique`. `rapidoc validate` now reports both as errors.
- Updated dependencies [d1e20c3]
- Updated dependencies [d0dac14]
- Updated dependencies [3009438]
- Updated dependencies [5c1c4be]
- Updated dependencies [d26d14a]
- Updated dependencies [5bf7c71]
- Updated dependencies [21bf14a]
- Updated dependencies [bc4baae]
- Updated dependencies [3100de1]
- Updated dependencies [3f10b8c]
- Updated dependencies [c7864ea]
- Updated dependencies [3f10b8c]
- Updated dependencies [3f10b8c]
- Updated dependencies [2efdc49]
- Updated dependencies [3f10b8c]
- Updated dependencies [3f10b8c]
- Updated dependencies [3f10b8c]
- Updated dependencies [3f10b8c]
- Updated dependencies [3f10b8c]
- Updated dependencies [b05d74d]
- Updated dependencies [d1e20c3]
  - rapidoc@15.4.0
  - rapipdf@4.0.0
  - @rapidoc/portal@1.3.0
  - @rapidoc/server@1.3.0
  - @rapidoc/mock@1.3.0
  - @rapidoc/mcp@1.3.0
  - create-rapidoc@1.3.0

## 1.2.0

### Patch Changes

- Updated dependencies [e67e485]
- Updated dependencies [61ca756]
- Updated dependencies [2c1c38c]
- Updated dependencies [60801ff]
- Updated dependencies [9f1e58c]
  - @rapidoc/portal@1.2.0
  - rapidoc@15.3.0
  - @rapidoc/mcp@1.2.0
  - create-rapidoc@1.2.0
  - @rapidoc/mock@1.2.0
  - @rapidoc/server@1.2.0

## 1.1.3

### Patch Changes

- Updated dependencies [f9d42c8]
  - rapidoc@15.2.1
  - rapipdf@3.0.4
  - create-rapidoc@1.1.3
  - @rapidoc/mcp@1.1.3
  - @rapidoc/mock@1.1.3
  - @rapidoc/portal@1.1.3
  - @rapidoc/server@1.1.3

## 1.1.2

### Patch Changes

- Updated dependencies [3f23682]
  - rapidoc@15.2.0
  - create-rapidoc@1.1.2
  - @rapidoc/mcp@1.1.2
  - @rapidoc/mock@1.1.2
  - @rapidoc/portal@1.1.2
  - @rapidoc/server@1.1.2

## 1.1.1

### Patch Changes

- Updated dependencies [1003943]
  - rapidoc@15.1.1
  - rapipdf@3.0.3
  - create-rapidoc@1.1.1
  - @rapidoc/mcp@1.1.1
  - @rapidoc/mock@1.1.1
  - @rapidoc/portal@1.1.1
  - @rapidoc/server@1.1.1

## 1.1.0

### Minor Changes

- 6ced30f: Arazzo validation covers the rules the specification states in its text: a parameter repeated by name and `in`, a `reference` that does not resolve, an unqualified `operationId` with more than one source description, an `operationPath` or `channelPath` that is not a source and a JSON pointer, a `requestBody` on a step that calls a workflow, a `dependsOn` naming a step that does not exist, `in` on an action's parameter, a `jsonpath` condition that is a comparison instead of a query, and `action`, `correlationId` and `$message` on a step that is not an AsyncAPI step. `rapidoc validate` also checks an AsyncAPI step's `operationId` and `action` against its AsyncAPI document. Fixed: `$workflows.<id>.steps.<stepId>` (Arazzo 1.1) was reported as an error; a criterion `type` object in a 1.0 document and a non-string replacement `value` in a 1.1 document were called invalid; and an invalid Arazzo 1.1 step listed errors of step kinds it was not written as.
- a091af7: Arazzo documents are checked for mistakes in their runtime expressions. `rapidoc validate checkout.arazzo.yaml` validates one Arazzo file: the document against the specification's schema for Arazzo 1.0 or 1.1 (unknown and missing fields, types, allowed values; a 1.0 document is told which of its fields are Arazzo 1.1), its structure, each expression's syntax (`$steps.placeOrder.output.id` for `.outputs.`, `$statuscode`), the steps, outputs, inputs, workflows, source descriptions and components the expressions name, and each step's `operationId` or `operationPath` against its OpenAPI document, with file, line, column and a "did you mean" for a near miss, also as `--format json` or `sarif`. `rapidoc flow run` makes the same checks first: a workflow with such a mistake does not run (exit code 3) instead of running with empty values. `<rapi-flow>` and the portal build report them too, since `validateArazzo` of `@rapidoc/mcp` now includes them; it also exports `resolveOperation` and `parseWorkflowRef`. A step with `channelPath` (an AsyncAPI step of Arazzo 1.1) is a valid step that the runner reports as not supported.
- f528a0c: RapiFlow runs workflows of other Arazzo files: a step that calls `$sourceDescriptions.<name>.<workflowId>`, where `<name>` is a `type: arazzo` source, runs that workflow as a call within one file does, in `rapidoc flow run`, in `<rapi-flow>` and in exported MCP servers. The other file is loaded with its own OpenAPI sources (the same file as one already loaded shares its name and server) and its own Arazzo sources, up to 16 deep; a loop is reported. Its workflows run only when called. The diagram labels the step with the file and the workflow, and clicking it opens that file at that workflow, with a **Back to** button. `report.html` holds the called files too. A recorded run lists a calling step right after its own steps, also when it ended in the millisecond the next step started.
- 2fc8783: `rapidoc flow run` writes its report (`--json-output`) as CTRF, the open Common Test Report Format, so tools that read CTRF show a run; RapiDoc's own fields (attempts, requests, responses) are under `extra["rapidoc.flow"]`. It also writes JUnit XML (`--junit-output`) and a HAR file of every request and response (`--har-output`), or all outputs into one folder (`--output-dir`); in GitHub Actions it annotates the failed step's line in the Arazzo file and writes a job summary. New `beforeRequest` and `afterResponse` hooks change each request of a workflow run (sign it, say) and read each response, with one module for `rapidoc flow run --hooks` and `<rapi-flow>`'s new `hooks` property; `<rapi-flow>` also fires `before-step` and `step-end` events.
- 011a355: New `rapidoc flow run`: runs Arazzo workflows against an API as tests in CI, with credentials from `RAPIDOC_FLOW_AUTH_*` variables, secrets masked, a JSON report (`--json-output`) and exit codes for passed (0), failed (1) and could not run (3).
- 90eb7c1: `rapidoc flow run --mock` runs Arazzo workflows against RapiMock, started for every source without `--server` (stateful, with a step's `x-mock-server-status-code` as `Prefer: code=`), and `--from-report` runs a `report.json`'s workflows again with the inputs it recorded. `rapidoc mock --har <file>` plays back the responses a HAR file recorded, matched by method, path and order; a `flow run` HAR now names each request's source (`_source`, `log._servers`), so each source is served under `/<source>` to replay a run offline.
- 4020fd6: `<rapi-flow>` with a report marks the workflows the report has no run of (○, "Not in the recorded run") in the dropdown and the side list, counts the report's results under **Workflow run report**, the report's file name and when the run started (part `report-tally`) and says so above such a workflow's diagram (part `not-run`), so a report of a few of a file's workflows doesn't read as the rest failing. A workflow that could not run (missing inputs, a server it can't reach, something in the file that can't run) is marked with an orange ⚠ instead of the red ✗ of a failed one, also in `report.html`.
- b52cec3: RapiFlow runs `regex` and `jsonpath` success criteria (RFC 9535 queries), steps that call another workflow of the same document (`$outputs`, `$workflows.<id>.outputs`), and an `authenticate` hook that supplies a security scheme's credentials, asked once per run and again after a 401; `<rapi-flow>`'s `hooks` property takes it too. `rapidoc flow run` checks each response against the step's OpenAPI operation (status code, content type, required headers, schema), with `--severity` and `--allow-additional-properties`; adds `--fill-requests`, `--coverage`, mTLS with `--client-cert`, `--client-key` and `--ca-cert`, and Redocly Respect's `--max-fetch-timeout` and `--execution-timeout` as other names for the timeouts.
- 6f8833f: Failures say what was expected and what came back: a server that can't be reached says why ("connection refused", "host not found"), a schema mismatch gives each value found and what the schema expects, a step without criteria, the status, content type and header checks, a path parameter with no value (traced to the step's expression), a called workflow and missing inputs (with the `--input` to pass) are worded the same way. A failed success criterion now says what the step found: "expected $statusCode == 200, got HTTP 503", "expected $response.body#/status == 'approved', got 'placed'", in every output of `rapidoc flow run`, in `<rapi-flow>`'s run panel and in an exported MCP server's errors. RapiFlow shows recorded runs. `<rapi-flow report-url="report.json">` (or `run.har`, or `showReport()`) draws a `rapidoc flow run` result on the diagram, each step passed, failed or not reached with its number of attempts, and lists every attempt's request and response as the Recorded run; Run live switches to running in the page and Show recorded run switches back. The Live run panel says where the run's requests will go. Each log entry shows how long it took, and Expand all / Collapse all opens or closes every entry. The workflow dropdown is labelled Workflow. With a report, the workflow picker marks each workflow passed, failed or not run; `workflow-list="side"` lists the workflows, numbered, in a column beside the diagram (the dropdown where the element is narrow), and picking one fires `workflow-change`; `workflow-list="none"` leaves the choice to the page. `allow-report-drop="true"` takes a dropped report file. `rapidoc flow run --output-dir` also writes `report.html` (or `--html-output <file>`): one self-contained page, the "RapiFlow report", with a card per workflow (grouped by Arazzo file when the run has several) in a column beside `<rapi-flow>`, which shows the chosen one's run, expanded. Arazzo diagrams take step notes (`stepBadges`) and style `rf-passed`, `rf-failed` and `rf-skipped` steps.

### Patch Changes

- 9c6619c: RapiFlow fixes after a review of `rapidoc flow run`. The run: a `--server` name that is no source of the files run is an error (exit 2), and an `--input` no workflow declares is a warning; two files that give different APIs the same source name each keep their own server, coverage and HAR entries (the second is `<file>_<name>`); the schema check no longer fails valid bodies of `oneOf`/`anyOf`/`allOf` schemas, and says when a schema can't be read; secrets are also masked where a URL, a form body or JSON writes them encoded; with `--client-cert`, a redirect to another origin gets no `Authorization` or `Cookie` header; `--har-output` without `--json-output` is written where asked; a step that reads `$workflows.<id>` of a workflow that has not run fails and says so, instead of sending an empty value; a hook that stops a called workflow stops the calling one; a timeout while a response body arrives is worded as a timeout; `RAPIDOC_FLOW_VERBOSE` and `RAPIDOC_FLOW_SECRETS_MASKING` are read; timeouts over 2,147,483,647 ms are refused. The reports: JUnit gives a failed workflow with no failed step a failure of its own, and its failure `type` is the check that failed; the terminal's `passed N steps` counts steps, not attempts. `<rapi-flow>`: a report that is removed or can't be read clears the recorded run; a report of another Arazzo file, a browser's HAR or another tool's CTRF is said to be that; a HAR shows a 401 re-send as one attempt and marks calling steps; an input that is not a value of its type is sent as typed, as the CLI sends it. `rapidoc mock --har` leaves out responses with a status that can't be played back. `@rapidoc/mcp` adds `loadOpenApiSources`, `loadArazzoSources`, `createSourceRegistry`, `SourceLoadError`, `coerceInput` and `pickStatusCode`, a `failure` object on a failed workflow result and `failedBy` on step events. A step of a workflow called from another Arazzo file now has its `operationId` in the reports, gets its `x-mock-server-status-code` with `--mock`, and is annotated on the line of the step that called it.

  Generated MCP servers word failures differently for the model that reads them: a request that could not be sent reads `could not reach <host>: <reason>` (was `Request failed: …`), a workflow's missing inputs read `missing inputs a, b` (was `Missing input a, b`), and a step without success criteria that gets an error status reads `expected a 2xx status (the step has no success criteria), got HTTP <status>`. A prompt or test that matches the old sentences needs the new ones.

- Updated dependencies [6ced30f]
- Updated dependencies [a091af7]
- Updated dependencies [4780430]
- Updated dependencies [f528a0c]
- Updated dependencies [2fc8783]
- Updated dependencies [90eb7c1]
- Updated dependencies [4020fd6]
- Updated dependencies [b52cec3]
- Updated dependencies [9c6619c]
- Updated dependencies [6f8833f]
- Updated dependencies [01dac35]
- Updated dependencies [89c1321]
  - @rapidoc/mcp@1.1.0
  - rapidoc@15.1.0
  - rapipdf@3.0.2
  - @rapidoc/mock@1.1.0
  - create-rapidoc@1.1.0
  - @rapidoc/portal@1.1.0
  - @rapidoc/server@1.1.0

## 1.0.0

### Major Changes

- aa3c878: RapiDoc and its family, in sync: RapiDoc Portal and the RapiDoc CLI (with the server, the mock, the prerenderer, the MCP builder and `create-rapidoc`), the integration contract (`@rapidoc/embed`) and RapiDoc for Hono, Express and Fastify were reviewed end to end together with `rapidoc` 15 and are 1.0.0, a new start for the family. The same names for the same things, one sidebar from `<rapi-doc>` to the portal, and safer defaults everywhere; names that were wrong or unclear were corrected once, with no old spellings kept: the portal site's "Upgrading from 0.2 to 1.0" page lists every change. From here they follow semver: a breaking change to the config, the CLI, the integration contract or an integration's options comes only in a new major version.

### Patch Changes

- aa3c878: `rapidoc lint` has fifteen more rules. Mistakes that break Try and the mock: `no-ambiguous-paths`, `operation-parameters-unique`, `path-not-include-query`, `no-enum-type-mismatch` (errors by default), `no-path-trailing-slash`, `no-empty-servers`, `no-server-trailing-slash`, `no-required-undefined-properties` and `description-html-removed`, which reports HTML in a description that the reference removes (warnings). Conventions, off by default: `operation-singular-tag`, `tags-alphabetical`, `no-http-verbs-in-paths`, and three that need no setting because they hold names to the casing most of the spec already uses: `property-casing-consistent`, `parameter-casing-consistent` and `operationId-casing-consistent`.
- aa3c878: MCP servers read their settings from `MCP_` variables only, the same in an exported server, `rapidoc mcp serve` and the `/mcp` endpoint of `rapidoc serve`: a security scheme's credential is `MCP_AUTH_<SCHEME>` (`MCP_AUTH_<SCHEME>_USERNAME` and `MCP_AUTH_<SCHEME>_PASSWORD` for HTTP Basic), the base URL is `MCP_BASE_URL` (`MCP_BASE_URL_<SOURCE>` each when a server has several APIs) and the host allow-list is `MCP_EXTERNAL_HOSTS`. The old names (`<SCHEME>`, `API_KEY`, `API_BASE_URL`, `EXTERNAL_HOSTS`) are no longer read, so a scheme called `token` or `path` can no longer send `$TOKEN` or `$PATH` to an API, and two schemes that would share a variable stop the export with a message. Tool names are now always valid and stable: at most 64 characters, never empty for a non-Latin `operationId`, and a name two operations share ends in a short hash of the operation instead of `_2`, so reordering the spec renames nothing. Every operation is a tool with all its parameters; a `GET` becomes an MCP resource as well only with `x-mcp-resource: true`, no longer because of its path. Swagger 2.0 specs get HTTP Basic for `type: basic` and a form body for `formData` parameters. A spec with a relative server URL or none is resolved against the address it was loaded from; read from a file, the manifest has no base URL, `rapidoc mcp export` and `rapidoc mcp serve` say that one is required, and a tool call without one fails with that message instead of calling `http://localhost`. The runtime refuses a manifest version it does not know, `<rapi-doc>`'s `mcp` attribute shows the export button for `true` only, and `@rapidoc/mcp` no longer exports `parseMcpEnabled`.
- aa3c878: Clean-up before 1.0, with no old names kept. Markdoc tags: `{% api-operation %}` takes the API's id as `api` (was `spec`), `{% workflow %}` takes the `workflows:` entry's id as `document` (was `file`), `{% tab %}` takes `label` only (`name` is gone), and `{% card-grid columns=N %}` now sets the number of columns (1 to 4, default 3; it was ignored and always 2). An old attribute fails the build as an unknown attribute. `@rapidoc/portal` no longer exports the unused second Markdoc renderer (`compileMarkdoc`, `compileDocFile`, `createMarkdocConfig`, `markdocTags`, `extractHeadings`, the `./markdoc` subpath) or `searchRecords`; `resolveConfig` replaces `normalizeConfig` as the config helper. The header and footer for a page with its own document are imported under their real names, `@rapidoc/portal/components/PortalPageHeader.astro` and `PortalPageFooter.astro` (were `PortalHeader.astro` and `PortalFooter.astro`), and the paths the build's workspace imports moved under `@rapidoc/portal/internal/`. Without `site.url`, pages no longer get a canonical link and a sitemap on the placeholder domain `developer.portal`: a build has neither and prints one note that both need `site.url`. `rapidoc migrate` takes the project folder (`rapidoc migrate [dir]`) and `--force` / `-f`; when `rapidoc.config.yaml` exists and it cannot ask (no terminal, or `--yes`), it stops unless `--force` is given. `@rapidoc/cli` has an `exports` field: it is a command, and none of its files can be imported. New portals from `create-rapidoc` and `rapidoc init` use the new attribute names.
- aa3c878: Security fixes. `@rapidoc/server`: the sign-in cookie, which `/_rapidoc/auth/login` gives any visitor, was accepted as a session, opening pages for all signed-in readers without signing in (pages limited to groups or emails were not affected); every sealed cookie and token now has one use. The server also refuses a build whose `protected/` folder has no `rapidoc-server.json`, needs a public URL (`site.url` or `RAPIDOC_PUBLIC_URL`) to sign readers in anywhere but `localhost`, limits request bodies, and sends `frame-ancestors` (`RAPIDOC_FRAME_ANCESTORS`), referrer and HSTS headers. `rapidoc` and `@rapidoc/prerender`: HTML in descriptions is reduced to a fixed list of elements and attributes, in every browser and in pre-rendered pages, where it was not sanitized at all; `javascript:` addresses from a spec are no longer links; a spec value can no longer pass for a template in the prerenderer. `rapidoc build` refuses an output folder that is, holds or is inside a source folder (`--out-dir public` emptied `public/`). `rapidoc mock` and `rapidoc dev` listen on `localhost` by default (`--host 0.0.0.0` for a container or a shared server; `dev` has `--host` now), and the mock takes an imported spec only from a program on its machine or its own page, never from another site's page or through a proxy, and does not let it read other local files.
- aa3c878: Clean-up of the server's and the mock's JavaScript API and a few behaviours before 1.0. `createApp()` and `startServer()` of `@rapidoc/server` return a `summary` (mode, paths, public URL, issuer, client ID, `providerReady`, counts of protected files and zones, MCP tools) in place of the internal `settings` object and the separate `mcp` value, so no secret can be read from what they return; `loadSettings` is no longer exported. `rapidoc serve` now starts when the sign-in provider is down: public pages are served, sign-in ends on the sign-in error page, and the server finds the provider again when a reader signs in; a wrong issuer still stops the start. `/_rapidoc/access/check` no longer tells a signed-out reader which paths exist, and the server's log has the reader's id only, not the email. `@rapidoc/mock` exports only `createMockApp`, `startMockServer` and `DEFAULT_PORT`; neither function returns the token `verifier` any more, and the helpers `rapidoc lint` uses (`exampleError`, `configFor`, `statefulFindings`, `statefulReport`) moved to `@rapidoc/mock/internal`, which is not public API (`tokenScopes`, `CONTROL_PREFIX`, `CONFIG_FILE`, `STATEFUL_RULES`, `ImportError` and `isLocalCaller` are gone from the entry). In the mock, a `security` requirement that names a scheme the spec does not define now answers 401 (it was left open) with a warning at start, each API keeps at most 1000 `X-Mock-Session` sessions (the one used longest ago is dropped first), and a malformed percent-escape in a `/__mock` path answers 400, not 500.
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [f0c81ab]
- Updated dependencies [aa3c878]
- Updated dependencies [57367d1]
- Updated dependencies [708f82e]
- Updated dependencies [7c9a56d]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [543ef8d]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
  - rapidoc@15.0.0
  - @rapidoc/mcp@1.0.0
  - @rapidoc/server@1.0.0
  - @rapidoc/portal@1.0.0
  - create-rapidoc@1.0.0
  - @rapidoc/mock@1.0.0

## 0.2.6

### Patch Changes

- Updated dependencies [e18c68f]
- Updated dependencies [085fd99]
- Updated dependencies [c140a01]
- Updated dependencies [384844c]
- Updated dependencies [daa38ee]
- Updated dependencies [dff1c76]
- Updated dependencies [420a5ad]
- Updated dependencies [5389026]
- Updated dependencies [23aad8f]
- Updated dependencies [05c59b1]
- Updated dependencies [e18c68f]
- Updated dependencies [c7e7a4a]
  - rapidoc@14.2.1
  - @rapidoc/portal@0.2.6
  - @rapidoc/server@0.2.6
  - create-rapidoc@0.2.6
  - @rapidoc/mock@0.2.6
  - @rapidoc/mcp@0.2.6

## 0.2.5

### Patch Changes

- Updated dependencies [c138d53]
- Updated dependencies [6f8e0f7]
- Updated dependencies [6f8e0f7]
  - @rapidoc/mock@0.2.5
  - create-rapidoc@0.2.5
  - @rapidoc/mcp@0.2.5
  - @rapidoc/portal@0.2.5
  - @rapidoc/server@0.2.5

## 0.2.4

### Patch Changes

- 09b4d92: `rapidoc lint` has two rules for examples, both `warn` by default. `example-named-map` reports a media type's `example` that is a map of named examples (`example: { "Calendar": { ... } }`), which belongs under `examples`. `example-matches-schema` reports request and response examples that do not fit their schema; it reads schemas with `@rapidoc/mock`, and where that package is not installed the rule is skipped and lint says so.
- 3b12e51: `rapidoc lint --stateful` reads `mock.config.yaml` (beside the spec or in the folder, or `--mock-config <file>`): what you have stated there, a resource's key or an operation's action, is no longer reported. An entry of the file that no longer fits the spec is reported as `mock-config`. The file is read only when a `stateful-*` rule is on.
- 82c16a8: `rapidoc lint --stateful` reports what the stateful mock (`rapidoc mock --stateful`) had to assume about a spec or could not map, at its place in the spec: a resource without a visible key, a list filter that matches no field, a write that fits no resource, a reference to a resource the spec doesn't have, records described by an inline schema, and other assumptions about operations. These are seven `stateful-*` rules, off by default; `--stateful` turns six on as warnings, and each can be set by name. They need `@rapidoc/mock` installed.
- dd4fae4: The lint engine can summarise a result: its rules are grouped into categories (names and URLs, documentation, responses, examples, security, housekeeping, mock state), with the errors and warnings of each and the share of checks that passed. The Rapi Mock site's spec check shows it; `rapidoc lint` prints what it printed before.
- 9526d92: `rapidoc lint` has three new rules, all warnings by default: `parameter-description` (a parameter without a description), `response-error-schema` (a 4xx or 5xx response that should say what went wrong but has no schema; 401, 403, 404 and a few others may go without) and `schema-oneof-discriminator` (a `oneOf` or `anyOf` between object schemas with nothing to tell them apart). A spec that passed `--strict` may now fail it: turn a rule off with `--rule <name>=off` or `lint.rules` in the config.
- 89c3d74: `rapidoc mock --stateful` reads `mock.config.yaml` beside the spec: your corrections to what the mock worked out. `resources.<Name>.key` names a resource's key, and a dotted path such as `metadata.name` reaches inside the record; `operations.<id>` sets an operation's `resource`, `action` and where its `key` comes from (`path.x`, `query.x`, `body.x`), or `action: none`. With several APIs the sections go under `apis.<api id>`. An entry that no longer fits the spec is skipped and named when the mock starts. `--mock-config <file>` names another file.
- 609632a: `rapidoc mock` has its own endpoints under `/__mock`, for tests in any language: `GET /__mock/health` (ready check), and with `--stateful` `POST /__mock/reset` (back to the seed data), `GET /__mock/state` (the stored records, down to one record), `POST /__mock/snapshot` and `POST /__mock/restore` (save the records and put them back, or load data a test wrote). They follow the `X-Mock-Session` header. An API can no longer have the id `__mock`.
- 90d213f: `rapidoc mock` serves OpenAPI 3.2 `QUERY` operations and the methods under `additionalOperations` (`PURGE`, `COPY`, ...): routed, validated, listed in `Allow` on a 405 and allowed by CORS. It warns at start about a method Node's HTTP server can't receive.
- 90d213f: `rapidoc mock` loads OpenAPI 3.2 specs and streams `itemSchema` responses (Server-Sent Events, JSON Lines, JSON Text Sequences) one item at a time, `--stream-interval` apart (default 300 ms): the example's items (`dataValue` lists and `serializedValue` text are read), else five generated items with numbered ids. JSON Lines request bodies are checked line by line against their `itemSchema`.
- 3d4aa05: `rapidoc mock` takes a spec's http(s) address as well as a file: `rapidoc mock https://example.com/orders-api.yaml` serves it under `/orders-api`, read once at start, with the files its relative `$ref`s name on the same server. An address on `localhost` or a private network works when you name it (your API server's own `/openapi.json`); a `$ref` from a spec to such an address is still refused. The Mock UI's header also stays on one row on any screen wider than a phone's.
- 6147dd3: `rapidoc mock --stateful` keeps state for more operations: lists and creates under a parent path (`/grants/{grant_id}/calendars`), and operations that return a part of the record's schema (a list of `calendar_common` where a read returns `calendar`). Paging, sorting and field-selection parameters such as `page_token`, `orderBy` and `select` no longer mark a list for review.
- e6f9abc: `rapidoc mock --stateful` keeps a record under the parent its path names, also when the record has no field for it: a comment created at `/articles/{slug}/comments` is listed and found under that article only. Seeded records of such a resource start under a few of the seeded parents, not under every one.
- 4f09606: `rapidoc mock --stateful` seeds more readable records. Schemas written with `allOf` now get named values, sequential ids and every enum value, as other schemas do. A field with a `pattern` gets a readable value when one fits (a person's name in a pattern for names). Records after the first follow the shape of a field's example where the schema says no more: a date, digits, an id of the same form, a number of that size, or the example itself for a short value such as a status.
- b2fb27e: `rapidoc mock --stateful` keeps data like a real server: it works out resources, keys and relations from the spec, seeds each resource with records (`--rows`, default 10) whose references point at each other, and then creates, updates and deletes change stored records that reads and lists return, in the response shape the spec defines. Operations that fit no resource answer as before. An `X-Mock-Session` header gives a caller its own copy of the data.
- 9a964fb: The Mock UI has detail pages. A resource's About tab shows its fields with how each is seeded ("a first name", "the id of an Owner record", "shaped like the example"), its links to other resources, the operations on it, and generates a sample record without storing it. An operation's Details page says what the mock does for it in a sentence, what it uses each parameter for, what the request and each response hold, and shows a sample response. The same is available as JSON under `GET /__mock/model/<api>/resources/<Resource>` (and `/sample`) and `GET /__mock/model/<api>/operations/<id>`.
- 79e51fb: The Mock UI has a Lint section and a Lint card on its Dashboard: what `rapidoc lint --stateful` finds in the spec, with the share of checks that passed, the categories and rules, and every finding, each view with its own address. `rapidoc mock --stateful` lints a spec when the page first asks; the result is also at the new control endpoint `GET /__mock/lint/<api id>`. `createMockApp` takes the linter as its `lint` option (the mock has no lint rules of its own), and `/__mock/settings` says whether there is one.
- 9d8672f: The Mock UI (`/__mock/ui`) is now an app with a sidebar: a Dashboard per API, Resources, Operations (grouped by path or by resource) and Settings, each with its own address. Settings makes new seed data with another number of records or seed, and sets a response delay. `rapidoc mock --delay <ms>` waits before every API response; `GET` and `PATCH /__mock/settings` read and change it while the mock runs, and `POST /__mock/reset` with `{ "rows": 25, "seed": 7 }` makes new seed data.
- b745c60: `rapidoc mock --stateful` serves a Mock UI at `/__mock/ui`: per API, the resources with their records in a table you can filter and sort, and every operation with its label (stateful, needs review with the reason, static), plus a reset button and a session field. `GET /__mock/model` returns the same as JSON.
- Updated dependencies [5f050fe]
- Updated dependencies [90d213f]
- Updated dependencies [cc15663]
- Updated dependencies [09b4d92]
- Updated dependencies [3b12e51]
- Updated dependencies [82c16a8]
- Updated dependencies [90d213f]
- Updated dependencies [705116b]
- Updated dependencies [89c3d74]
- Updated dependencies [dcecc2c]
- Updated dependencies [609632a]
- Updated dependencies [316c279]
- Updated dependencies [ffdf370]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [3d4aa05]
- Updated dependencies [6147dd3]
- Updated dependencies [e6f9abc]
- Updated dependencies [4f09606]
- Updated dependencies [b2fb27e]
- Updated dependencies [a84c379]
- Updated dependencies [90d213f]
- Updated dependencies [bf984c7]
- Updated dependencies [9a964fb]
- Updated dependencies [79e51fb]
- Updated dependencies [34b2a83]
- Updated dependencies [34b2a83]
- Updated dependencies [9d8672f]
- Updated dependencies [b956bb0]
- Updated dependencies [f1d276f]
- Updated dependencies [b745c60]
- Updated dependencies [93c5415]
- Updated dependencies [5f050fe]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
  - rapidoc@14.2.0
  - rapipdf@3.0.1
  - @rapidoc/mock@0.2.4
  - @rapidoc/mcp@0.2.4
  - create-rapidoc@0.2.4
  - @rapidoc/portal@0.2.4
  - @rapidoc/server@0.2.4

## 0.2.3

### Patch Changes

- Updated dependencies [98324b0]
- Updated dependencies [0bf29c6]
- Updated dependencies [94dccbd]
- Updated dependencies [c291fe9]
  - rapidoc@14.1.0
  - @rapidoc/portal@0.2.3
  - create-rapidoc@0.2.3
  - @rapidoc/mcp@0.2.3
  - @rapidoc/mock@0.2.3
  - @rapidoc/server@0.2.3

## 0.2.2

### Patch Changes

- f4364a5: New command `rapidoc pdf <spec>`: writes the API reference of a spec as a PDF (a cover page, a table of contents, the security schemes and every operation), the document `<rapi-pdf>` makes in the browser. Options choose the sections, the schema style, title, footer, colors, labels (`--labels`, for another language) and fonts (`--font`, for text Roboto has no glyphs for). It needs `rapipdf` 3 installed next to the CLI.
- Updated dependencies [43a6655]
- Updated dependencies [f4364a5]
- Updated dependencies [a6748e6]
  - rapidoc@14.0.0
  - rapipdf@3.0.0
  - @rapidoc/portal@0.2.2
  - create-rapidoc@0.2.2
  - @rapidoc/mcp@0.2.2
  - @rapidoc/mock@0.2.2
  - @rapidoc/server@0.2.2

## 0.2.1

### Patch Changes

- 69f5544: `rapidoc mcp serve` and `rapidoc serve` read `EXTERNAL_HOSTS`, as the exported MCP server does: the hosts, comma-separated (`*` for any), that a workflow step's `x-operation` URL computed at run time may call besides those the workflow names. `@rapidoc/mcp` exports `externalHostsFromEnv`.
- d6837bc: MCP export: safer defaults and a host configuration that works as copied.

  - The host configuration file in the export is now `mcp.json` (was `claude_desktop_config.json`): the same `mcpServers` entry, under a name that is not tied to one app.
  - `mcp.json` gives `server.ts` an absolute path (a placeholder to replace in the browser export; the real path from `rapidoc mcp export`). A host starts the server from its own directory, so the relative path was not found.
  - `POST` tools no longer carry `destructiveHint: false`: the hint is left out, so hosts assume the tool may be destructive and can ask first.
  - `API_KEY` is a fallback only when the API has one security scheme. With several, each scheme needs its own variable, so one key is never sent as every scheme's credential.
  - A path argument of `.` or `..` is rejected, since URL parsing would resolve it to another path.
  - A server name that already ends in `-mcp` downloads as `<name>.zip`, not `<name>-mcp.zip` twice over (`my-api-mcp-mcp.zip`).
  - `/status` is no longer treated as reference data, and `x-mcp-resource: true | false` on an operation decides whether it is a resource or a tool.

- Updated dependencies [69f5544]
- Updated dependencies [69f5544]
- Updated dependencies [69f5544]
- Updated dependencies [bccc7a7]
- Updated dependencies [69f5544]
- Updated dependencies [d6837bc]
  - rapidoc@13.1.0
  - @rapidoc/mcp@0.2.1
  - @rapidoc/server@0.2.1
  - create-rapidoc@0.2.1
  - @rapidoc/mock@0.2.1
  - @rapidoc/portal@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [5066e13]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [3777ceb]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
  - rapidoc@13.0.0
  - @rapidoc/portal@0.2.0
  - @rapidoc/mcp@0.2.0
  - create-rapidoc@0.2.0
  - @rapidoc/mock@0.2.0
  - @rapidoc/server@0.2.0

## 0.1.7

### Patch Changes

- 20cd0f1: `RAPIDOC_MCP=off` turns off the MCP endpoint of `rapidoc serve`: no `/mcp` and no agent tokens, and the user menu hides its "connect an AI agent" section. `on` is the default; any other value stops the server, so a typo can't leave `/mcp` on. `rapidoc serve` says `MCP: off` when it starts.
- Updated dependencies [3927554]
- Updated dependencies [53ac5d2]
- Updated dependencies [20cd0f1]
- Updated dependencies [7cbc0b6]
  - @rapidoc/portal@0.1.7
  - rapidoc@12.3.0
  - @rapidoc/server@0.1.7
  - create-rapidoc@0.1.7
  - @rapidoc/mcp@0.1.7
  - @rapidoc/mock@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies [3d9a081]
- Updated dependencies [ae8e490]
  - @rapidoc/portal@0.1.6
  - @rapidoc/server@0.1.6
  - create-rapidoc@0.1.6
  - @rapidoc/mcp@0.1.6
  - @rapidoc/mock@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies [f823eae]
- Updated dependencies [7f698d8]
- Updated dependencies [5931b08]
- Updated dependencies [11e945c]
- Updated dependencies [3e15e56]
- Updated dependencies [ef165dc]
- Updated dependencies [2ddb480]
- Updated dependencies [918988a]
- Updated dependencies [6283526]
- Updated dependencies [0095bb9]
  - create-rapidoc@0.1.5
  - rapidoc@12.1.2
  - @rapidoc/portal@0.1.5
  - @rapidoc/mcp@0.1.5
  - @rapidoc/mock@0.1.5
  - @rapidoc/server@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies [c109c23]
- Updated dependencies [98c5872]
  - @rapidoc/portal@0.1.4
  - create-rapidoc@0.1.4
  - @rapidoc/mcp@0.1.4
  - @rapidoc/mock@0.1.4
  - @rapidoc/server@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies [691aeff]
- Updated dependencies [fa36d7d]
- Updated dependencies [9deb938]
  - rapidoc@12.1.1
  - @rapidoc/portal@0.1.3
  - create-rapidoc@0.1.3
  - @rapidoc/mcp@0.1.3
  - @rapidoc/mock@0.1.3
  - @rapidoc/server@0.1.3

## 0.1.2

### Patch Changes

- Updated dependencies [dd8998d]
  - create-rapidoc@0.1.2
  - @rapidoc/mcp@0.1.2
  - @rapidoc/mock@0.1.2
  - @rapidoc/portal@0.1.2
  - @rapidoc/server@0.1.2
