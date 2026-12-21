# AGENTS.md — `packages/rapidoc-cli` (Command Line Utility)

## 1. Package Scope & Identity

`packages/rapidoc-cli` provides the `rapidoc` command, the one tool users run: `rapidoc init` (scaffold a portal, optionally around existing OpenAPI files), `rapidoc dev` (local preview), `rapidoc build` (static portal build), `rapidoc serve` (serve a build with sign-in and access rules), `rapidoc mock` (mock server for the portal's APIs), `rapidoc validate` (OpenAPI validation, and Arazzo documents), `rapidoc lint` (what a portal needs beyond valid OpenAPI), `rapidoc bundle` (one file from a spec split over several), `rapidoc pdf` (a spec's reference as a PDF), `rapidoc preview` (one spec in `<rapi-doc>`, reloading on save), `rapidoc mcp export|serve` (a spec as MCP tools), `rapidoc flow run` (Arazzo workflows run against an API as tests, for CI), `rapidoc doctor` (setup check), `rapidoc migrate` (config migration from Redocly or Zudoku; replaces an existing `rapidoc.config.yaml` only with `--force` or after asking) and `rapidoc completion` (shell completion scripts). Future spec tools belong here too.

- **Package Name**: `@rapidoc/cli`
- **Binary Name**: `rapidoc`
- **Entry Point**: `src/index.js` (the dispatcher)
- **Module Type**: ESM (`"type": "module"`)
- **Plans**: `design/cli-overhaul.md` (all six phases done) and `design/spec-tooling.md` (phase 5)
- **Nothing importable**: `exports` in `package.json` lists only `./package.json`. The package is a command; no file under `src/` is public API, and tests import by relative path.
- **Published files**: `files: ["src"]` in `package.json`; `tests/`, `design/` and the guides stay out of npm (`tests/unit/package-files.test.js` checks every package)

### Layout

