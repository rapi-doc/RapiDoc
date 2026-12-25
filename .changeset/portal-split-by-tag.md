---
"@rapidoc/portal": minor
"@rapidoc/prerender": minor
"rapidoc": minor
---

Large APIs open faster in a portal: each tag's page has only its part of the spec, with the schemas it uses, instead of loading the whole spec. A tag of GitHub's API (an 8.6 MB spec) shows in about 0.2 seconds instead of 1.2. It is on for spec files over 1 MB; `apis[].splitByTag: true` or `false` decides for one API. With it, moving to another tag loads that tag's page, and the built site is larger.
