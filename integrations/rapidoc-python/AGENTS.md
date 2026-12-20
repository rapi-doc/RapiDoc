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
| `src/rapidoc/fastapi.py` | `setup_rapidoc` for FastAPI: the Starlette one, with the same options spelled out, plus `replace_swagger` (removes Swagger UI when RapiDoc takes its path) |
| `src/rapidoc/django.py` | `rapidoc_urls(...)`: the same options, returned as Django URL patterns. The prefix in front of `ui_path` (script prefix and `include()` prefixes) is read from each request's path; `spec_url` gets the script prefix only. `spec_url` or `spec` is required |
| `src/rapidoc/_options.py` | What the framework modules share: Python option names to the contract's, the bundle's ETag and headers. No framework import |
| `src/rapidoc/assets/` | One rapidoc release: `rapidoc-min.js`, its license file, `integration.json`. Not in git; in the wheel |
| `RAPIDOC_VERSION` | The rapidoc release a published wheel carries. Raise it, and the package version in `pyproject.toml`, to ship a newer bundle |
| `scripts/sync_assets.py` | Fills `assets/` from `packages/rapidoc/dist` (default), another folder, or the npm registry (`--npm`, the version in `RAPIDOC_VERSION`) |
| `scripts/release_notes.py` | Writes `release-notes.md` from the version's `## <version>` section of `CHANGELOG.md`, for the GitHub release the workflow creates |
| `examples/app.py` | A FastAPI app (launch config `fastapi-example`, port 4403) |
| `examples/bookstore.py` | A FastAPI app with Swagger UI at `/docs` and RapiDoc at `/reference` (port 4404), for the README's pictures |
| `scripts/screenshots.mjs` | Takes `docs/*.png` from `examples/bookstore.py` with the monorepo's `playwright-core` and the installed Chrome |
| `docs/` | The README's pictures. PyPI shows them from `raw.githubusercontent.com` on `master`, so the README links them by absolute URL |
| `CHANGELOG.md` | What each version changes, and how to upgrade |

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
| `node scripts/screenshots.mjs` | Retake the README's pictures, with `examples.bookstore:app` running on port 4404 |

`README.md` is the package's page on PyPI: write it for someone deciding whether to try the package. Links in it are absolute URLs, since PyPI does not resolve relative ones; maintainer notes go here, upgrade notes in `CHANGELOG.md`.

---

## 4. Releasing

Releases go to PyPI from GitHub Actions, through a trusted publisher. There is no token and nothing to upload by hand.

1. **Set the version.** Raise `version` in `pyproject.toml`. PyPI refuses a version number that already exists.
2. **Write the release notes.** Add a `## <version>` section to `CHANGELOG.md`, above the previous one: what changed, and what users must change. The workflow uses it as the GitHub release's notes, and a test fails while the version in `pyproject.toml` has no section.
3. **Choose the bundle.** To ship a newer RapiDoc, put its npm version in `RAPIDOC_VERSION`. The wheel carries exactly that release of `rapidoc-min.js`. Leave the file alone for a release that only changes the Python code.
4. **Check locally** (optional; the workflow runs the same steps): `python scripts/sync_assets.py --npm`, then `python -m pytest`.
5. **Merge to `master`.** The "Python package" workflow runs the tests on the oldest and newest supported Python.
6. **Publish.** On GitHub, open Actions, choose **Python package**, click **Run workflow**, tick **Publish the version in pyproject.toml to PyPI**, and run it on `master`. It tests, builds, checks that the wheel contains the bundle, uploads, and then creates the GitHub release `rapidoc-python@<version>` with the wheel and sdist attached (not marked Latest; a release that already exists is left alone).
7. **Verify.** `pip install rapidoc==<version>` in a clean environment, and check https://pypi.org/project/rapidoc/.

Which number to raise: a fix or a newer bundle is a patch (0.1.1); a new option or a new framework module is a minor (0.2.0). While the version is 0.x, a change that breaks existing code is also a minor, and is called out in the changelog.

The trusted publisher on PyPI is tied to the workflow file `.github/workflows/publish-python.yml` and the GitHub environment `pypi`. Renaming either stops publishing until the publisher is updated under the project's Publishing settings on PyPI.
