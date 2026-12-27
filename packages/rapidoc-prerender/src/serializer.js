/**
 * Isomorphic HTML serializer for Lit TemplateResult in Node.js, Bun, and SSR/SSG runtimes.
 *
 * Flattens declarative Lit templates into pure, static HTML strings without requiring
 * a browser window, headless browser, or full DOM emulator (JSDOM/HappyDOM).
 */

import { CSSResult } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";

// Minimal polyfill for customElements registry in pure Node/Bun environments
if (typeof globalThis.customElements === "undefined") {
  globalThis.customElements = {
    define: () => {},
    get: () => undefined,
    whenDefined: () => Promise.resolve(),
  };
}

/**
 * Escapes characters for HTML text nodes and attribute values to prevent injection.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (typeof str !== "string") return String(str ?? "");
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escapes characters for HTML text nodes (quotes are left as is, since they are inert in text).
 * @param {string} str
 * @returns {string}
 */
function escapeText(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Directives whose value is inserted as markup, matching Lit's behavior in the browser.
 * Matched by the static `directiveName` (survives minification, unlike class names).
 */
const RAW_MARKUP_DIRECTIVES = new Set(["unsafeHTML", "unsafeSVG"]);
const KEYED = keyed(null, null)._$litDirective$;
const REPEAT = repeat([], () => "")._$litDirective$;

/** The value of a property binding: `live(value)` is its value, `guard(deps, fn)` what fn returns. */
const unwrapDirective = (value) => {
  if (typeof value?._$litDirective$ !== "function") return value;
  const [first, fn] = value.values || [];
  return typeof fn === "function" ? fn() : first;
};

const ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x21a9;": "↩",
};
const unescapeHtml = (text) => text.replace(/&(?:amp|lt|gt|quot|#39|#x21a9);/g, (m) => ENTITIES[m]);

/** The attributes of a start tag this file wrote (`<tag a="..." b`). */
function parseAttributes(startTag) {
  const attributes = {};
  for (const [, name, value = ""] of startTag.matchAll(/\s([\w:-]+)(?:="([^"]*)")?/g)) {
    attributes[name] = unescapeHtml(value);
  }
  return attributes;
}

/** Request fields, whose value a template sets as a property and a reader should see */
const FIELD_TAGS = new Set(["input", "textarea", "tag-input"]);

/**
 * Inside a component (`options.fields` is set), attributes only its script reads: the `data-*` of
 * fields and buttons, and the ids of fields, which repeat in every operation.
 */
const SCRIPT_ATTRIBUTE = /\s(data-[\w-]+|id)="[^"]*$/;

/**
 * Recursively serializes a Lit TemplateResult, directive, CSSResult, primitive, or array
 * into a pure static HTML string.
 *
 * - Event listeners (`@click="..."`) are stripped.
 * - Non-attribute property bindings (`.prop="..."`) are stripped, except a true `.checked`.
 * - Boolean attributes (`?disabled="..."`) are converted to standard HTML attributes if truthy, or omitted if falsy.
 * - Strings from plain bindings are HTML-escaped, as Lit does in the browser (`&<>` in text,
 *   plus quotes in attribute values). Unquoted attribute bindings (`value=${x}`) are quoted.
 * - Lit directives (`unsafeHTML`, `ifDefined`, `guard`) are evaluated transparently; only
 *   `unsafeHTML` / `unsafeSVG` values are inserted as raw markup. An attribute whose whole value is
 *   `nothing` (e.g. `ifDefined(undefined)`) is omitted.
 * - CSSResult instances (`css\`...\``) are resolved via their `.cssText` property.
 *
 * @param {any} result - The value or TemplateResult to serialize.
 * @param {Object} [options]
 * @param {boolean} [options.stripComments=false] - Whether to strip HTML comments.
 * @param {{has: Function, render: Function}} [options.components] - Custom elements to write out: for a
 *   tag it `has`, `render(tag, attributes, properties)` gives `{ tag, attributes, inner }`. Without it an
 *   element is an empty tag.
 * @param {Object[]} [options.fields] - Set inside a component: filled with its request fields, as
 *   `{ hasExample, hasValue }`, whose values are then written too
 * @returns {string} Serialized HTML string.
 */
export function renderTemplateToString(result, options = {}) {
  return serializeValue(result, options, false);
}

/**
 * Finishes the start tag `open` at the `>` in `str`: a component is written out in place of its (empty)
 * element, and a field gets its value.
 *
 * @returns {{ out: string, rest: string }} The HTML so far, and what of `str` is still to be written
 */
function closeStartTag(open, out, str, end, options) {
  const { tag, field, properties } = open;
  if (field) {
    const { value } = properties;
    field.hasValue = Array.isArray(value) ? value.length > 0 : String(value ?? "") !== "";
  }
  if (!open.isComponent) {
    const value = String(properties.value ?? "");
    if (!value) return { out, rest: str };
    if (tag === "textarea") {
      // The parser drops one line break after the start tag
      return {
        out: `${out}${str.slice(0, end + 1)}\n${escapeText(value)}`,
        rest: str.slice(end + 1),
      };
    }
    return { out: `${out} value="${escapeHtml(value)}"`, rest: str };
  }

  const endTag = `</${tag}>`;
  const endTagAt = str.indexOf(endTag, end);
  if (endTagAt === -1) throw new Error(`<${tag}> must be closed right after its start tag.`);
  const startTag = out.slice(open.start) + str.slice(0, end);
  const element = options.components.render(tag, parseAttributes(startTag), properties);
  const attributes = Object.entries(element.attributes)
    .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
    .join("");
  return {
    out: `${out.slice(0, open.start)}<${element.tag}${attributes}>${element.inner}</${element.tag}>`,
    rest: str.slice(endTagAt + endTag.length),
  };
}

/**
 * @param {any} result
 * @param {Object} options
 * @param {boolean} inAttribute - Whether the value is bound inside an attribute value.
 * @returns {string}
 */
function serializeValue(result, options, inAttribute) {
  if (result == null) {
    return "";
  }

  if (typeof result === "string") {
    return inAttribute ? escapeHtml(result) : escapeText(result);
  }

  // Lit writes a boolean as text too, and an example's values are booleans at times
  if (["number", "bigint", "boolean"].includes(typeof result)) {
    return String(result);
  }

  if (typeof result === "symbol") {
    return "";
  }

  if (Array.isArray(result)) {
    return result.map((item) => serializeValue(item, options, inAttribute)).join("");
  }

  // The three kinds of object below are recognised by marks only Lit's own code can set, never by their
  // shape: a value from a spec is JSON, and JSON holding "strings" and "values" (or "cssText") must not be
  // read as markup. Any other object is not something a template renders, so it gives nothing.

  // Handle Lit CSSResult (css`...`). Its `_$cssResult$` mark is a plain `true`, which JSON can carry, so
  // the class is what counts.
  if (result instanceof CSSResult) {
    return result.cssText;
  }

  // Handle Lit directives (unsafeHTML, guard, live): `_$litDirective$` is the directive's class
  if (typeof result === "object" && typeof result._$litDirective$ === "function") {
    // unsafeHTML(str) / unsafeSVG(str): inserted as markup, never escaped
    if (RAW_MARKUP_DIRECTIVES.has(result._$litDirective$.directiveName)) {
      const markup = result.values?.[0];
      return typeof markup === "string" ? markup : serializeValue(markup, options, inAttribute);
    }
    // keyed(key, value)
    if (result._$litDirective$ === KEYED) {
      return serializeValue(result.values[1], options, inAttribute);
    }
    // repeat(items, keyFn, template) and repeat(items, template)
    if (result._$litDirective$ === REPEAT) {
      const [items, keyFn, template = keyFn] = result.values;
      return serializeValue([...items].map(template), options, inAttribute);
    }
    // guard([deps], () => fn)
    if (result.values && typeof result.values[1] === "function") {
      return serializeValue(result.values[1](), options, inAttribute);
    }
    // live(value) and other value-passing directives
    if (result.values && result.values.length > 0) {
      return serializeValue(result.values[0], options, inAttribute);
    }
    return "";
  }

  // Handle Lit TemplateResult (html`...`): `strings` is a template strings array, which has `raw`
  if (
    typeof result === "object" &&
    result._$litType$ !== undefined &&
    Array.isArray(result.strings) &&
    Array.isArray(result.strings.raw) &&
    Array.isArray(result.values)
  ) {
    let out = "";
    let skipNextLeadingQuote = false;
    // Whether the parser position is inside a start tag (between `<` and `>`), so a binding is an attribute value
    let inTag = false;
    // The start tag being written, when it needs more than its text: a component, or a request field
    let open = null;

    for (let i = 0; i < result.strings.length; i++) {
      let str = result.strings[i];
      const lastOpen = str.lastIndexOf("<");
      const lastClose = str.lastIndexOf(">");
      if (lastOpen !== lastClose) {
        inTag = lastOpen > lastClose;
      }

      // Strip matching quote from previous expression if skipped
      if (skipNextLeadingQuote) {
        if (str.startsWith('"') || str.startsWith("'")) {
          str = str.slice(1);
        }
        skipNextLeadingQuote = false;
      }

      if (open) {
        const end = str.indexOf(">");
        if (end !== -1) {
          const closed = closeStartTag(open, out, str, end, options);
          out = closed.out;
          str = closed.rest;
          open = null;
        }
      }
      if (inTag && lastOpen !== -1 && options.components) {
        const start = str.lastIndexOf("<");
        const tag = str.slice(start).match(/^<([a-z][\w-]*)/)?.[1];
        const isComponent = options.components.has(tag);
        if (isComponent || (options.fields && FIELD_TAGS.has(tag))) {
          open = { tag, isComponent, start: out.length + start, properties: {}, field: null };
          if (options.fields && FIELD_TAGS.has(tag)) {
            open.field = { hasExample: false, hasValue: false };
            options.fields.push(open.field);
          }
        }
      }

      if (i < result.values.length) {
        const val = result.values[i];

        // 1. Event bindings: e.g. @click="..." or @click=...
        const eventMatch = str.match(/@([\w.-]+)=(["']?)$/);
        if (eventMatch) {
          str = str.slice(0, eventMatch.index).trimEnd();
          if (eventMatch[2]) {
            skipNextLeadingQuote = true;
          }
          out += str;
          continue;
        }

        // 2. Property bindings: e.g. .config="..." or .config=...
        const propMatch = str.match(/\.([\w.-]+)=(["']?)$/);
        if (propMatch) {
          if (open) open.properties[propMatch[1]] = unwrapDirective(val);
          str = str.slice(0, propMatch.index).trimEnd();
          if (propMatch[2]) {
            skipNextLeadingQuote = true;
          }
          // A checked box or option is part of what the page shows
          out += propMatch[1] === "checked" && unwrapDirective(val) ? `${str} checked` : str;
          continue;
        }

        // 3. Boolean attributes: e.g. ?disabled="..." or ?disabled=...
        const boolMatch = str.match(/\?([\w.-]+)=(["']?)$/);
        if (boolMatch) {
          const attrName = boolMatch[1];
          const hasQuote = Boolean(boolMatch[2]);
          str = str.slice(0, boolMatch.index).trimEnd();
          if (hasQuote) {
            skipNextLeadingQuote = true;
          }
          const isTruthy = Boolean(val && val !== "false");
          out += str + (isTruthy ? ` ${attrName}` : "");
          continue;
        }

        const scriptMatch = options.fields && inTag && str.match(SCRIPT_ATTRIBUTE);
        if (scriptMatch && result.strings[i + 1]?.startsWith('"')) {
          if (open?.field && scriptMatch[1] === "data-example") {
            open.field.hasExample = serializeValue(val, options, true) !== "";
          }
          out += str.slice(0, scriptMatch.index);
          skipNextLeadingQuote = true;
          continue;
        }

        // 4. Regular attribute or text node
        const attrMatch = inTag ? str.match(/\s[^\s"'>/=]+=(["']?)$/) : null;
        if (
          attrMatch &&
          typeof val === "symbol" &&
          (!attrMatch[1] || result.strings[i + 1]?.startsWith(attrMatch[1]))
        ) {
          // `nothing` (e.g. ifDefined(undefined)) as the whole attribute value removes the attribute, as Lit does
          out += str.slice(0, attrMatch.index);
          skipNextLeadingQuote = Boolean(attrMatch[1]);
          continue;
        }
        if (attrMatch && !attrMatch[1]) {
          // Unquoted attribute binding: quote it so an escaped value cannot break out into new attributes
          out += `${str}"${serializeValue(val, options, true)}"`;
        } else {
          out += str;
          out += serializeValue(val, options, inTag);
        }
      } else {
        out += str;
      }
    }

    if (options.stripComments) {
      out = out.replace(/<!--[\s\S]*?-->/g, "");
    }

    return out;
  }

  return "";
}

export default renderTemplateToString;
