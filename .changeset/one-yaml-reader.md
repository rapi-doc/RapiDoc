---
"rapidoc": patch
"@rapidoc/prerender": patch
"rapipdf": patch
---

YAML specs are read with js-yaml, also by the spec parser inside the bundles. `rapidoc-min.js` is about 16 KB smaller (gzip) and reads a large YAML spec several times faster; `@rapidoc/prerender` no longer depends on `yaml`. Specs read to the same data. The message for a spec with invalid YAML is js-yaml's, with the line and column and the lines around the mistake.
