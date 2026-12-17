---
"rapidoc": patch
"@rapidoc/prerender": patch
---

Spaces the minified bundle (`rapidoc-min.js`, `rapidoc-flow-min.js`) dropped are back: before the read-only and write-only badges of schema fields (`string 🆁`), between a deprecated field's ✕ and its name (the ✕ covered the name's first letter), between an OAuth scope and its description, before a security scheme's Deprecated badge, and in RapiFlow before "(mocked responses)" and after a problem's path. The bundle's HTML minifier removed whitespace at the start and end of the templates that render them. Allowed and example values that fill a parameter no longer carry a space inside the link in pre-rendered pages, so they match the bundle.
