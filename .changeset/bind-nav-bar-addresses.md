---
"rapidoc": minor
"@rapidoc/prerender": minor
---

`bindNavBar` with `render-style="tag"` or `"focused"`: the element's own links (previous, next, tag lists) have the addresses of the connected sidebar, so they work in a new tab, and following one adds a history entry, so Back returns. A short `#operation` of an operation in two tags opens it in the tag of the address.

`getNavBarHtml` with `routingMode: "tag-pages"`: operations without a tag link to a page of their own, `<basePath>/general`. Before, they linked to `<basePath>`, so a site that writes a page per tag has to add that one.
