// @rapidoc/nestjs: serves RapiDoc from a NestJS app over the responder of @rapidoc/embed, on either of
// Nest's HTTP adapters (Express or Fastify). Its entry point mirrors `SwaggerModule.setup` of
// @nestjs/swagger, so a project switches with one line. It imports nothing from Nest: it reaches the
// router through `app.getHttpAdapter()`, as SwaggerModule does.
import { createResponder, embedRoutes, rapidocManifest } from "@rapidoc/embed";
import { readAsset } from "@rapidoc/embed/node";

/** `app.setGlobalPrefix()`'s value, without the trailing slash; "" when there is none or it is "/". */
function globalPrefixOf(app) {
  const prefix = app.config?.getGlobalPrefix?.() ?? "";
  const trimmed = prefix.replace(/\/+$/, "");
  if (!trimmed) return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

/** Writes the responder's answer with the adapter's own response object. */
function writer(type) {
  if (type === "fastify") {
    return (request, reply, response) =>
      reply
        .code(response.status)
        .headers(response.headers)
        .send(response.body ?? "");
  }
  // Express, and any adapter whose response is a node:http ServerResponse
  return (req, res, response) => {
    res.writeHead(response.status, response.headers);
    res.end(req.method === "HEAD" ? undefined : (response.body ?? undefined));
  };
}

export class RapidocModule {
  /**
   * Serves an API reference at `path` (`"docs"` → `/docs`), like `SwaggerModule.setup(path, app,
   * document)`. `document` is the OpenAPI document (`SwaggerModule.createDocument(app, config)`), or a
   * function that returns it, called on the first request; it is written into the page. Without it, give
   * `options.specUrl`. Call it before `app.listen()`.
   */
  static setup(path, app, document, options = {}) {
    const { nonce, useGlobalPrefix = false, ...rest } = options;
    if (rest.enabled === false) return;

    const adapter = app.getHttpAdapter();
    const write = writer(adapter.getType?.());
    const mount = useGlobalPrefix ? globalPrefixOf(app) : "";
    const contract = { ...rest, uiPath: path ?? rest.uiPath };

    // The document is read once, on the first request, so a factory can build it lazily.
    let respond;
    const responder = () => {
      if (!respond) {
        const spec = typeof document === "function" ? document() : document;
        respond = createResponder(spec ? { ...contract, spec } : contract, { readAsset });
      }
      return respond;
    };

    for (const route of embedRoutes(contract)) {
      const handler = async (req, res) => {
        try {
          const response = await responder()({
            method: req.method,
            path: route.path,
            mount,
            ifNoneMatch: req.headers["if-none-match"],
            nonce: typeof nonce === "function" ? nonce(req, res) : nonce,
          });
          return write(req, res, response ?? { status: 404, headers: {}, body: null });
        } catch (error) {
          // A document factory that throws, or a bundle that cannot be read
          return write(req, res, {
            status: 500,
            headers: { "content-type": "text/plain; charset=utf-8" },
            body: `RapiDoc: ${error?.message ?? error}`,
          });
        }
      };
      adapter.get(mount + route.path, handler);
      // The contract serves the page at `{uiPath}/` too. Express matches it already (non-strict routing);
      // Fastify needs its own route, unless it ignores trailing slashes, where adding it throws.
      if (route.kind === "page" && route.path !== "/") {
        try {
          adapter.get(`${mount}${route.path}/`, handler);
        } catch {
          // a duplicate of the route above
        }
      }
    }
  }
}

/** The version of rapidoc this package serves. */
export const rapidocVersion = rapidocManifest.version;
