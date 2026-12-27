# AGENTS.md — `packages/rapidoc-embed` (`@rapidoc/embed`)

## 1. Package Scope & Identity

`@rapidoc/embed` is the integration contract: how a plugin or middleware for a framework, docs site or tool turns its options into the page that hosts `<rapi-doc>`. JavaScript integrations depend on it; integrations in other languages port `src/core.js` and run the fixtures.

- **Package Name**: `@rapidoc/embed`
- **Module Type**: ESM, published as source (`src/`, no build), with `conformance/` and `examples/`
- **Dependencies**: `rapidoc` only (its `dist/integration.json` and bundle files)
- **Versioning**: its own semver, outside the fixed group (root `AGENTS.md` §6)

| File                                        | Role                                                                                                                                                                                                                                                                                                                                         |
| :------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core.js` (`@rapidoc/embed/core`)       | The contract: `renderHostPage`, `renderOAuthReceiverPage`, `embedRoutes`, `embedUrls`, `languageFile`, `toAttributes`. Pure string functions                                                                                                                                                                                                 |
| `src/index.js`                              | The same functions with `manifest` defaulted to `rapidoc/integration.json` (JSON import)                                                                                                                                                                                                                                                     |
| `src/responder.js`                          | `createResponder(options, { readAsset })`: matches a request against the routes and returns status, headers and body. What the JavaScript server integrations share; not part of the contract                                                                                                                                                |
| `src/sidebar.js` (`@rapidoc/embed/sidebar`) | Types in `src/sidebar.d.ts`. `methodLabel`, `operationClass`, `sidebarCss`: the method label (GET, POST, DEL) and deprecated mark that the docs-site integrations add to their sidebars, in `<rapi-doc>`'s method colours. Its own entry because Docusaurus loads plugins with `require()`, which cannot load the package root (JSON import) |
| `src/node.js` (`@rapidoc/embed/node`)       | Paths and contents of rapidoc's `dist/` files                                                                                                                                                                                                                                                                                                |
| `conformance/README.md`                     | The contract in words: options, routes, rendering rules                                                                                                                                                                                                                                                                                      |
| `conformance/fixtures/<case>/`              | `input.json` and `expected.html` or `expected.json`                                                                                                                                                                                                                                                                                          |
| `examples/node-server.js`                   | A whole integration on `node:http` (launch config `embed-example`, port 4400)                                                                                                                                                                                                                                                                |

---

## 2. Boundaries

- **`src/core.js` has no imports and uses no Node or DOM API.** It must run in edge runtimes and stay short enough to port by hand.
- **The output is a contract.** Ports compare against the fixtures: the page byte for byte, except the inline spec, which is compared as parsed JSON (`conformance/README.md`, "Fixtures"). Any change to the expected output of an existing fixture, or to an option's name, needs a new `CONTRACT_VERSION` in `src/core.js` and in each port (`contract.py`, `RapiDocContract.cs`), regenerated fixtures and an updated `conformance/README.md`, in one change. Adding an option whose absence leaves the output unchanged is not a contract change, but still needs a fixture.
- **Three version numbers, all independent.** `CONTRACT_VERSION` in `src/core.js` (now 2) counts the contract: option names, routes and the HTML the fixtures fix. The package version in `package.json` is the npm package's semver (its JavaScript API, `createResponder`, types); a new contract version is a major of the package, but a package release usually changes no contract. The `contract` field of rapidoc's `dist/integration.json` (now 1, `CONTRACT_VERSION` in `scripts/rapidoc-metadata.js`) is the format of that file and nothing else. Never change one because another changed.
- **One name for each option.** No aliases: `uiPath` and `publicUiPath` are the only names of those options, in the contract, the responder and every integration.
- **`uiPath` is the path within the mount for an integration, and the public path for the render functions.** `createResponder` takes the request's `mount` and puts it in front; `publicUiPath` replaces both behind a proxy. An option that is null or an empty string is absent (`given()` in `core.js`); the site root is `/`.
- **The bundle is served with `cache-control: no-cache` and its SRI hash as the ETag**, not with a version in its URL: a versioned URL would change every fixture. `createResponder` answers 304 for a matching `If-None-Match` (a list, weak validators).
- **The language pack is one more `file` route** (`languageFile` in `core.js`, the `routes-language*` fixtures): only that of the page's `language`. `core.js` does not know which packs a release has; `createResponder` and the ports leave the route out when the release has no such file, so an unknown language is no error.
- **No framework code here.** An integration for a framework is its own package.
- **`head` and `css` are written unescaped** by design (the developer's own markup); everything else is escaped, and attribute names are validated. Keep `tests/embed.test.js`'s injection cases passing.
- **The attribute list is not here.** It is declared in `packages/rapidoc/src/rapidoc.ts` and published as `rapidoc/options.schema.json` and the types of `rapidoc`.

---

## 3. Commands and Tests

| Command                      | Purpose                                                                                                                       |
| :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                   | `tests/conformance.test.js` (fixtures) and `tests/embed.test.js`; needs `npm run build:rapidoc` first, for `integration.json` |
| `UPDATE_FIXTURES=1 npm test` | Rewrites the expected files after a deliberate contract change; review the diff                                               |
| `npm run test:portal` (root) | Runs these with the other package tests (its `pretest` builds `rapidoc`)                                                      |
