---
"rapidoc": minor
"@rapidoc/prerender": minor
---

`show-tag-list` and `show-tag-operations` now take the same values: `list`, `count`, `chips` and `false`. Their defaults stay as they were. `show-tag-list="count"` shows one line at the end of the first page, such as "80 tags · 644 operations", in place of the list of tags. `chips`, new for both, fills the width with small links: each tag with its number of operations, or each operation with its method. `show-tag-list="true"`, the old name of `list`, still works.
