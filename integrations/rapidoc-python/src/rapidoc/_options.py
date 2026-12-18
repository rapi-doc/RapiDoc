"""What the framework modules share: Python-style options to the contract's, and the bundle's caching.

Imports no framework. The pages themselves come from ``rapidoc.contract``.
"""

from __future__ import annotations

from typing import Any, Mapping

#: Sent with every response, the pages and the bundle's files
NOSNIFF = {"x-content-type-options": "nosniff"}


def etag_matches(if_none_match: str | None, etag: str) -> bool:
    """True when an ``If-None-Match`` header names ``etag``: a list, weak validators and ``*`` count."""
    if not if_none_match:
        return False
    tags = (tag.strip().removeprefix("W/") for tag in if_none_match.split(","))
    return any(tag in (etag, "*") for tag in tags)


def attributes(options: Mapping[str, Any] | None) -> dict[str, Any]:
    """Python-style names are accepted too: ``render_style`` is ``render-style``."""
    return {str(key).replace("_", "-"): value for key, value in (options or {}).items()}


def assets_option(assets: Any) -> Any:
    """``{"script_url": ...}`` is the contract's ``{"scriptUrl": ...}``."""
    if isinstance(assets, Mapping):
        return {
            "scriptUrl": assets.get("script_url", assets.get("scriptUrl")),
            "integrity": assets.get("integrity"),
        }
    return assets


def file_etag(manifest: Mapping[str, Any], name: str) -> str:
    """A bundle file's ETag: its SRI hash from ``integration.json``."""
    return f'"{manifest["files"].get(name, {}).get("integrity", name)}"'
