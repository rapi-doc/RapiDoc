/**
 * The renderers of @rapidoc/prerender: a whole reference, one operation, one schema.
 *
 * Runs seamlessly in Node.js >= 22, Bun, Astro, Nuxt, Next.js, and custom SSG scripts.
 */

// Safe idempotent customElements registry in pure Node/Bun/SSR environments
if (typeof globalThis.customElements === "undefined") {
  const registry = new Map();
  globalThis.customElements = {
    define: (name, constructor) => {
      registry.set(name, constructor);
    },
    get: (name) => registry.get(name),
    whenDefined: () => Promise.resolve(),
  };
} else if (globalThis.customElements && !globalThis.customElements.__safeDefinePatched) {
  const origDefine = globalThis.customElements.define;
  globalThis.customElements.define = function (name, constructor, options) {
    if (!this.get(name)) {
      try {
        origDefine.call(this, name, constructor, options);
      } catch {
        // Safe fallback if already registered in registry
      }
    }
  };
  globalThis.customElements.__safeDefinePatched = true;
}

if (
  typeof CustomElementRegistry !== "undefined" &&
  !CustomElementRegistry.prototype.__safeDefinePatched
) {
  const origProtoDefine = CustomElementRegistry.prototype.define;
  CustomElementRegistry.prototype.define = function (name, constructor, options) {
    if (!this.get(name)) {
      try {
        origProtoDefine.call(this, name, constructor, options);
      } catch {
        // Safe fallback if already registered in registry
      }
    }
  };
  CustomElementRegistry.prototype.__safeDefinePatched = true;
}

import ProcessSpec from "../../rapidoc/src/utils/spec-parser.js";
import mainBodyTemplate from "../../rapidoc/src/templates/main-body-template.js";
import { expandedEndpointBodyTemplate } from "../../rapidoc/src/templates/expanded-endpoint-template.js";
import { schemaToAST } from "../../rapidoc/src/utils/schema-utils.js";
import { defaultLayoutOf } from "../../rapidoc/src/utils/render-style.js";
import { tagTitle } from "../../rapidoc/src/utils/language.js";
import { visibleOperations } from "../../rapidoc/src/utils/spec-navigation.js";
import { DEFAULT_THEME, applyCustomTheme } from "../../rapidoc/src/styles/theme-tokens.js";
import { parse as parseYaml } from "yaml";
import { html } from "lit";
import { createRenderer, getPrerenderCss, hidden, MAX_WORK, PageTooLarge } from "./components.js";
import { escapeHtml } from "./serializer.js";
import { LANGUAGE_OPTIONS, textsFor } from "./languages.js";
import { SPEC_OPTIONS, isTrue, pick, readOptions, toAttributeName } from "./options.js";

const isHttpUrl = (text) => /^https?:\/\//i.test(text);
const isNode = typeof process !== "undefined" && Boolean(process.versions?.node);

/** JSON or YAML text as an object. Throws with the parser's message. */
function parseSpecText(text, label) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    try {
      parsed = parseYaml(text, { maxAliasCount: -1, merge: true });
    } catch (err) {
      throw new Error(
        `Cannot load the OpenAPI spec ${label}: it is not valid JSON or YAML (${err.message})`,
        {
          cause: err,
        },
      );
    }
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`Cannot load the OpenAPI spec ${label}: it is not an OpenAPI document`);
  }
  return parsed;
}

/** A local spec file as an object. Throws "file not found: <path>" when there is no such file. */
async function readSpecFile(location) {
  const fs = await import("node:fs");
  const filePath = location.startsWith("file:")
    ? (await import("node:url")).fileURLToPath(location)
    : location;
  if (!fs.existsSync(filePath)) {
    throw new Error(`Cannot load the OpenAPI spec: file not found: ${filePath}`);
  }
  let text;
  try {
    text = fs.readFileSync(filePath, "utf-8");
  } catch (err) {
    throw new Error(`Cannot load the OpenAPI spec ${filePath}: ${err.message}`, { cause: err });
  }
  return parseSpecText(text, filePath);
}

