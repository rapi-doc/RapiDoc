---
title: Style each area
description: Color the header, sidebar, footer, cards, search and code blocks with CSS variables, or restyle one area with your own CSS.
---

`theme.primary` sets one accent color for the whole portal. To give an area its own look, set its CSS variables in [your own stylesheet](/docs/configuration/theme/#your-own-css). There is nothing to add to `rapidoc.config.yaml` beyond the file itself:

```yaml title="rapidoc.config.yaml"
theme:
  css: ./theme.css   # or a list: [./styles/header.css, ./styles/footer.css]
```

```css title="theme.css"
:root[data-theme="light"] {
  --portal-sidebar-bg: #ecdfc8;
  --portal-footer-bg: #93a67f;
  --portal-footer-fg: #1f2a19;
}
:root[data-theme="dark"] {
  --portal-sidebar-bg: #241a14;
  --portal-footer-bg: #3a4934;
  --portal-footer-fg: #f3e8d8;
}
```

Set a value for each theme. A variable you leave out keeps the portal's own color.

## General colors

These color the whole portal. Each area uses them until it has its own.

| Variable | Colors |
| :--- | :--- |
| `--portal-bg` | Pages |
| `--portal-surface` | Menus and form fields |
| `--portal-fg` | Body text |
| `--portal-heading` | Headings |
| `--portal-muted` | Secondary text |
| `--portal-border` | Lines and borders |
| `--portal-hover-bg` | The row or button under the pointer |
| `--portal-primary` | The accent: buttons and icons |
| `--portal-primary-text` | The accent as text, such as links |
| `--portal-on-primary` | Text on an accent-filled button |
| `--portal-radius` | Corners of cards, callouts, buttons and code blocks |

## Colors of one area

| Area | Variable | Without it |
| :--- | :--- | :--- |
| Header | `--portal-header-bg` | `--portal-bg`, or a light grey in the light theme |
| | `--portal-header-fg` | `--portal-fg` and `--portal-muted` |
| | `--portal-header-border` | A subtle line |
| Sidebar | `--portal-sidebar-bg` | `--portal-bg` |
| | `--portal-sidebar-fg` | `--portal-muted` |
| | `--portal-sidebar-label` | Group headings: a step fainter than the links |
| | `--portal-sidebar-border` | `--portal-border` |
| Footer | `--portal-footer-bg` | The header's background |
| | `--portal-footer-fg` | `--portal-fg` and `--portal-muted` |
| | `--portal-footer-border` | `--portal-border` |
| Cards | `--portal-card-bg` | A step above the page |
| | `--portal-card-shadow` | A thin ring and a soft shadow |
| | `--portal-card-shadow-hover` | The same, a little stronger |
| Search window | `--portal-search-bg` | White, or `--portal-surface` in the dark theme |
| Code blocks and file trees | `--portal-code-bg` | The code theme's background |

A `-fg` variable colors all of the area's text, so check that it reads well on the area's background: 4.5:1 or more. The header's menus open on `--portal-surface` and keep the general text colors.

## The API reference follows

The API reference, and the operations and workflows you embed in guides, take the colors you set: `--portal-bg`, `--portal-fg`, `--portal-border`, `--portal-card-bg` and `--portal-code-bg`. The API sidebar takes the sidebar's. You don't need RapiDoc's own variable names.

With a [RapiDoc theme](/docs/configuration/theme/#api-reference-colors) (`rapidoc.theme: jade`), the API reference pages keep that theme's colors. The sidebar and footer variables still apply there if you set them.

## Restyle a whole area

For more than colors, write CSS for the area itself. Each one has a fixed name that stays the same between releases:

| Selector | Area |
| :--- | :--- |
| `[data-portal-region="header"]` | The header, with the announcement bar and tabs |
| `[data-portal-region="sidebar"]` | The sidebar, in guides and in the API reference |
| `[data-portal-region="toc"]` | "On this page" |
| `[data-portal-region="footer"]` | The footer |
| `[data-portal-region="search"]` | The search window and the backdrop behind it |

Your stylesheet loads after the portal's, so these selectors win without `!important`. Class names inside an area can change between releases.

### Example: a file tree in your colors

A [file tree](/docs/components/file-tree/) takes its background from `--portal-code-bg`, its lines from `--portal-border` and its corners from `--portal-radius`. To change only the trees, style the element:

```css title="theme.css"
starlight-file-tree {
  background-color: #faf6ef;
  border: 0;
}
starlight-file-tree svg {
  fill: #b3541e;                    /* the folder and file icons */
}
```

### Example: a footer with grass

This draws a strip of grass along the top of a green footer, as on the [Petstore demo](https://petstore.rapidocui.com). The strip is an image in `public/` that repeats from side to side.

```css title="theme.css"
:root {
  --portal-footer-bg: #93a67f;
  --portal-footer-fg: #1f2a19;
  --portal-footer-border: #7d916a;
}
[data-portal-region="footer"] {
  position: relative;
  margin-top: 5.25rem;              /* room for the grass */
  border-top: 0;
}
[data-portal-region="footer"]::before {
  content: "";
  position: absolute;
  inset: auto 0 calc(100% - 1px);   /* on the footer's top edge */
  height: 84px;
  background: url("/grass.svg") 50% 100% / 1600px 84px repeat-x;
  pointer-events: none;
}
```

For another picture in the dark theme, add a rule that starts with `:root[data-theme="dark"]` and sets `background-image`.