```text
src/
├── index.js        # picks the command, prints help, runs it, maps thrown errors to exit codes
├── commands/       # one file per command: { name, usage, summary, description, positionals, options, examples, run }
└── lib/
    ├── args.js     # parseCommandArgs: node:util parseArgs + unknown-option suggestions, typed values, choices
    ├── errors.js   # UsageError (exit 2), ProblemError (exit 1), CouldNotRunError (exit 3, flow run)
    ├── help.js     # overview and per-command help, generated from the command declarations
    ├── output.js   # info / success / warn / error; icons only on a terminal without NO_COLOR; --quiet
    ├── engines.js  # loadPortal / tryLoadPortal / loadServer / loadMock / loadPdf (lazy imports)
    ├── prompt.js   # questions (@clack/prompts, imported lazily): canAsk, text, confirm, select, multiselect
    ├── ports.js    # startOnFreePort (serve, mock, preview), choosePort (dev): offer the next free port
    ├── open.js     # openBrowser (--open on dev and preview); RAPIDOC_OPEN_COMMAND swaps the opener in tests
    ├── openapi-shape.js  # childKind(kind, key, v2): which children of an OpenAPI node are schemas, parameters, ...; bundle and lint walk with it
    ├── completion.js     # zsh / bash / fish scripts from the command declarations (`rapidoc completion`)
    ├── mock-config.js    # readMockConfig: finds and parses mock.config.yaml (mock --stateful and flow run --mock apply it, lint --stateful reads it)
    └── suggest.js  # "did you mean" for commands, options and choices
validate/           # rapidoc validate's engine (imported by validate, lint and bundle; mcp and flow run load specs with its bundle.js)
├── bundle.js       # loadFiles: a spec and the files its $refs reach (yaml, with positions); bundleSpec: the same with other-file $refs inlined, in-file ones kept, origin of every copied node
├── check.js        # checkSpec: @scalar/openapi-validator (strict) + path parameters; each error → file, line, column, JSON pointer
├── arazzo-schema.js # schemaProblems: an Arazzo document against the specification's JSON Schema of its minor version (schemas/arazzo-1.0.json, arazzo-1.1.json: the published files, unchanged; schemas/README.md says where from), Ajv's errors reworded and thinned (one line for a oneOf's alternatives, only the written form of a reusable object, x-operation as a step's target), and in a 1.0 document what 1.1 allows said so; a failed 1.1 step is reported as the one alternative it was written as (`stepAlternative`), and what the specification's text allows but a published schema rejects passes (`asTheTextHasIt`)
├── arazzo.js       # validate <arazzo file>: readIfArazzo (a top-level `arazzo:`), checkArazzo: @rapidoc/mcp's validateArazzo (structure, runtime expressions) with line and column from `yaml`, the schema's problems where validateArazzo reported no error at that field, each step's operation against its source's OpenAPI document, or its id and action against an AsyncAPI one (sources at an address only with --remote), and what flow run can't run as warnings (flow/load.js: compileTarget)
└── report.js       # pretty (terminal), json, sarif 2.1.0; items of kind spec, arazzo (one Arazzo file) and workflows (a portal's, from the portal engine)
bundle/             # rapidoc bundle's engine, over loadFiles (imported only by that command)
├── components.js   # toComponents: other-file $refs → components (#/components/<kind>/<name>; Swagger 2.0: definitions/parameters/responses), by the OpenAPI structure the walk knows; unknown kinds inlined
├── dereference.js  # dereference: every $ref inlined; CycleError (with the chain) on a recursive one
└── write.js        # formatFor (--format, else the output's extension), serialize (yaml without aliases, or json)
flow/               # rapidoc flow run's engine (imported only by that command); the runner is @rapidoc/mcp's workflow runtime, the one <rapi-flow> runs
├── options.js      # options and their RAPIDOC_FLOW_* variables (every option has one; timeouts at most 2^31-1 ms); --input / --server parsing; inputs coerced to each workflow's types; RAPIDOC_FLOW_AUTH_* mapped onto credentialsFromEnv's MCP_AUTH_* names
├── load.js         # Arazzo files and their OpenAPI sources (bundleSpec), from file arguments or the portal config's workflows: (sources read from their portal API), and their `type: arazzo` sources (with theirs, up to 16 deep, a loop reported) as `arazzoSources` for @rapidoc/mcp. The loading itself is @rapidoc/mcp's (`loadOpenApiSources`, `loadArazzoSources`, shared with <rapi-flow>); this file gives it the reading (disk or an address, `bundleSpec`) and the wording of its errors. The sources of all the files of a run share one list (`createRunSources`, passed to every `loadTarget`): the same file under one name, and a second file's source under a taken name as `<file>_<name>` (`sourceNames`, which the manifest is built with); a file that can't load gets `error`, not a throw. `compileTarget` builds a loaded file's manifest and says why each workflow that can't run can't: validateArazzo's errors within it, except those marked `runs` (the first three, then a pointer to `rapidoc validate`), else what the runtime does not run; `flow run` and `validate` both use it
├── run.js          # --server and --input names checked against the files run; manifests, runtimes, dependsOn order, timing (onStepStart/onStep), request and run timeouts (a wrapped fetch), the --hooks module (beforeRequest/afterResponse/authenticate, passed to the runtime as they are, authenticate's answers masked; one that can't load is exit 3), steps of a called workflow named `callingStep › step`, with their operation and mock status read from the file that has them and the line of the step that called them when they are in another file, results passed/failed/skipped/error (from the runtime's `failure` and each step's `failedBy`, never its sentences), as the report every output is built from
├── model.js        # summarize(report): the report as the outputs read it, once: attempts grouped by step, each step's status and failed check, totals per file and for the run; the text helpers they share (print, ctrf, junit, github)
├── checks.js       # the response checks through the runtime's checkResponse hook: status code, content type, required headers, schema (Ajv 2020-12 over the whole spec, OpenAPI 3.0/Swagger schemas converted; unless --allow-additional-properties, unevaluatedProperties: false where a schema is used for a value (the body, a property, items), beside its $ref, never on a branch of allOf/anyOf/oneOf or on a $ref's target; a schema that can't compile is a SCHEMA_CHECK warning); severities from --severity
├── fill.js         # --fill-requests: required parameters and bodies a step leaves out, from examples or the schema, written into the compiled manifest before the run (fixed values)
├── coverage.js     # --coverage: operations called per source, against every operation of its spec
├── tls.js          # mTLS (--client-cert/--client-key/--ca-cert): a fetch over node:https, since the global fetch takes a client certificate only through undici; a redirect to another origin gets no Authorization or Cookie header, as with fetch
├── pointer.js      # local JSON pointers and $ref following in the loaded specs (checks.js, fill.js)
├── mock.js         # --mock: @rapidoc/mock (loadMock), stateful, on a free port in this process for the sources without --server; a step's x-mock-server-status-code sent as Prefer: code= (requestHeaders in run.js, the code picked by @rapidoc/mcp's pickStatusCode, as <rapi-flow> picks it)
├── replay.js       # --from-report: the files, workflows and inputs (masked ones left out) of a CTRF report.json; servers are not taken from it
├── mask.js         # secrets out of every output: credential headers, apiKey headers and query parameters, credential values anywhere (also as a URL, a form body or a JSON string writes them; longest first), format: password / writeOnly inputs
├── print.js        # terminal output: a line per step, why a workflow failed, the summary
├── ctrf.js         # report.json: the run model as a CTRF 0.3.0 report (a test per workflow, its steps as CTRF steps), RapiDoc's fields under extra["rapidoc.flow"] (formatVersion 1); tests validate it against CTRF's schema (tests/fixtures/flow/ctrf/)
├── har.js          # the HAR file: a fetch wrapper records each exchange as sent (after beforeRequest), one page per workflow run, _workflowId/_stepId/_source fields, log._servers (what `rapidoc mock --har` serves each source under /<source> by)
├── junit.js        # JUnit XML from the report: a testsuite per workflow, a testcase per step (the failure's type is the check that failed), retries in system-out; a workflow that failed with no failed step (the step limit) gets a failed testcase of its own
├── html.js         # report.html: one page with the CTRF report, each Arazzo file and its bundled sources (and the Arazzo files it calls, with theirs), and rapidoc/flow's bundle and license notices inlined; a card per workflow (failed first; grouped under each file's name when the run has several) in a column beside <rapi-flow allow-try="false">, which shows the chosen one's recorded run (showReport); the page answers <rapi-flow>'s fetches of its documents from what it holds, so it needs no server
└── github.js       # with GITHUB_ACTIONS=true: ::error annotations on the failed step's Arazzo line (load.js reads the lines with yaml), a summary in $GITHUB_STEP_SUMMARY
lint/               # rapidoc lint's engine (imported only by that command, and by mock for for-mock.js)
├── types.js        # @typedef Finding, Rule { name, description, default, on, check, needs? }, LintContext
├── examples.js     # namedExampleMap: an `example` written as a map of named examples (both example rules use it)
├── rules/          # one file per rule, a pure (node, context) → Finding[]; index.js lists them in report order. stateful.js holds the seven stateful-* rules: each reports one group of @rapidoc/mock's statefulFindings(doc), so their logic lives in the mock
├── traverse.js     # one walk of the bundled document, calling each rule on the node kinds in its `on`; context.resolve follows in-document $refs
├── config.js       # severities: --rule › lint.apis.<id> › lint.rules (rapidoc.config.* read as a plain file) › rule defaults; names checked with "did you mean"
├── for-mock.js     # lintForMock: one API's lint (the --stateful rules, the portal's lint: config, mock.config.yaml) as data; `mock --stateful` passes it to the mock, which answers /__mock/lint/<api id> with it for the Mock UI
└── run.js          # lintSpec: checkSpec first (invalid specs aren't linted), then the rules; findings → file:line:col through locate/position
```

