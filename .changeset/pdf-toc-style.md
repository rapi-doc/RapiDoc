---
"rapipdf": minor
"@rapidoc/cli": minor
---

The PDF's table of contents can list operations by summary instead of method and path: `toc-style="summary"` on `<rapi-pdf>`, `tocStyle` in `rapipdf/node`, and `rapidoc pdf --toc-style summary`. The default stays `path`. Operations have their number in the contents, the same as in their headings (`1.2`). A long path in the contents now continues under the path instead of under the method, and the methods are a little smaller.
