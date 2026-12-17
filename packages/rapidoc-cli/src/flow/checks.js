import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { at, escapePointer, follow, findOperation } from "./pointer.js";

/*
 * The response checks of `rapidoc flow run`, run on every response of a step that calls an OpenAPI
 * operation, after its success criteria (the runtime's checkResponse hook):
 *
 *   STATUS_CODE_CHECK      the status is one the operation documents (exactly, as 2XX, or default)
 *   CONTENT_TYPE_CHECK     a body's content type is one documented for that status
 *   RESPONSE_HEADER_CHECK  the headers documented as required for that status are there
 *   SCHEMA_CHECK           a JSON body matches the schema documented for that status and type
 *
 * Each has a severity (--severity): error fails the step, warn is reported, off doesn't run it. A
 * check with nothing to compare against (no schema, no body, an x-operation step) isn't reported.
 * Schemas are validated with Ajv (JSON Schema 2020-12): OpenAPI 3.0 and Swagger 2.0 schemas are
 * first brought to it (nullable, boolean exclusiveMinimum). Unless --allow-additional-properties, an
 * object schema with properties rejects fields it doesn't describe, as Redocly Respect does.
 */

/** Formats OpenAPI adds to JSON Schema's: accepted, not checked. */
const OPENAPI_FORMATS = ["int32", "int64", "float", "double", "byte", "binary", "password"];
const MAX_ERRORS = 3;
const METHODS = new Set(["get", "put", "post", "delete", "options", "head", "patch", "trace"]);

const mediaType = (value) =>
  String(value || "")
    .split(";")[0]
    .trim()
    .toLowerCase();