### Rules for commands

- Declare every option in the command's `options` (`type`, `kind: "port" | "int"`, `choices`, `default`,
  `required`, `negatable`, `multiple`, `short`, `aliases`, `value`, `description`) and its `positionals` (`name`, `max`, `choices`
  for the first one); help and shell completion come from these, so never hand-write either. `run` gets
  `{ values, positionals, commands }` (`commands`: every command, for `completion`).
- Options are kebab-case (`--out-dir`, `--mount-path`).
- Never call `process.exit` to fail: throw `UsageError` for a wrong command line (exit 2) and `ProblemError`
  for problems in the input (exit 1). The dispatcher prints them (`error: …` when piped).
- Print through `lib/output.js`: results and progress with `info`/`success` (stdout, hidden by `--quiet`),
  problems with `warn`/`error` (stderr). Pass emoji through `icon()` so piped output stays plain.
- Long-running commands (`dev`, `serve`, `mock`, `preview`) return after starting; they handle SIGINT/SIGTERM themselves.
- A command whose result goes to stdout as a document (`validate --format json`, `bundle` without `-o`, `mcp serve`) calls `setQuiet(true)` first, so nothing else lands there; it reports on stderr.
- Questions only through `lib/prompt.js`, and only when `canAsk()`: stdin and stdout are terminals, `CI`
  is unset, `--yes` (global) wasn't given. Otherwise use the default (`assumingYes()` for --yes) or throw a
  `UsageError` naming the option to pass. Every question needs an option that answers it. Ctrl+C throws
  `CancelledError` (exit 130). Tests script answers with `RAPIDOC_PROMPT_ANSWERS` (a JSON array; `null` is
  Ctrl+C): `tests/prompts.test.js`.
