---
title: RapiDoc attributes
description: Change how API reference pages render with the rapidoc key.
---

The reference pages are the `<rapi-doc>` web component. The `rapidoc:` key sets its attributes for every API reference page:

```yaml title="rapidoc.config.yaml"
rapidoc:
  render-style: tag         # tag | read | focused | view
  schema-style: tree        # tree | table
  default-schema-tab: example
  schema-expand-level: 2
  allow-server-selection: true
  font-size: largest
```

Values are strings, numbers or booleans. Every attribute is described in the [RapiDoc API reference](https://rapidocui.com/api). `theme` picks one of RapiDoc's built-in themes for the reference pages (see [API reference colors](/docs/configuration/theme/#api-reference-colors)).

## For one API

An API can have a `rapidoc:` of its own. Give it only what is different: everything else comes from the portal's `rapidoc:`.

```yaml title="rapidoc.config.yaml"
rapidoc:                          # for every API
  allow-try: false
  schema-style: tree

apis:
  - id: orders
    spec: ./specs/orders.yaml     # uses the portal's
  - id: billing
    spec: ./specs/billing.yaml
    rapidoc:
      allow-try: true             # only billing
```

For each attribute, the first of these that has it is used:

1. the API's own `rapidoc:`
2. the portal's `rapidoc:`
3. the default, below

An API's own attributes apply to all its versions, and to its operations embedded in guides. Workflows can use several APIs, so they follow the portal's.

## Portal defaults

Without a `rapidoc:` key, the portal uses:

| Attribute | Default |
| :--- | :--- |
| `render-style` | `tag` |
| `schema-style` | `table` |
| `scale` | `default` |
| `allow-try` | `true` |
| `allow-authentication` | `true` |
| `allow-server-selection` | `false` |
| `show-method-in-nav-bar` | `as-colored-text` |
| `use-path-in-nav-bar` | `false` |

Your `rapidoc:` values, for the portal or for one API, replace these.

## One tag at a time

`render-style` sets how much of an API is on the page at once:

| `render-style` | Shows |
| :--- | :--- |
| `tag` | One tag: its description, then all its operations. Previous and next links lead to the other tags. |
| `read` | The whole API as one long page. A tag's page scrolls to that tag. |
| `focused` | One operation, or one tag's description. |
| `view` | The whole API, with the operations closed until the reader opens them. |

`tag` is the default because only one tag is rendered, so a big API shows much sooner than with `read`. `read` was the default before. To have the whole API on one page again, set:

```yaml title="rapidoc.config.yaml"
rapidoc:
  render-style: read
```

Two attributes change what the pages of `tag` and `focused` list:

| Attribute | Effect |
| :--- | :--- |
| `show-tag-operations` | Below a tag's description: `count` (default) for the number of operations, `list` for a link to each, `chips` for the same links as small chips side by side, or `false`. |
| `show-tag-list` | At the end of the API's first page: `list` (default) for a list of the tags, `count` for one line such as "80 tags · 644 operations", `chips` for each tag as a small chip with its number of operations (nested tags as a card for each tag of the first level), `auto` for the list with up to 15 tags or nested tags and chips with more, or `false`. |

## The API sidebar

The sidebar of an API reference page is drawn by the portal, not by `<rapi-doc>` (its own navigation is hidden). Two navigation attributes still apply to it:

```yaml title="rapidoc.config.yaml"
rapidoc:
  show-method-in-nav-bar: as-colored-block  # as-colored-text (default) | as-colored-block | as-plain-text | false
  use-path-in-nav-bar: true                 # show each operation's path instead of its summary
```

| `show-method-in-nav-bar` | Shows |
| :--- | :--- |
| `as-colored-text` | The method in its color: `GET`, `POST`, `DELETE`. |
| `as-colored-block` | A colored three-letter badge: `GET`, `POS`, `DEL`. |
| `as-plain-text` | The method in the text color. |
| `false` | No method. |

Other navigation attributes, such as `nav-item-spacing` or `nav-bg-color`, have no effect: change the sidebar's look with [your own CSS](/docs/configuration/theme/#your-own-css).

## Another language

`language` shows the reference pages, their sidebar and the operations in your guides in Arabic (`ar`), German (`de`), Spanish (`es`), French (`fr`), Japanese (`ja`), Portuguese (`pt`), Russian (`ru`) or Chinese (`zh`):

```yaml title="rapidoc.config.yaml"
rapidoc:
  language: de
  labels: '{"overview": "Start"}'   # your own words for single texts, as JSON
```

Your spec's own texts stay as they are, and so do the Portal's: its search, menus and page buttons are in English. See [Languages](https://rapidocui.com/docs/rapidoc/customizing/language/) in RapiDoc's docs.

## Choosing and ordering operations

These attributes apply to the reference pages, the sidebar, the pages per tag and the search. Set them for every API, or [for one](#for-one-api):

| Attribute | Effect |
| :--- | :--- |
| `filter-operations` | Shows only [some operations](https://rapidocui.com/examples/filter-operations), such as `"!tag:Admin"`, in the order of its terms: `"tag:Orders /**"` puts a tag first. Without it, tags and operations have the order of the spec. |
| `generate-missing-tags` | Groups operations without a tag by the first part of their path, skipping a version or `api` (`/v1/users` goes under `users`). Set it to a list to skip other parts too: with `"rest, 3"`, `/rest/api/3/issue` goes under `issue`. When off, which is the default, they share one page, `/apis/<id>/general`. |
| `show-unused-tags` | Keeps tags that have a description but no operations. |

A filter only chooses what is shown: the published spec file still has every operation. To keep pages from some readers, use [access rules](/docs/access/access-rules/).

## Attributes the portal sets itself

Some attributes are part of the portal's layout, so setting them under `rapidoc:`, for the portal or for one API, is an error. The message names the key to use instead:

| Attribute | Use instead |
| :--- | :--- |
| `spec-url` | `apis[].spec` |
| `primary-color` | `theme.primary` |
| `color-scheme` | `theme.mode` |
| `show-header`, `show-side-nav` | (the portal draws its own header and sidebar) |
| `update-route`, `goto-path`, `auto-height`, `oauth-receiver` | (set by the page) |
