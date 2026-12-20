---
"rapidoc": patch
"@rapidoc/prerender": patch
"rapipdf": patch
---

An optional field written as `anyOf` (or `oneOf`) of a schema and `null`, as FastAPI and Pydantic write `X | None`, now shows as that type marked nullable (`string┃null`) instead of an ANY OF block, and its generated example uses the field's own `examples`. A union property with its own `examples` (such as `int | str` with examples) now uses them in the generated example, instead of a value made from its first option.
