# Changelog

## 0.4.0

- Ships rapidoc 15.2.1 in place of 15.2.0. Optional fields (`X | None`, which Pydantic writes as `anyOf` of X and `null`) show as that type marked nullable (`string┃null`) instead of an ANY OF block, and generated examples use a field's own `examples`, also for unions such as `int | str`.
- `setup_rapidoc(app)` now works on a plain `FastAPI()` app: when RapiDoc takes the path Swagger UI is at (`/docs` by default), Swagger UI and its OAuth redirect page are removed and RapiDoc is served there. Until now this raised an error, and the app had to be created with `FastAPI(docs_url=None)`. That still works. Pass `replace_swagger=False` to get the error back. Swagger UI at another path, and ReDoc, are left as they are.
- `rapidoc.fastapi.setup_rapidoc` has its own signature with every option, so editors list them.
- `examples/bookstore.py`: a FastAPI app with Swagger UI and RapiDoc side by side.
- Upgrade notes moved from the README to this file.

## 0.3.1

0.3.1 ships rapidoc 15.2.0 in place of 15.1.0. Nothing changes in the options. The bundle has two fixes: rapidoc 15.1.1 keeps a schema property named `__proto__`, which was dropped from the schema tree and examples, and rapidoc 15.2.0 resolves relative server URLs (`./api`, path- and operation-level `servers`, `{basePath}/api`) against the address the spec is served at, as OpenAPI defines, instead of the docs page's.

## 0.3.0

0.3.0 adds Django: `rapidoc.django.rapidoc_urls()` (see [Django](https://github.com/rapi-doc/RapiDoc/tree/master/integrations/rapidoc-python#django)).

0.3.0 removes the names of version 0.1: `setup_rapidoc(path=...)` is `setup_rapidoc(ui_path=...)`, and `rapidoc.contract` no longer has `DEFAULT_PATH` (use `DEFAULT_UI_PATH`) or reads a `path` option. An option that is an empty string now counts as not set (`lang=""` is `en`; the site root is `ui_path="/"`). The bundle is sent with `cache-control: no-cache` in place of `max-age=3600`, and every response has `x-content-type-options: nosniff`.

0.3.0 also ships rapidoc 15.1.0. rapidoc 15 removed some attributes, so check what you pass to `<rapi-doc>`: `theme="light"` and `theme="dark"` are gone (use `color-scheme`), `mock-server-status-strategy` is written in front of the codes (`mock-server-status-code="random:200, 500"`), `default-schema-tab="model"` is `schema`, and `mcp="none"` is `false`; the [v14 to v15 migration guide](https://rapidocui.com/docs/rapidoc/migration/v14-to-v15/) lists the rest. rapidoc 15.1.0 adds `try-style` (`options={"try-style": "dialog"}` opens a request dialog from each operation's TRY button).

## 0.2.2

0.2.2 ships rapidoc 14.1.0, which adds the `amber` theme (`options={"theme": "amber"}`). Nothing else changes in the options or in what the page shows.

## 0.2.1

0.2.1 ships rapidoc 14. Nothing changes in the options or in what the page shows: rapidoc 14 has no attribute changes ([v13 to v14](https://rapidocui.com/docs/rapidoc/migration/v13-to-v14/)).

## 0.2.0

0.2.0 ships rapidoc 13, which changed one set of attributes: `filter-operations` replaces `match-paths`, `match-type` and `remove-endpoints-with-badge-label-as`, and rapidoc 13 ignores those three. If your `options` set any of them, set `filter_operations` instead. Matching is exact, so a v12 `match-paths` prefix becomes a glob: `{"filter_operations": "/pets/**"}`. The [v12 to v13 migration guide](https://rapidocui.com/docs/rapidoc/migration/v12-to-v13/) has the other terms (`tag:`, `badge:`, `deprecated`, `!` to leave out).