/** Why a spec URL could not be loaded, for the error: asked of the server again, after the parser failed. */
async function whyUrlFails(url, parserSaid) {
  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    return `it could not be fetched (${err.cause?.message || err.message})`;
  }
  if (!response.ok) return `the server answered ${response.status} ${response.statusText}`.trim();
  try {
    parseSpecText(await response.text(), url);
  } catch (err) {
    return err.message.slice(err.message.lastIndexOf(": it is") + 2);
  }
  return /^\d+$|Not Found/.test(parserSaid)
    ? "it or a file it refers to could not be read"
    : parserSaid;
}

/**
 * Loads an OpenAPI spec and parses it into the model the templates render (not public API: its shape
 * follows the parser of packages/rapidoc).
 *
 * A string is a URL when it starts with `http://` or `https://`, spec text when it starts with `{` or
 * `[` or has more than one line, and otherwise the path of a local file (in Node and Bun). A spec that
 * cannot be loaded or parsed throws; a path that is not a file throws "file not found".
 *
 * @param {string|Object} specInput - URL, file path, JSON or YAML text, a spec object, or an already parsed model
 * @param {Object} [options] - The spec options (`filterOperations`, `showUnusedTags`, ...)
 * @returns {Promise<Object>} The parsed model
 */
export async function resolveSpecInput(specInput, options) {
  if (!specInput) {
    throw new Error(
      "An OpenAPI spec is required: a file path, a URL, JSON or YAML text, or an object.",
    );
  }
  if (typeof specInput !== "string" && typeof specInput !== "object") {
    throw new TypeError("The OpenAPI spec must be a string or an object.");
  }

  // Already the parsed model
  if (typeof specInput === "object" && Array.isArray(specInput.securitySchemes)) {
    return specInput;
  }

  const o = readOptions("resolveSpecInput", options, { attributes: SPEC_OPTIONS });

  // The parser upgrades older specs in place: the caller's object, and the copy of it in the page, stay as given
  let rawSpec = typeof specInput === "string" ? specInput : structuredClone(specInput);
  let label = "(the object given)";
  if (typeof specInput === "string") {
    const trimmed = specInput.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.includes("\n")) {
      label = "(the text given)";
      rawSpec = parseSpecText(trimmed, label);
    } else if (isHttpUrl(trimmed)) {
      label = trimmed;
      rawSpec = trimmed;
    } else if (isNode) {
      label = trimmed;
      rawSpec = await readSpecFile(trimmed);
    } else {
      // Not Node or Bun: there is no file system, so the parser fetches it
      label = trimmed;
      rawSpec = trimmed;
    }
  }

  const resolved = await ProcessSpec(
    rawSpec,
    o.generateMissingTags,
    o.apiKeyName ?? "",
    o.apiKeyLocation ?? "",
    o.apiKeyValue ?? "",
    o.serverUrl ?? "",
    o.filterOperations ?? "",
    isTrue(o.showUnusedTags),
  );

  // The parser reports a failure as a stub (what <rapi-doc> shows in the page); at build time it is an error
  if (!resolved || resolved.specLoadError) {
    const said = String(resolved?.info?.description || "").trim();
    let reason =
      said === "Invalid Spec Definition" || !said
        ? "it is not an OpenAPI document (no info, paths, components, servers or tags)"
        : said.split("┃").pop().trim();
    // The parser reports any failed fetch as 404; ask the server what really happened
    if (typeof rawSpec === "string" && isHttpUrl(rawSpec))
      reason = await whyUrlFails(rawSpec, reason);
    throw new Error(`Cannot load the OpenAPI spec ${label}: ${reason}`);
  }
  return resolved;
}

