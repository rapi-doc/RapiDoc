# @rapidoc/nestjs

## 0.3.0

### Minor Changes

- 7a0282c: A `language` in `options` works with the bundle served by your app: `options: { language: "de" }` serves that language's texts (`lang/de.js`) next to `rapidoc-min.js`.

### Patch Changes

- Updated dependencies [b6256bd]
- Updated dependencies [7a0282c]
- Updated dependencies [1155abb]
  - @rapidoc/embed@1.2.0

## 0.2.0

### Minor Changes

- b4e5e15: Serves RapiDoc 16. Your own options are unchanged; attributes that RapiDoc 16 removed (`sort-tags`, `sort-endpoints-by`, `sort-schemas`, `show-badges-in-nav-bar`) no longer have an effect. See the [v15 to v16 guide](https://rapidocui.com/docs/rapidoc/migration/v15-to-v16/).

### Patch Changes

- Updated dependencies [b4e5e15]
  - @rapidoc/embed@1.1.0

## 0.1.0

### Minor Changes

- 04822f9: New package: RapiDoc for NestJS. `RapidocModule.setup("docs", app, document)` serves an interactive API reference from a Nest app, with the same arguments as `SwaggerModule.setup`, on the Express or the Fastify adapter.