- A taken port: `serve` and `mock` start first and call `startOnFreePort` (so their own checks, such as a
  missing build, come first); `dev` uses `choosePort`, since Astro moves to a free port itself.
- A lint rule is one file in `lint/rules/`, exported as `{ name, description, default, on, check }` (and
  `needs: "mock"` when it can't run without `@rapidoc/mock`: `lint/run.js` loads the mock with `tryLoadMock()`
  only when such a rule is on, passes it as `context.mock`, and without it skips the rule and prints which
  rules were not run; `withStateful: true` when `--stateful` turns it on; the `stateful-*` rules get this
  API's section of mock.config.yaml as `context.mockConfig`, read only when one of them is on, and its stale
  entries come back as `mock-config` problems), added to `rules/index.js` and to one category in `lint/summary.js` (`CATEGORIES`; `summarize` turns a result into counts per category and the share of checks that passed, from the tally `traverse` fills; the RapiMock site's spec check shows it, and a test fails for a rule in no category), tripped by `tests/fixtures/lint/messy.yaml` (the stateful-* rules by `stateful.yaml`) and passed by `clean.yaml` (the test
  turns every rule on against both), and documented in the rule table of `sites/rapidoc/docs/cli/lint.mdx` (`sites/rapi-portal/docs/tools/lint.md` links there) and of `design/spec-tooling.md`.
- Don't import heavy modules at the top of a command file: every command module is loaded for help
  (`validate` imports `@scalar/openapi-parser` inside `run`).

---

## 2. Technology Stack & Dependencies

