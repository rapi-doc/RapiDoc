# @rapidoc/vitepress

## 0.3.1

### Patch Changes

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
  - @rapidoc/embed@1.2.0

## 0.3.0

### Minor Changes

- b4e5e15: Serves RapiDoc 16. Your own options are unchanged; attributes that RapiDoc 16 removed (`sort-tags`, `sort-endpoints-by`, `sort-schemas`, `show-badges-in-nav-bar`) no longer have an effect. See the [v15 to v16 guide](https://rapidocui.com/docs/rapidoc/migration/v15-to-v16/).

### Patch Changes

- Updated dependencies [b4e5e15]
- Updated dependencies [b4e5e15]
- Updated dependencies [b4e5e15]
  - @rapidoc/prerender@2.0.0
  - @rapidoc/embed@1.1.0
  - rapidoc@16.0.0

## 0.2.0

### Minor Changes

- 22b7bd6: For `rapidoc` 15: the API pages get its new three-level sidebar and keyboard support. Requires `rapidoc` 15, `@rapidoc/embed` 1 and `@rapidoc/prerender` 1.

### Patch Changes

- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [f0c81ab]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
- Updated dependencies [aa3c878]
  - @rapidoc/embed@1.0.0
  - rapidoc@15.0.0
  - @rapidoc/prerender@1.0.0

## 0.1.3

### Patch Changes

- Updated dependencies [43a6655]
- Updated dependencies [a6748e6]
  - rapidoc@14.0.0
  - @rapidoc/prerender@0.2.2
  - @rapidoc/embed@0.3.2

## 0.1.2

### Patch Changes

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
  - @rapidoc/embed@0.3.1

## 0.1.1

### Patch Changes

- 5c535eb: The API sections of Starlight and VitePress sidebars now show each operation's HTTP method (GET, POST, DEL) in RapiDoc's colours and strike deprecated operations through; the Starlight "deprecated" badge is replaced by that mark. `@rapidoc/vitepress` also escapes tag and operation names from the spec, which VitePress writes as HTML. `@rapidoc/embed` adds the shared helpers as `@rapidoc/embed/sidebar`. The `methods` option (`sidebar.methods` in Starlight) picks the style: `as-colored-text` (default), `as-plain-text`, `as-colored-block`, or `false` for none.
- 5c535eb: The option `path` is now `uiPath` (and `publicPath` is `publicUiPath`), so its name says which path it is: the URL path the reference page is served at. The old names still work. The integration contract is version 2. `rapidocSidebar` of `@rapidoc/vitepress` takes one options object, `{ spec, uiPath, methods, collapsed }`; the form `(spec, link, options)` still works.
- Updated dependencies [5c535eb]
- Updated dependencies [5c535eb]
  - @rapidoc/embed@0.3.0

## 0.1.0

### Minor Changes

- 4aaf108: Three new integrations. `@rapidoc/express`: `app.use(rapidoc({ specUrl }))` serves the API reference from an Express app (also Connect and plain `node:http`). `@rapidoc/fastify`: `fastify.register(rapidoc, { specUrl })` does the same as a Fastify plugin, with its routes hidden from `@fastify/swagger`. `@rapidoc/vitepress`: `withRapidoc` and `rapidocSidebar` for the config and a `RapidocReference` component, for API reference pages in a VitePress site with the operations in its sidebar.

### Patch Changes

- Updated dependencies [e5cd554]
- Updated dependencies [4aaf108]
  - rapidoc@12.2.1
  - @rapidoc/embed@0.2.0
