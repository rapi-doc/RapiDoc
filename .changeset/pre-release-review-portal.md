---
"@rapidoc/portal": patch
"@rapidoc/prerender": patch
---

`rapidoc build` stops when `access` protects an API but not the pages of its tags, which have its operations in them (`path: /apis/orders` in place of `/apis/orders/**`), and names the pages. It no longer runs out of memory on schemas that share many parts: a page stops being written once it is over its size limit. Tags with the same slug have a page each. A version named like a tag of the default version is an error there too, instead of two pages with one address.
