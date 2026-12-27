---
"rapidoc": minor
"@rapidoc/prerender": minor
---

`schema-style="table"` and the parameter lists have a new look, to sit on the page like the schema tree: no box or background. The table has a small header, types in the code font, and lines that show the levels; the line of a field's children stands out when you point at the field. The options of a `oneOf` or `anyOf` line up with their field. Form fields, response headers and server variables look like the parameters. The star of a required field is always right after its name. In the tree, a nullable array on one line reads `[string]┃null`, in the order of `string┃null`.
