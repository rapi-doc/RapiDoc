import "reflect-metadata";
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { renderHostPage, renderOAuthReceiverPage, rapidocManifest } from "@rapidoc/embed";
import { RapidocModule, rapidocVersion } from "../src/index.js";

// A one-route app, with the decorators applied by hand (no TypeScript here)
class CatsController {
  list() {
    return ["Tom"];
  }
}
Controller("cats")(CatsController);
Get()(
  CatsController.prototype,
  "list",
  Object.getOwnPropertyDescriptor(CatsController.prototype, "list"),
);
class AppModule {}
Module({ controllers: [CatsController] })(AppModule);

const adapters = {
  express: () => new ExpressAdapter(),
  fastify: (options) => new FastifyAdapter(options),
};

/** Creates the app on `adapter`, lets `setup` register routes, and listens on a free port. */
async function start(adapter, setup, adapterOptions) {
  const app = await NestFactory.create(AppModule, adapters[adapter](adapterOptions), {
    logger: false,
  });
  setup(app);
  await app.listen(0, "127.0.0.1");
  const url = (await app.getUrl()).replace("[::1]", "127.0.0.1");
  return { app, url, close: () => app.close() };
}

for (const adapter of Object.keys(adapters)) {
  describe(`@rapidoc/nestjs on the ${adapter} adapter`, () => {
    const options = { options: { renderStyle: "focused" } };
    let site;
    let document;

    before(async () => {
      site = await start(adapter, (app) => {
        document = SwaggerModule.createDocument(
          app,
          new DocumentBuilder().setTitle("Cats").setVersion("1.0").build(),
        );
        RapidocModule.setup("docs", app, document, options);
        RapidocModule.setup("lazy", app, () => document);
        RapidocModule.setup("by-url", app, null, { specUrl: "/swagger-json" });
        SwaggerModule.setup("swagger", app, document);
      });
    });
    after(() => site.close());

    it("serves the contract's host page with the document inlined, with and without a trailing slash", async () => {
      const expected = renderHostPage({ ...options, uiPath: "/docs", spec: document });
      for (const path of ["/docs", "/docs/"]) {
        const res = await fetch(site.url + path);
        assert.equal(res.status, 200, path);
        assert.equal(res.headers.get("content-type"), "text/html; charset=utf-8");
        assert.equal(await res.text(), expected, path);
      }
      assert.match(expected, /"title":"Cats"/);
      assert.match(expected, /\/cats/);
    });

    it("builds the document on the first request when given a function", async () => {
      const page = await (await fetch(`${site.url}/lazy`)).text();
      assert.equal(page, renderHostPage({ uiPath: "/lazy", spec: document }));
    });

    it("loads the document from specUrl when no document is given", async () => {
      const page = await (await fetch(`${site.url}/by-url`)).text();
      assert.equal(page, renderHostPage({ uiPath: "/by-url", specUrl: "/swagger-json" }));
    });

    it("serves the OAuth return page, the bundle and its license file", async () => {
      const receiver = await fetch(`${site.url}/docs/oauth-receiver.html`);
      assert.equal(await receiver.text(), renderOAuthReceiverPage({ ...options, uiPath: "/docs" }));
      const bundle = await fetch(`${site.url}/docs/rapidoc-min.js`);
      assert.equal(bundle.headers.get("content-type"), "text/javascript; charset=utf-8");
      assert.equal(
        (await bundle.arrayBuffer()).byteLength,
        rapidocManifest.files["rapidoc-min.js"].bytes,
      );
      assert.equal((await fetch(`${site.url}/docs/rapidoc-min.js.LICENSE.txt`)).status, 200);
    });

    it("answers 304 for a bundle the browser already has, and HEAD without a body", async () => {
      const first = await fetch(`${site.url}/docs/rapidoc-min.js`);
      await first.arrayBuffer();
      const again = await fetch(`${site.url}/docs/rapidoc-min.js`, {
        headers: { "if-none-match": first.headers.get("etag") },
      });
      assert.equal(again.status, 304);
      assert.equal(first.headers.get("cache-control"), "no-cache");
      const head = await fetch(`${site.url}/docs`, { method: "HEAD" });
      assert.equal(head.status, 200);
      assert.equal(await head.text(), "");
    });

    it("leaves the app's own routes, other paths and SwaggerModule alone", async () => {
      assert.deepEqual(await (await fetch(`${site.url}/cats`)).json(), ["Tom"]);
      assert.equal((await fetch(`${site.url}/docs/other.js`)).status, 404);
      assert.equal((await fetch(`${site.url}/docsx`)).status, 404);
      assert.equal((await fetch(`${site.url}/docs`, { method: "POST" })).status, 404);
      assert.equal((await fetch(`${site.url}/swagger`)).status, 200);
      assert.equal((await (await fetch(`${site.url}/swagger-json`)).json()).info.title, "Cats");
    });

    it("puts the page under the global prefix only with useGlobalPrefix, like SwaggerModule", async () => {
      const prefixed = await start(adapter, (app) => {
        app.setGlobalPrefix("api");
        RapidocModule.setup("docs", app, null, { specUrl: "/api/openapi.json" });
        RapidocModule.setup("reference", app, null, {
          specUrl: "/api/openapi.json",
          useGlobalPrefix: true,
        });
      });
      try {
        assert.equal((await fetch(`${prefixed.url}/docs`)).status, 200);
        assert.equal((await fetch(`${prefixed.url}/api/docs`)).status, 404);
        const page = await (await fetch(`${prefixed.url}/api/reference`)).text();
        assert.match(page, /src="\/api\/reference\/rapidoc-min\.js"/);
        assert.match(page, /oauth-receiver="\/api\/reference\/oauth-receiver\.html"/);
        assert.equal((await fetch(`${prefixed.url}/api/reference/rapidoc-min.js`)).status, 200);
        assert.equal((await fetch(`${prefixed.url}/reference`)).status, 404);
        assert.deepEqual(await (await fetch(`${prefixed.url}/api/cats`)).json(), ["Tom"]);
      } finally {
        await prefixed.close();
      }
    });

    it("takes the nonce from the request, loads from the CDN when asked, and can be disabled", async () => {
      const other = await start(adapter, (app) => {
        RapidocModule.setup("docs", app, null, {
          specUrl: "/openapi.json",
          assets: "cdn",
          nonce: (req) => req.headers["x-nonce"],
        });
        RapidocModule.setup("off", app, null, { enabled: false });
      });
      try {
        const res = await fetch(`${other.url}/docs`, { headers: { "x-nonce": "abc" } });
        const page = await res.text();
        assert.ok(page.includes(`rapidoc@${rapidocVersion}/dist/rapidoc-min.js`));
        assert.equal(page.match(/nonce="abc"/g).length, 2);
        assert.equal((await fetch(`${other.url}/docs/rapidoc-min.js`)).status, 404);
        assert.equal((await fetch(`${other.url}/off`)).status, 404);
      } finally {
        await other.close();
      }
    });

    it("answers 500 when the document factory throws", async () => {
      const broken = await start(adapter, (app) => {
        RapidocModule.setup("docs", app, () => {
          throw new Error("no document");
        });
      });
      try {
        const res = await fetch(`${broken.url}/docs`);
        assert.equal(res.status, 500);
        assert.match(await res.text(), /no document/);
      } finally {
        await broken.close();
      }
    });
  });
}

describe("@rapidoc/nestjs on a Fastify instance that ignores trailing slashes", () => {
  it("registers the page once and serves it with and without the slash", async () => {
    const site = await start(
      "fastify",
      (app) => RapidocModule.setup("docs", app, null, { specUrl: "/openapi.json" }),
      { routerOptions: { ignoreTrailingSlash: true } },
    );
    try {
      assert.equal((await fetch(`${site.url}/docs`)).status, 200);
      assert.equal((await fetch(`${site.url}/docs/`)).status, 200);
    } finally {
      await site.close();
    }
  });
});
