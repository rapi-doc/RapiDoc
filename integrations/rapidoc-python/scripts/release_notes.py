"""Writes release-notes.md for the version in pyproject.toml, and prints its tag for GitHub Actions.

The notes are the README's "Upgrading to <version>" section, under a line with the PyPI link. Run from
integrations/rapidoc-python: ``python scripts/release_notes.py`` prints ``version=...`` and ``tag=...``.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = "https://github.com/rapi-doc/RapiDoc/tree/master/integrations/rapidoc-python"


def upgrade_notes(readme: str, version: str) -> str | None:
    """The body of the README's "## Upgrading to <version>" section, without its heading."""
    match = re.search(
        rf"^## Upgrading to {re.escape(version)}\n(.*?)(?=^## |\Z)", readme, re.M | re.S
    )
    return match.group(1).strip() if match else None


def absolute_links(markdown: str) -> str:
    """The README's own links (``#django``, ``./examples/app.py``) point at the README on GitHub."""
    markdown = re.sub(r"\]\(#", f"]({REPO}#", markdown)
    return re.sub(r"\]\(\./", f"]({REPO}/", markdown)


def release_notes(readme: str, version: str) -> str:
    lines = [
        "RapiDoc for Python web frameworks, on PyPI: "
        f"[`rapidoc` {version}](https://pypi.org/project/rapidoc/{version}/).",
        "",
        "```bash",
        f"pip install rapidoc=={version}",
        "```",
        "",
    ]
    notes = upgrade_notes(readme, version)
    if notes:
        lines += [absolute_links(notes), ""]
    lines.append(
        f"Options and setup for FastAPI, Starlette and Django: the [README]({REPO}#readme)."
    )
    return "\n".join(lines) + "\n"


def package_version() -> str:
    """``version`` of ``[project]`` in pyproject.toml (no tomllib: Python 3.10 has none)."""
    pyproject = (ROOT / "pyproject.toml").read_text(encoding="utf-8")
    return re.search(r'^version = "([^"]+)"', pyproject, re.M).group(1)


def main() -> None:
    version = package_version()
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    if upgrade_notes(readme, version) is None:
        print(f'::warning::README.md has no "Upgrading to {version}" section', file=sys.stderr)
    (ROOT / "release-notes.md").write_text(release_notes(readme, version), encoding="utf-8")
    print(f"version={version}")
    print(f"tag=rapidoc-python@{version}")


if __name__ == "__main__":
    main()
