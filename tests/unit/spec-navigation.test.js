import { describe, it } from "node:test";
import assert from "node:assert/strict";
import ProcessSpec, { parseSpecTags } from "../../packages/rapidoc/src/utils/spec-parser.js";
import {
  firstOperation,
  navigationSections,
  resolveLink,
  tagTree,
  visibleTags,
} from "../../packages/rapidoc/src/utils/spec-navigation.js";

const op = (tags, operationId, extra = {}) => ({ tags, operationId, responses: {}, ...extra });
const spec = (extra = {}) => ({
  openapi: "3.1.0",
  info: { title: "T", version: "1" },
  tags: [
    { name: "Empty", description: "Nothing uses it" },
    { name: "Secret", "x-internal": true },
    { name: "Users" },
    { name: "Orders", description: "# Rules" },
    { name: "Only Hidden" },
  ],
  paths: {
    "/s": { get: op(["Secret"], "secretOp") },
    "/u": { get: op(["Users"], "listUsers"), delete: op(["Users"], "purge", { "x-hidden": true }) },
    "/o": { get: op(["Orders", "Users"], "listOrders") },
    "/h": { get: op(["Only Hidden"], "hiddenOp", { "x-internal": true }) },
  },
  ...extra,
});
const outline = (model) =>
  navigationSections(model).map(({ group, tags }) => [
    group?.name ?? null,
    tags.map((t) => t.name),
  ]);

