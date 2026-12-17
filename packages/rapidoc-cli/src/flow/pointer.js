/*
 * Local JSON pointers in an OpenAPI document, for the response checks (checks.js) and request filling
 * (fill.js): the specs flow run loads keep their in-file `$ref`s.
 */

export const escapePointer = (key) => String(key).replace(/~/g, "~0").replace(/\//g, "~1");
const unescapePointer = (key) => key.replace(/~1/g, "/").replace(/~0/g, "~");

/** The node at a local JSON pointer (`#/components/schemas/Pet`), or undefined. */
export function at(doc, ref) {
  let node = doc;
  for (const key of ref.replace(/^#/, "").split("/").slice(1)) {
    if (node === null || typeof node !== "object") return undefined;
    node = node[unescapePointer(decodeURIComponent(key))];
  }
  return node;
}

/**
 * A node with its local `$ref`s followed, and the pointer where it was found.
 * @returns {{ node: any, pointer: string }}
 */
export function follow(doc, node, pointer = "") {
  for (let hops = 0; hops < 20 && typeof node?.$ref === "string"; hops++) {
    if (!node.$ref.startsWith("#")) break;
    pointer = node.$ref.slice(1);
    node = at(doc, node.$ref);
  }
  return { node, pointer };
}

/** The operation object of a path and method, `$ref`s followed, and its pointer. */
export function findOperation(doc, method, path) {
  const pointer = `/paths/${escapePointer(path)}/${String(method).toLowerCase()}`;
  const item = follow(doc, doc?.paths?.[path]).node;
  return { node: item?.[String(method).toLowerCase()], item, pointer };
}