/** What `<rapi-doc>` uses when an attribute is not set; renderRapiDoc renders with the same values. */
const ELEMENT_DEFAULTS = {
  renderStyle: "read",
  theme: DEFAULT_THEME,
  colorScheme: "dark",
  showHeader: "true",
  showSideNav: "true",
  showInfo: "true",
  allowSearch: "true",
  allowAdvancedSearch: "true",
  allowServerSelection: "true",
  allowAuthentication: "true",
  allowTry: "true",
  schemaStyle: "tree",
  schemaExpandLevel: 99999,
  schemaDescriptionExpanded: "false",
  allowSchemaDescriptionExpandToggle: "true",
  schemaHideReadOnly: "default",
  schemaHideWriteOnly: "default",
  defaultSchemaTab: "example",
  fillRequestFieldsWithExample: "true",
  showCurlBeforeTry: "false",
  tryStyle: "inline",
  fetchCredentials: "",
  mockServer: "false",
  pageDirection: "",
  showTagOperations: "count",
  showTagList: "list",
  showComponents: "false",
  showMethodInNavBar: "as-colored-text",
  usePathInNavBar: "false",
  navItemOverflow: "ellipsis",
  infoDescriptionHeadingsInNavBar: "false",
  allowSpecUrlLoad: "true",
  allowSpecFileLoad: "true",
  allowSpecFileDownload: "false",
  headingText: "",
  cssClasses: "",
  persistAuth: "false",
  mcp: "false",
  language: "en",
  labels: undefined,
};

/** What plain HTML has instead: no script opens a cut-off description, or sends a request. */
const STATIC_DEFAULTS = {
  schemaDescriptionExpanded: "true",
  allowSchemaDescriptionExpandToggle: "false",
  allowTry: "false",
};

/** The settings `<rapi-doc>` hands to the elements inside it (its `config`). */
const configOf = (settings) =>
  pick(settings, [
    "renderStyle",
    "schemaStyle",
    "defaultSchemaTab",
    "schemaExpandLevel",
    "schemaDescriptionExpanded",
    "allowSchemaDescriptionExpandToggle",
    "schemaHideReadOnly",
    "schemaHideWriteOnly",
    "fillRequestFieldsWithExample",
    "allowTry",
    "showCurlBeforeTry",
    "tryStyle",
    "fetchCredentials",
    "mockServer",
  ]);

/**
 * What `<rapi-doc>` has in its shadow root, without the styles.
 *
 * @param {Object} resolvedSpec - The parsed model
 * @param {Object} settings - ELEMENT_DEFAULTS with the caller's options over them
 * @param {Object} [options]
 * @param {boolean} [options.isStatic] - Plain HTML, with no `<rapi-doc>` to take it over
 * @param {string} [options.focusedElementId]
 * @param {(elementId: string) => string} [options.sectionHref] - The address of a section, for links to it
 * @param {number} [options.operationLimit] - Render style "tag": how many of the tag's operations are written
 * @param {string[]} [options.leaveOut] - Tags whose elements are not written
 * @param {number} [options.maxSize] - Throws PageTooLarge once the elements come to more characters
 */
function renderBody(resolvedSpec, settings, options = {}) {
  const { isStatic = false, focusedElementId, sectionHref, operationLimit } = options;
  const context = {
    ...settings,
    showSummaryWhenCollapsed: true,
    // Buttons that need the element are left out
    isStaticHtml: isStatic,
    // Closed rows (render style "view") have their operation in the HTML, hidden
    isPrerendering: true,
    resolvedSpec,
    config: configOf(settings),
    texts: textsFor(settings),
    selectedServer: resolvedSpec.servers?.[0],
    focusedElementId:
      focusedElementId ||
      (settings.showInfo === "false"
        ? resolvedSpec.tags?.[0]?.paths?.[0]?.elementId || ""
        : "overview"),
    handleHref: () => {},
    sectionHref,
    operationLimit,
  };
  // In plain HTML nothing opens a closed row, so every operation is open
  const template = mainBodyTemplate.call(context, false, isStatic);
  return createRenderer({ isStatic, leaveOut: options.leaveOut, maxSize: options.maxSize })(
    template,
  );
}

/** What a page has when it is not to have everything, by `detail` of `renderReferencePage`. */
const LEFT_OUT = {
  full: [],
  parameters: ["api-response"],
  descriptions: ["api-request", "api-response"],
};

