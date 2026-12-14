---
"rapidoc": patch
---

In the minified bundle, the space before the read-only/write-only badge (`string 🆁`) and between the deprecation `x` and the field name were missing, because the build's HTML minifier trimmed whitespace at the edges of the `html` templates that render them. The spaces are now explicit expressions in the source, so the bundle matches the unminified build.
