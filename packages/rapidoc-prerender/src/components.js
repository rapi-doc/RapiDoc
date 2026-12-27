/**
 * Renders the elements inside an operation (`<api-request>`, `<api-response>`, the schema views, ...) to
 * HTML, from the components themselves, so what is written is what they show in the browser.
 *
 * Their markup goes straight into the page around them, not into shadow roots of their own: a root per
 * element would need the element's styles again in each of them, for every operation. The tag gets
 * another name (`<prerendered-api-request>`), so nothing is upgraded when RapiDoc's script loads: the
 * HTML stays as it is until <rapi-doc> replaces all of it in one go.
 *
 * The HTML has more than the elements show at first: closed tabs and the responses not selected.
 * - For <rapi-doc> (DSD), what shows is exactly what the element shows, and the rest is hidden.
 * - In plain HTML no script answers a click, so tabs and responses are `<details>`.
 */

import { html, css } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { marked } from "marked";
import ApiRequest from "../../rapidoc/src/components/api-request.ts";
import ApiResponse from "../../rapidoc/src/components/api-response.ts";
import JsonTree from "../../rapidoc/src/components/json-tree.ts";
import SchemaTable from "../../rapidoc/src/components/schema-table.ts";
import SchemaTree from "../../rapidoc/src/components/schema-tree.ts";
import TagInput from "../../rapidoc/src/components/tag-input.ts";
import apiCallTemplate from "../../rapidoc/src/templates/api-response-template.js";
import requestBodyTemplate from "../../rapidoc/src/templates/request-body-template.js";
import { inputParametersTemplate } from "../../rapidoc/src/templates/request-params-template.js";
import { allStyles, getBundledCss } from "../../rapidoc/src/styles/css-bundle.js";
import BorderStyles from "../../rapidoc/src/styles/border-styles.js";
import SchemaStyles from "../../rapidoc/src/styles/schema-styles.js";
import { exampleLabel } from "../../rapidoc/src/utils/schema-utils.js";
import { sanitizeHTML } from "../../rapidoc/src/utils/sanitize.js";
import { renderTemplateToString } from "./serializer.js";

const COMPONENTS = {
  "api-request": ApiRequest,
  "api-response": ApiResponse,
  "json-tree": JsonTree,
  "schema-table": SchemaTable,
  "schema-tree": SchemaTree,
  "tag-input": TagInput,
};

const PREFIX = "prerendered-";
/** What of an element's own attributes its HTML keeps: the others are its input, already used. */
const KEPT_ATTRIBUTES = ["class", "style", "part"];

const markdown = (text) => unsafeHTML(sanitizeHTML(marked(text)));
const statusesOf = (responses) => Object.keys(responses || {}).filter((key) => key !== "$$ref");

/**
 * The classes the page around an element and the element itself both use, for different boxes: the page's
 * rules must not reach the inner one, so it has another name.
 */
const OWN_CLASS = /(?<![\w-])(request-panel|response-panel)(?![\w-])/g;
const renameClasses = (text) => text.replace(OWN_CLASS, `${PREFIX}$1`);

/** An element with the attributes and properties a template gives it, ready for `render()`. */
function createElement(Component, attributes, properties) {
  void Component.observedAttributes; // Lit reads the declared properties here; a browser does on define()
  const element = new Component();
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute?.(name, value);
    element.attributeChangedCallback(name, null, value);
  }
  Object.assign(element, properties);
  element.willUpdate(new Map(Object.keys(properties).map((name) => [name, undefined])));
  return element;
}

// --- Plain HTML: what works without a script ------------------------------------------------------

/** One part that opens and closes without a script. */
const detailsTemplate = (label, content, isOpen) =>
  html`<details class="static-details" ?open="${isOpen}"><summary>${label}</summary>${content}</details>`;

