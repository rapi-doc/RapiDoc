import { it } from "node:test";
import assert from "node:assert/strict";
import { buildDocDefinition } from "../src/core/index.js";

/* Schemas in the table style. */

const item = { type: "object", properties: { sku: { type: "string" } } };
const choice = { oneOf: [item, { type: "string" }] };

/** The tables of a response's schema: the ones whose header row has Name, Type and Description. */
function schemaTables(schema, options = {}) {
  const content = { "application/json": { schema } };
  const definition = buildDocDefinition(
    {
      openapi: "3.1.0",
      info: { title: "T", version: "1" },
      paths: { "/a": { get: { responses: { 200: { description: "ok", content } } } } },
    },
    { schemaStyle: "table", includeInfo: false, includeToc: false, ...options },
  );
  const tables = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.table?.headerRows) tables.push(node.table);
    Object.values(node).forEach(walk);
  };
  walk(definition.content);
  return tables;
}

it("a schema table is as wide as the page", () => {
  const [table] = schemaTables(item);
  assert.deepEqual(table.widths, ["auto", "auto", "*"]);
});

it("only an array of objects has a row that says what the rows describe", () => {
  assert.doesNotMatch(JSON.stringify(schemaTables(item)), /BELOW|Array of object/);
  const array = JSON.stringify(schemaTables({ type: "array", items: item }));
  assert.match(array, /"Array of object"/);
});

it("a choice has its label, in the language of the PDF", () => {
  const schema = {
    type: "object",
    properties: {
      pay: choice,
      any: { anyOf: choice.oneOf },
      list: { type: "array", items: choice },
    },
  };
  const english = JSON.stringify(schemaTables(schema));
  assert.match(english, /"ONE OF"/);
  assert.match(english, /"ANY OF"/);
  assert.match(english, /"array of ONE OF"/);
  assert.doesNotMatch(english, /"oneOf"|"anyOf"/);
  assert.match(JSON.stringify(schemaTables(schema, { language: "de" })), /"GENAU EINES VON"/);
});
