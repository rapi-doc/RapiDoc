# RapiDoc for FastAPI, Starlette and Django

A modern API reference for your [FastAPI](https://fastapi.tiangolo.com) app, in place of Swagger UI. One line, no other change to your app, nothing loaded from a CDN. Also for Starlette and [Django](#django).

```bash
pip install rapidoc
```

```python
from fastapi import FastAPI
from rapidoc.fastapi import setup_rapidoc

app = FastAPI()
setup_rapidoc(app)  # /docs is now RapiDoc
```

![Swagger UI and RapiDoc on the same FastAPI app](https://raw.githubusercontent.com/rapi-doc/RapiDoc/master/integrations/rapidoc-python/docs/swagger-vs-rapidoc.png)

## Try it next to Swagger UI first

Not ready to switch? Serve RapiDoc at another path and keep Swagger UI at `/docs`:

```python
setup_rapidoc(app, ui_path="/reference")
```

Open `/docs` and `/reference` side by side; when you like what you see, drop `ui_path`.

## Why switch

- **Read your models, not just your routes.** Request and response bodies show as a schema tree with types, required fields, constraints, enums and descriptions next to each field, and an example built from your Pydantic `examples`.
- **Try requests where you read about them.** Each operation has a TRY button. With `options={"try_style": "dialog"}` it opens a request dialog: parameters, headers and body on one side, the response and the request as cURL on the other.
- **Find things in a big API.** A sidebar grouped by your tags, a filter and full-text search, and a focused mode that shows one operation at a time (`options={"render_style": "focused"}`).
- **Works offline and behind firewalls.** The package carries the RapiDoc bundle and your app serves it. Nothing comes from a CDN unless you ask for it (`assets="cdn"`).
- **Turn your API into tools for AI agents.** `options={"mcp": True}` adds an Export MCP Server button that downloads a Model Context Protocol server for your API.
- **Try it without a backend.** `options={"mock_server": True}` answers requests in the browser from your examples and schemas, for demos and front-end work.
- **Make it yours.** Dark and light (`color_scheme`), six themes (`theme`), your own colors and CSS (`css`).
- **Same OpenAPI document.** RapiDoc reads the app's own `/openapi.json`. Your routes and models stay as they are.

![Sending a request from the RapiDoc request dialog](https://raw.githubusercontent.com/rapi-doc/RapiDoc/master/integrations/rapidoc-python/docs/rapidoc-try.png)

## Options

Every option has a default; `setup_rapidoc(app)` needs none of them.

```python
setup_rapidoc(
    app,
    options={"render_style": "focused", "color_scheme": "light", "try_style": "dialog"},
)
```

| Option | Default | |
| :--- | :--- | :--- |
| `ui_path` | `/docs` | URL path the reference page is served at, within the app. The app's `root_path`, which a mount or a proxy sets, goes in front of it in the page |
| `replace_swagger` | `True` | FastAPI only. When `ui_path` is where the app serves Swagger UI (its `docs_url`), Swagger UI is removed and RapiDoc takes its place. `False` raises an error instead. Swagger UI at another path, and ReDoc, are left as they are |
| `spec_url` | the app's `openapi_url` | URL of the OpenAPI document, which the browser fetches when the page opens. A path starting with `/` is a path of the app |
| `spec` | | The OpenAPI document itself (a dict or JSON text), written into the page so the browser makes no request for it. With both, `spec` is shown and `spec_url` is the download link |
| `title` | the app's title + "API Reference" | Page title |
| `assets` | `"bundled"` | `"bundled"`: the app serves `rapidoc-min.js`. `"cdn"`: the browser loads the same version from jsDelivr, checked against its SRI hash. `{"script_url": ..., "integrity": ...}`: a URL of your own |
| `options` | | [Attributes of `<rapi-doc>`](https://rapidocui.com/docs/rapidoc/reference/): layout, theme, which parts to show, authentication, the mock server. Names can be written with underscores, hyphens or in camelCase |
| `head`, `css` | | Markup and CSS added to the page as given |
| `lang` | `en` | Language of the page |
| `nonce` | | Content-Security-Policy nonce, or a function that takes the request and returns it |
| `enabled` | `True` | `False` adds nothing, for example outside development |

These are the options of every RapiDoc integration, in Python naming. An empty string counts as an option that is not set.

The app serves the pack of a `language` in the options (`options={"language": "de"}`), so the page is in [German or another language](https://rapidocui.com/docs/rapidoc/customizing/language/); this needs a package that ships rapidoc 16.3 or later.

To keep ReDoc out as well, create the app with `FastAPI(redoc_url=None)`.

## Behind a proxy

When a proxy strips a path prefix, run the app with that prefix as its `root_path` (`uvicorn app:app --root-path /api`, or `FastAPI(root_path="/api")`). The page then uses the prefix for the bundle, the OpenAPI document and the OAuth return page, as FastAPI's own docs do.

## Starlette

`from rapidoc.starlette import setup_rapidoc` is the same function, for any Starlette app (without `replace_swagger`). Starlette has no OpenAPI endpoint of its own, so pass `spec_url` or `spec`.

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

- Each release ships one version of RapiDoc: `rapidoc.rapidoc_version()`.
- The bundle is sent with `cache-control: no-cache` and an `ETag`, so browsers pick up a new RapiDoc build on the first visit after a deploy and get a `304` otherwise.
- The routes are left out of the app's OpenAPI document.
- OAuth sign-in returns to `{ui_path}/oauth-receiver.html`, which the app serves on its own origin, also with `assets="cdn"`.
- Examples: [`examples/app.py`](https://github.com/rapi-doc/RapiDoc/blob/master/integrations/rapidoc-python/examples/app.py) is the smallest app; [`examples/bookstore.py`](https://github.com/rapi-doc/RapiDoc/blob/master/integrations/rapidoc-python/examples/bookstore.py) has Swagger UI and RapiDoc side by side.
- The package itself requires no framework; `rapidoc.fastapi` uses the Starlette that FastAPI installs, and `rapidoc.django` the Django of the project. `rapidoc.contract` is the RapiDoc integration contract in plain Python, for building an integration for another framework.

Python 3.10 or later; Starlette 0.27 or later, or Django 4.2 or later. MIT.

## Links

- [RapiDoc](https://rapidocui.com): documentation and the full list of `<rapi-doc>` attributes
- [Changelog](https://github.com/rapi-doc/RapiDoc/blob/master/integrations/rapidoc-python/CHANGELOG.md), with upgrade notes for each version
- [Issues](https://github.com/rapi-doc/RapiDoc/issues)
