---
"rapidoc": patch
"@rapidoc/prerender": patch
---

`filter-operations` now applies to webhooks too: an element that names some operations, such as `GET /pet/{petId}` or `/pet/**`, no longer lists every webhook of the spec below them. Select a webhook by its name, operationId, tag or badge; `/**` still stands for everything, webhooks included.
