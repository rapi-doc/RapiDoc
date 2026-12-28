/**
 * The request a Try dialog (try-style="dialog") edits: an operation's parameters and body as rows a
 * person ticks, fills and adds to, and the functions that turn those rows back into a request.
 * Headless (no Lit, no DOM), so it is unit tested on its own; <api-try-dialog> renders and sends it.
 *
 * A row: { id, name, value, enabled, spec, required, description, type, placeholder, enum, isArray,
 * isObject, itemType, style, explode, allowReserved, deprecated, isFile, file }.
 * `spec` rows come from the operation and keep their name; the rest are the person's own. `value` is
 * a string, or an array of strings for an array parameter. A draft's row lists always end with one
 * blank row, which becomes a row of its own as soon as it is typed in.
 */
import {
  generateExample,
  getSchemaFromParam,
  getTypeInfo,
  typeLabel,
  standardizeExample,
  normalizeExamples,
  getMergedProperties,
  getMergedRequired,
  isBinaryFileField,
} from "./schema-utils.js";
import { startsWithExample } from "./request-utils.js";
import { streamExamples } from "./response-utils.js";
import { textsOf } from "./language.js";

let nextRowId = 1;
const newId = () => `r${nextRowId++}`;

/** An empty row of the person's own (the last row of every list) */
export function blankRow() {
  return { id: newId(), name: "", value: "", enabled: false, spec: false };
}

const isBlank = (row) => !row.spec && !row.name && !hasValue(row.value);

export function hasValue(value) {
  return Array.isArray(value)
    ? value.length > 0
    : value !== undefined && value !== null && value !== "";
}

/** The rows with exactly one blank row at the end */
export function withTrailingBlank(rows = []) {
  const kept = rows.filter((row, i) => !isBlank(row) || i === rows.length - 1);
  return kept.length > 0 && isBlank(kept[kept.length - 1]) ? kept : [...kept, blankRow()];
}

/** Whether a row can be sent: it has a name, and a value or a file */
export function isSendable(row) {
  return Boolean(row?.name) && (hasValue(row.value) || Boolean(row.file));
}

/**
 * A row after the person typed in it. It is ticked once it can be sent (a name, and a value) and
 * unticked when it no longer can; the check mark is only for keeping a value without sending it.
 * A required row is always sent.
 */
export function editRow(row, change) {
  const next = { ...row, ...change };
  if ("value" in change || "name" in change || "file" in change) {
    next.enabled = Boolean(next.required) || isSendable(next);
  }
  return next;
}

/**
 * The values of an enum, with their descriptions: `enum` (or the items' `enum` for an array), else a
 * `oneOf`/`anyOf` of `const` values (each `title` or `description` as its description). Descriptions
 * also come from `x-enumDescriptions`, a map of value to text or a list in the enum's order.
 *
 * @returns {Array<{ value: string, description: string }>|null}
 */
export function enumOptions(schema) {
  if (!schema || typeof schema !== "object") return null;
  const target = schema.type === "array" || schema.items ? schema.items || schema : schema;
  const descriptions = target["x-enumDescriptions"] || schema["x-enumDescriptions"];
  const describe = (v, i) => {
    if (Array.isArray(descriptions)) return descriptions[i] ?? "";
    if (descriptions && typeof descriptions === "object") return descriptions[v] ?? "";
    return "";
  };
  if (Array.isArray(target.enum) && target.enum.length > 0) {
    return target.enum
      .filter((v) => v !== null)
      .map((v, i) => ({ value: String(v), description: String(describe(String(v), i) || "") }));
  }
  const variants = target.oneOf || target.anyOf;
  if (Array.isArray(variants) && variants.length > 0 && variants.every((v) => v && "const" in v)) {
    return variants
      .filter((v) => v.const !== null)
      .map((v) => ({ value: String(v.const), description: v.title || v.description || "" }));
  }
  return null;
}

/** The width an enum's chips need, in characters: each value plus its chip's padding and gap */
const CHIP_PADDING_CHARS = 4;
/** About one line of the value column (400px of 12px mono) */
export const CHIP_LINE_CHARS = 52;

