---
"rapidoc": patch
"@rapidoc/prerender": patch
---

The table style of a schema keeps 40% of its width for descriptions. In a deeply nested schema the field names took the whole width, so the Description column was missing, and with multiline descriptions the rows were tall and empty. A row with its description open also shows a long field name in full, on several lines, instead of cutting it. A click on a field name that is cut opens its row, also when the description fits on one line, in the table and the tree style.
