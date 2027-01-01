# create-rapidoc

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

### Patch Changes

- f0f42be: Updated dependencies to their latest patch and minor releases: Astro 7.5.4, Hono 5.0.6, Ajv 8.21.0, marked 18.4.5, js-yaml 5.6.2, `@apidevtools/json-schema-ref-parser` 16.1.12 and `@clack/prompts` 1.9.1.

## 2.5.0

No changes in this release.

## 2.4.0

### Patch Changes

- cc2a575: An API can have its own RapiDoc attributes, under `apis[].rapidoc`: for example `generate-missing-tags` for the one spec without tags, or `allow-try: false` for one API. They are added to those of the portal's `rapidoc:` and win over them.

## 2.3.0

No changes in this release.

## 2.2.0

No changes in this release.

## 2.1.0

No changes in this release.

## 2.0.0

No changes in this release.

## 1.5.0

No changes in this release.

## 1.4.0

### Minor Changes

- c147766: API reference pages show one tag at a time: the default `render-style` is now `tag`. A tag's page has its description and all its operations, with links to the previous and next tag, and big APIs show much sooner. Moving to another tag changes the address without loading a page, and Back returns. For the whole API on one page, as before, set `render-style: read` under `rapidoc:`. Portals that set `render-style` keep theirs.

  - Operations without a tag have a page, `/apis/<id>/general`. Before, they were linked on the API's overview; those links still work. When 50 or more operations of an API have no tag, `rapidoc build`, `dev` and `validate` print a note.
  - The version picker, and the link to the current version, go to the tag the reader has moved to, not the one the page was opened on.
  - New portals from `rapidoc init` and `npm create rapidoc` start with `render-style: tag`.

## 1.3.0

### Patch Changes

- d0dac14: Updated dependencies, among them Astro 7.5, Starlight 0.43, Markdoc 0.7, Hono 5 (in the server and the mock server), marked 18.4, pdfmake 0.3.16 and the Scalar OpenAPI parser.

## 1.2.0

No changes in this release.

## 1.1.3

No changes in this release.

## 1.1.2

No changes in this release.

## 1.1.1

No changes in this release.

## 1.1.0

No changes in this release.

## 1.0.0

### Major Changes

- aa3c878: RapiDoc and its family, in sync: RapiDoc Portal and the RapiDoc CLI (with the server, the mock, the prerenderer, the MCP builder and `create-rapidoc`), the integration contract (`@rapidoc/embed`) and RapiDoc for Hono, Express and Fastify were reviewed end to end together with `rapidoc` 15 and are 1.0.0, a new start for the family. The same names for the same things, one sidebar from `<rapi-doc>` to the portal, and safer defaults everywhere; names that were wrong or unclear were corrected once, with no old spellings kept: the portal site's "Upgrading from 0.2 to 1.0" page lists every change. From here they follow semver: a breaking change to the config, the CLI, the integration contract or an integration's options comes only in a new major version.

### Patch Changes

- aa3c878: Clean-up before 1.0, with no old names kept. Markdoc tags: `{% api-operation %}` takes the API's id as `api` (was `spec`), `{% workflow %}` takes the `workflows:` entry's id as `document` (was `file`), `{% tab %}` takes `label` only (`name` is gone), and `{% card-grid columns=N %}` now sets the number of columns (1 to 4, default 3; it was ignored and always 2). An old attribute fails the build as an unknown attribute. `@rapidoc/portal` no longer exports the unused second Markdoc renderer (`compileMarkdoc`, `compileDocFile`, `createMarkdocConfig`, `markdocTags`, `extractHeadings`, the `./markdoc` subpath) or `searchRecords`; `resolveConfig` replaces `normalizeConfig` as the config helper. The header and footer for a page with its own document are imported under their real names, `@rapidoc/portal/components/PortalPageHeader.astro` and `PortalPageFooter.astro` (were `PortalHeader.astro` and `PortalFooter.astro`), and the paths the build's workspace imports moved under `@rapidoc/portal/internal/`. Without `site.url`, pages no longer get a canonical link and a sitemap on the placeholder domain `developer.portal`: a build has neither and prints one note that both need `site.url`. `rapidoc migrate` takes the project folder (`rapidoc migrate [dir]`) and `--force` / `-f`; when `rapidoc.config.yaml` exists and it cannot ask (no terminal, or `--yes`), it stops unless `--force` is given. `@rapidoc/cli` has an `exports` field: it is a command, and none of its files can be imported. New portals from `create-rapidoc` and `rapidoc init` use the new attribute names.
- 543ef8d: New portals (`npm create rapidoc`, `rapidoc init`) leave `theme.primary` as a comment, so they take the portal's default accents, those of RapiDoc's `amber` theme. `rapidoc.theme` is a comment too, listing the presets.

