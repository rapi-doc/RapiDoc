---
"rapidoc": patch
"@rapidoc/prerender": patch
---

The `example` of a request or response body is shown as it is in the spec. Before, a JSON object was replaced by generated values, and text, XML, streams and lists were shown inside `{ "Example": { "value": … } }`. `examples` was not affected. The in-browser mock also uses an `example` that is a list or a single item for a stream described with `itemSchema`.