describe("spec-navigation", () => {
  it("lists tag groups first, then the other tags, without hidden or empty ones", async () => {
    assert.deepEqual(outline(await ProcessSpec(spec())), [[null, ["Users", "Orders"]]]);
    const grouped = await ProcessSpec(
      spec({ "x-tagGroups": [{ name: "Shop", tags: ["Orders", "Secret"] }] }),
    );
    assert.deepEqual(outline(grouped), [
      ["Shop", ["Orders"]],
      [null, ["Users"]],
    ]);
    assert.deepEqual(
      visibleTags(grouped).map((t) => t.name),
      ["Users", "Orders"],
      "the spec's order",
    );
    const hiddenGroup = await ProcessSpec(
      spec({ "x-tagGroups": [{ name: "Shop", tags: ["Orders"], "x-hidden": true }] }),
    );
    assert.deepEqual(outline(hiddenGroup), [[null, ["Users"]]], "its tags are hidden with it");
    assert.deepEqual(navigationSections(undefined), []);
  });

  it("resolves a link to what it points to, and nothing hidden", async () => {
    const model = await ProcessSpec(spec());
    const typeOf = (id) => resolveLink(model, id)?.type ?? null;
    assert.equal(typeOf("overview"), "overview");
    assert.equal(typeOf("overview--intro"), "overview");
    assert.equal(typeOf("servers"), "servers");
    assert.equal(typeOf("cmp--schemas"), "component");
    assert.equal(typeOf("tag--orders"), "tag");
    assert.equal(typeOf("tag--orders--rules"), "tag-heading");
    assert.equal(typeOf("#list-orders"), "operation");
    for (const id of ["", undefined, "purge", "secret-op", "tag--secret", "tag--order", "nope"])
      assert.equal(typeOf(id), null, String(id));
    const second = resolveLink(model, "users--list-orders");
    assert.deepEqual([second.tag.name, second.operation.path], ["Users", "/o"]);
    assert.equal(firstOperation(model).operation.elementId, "list-users");
  });

  it("resolveLink finds the operations of a tag named Overview", async () => {
    const model = parseSpecTags({
      openapi: "3.1.0",
      info: { title: "T", version: "1" },
      "x-tagGroups": [{ name: "G", tags: ["Overview"] }],
      paths: { "/a": { get: op(["Overview"], "start") } },
    });
    assert.equal(resolveLink(model, "overview--start")?.type, "operation");
    assert.equal(
      resolveLink(model, "overview--intro")?.type,
      "overview",
      "a heading of the overview",
    );
  });

  it("gives tags with the same plain slug their own ids and operations", () => {
    const names = ["C", "C++", "用户"];
    const { tags } = parseSpecTags({
      openapi: "3.1.0",
      info: { title: "T", version: "1" },
      paths: Object.fromEntries(names.map((name, i) => [`/${i}`, { get: op([name], `op${i}`) }])),
    });
    assert.deepEqual(
      tags.map((tag) => tag.elementId),
      ["tag--c", "tag--c-2", "tag--用户"],
    );
    assert.deepEqual(
      tags.map((tag) => tag.paths.length),
      [1, 1, 1],
    );
  });

  it("parseSpecTags gives the tags, ids and order of ProcessSpec", async () => {
    const ids = ({ tags, tagGroups }) => [
      tags.map((t) => [t.elementId, t.paths.map((p) => p.elementId)]),
      tagGroups.map((g) => [g.elementId, g.tags.map((t) => t.name)]),
    ];
    const untagged = { ...spec().paths, "/loose/x": { get: { responses: {} } } };
    for (const [document, options] of [
      [spec(), {}],
      [spec({ "x-tagGroups": [{ name: "Shop", tags: ["Orders"] }] }), {}],
      [spec({ paths: untagged }), { generateMissingTags: true }],
      [spec(), { filterOperations: "tag:Users, !purge", showUnusedTags: true }],
    ]) {
      const o = { filterOperations: "", ...options };
      const full = await ProcessSpec(
        structuredClone(document),
        Boolean(o.generateMissingTags),
        "",
        "",
        "",
        "",
        o.filterOperations,
        Boolean(o.showUnusedTags),
      );
      assert.deepEqual(ids(parseSpecTags(structuredClone(document), options)), ids(full));
    }
  });

  it("generateMissingTags names a tag after the path, without its version or api", () => {
    const tagOf = (path, generateMissingTags = true) => {
      const paths = { [path]: { get: { responses: {} } } };
      const document = { openapi: "3.1.0", info: { title: "T", version: "1" }, paths };
      return parseSpecTags(document, { generateMissingTags }).tags[0].name;
    };
    for (const [path, name] of [
      ["/users/{id}", "users"],
      ["/v1/users/{id}", "users"],
      ["/api/v2.1/users", "users"],
      ["/v1beta1/users", "users"],
      ["/users/v1/list", "users"],
      ["/api-keys", "api-keys"],
      ["/v8engines/{id}", "v8engines"],
      ["/v1", "v1"],
      ["/v1/{account}/users", "v1"],
    ]) {
      assert.equal(tagOf(path), name, path);
      assert.equal(tagOf(path, "true"), name, path);
    }
    // A list of parts to skip as well, at the start of the path only
    for (const [list, path, name] of [
      ["rest, 3", "/rest/api/3/issue/{id}", "issue"],
      ["rest/api/3", "/rest/api/3/issue", "issue"],
      ["Rest 3", "/rest/3/issue", "issue"],
      ["rest", "/v1/users", "users"],
      ["rest", "/users/rest", "users"],
      ["rest", "/restaurants", "restaurants"],
      ["rest", "/rest/{id}", "rest"],
    ]) {
      assert.equal(tagOf(path, list), name, `${list}: ${path}`);
    }
    for (const off of [false, "false", "", null]) {
      assert.equal(tagOf("/users", off), "General", String(off));
    }
  });

  it("gives the tags as a tree with every level, with and without operations of their own", async () => {
    // A name in parentheses has no page of its own
    const tree = (nodes) =>
      nodes.map(({ label, tag, children }) => {
        const name = tag ? label : `(${label})`;
        return children.length > 0 ? [name, tree(children)] : name;
      });
    const nested = await ProcessSpec({
      openapi: "3.2.0",
      info: { title: "T", version: "1" },
      tags: [
        { name: "Refunds", parent: "Returns" },
        { name: "Returns", parent: "Sales" },
        { name: "Sales" },
        { name: "Orders", parent: "Sales" },
        { name: "Lines", parent: "Orders" },
        { name: "Below hidden", parent: "Hidden" },
        { name: "Hidden", parent: "Sales", "x-internal": true },
        { name: "Other" },
      ],
      paths: {
        "/refunds": { get: op(["Refunds"], "a") },
        "/lines": { get: op(["Lines"], "b") },
        "/orders": { get: op(["Orders"], "c") },
        "/other": { get: op(["Other"], "d") },
        "/below": { get: op(["Below hidden"], "e") },
      },
    });
    assert.deepEqual(tree(tagTree(nested)), [
      ["(Sales)", [["(Returns)", ["Refunds"]], ["Orders", ["Lines"]], "Below hidden"]],
      "Other",
    ]);

    // Tag groups: one level, also when a group has the name of its tag or shares a tag
    const grouped = await ProcessSpec(
      spec({
        "x-tagGroups": [
          { name: "Users", tags: ["Users", "Orders"] },
          { name: "Shop", tags: ["Orders"] },
        ],
      }),
    );
    assert.deepEqual(tree(tagTree(grouped)), [
      ["(Users)", ["Users", "Orders"]],
      ["(Shop)", ["Orders"]],
    ]);
    assert.deepEqual(tree(tagTree(await ProcessSpec(spec()))), ["Users", "Orders"]);
  });
});
