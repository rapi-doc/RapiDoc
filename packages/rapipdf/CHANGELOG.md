# rapipdf

## 4.0.2

### Patch Changes

- f0f42be: Updated dependencies to their latest patch and minor releases: Astro 7.5.4, Hono 5.0.6, Ajv 8.21.0, marked 18.4.5, js-yaml 5.6.2, `@apidevtools/json-schema-ref-parser` 16.1.12 and `@clack/prompts` 1.9.1.
- 7a0282c: RapiDoc in other languages: `language="de"` on `<rapi-doc>` and `<rapi-doc-mini>` shows RapiDoc's own texts in German. Also Arabic (`ar`, laid out from right to left), Spanish (`es`), French (`fr`), Japanese (`ja`), Portuguese (`pt`), Russian (`ru`) and Chinese (`zh`); the default is English. `labels='{"overview": "Start"}'` replaces single texts; `lang/en.json` has them all, to translate into a language of your own. The languages are files of their own (`lang/de.js`, next to `rapidoc-min.js`), loaded only when used: if you host `rapidoc-min.js` yourself, copy the `lang` folder too. `@rapidoc/prerender` takes the same two options and writes the HTML in that language. RapiPdf only changes inside.
- 2e23bd1: YAML specs are read with js-yaml, also by the spec parser inside the bundles. `rapidoc-min.js` is about 16 KB smaller (gzip) and reads a large YAML spec several times faster; `@rapidoc/prerender` no longer depends on `yaml`. Specs read to the same data. The message for a spec with invalid YAML is js-yaml's, with the line and column and the lines around the mistake.

## 4.0.1

### Patch Changes

- b4e5e15: Generated examples no longer read `x-additionalPropertiesName`: the names of additional properties are `property1` and `property2`. Give the schema an `example` for others.

## 4.0.0

### Major Changes

- 3f10b8c: Loading a spec is safer and tells you what went wrong:

  - **Security:** a spec loaded from a URL with `rapipdf/node` or `rapidoc pdf` can no longer put a local file into the PDF through a `$ref` such as `../../../file.yaml`.
  - The relative `$ref`s of a spec loaded from a URL are followed, and there is no limit of 20 files any more.
  - **Breaking:** when a `$ref` points to a file that can't be loaded, or to a part that isn't in it, no PDF is made and the error names each one. Before, the PDF was made without them. The same goes for a relative `$ref` in a spec given as text or as an object, which has no location to start from.
  - An error says why: the server's status, the line of a YAML mistake, or that the page is not a spec.