/** Stands in for what <api-request> and <api-response> do with buttons; see `staticView` in request-body-template.js. */
const staticView = {
  tabs(element, example, schema) {
    const isSchemaFirst = element.config?.defaultSchemaTab === "schema";
    const { exampleTab, schemaTab } = element.texts;
    const parts = [
      detailsTemplate(exampleTab, example, !isSchemaFirst),
      detailsTemplate(schemaTab, schema, isSchemaFirst),
    ];
    return html`<div part="tab-panel" class="tab-panel col">${isSchemaFirst ? parts.reverse() : parts}</div>`;
  },
  examples(examples = [], texts) {
    if (examples.length === 0) return html`<pre class="example-panel">${texts.noExample}</pre>`;
    return examples.map(
      ({ exampleValue, exampleFormat, exampleDescription, ...example }) => html`
        ${examples.length > 1 ? html`<div class="static-example-label">${exampleLabel(example, texts)}</div>` : ""}
        ${exampleDescription ? html`<div class="m-markdown-small">${markdown(exampleDescription)}</div>` : ""}
        ${
          exampleFormat === "json"
            ? html`<json-tree class="example-panel" .data="${exampleValue}" .texts="${texts}"></json-tree>`
            : html`<pre class="example-panel">${typeof exampleValue === "string" ? exampleValue : JSON.stringify(exampleValue, null, 2)}</pre>`
        }`,
    );
  },
};

function staticRequest(element) {
  element.staticView = staticView;
  const { request_body: body } = element;
  const types = Object.keys(body?.content || {});
  // One body per media type, in place of the drop-down
  const bodies =
    types.length > 1
      ? types.map((type) => ({ ...body, content: { [type]: body.content[type] } }))
      : [body];
  return html`<div class="col regular-font request-panel read-mode">
    ${titleTemplate(element, "request")}
    <div>
      ${inputParametersTemplate.call(element, "path")} ${inputParametersTemplate.call(element, "query")}
      ${bodies.map((oneBody) => {
        element.request_body = oneBody;
        element.selectedRequestBodyType = "";
        element.selectedRequestBodyExample = "";
        return requestBodyTemplate.call(element);
      })}
      ${inputParametersTemplate.call(element, "header")} ${inputParametersTemplate.call(element, "cookie")}
      ${element.allowTry === "false" ? "" : apiCallTemplate.call(element)}
    </div>
  </div>`;
}

function staticResponse(element) {
  const statuses = statusesOf(element.responses);
  return html`<div class="col regular-font response-panel read-mode">
    ${titleTemplate(element, "response")}
    ${statuses.map((status, index) =>
      detailsTemplate(
        status,
        html`${responseIntroTemplate(element, status)}
        ${Object.entries(element.mimeResponsesForEachStatus[status] || {}).map(
          ([type, details]) =>
            html`<div class="static-media-type">${type}</div>
              ${staticView.tabs(element, staticView.examples(details.examples, element.texts), element.mimeSchemaTemplate(details))}`,
        )}`,
        index === 0,
      ),
    )}
  </div>`;
}

function titleTemplate({ callback, texts }, side) {
  const isRequest = side === "request";
  if (callback === "true") {
    return html`<h6 class="rapidoc-heading label-heading tiny-title" part="section-${side}-title heading heading-6">
      ${isRequest ? texts.callbackRequest : texts.callbackResponse}
    </h6>`;
  }
  return html`<h4 class="rapidoc-heading label-heading req-res-title" part="section-${side}-title heading heading-4">
    ${isRequest ? texts.request : texts.response}
  </h4>`;
}

// --- <rapi-doc>: what the element shows, and the rest hidden ----------------------------------------

