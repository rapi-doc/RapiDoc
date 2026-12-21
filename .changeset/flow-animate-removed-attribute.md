---
"rapidoc": patch
---

`<rapi-flow>` no longer throws when `animate` or `animate-loop` is removed from it: a removed `animate` stops the animation and a removed `animate-loop` plays it once, as when they were never set.
