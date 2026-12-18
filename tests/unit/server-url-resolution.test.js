import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

// OpenAPI: a relative server URL is relative to where the document is served. A spec embedded in the
// page (loadSpec(object), an inlined rapidoc-spec) gets that address from loadSpec's url or spec-url;
// path- and operation-level servers, and URLs that start with a variable, resolve against it too.

const PAGE = "http://example.test/openapi";
const SPEC_ADDRESS = "/openapi/json";

const spec = () => ({
  openapi: "3.1.0",
  info: { title: "T", version: "1" },
  servers: [
    { url: "./api" },
    { url: "https://abs.example.com/v1" },
    { url: "//cdn.example.com/v1" },
    { url: "{basePath}/api", variables: { basePath: { default: "/svc" } } },
    { url: "{origin}/api", variables: { origin: { default: "https://var.example.com" } } },
    { url: "{folder}/api", variables: { folder: { default: "v1" } } },
  ],
  paths: {
    "/pets": {
      servers: [{ url: "./path-level" }],
      get: {
        tags: ["pets"],
        servers: [{ url: "../op-level" }, { url: "https://op.example.com" }],
        responses: { 200: { description: "ok" } },
      },
      post: { tags: ["pets"], responses: { 200: { description: "ok" } } },
    },
  },
});

let savedWindow;
let ProcessSpec;
let resolveServer;
let compileRoutes;

before(async () => {
  savedWindow = globalThis.window;
  globalThis.window = { location: { href: PAGE, origin: "http://example.test" } };
  ({ default: ProcessSpec, resolveServer } =
    await import("../../packages/rapidoc/src/utils/spec-parser.js"));
  ({ compileRoutes } = await import("../../packages/rapidoc/src/utils/mock-interceptor.js"));
});

after(() => {
  if (savedWindow === undefined) delete globalThis.window;
  else globalThis.window = savedWindow;
});

const parse = (input, specAddress = "") =>
  ProcessSpec(input, false, false, false, "none", "", "", "", "", "", false, specAddress);
const op = (parsed, method) => parsed.tags[0].paths.find((p) => p.method === method);

describe("relative server URLs of an embedded spec", () => {
  it("resolve against the spec's address given with it", async () => {
    const parsed = await parse(spec(), SPEC_ADDRESS);
    assert.ok(!parsed.specLoadError);
    assert.equal(parsed.specLocation, "http://example.test/openapi/json");
    assert.equal(parsed.servers[0].url, "http://example.test/openapi/api");
    assert.equal(parsed.servers[0].computedUrl, "http://example.test/openapi/api");
  });

  it("resolve against the page for a spec without an address", async () => {
    const parsed = await parse(spec());
    assert.equal(parsed.specLocation, undefined);
    assert.equal(parsed.servers[0].computedUrl, "http://example.test/api");
  });

  it("a spec given as text takes the address too", async () => {
    const parsed = await parse(JSON.stringify(spec()), SPEC_ADDRESS);
    assert.equal(parsed.servers[0].computedUrl, "http://example.test/openapi/api");
  });

  it("keeps absolute and protocol-relative URLs", async () => {
    const parsed = await parse(spec(), SPEC_ADDRESS);
    assert.equal(parsed.servers[1].computedUrl, "https://abs.example.com/v1");
    assert.equal(parsed.servers[2].computedUrl, "//cdn.example.com/v1");
  });
});

describe("path- and operation-level servers", () => {
  it("resolve against the spec's address", async () => {
    const parsed = await parse(spec(), SPEC_ADDRESS);
    assert.deepEqual(
      op(parsed, "get").servers.map((s) => s.computedUrl),
      [
        "http://example.test/openapi/path-level",
        "http://example.test/op-level",
        "https://op.example.com",
      ],
    );
    assert.deepEqual(
      op(parsed, "post").servers.map((s) => s.url),
      ["http://example.test/openapi/path-level"],
    );
  });

  it("resolve against the page without one, and leave the spec as written", async () => {
    const input = spec();
    const parsed = await parse(input);
    assert.equal(op(parsed, "post").servers[0].computedUrl, "http://example.test/path-level");
    assert.equal(input.paths["/pets"].servers[0].url, "./path-level");
    assert.equal(input.paths["/pets"].get.servers[0].url, "../op-level");
  });

  it("the mock interceptor routes on the resolved URLs", async () => {
    const parsed = await parse(spec(), SPEC_ADDRESS);
    const post = compileRoutes(parsed).find((r) => r.routeKey === "POST /pets");
    assert.ok(post.patterns.some((p) => p.regex.test("/openapi/path-level/pets")));
    assert.ok(!post.patterns.some((p) => p.regex.test("/path-level/pets")));
  });
});

describe("server URLs that start with a variable", () => {
  it("resolve once the variables are replaced", async () => {
    const parsed = await parse(spec(), SPEC_ADDRESS);
    const [, , , basePath, origin, folder] = parsed.servers;
    assert.equal(basePath.url, "{basePath}/api");
    assert.equal(basePath.computedUrl, "http://example.test/svc/api");
    assert.equal(origin.computedUrl, "https://var.example.com/api");
    assert.equal(folder.computedUrl, "http://example.test/openapi/v1/api");
  });

  it("resolve again when the variables change in the page", async () => {
    const parsed = await parse(spec(), SPEC_ADDRESS);
    const basePath = parsed.servers[3];
    const at = (value) =>
      resolveServer(basePath, parsed.specLocation, { basePath: value }).computedUrl;
    assert.equal(at("/other"), "http://example.test/other/api");
    assert.equal(at("./rel"), "http://example.test/openapi/rel/api");
    assert.equal(at("https://elsewhere.example.com"), "https://elsewhere.example.com/api");
  });
});
