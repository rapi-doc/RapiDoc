import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ARAZZO_DEPTH,
  SourceLoadError,
  createSourceRegistry,
  loadArazzoSources,
  loadOpenApiSources,
} from "../../packages/rapidoc/src/utils/arazzo/sources.js";
import { parseWorkflowRef } from "../../packages/rapidoc/src/utils/arazzo/refs.js";

/** Documents by location; a location not in it can't be read. */
function ioOver(files) {
  const read = async (location) => {
    if (!(location in files)) throw new Error(`${location} not found`);
    return files[location];
  };
  return {
    resolve: (url, base) => new URL(url, base).href,
    readSpec: read,
    readArazzo: read,
  };
}
const openapi = (name, url) => ({ name, url, type: "openapi" });
const arazzo = (name, url) => ({ name, url, type: "arazzo" });
const at = (file) => `https://example.com/${file}`;

describe("arazzo: loading source descriptions", () => {
  it("names each OpenAPI document once, and renames one under a taken name", async () => {
    const files = {
      [at("api.yaml")]: { title: "main" },
      [at("auth/api.yaml")]: { title: "auth" },
      [at("auth/auth.arazzo.yaml")]: {
        sourceDescriptions: [openapi("api", "./api.yaml"), openapi("shared", "../api.yaml")],
      },
    };
    const main = {
      sourceDescriptions: [openapi("api", "./api.yaml"), arazzo("auth", "./auth/auth.arazzo.yaml")],
    };
    const registry = createSourceRegistry();
    const io = ioOver(files);
    const names = await loadOpenApiSources(main, at("main.arazzo.yaml"), registry, io);
    const loaded = await loadArazzoSources(main, at("main.arazzo.yaml"), registry, io);
    assert.deepEqual(names, { api: "api" });
    // The same document keeps its first name; another one called "api" is named after its source
    assert.deepEqual(loaded.auth.sourceNames, { api: "auth_api", shared: "api" });
    assert.equal(loaded.auth.location, at("auth/auth.arazzo.yaml"));
    assert.deepEqual(
      registry.sources.map((s) => [s.name, s.spec.title]),
      [
        ["api", "main"],
        ["auth_api", "auth"],
      ],
    );
  });

  it("loads the Arazzo sources of an Arazzo source, a shared one under both (a diamond)", async () => {
    const files = {
      [at("b.arazzo.yaml")]: { sourceDescriptions: [arazzo("d", "./d.arazzo.yaml")] },
      [at("c.arazzo.yaml")]: { sourceDescriptions: [arazzo("d", "./d.arazzo.yaml")] },
      [at("d.arazzo.yaml")]: { sourceDescriptions: [openapi("api", "./api.yaml")] },
      [at("api.yaml")]: {},
    };
    const main = {
      sourceDescriptions: [arazzo("b", "./b.arazzo.yaml"), arazzo("c", "./c.arazzo.yaml")],
    };
    const registry = createSourceRegistry();
    const loaded = await loadArazzoSources(main, at("a.arazzo.yaml"), registry, ioOver(files));
    assert.deepEqual(loaded.b.arazzoSources.d.sourceNames, { api: "api" });
    assert.deepEqual(loaded.c.arazzoSources.d.sourceNames, { api: "api" });
    assert.equal(registry.sources.length, 1);
  });

  it("refuses a document that loads the one loading it, and a chain too deep", async () => {
    const files = {
      [at("a.arazzo.yaml")]: { sourceDescriptions: [arazzo("b", "./b.arazzo.yaml")] },
      [at("b.arazzo.yaml")]: { sourceDescriptions: [arazzo("a", "./a.arazzo.yaml")] },
    };
    await assert.rejects(
      loadArazzoSources(
        files[at("a.arazzo.yaml")],
        at("a.arazzo.yaml"),
        createSourceRegistry(),
        ioOver(files),
      ),
      (err) =>
        err instanceof SourceLoadError &&
        err.kind === "cycle" &&
        err.description.name === "a" &&
        err.location === at("a.arazzo.yaml") &&
        err.from === at("b.arazzo.yaml"),
    );

    const chain = {};
    for (let n = 0; n <= MAX_ARAZZO_DEPTH + 1; n++)
      chain[at(`${n}.arazzo.yaml`)] = {
        sourceDescriptions: [arazzo("next", `./${n + 1}.arazzo.yaml`)],
      };
    await assert.rejects(
      loadArazzoSources(
        chain[at("0.arazzo.yaml")],
        at("0.arazzo.yaml"),
        createSourceRegistry(),
        ioOver(chain),
      ),
      (err) => err.kind === "depth",
    );
  });

  it("with onError, leaves out the source that can't load and goes on", async () => {
    const files = {
      [at("ok.arazzo.yaml")]: { sourceDescriptions: [] },
      [at("bad-spec.arazzo.yaml")]: { sourceDescriptions: [openapi("api", "./gone.yaml")] },
    };
    const main = {
      sourceDescriptions: [
        arazzo("gone", "./gone.arazzo.yaml"),
        arazzo("badSpec", "./bad-spec.arazzo.yaml"),
        arazzo("ok", "./ok.arazzo.yaml"),
        { name: "nowhere", type: "arazzo" },
      ],
    };
    const errors = [];
    const loaded = await loadArazzoSources(
      main,
      at("main.arazzo.yaml"),
      createSourceRegistry(),
      ioOver(files),
      { onError: (err) => errors.push([err.kind, err.description.name, err.location]) },
    );
    assert.deepEqual(Object.keys(loaded), ["ok"]);
    assert.deepEqual(errors, [
      ["arazzo", "gone", at("gone.arazzo.yaml")],
      // The OpenAPI document that failed, not the Arazzo file naming it
      ["openapi", "api", at("gone.yaml")],
      ["arazzo", "nowhere", ""],
    ]);
  });

  it("reads a call to another document's workflow", () => {
    assert.deepEqual(parseWorkflowRef("$sourceDescriptions.auth.login"), {
      source: "auth",
      workflowId: "login",
    });
    assert.equal(parseWorkflowRef("login"), null);
    assert.equal(parseWorkflowRef(undefined), null);
  });
});
