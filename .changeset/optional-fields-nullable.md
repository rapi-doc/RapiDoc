---
"rapidoc": patch
"@rapidoc/prerender": patch
"rapipdf": patch
---

An optional field written as `anyOf` (or `oneOf`) of a schema and `null`, as FastAPI and Pydantic write `X | None`, now shows as that type marked nullable (`string┃null`) instead of an ANY OF block, and its generated example uses the field's own `examples`.
