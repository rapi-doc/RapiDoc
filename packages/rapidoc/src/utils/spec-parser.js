import { dereference, load, upgrade } from "@scalar/openapi-parser";
import { operationFacts, operationRank, parseOperationFilter } from "./filter-operations.js";
import { parse as parseYaml } from "yaml";
import { marked } from "marked";
import { invalidCharsRegEx, rapidocApiKey, setOwn, sleep } from "./common-utils.js";
import { OperationSlugger, toKebabCase, uniqueTagSlugs } from "./slugger.js";
import { breakCircularRefs, createBrowserFetchPlugin, isUrlLike, pageUrl } from "./spec-loader.js";

function toPascalCase(str) {
  return String(str || "")
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
    .replace(/^[a-z]/, (chr) => chr.toUpperCase());
}

/** Whether operation ids start with their tag (`<tag>--<operation>`): the spec has x-tagGroups */
function hasTagGroups(spec) {
  return Boolean(spec?.["x-tagGroups"]?.length > 0 || spec?.["x-tag-groups"]?.length > 0);
}

/**
 * Only the tags, tag groups and operations of a spec object, with the ids, order and filtering
 * `ProcessSpec` gives them. Synchronous and quick for a large spec, since it resolves no `$ref`: for
 * uses that need links and names, not schemas (the portal's search). Changes the object it is given
 * (`filterOperations` removes operations), so pass a copy of a spec used elsewhere.
 *
 * @param {object} spec - An OpenAPI document
 * @param {object} [options] - As the `<rapi-doc>` attributes of these names
 * @returns {{ tags: object[], tagGroups: object[] }}
 */
export function parseSpecTags(
  spec,
  { generateMissingTags = false, filterOperations = "", showUnusedTags = false } = {},
) {
  const operationRanks = filterPaths(spec, filterOperations);
  const tags = groupByTags(
    spec,
    generateMissingTags,
    hasTagGroups(spec),
    showUnusedTags,
    operationRanks,
  );
  return { tags, tagGroups: groupByTagGroups(spec, tags) };
}

