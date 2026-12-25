---
"rapidoc": patch
"@rapidoc/prerender": patch
"@rapidoc/mcp": patch
---

Tags whose names gave the same ID, or an empty one, have IDs of their own (`用户` is `tag--用户`, `C++` after `C` is `tag--c-2`), so each can be linked to and opened; every other ID is unchanged. A `<rapi-doc>` moved to another place in the page keeps its content. Links to the operations of a tag named "Overview" work in a spec with tag groups.
