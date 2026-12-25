import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  parseOperationFilter,
  operationFacts,
  operationRank,
} from "../../packages/rapidoc/src/utils/filter-operations.js";
import ProcessSpec from "../../packages/rapidoc/src/utils/spec-parser.js";

const op = (method, path, extra = {}) => operationFacts(method, path, extra);
const shown = (text, facts) => operationRank(parseOperationFilter(text), facts) >= 0;

const spec = {
  openapi: "3.1.0",
  info: { title: "Filter", version: "1" },
  tags: [{ name: "pet" }, { name: "store" }],
  paths: {
    "/pet": {
      post: { operationId: "addPet", tags: ["pet"] },
      put: { operationId: "updatePet", tags: ["pet"], deprecated: true },
    },
    "/pet/{petId}": {
      get: { operationId: "getPetById", tags: ["pet"], "x-badges": [{ label: "Beta" }] },
      delete: { operationId: "deletePet", tags: ["pet"], "x-badges": [{ label: "Internal" }] },
    },
    "/petition": { get: { operationId: "listPetitions", tags: ["store"] } },
    "/store/order": { post: { operationId: "placeOrder", tags: ["store"] } },
  },
};
// The operationIds a filter shows, in the order they are listed (tags, then their operations)
const listed = async (text) => {
  const parsed = await ProcessSpec(structuredClone(spec), false, "", "", "", "", text);
  return parsed.tags.flatMap((t) => t.paths.map((p) => p.operationId));
};

describe("filter-operations: the orders sorting used to give", () => {
  it("some tags first, then the rest", async () => {
    const all = await listed("");
    const first = await listed("tag:store /**");
    assert.deepEqual(new Set(first), new Set(all));
    assert.deepEqual(first.slice(0, 2).sort(), ["listPetitions", "placeOrder"]);
  });
  it("operations by method", async () => {
    const parsed = await ProcessSpec(
      structuredClone(spec),
      false,
      "",
      "",
      "",
      "",
      "DELETE /** GET /** /**",
    );
    for (const { paths } of parsed.tags) {
      const ranks = paths
        .map((p) => ["delete", "get"].indexOf(p.method))
        .map((i) => (i < 0 ? 2 : i));
      assert.deepEqual(ranks, [...ranks].sort());
    }
  });
});

describe("filter-operations: terms", () => {
  it("matches operationIds exactly", () => {
    assert.ok(shown("getPetById", op("get", "/pet/{petId}", { operationId: "getPetById" })));
    assert.ok(!shown("getPet", op("get", "/pet/{petId}", { operationId: "getPetById" })));
  });

  it("matches a method and path, or a path for every method, without substrings", () => {
    assert.ok(shown("GET /pet/{petId}", op("get", "/pet/{petId}")));
    assert.ok(!shown("GET /pet/{petId}", op("delete", "/pet/{petId}")));
    assert.ok(shown("/pet", op("put", "/pet")));
    assert.ok(!shown("/pet", op("get", "/petition")));
    assert.ok(!shown("/pet", op("get", "/pet/{petId}")));
  });

  it("matches path globs: * one segment, ** any number", () => {
    assert.ok(shown("/pet/*", op("get", "/pet/{petId}")));
    assert.ok(!shown("/pet/*", op("get", "/pet/{petId}/uploadImage")));
    assert.ok(shown("/pet/**", op("get", "/pet/{petId}/uploadImage")));
    assert.ok(shown("/pet/**", op("post", "/pet")));
    assert.ok(!shown("/pet/**", op("get", "/petition")));
    assert.ok(shown("/**", op("get", "/anything/at/all")));
  });

  it("matches tags and badges without case, quoted names with spaces, and deprecated", () => {
    assert.ok(shown("tag:STORE", op("get", "/x", { tags: ["store"] })));
    assert.ok(shown('tag:"Pet Store"', op("get", "/x", { tags: ["Pet Store"] })));
    assert.ok(shown("badge:beta", op("get", "/x", { "x-badges": [{ label: "Beta" }] })));
    assert.ok(shown("deprecated", op("get", "/x", { deprecated: true })));
    assert.ok(!shown("deprecated", op("get", "/x")));
  });

  it("leaves out ! terms, and shows everything without an include term", () => {
    assert.ok(!shown("!badge:Internal", op("get", "/x", { "x-badges": [{ label: "Internal" }] })));
    assert.ok(shown("!badge:Internal", op("get", "/x")));
    assert.ok(!shown("/pet/** !deprecated", op("put", "/pet", { deprecated: true })));
    assert.equal(parseOperationFilter("  , "), null);
  });

  it("reads commas as separators", () => {
    const filter = parseOperationFilter("addPet,placeOrder");
    assert.equal(filter.include.length, 2);
  });
});