- 3f10b8c: Every option has one short name: the attribute `cover-title` of `<rapi-pdf>` is `coverTitle` in `rapipdf/node` and `--cover-title` in `rapidoc pdf`. Rename these in your pages and scripts:

  | `<rapi-pdf>` before                                   | Now                             | `rapipdf/node` before          | Now                        |
  | :---------------------------------------------------- | :------------------------------ | :----------------------------- | :------------------------- |
  | `pdf-title`                                           | `cover-title`                   | `pdfTitle`                     | `coverTitle`               |
  | `pdf-footer-text`                                     | `footer`                        | `pdfFooterText`                | `footer`                   |
  | `pdf-primary-color`                                   | `primary-color`                 | `pdfPrimaryColor`              | `primaryColor`             |
  | `pdf-alternate-color`                                 | `alternate-color`               | `pdfAlternateColor`            | `alternateColor`           |
  | `pdf-schema-style="object"`                           | `schema-style="tree"`           | `pdfSchemaStyle: "object"`     | `schemaStyle: "tree"`      |
  | `pdf-schema-style="table"`                            | `schema-style="table"`          | `pdfSchemaStyle: "table"`      | `schemaStyle: "table"`     |
  | `pdf-sort-tags`                                       | `sort-tags`                     | `pdfSortTags`                  | `sortTags`                 |
  | `include-example`                                     | `include-examples`              | `includeExample`               | `includeExamples`          |
  | the `localize` property                               | `labels`                        | `localize`, `DEFAULT_LOCALIZE` | `labels`, `DEFAULT_LABELS` |
  | `output="download"` with `file-name="orders"`         | `download="orders.pdf"`         |                                |                            |
  | `button-bg` (also the field's border), `button-color` | CSS on `rapi-pdf::part(button)` |                                |                            |
  | `input-bg`, `input-color`                             | CSS on `rapi-pdf::part(input)`  |                                |                            |

  A page that loads `https://unpkg.com/rapipdf/dist/rapipdf-min.js`, without a version, gets this release at once. To stay on version 3 until you have renamed them, load `rapipdf@3`; its last release does not have the fix for local files in the PDF (see "Loading a spec").

  `<rapi-pdf>` logs a warning for an attribute with an old name, and `rapipdf/node` throws an error that says the new one. An attribute that is on or off can be written without a value: `<rapi-pdf include-examples hide-input>`. `rapipdf/node` no longer exports `buildSpecModel` and `markdownToPdfmake`, which are internal.

- 3f10b8c: The default PDF looks different, whatever your options. It now has the same pages as the new themes: a short cover, a page about the API (description, servers, contact and license), then the contents, the security schemes and the operations, so it is usually one page longer. Its colors stay.

  - An operation has its summary as the heading and its method and path below, on a rounded shade; a long path continues on more lines there. Response codes have a smaller shade, and those without a body are listed close together.
  - The contents list the operations in the text font, with the paths lined up.
  - Schemas and parameter tables use the fixed-width font only for names and patterns. Types, limits, defaults and allowed values are in the text font, in one size. Names are a little smaller than before, so that they look as large as the text beside them.
  - Required parameters and schema fields have the same orange star after their name, and required form fields, until now not marked, have it too.
  - A request or response body has one heading, such as `BODY application/json`, in place of `REQUEST BODY` or `RESPONSE MODEL` under `REQUEST` and `RESPONSE`, with the description under it. Form data has it too.
  - Examples are in line with the schema, on the same light shade as paths and response codes. Those from `examples` keep their indentation, which was lost until now.
  - A request body that is not JSON, XML or a form (such as `text/plain`) is now printed.
  - The contact details are in two columns, and the license's name links to its text.
  - The footer has the API's title and version when `footer` is not set, and links take `alternate-color`.
  - Labels are written as `Allowed`, `Default` or `Read only` instead of in capitals. The labels `statusCode` and `securitySchemes` are no longer printed, and `index` and `contact` now say "Contents" and "Contact and terms". There are two new labels, `aboutApi` and `required`. Labels you replaced keep working; table headers and the titles of the server and contact blocks are always printed in capitals.
  - Lists and tables in descriptions have more space: between list items, and before a table that follows a list. A row of such a table is not divided between two pages.
  - The star of required parameters and fields is explained, once, before the first of them (`* Required`).
  - A parameter table has no example column when none of its parameters has an example.
  - The cover is aligned to the left like the other pages, with the version and server at the bottom.

### Minor Changes

- 3100de1: The PDF says how to authenticate: the security section prints an API key's name and place, the URLs and scopes of each OAuth flow and the OpenID Connect URL, and each operation the schemes and scopes it accepts. The PDF also has the API's summary, servers and license, and the terms of service without a contact too. The new labels can be replaced like the others.
- 3f10b8c: The PDF lists every operation, and more about each:

  - Operations with an empty list of tags, and OpenAPI 3.2's `query` and additional methods, are no longer left out. An operation is listed under each of its tags, also when the spec doesn't declare them.
  - Webhooks have a section of their own at the end.
  - Each response lists its headers, above its body.
  - An operation with servers of its own, or on a path that has them, lists them. The variables of a server's URL are printed with their default and allowed values.
  - Deprecated operations and parameters are marked.
  - The fields of a form show their limits, default and allowed values, and a file in a Swagger 2.0 form its type. A form with objects or alternatives in it is printed as a schema. A content type such as `application/vnd.platform+json` is no longer taken for a form.
  - Parameters show their default, and an example that is `0`, `false`, a list or an object.
  - `version: 1.0` in YAML is printed as it is written, and empty or numeric values where text belongs no longer stop the PDF.
  - A schema that would take more than 1,000 lines is printed as deep as fits, with `{…}` for the rest. Large specs need much less time and memory.
  - The labels in the `<template>` of `<rapi-pdf>` also work when the script comes before the element, and the `labels` property is kept when the element is moved.
  - The package has the license notices of the embedded Roboto and Roboto Mono fonts.

- 3f10b8c: The PDF's own words, such as "Request" and "Contents", can be in German, French, Spanish, Portuguese (Brazil) or Russian: `language="de"` on `<rapi-pdf>`, `language` in `rapipdf/node`, and `rapidoc pdf --language de`. Your own `labels` go over them. The titles of the parameter tables have a label each (`pathParameters`, `queryParameters`, `headerParameters`, `cookieParameters`), so they can be translated in full.
- 2efdc49: Markdown is formatted in every description of the PDF: parameters, form fields, responses, schemas and their properties, security schemes and the closing API list printed it as typed (`**bold**`). A request body's description, left out until now, is printed above its schema.
- 3f10b8c: Schemas in the table style (`schema-style="table"`) take the full width of the page, like the parameter tables. The row "OBJECT WITH BELOW STRUCTURE" is gone, and an array of objects is introduced as "Array of object", in request bodies too. A choice is named "ONE OF" or "ANY OF", in the language of the PDF. The labels `objectBelow` and `arrayOfObjectBelow` have no effect any more.
- 3f10b8c: Themes, brand colors and a logo. `theme` is `modern`, the new default, with fading shapes in the corners of the cover, slanted banners, and headings in Montserrat; `plain`, simple and the closest to version 3; or `classic`, white with curved tabs, thin lines and muted colors, for print. Colors are written as `#rrggbb`: only `plain` also takes a color's name. `primary-color` and `alternate-color` color them, and `logo` puts an SVG, PNG or JPEG on the cover page of every theme.

  Layout fixes in every theme:

  - Tables no longer run past the right margin after a schema that crosses a page.
  - A heading is no longer left alone at the bottom of a page: an operation's title, REQUEST or RESPONSE, a body's heading, or the title and header row of a table. A table that continues on another page repeats its title.
  - A field of a schema is no longer divided between two pages, and an opening brace stays with its first field.
  - A table row taller than a page is printed in full; the text after the first page was lost.

- 3f10b8c: The PDF's table of contents can list operations by summary instead of method and path: `toc-style="summary"` on `<rapi-pdf>`, `tocStyle` in `rapipdf/node`, and `rapidoc pdf --toc-style summary`. The default stays `path`. Operations have their number in the contents, the same as in their headings (`1.2`). A long path in the contents now continues under the path instead of under the method, and the methods are a little smaller.

### Patch Changes

- d0dac14: Updated dependencies, among them Astro 7.5, Starlight 0.43, Markdoc 0.7, Hono 5 (in the server and the mock server), marked 18.4, pdfmake 0.3.16 and the Scalar OpenAPI parser.
- c7864ea: `import "rapipdf"` no longer fails on a server (Next.js, Nuxt, SvelteKit): it does nothing there. The button of `<rapi-pdf>` keeps the keyboard focus while a PDF is made, pressing Enter again does not make a second one, and the field has a name for screen readers. While a PDF is made the button has `aria-disabled="true"` instead of `disabled`, for CSS that used it. The field and the button look like one control, with the corners of `<rapi-doc>` (`--border-radius` is 0.25rem).

## 3.0.4

### Patch Changes

- f9d42c8: An optional field written as `anyOf` (or `oneOf`) of a schema and `null`, as FastAPI and Pydantic write `X | None`, now shows as that type marked nullable (`string┃null`) instead of an ANY OF block, and its generated example uses the field's own `examples`. A union property with its own `examples` (such as `int | str` with examples) now uses them in the generated example, instead of a value made from its first option.

## 3.0.3

### Patch Changes

- 1003943: A schema property named `__proto__` is no longer dropped from the schema tree, examples and object notation.

## 3.0.2

### Patch Changes

- 4780430: Schemas nested more than 8 levels deep are no longer cut off: the schema tree and table, generated examples, the request body that Fill Example writes, and the PDF show every level. In a very large schema, an object or array nested more than 4 levels deep still stops expanding once the schema has drawn 8000 fields, but it now shows as a collapsed row that opens on click, instead of an empty `{ }` or `[{ }]`; a PDF prints it as `{…}`. A schema that contains itself is labelled `{recursive}` where it repeats.

## 3.0.1

### Patch Changes

- cc15663: Faster rendering of large specs: a schema's nested fields are built and rendered only when they are shown, so with `schema-expand-level` a collapsed field costs nothing until it is opened, and a response status's example and schema render only once that status is selected. The Stripe spec in read mode with `schema-expand-level="1"` now renders in under 5 seconds instead of over 20. Very large schemas are cut below depth 4 as they grow past the node budget, instead of being rebuilt shallower.
- 90d213f: XML examples name array items by the items' `xml.name` (else the property's name) instead of their index (`<0>`), also when the array or its items have an example; unwrapped arrays put the items directly in the parent element.