export default async function ProcessSpec(
  specUrl,
  generateMissingTags = false,
  attrApiKey = "",
  attrApiKeyLocation = "",
  attrApiKeyValue = "",
  serverUrl = "",
  filterOperations = "",
  showUnusedTags = false,
  specAddress = "",
) {
  let jsonParsedSpec;
  // The spec's address: where it was loaded from, or `specAddress` for a spec passed as an object or
  // text. Relative $refs and server URLs resolve against it
  let specLocation;
  // filter-operations: each shown operation's place, for ordering them within their tag
  let operationRanks = new Map();
  try {
    this?.requestUpdate?.(); // important to show the initial loader

    let inputSpec = specUrl;
    if (typeof specUrl === "string" && isUrlLike(specUrl)) {
      // Resolved against the page once, so the spec and its relative $refs are fetched from the same base
      // (passing the relative path on made it relative to itself: `a/z.yaml` was fetched as `a/a/z.yaml`)
      try {
        specLocation = new URL(specUrl.trim(), pageUrl()).href;
        inputSpec = specLocation;
      } catch {
        specLocation = specUrl;
      }
    } else if (typeof specAddress === "string" && specAddress.trim()) {
      // An embedded spec served elsewhere too (spec-url, loadSpec(spec, { url })): the same base
      try {
        specLocation = new URL(specAddress.trim(), pageUrl()).href;
      } catch {
        specLocation = specAddress.trim();
      }
    }
    if (typeof specUrl === "string" && !isUrlLike(specUrl)) {
      try {
        inputSpec = JSON.parse(specUrl);
      } catch {
        try {
          inputSpec = parseYaml(specUrl, { maxAliasCount: -1, merge: true });
        } catch {
          inputSpec = specUrl;
        }
      }
    }

    const fetchPlugin = createBrowserFetchPlugin(specLocation);
    const loaded = await load(inputSpec, { plugins: [fetchPlugin] });

    if (loaded.errors && loaded.errors.length > 0 && !loaded.specification) {
      const firstErr = loaded.errors[0];
      const error = new Error(firstErr.message || "Error loading specification");
      error.status = 404;
      throw error;
    }

    const dereferenceOptions = {
      onDereference: ({ schema: dereferencedSchema, ref }) => {
        dereferencedSchema["x-ref"] = ref;
      },
    };

    let schema;
    if (loaded.specification?.swagger && String(loaded.specification.swagger).startsWith("2")) {
      const upgraded = upgrade(loaded.filesystem);
      const derefResult = await dereference(upgraded.specification, dereferenceOptions);
      schema = breakCircularRefs(derefResult.schema);
    } else {
      const derefResult = await dereference(loaded.filesystem, dereferenceOptions);
      schema = breakCircularRefs(derefResult.schema);
    }

    await sleep(0); // important to show the initial loader (allows for rendering updates)

    // If RapiDoc or RapiDocMini
    if (
      schema &&
      (schema.components || schema.info || schema.servers || schema.tags || schema.paths)
    ) {
      operationRanks = filterPaths(schema, filterOperations);
      jsonParsedSpec = schema;
      this?.dispatchEvent?.(new CustomEvent("before-render", { detail: { spec: jsonParsedSpec } }));
    } else {
      console.info("RapiDoc: %c Invalid Spec Definition %o ", "color:orangered", schema);
      return {
        specLoadError: true,
        isSpecLoading: false,
        info: {
          title: "Invalid Spec Definition",
          description: "Invalid Spec Definition",
          version: "",
        },
        tags: [],
        tagGroups: [],
      };
    }
  } catch (err) {
    let errDescr;
    console.info(
      "RapiDoc: %c There was an issue while loading/parsing the spec %o ",
      "color:orangered",
      err,
    );
    if (err.statusCode === 404 || err.status === 404) {
      errDescr =
        err.response?.url || err.url
          ? `${err.response?.url || err.url} ┃ Not Found (${err.response?.status || err.status})`
          : "Spec Not Found ┃ 404";
    } else {
      errDescr = `Unable to load ${err.response?.url || err.url || (typeof specUrl === "string" ? specUrl : "")} ┃ ${err.response?.status || err.status || err.message}`;
    }
    return {
      specLoadError: true,
      isSpecLoading: false,
      info: {
        title: "Error loading the spec",
        description: errDescr,
        version: "",
      },
      tags: [],
      tagGroups: [],
    };
  }

  // Everything after loading is also guarded: a spec that parses but trips the grouping code
  // (a server without `url`, a tag without `name`, ...) still yields a `specLoadError` result
  try {
    // OpenAPI 3.2 Example Objects: dataValue / serializedValue read as value
    normalizeExampleObjects(jsonParsedSpec.paths);
    normalizeExampleObjects(jsonParsedSpec.webhooks);
    normalizeExampleObjects(jsonParsedSpec.components);

    // Tags with Paths and WebHooks
    const tags = groupByTags(
      jsonParsedSpec,
      generateMissingTags,
      hasTagGroups(jsonParsedSpec),
      showUnusedTags,
      operationRanks,
      specLocation,
    );

    // 3-Level Tag Groups (x-tagGroups / x-tag-groups)
    const tagGroups = groupByTagGroups(jsonParsedSpec, tags);

    // Components
    const components = getComponents(jsonParsedSpec);

    // Info Description Headers
    const infoDescriptionHeaders = jsonParsedSpec.info?.description
      ? getHeadersFromMarkdown(jsonParsedSpec.info.description)
      : [];

    // Security Scheme
    const securitySchemes = [];
    if (jsonParsedSpec.components?.securitySchemes) {
      const securitySchemeSet = new Set();
      Object.entries(jsonParsedSpec.components.securitySchemes).forEach((kv) => {
        if (!securitySchemeSet.has(kv[0])) {
          securitySchemeSet.add(kv[0]);
          const securityObj = { securitySchemeId: kv[0], ...kv[1] };
          securityObj.in = "header";
          securityObj.name = "Authorization"; // Name of the header/cookie/api-key
          securityObj.nameId = kv[1].name || kv[0]; // Name of the security-scheme
          securityObj.user = "";
          securityObj.password = "";
          securityObj.clientId = "";
          securityObj.clientSecret = "";
          securityObj.value = "";
          securityObj.finalKeyValue = "";
          if (kv[1].type === "apiKey") {
            securityObj.in = kv[1].in || "header";
            securityObj.name = kv[1].name || "Authorization";
          }
          securitySchemes.push(securityObj);
        }
      });
    }

    if (attrApiKey && attrApiKeyLocation && attrApiKeyValue) {
      securitySchemes.push({
        securitySchemeId: rapidocApiKey,
        description: "api-key provided in rapidoc element attributes",
        type: "apiKey",
        oAuthFlow: "",
        name: attrApiKey, // Name of the header/cookie/api-key
        nameId: attrApiKey, // Name of the security-scheme
        in: attrApiKeyLocation,
        value: attrApiKeyValue,
        finalKeyValue: attrApiKeyValue,
      });
    }

    // Updated Security Type Display Text based on Type
    securitySchemes.forEach((v) => {
      if (v.type === "http") {
        v.typeDisplay = v.scheme === "basic" ? "HTTP Basic" : `HTTP Bearer ${v.nameId}`;
      } else if (v.type === "apiKey") {
        v.typeDisplay = `API Key (${v.name})`;
      } else if (v.type === "oauth2") {
        v.typeDisplay = `OAuth (${v.securitySchemeId})`;
      } else {
        v.typeDisplay = v.type || "None";
      }
    });

    // Servers
    let servers = [];
    if (
      jsonParsedSpec.servers &&
      Array.isArray(jsonParsedSpec.servers) &&
      jsonParsedSpec.servers.length > 0
    ) {
      jsonParsedSpec.servers.forEach((v) => {
        Object.values(v.variables || {}).forEach((variable) => {
          variable.value = variable.default || "";
        });
        Object.assign(v, resolveServer(v, specLocation));
      });
      if (serverUrl) {
        jsonParsedSpec.servers.push({ url: serverUrl, computedUrl: serverUrl });
      }
    } else if (serverUrl) {
      jsonParsedSpec.servers = [{ url: serverUrl, computedUrl: serverUrl }];
    } else if (typeof window !== "undefined" && window.location?.origin?.startsWith("http")) {
      jsonParsedSpec.servers = [
        { url: window.location.origin, computedUrl: window.location.origin },
      ];
    } else {
      // Not in a browser: nobody knows the address yet (the portal does, engine/prerendered-page.js)
      jsonParsedSpec.servers = [
        { url: "http://localhost", computedUrl: "http://localhost", isPlaceholder: true },
      ];
    }
    servers = jsonParsedSpec.servers;
    const parsedSpec = {
      specLoadError: false,
      isSpecLoading: false,
      info: jsonParsedSpec.info,
      infoDescriptionHeaders,
      tags,
      tagGroups,
      components,
      externalDocs: jsonParsedSpec.externalDocs,
      securitySchemes,
      servers,
      // What relative server URLs resolve against: the server-variable inputs recompute with it
      specLocation,
    };
    return parsedSpec;
  } catch (err) {
    console.info(
      "RapiDoc: %c There was an issue while processing the spec %o ",
      "color:orangered",
      err,
    );
    return {
      specLoadError: true,
      isSpecLoading: false,
      info: {
        title: "Error processing the spec",
        description: `Unable to process the spec ┃ ${err?.message || err}`,
        version: "",
      },
      tags: [],
      tagGroups: [],
    };
  }
}

