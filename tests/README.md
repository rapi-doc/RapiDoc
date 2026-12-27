# RapiDoc Automated Test Suites

This directory contains the automated test suites, fixtures, benchmarks, and regression harnesses for RapiDoc.

---

## 1. Directory Structure

```
tests/
├── fixtures/
│   ├── html/
│   │   └── test-harness.html          # Standalone lightweight HTML runner hosting <rapi-doc>
│   └── specs/                         # Modular domain OpenAPI specifications
│       ├── 01-sections.yaml           # Sections, tags, layouts, and client-side routing
│       ├── 02-datatypes.yaml          # Primitives, constraints, deprecation & markdown tables
│       ├── 03-schemas.yaml            # Schema trees/tables, deep nesting & embedded tables
│       ├── 04-request-response.yaml   # Multipart/form-data, status tabs & headers
│       ├── 05-auth.yaml               # API keys, Bearer JWT, OAuth2 flows & security modal
│       ├── 06-examples.yaml           # Parameter examples & fill-request-fields-with-example
│       ├── 07-mock-try.yaml           # Try console, show-curl-before-try & mock endpoints
│       ├── 08-oneof-polymorphism.yaml # Discriminators, oneOf variant pills & allOf inheritance
│       ├── 09-long-content.yaml       # Long names, descriptions & values
│       ├── 10-tag-groups.yaml         # Tag groups
│       ├── 11-shared-operations.yaml  # Operations that belong to several tags
│       ├── 12-nested-tags.yaml        # Tags with parent tags (OpenAPI 3.2)
│       └── 13-all-methods.yaml        # Every HTTP method, with markdown in the descriptions
├── unit/                              # Unit tests for core parsers, AST, and utilities (*.test.js)
├── component/                         # Lit component tests (<api-request>, markdown links)
├── e2e/                               # Tier 1 Functional Shadow DOM E2E test suites
│   ├── sections-routing.test.js       # Layouts, nav visibility, tag order & route hash updates
│   ├── dynamic-attributes.test.js     # Runtime attribute reactivity (theme, render-style, layout)
│   ├── datatypes-constraints.test.js  # Constraints chips, deprecations & table parsing
│   ├── schemas.test.js                # Tree vs Table views, property descriptions & deprecations
│   ├── request-response.test.js       # Multipart uploads, status code tabs & response headers
│   ├── auth.test.js                   # Security schemes, modal and nav authentication visibility
│   ├── examples-try.test.js           # Example pre-population, cURL previews & try execution
│   ├── method-colors.test.js          # A color of its own for each HTTP method & rendered markdown
│   └── polymorphism.test.js           # Variant selector tabs & allOf composition merging
├── perf/                              # Spec parsing & rendering benchmarks (Puppeteer / Playwright)
└── helpers/
    └── test-harness.js                # Test HTTP server, headless browser launcher & shadow helpers
```

---

## 2. Test Commands

Run the test suites from the repository root:

| Command                  | Scope     | Description                                                       |
| :----------------------- | :-------- | :---------------------------------------------------------------- |
| `npm run test:unit`      | Monorepo  | Runs Node.js native unit tests in `tests/unit/*.test.js`          |
| `npm run test:component` | Component | Runs Lit component tests in `tests/component/*.test.js`           |
| `npm run test:e2e`       | E2E       | Runs Tier 1 functional Shadow DOM tests across all 8 domain specs |
| `npm run test:all`       | All       | Executes unit, component and E2E tests sequentially               |
| `npm run test:parser`    | Benchmark | Measures spec parsing and circular reference resolution times     |
| `npm run test:perf`      | Benchmark | Measures headless browser rendering performance across modes      |

---

## 3. Writing Browser Tests

- The component and E2E suites load `packages/rapidoc/dist/rapidoc-min.js`. `createTestServer()` refuses to start when the bundle is missing or older than `packages/rapidoc/src`; run `npm run build:rapidoc` (or set `RAPIDOC_ALLOW_STALE_BUNDLE=1` to test the old bundle on purpose).
- `loadHarness()` returns once `<rapi-doc>` and every Lit element in its shadow trees have finished rendering, and fails if the page threw an uncaught error. After an attribute change or a click, call `waitForRender(page)` rather than a fixed `waitForTimeout`, and `assertNoPageErrors(page)` to check for errors since the load.
- Tests that need the same spec and attributes share one load: put them in a `describe` whose `before` calls `loadHarness()`, and have each `it` read a different part of the page.
- Assert on something that only the feature under test produces (a class on the right element, the exact constraint text, the response body), not on text that appears elsewhere in the page.
