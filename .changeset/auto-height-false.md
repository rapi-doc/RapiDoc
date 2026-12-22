---
"rapidoc": patch
"@rapidoc/prerender": patch
---

`auto-height="false"` on `<rapi-doc>` is off, as when the attribute is not set. It was treated as on: the element's content ran past its height instead of scrolling inside.
