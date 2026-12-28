---
"rapidoc": minor
"@rapidoc/prerender": minor
---

`show-tag-list` has a new value, `auto`: the list for up to 15 tags and whenever tags are nested, chips for more. With `chips`, nested tags are now a card for each tag of the first level, with its name, the first line of its description and the tags below it as chips (parts `tag-card` and `tag-card-title`), in place of indented rows of chips. A chip is one line: a long name is cut, and the whole name is in its tooltip.
