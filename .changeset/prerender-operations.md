---
"@rapidoc/prerender": minor
---

`renderRapiDoc` and `renderEndpoint` write out every operation in full: parameters, request bodies, responses with their headers, callbacks and schemas, so search engines and tools that run no JavaScript can read them. They used to be empty until `<rapi-doc>` took over. The pre-rendered page now has `<rapi-doc>`'s real default layout, and nothing moves when the element takes over. A Swagger 2 spec object is no longer changed by rendering it, which lost its authentication in the page.
