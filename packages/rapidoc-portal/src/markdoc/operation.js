/**
 * The `filter-operations` term that makes <rapi-doc-mini> show exactly one operation: its method and
 * path, e.g. `POST /shipments`.
 *
 * @param {string} method - HTTP method, any case
 * @param {string} path - OpenAPI path, e.g. /shipments/{trackingNumber}
 */
export function operationFilter(method, path) {
  return `${method.toUpperCase()} ${path}`;
}

const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

/** What a `$ref` in the same file, such as `#/components/pathItems/Order`, points to. */
function resolveLocal(spec, ref) {
  if (!ref.startsWith("#/")) return undefined;
  return ref
    .slice(2)
    .split("/")
    .map((key) => decodeURIComponent(key).replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce((value, key) => value?.[key], spec);
}

/**
 * The method and path of the operation with an `operationId`, or undefined.
 *
 * @param {object} spec - An OpenAPI document, or the parsed model of `loadVersionSpec` (engine/api-routes.js)
 * @param {string} operationId
 * @returns {{ method: string, path: string } | undefined}
 */
export function findOperation(spec, operationId) {
  const parsed = (spec?.tags ?? [])
    .flatMap((tag) => tag.paths ?? [])
    .find((operation) => operation.operationId === operationId);
  if (parsed) return { method: parsed.method, path: parsed.path };
  // A webhook's path is its name, as in the parsed model
  for (const items of [spec?.paths, spec?.webhooks]) {
    for (const [path, value] of Object.entries(items ?? {})) {
      const item = value?.$ref ? resolveLocal(spec, value.$ref) : value;
      const method = METHODS.find((name) => item?.[name]?.operationId === operationId);
      if (method) return { method, path };
    }
  }
  return undefined;
}
