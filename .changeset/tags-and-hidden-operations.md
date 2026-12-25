---
"rapidoc": patch
"@rapidoc/prerender": patch
---

Operations marked `x-internal` or `x-hidden` are now left out of the page too, in every render style and in the advanced search. Before, only the sidebar and the MCP export left them out. `<rapi-doc-mini>` still shows one that its page names.

Other fixes:

- An operation in two tags has a link of its own in each: the first keeps its ID, the others start with their tag (`users--list-orders`). Before, both had the same ID, and a click in the second tag went to the first.
- When a change of `filter-operations` removes the operation on screen, the page goes to that operation's tag, or to the start, and the address no longer keeps the old link.
- `render-style="focused"` shows the `tag--{tag-name}` slot.
- With a sidebar connected by `bindNavBar`, Back and Forward also follow links to a tag's page, which have no `#`.
