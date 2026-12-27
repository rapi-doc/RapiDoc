---
"rapidoc": patch
"@rapidoc/prerender": patch
---

`fill-request-fields-with-example="false"` leaves every field of a form body empty: lists on the page, and all form fields in the Try dialog, still started with their examples, and were sent. `x-fill-example: no` now also works on a property of a form body, and in the Try dialog.