/** The model with a tag's operations changed by `change`; with `only`, of no other tag. */
function withOperations(resolvedSpec, elementId, change, only = false) {
  const tags = new Map(
    resolvedSpec.tags
      .filter((tag) => !only || tag.elementId === elementId)
      .map((tag) => [
        tag,
        tag.elementId === elementId ? { ...tag, paths: change(visibleOperations(tag)) } : tag,
      ]),
  );
  return {
    ...resolvedSpec,
    tags: [...tags.values()],
    tagGroups: resolvedSpec.tagGroups
      ?.map((group) => ({
        ...group,
        tags: group.tags?.filter((tag) => tags.has(tag)).map((tag) => tags.get(tag)),
      }))
      .filter((group) => !only || group.tags?.length > 0),
  };
}

/**
 * How many properties the schemas of an operation have, each counted wherever it is used: the examples and
 * schema views write every one. Schemas share their parts, so a few can have millions; nothing is built here.
 */
function countProperties(operation) {
  const counts = new Map();
  const count = (schema) => {
    if (!schema || typeof schema !== "object") return 0;
    if (counts.has(schema)) return counts.get(schema);
    counts.set(schema, 0); // a circular schema ends here
    const { properties, items, prefixItems, additionalProperties, allOf, oneOf, anyOf } = schema;
    const inside = [items, additionalProperties, prefixItems, allOf, oneOf, anyOf].flat();
    const named = properties && typeof properties === "object" ? Object.values(properties) : [];
    const total = named.length + [...named, ...inside].reduce((sum, part) => sum + count(part), 0);
    counts.set(schema, total);
    return total;
  };
  const bodies = [operation.requestBody, ...Object.values(operation.responses || {})];
  // The largest, not all of them: a schema used twice in an operation is written once
  return Math.max(
    0,
    ...bodies.flatMap((body) =>
      Object.values(body?.content || {}).map(({ schema, itemSchema } = {}) =>
        count(schema || itemSchema),
      ),
    ),
  );
}

/** The least a property takes in a page, and about what it takes while the page is written. */
const PROPERTY_SIZE = 20;
const PROPERTY_WORK = 100;

const reduceOperation = (operation) => ({
  ...operation,
  requestBody: undefined,
  callbacks: undefined,
  xCodeSamples: undefined,
});

/**
 * One page of an API reference with a page for each tag, for the shadow root of a `<rapi-doc>` the caller
 * writes: the overview, or a tag with its operations. Internal: the portal's.
 *
 * It starts with what `<rapi-doc>` shows at `goto-path`:
 * - Render style "tag": the same page.
 * - "read" and "view": the tag's part of the API, or the overview. The rest of it comes with the element.
 * - "focused": the page of the tag, which only lists its operations. They follow, hidden.
 *
 * A page has the first of these that is within `maxBytes`, for all its operations alike:
 * 1. `full`: everything
 * 2. `parameters`: titles, descriptions and parameters
 * 3. `descriptions`: titles and descriptions
 * 4. `partial`: titles and descriptions of as many operations as fit
 *
 * An attempt stops as soon as it is over. No page is larger than MAX_WORK, whatever `maxBytes` is.
 *
 * @param {Object} resolvedSpec - The parsed model
 * @param {Object} options - The attributes of the `<rapi-doc>`, and:
 * @param {string} [options.tagId] - The tag's elementId; without it, the overview
 * @param {(elementId: string) => string} [options.sectionHref] - The address of a section, for links to it
 * @param {number} [options.maxBytes=Infinity] - The largest the HTML may be (UTF-8)
 * @returns {{ html: string, detail: "full"|"parameters"|"descriptions"|"partial"|"none" }} `none`, with no
 *   HTML, when not even the page's introduction fits
 */