/**
 * A relative server URL (`/v1`, `api/v1`, `../v2`) made absolute against the spec's address, or against the page's
 * for a spec that has none (OpenAPI: a server URL is relative to the document). Absolute, protocol-relative and
 * templated (`{scheme}://...`, `{basePath}/api`) URLs are returned as they are, and so is every URL outside a
 * browser: resolveServer resolves a templated one once its variables are replaced.
 */
export function resolveServerUrl(url, specLocation) {
  const raw = String(url ?? "").trim();
  if (/^([a-z][a-z\d+.-]*:|\/\/|\{)/i.test(raw) || typeof window === "undefined") return raw;
  const base = [specLocation, window.location?.href].find((v) => /^https?:/i.test(v || ""));
  if (!base) return raw;
  try {
    // URL() percent-encodes the braces of server variables: put them back
    return new URL(raw || "/", base).href.replace(/%7B/gi, "{").replace(/%7D/gi, "}");
  } catch {
    return raw;
  }
}

/**
 * A server URL with its variables replaced (`values` by name, else each variable's default). Not resolved.
 */
export function substituteServerVariables(url, variables = {}, values = {}) {
  let computed = String(url ?? "");
  Object.entries(variables || {}).forEach(([name, variable]) => {
    const value = Object.hasOwn(values, name) ? values[name] : variable?.default;
    computed = computed.split(`{${name}}`).join(String(value ?? ""));
  });
  return computed;
}

/**
 * A Server Object's URLs, relative to the spec's address as OpenAPI defines it: `url` resolved as written
 * (a URL that starts with a variable, `{basePath}/api`, stays as written until its variables are known), and
 * `computedUrl` with the variables replaced (`values`, else their defaults), then resolved, since a variable can
 * hold a relative path or a full URL.
 */
export function resolveServer(server, specLocation, values = {}) {
  const url = resolveServerUrl(server?.url, specLocation);
  const computedUrl = resolveServerUrl(
    substituteServerVariables(server?.url, server?.variables, values),
    specLocation,
  );
  return { url, computedUrl };
}

/** An operation's key in the ranks of filterPaths; a webhook can be named like a path. */
function rankKey(method, path, isWebhook) {
  return `${isWebhook ? "webhook " : ""}${String(method).toLowerCase()} ${path}`;
}

/**
 * Leaves out the operations and webhooks `filter-operations` does not show (filter-operations.js),
 * in place, and returns where each shown one goes: its rank (the first include term it matches) by
 * rankKey, for groupByTags to order them. A path keeps its path-level fields (`parameters`,
 * `servers`, ...) while it has an operation left.
 */
function filterPaths(openApiObject, filterText = "") {
  const filter = parseOperationFilter(filterText);
  const ranks = new Map();
  if (!filter) return ranks;
  // OpenAPI 3.2 tags of kind: badge are badges too: badge: matches their label or name
  const badgeTags = new Map(
    (Array.isArray(openApiObject.tags) ? openApiObject.tags : [])
      .filter((t) => t?.kind === "badge" && typeof t.name === "string")
      .map((t) => [t.name.toLowerCase(), [t["x-displayName"] || t.summary || t.name, t.name]]),
  );
  const factsOf = (method, path, operation, isWebhook) => {
    const facts = operationFacts(method, path, operation, isWebhook);
    const fromTags = (Array.isArray(operation?.tags) ? operation.tags : []).flatMap(
      (name) => badgeTags.get(String(name).toLowerCase()) || [],
    );
    return fromTags.length ? { ...facts, badges: [...facts.badges, ...fromTags] } : facts;
  };
  const filterItems = (items, isWebhook) => {
    const keep = (method, path, operation) => {
      const rank = operationRank(filter, factsOf(method, path, operation, isWebhook));
      if (rank < 0) return false;
      ranks.set(rankKey(method, path, isWebhook), rank);
      return true;
    };
    const filtered = {};
    for (const [path, item] of Object.entries(items)) {
      const kept = {};
      let operations = 0;
      for (const [key, value] of Object.entries(item || {})) {
        if (key === "additionalOperations" && value && typeof value === "object") {
          const additional = {};
          for (const [method, operation] of Object.entries(value)) {
            if (keep(method, path, operation)) setOwn(additional, method, operation);
          }
          if (Object.keys(additional).length) {
            kept.additionalOperations = additional;
            operations += 1;
          }
        } else if (!["parameters", "servers", "summary", "description"].includes(key)) {
          if (keep(key, path, value)) {
            setOwn(kept, key, value);
            operations += 1;
          }
        } else {
          setOwn(kept, key, value);
        }
      }
      if (operations) setOwn(filtered, path, kept);
    }
    return filtered;
  };
  if (openApiObject.paths) openApiObject.paths = filterItems(openApiObject.paths, false);
  if (openApiObject.webhooks) openApiObject.webhooks = filterItems(openApiObject.webhooks, true);
  return ranks;
}

function getHeadersFromMarkdown(markdownContent) {
  const tokens = marked.lexer(markdownContent);
  const headers = tokens.filter((v) => v.type === "heading" && v.depth <= 2);
  return headers || [];
}

function getComponents(openApiSpec) {
  if (!openApiSpec.components) {
    return [];
  }
  const components = [];
  for (const component in openApiSpec.components) {
    const subComponents = [];
    for (const sComponent in openApiSpec.components[component]) {
      const scmp = {
        show: true,
        id: `${component.toLowerCase()}-${sComponent.toLowerCase()}`.replace(
          invalidCharsRegEx,
          "-",
        ),
        name: sComponent,
        component: openApiSpec.components[component][sComponent],
      };
      subComponents.push(scmp);
    }

    let cmpDescription = component;
    let cmpName = component;

    switch (component) {
      case "schemas":
        cmpName = "Schemas";
        cmpDescription =
          "Schemas allows the definition of input and output data types. These types can be objects, but also primitives and arrays.";
        break;
      case "responses":
        cmpName = "Responses";
        cmpDescription =
          "Describes responses from an API Operation, including design-time, static links to operations based on the response.";
        break;
      case "parameters":
        cmpName = "Parameters";
        cmpDescription =
          "Describes operation parameters. A unique parameter is defined by a combination of a name and location.";
        break;
      case "examples":
        cmpName = "Examples";
        cmpDescription =
          "List of Examples for operations, can be requests, responses and objects examples.";
        break;
      case "requestBodies":
        cmpName = "Request Bodies";
        cmpDescription = "Describes common request bodies that are used across the API operations.";
        break;
      case "headers":
        cmpName = "Headers";
        cmpDescription =
          'Headers follows the structure of the Parameters but they are explicitly in "header"';
        break;
      case "securitySchemes":
        cmpName = "Security Schemes";

        cmpDescription =
          "Defines a security scheme that can be used by the operations. Supported schemes are HTTP authentication, an API key (either as a header, a cookie parameter or as a query parameter), OAuth2's common flows(implicit, password, client credentials and authorization code) as defined in RFC6749, and OpenID Connect Discovery.";
        break;
      case "links":
        cmpName = "Links";
        cmpDescription =
          "Links represent a possible design-time link for a response. The presence of a link does not guarantee the caller's ability to successfully invoke it, rather it provides a known relationship and traversal mechanism between responses and other operations.";
        break;
      case "callbacks":
        cmpName = "Callbacks";

        cmpDescription =
          "A map of possible out-of band callbacks related to the parent operation. Each value in the map is a Path Item Object that describes a set of requests that may be initiated by the API provider and the expected responses. The key value used to identify the path item object is an expression, evaluated at runtime, that identifies a URL to use for the callback operation.";
        break;
      default:
        cmpName = component;
        cmpDescription = component;
        break;
    }

    const cmp = {
      show: true,
      name: cmpName,
      description: cmpDescription,
      subComponents,
    };
    components.push(cmp);
  }

  return components || [];
}

export function isTagExpanded(obj) {
  if (!obj) {
    return true;
  }
  const val = obj["x-tag-expanded"];
  return val !== false && val !== "false";
}

/** A tag's name in the navigation: `x-displayName`, else the OpenAPI 3.2 `summary`, else its name */
function tagDisplayName(specTag, fallback) {
  return specTag?.["x-displayName"] || specTag?.summary || specTag?.name || fallback;
}

/**
 * OpenAPI 3.2 tag `kind`: a tag without one, or with `nav`, is a navigation tag (a section of
 * operations); any other kind (`badge`, `audience`, ...) only classifies the operations it is on.
 */
function isNavKind(specTag) {
  return !specTag?.kind || specTag.kind === "nav";
}

/**
 * The spec's tags by lower-cased name, and for each the root of its OpenAPI 3.2 `parent` chain
 * (itself when it has no parent, or its parent is not a declared tag). A cycle stops at the tag
 * where it closes.
 */
function getTagHierarchy(openApiSpec) {
  const byName = new Map();
  for (const t of Array.isArray(openApiSpec?.tags) ? openApiSpec.tags : []) {
    if (t && typeof t.name === "string" && !byName.has(t.name.toLowerCase())) {
      byName.set(t.name.toLowerCase(), t);
    }
  }
  // The tags above a tag, from the top
  const ancestorsOf = (name) => {
    const ancestors = [];
    const seen = new Set();
    let current = byName.get(name.toLowerCase());
    while (current && typeof current.parent === "string" && !seen.has(current)) {
      seen.add(current);
      const parentTag = byName.get(current.parent.toLowerCase());
      if (!parentTag || seen.has(parentTag)) break;
      current = parentTag;
      ancestors.unshift(current);
    }
    return ancestors;
  };
  const rootOf = (name) => ancestorsOf(name)[0] || byName.get(name.toLowerCase());
  const parentNames = new Set(
    [...byName.values()]
      .filter((t) => typeof t.parent === "string" && byName.has(t.parent.toLowerCase()))
      .map((t) => t.parent.toLowerCase()),
  );
  return { byName, rootOf, ancestorsOf, parentNames };
}

/**
 * OpenAPI 3.2 Example Objects may hold the value as `dataValue` (or only as `serializedValue`)
 * instead of `value`; copy it to `value`, which the rest of RapiDoc reads. Walks the operations,
 * parameters, headers, media types and components, but not into schemas (Example Objects are never
 * inside one, and schema `examples` is a plain array).
 */
export function normalizeExampleObjects(node, seen = new WeakSet()) {
  if (!node || typeof node !== "object" || seen.has(node)) return;
  seen.add(node);
  if (Array.isArray(node)) {
    node.forEach((item) => normalizeExampleObjects(item, seen));
    return;
  }
  for (const [key, val] of Object.entries(node)) {
    if (key === "schema" || key === "schemas" || key === "itemSchema") continue;
    if (key === "examples" && val && typeof val === "object" && !Array.isArray(val)) {
      for (const ex of Object.values(val)) {
        if (ex && typeof ex === "object" && !Array.isArray(ex) && ex.value === undefined) {
          if (ex.dataValue !== undefined) {
            ex.value = ex.dataValue;
          } else if (typeof ex.serializedValue === "string") {
            ex.value = ex.serializedValue;
          }
        }
      }
    }
    normalizeExampleObjects(val, seen);
  }
}

// A path part that says nothing about the operation: `api`, or a version (v1, v2.1, v1beta1)
const PATH_PREFIX = /^(api|v\d+(\.\d+)*((alpha|beta|rc|preview)\d*)?)$/i;

/**
 * Reads `generate-missing-tags`: `true`, or a list of path parts to skip besides `api` and versions
 * (`rest, 3`). The only reader of its value, so the page, the sidebar and the portal agree.
 *
 * @param {boolean | string} value - As on `<rapi-doc>`
 * @returns {((path: string) => string) | null} Makes the tag of a path; null when the option is off.
 *   The tag is the path's first part that is not skipped (`/api/v1/customers/{id}` gives `customers`),
 *   or its first part when nothing else is left or a parameter comes next (`/v1/{account}`).
 */
function tagMakerOf(value) {
  const terms = String(value ?? "")
    .toLowerCase()
    .split(/[\s,/]+/)
    .filter(Boolean);
  if (terms.length === 0 || terms.join() === "false") return null;
  const skipped = new Set(terms);
  return (path) => {
    const parts = path.replace(/^\/+|\/+$/g, "").split("/");
    const own = parts.find((part) => !PATH_PREFIX.test(part) && !skipped.has(part.toLowerCase()));
    return own && !own.startsWith("{") ? own : parts[0];
  };
}

/** The names of a spec's tags: those operations have first, as the others are mostly not shown. */
function tagNames(openApiSpec, generatedTag) {
  const items = [openApiSpec.paths, openApiSpec.webhooks].flatMap((x) => Object.entries(x || {}));
  const used = new Set(
    items.flatMap(([name, item]) =>
      Object.entries({ ...item, ...item?.additionalOperations })
        .filter(
          ([key, value]) =>
            value &&
            typeof value === "object" &&
            !["parameters", "servers", "additionalOperations"].includes(key) &&
            !key.startsWith("x-"),
        )
        .map(([, operation]) => operation)
        .flatMap(({ tags }) => (tags?.length > 0 ? tags : [generatedTag(name)])),
    ),
  );
  const declared = Array.isArray(openApiSpec.tags) ? openApiSpec.tags.map(({ name }) => name) : [];
  return [...declared.filter((name) => used.has(name)), ...used, ...declared];
}

function groupByTags(
  openApiSpec,
  generateMissingTags = false,
  prefixIdsWithTag = false,
  showUnusedTags = false,
  operationRanks = new Map(),
  specLocation = undefined,
) {
  const tagFromPath = tagMakerOf(generateMissingTags);
  // Path- and operation-level servers resolve against the spec's address too (copies: the spec is not changed)
  const resolveServers = (servers) =>
    Array.isArray(servers) ? servers.map((s) => ({ ...s, ...resolveServer(s, specLocation) })) : [];
  const supportedMethods = [
    "get",
    "put",
    "post",
    "delete",
    "patch",
    "head",
    "options",
    "trace",
    "query",
  ]; // also the order of the operations of a path
  const slugger = new OperationSlugger();
  const tagHierarchy = getTagHierarchy(openApiSpec);
  const generatedTag = (pathOrHookName) => (tagFromPath ? tagFromPath(pathOrHookName) : "General");
  const tagSlugs = uniqueTagSlugs(tagNames(openApiSpec, generatedTag));

  const tags =
    openApiSpec.tags && Array.isArray(openApiSpec.tags) && openApiSpec.tags.length > 0
      ? openApiSpec.tags.map((v) => ({
          show: true,
          slug: tagSlugs.get(v.name),
          elementId: `tag--${tagSlugs.get(v.name)}`,
          name: v.name,
          displayName: tagDisplayName(v, v.name),
          description: v.description || "",
          kind: v.kind,
          headers: v.description ? getHeadersFromMarkdown(v.description) : [],
          paths: [],
          expanded: isTagExpanded(v),
          xInternal: v["x-internal"] ?? undefined,
          xHidden: v["x-hidden"] ?? undefined,
        }))
      : [];

  // Paths first, then webhooks; a webhook named like a path does not replace it and the spec is not mutated
  const pathsAndWebhooks = [
    ...Object.entries(openApiSpec.paths || {}).map(([name, item]) => [name, item, false]),
    ...Object.entries(openApiSpec.webhooks || {}).map(([name, item]) => [name, item, true]),
  ];
  // For each path find the tag and push it into the corresponding tag
  for (const [pathOrHookName, pathItem, isWebhook] of pathsAndWebhooks) {
    const commonParams = pathItem.parameters;
    const commonPathProp = {
      servers: resolveServers(pathItem.servers),
      parameters: pathItem.parameters || [],
    };
    const operationsToProcess = [];
    supportedMethods.forEach((methodName) => {
      if (pathItem[methodName]) {
        operationsToProcess.push({
          methodName,
          pathOrHookObj: pathItem[methodName],
        });
      }
    });

    if (pathItem.additionalOperations && typeof pathItem.additionalOperations === "object") {
      Object.entries(pathItem.additionalOperations).forEach(([customMethod, customObj]) => {
        if (customObj && typeof customObj === "object") {
          operationsToProcess.push({
            methodName: customMethod.toLowerCase(),
            pathOrHookObj: customObj,
          });
        }
      });
    }

    operationsToProcess.forEach(({ methodName, pathOrHookObj }) => {
      // If path.methods are tagged, else generate it from path
      const pathTags = pathOrHookObj.tags || [];
      if (pathTags.length === 0) {
        pathTags.push(generatedTag(pathOrHookName));
      }

      // OpenAPI 3.2: an operation goes under its navigation tags; tags of another kind (badge,
      // audience) place it only when it has no navigation tag. `badge` tags become badges.
      const tagKindOf = (name) => tagHierarchy.byName.get(String(name).toLowerCase());
      const navPathTags = pathTags.filter((name) => isNavKind(tagKindOf(name)));
      const placementTags = [...new Set(navPathTags.length > 0 ? navPathTags : pathTags)];
      const badgeTags = pathTags.map(tagKindOf).filter((t) => t?.kind === "badge");
      const tagBadges = badgeTags.map((t) => ({
        label: tagDisplayName(t, t.name),
        color: "primary-color",
      }));
      const specBadges = Array.isArray(pathOrHookObj["x-badges"]) ? pathOrHookObj["x-badges"] : [];
      const xBadges = [
        ...specBadges,
        ...tagBadges.filter((b) => !specBadges.some((sb) => sb?.label === b.label)),
      ];

      placementTags.forEach((tag, tagIndex) => {
        let tagObj;
        let specTagsItem;

        if (openApiSpec.tags) {
          specTagsItem = openApiSpec.tags.find((v) => v.name?.toLowerCase() === tag.toLowerCase());
        }

        tagObj = tags.find((v) => v.name === tag);
        if (!tagObj) {
          tagObj = {
            show: true,
            slug: tagSlugs.get(tag),
            elementId: `tag--${tagSlugs.get(tag)}`,
            name: tag,
            displayName: tagDisplayName(specTagsItem, tag),
            description: specTagsItem?.description || "",
            kind: specTagsItem?.kind,
            headers: specTagsItem?.description
              ? getHeadersFromMarkdown(specTagsItem.description)
              : [],
            paths: [],
            expanded: isTagExpanded(specTagsItem),
            xInternal: specTagsItem?.["x-internal"] ?? undefined,
            xHidden: specTagsItem?.["x-hidden"] ?? undefined,
          };
          tags.push(tagObj);
        }

        // Generate a short summary which is broken
        let shortSummary = (
          pathOrHookObj.summary ||
          pathOrHookObj.description ||
          `${methodName.toUpperCase()} ${pathOrHookName}`
        ).trim();
        if (shortSummary.length > 100) {
          [shortSummary] = shortSummary.split(/[.|!|?]\s|[\r?\n]/); // take the first line (period or carriage return)
        }
        // Merge Common Parameters with This methods parameters
        let finalParameters = [];
        if (commonParams) {
          if (pathOrHookObj.parameters) {
            finalParameters = commonParams
              .filter((commonParam) => {
                if (
                  !pathOrHookObj.parameters.some(
                    (param) => commonParam.name === param.name && commonParam.in === param.in,
                  )
                ) {
                  return commonParam;
                }
              })
              .concat(pathOrHookObj.parameters);
          } else {
            finalParameters = commonParams.slice(0);
          }
        } else {
          finalParameters = pathOrHookObj.parameters ? pathOrHookObj.parameters.slice(0) : [];
        }

        // Filter callbacks to contain only objects.
        if (pathOrHookObj.callbacks) {
          for (const [callbackName, callbackConfig] of Object.entries(pathOrHookObj.callbacks)) {
            const filteredCallbacks =
              Object.entries(callbackConfig).filter((entry) => typeof entry[1] === "object") || [];
            pathOrHookObj.callbacks[callbackName] = Object.fromEntries(filteredCallbacks);
          }
        }

        const cleanPath = (pathOrHookName || "")
          .replace(/[{}]/g, "")
          .replace(/[^a-zA-Z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
        const fallbackOpId = `${methodName}${toPascalCase(cleanPath)}`;
        const operationId = pathOrHookObj.operationId || fallbackOpId;
        // An operation in several tags is shown in each, so each copy needs its own id: the first has the
        // plain one, later ones start with their tag, as every id does in a spec with tag groups
        const tagKey = prefixIdsWithTag || tagIndex > 0 ? tagSlugs.get(tag) : "";
        const tagSlug = tagIndex > 0 ? tagKey : tagKey && toKebabCase(tag);
        const elementId = slugger.slug(
          {
            method: methodName,
            path: pathOrHookName,
            operationId: pathOrHookObj.operationId,
            summary: pathOrHookObj.summary || pathOrHookObj.description,
          },
          tagSlug,
          tagKey,
        );

        // Update Responses
        tagObj.paths.push({
          show: true,
          expanded: false,
          isWebhook,
          expandedAtLeastOnce: false,
          summary: pathOrHookObj.summary || "",
          description: pathOrHookObj.description || "",
          externalDocs: pathOrHookObj.externalDocs,
          shortSummary,
          method: methodName,
          path: pathOrHookName,
          operationId,
          elementId,
          servers: pathOrHookObj.servers
            ? commonPathProp.servers.concat(resolveServers(pathOrHookObj.servers))
            : commonPathProp.servers,
          parameters: finalParameters,
          requestBody: pathOrHookObj.requestBody,
          responses: pathOrHookObj.responses,
          callbacks: pathOrHookObj.callbacks,
          deprecated: pathOrHookObj.deprecated,
          security: pathOrHookObj.security ?? openApiSpec.security,
          xBadges: xBadges.length > 0 ? xBadges : pathOrHookObj["x-badges"] || undefined,
          // The names of its kind: badge tags, which badge: terms match as well as their labels
          badgeTagNames: badgeTags.map((t) => t.name),
          xCodeSamples: pathOrHookObj["x-codeSamples"] || pathOrHookObj["x-code-samples"] || "",
          rawOperation: pathOrHookObj,
          // Here by name only: its page has a part of the spec of its own (isOnOtherPage)
          isPartial: pathOrHookObj["x-partial"] === true,
          xInternal: pathOrHookObj["x-internal"] ?? pathItem?.["x-internal"] ?? undefined,
          xHidden: pathOrHookObj["x-hidden"] ?? pathItem?.["x-hidden"] ?? undefined,
        });
      }); // End of tag path create
    }); // End of operationsToProcess
  }

  // A tag no operation uses is dropped, unless it has a description to show (a guide or concepts section) and
  // either show-unused-tags is on or the spec lists the tag in x-tagGroups. Such a tag is marked descriptionOnly.
  const tagNamesInGroups = new Set(
    (openApiSpec["x-tagGroups"] || openApiSpec["x-tag-groups"] || [])
      .flatMap((g) => (Array.isArray(g?.tags) ? g.tags : []))
      .filter((name) => typeof name === "string")
      .map((name) => name.toLowerCase()),
  );
  const tagsWithSortedPaths = tags.filter((tag) => {
    if (tag.paths && tag.paths.length > 0) {
      return true;
    }
    // A 3.2 parent tag is drawn as its group's heading, and a non-navigation tag is not a section
    const lowerName = tag.name?.toLowerCase();
    if (tagHierarchy.parentNames.has(lowerName) || !isNavKind(tag)) {
      return false;
    }
    if (tag.description && (showUnusedTags || tagNamesInGroups.has(lowerName))) {
      tag.descriptionOnly = true;
      return true;
    }
    return false;
  });
  // filter-operations: operations in the order of the first term they match, and tags in the order
  // of their first operation. Without it, everything keeps the order of the spec.
  const rankOf = (p) => operationRanks.get(rankKey(p.method, p.path, p.isWebhook)) ?? 0;
  const byFilter = operationRanks.size > 0;
  tagsWithSortedPaths.forEach((tag) => {
    if (byFilter) {
      tag.paths.sort((a, b) => rankOf(a) - rankOf(b));
    }
    tag.firstPathId = tag.paths[0]?.elementId || "";
  });
  if (byFilter) {
    const first = (tag) => Math.min(Infinity, ...tag.paths.map(rankOf));
    return tagsWithSortedPaths.sort((a, b) => first(a) - first(b));
  }
  return tagsWithSortedPaths;
}

/**
 * Organizes parsed tags into 3-tier tag groups based on the `x-tagGroups` or `x-tag-groups` vendor extension.
 * If the extension is absent, returns an empty array to maintain backward-compatible 2-tier navigation.
 *
 * @param {object} openApiSpec - The root OpenAPI specification object.
 * @param {Array<object>} tags - The processed tags array returned by groupByTags.
 * @returns {Array<object>} Array of tag group objects, or empty array if no tag groups are defined.
 */
export function groupByTagGroups(openApiSpec, tags = []) {
  const rawGroups = openApiSpec?.["x-tagGroups"] || openApiSpec?.["x-tag-groups"];
  if (!rawGroups || !Array.isArray(rawGroups) || rawGroups.length === 0) {
    return groupByParentTags(openApiSpec, tags);
  }

  const slugger = new OperationSlugger();
  const assignedTagNames = new Set();
  const groups = [];

  rawGroups.forEach((g) => {
    if (!g || !g.name) return;
    const targetTagNames = Array.isArray(g.tags) ? g.tags : [];
    const groupTags = [];
    targetTagNames.forEach((tName) => {
      if (typeof tName !== "string") return;
      const foundTag = tags.find(
        (t) => t.name === tName || t.name.toLowerCase() === tName.toLowerCase(),
      );
      if (foundTag && !groupTags.includes(foundTag)) {
        groupTags.push(foundTag);
        assignedTagNames.add(foundTag.name);
      }
    });

    if (groupTags.length > 0) {
      const group = {
        name: g.name,
        displayName: g["x-displayName"] || g.name,
        description: g.description || "",
        elementId: slugger.slugTagGroup(g.name),
        tags: groupTags,
        expanded: isTagExpanded(g),
        xInternal: g["x-internal"] ?? undefined,
        xHidden: g["x-hidden"] ?? undefined,
      };
      groups.push(group);
      // What is above the tag, for its page in render-style="tag"; a tag in two groups is under the first
      const { name, displayName, description, elementId, xInternal, xHidden } = group;
      groupTags.forEach((tag) => {
        tag.ancestors ??= [{ name, displayName, description, elementId, xInternal, xHidden }];
      });
    }
  });

  return groups;
}

/**
 * OpenAPI 3.2 tag hierarchy as tag groups, when the spec has no `x-tagGroups`: each tag that is the
 * root of a `parent` chain with children becomes a group (its `summary` the heading), holding the
 * root itself when it has operations, then its descendants in the order of `tags`. RapiDoc nests one
 * level, so a grandchild sits in its root's group. Tags outside any hierarchy stay ungrouped.
 *
 * @param {object} openApiSpec - The root OpenAPI specification object.
 * @param {Array<object>} tags - The processed tags array returned by groupByTags.
 * @returns {Array<object>} Tag group objects, or an empty array when no tag has a parent.
 */
export function groupByParentTags(openApiSpec, tags = []) {
  const { rootOf, ancestorsOf, parentNames } = getTagHierarchy(openApiSpec);
  if (parentNames.size === 0) return [];
  const slugger = new OperationSlugger();
  const groups = new Map();
  for (const tag of tags) {
    const root = rootOf(tag.name);
    if (!root || !parentNames.has(root.name.toLowerCase())) continue;
    let group = groups.get(root);
    if (!group) {
      group = {
        name: root.name,
        displayName: tagDisplayName(root, root.name),
        description: root.description || "",
        elementId: slugger.slugTagGroup(root.name),
        tags: [],
        expanded: isTagExpanded(root),
        xInternal: root["x-internal"] ?? undefined,
        xHidden: root["x-hidden"] ?? undefined,
      };
      groups.set(root, group);
    }
    tag.ancestors = ancestorsOf(tag.name).map((ancestor) => ({
      name: ancestor.name,
      displayName: tagDisplayName(ancestor, ancestor.name),
      description: ancestor.description || "",
      elementId: ancestor === root ? group.elementId : "",
      isTag: true,
      xInternal: ancestor["x-internal"] ?? undefined,
      xHidden: ancestor["x-hidden"] ?? undefined,
    }));
    if (tag.name.toLowerCase() === root.name.toLowerCase()) {
      group.tags.unshift(tag);
    } else {
      group.tags.push(tag);
    }
  }
  return [...groups.values()];
}
