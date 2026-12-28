# RapiDoc linter: own core

Plan for branch `feat/lint-core` (worktree `.claude/worktrees/lint-core`, from `master` at `4973df50`, 2026-12-28).
Kept apart from the 3.0 release: nothing here needs to merge before release PR #1344.

## Goal

`rapidoc lint` becomes a linter with its own core:

- runs our rules and Spectral/OpenLint ruleset files, with no other linter wrapped inside;
- fast enough that speed is never the reason to pick another tool (target below), not the fastest at any cost;
- the same core runs in Node and in a browser, with a size budget;
- reports and formats follow open or widely used standards.

Not goals: AsyncAPI rules, auto-fix, an editor extension. The design should not block them.

## Where we are (measured 2026-12-28, M3 Pro, Node 26)

| | Stripe (7.3 MB YAML) | GitHub (8.6 MB YAML) |
| :--- | ---: | ---: |
| Whole `rapidoc lint` today | 1.2 s | 5.3 s |
| of which reading YAML (`yaml` package) | 0.74 s | 1.15 s |
| of which `example-matches-schema` | small | 3.4 s |
| of which all other rules | about 45 ms | about 150 ms |
| OpenLint / Spectral (their CI machine) | 19.6 s | 78 s |
| vacuum / Redocly (their CI machine) | 1.8 s / 1.5 s | 6.6 s / 4.8 s |

- 44 rules today (25 on by default). We catch 25 of the 48 rules of OpenLint's OpenAPI ruleset, 4 in part.
- Prototype of the engine idea (all JSONPath rules in one walk of the spec as written, a `$ref` target entered once
  per set of open matches): 12 typical custom rules in about 35 ms on Stripe. Expanding every `$ref` instead passed
  30 million visits. The prototype checks speed only, not that results equal OpenLint's.
- The browser spec check on the RapiMock site is 334 KB gzip. Our own lint code is about 30 KB of it (minified);
  the mock's data generator is the largest part, and both `yaml` and `js-yaml` are in it.

## Targets

| | Target |
| :--- | :--- |
| Stripe, our default rules | under 0.4 s whole command |
| GitHub, our default rules | under 2 s whole command |
| Adding a 50-rule custom ruleset | under 2x the time without it |
| Browser entry: core + our rules + YAML reader | under 45 KB gzip (measure in phase 2, then fix the number) |
| OpenLint draft conformance tests | every `linter-core` and `ruleset-core` test, or a listed known failure with a reason |

A timing test and a size test keep these from slipping.

## Architecture

```text
read ──► model ──► one walk ──► findings ──► locate ──► report
 │         │          ▲                         │          │
 JSON/YAML as written │                    line:col only   formats
 with offsets  + $ref index           for what was found
                      │
        native rules (functions)  +  ruleset rules (compiled JSONPath)
```

1. **Read.** JSON with `JSON.parse`; YAML with a fast reader. Positions are not built for the whole document.
2. **Model.** The document as written, plus an index of `$ref` targets and of files. No expanded copy.
3. **One walk.** Every active rule is registered against node kinds (our rules) or compiled path steps (ruleset
   rules). A value is visited once per distinct set of open matches, so a schema used in 200 places is not searched
   200 times. Rules marked `resolved: false` see `$ref` objects as written, the others look through them.
4. **Findings** carry a JSON Pointer and file. **Locate** turns only those into line and column.
5. **Report** is separate from the core and pluggable.

Our own rules stay plain functions on node kinds: the fastest path, and what the browser bundle needs. The ruleset
engine is a second producer of rules for the same walk, loaded only when a ruleset file is given.

### Package layout

- New headless package `packages/rapidoc-lint` (`@rapidoc/lint`): core, built-in rules, ruleset engine, formatters.
  No `node:` imports in `src/core` and `src/rules`; file and network access are passed in. A boundary test like
  `tests/unit/headless-boundary.test.js` enforces it.
