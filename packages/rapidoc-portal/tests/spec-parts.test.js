/**
 * `splitByTag`: the part of a spec in a tag's page must show the tag's operations as the whole spec does,
 * and have the whole API's tags, links and ids.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { resolveSpecInput } from "@rapidoc/prerender/internal";
import { createSpecSplitter, operationKey } from "../src/engine/spec-parts.js";
import { pageSpecOf } from "../src/engine/page-specs.js";

const ref = (name, type = "schemas") => ({ $ref: `#/components/${type}/${name}` });
const json = (schema) => ({ description: "OK", content: { "application/json": { schema } } });

const SPEC = {
  openapi: "3.1.0",
  info: { title: "Zoo", version: "1", description: "Animals." },
  servers: [{ url: "https://zoo.test" }],
  security: [{ key: [] }],
  tags: [{ name: "Pets", description: "See [visits](#add-visit)." }, { name: "Visits" }],
  "x-tagGroups": [{ name: "All", tags: ["Pets", "Visits"] }],
  paths: {
    "/pets/{id}": {
      summary: "One pet",
      parameters: [ref("Id", "parameters")],
      servers: [{ url: "https://pets.test" }],
      get: {
        operationId: "getPet",
        tags: ["Pets", "Visits"],
        responses: { 200: json(ref("Pet")) },
      },
      delete: {
        tags: ["Visits"],
        description: "Named by this text.\n\nMore.",
        responses: { 404: ref("Missing", "responses") },
      },
    },
    "/visits": {
      "x-internal": false,
      post: {
        operationId: "addVisit",
        summary: "Add a visit",
        tags: ["Visits"],
        deprecated: true,
        "x-badges": [{ label: "Beta" }],
        requestBody: { content: { "application/json": { schema: ref("Visit") } } },
        responses: { 201: json(ref("Visit")) },
        callbacks: {
          done: { "{$request.body#/url}": { post: { responses: { 200: json(ref("Done")) } } } },
        },
      },
    },
    "/ping": { get: { responses: { 200: json(ref("Unused")) } } },
  },
  webhooks: { petBorn: { post: { tags: ["Pets"], responses: { 200: json(ref("Born")) } } } },
  components: {
    parameters: { Id: { name: "id", in: "path", required: true, schema: ref("PetId") } },
    responses: { Missing: json(ref("Problem")) },
    securitySchemes: { key: { type: "apiKey", in: "header", name: "X-Key" } },
    schemas: {
      PetId: { type: "integer" },
      Pet: {
        type: "object",
        // Contains itself, and names subtypes only in the mapping
        properties: { parent: ref("Pet"), kind: { type: "string" }, owner: ref("Owner") },
        discriminator: {
          propertyName: "kind",
          mapping: { cat: "#/components/schemas/Cat", dog: "Dog" },
        },
      },
      Cat: { type: "object", properties: { lives: { type: "integer" } } },
      Dog: { type: "object", properties: { tricks: { type: "array", items: { type: "string" } } } },
      Owner: { type: "object", properties: { name: { type: "string" } } },
      Visit: { type: "object", properties: { pet: ref("PetId"), url: { type: "string" } } },
      Done: { type: "object", properties: { at: { type: "string" } } },
      Born: { type: "object", properties: { weight: { type: "number" } } },
      Problem: { type: "object", properties: { title: { type: "string" } } },
      Unused: { type: "object", properties: { pong: { type: "boolean" } } },
    },
  },
};

const SWAGGER_2 = {
  swagger: "2.0",
  info: { title: "Old", version: "1" },
  host: "old.test",
  securityDefinitions: { basic: { type: "basic" } },
  parameters: { Limit: { name: "limit", in: "query", type: "integer" } },
  definitions: {
    A: { type: "object", properties: { b: { $ref: "#/definitions/B" } } },
    B: { type: "string" },
    C: { type: "number" },
  },
  paths: {
    "/a": {
      get: {
        tags: ["A"],
        parameters: [{ $ref: "#/parameters/Limit" }],
        responses: { 200: { description: "OK", schema: { $ref: "#/definitions/A" } } },
      },
    },
    "/c": {
      get: {
        tags: ["C"],
        responses: { 200: { description: "OK", schema: { $ref: "#/definitions/C" } } },
      },
    },
  },
};

const FIELDS = ["elementId", "method", "path", "summary", "shortSummary", "deprecated", "xBadges"];
/** What the sidebar, links and counts are made from. */
const outline = ({ info, servers, securitySchemes, tags, tagGroups }) => ({
  info,
  servers,
  securitySchemes,
  groups: tagGroups.map((group) => [group.elementId, group.tags.map((tag) => tag.elementId)]),
  tags: tags.map((tag) => [
    tag.elementId,
    tag.description,
    tag.paths.map((op) => FIELDS.map((field) => op[field])),
  ]),
});
const keysOf = (tag) => new Set(tag.paths.map(operationKey));

