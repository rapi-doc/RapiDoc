---
"rapidoc": minor
"@rapidoc/prerender": patch
---

Relative server URLs resolve against the address the spec is served at, as OpenAPI defines, in every case: `loadSpec(spec, { url })` gives a spec object its address (also used by the download and view buttons), an inlined `rapidoc-spec` uses `spec-url`, path- and operation-level `servers` are resolved too, and a URL that starts with a variable (`{basePath}/api`) is resolved once its variables are filled in, also when a reader changes them.
