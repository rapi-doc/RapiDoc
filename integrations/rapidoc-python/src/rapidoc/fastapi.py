"""RapiDoc for FastAPI: ``from rapidoc.fastapi import setup_rapidoc``.

FastAPI apps are Starlette apps, so this is ``rapidoc.starlette.setup_rapidoc`` with one more step: when
RapiDoc takes the path FastAPI serves Swagger UI at (``/docs`` by default), Swagger UI is removed first,
so ``setup_rapidoc(app)`` works on an app created with plain ``FastAPI()``.
"""

from __future__ import annotations

from typing import Any, Mapping

from . import contract
from .starlette import Nonce
from .starlette import setup_rapidoc as _setup_starlette

__all__ = ["setup_rapidoc"]


def _remove_swagger_ui(app: Any) -> None:
    """Removes Swagger UI's page and its OAuth redirect page, and tells the app they are gone."""
    paths = {app.docs_url}
    if getattr(app, "swagger_ui_oauth2_redirect_url", None):
        paths.add(app.swagger_ui_oauth2_redirect_url)
    app.router.routes[:] = [
        route for route in app.router.routes if getattr(route, "path", None) not in paths
    ]
    app.docs_url = None


def setup_rapidoc(
    app: Any,
    *,
    ui_path: str | None = None,
    spec_url: str | None = None,
    spec: Any = None,
    title: str | None = None,
    assets: Any = "bundled",
    options: Mapping[str, Any] | None = None,
    head: str | None = None,
    css: str | None = None,
    lang: str = "en",
    nonce: Nonce = None,
    enabled: bool = True,
    replace_swagger: bool = True,
) -> None:
    """Adds an API reference to a FastAPI app, at ``/docs`` in place of Swagger UI by default.

    The options are those of ``rapidoc.starlette.setup_rapidoc``, and one more:

    :param replace_swagger: when RapiDoc's ``ui_path`` is the app's ``docs_url``, remove Swagger UI and
        serve RapiDoc there (default). ``False`` raises instead, as another route at that path does.
        Swagger UI at another path, and ReDoc, are left as they are.
    """
    if replace_swagger and enabled and getattr(app, "docs_url", None):
        ours = contract.normalize_path(contract.ui_path_of({"uiPath": ui_path}))
        if ours == contract.normalize_path(app.docs_url):
            _remove_swagger_ui(app)
    _setup_starlette(
        app,
        ui_path=ui_path,
        spec_url=spec_url,
        spec=spec,
        title=title,
        assets=assets,
        options=options,
        head=head,
        css=css,
        lang=lang,
        nonce=nonce,
        enabled=enabled,
    )