- `@rapidoc/cli` keeps the command (`src/commands/lint.js`), config reading and file loading, and depends on it.
- The RapiMock spec check imports the package's browser entry in place of reaching into the CLI's source.

Decision needed: publish `@rapidoc/lint` (a new npm name needs a trusted publisher first) or keep it private inside
the CLI for now. Recommended: its own package, in the fixed version group.

## Packages

| Need | Recommended | Size (min+gzip) | Why | Instead of |
| :--- | :--- | ---: | :--- | :--- |
| YAML | `js-yaml` 5 | 13 KB | 85 ms on Stripe with offsets for positions, against 740 ms; YAML 1.2; already in our tree | `yaml` (29 KB) |
| JSON | `JSON.parse` + our own position finder | 0 | 12 ms on Stripe's data; positions looked up only for findings | `jsonc-parser` (6 KB), `json-source-map` (unmaintained since 2022) |
| JSONPath | our own compiler | est. 3 to 5 KB | the one-walk design needs paths compiled into shared steps; libraries evaluate one path at a time | `nimma`, `jsonpath-plus` |
| Filter expressions `?(...)` | our own small parser and evaluator | est. 2 to 3 KB | no `eval` or `new Function`, so it runs under a strict CSP and can't run ruleset text as code | `jsep` (not measured) |
| JSON Schema (`schema` function, example checks) | `ajv` 8 (already used) | 43 KB with formats | fast, complete for 2020-12 and draft-04 | measure `@cfworker/json-schema` for the browser: `ajv` compiles with `new Function`, which a strict CSP blocks |
| OpenAPI structure check | `@scalar/openapi-validator` (already used) | 86 KB | 46 to 110 ms; strict; no reason to rewrite | — |
| Everything else | none | | no lodash, no path or glob helpers in the core | |

Sizes measured with esbuild from the installed versions, except those marked est. or not measured.

Known differences to settle in phase 1 before switching YAML reader:

- `js-yaml` stops on a duplicate key; we accept them today (`uniqueKeys: false`). Proposal: report it as a problem
  with its position and go on, which needs the reader's option or a retry with `yaml`.
- Merge keys (`<<`) are not applied by default. Check what `yaml` does for us today and match it.
- `yaml` stays in the CLI for writing files (`bundle`, `migrate`, `init`); only reading for lint and validate moves.
- Positions come from `js-yaml`'s event stream (character offsets). Needs a small spike to map a JSON Pointer to an
  offset without keeping the whole tree.

## Standards

| Area | Standard | Status |
| :--- | :--- | :--- |
| Ruleset files | OpenLint ruleset specification 1.x draft (the Spectral format), its JSON Schema and conformance tests | phase 4 |
| Paths in rules | JSONPath as the draft pins it (JSONPath-Plus dialect); RFC 9535 syntax accepted where they agree | phase 4 |
| Locations | JSON Pointer (RFC 6901); line and column 1-based in reports, 0-based ranges in the Spectral result model | have pointers |
| Schemas | JSON Schema 2020-12 and draft-04, OpenAPI 3.0 dialect | have |
| Report: code scanning | SARIF 2.1.0 (OASIS) | have; add rule metadata (`helpUri`, default level), `partialFingerprints`, end positions |
| Report: CI test panels | JUnit XML | add |
| Report: GitHub | workflow commands (`::error file=,line=,col=::`) | add as `--format github` |
| Report: GitLab | Code Quality report (Code Climate JSON subset) | add as `--format gitlab` |
| Report: other linters' tooling | Spectral JSON result model (`code`, `path`, `message`, `severity`, `range`, `source`) | add as `--format spectral`; the conformance runner needs it |
| Exit codes | 0 clean, 1 problems, 2 could not run (bad ruleset, unreadable file) | check against today's |
| Rule names | ours; OpenLint's and Redocly's names accepted as aliases in config and `--rule` | phase 3 |