export function renderReferencePage(resolvedSpec, options) {
  const { tagId, sectionHref, maxBytes: wanted = Infinity, ...attributes } = options;
  const maxBytes = Math.min(wanted, MAX_WORK);
  const given = readOptions("renderReferencePage", attributes, {
    attributes: Object.keys(ELEMENT_DEFAULTS),
    passThrough: true,
  });
  const settings = { ...ELEMENT_DEFAULTS };
  for (const [name, value] of Object.entries(given)) {
    settings[name] = typeof value === "boolean" ? String(value) : value;
  }
  const { renderStyle } = settings;
  settings.layout ||= defaultLayoutOf(renderStyle);
  const isPaged = renderStyle === "tag" || renderStyle === "focused";
  const tagOnly = {
    ...settings,
    showInfo: "false",
    allowServerSelection: "false",
    allowAuthentication: "false",
    showComponents: "false",
  };

  /** The page with `detail` of the tag's first operations, up to `limit` */
  const render = (detail, limit) => {
    const leaveOut = LEFT_OUT[detail];
    const body = (spec, ownSettings, own) =>
      renderBody(spec, ownSettings, { sectionHref, leaveOut, maxSize: maxBytes, ...own });
    const reduce = detail === "full" ? (operation) => operation : reduceOperation;
    if (renderStyle === "tag") {
      const spec = withOperations(resolvedSpec, tagId, (operations) => operations.map(reduce));
      return body(spec, settings, { focusedElementId: tagId, operationLimit: limit });
    }
    const spec = () =>
      withOperations(resolvedSpec, tagId, (all) => all.slice(0, limit).map(reduce), true);
    if (isPaged) {
      const shown = body(resolvedSpec, settings, { focusedElementId: tagId });
      if (!tagId) return shown;
      // `hidden` takes most of the markup out again
      return (
        shown + hidden(body(spec(), { ...tagOnly, renderStyle: "read" }, { maxSize: MAX_WORK }))
      );
    }
    return body(spec(), tagId ? tagOnly : { ...settings, showComponents: "false" });
  };
  /** The page, or null when it is over the limit */
  const attempt = (detail, limit) => {
    try {
      const html = render(detail, limit);
      return Buffer.byteLength(html) <= maxBytes ? html : null;
    } catch (err) {
      if (err instanceof PageTooLarge) return null;
      throw err;
    }
  };

  const operations = visibleOperations(resolvedSpec.tags.find((tag) => tag.elementId === tagId));
  const properties = operations.map(countProperties);
  const isTooLarge =
    properties.reduce((sum, count) => sum + count, 0) * PROPERTY_SIZE > maxBytes ||
    properties.some((count) => count * PROPERTY_WORK > MAX_WORK);

  for (const detail of Object.keys(LEFT_OUT)) {
    if (detail === "full" && isTooLarge) continue;
    const html = attempt(detail);
    if (html !== null) return { html, detail };
  }
  // The most operations that fit: `least` do, `most` do not
  let html = attempt("descriptions", 0);
  if (html === null) return { html: "", detail: "none" };
  let least = 0;
  let most = resolvedSpec.tags.find((tag) => tag.elementId === tagId)?.paths.length || 0;
  while (most - least > 1) {
    const middle = Math.floor((least + most) / 2);
    const tried = attempt("descriptions", middle);
    if (tried !== null) {
      least = middle;
      html = tried;
    } else {
      most = middle;
    }
  }
  return { html, detail: "partial" };
}

/**
 * The inline style `<rapi-doc>` gives itself for a custom accent (a hex `theme` or `primary-color`), so a
 * pre-rendered page has the accent before the element's script runs; "" for a preset.
 */
export function customThemeStyle(color) {
  const declarations = new Map();
  const style = {
    setProperty: (name, value) => declarations.set(name, value),
    removeProperty: (name) => declarations.delete(name),
  };
  applyCustomTheme({ style }, color);
  return [...declarations].map(([name, value]) => `${name}:${value}`).join(";");
}

/** Options of renderRapiDoc that are not attributes of <rapi-doc>. */
const RENDER_OWN_OPTIONS = [
  "spec",
  "outputMode",
  "includeStyles",
  "inlineSpec",
  "focusedElementId",
];

