# @rapidoc/nestjs

Serves a [RapiDoc](https://rapidocui.com) API reference from your [NestJS](https://nestjs.com) app: an interactive page for your OpenAPI document, with a console to try requests. Works on both of Nest's HTTP adapters, Express and Fastify.

```bash
npm install @rapidoc/nestjs
```

```ts
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { RapidocModule } from "@rapidoc/nestjs";
import { AppModule } from "./app.module";

const app = await NestFactory.create(AppModule);

const config = new DocumentBuilder().setTitle("Cats").setVersion("1.0").build();
const document = SwaggerModule.createDocument(app, config);
RapidocModule.setup("docs", app, document);

await app.listen(3000);
```

Open `/docs`. `RapidocModule.setup` takes the same arguments as `SwaggerModule.setup`, so a project using Swagger UI switches by changing that one line, or keeps both at different paths.

The document is written into the page, so the browser makes no request for it. To build it on the first request instead, pass a function: `RapidocModule.setup("docs", app, () => SwaggerModule.createDocument(app, config))`. To have the browser fetch it from a URL, pass `null` and `specUrl`:

```ts
RapidocModule.setup("docs", app, null, { specUrl: "/openapi.json" });
```

## Global prefix

Like `SwaggerModule.setup`, the page is not under the prefix of `app.setGlobalPrefix()` unless you ask:

```ts
app.setGlobalPrefix("api");
RapidocModule.setup("docs", app, document, { useGlobalPrefix: true }); // the reference is at /api/docs
```

## Options

The fourth argument:

| Option            | Default         |                                                                                                                                                                                       |
| :---------------- | :-------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `specUrl`         |                 | URL of your OpenAPI document, which the browser fetches when the page opens. Use it with no `document`. With both, the document is shown and `specUrl` is the download link           |
| `useGlobalPrefix` | `false`         | Put the page under the prefix of `app.setGlobalPrefix()`                                                                                                                              |
| `title`           | `API Reference` | Page title                                                                                                                                                                            |
| `assets`          | `"bundled"`     | `"bundled"`: the app serves `rapidoc-min.js`. `"cdn"`: the browser loads the same version from jsDelivr, checked against its SRI hash. `{ scriptUrl, integrity? }`: a URL of your own |
| `options`         |                 | [Attributes of `<rapi-doc>`](https://rapidocui.com/docs/rapidoc/reference/), in kebab-case or camelCase: `{ renderStyle: "focused", allowTry: false }`                                |
| `head`, `css`     |                 | Markup and CSS added to the page as given                                                                                                                                             |
| `lang`            | `en`            | Language of the page                                                                                                                                                                  |
| `nonce`           |                 | Content-Security-Policy nonce, or a function that reads it from the request: `(req, res) => …`, with the adapter's own request and response                                           |
| `publicUiPath`    |                 | The page's whole path as the browser sees it. Only for a proxy that strips a prefix before the request reaches the app                                                                |
| `enabled`         | `true`          | `false` serves nothing, for example outside development: `{ enabled: process.env.NODE_ENV !== "production" }`                                                                         |

These are the options of every RapiDoc integration, with `useGlobalPrefix` added for Nest. The path is the first argument, so there is no `uiPath`.

## Notes

- Works with NestJS 11 and 12, on `@nestjs/platform-express` and `@nestjs/platform-fastify`. On Fastify it needs no other package: unlike `SwaggerModule.setup`, it does not use `@fastify/static`.
- It needs `@nestjs/swagger` only to build the document; any OpenAPI 3.x or Swagger 2.0 document works.
- Each release serves one version of `rapidoc`, exported as `rapidocVersion`. The package serves the current major of RapiDoc; a new RapiDoc major arrives as a minor release of this package.
- The bundle is sent with `cache-control: no-cache` and an `ETag`, so browsers pick up a new RapiDoc build on the first visit after a deploy and get a `304` otherwise.
- OAuth sign-in returns to `{path}/oauth-receiver.html`, which the package serves on your own origin, also with `assets: "cdn"`.
- [`examples/server.js`](./examples/server.js) is a complete app.

Node.js 22.12 or later. MIT.

---

Part of the [RapiDoc family](https://rapidocui.com) of open-source tools for OpenAPI and Arazzo: [RapiDoc](https://rapidocui.com/rapidoc/) (`<rapi-doc>`), [RapiFlow](https://flow.rapidocui.com/), [RapiDoc Portal](https://portal.rapidocui.com/), [RapiMock](https://mock.rapidocui.com/), [RapiPdf](https://rapidocui.com/rapipdf/), the [RapiDoc CLI](https://rapidocui.com/cli/) and [integrations](https://rapidocui.com/integrations/) for Express, Fastify, Hono, NestJS, FastAPI, ASP.NET Core, Go, Starlight, VitePress and Docusaurus.