describe("filter-operations: in the parsed spec", () => {
  it("keeps only matching operations and drops empty paths", async () => {
    assert.deepEqual(await listed("/pet/** !deprecated !badge:Internal"), ["addPet", "getPetById"]);
    assert.deepEqual(await listed("tag:store"), ["listPetitions", "placeOrder"]);
  });

  it("lists operations, and their tags, in the order of the first term they match", async () => {
    assert.deepEqual(await listed("placeOrder getPetById addPet"), [
      "placeOrder",
      "getPetById",
      "addPet",
    ]);
  });

  it("shows every operation without a filter", async () => {
    assert.equal((await listed("")).length, 6);
  });
});

describe("filter-operations: webhooks", () => {
  const withHooks = {
    ...spec,
    webhooks: {
      newPet: { post: { operationId: "onNewPet", tags: ["pet"] } },
      orderSent: { post: { tags: ["store"], deprecated: true } },
      // Named like a path: still a webhook
      "/store/order": { post: { operationId: "onOrder", tags: ["store"] } },
    },
  };
  const shownBy = async (text, from = withHooks) => {
    const parsed = await ProcessSpec(structuredClone(from), false, "", "", "", "", text);
    assert.equal(parsed.specLoadError, false);
    const ops = parsed.tags.flatMap((t) => t.paths);
    return {
      paths: ops.filter((p) => !p.isWebhook).map((p) => `${p.method} ${p.path}`),
      webhooks: ops.filter((p) => p.isWebhook).map((p) => p.path),
    };
  };
  const ALL = ["/store/order", "newPet", "orderSent"];

  it("a method and path, a path, an id and a path glob show no webhook", async () => {
    for (const text of ["POST /store/order", "/store/order", "placeOrder", "/store/**"]) {
      assert.deepEqual(await shownBy(text), { paths: ["post /store/order"], webhooks: [] }, text);
    }
  });

  it("a name, an id, a tag and deprecated select them", async () => {
    const cases = {
      newPet: ["newPet"],
      onNewPet: ["newPet"],
      onOrder: ["/store/order"],
      "tag:store": ["/store/order", "orderSent"],
      deprecated: ["orderSent"],
      "POST /store/order newPet": ["newPet"],
    };
    for (const [text, expected] of Object.entries(cases)) {
      assert.deepEqual((await shownBy(text)).webhooks.sort(), expected, text);
    }
  });

  it("/** stands for everything, webhooks too", async () => {
    for (const text of ["", "/**", "tag:store /**", "GET /** POST /** /**", "POST /**"]) {
      assert.deepEqual((await shownBy(text)).webhooks.sort(), ALL, text);
    }
    assert.deepEqual((await shownBy("GET /**")).webhooks, []);
    assert.deepEqual(await shownBy("!/**"), { paths: [], webhooks: [] });
  });

  it("! terms leave out what they match, and nothing else", async () => {
    assert.deepEqual((await shownBy("!deprecated")).webhooks.sort(), ["/store/order", "newPet"]);
    assert.deepEqual((await shownBy("!newPet")).webhooks.sort(), ["/store/order", "orderSent"]);
    assert.deepEqual((await shownBy("!/store/order")).webhooks.sort(), ALL);
  });

  it("orders a webhook and a path of the same name each by its own term", async () => {
    const parsed = await ProcessSpec(
      structuredClone(withHooks),
      false,
      "",
      "",
      "",
      "",
      "onOrder GET /petition POST /store/order",
    );
    assert.deepEqual(
      parsed.tags.flatMap((t) => t.paths.map((p) => [p.path, p.isWebhook])),
      [
        ["/store/order", true],
        ["/petition", false],
        ["/store/order", false],
      ],
    );
  });

  it("works on a spec that has only webhooks", async () => {
    const { paths: _, ...only } = withHooks;
    assert.deepEqual(await shownBy("newPet", only), { paths: [], webhooks: ["newPet"] });
  });
});
