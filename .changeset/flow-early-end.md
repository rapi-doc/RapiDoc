---
"rapidoc": patch
"@rapidoc/prerender": patch
---

In `<rapi-flow animate>` and the animated SVG, a path that an `end` action stops early with a pass shows END on the step it stopped at, where it jumped to the outputs, and the outputs stay unlit. The same goes for GOTO, when a path that passed leaves for another workflow.
