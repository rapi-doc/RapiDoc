/**
 * The attributes under `rapidoc:` that choose and order operations also apply to what the portal builds
 * around <rapi-doc>: the sidebar, the tag pages and the search.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderNavBarHtml } from "@rapidoc/prerender/internal";
import { loadConfig } from "../src/config/loader.js";
import { apiReferencePaths, loadVersionSpec } from "../src/engine/api-routes.js";
import { buildSearchIndex, indexOpenApiSpec } from "../src/search/indexer.js";

const op = (operationId, tags) => ({
  operationId,
  summary: operationId,
  ...(tags && { tags }),
  responses: {},
});
const SPEC = {
  openapi: "3.1.0",
  info: { title: "Shop", version: "1" },
  paths: {
    "/users": { get: op("listUsers", ["Users"]) },
    "/orders": {
      get: op("listOrders", ["Orders", "Users"]),
      delete: op("purgeOrders", ["Orders"]),
    },
    "/ping/now": { get: op("ping") },
  },
};

async function portalOf(rapidoc, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-spec-options-"));
  try {
    fs.mkdirSync(path.join(dir, "docs"));
    fs.writeFileSync(path.join(dir, "shop.json"), JSON.stringify(SPEC));
    fs.writeFileSync(
      path.join(dir, "rapidoc.config.yaml"),
      JSON.stringify({
        site: { title: "S" },
        apis: [{ id: "shop", spec: "./shop.json" }],
        rapidoc,
      }),
    );
    const { config } = await loadConfig(dir);
    const [api] = config.apis;
    const pages = (await apiReferencePaths(config.apis, { rapidoc: config.rapidoc })).map(
      (p) => `/apis/${p.params.apiRoute}`,
    );
    const sidebar = renderNavBarHtml(await loadVersionSpec(api, api.versions[0], config.rapidoc), {
      basePath: api.path,
      routingMode: "tag-pages",
    });
    const links = [...sidebar.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const search = buildSearchIndex(config, dir).records.map((r) => r.url);
    return await fn({ pages, links, search });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("rapidoc: attributes that choose operations", () => {
  it("without any: operations of two tags have a link of their own in each, and one search result", async () => {
    await portalOf({}, ({ pages, links, search }) => {
      assert.deepEqual(pages, [
        "/apis/shop",
        "/apis/shop/users",
        "/apis/shop/orders",
        "/apis/shop/general",
      ]);
      assert.ok(links.includes("/apis/shop/orders#list-orders"));
      assert.ok(links.includes("/apis/shop/users#users--list-orders"));
      assert.deepEqual(search, [
        "/apis/shop/users#list-users",
        "/apis/shop/orders#list-orders",
        "/apis/shop/orders#purge-orders",
        "/apis/shop/general#ping",
      ]);
      for (const url of search) assert.ok(links.includes(url), `${url} is a sidebar link`);
    });
  });

  it("generate-missing-tags: the generated tag has a page, a sidebar entry and its search result", async () => {
    await portalOf({ "generate-missing-tags": "true" }, ({ pages, links, search }) => {
      assert.ok(pages.includes("/apis/shop/ping"));
      assert.ok(links.includes("/apis/shop/ping"));
      assert.ok(search.includes("/apis/shop/ping#ping"));
    });
  });

  it("generate-missing-tags with path parts to skip: the same tag everywhere", async () => {
    await portalOf({ "generate-missing-tags": "ping" }, ({ pages, links, search }) => {
      assert.ok(pages.includes("/apis/shop/now"));
      assert.ok(links.includes("/apis/shop/now"));
      assert.ok(search.includes("/apis/shop/now#ping"));
    });
  });

  it("filter-operations: the same operations everywhere", async () => {
    const rapidoc = { "filter-operations": "!purgeOrders, !ping" };
    await portalOf(rapidoc, ({ pages, links, search }) => {
      assert.deepEqual(pages, ["/apis/shop", "/apis/shop/users", "/apis/shop/orders"]);
      assert.ok(![...links, ...search].some((url) => /purge|ping/.test(url)));
    });
    // The terms' order is the tags' order too: Users is first in the spec
    await portalOf({ "filter-operations": "purgeOrders /** !ping" }, ({ pages }) => {
      assert.deepEqual(pages, ["/apis/shop", "/apis/shop/orders", "/apis/shop/users"]);
    });
    await portalOf({ "filter-operations": "listUsers" }, ({ pages }) => {
      assert.deepEqual(pages, ["/apis/shop", "/apis/shop/users"]);
    });
  });

  it("search reads YAML with many aliases, and merge keys, as <rapi-doc> does", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-aliases-"));
    try {
      const fullPath = path.join(dir, "big.yaml");
      const paths = Array.from(
        { length: 300 },
        (_, i) =>
          `  /p${i}:\n    get:\n      <<: *common\n      operationId: op${i}\n      responses: *responses`,
      );
      fs.writeFileSync(
        fullPath,
        [
          "openapi: 3.1.0",
          "info: { title: Big, version: '1' }",
          "x-responses: &responses { '200': { description: OK } }",
          "x-common: &common { tags: [Things], summary: A thing }",
          "paths:",
          ...paths,
        ].join("\n"),
      );
      const records = indexOpenApiSpec({ id: "big", title: "Big", path: "/apis/big", fullPath });
      assert.equal(records.length, 300);
      assert.equal(records[7].url, "/apis/big/things#op7");
      assert.equal(records[7].title, "A thing");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
