---
"@rapidoc/portal": minor
---

Style each area of a portal from `theme.css`: new CSS variables for the header's text, the sidebar, the footer, the search window and code blocks (`--portal-header-fg`, `--portal-sidebar-bg`, `--portal-sidebar-fg`, `--portal-sidebar-border`, `--portal-footer-bg`, `--portal-footer-fg`, `--portal-footer-border`, `--portal-search-bg`, `--portal-code-bg`), and fixed names for the areas (`[data-portal-region="footer"]`). The API reference and embedded operations and workflows now take the background, text, border, card and code colors a portal sets. `theme.css` loads after all of the portal's styles, so rules that lost to them before now apply.
