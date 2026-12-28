---
title: Upgrading from 2.x to 3.0
description: What to change when moving a RapiDoc Portal from 2.x to 3.0 - Markdoc files end in .mdoc, names that start with _ are not pages, HTML works in Markdoc, clearer attribute names, and a broken link stops the build.
tableOfContents: false
---

3.0 changes which files of `docs/` are pages, HTML now works in Markdoc pages, two tags have clearer attribute names, and a build stops on a broken link. Your configuration and commands work as before.

```bash
npm install @rapidoc/cli@3 @rapidoc/portal@3
```

and `@rapidoc/server@3` or `@rapidoc/mock@3` if your project has them.

## Rename `.markdoc` files to `.mdoc`

Markdoc pages now end in `.mdoc`, the extension Astro and Markdoc's own tools use. In a Git repository, this renames them all (macOS and Linux):

```bash
git ls-files -z '*.markdoc' | while IFS= read -r -d '' f; do git mv "$f" "${f%.markdoc}.mdoc"; done
```

Page addresses and `navigation:` stay the same, since neither has the extension. If a `.markdoc` file is left, the build stops and names it.

## Names that start with `_`

A file or folder of `docs/` whose name starts with `_` is no longer a page. It is for text that [several pages share](/docs/writing/markdoc/#share-text-between-pages).

| In `docs/` | 2.x | 3.0 |
| :--- | :--- | :--- |
| `_drafts/plan.md` | A page | Not a page |
| `_plan.md` | No page, but a search result that led nowhere | Not a page, and not in the search |

To keep such a page, rename the file or folder without the `_`.

## Raw HTML in `.mdoc` pages

HTML in a Markdoc page, such as `<kbd>K</kbd>`, now works as it does in Markdown. In 2.x it was shown as typed. The exception is the content of `<script>` and `<style>`: characters such as `<` and `&` are escaped there, so put scripts and styles in a file of `public/` or in an `.mdx` page.

Text in angle brackets, such as `<id>`, now counts as an HTML tag. Put it in backticks. Without a closing tag it stops the build, which names the page and says `Node 'paragraph' is missing closing`.

## New attribute names in `{% workflow %}` and `{% api-operation %}`

The names now say what they take, and match the attributes of the web components `<rapi-flow>` and `<rapi-doc-mini>` where they mean the same:

| Tag | 2.x | 3.0 |
| :--- | :--- | :--- |
| `{% workflow %}` | `document` | `arazzo-id` |
| | `id` | `workflow-id` |
| | `showInfo` | `show-info` |
| | `viewPicker` | `show-view-picker` |
| `{% api-operation %}` | `api` | `api-id` |

A page with an old name stops the build, which says what the new one is. An operation can now also be named by its `operationId`, in place of `path` and `method`: `{% api-operation api-id="orders" operation-id="createOrder" /%}`. See [API operation](/docs/components/api-operation/) and [Workflow](/docs/components/workflow/).

## Icon names of link buttons and `{% icon %}`

`{% icon %}`, and the `icon` of `{% linkbutton %}` and `<LinkButton>`, now take [Phosphor](https://phosphoricons.com) names, like every other icon in the portal. They took Starlight's names, so `right-arrow` becomes `arrow-right`. An unknown name doesn't stop the build: it logs `Unknown icon "right-arrow"` and shows no icon, so search your pages for the old names. `size` of `{% icon %}` is now `16` or `24`.

## Broken links stop the build

`rapidoc build` now checks the links on your pages, including those in the header and footer, links to files, and your own pages in `pages/`. It stops if one leads to a page or heading that isn't there. It lists each one with its file.

Fix them, or build anyway with a warning:

```yaml title="rapidoc.config.yaml"
docs:
  brokenLinks: warn
```

See [Broken links](/docs/configuration/docs-search-redirects/#broken-links) for what is checked.

## New: last updated dates

`docs.lastUpdated: true` shows when each guide last changed, from the Git history. It is off by default. See [Last updated date](/docs/configuration/docs-search-redirects/#last-updated-date).
