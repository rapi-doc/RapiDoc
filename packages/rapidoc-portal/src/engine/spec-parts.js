/**
 * The part of a spec that one page of the API reference needs (`apis[].splitByTag`): the operations of
 * its tag, with everything they refer to. Every other operation is there by name only, marked
 * `x-partial`, so the page still has the whole API's tags, links, ids and counts, and <rapi-doc> knows
 * which of its links go to another page.
 */

/** What `x-partial` operations keep: what names, places, filters and sorts them. */
const LISTED_FIELDS = ["tags", "summary", "operationId", "deprecated", "x-badges"];
const HIDING_FIELDS = ["x-internal", "x-hidden"];
const METHODS = new Set(
  ["get", "put", "post", "delete", "patch", "head", "options", "trace", "query"], // spec-parser.js
);
/** Containers whose entries are copied one by one, when something refers to them. */
const SHARED_IN_SWAGGER_2 = ["definitions", "parameters", "responses"];

const isObject = (value) => Boolean(value) && typeof value === "object";
const pick = (from, keys) =>
  Object.fromEntries(keys.filter((key) => from[key] !== undefined).map((key) => [key, from[key]]));

/** `method path` of an operation, as `partOf` takes them. */
export const operationKey = ({ method, path, isWebhook }) =>
  `${isWebhook ? "webhook " : ""}${method.toLowerCase()} ${path}`;

/**
 * Prepares a spec for `partOf`. Throws, with the reason, when a part of it could be incomplete.
 *
 * @param {object} spec - An OpenAPI document as it is in its file, with its `$ref`s. Not changed.
 * @returns {{ partOf: (operations: Set<string>) => object }}
 */
export function createSpecSplitter(spec) {
  const sharedNames = spec.swagger ? SHARED_IN_SWAGGER_2 : [];
  const referencesOf = new Map(); // object -> the units it refers to

  /** The unit a `$ref` is in, as a path of keys: what has to be copied for it. */
  function unitOf(ref) {
    if (!ref.startsWith("#/"))
      throw new Error(ref.startsWith("#") ? `it uses the anchor ${ref}` : "it is in several files");
    let keys;
    try {
      keys = ref.slice(2).split("/").map(decodeURIComponent);
    } catch {
      throw new Error(`it has a $ref that cannot be read: ${ref}`);
    }
    keys = keys.map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"));
    const [top] = keys;
    const depth =
      top === "components" ? 3 : [...sharedNames, "paths", "webhooks"].includes(top) ? 2 : 0;
    if (depth === 0) return null; // on every page
    if (keys.length < depth) throw new Error(`it has a $ref to all of ${ref}`);
    return keys.slice(0, depth);
  }

  function collectReferences(root) {
    if (!isObject(root)) return [];
    if (!referencesOf.has(root)) {
      const units = new Map();
      const add = (ref) => {
        const unit = unitOf(ref);
        if (unit) units.set(unit.join("\n"), unit);
      };
      const pending = [root];
      while (pending.length > 0) {
        const node = pending.pop();
        if (typeof node.$ref === "string") add(node.$ref);
        if (isObject(node.discriminator?.mapping)) {
          for (const target of Object.values(node.discriminator.mapping)) {
            if (typeof target !== "string") continue;
            if (target.startsWith("#/")) add(target);
            else if (spec.components?.schemas?.[target]) add(`#/components/schemas/${target}`);
          }
        }
        for (const child of Object.values(node)) if (isObject(child)) pending.push(child);
      }
      referencesOf.set(root, [...units.values()]);
    }
    return referencesOf.get(root);
  }

  const listed = (operation) => ({
    ...pick(operation, [...LISTED_FIELDS, ...HIDING_FIELDS]),
    // Names the operation when it has no summary
    ...(!operation.summary && pick(operation, ["description"])),
    "x-partial": true,
  });

  // On every page: all but the containers that are copied by entry
  const everywhere = Object.fromEntries(
    Object.entries(spec).filter(
      ([key]) => !["paths", "webhooks", "components", ...sharedNames].includes(key),
    ),
  );

  function pathItemFor(name, item, isWebhook, operations) {
    if (!isObject(item) || item.$ref) return item;
    const wants = (method) => operations.has(operationKey({ method, path: name, isWebhook }));
    const isOperation = ([key, value]) => METHODS.has(key) && isObject(value);
    const methods = [
      ...Object.entries(item).filter(isOperation),
      ...Object.entries(item.additionalOperations || {}),
    ];
    if (methods.length > 0 && methods.every(([method]) => wants(method))) return item;
    const cut = (entries) =>
      entries.map(([method, operation]) => [
        method,
        wants(method) || !isObject(operation) ? operation : listed(operation),
      ]);
    const hasOwn = methods.some(([method]) => wants(method));
    const rest = Object.entries(item).filter(
      ([key, value]) => !isOperation([key, value]) && key !== "additionalOperations",
    );
    return {
      ...Object.fromEntries(hasOwn ? rest : rest.filter(([key]) => HIDING_FIELDS.includes(key))),
      ...Object.fromEntries(cut(Object.entries(item).filter(isOperation))),
      ...(item.additionalOperations && {
        additionalOperations: Object.fromEntries(cut(Object.entries(item.additionalOperations))),
      }),
    };
  }

  /**
   * @param {Set<string>} operations - `operationKey` of each operation to have in full
   * @returns {object} An OpenAPI document. Shares objects with the spec: do not change it.
   */
  function partOf(operations) {
    const part = { ...everywhere };
    const copied = new Set(); // units, as "components\nschemas\nPet"
    const pending = [];
    const include = (value) => {
      for (const unit of collectReferences(value)) {
        const id = unit.join("\n");
        if (copied.has(id)) continue;
        copied.add(id);
        pending.push(unit.reduce((node, key) => node?.[key], spec));
      }
    };

    include(everywhere);
    for (const container of ["paths", "webhooks"]) {
      if (!isObject(spec[container])) continue;
      const isWebhook = container === "webhooks";
      part[container] = Object.fromEntries(
        Object.entries(spec[container]).map(([name, item]) => [
          name,
          pathItemFor(name, item, isWebhook, operations),
        ]),
      );
      Object.values(part[container]).forEach(include);
    }
    include(spec.components?.securitySchemes);
    while (pending.length > 0) include(pending.pop());

    // A $ref into another operation: that path in full
    for (const container of ["paths", "webhooks"]) {
      for (const name of Object.keys(part[container] || {})) {
        if (copied.has(`${container}\n${name}`)) part[container][name] = spec[container][name];
      }
    }
    const entriesOf = (container, id) =>
      Object.fromEntries(
        Object.entries(container).filter(([name]) => copied.has(`${id}\n${name}`)),
      );
    // In the spec's own order
    for (const name of sharedNames) {
      if (isObject(spec[name])) part[name] = entriesOf(spec[name], name);
    }
    if (isObject(spec.components)) {
      part.components = {};
      for (const [type, entries] of Object.entries(spec.components)) {
        const isKept = type === "securitySchemes" || type.startsWith("x-") || !isObject(entries);
        const own = isKept ? entries : entriesOf(entries, `components\n${type}`);
        if (isKept || Object.keys(own).length > 0) part.components[type] = own;
      }
    }
    return part;
  }

  return { partOf };
}