/**
 * Pre-renders a whole API reference.
 *
 * Output modes:
 * - 'dsd' (default): `<rapi-doc ...><template shadowrootmode="open">...</template></rapi-doc>`, which
 *   the element takes over when its script loads. Only the options the caller passed are written as
 *   attributes, so for the rest the element's own defaults apply, and the HTML is rendered with those
 *   same defaults.
 * - 'html' / 'light': plain light-DOM HTML in `<div class="rapidoc-prerender-container">`.
 *
 * Besides the options below, any attribute of `<rapi-doc>` is accepted (camelCase or kebab-case) and
 * written to the element, so an unknown option name is not an error here.
 *
 * @param {Object} options
 * @param {string|Object} options.spec - File path, URL, JSON or YAML text, or object
 * @param {'read'|'view'|'focused'|'tag'} [options.renderStyle='read']
 * @param {string} [options.theme='amber'] - A preset ('ember', 'carbon', 'cobalt', 'jade', 'indigo', 'amber') or a hex color
 * @param {'dark'|'light'|'system'|'auto'} [options.colorScheme='dark']
 * @param {'row'|'column'} [options.layout='row']
 * @param {boolean|string} [options.showHeader=true]
 * @param {boolean|string} [options.showSideNav=true]
 * @param {boolean|string} [options.showInfo=true]
 * @param {boolean|string} [options.allowSearch=true]
 * @param {boolean|string} [options.allowAdvancedSearch=true]
 * @param {boolean|string} [options.allowServerSelection=true]
 * @param {boolean|string} [options.allowAuthentication=true]
 * @param {boolean|string} [options.allowTry=true]
 * @param {'tree'|'table'} [options.schemaStyle='tree']
 * @param {number} [options.schemaExpandLevel=99999]
 * @param {'example'|'schema'} [options.defaultSchemaTab='example']
 * @param {'dsd'|'html'|'light'} [options.outputMode='dsd']
 * @param {boolean} [options.includeStyles=true] - Inline the element's CSS in the output
 * @param {boolean} [options.inlineSpec=true] - Inline an object `spec` for the element (DSD)
 * @param {string} [options.focusedElementId] - What focused mode shows first, or the tag (or an operation in it) of tag mode
 * @param {'count'|'list'|'chips'|'false'} [options.showTagOperations='count'] - Below a tag's description in tag and focused mode
 * @param {'list'|'count'|'chips'|boolean|string} [options.showTagList='list'] - The tags at the end of the first page in tag and focused mode
 * @param {string} [options.language='en'] - The language of RapiDoc's own texts; the element loads its pack
 * @param {Object|string} [options.labels] - Texts of your own, by the names in rapidoc's lang/en.js
 * @returns {Promise<string>} HTML
 */
export async function renderRapiDoc(options) {
  const o = readOptions("renderRapiDoc", options, {
    own: RENDER_OWN_OPTIONS,
    attributes: [...Object.keys(ELEMENT_DEFAULTS), ...SPEC_OPTIONS],
    passThrough: true,
  });
  const { spec, outputMode = "dsd", includeStyles = true, inlineSpec = true } = o;

  // What the caller passed for the element: booleans as the attribute's text
  const passed = {};
  for (const [name, value] of Object.entries(o)) {
    if (!RENDER_OWN_OPTIONS.includes(name)) {
      passed[name] = typeof value === "boolean" ? String(value) : value;
    }
  }
  // Plain HTML has no <rapi-doc> to take it over
  const isStatic = outputMode === "html" || outputMode === "light";
  const settings = { ...ELEMENT_DEFAULTS, ...(isStatic ? STATIC_DEFAULTS : {}), ...passed };
  settings.layout ||= defaultLayoutOf(settings.renderStyle);
  const { renderStyle, layout, theme, colorScheme, schemaStyle } = settings;

  const resolvedSpec = await resolveSpecInput(spec, pick(o, SPEC_OPTIONS));
  const serializedBody = renderBody(resolvedSpec, settings, {
    isStatic,
    focusedElementId: o.focusedElementId,
  });

  if (isStatic) {
    const scopeClass = "rapidoc-prerender-container";
    const cssText = includeStyles
      ? `<style>${getPrerenderCss({ scope: `.${scopeClass}` })}</style>`
      : "";
    return `<div class="${scopeClass}" data-theme="${escapeHtml(theme)}" data-color-scheme="${escapeHtml(colorScheme)}" data-render-style="${escapeHtml(renderStyle)}" data-layout="${escapeHtml(layout)}" data-schema-style="${escapeHtml(schemaStyle)}">
${cssText}
${serializedBody}
</div>`;
  }

  // Default: Declarative Shadow DOM (DSD)
  const cssText = includeStyles ? `<style>${getPrerenderCss()}</style>` : "";
  const specScript =
    inlineSpec !== false && typeof spec === "object" && spec !== null
      ? `  <script type="application/json" slot="rapidoc-spec">${JSON.stringify(spec).replace(/</g, "\\u003c")}</script>\n`
      : "";

  // Only what the caller passed: for everything else the element's defaults apply, as rendered above
  const attrsMap = new Map();
  for (const [name, value] of Object.entries(passed)) {
    attrsMap.set(
      toAttributeName(name),
      typeof value === "object" ? JSON.stringify(value) : String(value),
    );
  }
  if (typeof spec === "string" && isHttpUrl(spec.trim())) {
    attrsMap.set("spec-url", spec.trim());
  }

  const attrsString = Array.from(attrsMap.entries())
    .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
    .join("");

  return `<rapi-doc${attrsString}>
${specScript}  <template shadowrootmode="open">
${cssText}
${serializedBody}
  </template>
</rapi-doc>`;
}

