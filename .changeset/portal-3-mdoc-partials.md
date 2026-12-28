---
"@rapidoc/portal": major
"create-rapidoc": major
---

Markdoc pages end in `.mdoc`, no longer `.markdoc`: rename the files (page addresses stay the same; the build names any that are left). A file or folder of `docs/` whose name starts with `_` is not a page: use it for text that several pages share, with `{% partial file="../_partials/api-key.mdoc" /%}` in Markdoc or an import in MDX. Such files no longer turn up in the search as results that lead nowhere. See [Upgrading from 2.x to 3.0](https://portal.rapidocui.com/docs/getting-started/upgrading-to-3-0/).

Clearer attribute names, close to those of `<rapi-flow>` and `<rapi-doc-mini>`. In `{% workflow %}`: `arazzo-id` (was `document`), `workflow-id` (`id`), `show-info` (`showInfo`) and `show-view-picker` (`viewPicker`). In `{% api-operation %}`: `api-id` (`api`). A page with an old name stops the build, which gives the new one. New: `operation-id` in `{% api-operation %}`, in place of `path` and `method`.

`rapidoc build` stops on a broken link: one from a guide, a page of your own, the header or the footer to a page, file or heading the portal does not have. Set `docs.brokenLinks: warn` to build anyway. New `docs.lastUpdated: true` shows when each guide last changed, from the Git history.

Raw HTML works in `.mdoc` pages, as in Markdown; it was shown as typed. Put text such as `<id>` in backticks: a tag that is not closed stops the build.

Badges look the same in Markdoc, MDX and the sidebar: a soft tint of their color without a border, readable in both themes.

In guides, `{% icon %}` and the `icon` of `{% linkbutton %}` and `<LinkButton>` take Phosphor icon names, like the rest of the portal (they took Starlight's), and `{% linkcard %}` and `{% linkbutton %}` lead to the right page on a portal served under a path.

The highlighted entry of a file tree can be read again, and `<kbd>` in a guide looks like a key.

A `.md` page that names a portal component, such as `<Card>`, no longer shows an `import` line at the top.

A `<Button>` or `<OpenPlaygroundButton>` on a line of its own in an MDX guide no longer touches the text around it.

In a table of a guide, a short value such as `default` is no longer split over two lines on a narrow screen.

A table of a guide that scrolls sideways can be scrolled with the keyboard.

New: `{% fields %}` and `{% field %}` in Markdoc, and `<Fields>` and `<Field>` in MDX, show attributes, parameters or keys as a framed table, with their type, default and a list of values under a label of your own, such as `values="ALLOWED:paid,sent"`.

File trees look like code blocks: the same background, border and corners, with Phosphor icons like the rest of the portal, and quieter comments. They follow `--portal-code-bg`, `--portal-border` and `--portal-radius`.

Inline code is calmer: a lighter tint without a border, and no tint in tables and headings.