/** Chips while every value fits on one line of the value column, a type-to-filter picker beyond that */
export function enumControl(options) {
  if (!options || options.length === 0) return "";
  const width = options.reduce((sum, o) => sum + o.value.length + CHIP_PADDING_CHARS, 0);
  return width <= CHIP_LINE_CHARS ? "chips" : "picker";
}

/**
 * The picker's list: values containing the filter (any case), chosen ones first, then the preferred
 * (the spec's default and examples), then the rest in spec order.
 */
export function filterEnumOptions(options = [], filter = "", chosen = [], preferred = []) {
  const f = String(filter).trim().toLowerCase();
  const rank = (o) => (chosen.includes(o.value) ? 0 : preferred.includes(o.value) ? 1 : 2);
  return options
    .map((o, i) => ({ o, i }))
    .filter(({ o }) => !f || o.value.toLowerCase().includes(f))
    .sort((a, b) => rank(a.o) - rank(b.o) || a.i - b.i)
    .map(({ o }) => o);
}

/** Values pasted as one string: "a, b; c" or one per line */
export function splitPastedValues(text) {
  return String(text)
    .split(/[,;\n]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * Values typed or pasted into a picker, added to what is chosen: a value matching an option (any
 * case) takes the option's spelling; any other value is kept as typed (sent, marked not in the spec).
 */
export function addEnumValues(chosen = [], values = [], options = []) {
  const next = [...chosen];
  for (const raw of values) {
    const match = options.find((o) => o.value.toLowerCase() === raw.toLowerCase());
    const value = match ? match.value : raw;
    if (value && !next.includes(value)) next.push(value);
  }
  return next;
}

function exampleOf(param, paramSchema, mimeTypeElem) {
  const singleExample = (ex) =>
    ex !== null && typeof ex === "object" && !Array.isArray(ex)
      ? { Example: { value: ex } }
      : standardizeExample(ex);
  const ex = normalizeExamples(
    standardizeExample(param.examples) ||
      singleExample(param.example) ||
      singleExample(mimeTypeElem?.example) ||
      standardizeExample(mimeTypeElem?.examples) ||
      standardizeExample(paramSchema.examples) ||
      standardizeExample(paramSchema.example),
    paramSchema.type,
  );
  return ex.exampleVal;
}

/** A row for one of the operation's parameters */
export function paramRow(param, { fillExamples = true } = {}) {
  const [schema, serializeStyle, mimeTypeElem] = getSchemaFromParam(param);
  const info = schema ? getTypeInfo(schema) : null;
  const types = String(info?.type || "").split("┃");
  const isArray = types.includes("array") && !types.includes("object");
  const isObject = types.includes("object");
  const options = enumOptions(schema);
  let value = isArray ? [] : "";
  if (info && startsWithExample(param, fillExamples)) {
    const example = exampleOf(param, info, mimeTypeElem);
    const fallback = info.default !== undefined && info.default !== "" ? info.default : "";
    const chosen = example !== undefined && example !== "" ? example : fallback;
    if (isArray) {
      value = Array.isArray(chosen)
        ? chosen.map(String)
        : hasValue(chosen)
          ? splitPastedValues(chosen)
          : [];
    } else if (hasValue(chosen)) {
      value = typeof chosen === "object" ? JSON.stringify(chosen) : String(chosen);
    }
  }
  const label = info ? typeLabel(info.baseType, info.format, info.type) : { label: "" };
  let style = param.style || serializeStyle || "form";
  if (param.in === "header" || param.in === "path")
    style = param.style || serializeStyle || "simple";
  const preferred = [info?.default, param.example, schema?.example]
    .flat()
    .filter((v) => v !== undefined && v !== null && v !== "")
    .map(String);
  return {
    id: newId(),
    name: param.name,
    in: param.in,
    value,
    enabled: Boolean(param.required) || hasValue(value),
    spec: true,
    required: Boolean(param.required),
    deprecated: Boolean(param.deprecated),
    description: param.description || schema?.description || "",
    type: isArray ? info?.arrayType || "array" : label.label || info?.type || "",
    placeholder: isArray ? "" : label.label || "",
    enum: options,
    enumControl: enumControl(options),
    preferred,
    isArray,
    isObject,
    itemType: isArray ? String(schema?.items?.type || "") : "",
    style,
    explode: typeof param.explode === "boolean" ? param.explode : style === "form",
    allowReserved: param.allowReserved === true,
  };
}

/** What a media type's body is edited as: text (an editor), form (rows) or binary (one file) */
export function bodyKind(mimeType = "") {
  if (mimeType.includes("form-urlencoded") || mimeType.includes("form-data")) return "form";
  if (/json|xml|text|yaml|jose|\*\/\*/.test(mimeType)) return "text";
  return "binary";
}

function formRows(schema, mimeType, fillExamples) {
  const props = getMergedProperties(schema);
  const required = getMergedRequired(schema) || [];
  return Object.entries(props).map(([name, propSchema]) => {
    const info = getTypeInfo(propSchema) || {};
    const isFile = mimeType.includes("form-data") && isBinaryFileField(propSchema);
    const types = String(info.type || "").split("┃");
    const example = startsWithExample(propSchema, fillExamples)
      ? (propSchema.example ?? propSchema.examples?.[0] ?? propSchema.default)
      : undefined;
    // A list of plain values is sent one by one; one of objects is a single value, its JSON
    const itemInfo = getTypeInfo(propSchema.items) || {};
    const isArray =
      types.includes("array") &&
      !types.includes("object") &&
      !/object|array/.test(String(itemInfo.type || "")) &&
      ![example].flat().some((v) => v !== null && typeof v === "object");
    return {
      id: newId(),
      name,
      value:
        isFile || example === undefined
          ? ""
          : isArray && Array.isArray(example)
            ? example.map(String)
            : typeof example === "object"
              ? JSON.stringify(example)
              : String(example),
      enabled: required.includes(name) || (!isFile && example !== undefined),
      spec: true,
      required: required.includes(name),
      description: propSchema.description || "",
      type: isFile ? "file" : info.type || "",
      placeholder: isFile ? "" : info.type || "",
      enum: enumOptions(propSchema),
      enumControl: enumControl(enumOptions(propSchema)),
      isArray,
      isObject: types.includes("object"),
      isFile,
    };
  });
}

/** The operation's media types with their examples, and the form rows of form bodies */
export function bodyTypes(
  requestBody,
  { readOnly = false, writeOnly = true, fillExamples = true } = {},
) {
  const content = requestBody?.content || {};
  return Object.keys(content).map((mimeType) => {
    const media = content[mimeType] || {};
    const schema = media.schema || media.itemSchema;
    const kind = bodyKind(mimeType);
    const isStream = Boolean(media.itemSchema) && !media.schema;
    const examples =
      kind === "text"
        ? (isStream
            ? streamExamples(mimeType, media, readOnly, writeOnly)
            : generateExample(
                schema,
                mimeType,
                standardizeExample(media.examples),
                media.example,
                readOnly,
                writeOnly,
                "text",
                false,
              )
          ).map((ex) => ({
            id: ex.exampleId,
            summary: ex.exampleSummary || ex.exampleId,
            number: ex.exampleNumber || 0,
            value:
              typeof ex.exampleValue === "string" ? ex.exampleValue : String(ex.exampleValue ?? ""),
          }))
        : [];
    return {
      mimeType,
      kind,
      examples,
      fields: kind === "form" ? withTrailingBlank(formRows(schema, mimeType, fillExamples)) : [],
      encoding: media.encoding || {},
    };
  });
}

/**
 * A new draft for an operation: its parameters and form fields as rows (examples filled in when
 * fillExamples, except where the spec has `x-fill-example: no`), the
 * first media type and its first example as the body.
 */
export function createDraft(op, { fillExamples = true, webhook = false } = {}) {
  const params = (op.parameters || []).filter((p) => p && p.name);
  const rows = (where) =>
    params.filter((p) => p.in === where).map((p) => paramRow(p, { fillExamples }));
  const types = bodyTypes(op.requestBody, { readOnly: webhook, writeOnly: !webhook, fillExamples });
  const first = types[0];
  return {
    pathParams: rows("path"),
    query: withTrailingBlank(rows("query")),
    headers: withTrailingBlank(rows("header")),
    bodyTypes: types,
    bodyType: first?.mimeType || "",
    bodyExample: first?.examples[0]?.id || "",
    bodyText: fillExamples ? first?.examples[0]?.value || "" : "",
    bodyFile: null,
    auth: "all",
    serverUrl: "",
  };
}

/** The draft's rows that will be sent: ticked, named, and holding a value */
export function rowsToSend(rows = []) {
  return rows.filter((r) => r.enabled && isSendable(r));
}

/** Names of required parameters and fields with no value, path parameters first */
export function missingRequired(draft) {
  const missing = [];
  for (const r of draft.pathParams || []) if (!hasValue(r.value)) missing.push(r.name);
  for (const r of [...(draft.query || []), ...(draft.headers || [])]) {
    if (r.required && !hasValue(r.value)) missing.push(r.name);
  }
  const body = (draft.bodyTypes || []).find((t) => t.mimeType === draft.bodyType);
  if (body?.kind === "form") {
    for (const r of body.fields)
      if (r.required && !hasValue(r.value) && !r.file) missing.push(r.name);
  }
  return missing;
}

/**
 * Whether a JSON body parses; the message says where it breaks. Never blocks sending: the dialog
 * shows it under the editor.
 */
export function checkJsonBody(text, texts = textsOf()) {
  if (!String(text).trim()) return { ok: true, message: "" };
  try {
    JSON.parse(text);
    return { ok: true, message: texts.validJson };
  } catch (err) {
    return {
      ok: false,
      message: String(err.message || texts.invalidJson).replace(/^JSON\.parse: /, ""),
    };
  }
}

/** The body text reformatted with two-space indents; unchanged when it isn't JSON */
export function formatJsonBody(text) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/**
 * Headers RapiDoc adds by itself, each with where it comes from: Content-Type (the body), Accept
 * (the responses) and the auth headers. A header row of the person's own with the same name
 * (any case) replaces one.
 */
export function automaticHeaders(
  { contentType = "", accept = "", apiKeys = [] } = {},
  texts = textsOf(),
) {
  const auto = [];
  if (contentType && !contentType.includes("form-data")) {
    auto.push({ name: "Content-Type", value: contentType, source: texts.body });
  }
  if (accept) auto.push({ name: "Accept", value: accept, source: texts.responses });
  for (const k of apiKeys) {
    if (k && k.in === "header" && k.finalKeyValue) {
      auto.push({ name: k.name, value: k.finalKeyValue, source: texts.auth, secret: true });
    }
  }
  return auto;
}

/** "Bearer eyJhbGciOi…": a secret's first characters, enough to tell which one it is */
export function maskSecret(value = "") {
  const text = String(value);
  return text.length <= 14 ? "•".repeat(Math.min(text.length, 8)) : `${text.slice(0, 12)}…`;
}

// Each has a text of this name
const OAUTH_FLOWS = ["authorizationCode", "clientCredentials", "implicit", "password"];

/**
 * What kind of credential a security scheme takes, in a few words: "HTTP Bearer · JWT",
 * "API key · header X-API-Key", "OAuth 2 · authorization code", "HTTP Basic".
 */
export function schemeTypeLabel(scheme, texts = textsOf()) {
  if (!scheme) return "";
  const type = scheme.type || "";
  if (type === "http") {
    const name = String(scheme.scheme || "").toLowerCase();
    if (name === "basic") return "HTTP Basic";
    if (name === "bearer")
      return `HTTP Bearer${scheme.bearerFormat ? ` · ${scheme.bearerFormat}` : ""}`;
    return `HTTP ${scheme.scheme || ""}`.trim();
  }
  if (type === "apiKey") {
    return [texts.apiKey, [scheme.in, scheme.name].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(" · ");
  }
  if (type === "oauth2") {
    const flows = Object.keys(scheme.flows || {}).map((f) =>
      OAUTH_FLOWS.includes(f) ? texts[f] : f,
    );
    return `OAuth 2${flows.length ? ` · ${flows.join(", ")}` : ""}`;
  }
  if (type === "openIdConnect") return "OpenID Connect";
  if (type === "mutualTLS") return "Mutual TLS";
  return type;
}
