---
title: Docs, search and redirects
description: The docs folder, table of contents, edit links, last updated dates, the check for broken links, site search and redirects.
---

## Docs

```yaml title="rapidoc.config.yaml"
docs:
  dir: ./docs
  toc: { minHeadingLevel: 2, maxHeadingLevel: 3 }
  editUrl: https://github.com/acme/portal/edit/main/docs/
  lastUpdated: true
  brokenLinks: error
```

| Key | Meaning |
| :--- | :--- |
| `dir` | Folder with the `.md`, `.mdx` and `.mdoc` pages. Default `./docs`. |
| `toc` | The headings shown in "On this page". Default levels 2 to 3. `false` hides it. |
| `editUrl` | Base URL of the docs folder in your repository. Each page gets an "Edit page" link to `<editUrl><path of the page>`. |
| `lastUpdated` | `true` shows [when each guide last changed](#last-updated-date). Default `false`. |
| `brokenLinks` | What a build does about [links that lead nowhere](#broken-links): `error` (default) stops it, `warn` lists them, `off` does not check. |

A page can override the table of contents in its frontmatter with the `tableOfContents` key (see [Markdown](/docs/writing/markdown/#title-and-frontmatter)).

### Last updated date

With `lastUpdated: true`, each guide ends with the date of the last Git commit that changed it. Renaming a file doesn't change its date.

The build needs the full Git history. Many CI services fetch only the newest commit, so every page would get the same date; the build then shows no dates and warns. In GitHub Actions, fetch the history with:

```yaml title=".github/workflows/deploy.yml"
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
```

A page can set its own date in its frontmatter, `lastUpdated: 2026-12-28`, or `lastUpdated: false` for none.

### Broken links

`rapidoc build` checks the links of your guides and [your own pages](/docs/writing/pages/), and the header and footer links on them. A link to a page, file or heading that the portal doesn't have stops the build:

```text
Build failed: 2 broken links:
  docs/quickstart.md: /docs/instal/ (no such page)
  docs/quickstart.md: /docs/webhooks/#retry (no such heading)
```

To build anyway, set `brokenLinks: warn`. `rapidoc dev` doesn't check links.

Not checked: links to other sites, links inside your API specs, and the `#` part of a link to an API page or to one of your own pages.

## Search

```yaml title="rapidoc.config.yaml"
search: true   # default
```

The search box in the header searches the whole portal. The index is built with the site, so there is no search service to run or pay for.

| What is searched | A result for | Shown with |
| :--- | :--- | :--- |
| Guides (`docs/`) | Each page, and each heading in it | The navigation tab the page is in, such as "Guides" or "Reference" |
| API operations (`apis:`) | Each operation of each spec | Its method, path and the API's name |
| [Your own pages](/docs/writing/pages/#search) (`pages/`) | Each page, and each `<h2>` and `<h3>` with an id | "Page" |

A search for several words finds results that have all of them, in any order. A name is found with or without its hyphens, and a tab's name finds that tab's pages. Above the results, filters narrow the list to one kind; a filter shows only for a kind the portal has.

Press `/` or `Ctrl K` (`⌘ K` on a Mac) to open it. With [access rules](/docs/access/access-rules/), readers only find what they may read.

Set `search: false` to remove the search box.

## Redirects

```yaml title="rapidoc.config.yaml"
redirects:
  - { from: /old-page, to: /docs/new-page }
  - { from: /docs/v1/auth, to: https://legacy.acme.com/auth }
```

Each redirect is a page at `from` that sends readers to `to`. Use them when you move a page or rename an API id. `rapidoc migrate` writes redirects for APIs that had a custom path in your old portal.
