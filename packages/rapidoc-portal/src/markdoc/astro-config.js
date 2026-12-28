/**
 * Markdoc config for documentation pages written in Markdoc (`.mdoc`), used by the
 * temp workspace's markdoc.config.mjs.
 *
 * It extends Starlight's Markdoc preset (aside, tabs/tabitem, steps, cardgrid, code, ...) and adds
 * the portal's tags, rendered with Starlight components so they look and behave like the rest of
 * the docs. This is the one definition of the portal's tags.
 */

import Markdoc from "@markdoc/markdoc";
import { component } from "@astrojs/markdoc/config";
import starlightMarkdoc from "@astrojs/starlight-markdoc";
import { CALLOUT_TYPES } from "../components/callout-types.js";
import { URL_ATTRIBUTES } from "../engine/base-links.js";
import { withBase } from "../components/base-path.js";

/**
 * Names of attributes before 3.0. A page that still uses one stops the build, as any unknown attribute does; this
 * adds the new name to the message.
 */
const RENAMED = {
  workflow: {
    document: "arazzo-id",
    id: "workflow-id",
    showInfo: "show-info",
    viewPicker: "show-view-picker",
  },
  "api-operation": { api: "api-id" },
};

const problem = (id, message) => ({ id, level: "error", message });

function renamedAttributes(node) {
  return Object.entries(RENAMED[node.tag])
    .filter(([name]) => name in node.attributes)
    .map(([name, now]) =>
      problem("attribute-renamed", `${node.tag}: \`${name}\` is now \`${now}\``),
    );
}

/** An operation is named by its id, or by its path and method. */
function validateOperation(node) {
  const { path, method, "operation-id": id } = node.attributes;
  const problems = renamedAttributes(node);
  if (id === undefined && path === undefined) {
    problems.push(
      problem("operation-missing", "api-operation: set `operation-id`, or `path` and `method`"),
    );
  } else if (id !== undefined && (path !== undefined || method !== undefined)) {
    problems.push(
      problem(
        "operation-twice",
        "api-operation: set `operation-id` or `path` and `method`, not both",
      ),
    );
  }
  return problems;
}

const portal = (name) => component("@rapidoc/portal/internal/markdoc-components", name);

/** Raw HTML elements that have the base path: a partial is a document within the page's, so both reach it. */
const withBasePath = new WeakSet();

/**
 * Links and images with paths relative to the portal get the base path the portal is served under
 * (engine/base-links.js does the same for Markdown and MDX).
 */
function baseNodes(base) {
  if (!base) return {};
  const { document, link, image } = Markdoc.nodes;
  return {
    // Raw HTML: Astro sets the `html-tag` tag after this config, so the paths are changed before it runs.
    document: {
      ...document,
      transform(node, config) {
        for (const { tag, attributes } of node.walk()) {
          if (tag !== "html-tag" || !attributes.attrs || withBasePath.has(attributes)) continue;
          withBasePath.add(attributes);
          attributes.attrs = Object.fromEntries(
            Object.entries(attributes.attrs).map(([name, value]) => [
              name,
              URL_ATTRIBUTES.has(name) ? withBase(value, base) : value,
            ]),
          );
        }
        return new Markdoc.Tag(
          document.render,
          node.transformAttributes(config),
          node.transformChildren(config),
        );
      },
    },
    link: {
      ...link,
      transform(node, config) {
        const attributes = node.transformAttributes(config);
        return new Markdoc.Tag(
          "a",
          { ...attributes, href: withBase(attributes.href, base) },
          node.transformChildren(config),
        );
      },
    },
    image: {
      ...image,
      transform(node, config) {
        const attributes = node.transformAttributes(config);
        return new Markdoc.Tag("img", { ...attributes, src: withBase(attributes.src, base) }, []);
      },
    },
  };
}

/**
 * @param {{ base?: string }} [options] - base: the path the portal is served under ('' at the root)
 */
export function portalMarkdocConfig({ base = "" } = {}) {
  const preset = starlightMarkdoc();
  const { fence } = preset.nodes;
  return {
    extends: [preset],
    nodes: {
      ...baseNodes(base),
      // The code frame by default, as in Markdown (starlight-options.js): no empty terminal title bar.
      // `process` is Markdoc's own fence attribute (```md {% process=false %} shows tags without checking
      // them); Starlight's preset leaves it out, so the build would reject it as unknown.
      fence: {
        ...fence,
        attributes: {
          ...fence.attributes,
          frame: { ...fence.attributes.frame, default: "code" },
          process: { type: Boolean, render: false, default: true },
        },
      },
    },
    tags: {
      callout: {
        render: portal("Callout"),
        attributes: {
          type: { type: String, default: "info", matches: CALLOUT_TYPES },
          title: { type: String },
          icon: { type: String },
        },
      },
      // Starlight's Markdoc aside, drawn like {% callout %}
      aside: {
        render: portal("Callout"),
        attributes: {
          type: { type: String, default: "note", matches: CALLOUT_TYPES },
          title: { type: String },
          icon: { type: String },
        },
      },
      tabs: {
        render: portal("Tabs"),
        attributes: { syncKey: { type: String } },
      },
      tab: {
        render: portal("Tab"),
        attributes: { label: { type: String, required: true } },
      },
      steps: { render: portal("Steps") },
      step: {
        render: portal("Step"),
        attributes: { title: { type: String } },
      },
      card: {
        render: portal("Card"),
        attributes: {
          title: { type: String, required: true },
          icon: { type: String },
          href: { type: String },
        },
      },
      "card-grid": {
        render: portal("CardGrid"),
        attributes: {
          columns: { type: Number, default: 3, matches: [1, 2, 3, 4] },
          stagger: { type: Boolean },
        },
      },
      badge: {
        render: portal("Badge"),
        attributes: {
          text: { type: String, required: true },
          variant: { type: String, default: "info" },
          size: { type: String, matches: ["small", "medium", "large"] },
        },
      },
      fields: {
        render: portal("Fields"),
        attributes: { title: { type: String }, subtitle: { type: String } },
      },
      field: {
        render: portal("Field"),
        attributes: {
          name: { type: String, required: true },
          type: { type: String },
          required: { type: Boolean, default: false },
          default: { type: [String, Number, Boolean] },
          values: { type: String },
        },
      },
      icon: {
        render: portal("Icon"),
        selfClosing: true,
        attributes: {
          name: { type: String, required: true },
          size: { type: Number, default: 16, matches: [16, 24] },
          label: { type: String },
          color: { type: String },
          class: { type: String },
        },
      },
      filetree: { ...preset.tags.filetree, render: portal("FileTree") },
      linkcard: { ...preset.tags.linkcard, render: portal("LinkCard") },
      linkbutton: { ...preset.tags.linkbutton, render: portal("LinkButton") },
      workflow: {
        render: portal("Workflow"),
        selfClosing: true,
        validate: renamedAttributes,
        attributes: {
          "arazzo-id": { type: String, required: true },
          "workflow-id": { type: String },
          view: { type: String, matches: ["expanded", "compact", "minimal"] },
          "show-info": { type: Boolean, default: true },
          "show-view-picker": { type: Boolean, default: false },
          animate: { type: String },
          title: { type: String },
        },
      },
      "api-operation": {
        render: portal("ApiOperation"),
        selfClosing: true,
        validate: validateOperation,
        attributes: {
          "api-id": { type: String, required: true },
          "operation-id": { type: String },
          path: { type: String },
          method: { type: String },
          title: { type: String },
          version: { type: String },
          collapsed: { type: Boolean, default: false },
        },
      },
    },
  };
}