## 3.0.0

### Major Changes

- f4364a5: RapiPdf 3: rebuilt in the RapiDoc repository on the parser and schema code of `<rapi-doc>`, with a Node entry and new output options.

  - **Node**: `rapipdf/node` exports `generatePdf(spec, options)`, which returns the PDF as a Buffer from a file, a URL, spec text or a spec object. The `rapidoc pdf` command of `@rapidoc/cli` uses it.
  - **Output**: `output="download"` saves the PDF instead of opening it (`file-name` names the file), and `getPdfBlob()` returns it without opening or downloading anything. The tab is opened at the click, before the spec is fetched, so browsers no longer block it; if one does, the PDF is downloaded.
  - **Events and state**: `pdf-generated` and `pdf-error` events, a `generating` attribute while a PDF is being made, and `generatePdf()` returns a promise that rejects when the spec can't be loaded.
  - **Specs**: OpenAPI 3.1 is supported, and a spec split over several files is followed (Swagger 2.0 too). Loading uses `@scalar/openapi-parser` in place of `swagger-client` and `swagger2openapi`.
  - **Schemas**: `anyOf` and `oneOf` are printed as options, with type lists and `nullable` (`string | null`), `additionalProperties`, formats (`int64`, `date-time`), and defaults of `false` and `0`. Very deep schemas are cut off instead of growing without limit.
  - **Fixes**: request bodies shared by several operations were left out; the API list repeated every tag once per path; named examples printed their names instead of their values; an array request body printed nothing in the table style; inline code had no monospace font; `trace` operations were skipped.
  - **Builds**: `dist/rapipdf-min.js` stays one self-contained script for `<script src>`. `import "rapipdf"` now gets an ES module of a few kilobytes that fetches the generator the first time a PDF is asked for, and the package has TypeScript types.

  Breaking:

  - A spec passed to `generatePdf(spec)` is used instead of `spec-url`; before, it was ignored when `spec-url` was set.
  - A file that is not an OpenAPI or Swagger document (no `openapi` or `swagger` field) is rejected.
  - Raw HTML in descriptions is printed as its text, and images as their alt text.
  - Wording follows `<rapi-doc>`: `Min 1 chars` for `min:1 chars`, `READ ONLY` for `READ-ONLY` (now from the labels, so it can be translated), `{recursive: Pet}` for `{recursive}`.
  - The package's `main` is `dist/rapipdf-min.js` (was `src/rapipdf.js`), and `pdfmake` is a dependency, used by `rapipdf/node`.
  - The attributes `pdf-cover-text`, `pdf-security-text` and `pdf-api-text` are gone; they were read but never used.
