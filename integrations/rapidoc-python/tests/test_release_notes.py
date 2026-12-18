import importlib.util
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "scripts" / "release_notes.py"
spec = importlib.util.spec_from_file_location("release_notes", SCRIPT)
release_notes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release_notes)

README = """# rapidoc

## Upgrading to 0.4.0

0.4.0 adds Flask (see [Flask](#flask), [the example](./examples/app.py)).

## Upgrading to 0.3.0

0.3.0 adds Django.
"""


def test_takes_the_versions_upgrading_section_with_links_to_the_readme():
    notes = release_notes.release_notes(README, "0.4.0")
    assert "pip install rapidoc==0.4.0" in notes
    assert "https://pypi.org/project/rapidoc/0.4.0/" in notes
    assert f"[Flask]({release_notes.REPO}#flask)" in notes
    assert f"[the example]({release_notes.REPO}/examples/app.py)" in notes
    assert "0.3.0 adds Django" not in notes, "only the version's own section"


def test_the_last_section_ends_at_the_end_of_the_readme():
    assert release_notes.upgrade_notes(README, "0.3.0") == "0.3.0 adds Django."


def test_writes_notes_without_a_section_too():
    assert release_notes.upgrade_notes(README, "9.9.9") is None
    notes = release_notes.release_notes(README, "9.9.9")
    assert "pip install rapidoc==9.9.9" in notes
    assert "#readme" in notes


def test_the_readme_has_a_section_for_the_version_in_pyproject():
    version = release_notes.package_version()
    readme = (SCRIPT.parent.parent / "README.md").read_text(encoding="utf-8")
    assert release_notes.upgrade_notes(readme, version), (
        f'README.md needs "## Upgrading to {version}"'
    )
