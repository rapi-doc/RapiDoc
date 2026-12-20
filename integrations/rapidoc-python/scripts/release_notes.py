"""Writes release-notes.md for the version in pyproject.toml, and prints its tag for GitHub Actions.

The notes are the version's section of CHANGELOG.md ("## <version>"), under a line with the PyPI link. Run from
integrations/rapidoc-python: ``python scripts/release_notes.py`` prints ``version=...`` and ``tag=...``.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = "https://github.com/rapi-doc/RapiDoc/tree/master/integrations/rapidoc-python"


def upgrade_notes(changelog: str, version: str) -> str | None:
    """The body of CHANGELOG.md's "## <version>" section, without its heading."""
    match = re.search(rf"^## {re.escape(version)}\n(.*?)(?=^## |\Z)", changelog, re.M | re.S)
    return match.group(1).strip() if match else None


def absolute_links(markdown: str) -> str:
    """Links to the README (``#django``) and the package's files (``./examples/app.py``) on GitHub."""
    markdown = re.sub(r"\]\(#", f"]({REPO}#", markdown)
    return re.sub(r"\]\(\./", f"]({REPO}/", markdown)


def release_notes(changelog: str, version: str) -> str:
    lines = [
        "RapiDoc for Python web frameworks, on PyPI: "
        f"[`rapidoc` {version}](https://pypi.org/project/rapidoc/{version}/).",
        "",
        "```bash",
        f"pip install rapidoc=={version}",
        "```",
        "",
    ]
    notes = upgrade_notes(changelog, version)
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
    changelog = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    if upgrade_notes(changelog, version) is None:
        print(f'::warning::CHANGELOG.md has no "## {version}" section', file=sys.stderr)
    (ROOT / "release-notes.md").write_text(release_notes(changelog, version), encoding="utf-8")
    print(f"version={version}")
    print(f"tag=rapidoc-python@{version}")


if __name__ == "__main__":
    main()
