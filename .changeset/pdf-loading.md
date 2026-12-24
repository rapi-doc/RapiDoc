---
"rapipdf": major
"@rapidoc/cli": minor
---

Loading a spec is safer and tells you what went wrong:

- **Security:** a spec loaded from a URL with `rapipdf/node` or `rapidoc pdf` can no longer put a local file into the PDF through a `$ref` such as `../../../file.yaml`.
- The relative `$ref`s of a spec loaded from a URL are followed, and there is no limit of 20 files any more.
- **Breaking:** when a `$ref` points to a file that can't be loaded, or to a part that isn't in it, no PDF is made and the error names each one. Before, the PDF was made without them. The same goes for a relative `$ref` in a spec given as text or as an object, which has no location to start from.
- An error says why: the server's status, the line of a YAML mistake, or that the page is not a spec.
