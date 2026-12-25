---
"@rapidoc/portal": minor
"@rapidoc/prerender": minor
---

Every page of an API reference has its content in its HTML, in any `render-style`, so search engines and AI tools that run no JavaScript can read it: the overview, and each tag with its operations, parameters, request bodies, responses and schemas. A page too large for all of that has less for every operation, and `rapidoc build` names it. Readers see the content before RapiDoc has loaded, and nothing moves when it has. Each tag's page has a title and description of its own, in place of the API's. `prerender` under an API turns this off (`false`) or lifts the size limit (`true`); the default is `auto`.
