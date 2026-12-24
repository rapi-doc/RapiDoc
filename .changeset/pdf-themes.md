---
"rapipdf": minor
---

Themes, brand colors and a logo. `theme` is `plain`, the default, or one of two new ones: `modern`, with fading shapes in the corners of the cover, slanted banners, and headings in Montserrat, and `classic`, white with curved tabs, thin lines and muted colors, for print. `primary-color` and `alternate-color` color them, and `logo` puts an SVG, PNG or JPEG on the cover page of every theme.

Layout fixes in every theme:

- Tables no longer run past the right margin after a schema that crosses a page.
- A heading is no longer left alone at the bottom of a page: an operation's title, REQUEST or RESPONSE, a body's heading, or the title and header row of a table. A table that continues on another page repeats its title.
- A field of a schema is no longer divided between two pages, and an opening brace stays with its first field.
- A table row taller than a page is printed in full; the text after the first page was lost.
