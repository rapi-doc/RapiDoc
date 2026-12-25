---
"rapidoc": patch
---

The sidebar no longer jumps back to its top while you scroll through the first operations of a tag: the current item stays in view. This also happened in `render-style="read"`.

Changing `render-style` at runtime keeps the reader's place: the same operation or tag is shown in the new style. Before, `read` could go back to the overview, and `focused` always opened its first page.