## 0.2.6

### Patch Changes

- dff1c76: A portal can have its own pages: every `.astro` file in a `pages/` folder next to `rapidoc.config.yaml` becomes a page at its path (`pages/pricing.astro` is `/pricing`, `pages/index.astro` the home page, with `docs/index.*` then the page at `/docs`, `pages/items/[id].astro` a page per item). A page takes the portal's header, footer and theme from `PortalLayout`, or writes its own document and takes only the title, favicon and `head:` entries from `@rapidoc/portal/components/PortalHead.astro`. A page with its own document can also take the portal's header alone, from `@rapidoc/portal/components/PortalHeader.astro`, so a site has one header on every page. Pages and components can read the project's files through `projectDir` of `virtual:rapidoc-portal/project`. The search index now lists a folder's `index` page at the folder's address (`/docs/guides`, not `/docs/guides/index`). A page on one of the portal's own routes stops the build, and `rapidoc dev` restarts when a page is added or removed.

  The header has new options. A dropdown whose items are plain links (a label and an href only) is now a simple one-column list, as documented, not a grid of cards with a default icon. `columns` (1 to 4) sets how many items sit side by side. A dropdown can be columns with headings (`groups` instead of `items`) and can end with a link (`footer`). Any link can have a `badge` and can sit after the logo, left of the search (`position: start`). `site.logo.badge` puts a small label next to the logo. `header.tabs: sidebar` lists the navigation tabs above the sidebar's pages instead of in a second header row. A header link's `icon` is now shown, as the documentation said. When two header links cover the page's address (`/docs` and `/docs/quickstart` on the quickstart page), only the closer one is marked as current, not both.

  A navigation tab with `autogenerate` whose first page is a folder's `index` file now links to that folder's page, not to an address ending in `/index/`.

  Every portal has a 404 page: the build writes `404.html`, in the portal's frame, with links to the home page, the search and the navigation tabs. Static hosts show it for an address that has no page, and `rapidoc serve` now answers a browser's request for a missing page with it (other requests still get a plain "Not found"). A project replaces it with its own `pages/404.astro`.

  Search: a project's own pages are in the search, under a Pages filter, read from the pages as built, or in `rapidoc dev` from the running server just after it starts (a page opts out with `<meta name="portal-search" content="off">`). The search dialog offers a filter only for a kind of result the site has, so a portal without APIs no longer shows "API Operations". Results from MDX pages no longer show their `import` lines, and a name written as code, such as `<rapi-doc>`, is kept in titles and text where it was dropped as if it were an HTML tag. A search for more than one word now works: the dialog looked for the whole query as one phrase, so "payments webhook" found nothing unless those words stood together. A name is found with or without its hyphens ("rapidoc" finds `<rapi-doc>`), and a word with special characters, such as "c++", no longer breaks the search. Each documentation result says which navigation tab its page is in ("Guides", "Reference") where it said "Documentation" for all of them, and a search for a tab's name finds that tab's pages.

- 23aad8f: A navigation tab can set the header's logo for its pages (`logo: { src, alt, badge }`), for a portal whose tabs are products with logos and versions of their own.
- c7e7a4a: The Mock UI says RapiMock, the mock server's product name; `create-rapidoc`'s description names RapiDoc Portal.

## 0.2.5

No changes in this release.

## 0.2.4

No changes in this release.

## 0.2.3

No changes in this release.

## 0.2.2

No changes in this release.

## 0.2.1

No changes in this release.

## 0.2.0

No changes in this release.

## 0.1.7

### Patch Changes

- 7cbc0b6: The starter's `.gitignore` (from `npm create rapidoc` and `rapidoc init`) lists `.env` and `.env.*`, where the docs put the secrets of `rapidoc serve` for local testing.

## 0.1.6

No changes in this release.

## 0.1.5

### Patch Changes

- f823eae: New portals are ready to deploy on Node hosts: `npm start` runs `rapidoc serve`, a `render.yaml` Blueprint is included for Render, and DigitalOcean App Platform and Railway pick up the build and start scripts. `@rapidoc/cli` and `@rapidoc/server` are now dependencies (hosts that drop dev dependencies after the build can still start the portal); `@rapidoc/portal` stays a dev dependency.

## 0.1.4

No changes in this release.

## 0.1.3

No changes in this release.

## 0.1.2

### Patch Changes

- dd8998d: New projects depend on `@rapidoc/cli` and `@rapidoc/portal` of the same release as `create-rapidoc` (was a fixed `^0.1.0`), and `create-rapidoc --version` prints the real version.