describe("splitByTag: the part of a spec for a page", () => {
  for (const [name, spec] of [
    ["OpenAPI 3.1", SPEC],
    ["Swagger 2", SWAGGER_2],
  ]) {
    it(`${name}: a tag's operations are those of the whole spec, and so is the outline`, async () => {
      const untouched = structuredClone(spec);
      const whole = await resolveSpecInput(structuredClone(spec), {});
      const { partOf } = createSpecSplitter(spec);
      for (const tag of whole.tags) {
        const part = await resolveSpecInput(structuredClone(partOf(keysOf(tag))), {});
        assert.deepEqual(outline(part), outline(whole), tag.name);
        const own = part.tags.find(({ elementId }) => elementId === tag.elementId);
        assert.deepEqual(own.paths, tag.paths, tag.name);
        const others = part.tags.flatMap((t) => t.paths).filter((op) => op.isPartial);
        assert.ok(others.length > 0, `${tag.name}: the other tags' operations are by name only`);
        assert.ok(others.every((op) => !op.responses && !op.requestBody));
      }
      assert.deepEqual(spec, untouched, "the spec is not changed");
    });
  }

  it("has only what its operations refer to", () => {
    const { partOf } = createSpecSplitter(SPEC);
    const pets = partOf(new Set(["get /pets/{id}", "webhook post petBorn"]));
    assert.deepEqual(Object.keys(pets.components.schemas), [
      "PetId",
      "Pet",
      "Cat",
      "Dog",
      "Owner",
      "Born",
    ]);
    assert.equal(pets.components.responses, undefined);
    const overview = partOf(new Set());
    assert.deepEqual(Object.keys(overview.components), ["securitySchemes"]);
    assert.deepEqual(overview.paths["/pets/{id}"].delete, {
      tags: ["Visits"],
      description: "Named by this text.\n\nMore.",
      "x-partial": true,
    });
  });

  it("takes the whole path when a $ref points into another operation", () => {
    const shared = "#/paths/~1a/get/responses/200/content/application~1json/schema";
    const { partOf } = createSpecSplitter({
      openapi: "3.1.0",
      info: { title: "T", version: "1" },
      paths: {
        "/a": { get: { tags: ["A"], responses: { 200: json(ref("X")) } } },
        "/b": { get: { tags: ["B"], responses: { 200: json({ $ref: shared }) } } },
      },
      components: { schemas: { X: { type: "string" }, Y: { type: "string" } } },
    });
    const part = partOf(new Set(["get /b"]));
    assert.ok(part.paths["/a"].get.responses);
    assert.deepEqual(Object.keys(part.components.schemas), ["X"]);
  });

  it("refuses what it cannot follow", () => {
    const specWith = ($ref) => ({
      openapi: "3.1.0",
      info: { title: "T", version: "1" },
      paths: { "/a": { get: { responses: { 200: json({ $ref }) } } } },
    });
    const split = ($ref) => () => createSpecSplitter(specWith($ref)).partOf(new Set(["get /a"]));
    assert.throws(split("./pet.yaml#/Pet"), /several files/);
    assert.throws(split("#pet"), /anchor/);
    assert.throws(split("#/components/schemas"), /all of/);
  });
});

describe("splitByTag: which pages get a part", () => {
  const withSpec = (spec, fn) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-split-"));
    const log = console.log;
    const said = [];
    console.log = (line) => said.push(line);
    try {
      const fullPath = path.join(dir, "zoo.json");
      fs.writeFileSync(fullPath, JSON.stringify(spec));
      const version = { version: "1", fullPath, isRemote: false };
      fn((splitByTag, rapidoc, tag = "pets", changes = {}) => {
        const text = pageSpecOf(
          { id: "zoo", splitByTag },
          { ...version, ...changes },
          rapidoc,
          tag,
        );
        return text && JSON.parse(text);
      }, said);
    } finally {
      console.log = log;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  // Another tag with much of the spec, so that a part of it is worth it
  const filler = (length) => ({
    get: { tags: ["Big"], description: "x".repeat(length), summary: "Big" },
  });
  const large = (length) => ({ ...SPEC, paths: { ...SPEC.paths, "/big": filler(length) } });

  it("auto splits specs over 1 MB, true every spec, false none", () => {
    withSpec(large(9000), (partFor) => {
      assert.equal(partFor("auto"), "");
      assert.equal(partFor(false), "");
      assert.ok(partFor(true).paths["/pets/{id}"].get.responses);
      assert.equal(partFor(true, {}, "").paths["/pets/{id}"].get.responses, undefined);
    });
    withSpec(large(1024 * 1024), (partFor) => assert.ok(partFor("auto")));
  });

  it("follows the config's tags: generate-missing-tags and filter-operations", () => {
    withSpec(large(9000), (partFor) => {
      assert.ok(
        partFor(true, { "generate-missing-tags": "true" }, "ping").paths["/ping"].get.responses,
      );
      assert.ok(partFor(true, {}, "general").paths["/ping"].get.responses);
    });
  });

  it("a page whose part is most of the spec loads the whole one", () => {
    withSpec(large(9000), (partFor) => assert.equal(partFor(true, {}, "big"), ""));
  });

  it("keeps the whole spec where a page needs it, and says why when a split was asked for", () => {
    withSpec(large(9000), (partFor, said) => {
      for (const rapidoc of [
        { "render-style": "read" },
        { "show-components": "true" },
        { mcp: "true" },
      ]) {
        assert.equal(partFor(true, rapidoc), "", JSON.stringify(rapidoc));
      }
      assert.equal(partFor(true, {}, "pets", { isRemote: true }), "");
      assert.match(said.join("\n"), /zoo: not split by tag: render-style is not tag/);
      assert.match(said.join("\n"), /its spec is a URL/);
    });
  });

  it("cannot end the script it is written in", () => {
    const spec = large(9000);
    spec.info = { ...spec.info, description: "</script><b>" };
    withSpec(spec, (partFor) => assert.equal(partFor(true).info.description, "</script><b>"));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-split-"));
    try {
      const fullPath = path.join(dir, "zoo.json");
      fs.writeFileSync(fullPath, JSON.stringify(spec));
      const api = { id: "escaped", splitByTag: true };
      assert.ok(!pageSpecOf(api, { fullPath, isRemote: false }, {}, "pets").includes("<"));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