/**
 * Pre-renders one operation as light-DOM HTML with its own styles, for a guide or a blog post.
 *
 * @param {Object} options
 * @param {string|Object} options.spec - File path, URL, JSON or YAML text, or object
 * @param {string} options.path - The operation's path (e.g. '/pet/{petId}'), matched exactly
 * @param {string} options.method - The HTTP method, in any case
 * @param {'read'|'view'} [options.renderStyle='read']
 * @param {'row'|'column'} [options.layout='column']
 * @param {string} [options.theme='amber'] - A preset or a hex color
 * @param {'dark'|'light'|'system'} [options.colorScheme='dark']
 * @param {boolean} [options.includeStyles=true] - Prepend the scoped CSS
 * @param {boolean|string} [options.allowTry=false]
 * @param {'table'|'tree'} [options.schemaStyle='table']
 * @param {string} [options.language='en']
 * @param {Object|string} [options.labels]
 * @returns {Promise<string>} HTML
 */
export async function renderEndpoint(options) {
  const o = readOptions("renderEndpoint", options, {
    own: ["spec", "path", "method", "includeStyles"],
    attributes: [
      "renderStyle",
      "layout",
      "theme",
      "colorScheme",
      "allowTry",
      "schemaStyle",
      ...LANGUAGE_OPTIONS,
      ...SPEC_OPTIONS,
    ],
  });
  const {
    spec,
    path: targetPathStr,
    method: targetMethodStr,
    renderStyle = "read",
    layout = "column",
    theme = DEFAULT_THEME,
    colorScheme = "dark",
    includeStyles = true,
    allowTry = false,
    schemaStyle = "table",
  } = o;

  if (!targetPathStr || !targetMethodStr) {
    throw new Error("Both `path` and `method` are required for renderEndpoint().");
  }

  const normalizedMethod = targetMethodStr.toLowerCase().trim();
  const resolvedSpec = await resolveSpecInput(spec, pick(o, SPEC_OPTIONS));

  // Search across tags for matching operation
  let matchedPath = null;
  let matchedTagName = "";
  let matchedTagDescription = "";
  let isFirstOperation = false;

  for (const tag of resolvedSpec.tags || []) {
    const foundIdx = (tag.paths || []).findIndex(
      (p) => p.path === targetPathStr && p.method.toLowerCase() === normalizedMethod,
    );
    if (foundIdx !== -1) {
      matchedPath = tag.paths[foundIdx];
      // The heading shows what the navigation shows: x-displayName, the 3.2 summary, else the name
      matchedTagName = tagTitle(tag, textsFor(o));
      matchedTagDescription = tag.description || "";
      isFirstOperation = foundIdx === 0;
      break;
    }
  }

  if (!matchedPath) {
    throw new Error(
      `Endpoint not found in spec: ${targetMethodStr.toUpperCase()} ${targetPathStr}`,
    );
  }

  const settings = {
    ...ELEMENT_DEFAULTS,
    ...STATIC_DEFAULTS,
    renderStyle,
    layout,
    theme,
    colorScheme,
    schemaStyle,
    allowTry: String(allowTry),
    ...pick(o, LANGUAGE_OPTIONS),
  };
  const context = {
    ...settings,
    isStaticHtml: true,
    resolvedSpec,
    config: configOf(settings),
    texts: textsFor(settings),
    selectedServer: resolvedSpec.servers?.[0],
  };

  const renderedTemplate = expandedEndpointBodyTemplate.call(
    context,
    matchedPath,
    matchedTagName,
    matchedTagDescription,
    isFirstOperation,
  );
  const serializedHtml = createRenderer({ isStatic: true })(renderedTemplate);

  const containerClass = "rapidoc-endpoint-container";
  const cssText = includeStyles
    ? `<style>${getPrerenderCss({ scope: `.${containerClass}` })}</style>`
    : "";

  return `<div class="${containerClass} ${escapeHtml(renderStyle)}-mode" data-theme="${escapeHtml(theme)}" data-color-scheme="${escapeHtml(colorScheme)}">
${cssText}
${serializedHtml}
</div>`;
}

