---
"rapipdf": major
---

Every option has one short name: the attribute `cover-title` of `<rapi-pdf>` is `coverTitle` in `rapipdf/node` and `--cover-title` in `rapidoc pdf`. Rename these in your pages and scripts:

| `<rapi-pdf>` before | Now | `rapipdf/node` before | Now |
| :--- | :--- | :--- | :--- |
| `pdf-title` | `cover-title` | `pdfTitle` | `coverTitle` |
| `pdf-footer-text` | `footer` | `pdfFooterText` | `footer` |
| `pdf-primary-color` | `primary-color` | `pdfPrimaryColor` | `primaryColor` |
| `pdf-alternate-color` | `alternate-color` | `pdfAlternateColor` | `alternateColor` |
| `pdf-schema-style="object"` | `schema-style="tree"` | `pdfSchemaStyle: "object"` | `schemaStyle: "tree"` |
| `pdf-schema-style="table"` | `schema-style="table"` | `pdfSchemaStyle: "table"` | `schemaStyle: "table"` |
| `pdf-sort-tags` | `sort-tags` | `pdfSortTags` | `sortTags` |
| `include-example` | `include-examples` | `includeExample` | `includeExamples` |
| the `localize` property | `labels` | `localize`, `DEFAULT_LOCALIZE` | `labels`, `DEFAULT_LABELS` |
| `output="download"` with `file-name="orders"` | `download="orders.pdf"` | | |
| `button-bg` (also the field's border), `button-color` | CSS on `rapi-pdf::part(button)` | | |
| `input-bg`, `input-color` | CSS on `rapi-pdf::part(input)` | | |

A page that loads `https://unpkg.com/rapipdf/dist/rapipdf-min.js`, without a version, gets this release at once. To stay on version 3 until you have renamed them, load `rapipdf@3`; its last release does not have the fix for local files in the PDF (see "Loading a spec").

`<rapi-pdf>` logs a warning for an attribute with an old name, and `rapipdf/node` throws an error that says the new one. An attribute that is on or off can be written without a value: `<rapi-pdf include-examples hide-input>`. `rapipdf/node` no longer exports `buildSpecModel` and `markdownToPdfmake`, which are internal.
