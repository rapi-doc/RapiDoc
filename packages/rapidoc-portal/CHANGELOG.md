# @rapidoc/portal

## 3.0.0

### Major Changes

- 5d8f14d: Markdoc pages end in `.mdoc`, no longer `.markdoc`: rename the files (page addresses stay the same; the build names any that are left). A file or folder of `docs/` whose name starts with `_` is not a page: use it for text that several pages share, with `{% partial file="../_partials/api-key.mdoc" /%}` in Markdoc or an import in MDX. Such files no longer turn up in the search as results that lead nowhere. See [Upgrading from 2.x to 3.0](https://portal.rapidocui.com/docs/getting-started/upgrading-to-3-0/).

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

### Minor Changes

- 7a0282c: `rapidoc: { language: de }` shows the API reference pages, their sidebar and operations embedded in guides in another language (`ar`, `de`, `es`, `fr`, `ja`, `pt`, `ru`, `zh`), for the portal or for one API. The Portal's own texts stay in English. The filter box of the API sidebar now says "Filter..." instead of "Filter endpoints...".
- bad2bcb: A top-level group of a documentation sidebar shows its `icon`, small and in the label's color. The config accepted the key there before but nothing was drawn, so a portal that has it set now shows the icon.

### Patch Changes

- b6256bd: GET, POST and DELETE are a little brighter in the light color scheme (`#336dec`, `#048560`, `#dc2626`), still 4.5:1 or more on white.
- f0f42be: Updated dependencies to their latest patch and minor releases: Astro 7.5.4, Hono 5.0.6, Ajv 8.21.0, marked 18.4.5, js-yaml 5.6.2, `@apidevtools/json-schema-ref-parser` 16.1.12 and `@clack/prompts` 1.9.1.
- 9da0406: The items of a header menu and, in the search window, the selected result and the filter under the pointer are highlighted in the light theme too. Their background is now the theme's `--portal-hover-bg`, in both themes.
- 1155abb: The colors of the methods are easier to read and to tell apart. In dark color schemes, `GET`, `DELETE`, `QUERY` and `TRACE` are lighter. In light ones, `DELETE` is a brighter red, `PUT` is ochre, no longer close to that red, and `HEAD` is a darker brown. In RapiDoc Portal's search, the method badges have light colors in light mode.
- cc9a99e: With `render-style="tag"`, the previous and next links at the end of a page are one bar: a quiet "Previous" button and the next page as a card, the same bar RapiDoc Portal draws under its guides. The card's title has a new part, `tag-pagination-title`. In a portal, the bar on API pages has the guides' corners and text sizes.
- 9da0406: The search box in the header shows `/` as its shortcut, where it showed `⌘K`, which is not a key on Windows or Linux. `⌘K` and `Ctrl+K` still work. Typing `/` in a field of the API reference no longer opens the search.
- 9da0406: The underline of the selected header tab shows at its full 2px; half of it was cut off.
- 871bb40: A sidebar bound with `bindNavBar` jumps to the current item when it is out of view, where it used to glide there, and marks the operation a pre-rendered page opens at, where the tag stayed marked. `@rapidoc/prerender` has a new function, `getNavStateScript(key)`: an inline script for sites with a page per tag that gives the sidebar back as the reader left it on the page before, with tags open or closed as they were and the list where it was, for each API. A portal's API sidebar uses it, so the item you click does not move when the click loads another tag's page, and an API's tab goes back to the operation you last had open there (the tab of the API you are in goes to its first page).
- Updated dependencies [4db4ad0]
- Updated dependencies [facd0b0]
- Updated dependencies [3db89c0]
- Updated dependencies [b6256bd]
- Updated dependencies [b6f3a37]
- Updated dependencies [9af86fe]
- Updated dependencies [f0f42be]
- Updated dependencies [7df0443]
- Updated dependencies [0817ea7]
- Updated dependencies [5937ec2]
- Updated dependencies [7a0282c]
- Updated dependencies [57783e9]
- Updated dependencies [1155abb]
- Updated dependencies [2e23bd1]
- Updated dependencies [cc9a99e]
- Updated dependencies [89c743f]
- Updated dependencies [35f23de]
- Updated dependencies [35f23de]
- Updated dependencies [63cd610]
- Updated dependencies [871bb40]
- Updated dependencies [8019bcb]
- Updated dependencies [85845e0]
- Updated dependencies [42be9b8]
- Updated dependencies [de1d80c]
  - rapidoc@16.3.0
  - @rapidoc/prerender@3.0.0
  - @rapidoc/mcp@3.0.0

## 2.5.0

### Patch Changes

- Updated dependencies [741d0de]
- Updated dependencies [025465c]
- Updated dependencies [310e4d0]
  - rapidoc@16.2.0
  - @rapidoc/prerender@2.5.0
  - @rapidoc/mcp@2.5.0

## 2.4.0

### Minor Changes

- cc2a575: An API can have its own RapiDoc attributes, under `apis[].rapidoc`: for example `generate-missing-tags` for the one spec without tags, or `allow-try: false` for one API. They are added to those of the portal's `rapidoc:` and win over them.

### Patch Changes

- Updated dependencies [43dfced]
  - rapidoc@16.1.0
  - @rapidoc/prerender@2.4.0
  - @rapidoc/mcp@2.4.0

## 2.3.0

### Minor Changes

- 9537fdc: `title` is optional in `footer.columns`. One group without a title is a row of links on one line; next to other groups, a group without a title continues the column before it.
- e4caa41: Style each area of a portal from `theme.css`: new CSS variables for the header's text, the sidebar, the footer, the search window and code blocks (`--portal-header-fg`, `--portal-sidebar-bg`, `--portal-sidebar-fg`, `--portal-sidebar-border`, `--portal-footer-bg`, `--portal-footer-fg`, `--portal-footer-border`, `--portal-search-bg`, `--portal-code-bg`), and fixed names for the areas (`[data-portal-region="footer"]`). The API reference and embedded operations and workflows now take the background, text, border, card and code colors a portal sets. `theme.css` loads after all of the portal's styles, so rules that lost to them before now apply.
- 2876f17: New setting `auth.picture`: with `false`, the signed-in reader's icon in the header is their initials in the portal's colors, not the picture the sign-in provider sends. The default, `true`, shows the picture as before. The initials are easier to read (the portal's accent color, with black or white letters) and also stay when a picture doesn't load, where the header had a broken image.
- 1460e5d: The `workflow` tag takes `animate`: `happy`, `tour` or a scenario such as `pay:503,200` plays the workflow through its diagram, without sending a request. Without it, the diagram stands still as before. With `viewPicker=true`, the reader can switch the diagram between minimal, compact and expanded; `showInfo=false` hides the workflow's own title and description.

### Patch Changes

- 9322807: The API catalog no longer shows a fixed line of text under its title, and the card of an API without a description no longer shows a made-up one.
- 4e0fd69: The API catalog's title looks like the title of a docs page: at the left, in the same size, with less space around it.
- 4e0fd69: Headings on the API reference and the API catalog have the same color as in guides, `--portal-heading`. A portal that sets this color in `theme.css` now also gets it in embedded operations and workflows.
- a268df1: The search window no longer says "No results found" before you type, or above the results. The filters are hidden when all results are of one kind, as intended.
- @rapidoc/mcp@2.3.0
  - @rapidoc/prerender@2.3.0

## 2.2.0

### Minor Changes

- 372c2fd: With `auth.tryIt`, **Run workflow** on an embedded workflow sends the signed-in reader's access token, as **Try** does.

### Patch Changes

- Updated dependencies [c59af6f]
  - rapidoc@16.0.2
  - @rapidoc/prerender@2.2.0
  - @rapidoc/mcp@2.2.0

## 2.1.0

### Minor Changes

- c8995a9: Every page of an API reference has its content in its HTML, in any `render-style`, so search engines and AI tools that run no JavaScript can read it: the overview, and each tag with its operations, parameters, request bodies, responses and schemas. A page too large for all of that has less for every operation, and `rapidoc build` names it. Readers see the content before RapiDoc has loaded, and nothing moves when it has. Each tag's page has a title and description of its own, in place of the API's. `prerender` under an API turns this off (`false`) or lifts the size limit (`true`); the default is `auto`.

### Patch Changes

- 751411a: `rapidoc build` stops when `access` protects an API but not the pages of its tags, which have its operations in them (`path: /apis/orders` in place of `/apis/orders/**`), and names the pages. It no longer runs out of memory on schemas that share many parts: a page stops being written once it is over its size limit. Tags with the same slug have a page each. A version named like a tag of the default version is an error there too, instead of two pages with one address.
- Updated dependencies [0c2aceb]
- Updated dependencies [c8995a9]
- Updated dependencies [751411a]
- Updated dependencies [751411a]
- Updated dependencies [0c2aceb]
  - rapidoc@16.0.1
  - @rapidoc/prerender@2.1.0
  - @rapidoc/mcp@2.1.0

## 2.0.0

### Major Changes

- b4e5e15: RapiDoc 16. `sort-tags`, `sort-endpoints-by`, `sort-schemas` and `show-badges-in-nav-bar` in a portal's `rapidoc:` block are an error that says what to use instead; the options `sortTags`, `sortSchemas`, `sortEndpointsBy` and `showBadgesInNavBar` of `@rapidoc/prerender` are gone. `x-taggroups` in a spec is no longer read: use `x-tagGroups`. See [Upgrading from 1.x to 2.0](https://portal.rapidocui.com/docs/getting-started/upgrading-to-2-0/).

### Patch Changes

- Updated dependencies [b4e5e15]
- Updated dependencies [b4e5e15]
  - @rapidoc/prerender@2.0.0
  - @rapidoc/mcp@2.0.0
  - rapidoc@16.0.0

## 1.5.0

### Minor Changes

- 4cd93c6: Large APIs open faster in a portal: each tag's page has only its part of the spec, with the schemas it uses, instead of loading the whole spec. A tag of GitHub's API (an 8.6 MB spec) shows in about 0.2 seconds instead of 1.2. It is on for spec files over 1 MB; `apis[].splitByTag: true` or `false` decides for one API. With it, moving to another tag loads that tag's page, and the built site is larger.

### Patch Changes

- Updated dependencies [4cd93c6]
- Updated dependencies [017f8dd]
  - @rapidoc/prerender@1.5.0
  - rapidoc@15.6.0
  - @rapidoc/mcp@1.5.0

## 1.4.0

### Minor Changes

- d1e138b: `generate-missing-tags` skips a version or `api` at the start of a path: `/v1/customers/{id}` goes under `customers`, not `v1`. An API whose paths all start with `/v1` gets a tag for each resource. If you use the option with such paths, links to the old tag (`#tag--v1`, or `/apis/<id>/v1` in a portal) no longer lead to one.

  It also takes a list of other path parts to skip: with `generate-missing-tags="rest, 3"`, `/rest/api/3/issue` goes under `issue`. Before, any value but `true` turned the option off; now only `false` or an empty value does.

  The types and the JSON Schema of the attributes accept such a list, and the terms `allow-try` takes (`!deprecated`). They allowed only `true` and `false`.

- c147766: API reference pages show one tag at a time: the default `render-style` is now `tag`. A tag's page has its description and all its operations, with links to the previous and next tag, and big APIs show much sooner. Moving to another tag changes the address without loading a page, and Back returns. For the whole API on one page, as before, set `render-style: read` under `rapidoc:`. Portals that set `render-style` keep theirs.

  - Operations without a tag have a page, `/apis/<id>/general`. Before, they were linked on the API's overview; those links still work. When 50 or more operations of an API have no tag, `rapidoc build`, `dev` and `validate` print a note.
  - The version picker, and the link to the current version, go to the tag the reader has moved to, not the one the page was opened on.
  - New portals from `rapidoc init` and `npm create rapidoc` start with `render-style: tag`.

### Patch Changes

- bc11e01: `filter-operations`, `generate-missing-tags`, `sort-tags`, `sort-endpoints-by` and `show-unused-tags` under `rapidoc:` now also apply to the API sidebar, the pages per tag and the search. Before, a filtered operation stayed in the sidebar, and a generated tag had no page.

  Other fixes:

  - Large YAML specs with many aliases, such as GitHub's, are in the search. They were left out with a warning.
  - Back between two tag pages shows the tag of the address.
  - With `render-style: focused`, a tag's page opens on that tag instead of the API's overview.

- Updated dependencies [c147766]
- Updated dependencies [d1e138b]
- Updated dependencies [88198a9]
- Updated dependencies [b6c47bb]
- Updated dependencies [b6c47bb]
- Updated dependencies [bc11e01]
  - rapidoc@15.5.0
  - @rapidoc/prerender@1.4.0
  - @rapidoc/mcp@1.4.0

## 1.3.0

### Patch Changes

- d0dac14: Updated dependencies, among them Astro 7.5, Starlight 0.43, Markdoc 0.7, Hono 5 (in the server and the mock server), marked 18.4, pdfmake 0.3.16 and the Scalar OpenAPI parser.
- Updated dependencies [d1e20c3]
- Updated dependencies [d0dac14]
- Updated dependencies [3009438]
- Updated dependencies [5c1c4be]
- Updated dependencies [d26d14a]
- Updated dependencies [5bf7c71]
- Updated dependencies [21bf14a]
- Updated dependencies [bc4baae]
- Updated dependencies [b05d74d]
- Updated dependencies [d1e20c3]
  - rapidoc@15.4.0
  - @rapidoc/prerender@1.3.0
  - @rapidoc/mcp@1.3.0

## 1.2.0

### Minor Changes

- e67e485: A header menu now opens anywhere in the bar's height over its label, and stays open for a moment when the pointer slips off it. `footer.copyright` can contain `{year}`, which becomes the year of the build.
- 61ca756: A header menu's `footer` takes a list: links, and rows of links after a label, such as `{ label: Try in your browser, items: [...] }`, shown on one line under the menu and with its items on narrow screens. A single link still works as before.
- 9f1e58c: `<rapi-flow>`: `spec-url` is now `openapi-url`, `allow-run` is `allow-try`, `workflow-list` is `workflow-picker` (`dropdown`, `sidebar`, `none`), and the events `flow-loaded`, `step-end` and `workflow-run` are `after-load`, `after-step` and `after-workflow`. `show-view-toggle` is `show-view-picker` (part `view-picker`), and with the new `show-source-panel` (part `source-panel`, was `document`) both are hidden unless set to `true`. Its CSS parts are named by area (`arazzo-url-*`, `workflow-header`, `workflow-picker`, `workflow-select`, `workflow-title`, `workflow-description`, `back-button`, `run-panel`, `run-log-toggle`), and, as on `<rapi-doc>`, buttons also have the parts `btn` and `btn-primary` or `btn-outline`, text fields `textbox`, and headings `heading heading-N`. Upgrade `@rapidoc/portal` and `@rapidoc/cli` together with `rapidoc`: their 1.1 releases write the old names.

### Patch Changes

- Updated dependencies [2c1c38c]
- Updated dependencies [60801ff]
- Updated dependencies [9f1e58c]
  - rapidoc@15.3.0
  - @rapidoc/prerender@1.2.0
  - @rapidoc/mcp@1.2.0

## 1.1.3

### Patch Changes

- Updated dependencies [f9d42c8]
  - rapidoc@15.2.1
  - @rapidoc/prerender@1.1.3
  - @rapidoc/mcp@1.1.3

## 1.1.2

### Patch Changes

- Updated dependencies [3f23682]
  - rapidoc@15.2.0
  - @rapidoc/prerender@1.1.2
  - @rapidoc/mcp@1.1.2

## 1.1.1

### Patch Changes

- Updated dependencies [1003943]
  - rapidoc@15.1.1
  - @rapidoc/prerender@1.1.1
  - @rapidoc/mcp@1.1.1

## 1.1.0

### Patch Changes

- Updated dependencies [6ced30f]
- Updated dependencies [a091af7]
- Updated dependencies [4780430]
- Updated dependencies [f528a0c]
- Updated dependencies [2fc8783]
- Updated dependencies [4020fd6]
- Updated dependencies [b52cec3]
- Updated dependencies [9c6619c]
- Updated dependencies [6f8833f]
- Updated dependencies [01dac35]
- Updated dependencies [89c1321]
  - @rapidoc/mcp@1.1.0
  - @rapidoc/prerender@1.1.0
  - rapidoc@15.1.0

## 1.0.0

### Major Changes

- aa3c878: RapiDoc and its family, in sync: RapiDoc Portal and the RapiDoc CLI (with the server, the mock, the prerenderer, the MCP builder and `create-rapidoc`), the integration contract (`@rapidoc/embed`) and RapiDoc for Hono, Express and Fastify were reviewed end to end together with `rapidoc` 15 and are 1.0.0, a new start for the family. The same names for the same things, one sidebar from `<rapi-doc>` to the portal, and safer defaults everywhere; names that were wrong or unclear were corrected once, with no old spellings kept: the portal site's "Upgrading from 0.2 to 1.0" page lists every change. From here they follow semver: a breaking change to the config, the CLI, the integration contract or an integration's options comes only in a new major version.

### Minor Changes

- 57367d1: Without `theme.primary`, a portal now uses the accents of RapiDoc's default theme, `amber`: `#f6a821` in dark mode and `#ab6534` with white text in light mode, on its own pages, the API reference and embedded operations (was `#f76b39` in both). Only the accent changes; the portal's surfaces stay its own. A portal that sets `theme.primary` keeps that color in both modes.
- 708f82e: With `site.url` set, a build writes a `robots.txt` that names the sitemap, so search engines and AI crawlers find every page. A `robots.txt` in the project's `public/` folder still replaces it, and `site.noindex` still writes one that keeps crawlers out.

### Patch Changes

- aa3c878: Clean-up before 1.0, with no old names kept. Markdoc tags: `{% api-operation %}` takes the API's id as `api` (was `spec`), `{% workflow %}` takes the `workflows:` entry's id as `document` (was `file`), `{% tab %}` takes `label` only (`name` is gone), and `{% card-grid columns=N %}` now sets the number of columns (1 to 4, default 3; it was ignored and always 2). An old attribute fails the build as an unknown attribute. `@rapidoc/portal` no longer exports the unused second Markdoc renderer (`compileMarkdoc`, `compileDocFile`, `createMarkdocConfig`, `markdocTags`, `extractHeadings`, the `./markdoc` subpath) or `searchRecords`; `resolveConfig` replaces `normalizeConfig` as the config helper. The header and footer for a page with its own document are imported under their real names, `@rapidoc/portal/components/PortalPageHeader.astro` and `PortalPageFooter.astro` (were `PortalHeader.astro` and `PortalFooter.astro`), and the paths the build's workspace imports moved under `@rapidoc/portal/internal/`. Without `site.url`, pages no longer get a canonical link and a sitemap on the placeholder domain `developer.portal`: a build has neither and prints one note that both need `site.url`. `rapidoc migrate` takes the project folder (`rapidoc migrate [dir]`) and `--force` / `-f`; when `rapidoc.config.yaml` exists and it cannot ask (no terminal, or `--yes`), it stops unless `--force` is given. `@rapidoc/cli` has an `exports` field: it is a command, and none of its files can be imported. New portals from `create-rapidoc` and `rapidoc init` use the new attribute names.
- 7c9a56d: The sidebars' group headings and section labels, in the guides and the API reference, are a step fainter than the links, so the links read first. Their color is the new `--portal-sidebar-label` token (4.5:1 or more on the default themes).
- aa3c878: Clean-up of `@rapidoc/prerender` before 1.0.0. Options have one name each, the name of `<rapi-doc>`'s property: `usePathInNav` is now `usePathInNavBar`, `renderSchema`'s `style` is `schemaStyle`, the API key option is `apiKeyName`, and `getNavFilterHtml` takes `searchPlaceholder` only. Every option that is an attribute of `<rapi-doc>` can also be written in kebab-case, in every function, and an option name a function does not know is an error that lists the valid ones (`renderRapiDoc` still passes any other attribute on to the element). `renderRapiDoc` writes an attribute only for an option you passed and renders with the element's own defaults, so the defaults are now `layout: "row"`, `schemaStyle: "tree"` and `allowAdvancedSearch: true`; pass the old values (`"column"`, `"table"`, `false`) to keep them. A spec that cannot be loaded throws an error that says what was being loaded and why, in place of an almost empty result, and a path that is not a file is `file not found`, not a request to `http://localhost`. `getSpecNavigation` returns exactly the documented fields of an operation. A closing slash on `basePath` no longer gives two forms of link. Removed from the exports: the default export, `resolveSpecInput`, `renderNavBarHtml`, `renderTemplateToString`, `escapeHtml` and `getMethodBadge` (use `getNavBarHtml`; the others are internal), the types `RapiDocOptions` and `RenderNavBarHtmlOptions` (now `RenderRapiDocOptions` and `NavBarOptions`), and the `theme` and `colorScheme` options of `getBundledCss`, which did nothing. In RapiDoc Portal, a build now fails, naming the API and the spec, when a spec cannot be read, parsed or fetched, where it used to publish the API page with an empty sidebar; `rapidoc dev` shows the error on that API's page. An API whose `spec` is a URL gets its tag pages (the sidebar's links to them returned 404), from one fetch at build time. Search results for operations open the operation: they link to its tag's page and anchor as the sidebar does, and operations marked `x-internal` or `x-hidden` are not in the index. The "RapiDoc bundle is missing" error tells npm users to reinstall `rapidoc`.
- aa3c878: Security fixes. `@rapidoc/server`: the sign-in cookie, which `/_rapidoc/auth/login` gives any visitor, was accepted as a session, opening pages for all signed-in readers without signing in (pages limited to groups or emails were not affected); every sealed cookie and token now has one use. The server also refuses a build whose `protected/` folder has no `rapidoc-server.json`, needs a public URL (`site.url` or `RAPIDOC_PUBLIC_URL`) to sign readers in anywhere but `localhost`, limits request bodies, and sends `frame-ancestors` (`RAPIDOC_FRAME_ANCESTORS`), referrer and HSTS headers. `rapidoc` and `@rapidoc/prerender`: HTML in descriptions is reduced to a fixed list of elements and attributes, in every browser and in pre-rendered pages, where it was not sanitized at all; `javascript:` addresses from a spec are no longer links; a spec value can no longer pass for a template in the prerenderer. `rapidoc build` refuses an output folder that is, holds or is inside a source folder (`--out-dir public` emptied `public/`). `rapidoc mock` and `rapidoc dev` listen on `localhost` by default (`--host 0.0.0.0` for a container or a shared server; `dev` has `--host` now), and the mock takes an imported spec only from a program on its machine or its own page, never from another site's page or through a proxy, and does not let it read other local files.
- aa3c878: The sidebar has a new look with three levels: upper-case section labels (Overview, tag groups, Components, or the tags themselves when there are no tag groups), rows with icons for the API title, servers and authentication, and compact operation rows under a guide line with the method first. The current item is a filled block. A tag's name opens a closed tag as well as going to its section. `nav-item-spacing` is removed (set `--sidebar-item-padding` instead), tag groups no longer collapse, and `show-method-in-nav-bar` now defaults to `as-colored-text`. See the v14 to v15 migration guide. RapiDoc Portal's docs sidebar takes the same three levels: a tab's top-level groups are section labels, their items rows with icons, deeper items compact rows under a guide line.
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [f0c81ab]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
  - rapidoc@15.0.0
  - @rapidoc/mcp@1.0.0
  - @rapidoc/prerender@1.0.0

## 0.2.6

### Patch Changes

- 085fd99: On API reference pages, the tabs above the sidebar (`header.tabs: sidebar` or `sidebar-select`) sit inside the sidebar with the same spacing as in the guides' sidebar, instead of against its left edge, and the `sidebar-select` list opens over the endpoint filter instead of under it.
  The tab rows have their own line height, so they are the same size on docs pages and API reference pages.
- c140a01: `rapidoc dev` can point links to other sites at local dev servers: set `RAPIDOC_DEV_LINKS="https://example.com=http://localhost:4321,..."` and links to those addresses in the pages it serves go to the local servers, so sites that link to each other can be tested together. Builds are not affected.
- 384844c: With `header.tabs: sidebar` or `sidebar-select`, a portal with one navigation tab shows no tab list or switcher above the sidebar: there is nothing to switch between.
- daa38ee: A project's own page that brings its own document can now take the portal's footer, as it takes the header: `import PortalFooter from '@rapidoc/portal/components/PortalFooter.astro'`.
- dff1c76: A portal can have its own pages: every `.astro` file in a `pages/` folder next to `rapidoc.config.yaml` becomes a page at its path (`pages/pricing.astro` is `/pricing`, `pages/index.astro` the home page, with `docs/index.*` then the page at `/docs`, `pages/items/[id].astro` a page per item). A page takes the portal's header, footer and theme from `PortalLayout`, or writes its own document and takes only the title, favicon and `head:` entries from `@rapidoc/portal/components/PortalHead.astro`. A page with its own document can also take the portal's header alone, from `@rapidoc/portal/components/PortalHeader.astro`, so a site has one header on every page. Pages and components can read the project's files through `projectDir` of `virtual:rapidoc-portal/project`. The search index now lists a folder's `index` page at the folder's address (`/docs/guides`, not `/docs/guides/index`). A page on one of the portal's own routes stops the build, and `rapidoc dev` restarts when a page is added or removed.

  The header has new options. A dropdown whose items are plain links (a label and an href only) is now a simple one-column list, as documented, not a grid of cards with a default icon. `columns` (1 to 4) sets how many items sit side by side. A dropdown can be columns with headings (`groups` instead of `items`) and can end with a link (`footer`). Any link can have a `badge` and can sit after the logo, left of the search (`position: start`). `site.logo.badge` puts a small label next to the logo. `header.tabs: sidebar` lists the navigation tabs above the sidebar's pages instead of in a second header row. A header link's `icon` is now shown, as the documentation said. When two header links cover the page's address (`/docs` and `/docs/quickstart` on the quickstart page), only the closer one is marked as current, not both.

  A navigation tab with `autogenerate` whose first page is a folder's `index` file now links to that folder's page, not to an address ending in `/index/`.

  Every portal has a 404 page: the build writes `404.html`, in the portal's frame, with links to the home page, the search and the navigation tabs. Static hosts show it for an address that has no page, and `rapidoc serve` now answers a browser's request for a missing page with it (other requests still get a plain "Not found"). A project replaces it with its own `pages/404.astro`.

  Search: a project's own pages are in the search, under a Pages filter, read from the pages as built, or in `rapidoc dev` from the running server just after it starts (a page opts out with `<meta name="portal-search" content="off">`). The search dialog offers a filter only for a kind of result the site has, so a portal without APIs no longer shows "API Operations". Results from MDX pages no longer show their `import` lines, and a name written as code, such as `<rapi-doc>`, is kept in titles and text where it was dropped as if it were an HTML tag. A search for more than one word now works: the dialog looked for the whole query as one phrase, so "payments webhook" found nothing unless those words stood together. A name is found with or without its hyphens ("rapidoc" finds `<rapi-doc>`), and a word with special characters, such as "c++", no longer breaks the search. Each documentation result says which navigation tab its page is in ("Guides", "Reference") where it said "Documentation" for all of them, and a search for a tab's name finds that tab's pages.

- 420a5ad: A sidebar link to another site opens in a new tab and shows an arrow after its label, as the header's menus do.
- 5389026: `header.tabs: sidebar-select` shows the current navigation tab in one row above the sidebar's pages, opening the list of every tab, so a portal with many tabs keeps its pages near the top.
- 23aad8f: A navigation tab can set the header's logo for its pages (`logo: { src, alt, badge }`), for a portal whose tabs are products with logos and versions of their own.
- 05c59b1: A code block with `frame="terminal"` is drawn as a terminal window: red, yellow and green window dots, then its title. Other code blocks keep the plain code frame.
- e18c68f: A page's frontmatter `title` keeps tag names as written: `title: Pairing with <rapi-doc>` no longer shows as "Pairing with". A title taken from the page's `# heading` still drops its HTML.
- Updated dependencies [e18c68f]
  - rapidoc@14.2.1
  - @rapidoc/mcp@0.2.6
  - @rapidoc/prerender@0.2.6

## 0.2.5

### Patch Changes

- @rapidoc/mcp@0.2.5
  - @rapidoc/prerender@0.2.5

## 0.2.4

### Patch Changes

- Updated dependencies [5f050fe]
- Updated dependencies [90d213f]
- Updated dependencies [cc15663]
- Updated dependencies [90d213f]
- Updated dependencies [a84c379]
- Updated dependencies [90d213f]
- Updated dependencies [5f050fe]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
- Updated dependencies [90d213f]
  - rapidoc@14.2.0
  - @rapidoc/prerender@0.2.4
  - @rapidoc/mcp@0.2.4

## 0.2.3

### Patch Changes

- 0bf29c6: Navigation icons (sidebar items, header and mobile tabs) use Phosphor's regular weight at 16px, a lighter 1px line, instead of bold. `Icon` takes a `weight` prop to choose it.
- 94dccbd: `rapidoc.theme` with a RapiDoc preset (`amber`, `jade`, ...) now applies to the API reference pages: the page, its sidebar, header and footer take the preset's background, border, sidebar color and accent instead of `theme.primary` and the portal's background. Without it the pages look as before; a `#hex` value still sets only the accent.

  The header rows and the footer now share a color, `--portal-header-bg` (the header frosted, the footer solid), and the sidebars take the page's background: in the light theme the header and footer are the light grey the docs sidebar used to be, and the sidebar is white. Set `--portal-header-bg` in a `theme.css` stylesheet to change it.

  The "On this page" column keeps the width of the left sidebar (18.75rem, `--portal-toc-width` to change it) instead of growing with the screen; the page text stays centered in the space between them.

  The header's dropdown menus are lighter: duotone icons without a colored box, grey and the accent on hover; smaller titles (0.85rem, weight 500) and descriptions (0.75rem); no border on a hovered item.

- Updated dependencies [98324b0]
- Updated dependencies [c291fe9]
  - rapidoc@14.1.0
  - @rapidoc/prerender@0.2.3
  - @rapidoc/mcp@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies [43a6655]
- Updated dependencies [a6748e6]
  - rapidoc@14.0.0
  - @rapidoc/prerender@0.2.2
  - @rapidoc/mcp@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [69f5544]
- Updated dependencies [69f5544]
- Updated dependencies [69f5544]
- Updated dependencies [bccc7a7]
- Updated dependencies [69f5544]
- Updated dependencies [d6837bc]
  - rapidoc@13.1.0
  - @rapidoc/mcp@0.2.1
  - @rapidoc/prerender@0.2.1

## 0.2.0

### Patch Changes

- 5066e13: `<rapi-doc>` and `<rapi-doc-mini>` choose which operations to show with one attribute, `filter-operations`, replacing `match-paths`, `match-type` and `remove-endpoints-with-badge-label-as` (removed). Terms are operationIds, `GET /path`, paths, `*` / `**` path globs, `tag:`, `badge:` and `deprecated`, with `!` to leave out; shown operations keep the order of the first term they match. Matching is exact: a v12 `match-paths` prefix becomes a glob (`/pet/**`). `@rapidoc/prerender` takes `filterOperations` in place of `matchPaths`, `matchType` and `removeEndpointsWithBadgeLabelAs`, and the portal's `{% api-operation %}` tag uses `filter-operations`. See the v12 to v13 migration guide.
- 3777ceb: `<rapi-flow>`: a step's values are grouped under Path params, Query params, Header params, Cookie params and Request body (with its content type) headings, body fields without the `body.` prefix, and a value from an earlier step reads `← from <step>.<output>`; gotos and retries draw lines from their action line (a goto's labelled with its name, a retry's with "retry 3× @ 2s", looping back into its step); an end action is an END pill, red on failure and green on success; the outputs box reads `<output> ← <step>.<output>` like a step's values, without the From step column; actions a step inherits from the workflow are tagged "Inherited" in violet, and the compact view draws their goto and retry lines too, a retry loop around the height of its step; neither view draws lines for values passed between steps any more (each value names its step), the compact view lists each step's values under the same headings as the expanded view, lines have rounded corners, and the On success / On failure headings say when they apply ("if all checks pass", "if any check fails"), and a step with no failure action shows the default, an outlined END pill marked "(default)". The diagram has no legend any more (next-step arrows are green like gotos on success, gotos on failure red, retries orange, and every goto or retry line is labelled), which also fixes the portal's `{% workflow %}` tag failing the build on a workflow with a retry; a literal value reads `const`, as Arazzo calls it. An action's `→` is in the color of what it leads to (orange retry, green on success, red on failure), and the `←` before a value from a step in the step color. A workflow run in `<rapi-flow>` has a Stop button and stops after 50 steps, saying which goto it kept going round; the MCP workflow runtime takes `maxStepRuns` and an AbortSignal (`signal`) for the same. The run log starts with the inputs the run was given, its entries show a bordered + / − to unfold and fold them, and the Mock Response Status section says how to use it and starts folded. A colored dot on the step box marks where each goto or retry line leaves it. In `<rapi-doc>`, the menu button of narrow layouts is a smaller button with a drawn icon that turns into an × while the menu is open, and the open menu casts a shadow over the content. While `mock-server="true"`, `<rapi-doc>`'s button reads "TRY (Mock)", and `<rapi-flow>`'s reads "Run workflow (Mock) →" while its tied `<rapi-doc>` mocks; the run button ends in → instead of starting with ▶. `<rapi-flow>` has a new `server-is-mock` attribute for runs against a mock server (`rapidoc mock`, Prism); Mock Response Status shows only when a mock answers, the tied `<rapi-doc>`'s or that server. `<rapi-flow>`'s header puts the workflow picker (or id) and the view switch on one row, above the summary and description. `<rapi-doc>`'s `show-side-nav` takes `floating`: the menu button and slide-over menu at every width, so the content takes the whole width. A `<rapi-flow>` diagram shrinks to fit a narrow pane only down to 85%, then scrolls, so its text stays readable; `renderArazzoWorkflow` takes `minScale` for the same. `<rapi-flow>` has a new `allow-arazzo-url-load` attribute: a box to load any Arazzo document by URL, with a tied `<rapi-doc>` loading its first OpenAPI source. A URL that fails to load keeps the current document and `<rapi-doc>`, with the error under the box; without the box, the document's URL shows as text above the diagram. `<rapi-flow>` has `mcp` and `mcp-server-name` attributes and an Export MCP Server button: an MCP server with one tool per workflow, across every API source of the Arazzo document, and no tool per operation (`generateMcpServer()` / `downloadMcpServer()` from code). `<rapi-doc>`'s `downloadMcpServer({ includeOperations: false })` names its file `<server-name>-workflows-mcp.zip`. The Arazzo URL box, and `<rapi-doc>`'s spec URL and filter boxes in its header, no longer show the browser's autocomplete history, and keep their colors when a browser autofills them. The MCP workflow runtime fills in inputs the caller left out from their `default`, as the run form does. The diagram's first box lists the document's API sources (`sourceDescriptions`: name, type, URL) above the inputs, and the flow graph has them as `sources`. `renderFlowDiagram` takes `stepClasses` to add classes to step boxes by step id. The diagram and the MCP workflow compiler read criteria and actions with the same code, so they agree on which actions apply. The run panel's buttons, inputs and selects use `<rapi-doc>`'s control styles (`.btn` sizes and variants), and compact step boxes are at least as wide as expanded ones. A `<rapi-doc>` or `<rapi-doc-mini>` with no spec (no `spec-url`, nothing loading) shows a hint after a moment (`Set spec-url, or call loadSpec()`, part `no-spec`) instead of a blank.
- Updated dependencies [5066e13]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [3777ceb]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
- Updated dependencies [2a645cc]
  - rapidoc@13.0.0
  - @rapidoc/prerender@0.2.0
  - @rapidoc/mcp@0.2.0

## 0.1.7

### Patch Changes

- 3927554: `rapidoc dev` and `rapidoc build` no longer print `The collection "i18n" does not exist or is empty` on every run. The portal now defines Starlight's i18n collection, with an empty English entry that changes no interface text.
- 53ac5d2: Links and clickable values follow one style. Links in descriptions use the theme's accent instead of blue, with a quiet underline that turns solid on hover and focus; other links (contact, license, external docs) are underlined on hover. Allowed values and examples that fill a parameter are compact accent links with a dotted underline, and plain text when Try is off. A new `--primary-text` token (`--primary-text-dark`, `--primary-text-light`) is the accent as readable text, computed for every theme and for a hex `primary-color`. In the portal, links in guides keep an underline, but a quiet one that turns solid on hover.
- 20cd0f1: `RAPIDOC_MCP=off` turns off the MCP endpoint of `rapidoc serve`: no `/mcp` and no agent tokens, and the user menu hides its "connect an AI agent" section. `on` is the default; any other value stops the server, so a typo can't leave `/mcp` on. `rapidoc serve` says `MCP: off` when it starts.
- Updated dependencies [53ac5d2]
  - rapidoc@12.3.0
  - @rapidoc/prerender@0.1.7
  - @rapidoc/mcp@0.1.7

## 0.1.6

### Patch Changes

- 3d9a081: `.mdx` pages can import your own Astro components and modules from the project with a relative path, such as `import Hello from '../components/Hello.astro'`. These imports failed before, because the portal builds from a copy of `docs/`. Importing a React, Vue or Svelte component stops the build with an error that names the page and the import.
- @rapidoc/mcp@0.1.6
  - @rapidoc/prerender@0.1.6

## 0.1.5

### Patch Changes

- 3e15e56: A closed `site.banner` stays closed after a reload and on later visits, until its message or link changes. Before, it came back on every reload.
- ef165dc: API reference pages use `<rapi-doc>`'s own `scale="default"` instead of `lg`. Body text and headings keep the portal's sizes; code, descriptions and small labels are 1–2px smaller (code 13px instead of 15px). Set `scale: lg` under `rapidoc:` to keep the previous sizes.
- 918988a: The "On this page" rail bends with rounded curves at nested headings, and its highlight covers every section on screen, growing, shrinking and gliding along the rail as the page scrolls instead of jumping (no animation with reduced motion).
- Updated dependencies [7f698d8]
- Updated dependencies [5931b08]
- Updated dependencies [11e945c]
- Updated dependencies [2ddb480]
- Updated dependencies [6283526]
- Updated dependencies [0095bb9]
  - rapidoc@12.1.2
  - @rapidoc/prerender@0.1.5
  - @rapidoc/mcp@0.1.5

## 0.1.4

### Patch Changes

- c109c23: A portal without `navigation:` builds again: its default sidebar (every page in `docs/`) uses the group format current Starlight versions require.
- 98c5872: Uses Starlight 0.42.10.
- @rapidoc/mcp@0.1.4
  - @rapidoc/prerender@0.1.4

## 0.1.3

### Patch Changes

- fa36d7d: `{% api-operation %}` takes `collapsed=true`: the embed shows only the operation's method and path, and opens when the reader clicks it.
- Updated dependencies [691aeff]
- Updated dependencies [9deb938]
  - rapidoc@12.1.1
  - @rapidoc/prerender@0.1.3
  - @rapidoc/mcp@0.1.3

## 0.1.2

### Patch Changes

- @rapidoc/mcp@0.1.2
  - @rapidoc/prerender@0.1.2