Claim we may make after phase 3: "covers every rule of OpenLint's OpenAPI ruleset" (name the version).
Claim only after phase 4 passes: "runs Spectral and OpenLint rulesets" and conformance with the draft.

## Phases

Each phase ends with tests green, timings recorded in this file, and something that could ship on its own.

### 0. Safety net
- A corpus under `tests/perf/` (pinned commits, downloaded, not committed): Petstore, Stripe, GitHub, plus two mid-size
  specs with many files and with Swagger 2.0.
- `npm run test:lint-perf`: whole-command time and per-rule time per document, written to a JSON file.
- Snapshot of today's findings for every fixture spec, so later phases can prove "same results".
- The 48-rule coverage test (one small spec per OpenLint rule), expected to fail for the 19 we miss.

### 1. Reading and the slow rule
- JSON files through `JSON.parse`; position finder by pointer.
- YAML reader spike, then switch if the snapshot is unchanged and the differences above are settled.
- `example-matches-schema`: prepare each schema once (half of its 3.4 s on GitHub is repeats); look at the first-use
  cost next.
- `validate` gets the same reader. Expected: Stripe 1.2 s to about 0.4 s.

### 2. Core in its own package
- Move `src/lint` to `packages/rapidoc-lint`, split core, rules, formatters; no behaviour change.
- The walk over the document as written with the `$ref` index; rule API documented (`on`, `check`, context).
- Browser entry, the RapiMock spec check moved onto it, size test.

### 3. Rules
- 10 new rules on by default, 7 present but off, two existing rules extended (parameter and header examples, OAuth
  scopes), Swagger 2.0 example checks.
- Aliases for OpenLint's and Redocly's rule names. The coverage test passes for all 48.
- Rule reference page generated from the rule sources, grouped, with default severity.

### 4. Ruleset engine
- Loading: `extends` (files, npm, URLs behind `--remote`), rule shorthands, `aliases`, `overrides`, `formats`,
  built-in names `spectral:oas` and `openlint:openapi` mapped to our own rules.
- JSONPath compiler and filter evaluator; the 13 core functions (`truthy`, `falsy`, `defined`, `undefined`,
  `pattern`, `casing`, `length`, `alphabetical`, `enumeration`, `schema`, `xor`, `or`,
  `unreferencedReusableObject`).
- `rapidoc lint --ruleset <file>`, and auto-detection of `.spectral.yaml` / `.openlint.yaml`.
- The draft's conformance tests run in our CI with `@openlint/conformance` (a dev tool, not shipped), with a
  known-failures file. Compare results with OpenLint on five public company rulesets.

### 5. Around the core
- Custom JavaScript functions: Node only, off unless `--allow-functions` (they are other people's code).
- New report formats; SARIF additions.
- `lint` also checks Arazzo files and, in a portal folder, workflows and links between docs and specs.
- Inline ignores (`x-lint-ignore` or a comment form; decide with the draft's direction).

### 6. Release
- Docs on the portal and RapiMock sites, changeset, numbers on a public page.
- New default-on rules can fail `lint --strict` in CI. Either they ship off until the next major, or the release
  notes say so plainly. Decision needed before phase 3 merges.

## Open decisions

1. `@rapidoc/lint` as its own published package, or inside the CLI for now.
2. Duplicate YAML keys: report and continue (recommended), or stop.
3. New default-on rules in a minor release, or held off until a major.
4. Custom JavaScript functions in the first release of the engine, or later.
5. Whether RapiDoc itself (the web component) should ever load the linter; it changes how strict the size budget is.

## Risks

- The draft is unreleased and still changing (its JSONPath dialect is an open question). Mitigation: pin the spec
  commit we test against; keep the path compiler behind one module.
- Matching another linter's results exactly is slow work at the edges (paths, messages, ranges). Mitigation: the
  conformance suite's "detected" level first, "exact" after.
- Two producers of rules in one walk is the part with no reference implementation. Mitigation: phase 2 lands the
  walk with our rules only; phase 4 adds the second producer against the snapshot.
