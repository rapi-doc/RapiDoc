/* A small spec, and how to read the document that is made from it. */

const SPEC = {
  openapi: "3.1.0",
  info: {
    title: "Orders API",
    version: "2.4.0",
    summary: "Orders from any channel",
    description: "Start **here**.\n\n# Limits\n\n| Plan | Rate |\n| --- | --- |\n| Free | 60 |",
    contact: { name: "Orders team", email: "orders@example.com" },
    license: { name: "MIT License", identifier: "MIT" },
  },
  servers: [{ url: "https://api.example.com/v2", description: "Production" }],
  security: [{ api_key: [] }],
  paths: {
    "/orders": {
      get: {
        tags: ["orders"],
        summary: "List orders",
        description: "Newest first.",
        parameters: [{ name: "limit", in: "query", schema: { type: "integer" } }],
        responses: {
          200: {
            description: "A page of orders",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    lines: {
                      type: "array",
                      items: { type: "object", properties: { sku: { type: "string" } } },
                    },
                  },
                },
                example: { id: "ord_1" },
              },
            },
          },
          404: { description: "No such page" },
        },
      },
      delete: {
        tags: ["orders"],
        summary: "Delete orders",
        parameters: [{ name: "before", in: "query", schema: { type: "string" } }],
        responses: { 204: { description: "Deleted" } },
      },
    },
  },
  components: { securitySchemes: { api_key: { type: "apiKey", in: "header", name: "X-Key" } } },
};

/** A copy of the spec, to change. */
export const spec = () => structuredClone(SPEC);

/** Every node of a definition's content, depth first. */
export function nodesOf(node, found = []) {
  if (Array.isArray(node)) for (const item of node) nodesOf(item, found);
  else if (node && typeof node === "object") {
    found.push(node);
    for (const list of [node.stack, node.columns, node.table?.body, node.ul, node.ol]) {
      if (list) nodesOf(list, found);
    }
    if (node.toc) nodesOf(node.toc.title, found);
  }
  return found;
}

export const textOf = (node) =>
  Array.isArray(node.text)
    ? node.text.map((run) => (typeof run === "string" ? run : textOf(run))).join("")
    : String(node.text ?? "");
export const pagesOf = (pdf) => pdf.toString("latin1").match(/\/Type \/Page\b/g).length;
