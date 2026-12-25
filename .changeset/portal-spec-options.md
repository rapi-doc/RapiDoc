---
"@rapidoc/portal": patch
---

`filter-operations`, `generate-missing-tags`, `sort-tags`, `sort-endpoints-by` and `show-unused-tags` under `rapidoc:` now also apply to the API sidebar, the pages per tag and the search. Before, a filtered operation stayed in the sidebar, and a generated tag had no page.

Other fixes:

- Large YAML specs with many aliases, such as GitHub's, are in the search. They were left out with a warning.
- Back between two tag pages shows the tag of the address.
- With `render-style: focused`, a tag's page opens on that tag instead of the API's overview.
