"""RapiDoc for Django: ``from rapidoc.django import rapidoc_urls``.

Maps the routes and pages of ``rapidoc.contract`` to Django URL patterns, to add to ``urlpatterns`` or
to ``include()`` under a prefix. Django has no OpenAPI endpoint of its own, so the page reads the one of
drf-spectacular, django-ninja or any other, by its URL::

    urlpatterns = [
        path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
        *rapidoc_urls(spec_url="/api/schema/"),
    ]
"""

from __future__ import annotations

import re
from typing import Any, Callable, Mapping, Union

from django.http import HttpRequest, HttpResponse, HttpResponseNotModified
from django.urls import URLPattern, re_path
from django.utils.functional import Promise
from django.views.decorators.http import require_safe

from . import ASSETS, contract, rapidoc_manifest
from ._options import NOSNIFF, assets_option, attributes, etag_matches, file_etag, released_routes

__all__ = ["rapidoc_urls"]

Nonce = Union[str, Callable[[HttpRequest], Union[str, None]], None]


def _pattern(route_path: str, *, page: bool) -> str:
    """The contract's ``/docs/rapidoc-min.js`` as a Django regex; the page is also found with a ``/``."""
    relative = re.escape(route_path.lstrip("/"))
    if page:
        return f"^{relative}/?$" if relative else "^$"
    return f"^{relative}$"


def _prefix(request: HttpRequest, route_path: str, *, page: bool) -> str:
    """What is in front of the route in the URL: the script prefix and the ``include()`` prefixes."""
    path = request.path
    if page:
        path = path.rstrip("/")
    suffix = route_path.rstrip("/") if page else route_path
    return path[: len(path) - len(suffix)] if suffix and path.endswith(suffix) else path


def rapidoc_urls(
    *,
    ui_path: str | None = None,
    spec_url: str | Promise | None = None,
    spec: Any = None,
    title: str | None = None,
    assets: Any = "bundled",
    options: Mapping[str, Any] | None = None,
    head: str | None = None,
    css: str | None = None,
    lang: str = "en",
    nonce: Nonce = None,
    enabled: bool = True,
) -> list[URLPattern]:
    """URL patterns that serve an API reference: add them to ``urlpatterns`` or ``include()`` them.

    :param ui_path: the URL path the reference page is served at, within the URLconf the patterns are
        added to (the prefixes of ``include()`` and the script prefix go in front of it in the page).
        Default ``/docs``.
    :param spec_url: URL of the OpenAPI document, such as drf-spectacular's ``/api/schema/`` or
        django-ninja's ``/api/openapi.json``. A path starting with ``/`` is a path of the site, so the
        script prefix (``SCRIPT_NAME``, ``FORCE_SCRIPT_NAME``) is put in front of it; a lazy URL from
        ``reverse_lazy()`` already has it and is taken as it is. Required unless ``spec`` is given.
    :param spec: the OpenAPI document itself (a dict or JSON text), written into the page.
    :param title: page title. Default "API Reference".
    :param assets: ``"bundled"`` (Django serves ``rapidoc-min.js``), ``"cdn"`` (the browser loads the
        same version from jsDelivr, checked against its SRI hash) or ``{"script_url": ..., "integrity": ...}``.
    :param options: attributes of ``<rapi-doc>``: ``{"render_style": "focused", "allow_try": False}``.
    :param head: HTML added to the end of ``<head>``, as given.
    :param css: CSS added in a ``<style>`` element, as given.
    :param lang: language of the page.
    :param nonce: Content-Security-Policy nonce, or a function that reads it from the request
        (with django-csp: ``lambda request: request.csp_nonce``).
    :param enabled: ``False`` returns no patterns, for example when ``DEBUG`` is off.
    """
    if not enabled:
        return []
    # Not `spec_url in (None, "")`: comparing would evaluate a reverse_lazy() URL before the URLconf is loaded
    if (spec_url is None or (isinstance(spec_url, str) and spec_url == "")) and spec is None:
        raise ValueError(
            "rapidoc: pass spec_url (the URL of the OpenAPI document, such as /api/schema/) or spec"
        )
    ui_path = contract.normalize_path(contract.ui_path_of({"uiPath": ui_path})) or "/"

    manifest = rapidoc_manifest()
    base = {
        "uiPath": ui_path,
        "assets": assets_option(assets),
        "manifest": manifest,
        "spec": spec,
        "options": attributes(options),
        "head": head,
        "css": css,
        "lang": lang,
        "title": title,
    }
    routes = released_routes(base)
    files: dict[str, bytes] = {}

    def page_options(request: HttpRequest, prefix: str) -> dict[str, Any]:
        url = spec_url
        if isinstance(url, Promise):
            url = str(url)
        elif url and url.startswith("/") and not url.startswith("//"):
            script_prefix = request.path[: len(request.path) - len(request.path_info)]
            url = f"{script_prefix.rstrip('/')}{url}"
        return {
            **base,
            "uiPath": f"{prefix.rstrip('/')}{contract.normalize_path(ui_path)}" or "/",
            "specUrl": url,
            "nonce": nonce(request) if callable(nonce) else nonce,
        }

    def view(route: Mapping[str, str]) -> Callable[[HttpRequest], HttpResponse]:
        if route["kind"] == "file":
            name = route["file"]
            etag = file_etag(manifest, name)

            def serve_file(request: HttpRequest) -> HttpResponse:
                # The URL has no version in it, so the browser asks every time and gets a 304 until a
                # deploy brings another build
                headers = {"ETag": etag, "Cache-Control": "no-cache", **NOSNIFF}
                if etag_matches(request.headers.get("if-none-match"), etag):
                    return HttpResponseNotModified(headers=headers)
                if name not in files:
                    files[name] = (ASSETS / name).read_bytes()
                return HttpResponse(files[name], content_type=route["contentType"], headers=headers)

            return require_safe(serve_file)

        page = route["kind"] == "page"
        render = contract.render_host_page if page else contract.render_oauth_receiver_page

        def serve_page(request: HttpRequest) -> HttpResponse:
            prefix = _prefix(request, route["path"], page=page)
            return HttpResponse(
                render(page_options(request, prefix)),
                content_type=route["contentType"],
                headers={"Cache-Control": "no-cache", **NOSNIFF},
            )

        return require_safe(serve_page)

    names = {
        "page": "rapidoc",
        "oauth-receiver": "rapidoc-oauth-receiver",
    }
    return [
        re_path(
            _pattern(route["path"], page=route["kind"] == "page"),
            view(route),
            name=names.get(route["kind"], f"rapidoc-{route.get('file', '')}"),
        )
        for route in routes
    ]
