<p align="center">
  <img alt="RapiPdf" src="https://rapidocui.com/assets/images/rapi-pdf-lockup-light.svg" width="240px" />
</p>

<p align="center">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square" />
  <a href="https://www.npmjs.com/package/rapipdf"><img alt="npm version" src="https://img.shields.io/npm/v/rapipdf?style=flat-square" /></a>
</p>

# RapiPdf

Turns an OpenAPI spec into a PDF: in the browser with the `<rapi-pdf>` element, in Node, or on the command line.

## Features

- OpenAPI 3.x and Swagger 2.0, as JSON or YAML
- A cover, a table of contents, how to authenticate, and every operation with its parameters, bodies, responses and headers
- Three themes, with your brand color and logo
- Schemas as an indented tree or as a table
- Six languages, or labels of your own
- Works with any framework, or none

## Documentation

- [RapiPdf docs](https://rapidocui.com/docs/rapipdf/)
- [Every attribute, method and event](https://rapidocui.com/docs/rapipdf/reference/)
- [Try it in your browser](https://rapidocui.com/rapipdf/)

## Usage

One file, from a CDN or your own server:

```html
<script src="https://unpkg.com/rapipdf@4/dist/rapipdf-min.js"></script>
<rapi-pdf spec-url="https://petstore3.swagger.io/api/v3/openapi.json"></rapi-pdf>
```

The `@4` keeps your page on version 4. Pages made for version 3 can stay on it with `rapipdf@3`; [version 4 renames several attributes](https://rapidocui.com/docs/rapipdf/#coming-from-version-3).

With a bundler, `import "rapipdf"` registers the element. On a server (Next.js, Nuxt, SvelteKit) the import does nothing, so it needs no special handling. This build is a few kilobytes and fetches the PDF generator the first time a PDF is asked for.

| Attribute                                                                | What it does                                                                                                |
| :----------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| `spec-url`                                                               | The spec: OpenAPI 3.x or Swagger 2.0, JSON or YAML                                                          |
| `download`                                                               | Saves the PDF instead of opening it in a new tab; its value is the file name, as in `download="orders.pdf"` |
| `cover-title`, `footer`                                                  | Cover title and page footer                                                                                 |
| `theme`                                                                  | `modern` (default), `plain` or `classic`                                                                    |
| `logo`                                                                   | A logo for the cover: the URL of an SVG, PNG or JPEG                                                        |
| `primary-color`, `alternate-color`                                       | Your brand colors                                                                                           |
| `schema-style`                                                           | `tree` (default) or `table`                                                                                 |
| `toc-style`                                                              | `path` (default) or `summary`: how the contents list operations                                             |
| `language`                                                               | `en` (default), `de`, `fr`, `es`, `pt` or `ru`: the PDF's own words                                         |
| `sort-tags`                                                              | `false` keeps the tags in the spec's order                                                                  |
| `include-info`, `include-toc`, `include-security`, `include-api-details` | `false` leaves the section out                                                                              |
| `include-examples`, `include-api-list`                                   | `true` adds examples, and a closing list of operations                                                      |
| `button-label`, `hide-input`                                             | The button's text; `true` shows the button alone                                                            |

```js
const el = document.querySelector("rapi-pdf");
await el.generatePdf();            // open or download, as `download` says
await el.generatePdf(specObject);  // a spec object or spec text instead of spec-url
const blob = await el.getPdfBlob(); // the PDF itself, nothing opened or downloaded

el.addEventListener("pdf-generated", (e) => console.log(e.detail.output));
el.addEventListener("pdf-error", (e) => console.error(e.detail.error));
```

Style the button and the field with `rapi-pdf::part(button)` and `rapi-pdf::part(input)` in your CSS.

While a PDF is being made the element has the `generating` attribute and its button does nothing. If the browser blocks the new tab, the PDF is downloaded instead.

## In Node and on the command line

```js
import { writeFile } from "node:fs/promises";
import { generatePdf } from "rapipdf/node";

await writeFile("reference.pdf", await generatePdf("openapi.yaml", { coverTitle: "Orders API" }));
```

The [`rapidoc`](https://www.npmjs.com/package/@rapidoc/cli) command does the same: `npx rapidoc pdf openapi.yaml`.

## Build Process

RapiPdf is built in the [RapiDoc monorepo](https://github.com/rapi-doc/RapiDoc) (`packages/rapipdf`), from its root:

```bash
npm install

# builds packages/rapipdf/dist: rapipdf-min.js (one file), rapipdf.js (ES module) and node.js
npm run build:rapipdf

# builds, then checks the generated PDFs against the baseline (needs Chrome)
npm run test:rapipdf

# development page on a Vite dev server
npm run dev --workspace=rapipdf
```

---

Part of the [RapiDoc family](https://rapidocui.com) of open-source tools for OpenAPI and Arazzo: [RapiDoc](https://rapidocui.com/rapidoc/) (`<rapi-doc>`), [RapiFlow](https://flow.rapidocui.com/), [RapiDoc Portal](https://portal.rapidocui.com/), [RapiMock](https://mock.rapidocui.com/), [RapiPdf](https://rapidocui.com/rapipdf/), the [RapiDoc CLI](https://rapidocui.com/cli/) and [integrations](https://rapidocui.com/integrations/) for Express, Fastify, Hono, NestJS, FastAPI, ASP.NET Core, Go, Starlight, VitePress and Docusaurus.
