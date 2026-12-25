---
"rapidoc": minor
"@rapidoc/prerender": minor
"@rapidoc/portal": minor
---

`generate-missing-tags` skips a version or `api` at the start of a path: `/v1/customers/{id}` goes under `customers`, not `v1`. An API whose paths all start with `/v1` gets a tag for each resource. If you use the option with such paths, links to the old tag (`#tag--v1`, or `/apis/<id>/v1` in a portal) no longer lead to one.

It also takes a list of other path parts to skip: with `generate-missing-tags="rest, 3"`, `/rest/api/3/issue` goes under `issue`. Before, any value but `true` turned the option off; now only `false` or an empty value does.

The types and the JSON Schema of the attributes accept such a list, and the terms `allow-try` takes (`!deprecated`). They allowed only `true` and `false`.
