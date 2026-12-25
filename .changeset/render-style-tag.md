---
"rapidoc": minor
"@rapidoc/prerender": minor
---

New `render-style="tag"`: one tag at a time, with its description and then all its operations on one page. The sidebar, links, and previous and next links at the end go to another tag, and Back returns to the one before. Only one tag is rendered, so large specs show much sooner than with `read`. Every tag with operations has a page, also in nested tags.

The overview, API servers and authentication are on one page, also in `render-style="focused"`, which showed each on a page of its own. Their sidebar links and addresses (`#overview`, `#servers`, `#auth`) work as before and scroll to the section. In both styles a list of the tags follows, with links to them and every level of nested tags. It has one line of each description, and, when one has more, an icon beside its title shows them in full; `show-tag-list="false"` hides it.

`show-tag-operations` sets what a tag's page shows below its description, in both styles: `count` (default), `list` or `false`. A small link at the top goes to the previous page, in `focused` to the previous operation or tag. New CSS parts: `section-tag-list`, `section-tag-list-title`, `tag-list-toggle`, `section-tag-operations`, `section-tag-parents`, `section-tag-pagination`, `tag-pagination-top`, `tag-pagination-previous` and `tag-pagination-next`. `renderRapiDoc` in `@rapidoc/prerender` takes `renderStyle: "tag"`, `showTagOperations` and `showTagList`.