- **Runtime**: Node.js >= 22.12.0
- **`rapidoc` and `@rapidoc/mcp`** (dependencies): `preview` serves `rapidoc`'s `dist/rapidoc-min.js`; `mcp` builds manifests and projects with `@rapidoc/mcp`, from the spec loaded by `validate/bundle.js` (other-file `$ref`s inlined). A spec read from an address is passed as `specUrl`, so a relative server URL resolves; `mcp serve` stops with a `ProblemError` when a source has no base URL (`--base-url`, for one source only, or `MCP_BASE_URL`), and `mcp export` warns. The environment names (`MCP_AUTH_<SCHEME>`, `MCP_BASE_URL[_<SOURCE>]`, `MCP_EXTERNAL_HOSTS`) are `@rapidoc/mcp`'s: read them only through its `credentialsFromEnv`, `baseUrlsFromEnv` and `externalHostsFromEnv`.
- **RapiPdf**: `rapipdf`, a fifth **optional peer**, behind `rapidoc pdf` only. Load it only through `loadPdf()` (`rapipdf/node`), which also says so when the installed `rapipdf` is a 2.x without that entry. The command passes its flags as `generatePdf` options and writes the Buffer it gets back; all PDF logic stays in `packages/rapipdf`. `tests/pdf.test.js` needs `rapipdf` built (`pretest:portal` does it).
- **MCP SDK**: `@modelcontextprotocol/sdk`, a fourth **optional peer**, for `mcp serve` only, through `loadMcpSdk()`. `mcp serve` writes the MCP protocol on stdout, so it sets quiet and reports on stderr. Tests simulate a missing SDK with `RAPIDOC_MCP_SDK_MODULE`.
- **Response checks**: `ajv` and `ajv-formats` (dependencies), imported only by `flow/checks.js`.
- **Validation**: `@scalar/openapi-validator` (strict: the official OpenAPI 2.0–3.2 schemas, path and cookie parameter rules) and `yaml` (parsing with line and column numbers). Not `@scalar/openapi-parser`'s `validate`: it fills in defaults first, so a missing `info.version` passes. In-file `$ref`s stay `$ref`s when validating: dereferencing recursive schemas overflows the stack on OpenAPI 3.0.
- **Scaffolding**: `create-rapidoc` (`create-rapidoc/scaffold`: `scaffoldProject`, `findOpenApiSpecs`), imported lazily by `init`
- **Portal Engine**: `@rapidoc/portal`, an **optional peer dependency** (the fixed group's own version). Load it only through `loadPortal()` / `tryLoadPortal()` (dynamic `import()`), never with a top-level import: `dev`, `build`, `migrate`, folder-wide `validate`, and `mock` and `flow run` in a portal folder need it and print `npm install -D @rapidoc/portal` when it is missing; `init` and single-spec `validate` work without it. Tests simulate a missing engine with `RAPIDOC_PORTAL_MODULE`.
- **Server**: `@rapidoc/server`, the other **optional peer dependency** (the fixed group's own version), behind `rapidoc serve` only. Load it only through `loadServer()` (dynamic `import()`); when missing, `serve` prints `npm install @rapidoc/server`. Tests simulate a missing server with `RAPIDOC_SERVER_MODULE`. `serve` prints the server's `SettingsError` problems (missing secrets, unreachable provider) and exits 1.
- **Mock server**: `@rapidoc/mock`, the third **optional peer dependency** (the fixed group's own version), behind `rapidoc mock` and `flow run --mock`. Load it only through `loadMock()`; when missing, `mock` prints `npm install -D @rapidoc/mock`. Tests simulate a missing mock with `RAPIDOC_MOCK_MODULE`. `mock [dir]` with a `rapidoc.config.*` reads `apis:` with `loadPortal().loadConfig` (so it needs the portal engine) and passes `{ id, title, fullPath }` of the local specs: every version, the default under `/<id>` and the others under `/<id>/<version>` (listed first, because the mock server tries APIs in order). A folder without a config is scanned with `findOpenApiSpecs` (`create-rapidoc/scaffold`, imported lazily, as in `init`), and `mock a.yaml b.yaml …` takes the files given (an `http(s)://` address in place of a file is passed on as `fullPath`, for the mock to read; `mock.config.yaml` is then not looked for beside it); both name each API after its file (`mockApisFromFiles`: slug of the file name, parent folders added until colliding ids differ) and must never load the portal engine (tested with `RAPIDOC_PORTAL_MODULE` pointing at a missing module). The config check (`hasPortalConfig`) mirrors the portal's `CONFIG_CANDIDATES`: keep them in step. Issuer and audience come from `--issuer`/`--audience` or `RAPIDOC_MOCK_ISSUER`/`RAPIDOC_MOCK_AUDIENCE`. With `--stateful`, the command finds `mock.config.yaml` (or `.yml`: the folder mocked, beside the first spec, the current folder; or `--mock-config <file>`), parses it with `yaml` and passes the object as `stateful.config`; what it means is `@rapidoc/mock`'s business.
- **Shebang**: `#!/usr/bin/env node`

---

## 3. Local Commands

Run these commands from `packages/rapidoc-cli`:

| Command                    | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm start`                | Executes `node src/index.js`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `node src/index.js <args>` | Directly test CLI arguments during development                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `npm test`                 | Runs `tests/**/*.test.js` (`cli.test.js`: commands end to end; `args.test.js`: parsing, help, exit codes; `validate.test.js`; `prompts.test.js`: questions; `tools.test.js`: preview, mcp, doctor; `flow.test.js`: flow run end to end, `flow-outputs.test.js`: its JUnit, GitHub and HTML outputs, `flow-checks.test.js`: its schema check, masking, option and source names, called files, `--skip`, `--max-steps`, a throwing hook, a run from the portal config; `bundle.test.js`: bundle, fixtures in `tests/fixtures/bundle/`; `lint.test.js`: lint, fixtures in `tests/fixtures/lint/`; `completion.test.js`: the scripts parse, bash completes) |

---

## 4. Coding & Architecture Guidelines

1. **Pure Node ESM**: Use native Node.js APIs (e.g., `node:fs`, `node:path`, `node:process`).
2. **CLI Output & Error Handling**:
   - Provide clean, readable terminal output.
   - Exit codes: `0` success, `1` problems in the input (spec, config, build, missing engine), `2` a wrong command line. `flow run` alone adds `3`: something could not run (its `1` means a workflow failed), so CI tells a broken API from a broken test setup.
   - Gracefully handle file reading errors, network timeouts, and OpenAPI parse errors.
3. **Execution Permissions**:
   - Ensure `src/index.js` retains executable permissions (`chmod +x src/index.js`).
