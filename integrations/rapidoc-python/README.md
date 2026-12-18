# rapidoc (Python)

Serves a [RapiDoc](https://rapidocui.com) API reference from a [FastAPI](https://fastapi.tiangolo.com), Starlette or [Django](#django) app: an interactive page for your OpenAPI document, with a console to try requests.

```bash
pip install rapidoc
```

```python
from fastapi import FastAPI
from rapidoc.fastapi import setup_rapidoc

app = FastAPI(docs_url=None, redoc_url=None)

setup_rapidoc(app)
```

Open `/docs`. The page reads the app's own `/openapi.json`, and nothing is loaded from another site: the package carries the RapiDoc bundle.

FastAPI serves Swagger UI at `/docs` unless you create the app with `docs_url=None`. To keep Swagger UI, give RapiDoc another path: `setup_rapidoc(app, ui_path="/reference")`.

## Options

| Option | Default | |
| :--- | :--- | :--- |
| `ui_path` | `/docs` | URL path the reference page is served at, within the app. The app's `root_path`, which a mount or a proxy sets, goes in front of it in the page |
| `spec_url` | the app's `openapi_url` | URL of the OpenAPI document, which the browser fetches when the page opens. A path starting with `/` is a path of the app |
| `spec` | | The OpenAPI document itself (a dict or JSON text), written into the page so the browser makes no request for it. With both, `spec` is shown and `spec_url` is the download link |
| `title` | the app's title + "API Reference" | Page title |
| `assets` | `"bundled"` | `"bundled"`: the app serves `rapidoc-min.js`. `"cdn"`: the browser loads the same version from jsDelivr, checked against its SRI hash. `{"script_url": ..., "integrity": ...}`: a URL of your own |
| `options` | | [Attributes of `<rapi-doc>`](https://rapidocui.com/docs/rapidoc/reference/): `{"render_style": "focused", "allow_try": False}`. Names can be written with underscores, hyphens or in camelCase |
| `head`, `css` | | Markup and CSS added to the page as given |
| `lang` | `en` | Language of the page |
| `nonce` | | Content-Security-Policy nonce, or a function that takes the request and returns it |
| `enabled` | `True` | `False` adds nothing, for example outside development |

These are the options of every RapiDoc integration, in Python naming. An empty string counts as an option that is not set.

## Behind a proxy

When a proxy strips a path prefix, run the app with that prefix as its `root_path` (`uvicorn app:app --root-path /api`, or `FastAPI(root_path="/api")`). The page then uses the prefix for the bundle, the OpenAPI document and the OAuth return page, as FastAPI's own docs do.

## Starlette

`from rapidoc.starlette import setup_rapidoc` is the same function, for any Starlette app. Starlette has no OpenAPI endpoint of its own, so pass `spec_url` or `spec`.

## Django

`from rapidoc.django import rapidoc_urls` returns URL patterns for `urls.py`, and takes the options above (Django 4.2 or later; `pip install "rapidoc[django]"` to install Django with it). Django has no OpenAPI document of its own, so `spec_url` (or `spec`) is required: pass the URL of the one your API library serves.

With [drf-spectacular](https://drf-spectacular.readthedocs.io), whose schema view is at `/api/schema/`:

```python
# urls.py
from django.urls import path, reverse_lazy
from drf_spectacular.views import SpectacularAPIView
from rapidoc.django import rapidoc_urls

urlpatterns = [
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    *rapidoc_urls(spec_url=reverse_lazy("schema")),
]
```

With [django-ninja](https://django-ninja.dev), which serves `/api/openapi.json` (its own docs stay at `/api/docs`):

```python
# urls.py
from django.urls import path
from ninja import NinjaAPI
from rapidoc.django import rapidoc_urls

api = NinjaAPI()

urlpatterns = [
    path("api/", api.urls),
    *rapidoc_urls(spec_url="/api/openapi.json"),
]
```

Open `/docs` (`/docs/` works too).

- **Under a prefix**: `path("api/", include(rapidoc_urls(...)))` serves the reference at `/api/docs`; `ui_path` is the path within the URLconf the patterns are in, and the page puts the `include()` prefix in front of its own files.
- **`spec_url`** is a path of the site: when Django runs under a script prefix (`SCRIPT_NAME`, `FORCE_SCRIPT_NAME`), a path starting with `/` gets it in front. A `reverse_lazy()` URL already has it, and is taken as it is.
- **Only during development**: `*rapidoc_urls(spec_url=..., enabled=settings.DEBUG)`.
- **Content-Security-Policy**: with django-csp, `nonce=lambda request: request.csp_nonce`.
- The URL names are `rapidoc` (the page) and `rapidoc-oauth-receiver`, for `reverse()`.

## Notes

- Each release ships one version of `rapidoc`: `rapidoc.rapidoc_version()`.
- The bundle is sent with `cache-control: no-cache` and an `ETag`, so browsers pick up a new RapiDoc build on the first visit after a deploy and get a `304` otherwise.
- The routes are left out of the app's OpenAPI document.
- OAuth sign-in returns to `{ui_path}/oauth-receiver.html`, which the app serves on its own origin, also with `assets="cdn"`.
- [`examples/app.py`](./examples/app.py) is a complete app.

- The package itself requires no framework; `rapidoc.fastapi` uses the Starlette that FastAPI installs, and `rapidoc.django` the Django of the project. `rapidoc.contract` is the RapiDoc integration contract in plain Python, for building an integration for another framework.

Python 3.10 or later; Starlette 0.27 or later, or Django 4.2 or later. MIT.

## Upgrading to 0.3.1

0.3.1 ships rapidoc 15.2.0 in place of 15.1.0. Nothing changes in the options. The bundle has two fixes: rapidoc 15.1.1 keeps a schema property named `__proto__`, which was dropped from the schema tree and examples, and rapidoc 15.2.0 resolves relative server URLs (`./api`, path- and operation-level `servers`, `{basePath}/api`) against the address the spec is served at, as OpenAPI defines, instead of the docs page's.

## Upgrading to 0.3.0

0.3.0 adds Django: `rapidoc.django.rapidoc_urls()` (see [Django](#django)).

0.3.0 removes the names of version 0.1: `setup_rapidoc(path=...)` is `setup_rapidoc(ui_path=...)`, and `rapidoc.contract` no longer has `DEFAULT_PATH` (use `DEFAULT_UI_PATH`) or reads a `path` option. An option that is an empty string now counts as not set (`lang=""` is `en`; the site root is `ui_path="/"`). The bundle is sent with `cache-control: no-cache` in place of `max-age=3600`, and every response has `x-content-type-options: nosniff`.

0.3.0 also ships rapidoc 15.1.0. rapidoc 15 removed some attributes, so check what you pass to `<rapi-doc>`: `theme="light"` and `theme="dark"` are gone (use `color-scheme`), `mock-server-status-strategy` is written in front of the codes (`mock-server-status-code="random:200, 500"`), `default-schema-tab="model"` is `schema`, and `mcp="none"` is `false`; the [v14 to v15 migration guide](https://rapidocui.com/docs/rapidoc/migration/v14-to-v15/) lists the rest. rapidoc 15.1.0 adds `try-style` (`options={"try-style": "dialog"}` opens a request dialog from each operation's TRY button).

## Upgrading to 0.2.2

0.2.2 ships rapidoc 14.1.0, which adds the `amber` theme (`options={"theme": "amber"}`). Nothing else changes in the options or in what the page shows.

## Upgrading to 0.2.1

0.2.1 ships rapidoc 14. Nothing changes in the options or in what the page shows: rapidoc 14 has no attribute changes ([v13 to v14](https://rapidocui.com/docs/rapidoc/migration/v13-to-v14/)).

## Upgrading to 0.2.0

0.2.0 ships rapidoc 13, which changed one set of attributes: `filter-operations` replaces `match-paths`, `match-type` and `remove-endpoints-with-badge-label-as`, and rapidoc 13 ignores those three. If your `options` set any of them, set `filter_operations` instead. Matching is exact, so a v12 `match-paths` prefix becomes a glob: `{"filter_operations": "/pets/**"}`. The [v12 to v13 migration guide](https://rapidocui.com/docs/rapidoc/migration/v12-to-v13/) has the other terms (`tag:`, `badge:`, `deprecated`, `!` to leave out).

## Releasing (for maintainers)

Releases go to PyPI from GitHub Actions, through a trusted publisher. There is no token and nothing to upload by hand.

1. **Set the version.** Raise `version` in `pyproject.toml`. PyPI refuses a version number that already exists.
2. **Write the release notes.** Add an `## Upgrading to <version>` section to this README, above the previous one: what changed, and what users must change. The workflow uses it as the GitHub release's notes, and a test fails while the version in `pyproject.toml` has no section.
3. **Choose the bundle.** To ship a newer RapiDoc, put its npm version in `RAPIDOC_VERSION`. The wheel carries exactly that release of `rapidoc-min.js`. Leave the file alone for a release that only changes the Python code.
4. **Check locally** (optional; the workflow runs the same steps):

   ```bash
   python scripts/sync_assets.py --npm
   python -m pytest
   ```

5. **Merge to `master`.** The "Python package" workflow runs the tests on the oldest and newest supported Python.
6. **Publish.** On GitHub, open Actions, choose **Python package**, click **Run workflow**, tick **Publish the version in pyproject.toml to PyPI**, and run it on `master`. It tests, builds, checks that the wheel contains the bundle, uploads, and then creates the GitHub release `rapidoc-python@<version>` with the wheel and sdist attached (not marked Latest; a release that already exists is left alone).
7. **Verify.** `pip install rapidoc==<version>` in a clean environment, and check https://pypi.org/project/rapidoc/.

Which number to raise: a fix or a newer bundle is a patch (0.1.1); a new option or a new framework module is a minor (0.2.0). While the version is 0.x, a change that breaks existing code is also a minor, and is called out in the release notes.

The trusted publisher on PyPI is tied to the workflow file `.github/workflows/publish-python.yml` and the GitHub environment `pypi`. Renaming either stops publishing until the publisher is updated under the project's Publishing settings on PyPI.