function headerValue(headers, name) {
  const key = Object.keys(headers || {}).find((h) => h.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : headers[key];
}

/** A documented media type (`application/json`, `application/*`, `*\/*`) matching one received. */
function typeMatches(pattern, actual) {
  const p = mediaType(pattern);
  if (p === "*/*" || p === actual) return true;
  return p.endsWith("/*") && actual.startsWith(p.slice(0, -1));
}

const hasBody = (body) => body !== undefined && body !== null && body !== "";
const isJsonType = (type) => type === "" || /[/+]json$/.test(type);

/** Where a schema applies on top of the one around it: its fields count for that one. */
const BRANCHES = ["allOf", "anyOf", "oneOf"];
const CONDITIONS = ["not", "if", "then", "else"];

/**
 * Brings a document's schemas to JSON Schema 2020-12, in place on a copy: `nullable` (3.0) and
 * `x-nullable` (Swagger) to a "null" type, boolean `exclusiveMinimum`/`exclusiveMaximum` to numbers.
 *
 * Unless additional properties are allowed, an object schema that describes properties rejects
 * fields it doesn't describe: `unevaluatedProperties: false` goes where a schema is used for a value
 * (the response body, a property, an array's items), beside its `$ref` when it has one, and never on
 * a branch of allOf / anyOf / oneOf / if or on the schema a `$ref` points to. So the fields of every
 * branch count, and a schema closed as a response body can still be a branch of another.
 */
function prepareDocument(doc, { allowAdditionalProperties, legacy }) {
  const copy = structuredClone(doc);

  /** Whether a schema, its `$ref` followed, describes properties, itself or in a branch. */
  const describes = (node, seen = new Set()) => {
    const target = follow(copy, node, "").node;
    if (!target || typeof target !== "object" || seen.has(target)) return false;
    seen.add(target);
    if (target.properties || target.patternProperties) return true;
    return [...BRANCHES.flatMap((key) => target[key] || []), target.then, target.else].some(
      (branch) => describes(branch, seen),
    );
  };

  const done = new Set();
  /** @param {boolean} used whether the schema is used for a value (see above) */
  const schema = (node, used = true) => {
    if (!node || typeof node !== "object" || Array.isArray(node)) return;
    const open =
      node.additionalProperties !== undefined || node.unevaluatedProperties !== undefined;
    if (used && !allowAdditionalProperties && !open && describes(node))
      node.unevaluatedProperties = false;
    if (done.has(node)) return;
    done.add(node);
    if (typeof node.$ref === "string") {
      schema(follow(copy, node, "").node, false);
      if (!legacy) return;
    }
    if (legacy) {
      if (node.nullable === true || node["x-nullable"] === true) {
        if (typeof node.type === "string") node.type = [node.type, "null"];
        if (Array.isArray(node.enum) && !node.enum.includes(null)) node.enum.push(null);
      }
      for (const [flag, bound] of [
        ["exclusiveMinimum", "minimum"],
        ["exclusiveMaximum", "maximum"],
      ]) {
        if (node[flag] === true && typeof node[bound] === "number") {
          node[flag] = node[bound];
          delete node[bound];
        } else if (node[flag] === false) delete node[flag];
      }
    }
    for (const key of ["properties", "patternProperties"])
      for (const sub of Object.values(node[key] || {})) schema(sub);
    for (const key of ["$defs", "definitions"])
      for (const sub of Object.values(node[key] || {})) schema(sub, false);
    for (const sub of Array.isArray(node.prefixItems) ? node.prefixItems : []) schema(sub);
    for (const key of BRANCHES)
      for (const sub of Array.isArray(node[key]) ? node[key] : []) schema(sub, false);
    for (const key of ["items", "additionalProperties", "contains"])
      if (node[key] && typeof node[key] === "object") schema(node[key]);
    for (const key of CONDITIONS)
      if (node[key] && typeof node[key] === "object") schema(node[key], false);
  };
  return { copy, schema };
}

/** The value at a JSON pointer of the body (an Ajv instancePath), or undefined. */
function valueAt(body, pointer) {
  let node = body;
  for (const key of pointer.split("/").slice(1)) {
    if (node === null || typeof node !== "object") return undefined;
    node = node[key.replace(/~1/g, "/").replace(/~0/g, "~")];
  }
  return node;
}

/** A value found in a body, short: "abc" (quoted), 3, null, an object, an array of 2. */
function shortValue(value) {
  if (Array.isArray(value)) return `an array of ${value.length}`;
  if (value !== null && typeof value === "object") return "an object";
  const text = JSON.stringify(value);
  return text.length > 40 ? `${text.slice(0, 39)}…"` : text;
}

/**
 * Ajv's errors with what the body has: "/petId is \"abc\", expected integer; /status is \"lost\",
 * expected one of \"placed\", \"approved\"; /name is missing (required)".
 */
function describeErrors(errors, body) {
  const lines = (errors || []).map((e) => {
    const where = e.instancePath || "/";
    const value = valueAt(body, e.instancePath || "");
    switch (e.keyword) {
      case "unevaluatedProperties":
      case "additionalProperties": {
        const field = e.params.unevaluatedProperty ?? e.params.additionalProperty;
        return `${where} has a field "${field}" the schema doesn't describe`;
      }
      case "required":
        return `${e.instancePath}/${e.params.missingProperty} is missing (required)`;
      case "type":
        return `${where} is ${shortValue(value)}, expected ${[e.params.type].flat().join(" or ")}`;
      case "enum": {
        const allowed = e.params.allowedValues || [];
        const list = allowed
          .slice(0, 8)
          .map((v) => JSON.stringify(v))
          .join(", ");
        return `${where} is ${shortValue(value)}, expected one of ${list}${allowed.length > 8 ? ", …" : ""}`;
      }
      case "const":
        return `${where} is ${shortValue(value)}, expected ${JSON.stringify(e.params.allowedValue)}`;
      case "format":
        return `${where} is ${shortValue(value)}, expected format ${e.params.format}`;
      default:
        return `${where} is ${shortValue(value)}: ${e.message}`;
    }
  });
  const unique = [...new Set(lines)];
  const more = unique.length > MAX_ERRORS ? ` (and ${unique.length - MAX_ERRORS} more)` : "";
  return unique.slice(0, MAX_ERRORS).join("; ") + more;
}

/**
 * @param {object} options
 * @param {{ name: string, spec: object }[]} options.sources the OpenAPI documents, by source name
 * @param {Record<string, "error"|"warn"|"off">} [options.severity] by check name; error otherwise
 * @param {boolean} [options.allowAdditionalProperties]
 * @returns {(ctx: { operation: object, response: object }) => object[]} the runtime's checkResponse
 */
export function createResponseChecker({
  sources,
  severity = {},
  allowAdditionalProperties = false,
}) {
  const docs = new Map(sources.map((s) => [s.name, s.spec]));
  const prepared = new Map();
  const validators = new Map();

  const validatorFor = (sourceName, pointer) => {
    const key = `${sourceName}#${pointer}`;
    if (validators.has(key)) return validators.get(key);
    let state = prepared.get(sourceName);
    if (!state) {
      const doc = docs.get(sourceName);
      const legacy = !String(doc.openapi || "").startsWith("3.1");
      const { copy, schema } = prepareDocument(doc, { allowAdditionalProperties, legacy });
      const ajv = new Ajv2020({
        strict: false,
        allErrors: true,
        validateSchema: false,
        logger: false,
      });
      addFormats(ajv);
      for (const format of OPENAPI_FORMATS) ajv.addFormat(format, true);
      ajv.addSchema(copy, "openapi");
      state = { copy, schema, ajv };
      prepared.set(sourceName, state);
    }
    state.schema(at(state.copy, `#${pointer}`));
    const ref = pointer
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    let validate;
    try {
      validate = state.ajv.compile({ $ref: `openapi#${ref}` });
    } catch (err) {
      // A schema that can't be read (a $ref to nothing, a bad pattern): said, not passed over
      validate = { error: err.message };
    }
    validators.set(key, validate);
    return validate;
  };

  const level = (check) => severity[check] || "error";

  return function checkResponse({ operation, response }) {
    const doc = operation?.source && operation.path ? docs.get(operation.source) : undefined;
    if (!doc || !response) return [];
    const method = String(operation.method || "").toLowerCase();
    if (!METHODS.has(method)) return [];
    const found = findOperation(doc, method, operation.path);
    const op = follow(doc, found.node, found.pointer);
    if (!op.node?.responses) return [];
    const name = op.node.operationId || `${method.toUpperCase()} ${operation.path}`;
    const status = String(response.status);
    const results = [];
    const report = (check, passed, message) => {
      const sev = level(check);
      if (sev === "off") return;
      results.push({ check, passed, severity: sev, ...(!passed && { message }) });
    };

    const responses = op.node.responses;
    const documented = Object.keys(responses);
    const statusKey =
      documented.find((k) => k === status) ||
      documented.find((k) => k.toUpperCase() === `${status[0]}XX`) ||
      documented.find((k) => k === "default");
    report(
      "STATUS_CODE_CHECK",
      Boolean(statusKey),
      `expected a status ${name} documents (${documented.join(", ")}), got HTTP ${status}`,
    );
    if (!statusKey) return results;
    const respPointer = `${op.pointer}/responses/${escapePointer(statusKey)}`;
    const resp = follow(doc, responses[statusKey], respPointer);
    if (!resp.node || typeof resp.node !== "object") return results;

    // Required headers (OpenAPI 3; Swagger 2.0 has no required headers)
    const required = Object.entries(resp.node.headers || {})
      .filter(([, h]) => follow(doc, h, "").node?.required === true)
      .map(([header]) => header)
      .filter((header) => header.toLowerCase() !== "content-type");
    if (required.length) {
      const missing = required.filter((h) => headerValue(response.headers, h) === undefined);
      report(
        "RESPONSE_HEADER_CHECK",
        !missing.length,
        `expected the ${missing.join(", ")} header${missing.length > 1 ? "s" : ""} ${name} documents as required for HTTP ${status}, got none`,
      );
    }

    if (!hasBody(response.body)) return results;
    const actual = mediaType(headerValue(response.headers, "content-type"));
    let schemaPointer;
    if (resp.node.content && typeof resp.node.content === "object") {
      const types = Object.keys(resp.node.content);
      if (!types.length) return results;
      const match =
        types.find((t) => mediaType(t) === actual) || types.find((t) => typeMatches(t, actual));
      report(
        "CONTENT_TYPE_CHECK",
        Boolean(match),
        `expected ${types.join(" or ")} from ${name}, got ${actual || "no content type"}`,
      );
      if (!match || !resp.node.content[match]?.schema) return results;
      schemaPointer = `${resp.pointer}/content/${escapePointer(match)}/schema`;
    } else if (resp.node.schema) {
      const produces = op.node.produces || doc.produces;
      if (Array.isArray(produces) && produces.length) {
        report(
          "CONTENT_TYPE_CHECK",
          produces.some((t) => typeMatches(t, actual)),
          `expected ${produces.join(" or ")} from ${name}, got ${actual || "no content type"}`,
        );
      }
      schemaPointer = `${resp.pointer}/schema`;
    } else return results;

    // Only JSON bodies are checked against the schema
    if (!isJsonType(actual)) return results;
    const validate = validatorFor(operation.source, schemaPointer);
    if (validate.error) {
      const sev = level("SCHEMA_CHECK");
      if (sev !== "off")
        results.push({
          check: "SCHEMA_CHECK",
          passed: false,
          severity: "warn",
          message: `the schema ${name} documents for HTTP ${status} can't be read, so the body was not checked: ${validate.error}`,
        });
      return results;
    }
    const valid = validate(response.body);
    report(
      "SCHEMA_CHECK",
      valid,
      `the HTTP ${status} body of ${name} doesn't match its schema: ${describeErrors(validate.errors, response.body)}`,
    );
    return results;
  };
}
