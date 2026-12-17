import { findOperation, follow } from "./pointer.js";

/*
 * Request filling (--fill-requests): a step that leaves out a required parameter or a required
 * request body gets one from the OpenAPI document: its example, else a value built from its schema
 * (default, const, the first enum value, a value of its type and format, an object of its required
 * properties). Done on the compiled manifest before the run, so the runtime sends the values like
 * any other, and each step lists what it got (`filled`). Values are fixed, never random, so a run
 * repeats.
 */

const MAX_DEPTH = 8;
const SKIPPED_HEADERS = new Set(["accept", "content-type", "authorization"]);

const STRING_FORMATS = {
  "date-time": "2024-01-01T00:00:00Z",
  date: "2024-01-01",
  time: "00:00:00Z",
  email: "user@example.com",
  uuid: "00000000-0000-4000-8000-000000000000",
  uri: "https://example.com",
  url: "https://example.com",
  hostname: "example.com",
  ipv4: "192.0.2.1",
  ipv6: "2001:db8::1",
  byte: "c3RyaW5n",
};

/** The first of an `examples` map (OpenAPI 3) or array (JSON Schema), its `value` for a map. */
function firstExample(doc, examples) {
  if (Array.isArray(examples)) return examples.length ? { value: examples[0] } : undefined;
  if (!examples || typeof examples !== "object") return undefined;
  for (const raw of Object.values(examples)) {
    const example = follow(doc, raw).node;
    if (example && example.value !== undefined) return { value: example.value };
  }
  return undefined;
}

function typeOf(schema) {
  const type = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;
  if (type) return type;
  if (schema.properties) return "object";
  if (schema.items) return "array";
  return undefined;
}

/** A value for a schema: its example, default, const or first enum value, else one of its type. */
export function sampleOf(doc, raw, depth = 0) {
  const schema = follow(doc, raw).node;
  if (!schema || typeof schema !== "object" || depth > MAX_DEPTH) return null;
  if (schema.example !== undefined) return schema.example;
  const example = firstExample(doc, schema.examples);
  if (example) return example.value;
  if (schema.default !== undefined) return schema.default;
  if (schema.const !== undefined) return schema.const;
  if (Array.isArray(schema.enum) && schema.enum.length) return schema.enum[0];
  if (Array.isArray(schema.allOf)) {
    const parts = schema.allOf.map((s) => sampleOf(doc, s, depth + 1));
    if (parts.every((p) => p && typeof p === "object" && !Array.isArray(p)))
      return Object.assign({}, ...parts, sampleObject(doc, schema, depth));
  }
  for (const key of ["oneOf", "anyOf"])
    if (Array.isArray(schema[key]) && schema[key].length)
      return sampleOf(doc, schema[key][0], depth + 1);
  switch (typeOf(schema)) {
    case "string": {
      const text = STRING_FORMATS[schema.format] ?? "string";
      return text.length < (schema.minLength || 0) ? text.padEnd(schema.minLength, "x") : text;
    }
    case "integer":
    case "number": {
      const low = typeof schema.minimum === "number" ? schema.minimum : 1;
      return typeof schema.exclusiveMinimum === "number" ? schema.exclusiveMinimum + 1 : low;
    }
    case "boolean":
      return true;
    case "array": {
      const item = sampleOf(doc, schema.items, depth + 1);
      return Array.from({ length: Math.max(schema.minItems || 1, 1) }, () => item);
    }
    case "object":
      return sampleObject(doc, schema, depth);
    default:
      return null;
  }
}

/** An object of a schema's required properties. */
function sampleObject(doc, schema, depth) {
  const out = {};
  for (const name of Array.isArray(schema.required) ? schema.required : []) {
    const prop = schema.properties?.[name];
    out[name] = prop ? sampleOf(doc, prop, depth + 1) : "string";
  }
  return out;
}

/** A parameter's value: its example, else its schema's (Swagger 2.0: the parameter is the schema). */
function parameterValue(doc, p) {
  if (p.example !== undefined) return p.example;
  const example = firstExample(doc, p.examples);
  if (example) return example.value;
  if (p.schema) return sampleOf(doc, p.schema);
  const content = p.content && Object.values(p.content)[0];
  if (content) return content.example ?? sampleOf(doc, content.schema);
  return sampleOf(doc, p);
}

/** The body for a required request body: the media type's example, else its schema's. */
function bodyFor(doc, op) {
  const body = follow(doc, op.requestBody).node;
  if (body?.required === true && body.content && typeof body.content === "object") {
    const types = Object.keys(body.content);
    const contentType =
      types.find((t) => t === "application/json") || types.find((t) => /json/.test(t)) || types[0];
    if (!contentType) return null;
    const media = body.content[contentType] || {};
    const example =
      media.example !== undefined ? { value: media.example } : firstExample(doc, media.examples);
    return { contentType, payload: example ? example.value : sampleOf(doc, media.schema) };
  }
  return null;
}

/**
 * Fills in what the steps of a compiled manifest leave out. Changes the manifest in place.
 * @param {object} manifest from buildMcpManifest()
 * @param {{ name: string, spec: object }[]} sources the OpenAPI documents, by source name
 */
export function fillRequests(manifest, sources) {
  const docs = new Map(sources.map((s) => [s.name, s.spec]));
  for (const workflow of Object.values(manifest.workflows || {})) {
    for (const step of workflow.steps || []) {
      const operation = step.operation;
      const doc = operation?.source && operation.path ? docs.get(operation.source) : undefined;
      if (!doc) continue;
      const { node: op, item } = findOperation(doc, operation.method, operation.path);
      if (!op) continue;
      const filled = [];
      const given = new Set((step.parameters || []).map((p) => `${p.in} ${p.name}`));
      const params = new Map();
      for (const raw of [...(item?.parameters || []), ...(op.parameters || [])]) {
        const p = follow(doc, raw).node;
        if (p?.name && p.in) params.set(`${p.in} ${p.name}`, p);
      }
      for (const [key, p] of params) {
        if (p.in === "body") {
          if (p.required === true && !step.requestBody) {
            const contentType = (op.consumes || doc.consumes || ["application/json"])[0];
            step.requestBody = { contentType, payload: sampleOf(doc, p.schema) };
            operation.params.push({ name: "body", in: "body", contentType });
            filled.push("body");
          }
          continue;
        }
        if (!["path", "query", "header", "cookie"].includes(p.in)) continue;
        if (p.in === "header" && SKIPPED_HEADERS.has(p.name.toLowerCase())) continue;
        if (given.has(key) || (p.required !== true && p.in !== "path")) continue;
        step.parameters.push({ name: p.name, in: p.in, value: parameterValue(doc, p) });
        if (!operation.params.some((q) => q.name === p.name && q.in === p.in))
          operation.params.push({ name: p.name, in: p.in });
        filled.push(`${p.in} ${p.name}`);
      }
      if (!step.requestBody) {
        const body = bodyFor(doc, op);
        if (body) {
          step.requestBody = body;
          operation.params.push({ name: "body", in: "body", contentType: body.contentType });
          filled.push("body");
        }
      }
      if (filled.length) step.filled = filled;
    }
  }
}
