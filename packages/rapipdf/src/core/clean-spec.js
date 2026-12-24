/*
 * A spec with the shape the sections count on, whatever its author left empty or wrote as a number: in
 * YAML, `contact:` is null and `title: 2024` a number. Text is text or undefined, a list has only
 * objects, and a map has an object under every key. Examples, defaults and enums keep their values.
 */

// In the order they are listed under a tag
const METHODS = ["get", "put", "post", "delete", "patch", "options", "head", "trace", "query"];

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const object = (value) => (isObject(value) ? value : {});
const isExtension = (key) => key.startsWith("x-");

/** `value` as text; undefined when it is empty or not a value that can be read. */
const text = (value) =>
  ["string", "number", "boolean"].includes(typeof value) ? String(value) : undefined;

/** A copy of `source` with the named fields as text. */
function withTexts(source, names) {
  const copy = { ...object(source) };
  for (const name of names) {
    if (name in copy) copy[name] = text(copy[name]);
  }
  return copy;
}

const textsOf = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const listOf = (value, clean) => (Array.isArray(value) ? value.filter(isObject).map(clean) : []);
const mapOf = (value, clean) =>
  Object.fromEntries(Object.entries(object(value)).map(([key, item]) => [key, clean(item, key)]));
const withoutExtensions = (map) =>
  Object.fromEntries(Object.entries(object(map)).filter(([key]) => !isExtension(key)));

const SCHEMA_MAPS = ["properties", "patternProperties"];
const SCHEMA_LISTS = ["allOf", "anyOf", "oneOf"];
const SCHEMAS = ["items", "additionalProperties"];

// How many schemas may stand at one level through allOf, anyOf and oneOf inside each other. Each schema doubles
// the last with `oneOf: [last, last]`, so thirty short ones describe a billion alternatives.
const MAX_MEMBERS = 1000;

/** Cleans schemas. One schema used in many places stays one object, so the work is done once. */
function schemaCleaner() {
  const cleaned = new Map();
  const sizes = new Map(); // of the cleaned schemas: how many stand at their level
  const sizeOf = (schema) => sizes.get(schema) ?? 1;
  const withoutMembers = ({ title, description }) => ({ type: "object", title, description });

  return function clean(schema) {
    if (typeof schema === "boolean") return schema; // OpenAPI 3.1: anything, or nothing
    if (!isObject(schema)) return {};
    if (cleaned.has(schema)) return cleaned.get(schema);
    const copy = withTexts(schema, ["title", "description", "format", "pattern"]);
    if (!Array.isArray(copy.type)) copy.type = text(copy.type);
    if (copy.type === undefined) delete copy.type;
    cleaned.set(schema, copy);
    for (const key of SCHEMA_MAPS) if (key in copy) copy[key] = mapOf(copy[key], clean);
    for (const key of SCHEMA_LISTS) {
      if (!(key in copy)) continue;
      const list = Array.isArray(copy[key]) ? copy[key].filter((item) => item !== null) : [];
      let members = list.map(clean);
      const size = members.reduce((sum, member) => sum + sizeOf(member), sizeOf(copy));
      if (size > MAX_MEMBERS) {
        members = members.map((member) => (sizeOf(member) > 1 ? withoutMembers(member) : member));
      } else sizes.set(copy, size);
      if (members.length) copy[key] = members;
      else delete copy[key];
    }
    // A file in OpenAPI 3.1, which is also what Swagger 2.0's `type: file` is converted to
    if (copy.contentMediaType && !copy.contentEncoding && !copy.type) {
      copy.type = "string";
      copy.format ??= "binary";
    }
    for (const key of SCHEMAS) {
      if (copy[key] === null) delete copy[key];
      else if (key in copy) copy[key] = clean(copy[key]);
    }
    return copy;
  };
}

const server = (item) => ({
  ...withTexts(item, ["url", "description"]),
  variables: mapOf(item.variables, (variable) => ({
    ...withTexts(variable, ["default", "description"]),
    enum: textsOf(object(variable).enum),
  })),
});

function securityScheme(item) {
  const scheme = withTexts(item, [
    "type",
    "scheme",
    "bearerFormat",
    "description",
    "name",
    "in",
    "openIdConnectUrl",
  ]);
  const urls = ["authorizationUrl", "deviceAuthorizationUrl", "tokenUrl", "refreshUrl"];
  scheme.flows = mapOf(withoutExtensions(scheme.flows), (flow) => ({
    ...withTexts(flow, urls),
    scopes: mapOf(object(flow).scopes, text),
  }));
  return scheme;
}

function info(item) {
  const about = withTexts(item, ["title", "version", "summary", "description", "termsOfService"]);
  about.contact = withTexts(about.contact, ["name", "email", "url"]);
  if (about.license) about.license = withTexts(about.license, ["name", "url", "identifier"]);
  return about;
}

/** @param {object} spec a resolved OpenAPI 3 document, which is not changed */
export function cleanSpec(spec) {
  const schema = schemaCleaner();
  const content = (map) =>
    mapOf(map, (media) => {
      const copy = { ...object(media) };
      if (copy.schema === null) delete copy.schema;
      else if ("schema" in copy) copy.schema = schema(copy.schema);
      return copy;
    });
  const body = (item) => ({
    ...withTexts(item, ["description"]),
    content: content(object(item).content),
  });
  const parameter = (item) => {
    const copy = withTexts(item, ["name", "in", "description"]);
    if (copy.schema === null) delete copy.schema;
    else if ("schema" in copy) copy.schema = schema(copy.schema);
    if ("content" in copy) copy.content = content(copy.content);
    return copy;
  };
  const response = (item) => ({ ...body(item), headers: mapOf(object(item).headers, parameter) });
  const operation = (item) => {
    const copy = withTexts(item, ["summary", "description"]);
    copy.tags = textsOf(copy.tags);
    copy.servers = listOf(copy.servers, server);
    copy.parameters = listOf(copy.parameters, parameter);
    if (isObject(copy.requestBody)) copy.requestBody = body(copy.requestBody);
    else delete copy.requestBody;
    copy.responses = mapOf(withoutExtensions(copy.responses), response);
    return copy;
  };
  const pathItem = (item) => ({
    servers: listOf(object(item).servers, server),
    parameters: listOf(object(item).parameters, parameter),
    operations: METHODS.filter((method) => isObject(object(item)[method]))
      .map((method) => [method, operation(item[method])])
      // OpenAPI 3.2: methods without a field of their own, such as COPY
      .concat(
        Object.entries(object(object(item).additionalOperations))
          .filter(([, value]) => isObject(value))
          .map(([method, value]) => [method, operation(value)]),
      ),
  });

  return {
    info: info(spec.info),
    servers: listOf(spec.servers, server),
    tags: listOf(spec.tags, (tag) => withTexts(tag, ["name", "description"])).filter(
      (tag) => tag.name,
    ),
    paths: mapOf(withoutExtensions(spec.paths), pathItem),
    webhooks: mapOf(spec.webhooks, pathItem),
    security: spec.security,
    securitySchemes: mapOf(object(spec.components).securitySchemes, securityScheme),
  };
}
