---
"rapidoc": minor
"@rapidoc/prerender": minor
---

New attribute `try-style`: `inline` (the default) keeps the Try console in each operation; `dialog` opens a request dialog from the operation's TRY button. The dialog has the parameters, headers and body in one scrolling form, takes headers and query parameters the spec doesn't list, shows a long enum as a filterable list, builds the cURL as you type, and shows the response beside the request. It keeps what was typed for each operation while the page is open, and the operation shows its last response (`Last: 200 · 142 ms`), which reopens the dialog. The `before-try`, `after-try` and `request-aborted` events carry `source: "inline"` or `"dialog"`. A scheme's "Set up" in the dialog opens an Authorize modal over it, with the same form as the Authentication section.
