---
"rapidoc": patch
"@rapidoc/prerender": patch
"rapipdf": patch
---

Schemas nested more than 8 levels deep are no longer cut off: the schema tree and table, generated examples, the request body that Fill Example writes, and the PDF show every level. In a very large schema, an object or array nested more than 4 levels deep still stops expanding once the schema has drawn 8000 fields, but it now shows as a collapsed row that opens on click, instead of an empty `{ }` or `[{ }]`; a PDF prints it as `{…}`. A schema that contains itself is labelled `{recursive}` where it repeats.
