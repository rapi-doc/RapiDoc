# AGENTS.md — `integrations/rapidoc-python` (`rapidoc` on PyPI)

## 1. Scope & Identity

RapiDoc for Python web frameworks (FastAPI, Starlette and Django so far), and the reference integration for languages other than JavaScript: it shows that the contract of `@rapidoc/embed` can be ported and checked with the shared fixtures.

- **Distribution**: `rapidoc`; module `rapidoc`, with one submodule per framework (`rapidoc.fastapi`, `rapidoc.starlette`, `rapidoc.django`). No required dependency: a framework module imports the framework the app already has. The name `rapidoc_fastapi` is avoided on purpose: another PyPI package (`fastapi-rapidoc-router`) installs a module of that name
- **Not an npm workspace.** It lives under `integrations/`, outside `packages/`, with its own toolchain (uv or pip, pytest, hatchling) and its own version in `pyproject.toml`. Changesets and the npm release workflow do not see it; `npm run lint`, `format` and the `test:*` scripts do not cover it. `.github/workflows/publish-python.yml` runs its tests (Python 3.10 and 3.14) on changes, and publishes to PyPI with trusted publishing when run by hand with "publish" ticked; PyPI trusts that file name and the `pypi` environment. After publishing it creates the GitHub release `rapidoc-python@<version>` (`rapidoc@` tags are the npm web component's), never marked Latest.
- **Meant to be able to move to a repository of its own.** The only links to the monorepo are the two defaults noted below.

| File | Role |
| :--- | :--- |
| `src/rapidoc/contract.py` | The contract in Python: a port of `packages/rapidoc-embed/src/core.js`, same function for function. No framework import |
| `src/rapidoc/__init__.py` | `rapidoc_version()`, `rapidoc_manifest()`, `ASSETS`. Imports no framework |
| `src/rapidoc/starlette.py` | `setup_rapidoc(app, ...)`: Python-style options, the app's `openapi_url` and `root_path`, Starlette routes |
| `src/rapidoc/fastapi.py` | Re-exports `setup_rapidoc` (a FastAPI app is a Starlette app) |
| `src/rapidoc/django.py` | `rapidoc_urls(...)`: the same options, returned as Django URL patterns. The prefix in front of `ui_path` (script prefix and `include()` prefixes) is read from each request's path; `spec_url` gets the script prefix only. `spec_url` or `spec` is required |
| `src/rapidoc/_options.py` | What the framework modules share: Python option names to the contract's, the bundle's ETag and headers. No framework import |
| `src/rapidoc/assets/` | One rapidoc release: `rapidoc-min.js`, its license file, `integration.json`. Not in git; in the wheel |
| `RAPIDOC_VERSION` | The rapidoc release a published wheel carries. Raise it, and the package version in `pyproject.toml`, to ship a newer bundle |
| `scripts/sync_assets.py` | Fills `assets/` from `packages/rapidoc/dist` (default), another folder, or the npm registry (`--npm`, the version in `RAPIDOC_VERSION`) |
| `scripts/release_notes.py` | Writes `release-notes.md` from the README's `## Upgrading to <version>` section, for the GitHub release the workflow creates |
| `examples/app.py` | A FastAPI app (launch config `fastapi-example`, port 4403) |

---

## 2. Boundaries and Invariants

- **One name for each option, an empty string is an absent option.** No aliases (`path` is gone since 0.3.0). `ui_path` is the path within the app; `starlette.py` puts the request's `root_path` in front before it renders, `django.py` the prefix the request's path has in front of the route.
- **The conformance runner compares as the contract says**: the page byte for byte, except the inline spec, which is compared as parsed JSON (Python writes `1.0` and keeps key order; JavaScript does neither).
- **`CONTRACT_VERSION` in `contract.py` is the contract's version**, the same number as in `core.js`. It is not this package's version and not the `contract` field of `integration.json`.
- **`contract.py` and `core.js` change together.** Any change to the contract's output is made in `@rapidoc/embed` first (new contract version, regenerated fixtures), then ported here until `tests/test_conformance.py` passes. Never adjust a fixture to fit the port.
- **`contract.py` takes the contract's option names** (`specUrl`, `scriptUrl`), because the fixtures are read as they are. Python naming (`spec_url`, `script_url`, `render_style`) is translated in `_options.py` and the framework modules.
- **The three asset files come from one rapidoc release**; `integration.json` carries the bundle's SRI hash, which is also the ETag.
- **Monorepo defaults**: `tests/test_conformance.py` reads the fixtures from `packages/rapidoc-embed/conformance/fixtures` (override with `RAPIDOC_CONFORMANCE_DIR`), and `sync_assets.py` reads `packages/rapidoc/dist`. In a repository of its own, the fixtures would be copied in and the assets synced with `--npm`.
- **No HTML in a framework module**: pages come from `contract.py`. A new framework (Flask, say) is a new submodule over the same contract, not a new distribution.

---

## 3. Commands (from this folder)

| Command | Purpose |
| :--- | :--- |
| `uv venv && uv pip install -e ".[dev]"` | Set up `.venv` |
| `python scripts/sync_assets.py` | Copy the rapidoc build in (after `npm run build:rapidoc` at the repo root) |
| `.venv/bin/python -m pytest` | Conformance fixtures and the adapter tests (`tests/test_django.py` configures Django itself, and checks drf-spectacular and django-ninja; the `dev` extra installs them) |
| `.venv/bin/python -m uvicorn examples.app:app --port 4403` | Run the example |
| `uv build` | Build the sdist and wheel (run `sync_assets.py` first) |

**Releasing**: the steps are in `README.md`, "Releasing (for maintainers)". In short: raise `version` in `pyproject.toml` (and `RAPIDOC_VERSION` for a newer bundle), add its `## Upgrading to <version>` section to `README.md` (the release notes; a test checks it is there), merge, then run the "Python package" workflow with "publish" ticked.