/** A start tag, with quoted values that may have a `>` in them */
const START_TAG = /<([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi;

/**
 * What is hidden is there to be read, by search engines and tools: its text, elements and links. Classes,
 * tooltips and icons would make it several times larger.
 */
export const hidden = (markup) =>
  `<div style="display:none">${markup
    .replace(/<svg\b[\s\S]*?<\/svg>/g, "")
    .replace(/<button\b[\s\S]*?<\/button>/g, "")
    .replace(/<span class="descr-expand-toggle[^>]*>[^<]*<\/span>/g, "")
    .replace(START_TAG, (tag, name, attributes) => {
      if (name === "span") return "";
      if (name === "img") return attributes.match(/\salt="([^"]*)"/)?.[1] ?? "";
      const link = name === "a" ? attributes.match(/\shref="[^"]*"/)?.[0] : "";
      return `<${name}${link || ""}>`;
    })
    .replaceAll("</span>", "")
    .replace(/<(div|p)>\s*<\/\1>/g, "")
    .replace(/\s+/g, " ")}</div>`;

function responseIntroTemplate(element, status) {
  const response = element.responses[status];
  const headers = element.headersForEachRespStatus[status];
  return html`${response?.summary ? html`<div class="resp-summary">${response.summary}</div>` : ""}
    <div class="resp-descr m-markdown">${markdown(response?.description || "")}</div>
    ${headers?.length > 0 ? element.responseHeaderListTemplate(headers) : ""}`;
}

/** The responses not selected, and the schemas of the one that is while its EXAMPLE tab shows. */
function hiddenResponses(element) {
  const { responses, selectedStatus, selectedMimeType, activeSchemaTab } = element;
  // Media types and statuses often share a schema: it is written once
  const written = new Set();
  const schemasOf = (status) =>
    Object.entries(element.mimeResponsesForEachStatus[status] || {}).map(([type, details]) => {
      const { schema, itemSchema } = responses[status].content?.[type] || {};
      const source = schema || itemSchema;
      if (!source || written.has(source)) return "";
      written.add(source);
      const isShown =
        status === selectedStatus && type === selectedMimeType && activeSchemaTab !== "example";
      return isShown ? "" : html`<div>${type}</div>${element.mimeSchemaTemplate(details)}`;
    });
  const selected = schemasOf(selectedStatus);
  const others = statusesOf(responses).filter((status) => status !== selectedStatus);
  return html`${selected}${others.map((status) => html`<div>${status}</div>${responseIntroTemplate(element, status)}${schemasOf(status)}`)}`;
}

/** The media types of the request body not selected. Those with a schema view are in the page already. */
function hiddenRequestBodies(element) {
  const body = element.request_body;
  const others = Object.keys(body?.content || {}).filter(
    (type) => type !== element.selectedRequestBodyType && /form-urlencoded|form-data/.test(type),
  );
  return others.map((type) => {
    element.request_body = { content: { [type]: body.content[type] } };
    element.selectedRequestBodyType = "";
    const result = requestBodyTemplate.call(element);
    element.request_body = body;
    return result;
  });
}

/**
 * Where a page is so large that schemas in the rest of it are written one level deep. In an API like
 * Stripe's, with 8000 rows to a schema, all of them would be gigabytes. 10 MB.
 */
const FULL_SCHEMAS_LIMIT = 10_000_000;

/**
 * The most one attempt at a page may come to before any of it is taken out again: more would run into the
 * longest string Node has, or its memory, long before it could be a page.
 */
export const MAX_WORK = 50_000_000;

/** Thrown by a renderer once the page is certain to be over its limit; see `renderReferencePage`. */
export class PageTooLarge extends Error {}

/**
 * The renderer of the elements in one page.
 *
 * @param {Object} [options]
 * @param {boolean} [options.isStatic] - For plain HTML, with no script on the page
 * @param {string[]} [options.leaveOut] - Tags whose elements are not written at all
 * @param {number} [options.maxSize=Infinity] - Throws PageTooLarge once the elements come to more characters
 * @returns {(template: any) => string} renderTemplateToString for templates with those elements
 */
export function createRenderer({ isStatic = false, leaveOut = [], maxSize = Infinity } = {}) {
  const serialize = (template, fields) =>
    renderTemplateToString(template, { components, fields, stripComments: Boolean(fields) });

  const content = {
    "api-request"(element) {
      if (element.webhook === "true") element.allowTry = "false"; // as the element does once it is in the page
      if (isStatic) return serialize(staticRequest(element), []);
      // FILL EXAMPLE and CLEAR depend on what the fields hold: taken as filled, and rendered again if not
      element.hasExampleToFill = true;
      element.hasValueToClear = true;
      const fields = [];
      let shown = serialize(element.render(), fields);
      const hasExample = fields.some((field) => field.hasExample);
      const hasValue = fields.some((field) => field.hasValue);
      if (
        element.allowTry === "true" &&
        element.tryStyle !== "dialog" &&
        !(hasExample && hasValue)
      ) {
        element.hasExampleToFill = hasExample;
        element.hasValueToClear = hasValue;
        shown = serialize(element.render(), []);
      }
      const rest = serialize(hiddenRequestBodies(element), []);
      return rest.trim() ? shown + hidden(rest) : shown;
    },
    "api-response"(element) {
      if (isStatic) return serialize(staticResponse(element), []);
      const shown = serialize(element.render(), []);
      const rest = element.responses ? serialize(hiddenResponses(element), []) : "";
      return rest.trim() ? shown + hidden(rest) : shown;
    },
    "json-tree": (element) =>
      isStatic
        ? serialize(
            html`<div class="json-tree">${element.generateTree(element.data, true)}</div>`,
            [],
          )
        : serialize(element.render(), []),
  };

  let schemasSize = 0;
  let written = 0; // by the outermost elements, each with those inside it
  let depth = 0;
  /** An element inside another is not final: `hidden` takes most of its markup out again */
  const checkSize = (size) => {
    if (
      maxSize !== Infinity &&
      written + size > (depth > 0 ? Math.max(maxSize, MAX_WORK) : maxSize)
    )
      throw new PageTooLarge();
  };

  /** What the serializer writes for a tag it finds in `components` */
  const renderElement = (tag, attributes, properties) => {
    if (leaveOut.includes(tag)) return { tag: PREFIX + tag, attributes: {}, inner: "" };
    const isSchema = tag === "schema-tree" || tag === "schema-table";
    const input =
      isSchema && schemasSize > FULL_SCHEMAS_LIMIT
        ? { ...attributes, "schema-expand-level": "1" }
        : attributes;
    const element = createElement(COMPONENTS[tag], input, properties);
    depth += 1;
    const inner = (content[tag]?.(element) ?? serialize(element.render(), [])).replace(
      /^\s*<div\s[^>]*>/, // the element's outermost box
      renameClasses,
    );
    depth -= 1;
    checkSize(inner.length);
    if (depth === 0) written += inner.length;
    if (isSchema) schemasSize += inner.length;
    const kept = KEPT_ATTRIBUTES.filter((name) => attributes[name]);
    return {
      tag: PREFIX + tag,
      attributes: Object.fromEntries(kept.map((name) => [name, attributes[name].trim()])),
      inner,
    };
  };
  const components = { has: (tag) => Object.hasOwn(COMPONENTS, tag), render: renderElement };

  return (template) => renderTemplateToString(template, { components });
}

// --- Styles -----------------------------------------------------------------------------------------

const StaticStyles = css`
  .static-details {
    margin: 8px 0;

    & > summary {
      cursor: pointer;
      padding: 4px 0;
      font-size: var(--font-size-small);
      font-weight: bold;
      color: var(--muted-foreground);
    }
    &[open] > summary {
      color: var(--primary);
    }
  }
  .static-media-type,
  .static-example-label {
    margin-top: 8px;
    font-size: var(--font-size-small);
    color: var(--muted-foreground);
  }
  pre.example-panel {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
`;

// Each has a root of its own in the browser, so the rules for `*` around it do not reach into it
const RootReset = css`
  *,
  *:before,
  *:after {
    box-sizing: revert;
  }
`;

/** What the rules for tabs and parameter fields set around these two, and their own styles do not set back */
const TagReset = {
  "json-tree": css`
    .json-tree .toolbar-btn {
      position: static;
    }
  `,
  "tag-input": css`
    .tags input.editor {
      min-height: 0;
      padding: 3px;
      font: revert;
      font-family: inherit;
      font-size: calc(var(--font-size-small) + 1px);
      line-height: inherit;
      border-color: transparent;
      background: transparent;
      box-shadow: none;
    }
  `,
};

/** Rules `<rapi-doc>` itself does not have, only the elements inside it */
const ELEMENT_ONLY = [BorderStyles, SchemaStyles];

/** The styles only an element has, for its tag; the shared ones are in the page's CSS already. */
function componentCss(tag, Component) {
  const own = [Component.styles]
    .flat(Infinity)
    .filter((sheet) => ELEMENT_ONLY.includes(sheet) || !allStyles.includes(sheet));
  const text = [RootReset, ...own, TagReset[tag], StaticStyles]
    .filter(Boolean)
    .map((sheet) => sheet.cssText)
    .join("\n")
    .replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "") // not allowed in a nested rule
    .replace(/:host\b/g, "&");
  return `${PREFIX}${tag} {\n${renameClasses(text)}\n}`;
}

/**
 * The CSS of the pre-rendered HTML: <rapi-doc>'s own, and that of the elements inside it.
 *
 * @param {Object} [options]
 * @param {string} [options.scope] - A selector to use in place of `:host`, for light-DOM HTML
 * @returns {string}
 */
export function getPrerenderCss({ scope } = {}) {
  const hostCss = getBundledCss({ scope, without: ELEMENT_ONLY }).replace(
    /(?<![\w.#-])api-re(quest|sponse)(?![\w-])/g,
    `${PREFIX}api-re$1`,
  );
  const elementsCss = Object.entries(COMPONENTS).map(([tag, Component]) =>
    componentCss(tag, Component),
  );
  return [hostCss, ...elementsCss].join("\n");
}
