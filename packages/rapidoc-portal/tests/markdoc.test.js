import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Markdoc from "@markdoc/markdoc";
import { portalMarkdocConfig } from "../src/markdoc/astro-config.js";
import { fieldValues } from "../src/components/field-values.js";
import { findOperation } from "../src/markdoc/operation.js";

const DEMO_GUIDES_DIR = path.join(
  process.env.RAPIDOC_DEMO_PORTAL_DIR ??
    fileURLToPath(new URL("./fixtures/petstore", import.meta.url)),
  "docs/guides",
);

/** What the build reports for a Markdoc source: the validation errors of the portal's tags. */
function problems(source) {
  const { nodes, tags } = portalMarkdocConfig();
  return Markdoc.validate(Markdoc.parse(source), { nodes, tags }).map((e) => e.error.message);
}

describe("the portal's Markdoc tags (src/markdoc/astro-config.js)", () => {
  it("accepts the guides of the Petstore fixture", () => {
    for (const name of ["book-a-checkup.mdoc", "care-plans.mdoc", "order-a-pet.mdoc"]) {
      const source = fs.readFileSync(path.join(DEMO_GUIDES_DIR, name), "utf8");
      assert.deepEqual(problems(source.replace(/^---\n[\s\S]*?\n---\n/, "")), [], name);
    }
  });

  it("api-operation takes `api-id`, and the operation's id or its path", () => {
    const operation = (attrs) => problems(`{% api-operation ${attrs} /%}`);
    assert.deepEqual(operation('api-id="orders" operation-id="createOrder"'), []);
    assert.deepEqual(operation('api-id="orders" path="/orders"'), []);
    assert.deepEqual(
      operation('api-id="orders" version="v1" path="/s" method="post" title="T" collapsed=true'),
      [],
    );
    assert.match(operation('api-id="orders"').join(), /set `operation-id`, or `path`/);
    assert.match(
      operation('api-id="orders" operation-id="createOrder" path="/orders"').join(),
      /not both/,
    );
    const old = operation('api="orders" path="/orders"');
    assert.ok(old.includes("api-operation: `api` is now `api-id`"), old.join("; "));
  });

  it("workflow takes `arazzo-id` and `workflow-id`; an old name gives the new one", () => {
    const workflow = (attrs) => problems(`{% workflow ${attrs} /%}`);
    assert.deepEqual(workflow('arazzo-id="ship" workflow-id="track" view="compact"'), []);
    assert.deepEqual(workflow('arazzo-id="ship" show-info=false show-view-picker=true'), []);
    assert.ok(workflow('arazzo-id="ship" view="tiny"').some((p) => p.includes("view")));
    const old = workflow('document="ship" id="track" showInfo=false viewPicker=true');
    for (const [name, now] of [
      ["document", "arazzo-id"],
      ["id", "workflow-id"],
      ["showInfo", "show-info"],
      ["viewPicker", "show-view-picker"],
    ]) {
      assert.ok(old.includes(`workflow: \`${name}\` is now \`${now}\``), old.join("; "));
    }
  });

  it("field takes a name, and a default of any plain type", () => {
    const field = (attrs) =>
      problems(`{% fields title="T" %}\n{% field ${attrs} /%}\n{% /fields %}`);
    assert.deepEqual(field('name="a" type="string" required=true values="ALLOWED:x,y"'), []);
    assert.equal(field('name="a" allowed="x, y"').length, 1);
    for (const value of ['"x"', "3", "false"]) {
      assert.deepEqual(field(`name="a" default=${value}`), [], value);
    }
    assert.ok(field('type="string"').includes("Missing required attribute: 'name'"));
  });

  it("tab takes `label`, required; `name` is unknown", () => {
    assert.deepEqual(problems('{% tabs %}{% tab label="npm" %}x{% /tab %}{% /tabs %}'), []);
    const old = problems('{% tabs %}{% tab name="npm" %}x{% /tab %}{% /tabs %}');
    assert.ok(old.includes("Invalid attribute: 'name'"), old.join("; "));
    assert.ok(old.includes("Missing required attribute: 'label'"), old.join("; "));
  });

  it("card-grid takes 1 to 4 columns, default 3", () => {
    const { tags } = portalMarkdocConfig();
    assert.equal(tags["card-grid"].attributes.columns.default, 3);
    assert.deepEqual(problems("{% card-grid columns=2 %}{% /card-grid %}"), []);
    assert.deepEqual(problems("{% card-grid %}{% /card-grid %}"), []);
    assert.equal(problems("{% card-grid columns=7 %}{% /card-grid %}").length, 1);
  });

  it("accepts the process=false fence annotation (shows tags without checking them)", () => {
    assert.deepEqual(problems("```md {% process=false %}\n{% not-a-tag x=1 %}\n```\n"), []);
  });
});

describe("findOperation (src/markdoc/operation.js)", () => {
  it("finds an operation in a spec and in a parsed model", () => {
    const spec = {
      paths: { "/orders": { parameters: [], post: { operationId: "createOrder" } } },
    };
    const model = {
      tags: [{ paths: [{ method: "post", path: "/orders", operationId: "createOrder" }] }],
    };
    for (const source of [spec, model]) {
      assert.deepEqual(findOperation(source, "createOrder"), { method: "post", path: "/orders" });
      assert.equal(findOperation(source, "nope"), undefined);
    }
    assert.equal(findOperation(null, "createOrder"), undefined);
  });

  it("finds a webhook, and an operation of a path item that is a $ref", () => {
    const spec = {
      paths: { "/ref": { $ref: "#/components/pathItems/a~1b" }, "/file": { $ref: "x.yaml" } },
      webhooks: { orderPaid: { post: { operationId: "hook" } } },
      components: { pathItems: { "a/b": { get: { operationId: "ref" } } } },
    };
    assert.deepEqual(findOperation(spec, "ref"), { method: "get", path: "/ref" });
    assert.deepEqual(findOperation(spec, "hook"), { method: "post", path: "orderPaid" });
    assert.equal(findOperation(spec, "nope"), undefined);
  });
});

describe("fieldValues (src/components/field-values.js)", () => {
  it("takes the text before the first colon as the label, as typed", () => {
    const read = (text) => Object.values(fieldValues(text));
    assert.deepEqual(read("ALLOWED:paid, sent"), ["ALLOWED", ["paid", "sent"]]);
    assert.deepEqual(read("Example: 10:30"), ["Example", ["10:30"]]);
    assert.deepEqual(read("paid,sent"), ["", ["paid", "sent"]]);
    assert.deepEqual(read(":10:30,11:00"), ["", ["10:30", "11:00"]]);
    assert.deepEqual(read(undefined), ["", []]);
  });
});
