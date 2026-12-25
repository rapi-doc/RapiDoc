---
"@rapidoc/portal": minor
"@rapidoc/cli": minor
"create-rapidoc": minor
---

API reference pages show one tag at a time: the default `render-style` is now `tag`. A tag's page has its description and all its operations, with links to the previous and next tag, and big APIs show much sooner. Moving to another tag changes the address without loading a page, and Back returns. For the whole API on one page, as before, set `render-style: read` under `rapidoc:`. Portals that set `render-style` keep theirs.

- Operations without a tag have a page, `/apis/<id>/general`. Before, they were linked on the API's overview; those links still work. When 50 or more operations of an API have no tag, `rapidoc build`, `dev` and `validate` print a note.
- The version picker, and the link to the current version, go to the tag the reader has moved to, not the one the page was opened on.
- New portals from `rapidoc init` and `npm create rapidoc` start with `render-style: tag`.