/**
 * Pre-renders one schema as light-DOM HTML with its own styles.
 *
 * @param {Object} options
 * @param {Object|string} options.schema - A JSON Schema object, or a name under `components.schemas` of `spec`
 * @param {Object|string} [options.spec] - The spec a schema name is looked up in
 * @param {'table'|'tree'} [options.schemaStyle='table']
 * @param {number} [options.schemaExpandLevel=99999] - How many levels start expanded
 * @param {string} [options.theme='amber'] - A preset or a hex color
 * @param {'dark'|'light'|'system'} [options.colorScheme='dark']
 * @param {boolean} [options.includeStyles=true] - Prepend the scoped CSS
 * @param {string} [options.language='en']
 * @param {Object|string} [options.labels]
 * @returns {Promise<string>} HTML
 */
export async function renderSchema(options) {
  const {
    schema,
    spec,
    schemaStyle = "table",
    schemaExpandLevel = 99999,
    theme = DEFAULT_THEME,
    colorScheme = "dark",
    includeStyles = true,
    ...languageOptions
  } = readOptions("renderSchema", options, {
    own: ["schema", "spec", "includeStyles"],
    attributes: ["schemaStyle", "schemaExpandLevel", "theme", "colorScheme", ...LANGUAGE_OPTIONS],
  });

  let resolvedSchema = schema;

  if (typeof schema === "string") {
    if (!spec) {
      throw new Error(`When schema is a string name ('${schema}'), options.spec must be provided.`);
    }
    const resolvedSpec = await resolveSpecInput(spec);
    let schemaObj = (typeof spec === "object" && spec.components?.schemas?.[schema]) || null;
    if (!schemaObj) {
      const schemasGroup = (resolvedSpec.components || []).find((c) => c.name === "Schemas");
      const found = (schemasGroup?.subComponents || []).find((sc) => sc.name === schema);
      schemaObj = found?.component;
    }
    if (!schemaObj) {
      throw new Error(`Schema '${schema}' not found in spec components.schemas.`);
    }
    resolvedSchema = schemaObj;
  }

  if (!resolvedSchema || typeof resolvedSchema !== "object") {
    throw new Error("Invalid schema provided to renderSchema().");
  }

  const texts = textsFor(languageOptions);
  const ast = schemaToAST(resolvedSchema);
  const view =
    schemaStyle === "tree"
      ? html`<schema-tree .texts="${texts}" .data="${ast}" .schemaExpandLevel="${schemaExpandLevel}"></schema-tree>`
      : html`<schema-table .texts="${texts}" .data="${ast}" .schemaExpandLevel="${schemaExpandLevel}"></schema-table>`;
  const serializedHtml = createRenderer({ isStatic: true })(view);

  const containerClass = "rapidoc-schema-container";
  const cssText = includeStyles
    ? `<style>${getPrerenderCss({ scope: `.${containerClass}` })}</style>`
    : "";

  return `<div class="${containerClass}" data-theme="${escapeHtml(theme)}" data-color-scheme="${escapeHtml(colorScheme)}">
${cssText}
${serializedHtml}
</div>`;
}
