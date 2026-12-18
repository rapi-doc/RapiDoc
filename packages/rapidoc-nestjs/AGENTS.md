# AGENTS.md — `packages/rapidoc-nestjs` (`@rapidoc/nestjs`)

## 1. Package Scope & Identity

`@rapidoc/nestjs` is the RapiDoc integration for NestJS.

- **Package Name**: `@rapidoc/nestjs`
- **Module Type**: ESM, published as source (`src/`, no build), with `examples/`
- **Dependencies**: `@rapidoc/embed`; `@nestjs/common` and `@nestjs/core` are peers (`^11 || ^12`), for the types only: the code imports nothing from Nest
- **Versioning**: its own semver, outside the fixed group (root `AGENTS.md` §6); 0.x until it has had real use

`src/index.js` is the whole package: `RapidocModule.setup(path, app, document, options)`, shaped like `SwaggerModule.setup` of `@nestjs/swagger` so a project switches with one line. `examples/server.js` is an app that uses it (port 4410; `--fastify` for the Fastify adapter).

---

## 2. Boundaries

- **No HTML and no route matching here.** Both come from `createResponder` and `embedRoutes` of `@rapidoc/embed`, as in `@rapidoc/express` and `@rapidoc/fastify`. The tests compare the responses with `renderHostPage` and `renderOAuthReceiverPage`.
- **Routes go through `app.getHttpAdapter().get()`**, as `SwaggerModule` registers its own, so one code path serves both adapters. The answer is written per adapter (`getType()`): `writeHead`/`end` on Express's response, `code`/`headers`/`send` on Fastify's reply. The page's `{path}/` route is added in a `try`, because Fastify with `ignoreTrailingSlash` throws on it as a duplicate.
- **Options are the contract's**, minus `uiPath` (the first argument) and `spec` (the third), plus `useGlobalPrefix`, read the way `SwaggerModule` reads it (`app.config.getGlobalPrefix()`), and a `nonce` function. The global prefix goes to the responder as `mount`.
- **No `@fastify/static`.** `SwaggerModule.setup` on Fastify needs it (and exits the process without it); this package serves the bundle itself. The tests install it only because they run Swagger UI next to RapiDoc.

---

## 3. Commands and Tests

| Command                      | Purpose                                                                                                       |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------ |
| `npm test`                   | `tests/nestjs.test.js`, on both adapters; needs `npm run build:rapidoc` first (bundle and `integration.json`) |
| `npm run test:portal` (root) | Runs these with the other package tests                                                                       |

The tests are plain JavaScript, so Nest's decorators are applied by hand (`Controller("cats")(CatsController)`), with `reflect-metadata` imported first.
