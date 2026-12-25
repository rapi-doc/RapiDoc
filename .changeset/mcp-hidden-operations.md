---
"rapidoc": patch
"@rapidoc/mcp": patch
---

The MCP export leaves out the operations of a tag or tag group marked `x-internal` or `x-hidden`, and operations whose mark is written as text (`x-internal: "true"`), as the page does. Before, they were exported as tools. An operation that is also in a shown tag is still exported.
