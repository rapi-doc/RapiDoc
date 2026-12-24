---
"rapipdf": patch
---

`import "rapipdf"` no longer fails on a server (Next.js, Nuxt, SvelteKit): it does nothing there. The button of `<rapi-pdf>` keeps the keyboard focus while a PDF is made, pressing Enter again does not make a second one, and the field has a name for screen readers. While a PDF is made the button has `aria-disabled="true"` instead of `disabled`, for CSS that used it. The field and the button look like one control, with the corners of `<rapi-doc>` (`--border-radius` is 0.25rem).
