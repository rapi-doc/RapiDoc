import { Modal, router, view } from "@forge/bridge";
import { listOperations, listWorkflows, readSpec, readWorkflows } from "../shared/spec.js";

const message = document.getElementById("message");
const html = document.documentElement;

function colorScheme() {
  const mode = html.dataset.colorMode;
  return mode === "dark" || mode === "light" ? mode : "system";
}

const SHARED = { theme: "cobalt" };

/** One operation, with <rapi-doc-mini>: as tall as its content. */
function operationElement(config) {
  const { operation, display } = config;
  return create("rapi-doc-mini", {
    ...SHARED,
    ...tryAttributes(config),
    "filter-operations": operation,
    "paths-expanded": String(display !== "collapsed"),
  });
}

/**
 * The whole API, with <rapi-doc>: a list of operations that open in place, as tall as its content,
 * or one operation at a time beside the navigation, in a fixed height and scrolling inside.
 */
function referenceElement(config) {
  const { layout, info } = config;
  const isList = layout === "view";
  const element = create("rapi-doc", {
    ...SHARED,
    ...tryAttributes(config),
    "render-style": isList ? "view" : "focused",
    "auto-height": String(isList),
    "show-header": "false",
    "show-info": String(info !== "hide"),
    "allow-authentication": "false",
    "allow-server-selection": "false",
    "update-route": "false",
  });
  if (!isList) element.style.height = "700px";
  return element;
}

/** An Arazzo workflow as a diagram, with <rapi-flow>. No runs: they would call the API. */
function workflowElement({ workflow, view: detail, info, animate }) {
  return create("rapi-flow", {
    ...SHARED,
    // No workflow chosen: all of them, with a picker
    ...(workflow ? { "workflow-id": workflow, "workflow-picker": "none" } : {}),
    view: detail ?? "compact",
    "show-info": String(info !== "hide"),
    "allow-try": "false",
    ...(animate && animate !== "off" ? { animate } : {}),
  });
}

/** Whether TRY is there, answered by the mock in the browser: the app calls no API. */
function tryAttributes({ tryMode }) {
  const mock = String(tryMode === "mock");
  return { "allow-try": mock, "mock-server": mock };
}

function create(name, attributes) {
  const element = document.createElement(name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

/**
 * Opens a link through Confluence, as the frame may neither open tabs nor leave its page. Confluence
 * asks the reader first when the link goes to another site.
 */
function openLink(event) {
  const link = event.composedPath().find((el) => el.localName === "a" && el.hasAttribute("href"));
  if (!link || event.defaultPrevented || link.hasAttribute("download")) return;
  const href = link.getAttribute("href").trim();
  if (/^(#|blob:|data:)/i.test(href)) return;
  event.preventDefault();
  // A path such as "docs/terms" has no page to be relative to: a spec is only an attachment
  if (!/^(https?:|mailto:|\/)/i.test(href)) return;
  // Rejected when the reader decides not to leave
  router.open(href.startsWith("/") ? siteLink(href) : href).catch(() => {});
}

/**
 * A link that starts with a slash: a path of this Confluence site, or, as in "//example.com", the
 * full address of another site, for Confluence to see that it leaves.
 */
function siteLink(href) {
  const here = "https://confluence.invalid";
  const url = new URL(href, here);
  return url.origin === here ? url.pathname + url.search + url.hash : url.href;
}

/**
 * Opens the operation of a step the reader clicks in a Confluence dialog: this same resource, which finds the
 * operation in its context's `modal`. A step without one (it calls a workflow, or its API spec is
 * not attached) is only selected.
 */
function openDetailsOnClick(flow, pageId, ids) {
  let isOpen = false;
  // A value's step name inside a box scrolls to that step, and also fires step-click
  let isJump = false;
  for (const type of ["click", "keydown"]) {
    const note = (e) => (isJump = e.composedPath().some((n) => n.classList?.contains("rf-jump")));
    flow.addEventListener(type, note, { capture: true });
  }
  flow.addEventListener("step-click", ({ detail: { stepId, operation } }) => {
    if (!operation || isOpen || isJump) return;
    // The document on show, which can be another than the macro's after a step opened it
    const source = flow.arazzoDocument.sourceDescriptions.find((s) => s.name === operation.source);
    const attachmentId = ids[source?.url];
    if (!attachmentId) return;
    isOpen = true;
    const closed = () => (isOpen = false);
    new Modal({
      size: "xlarge",
      context: {
        pageId,
        attachmentId,
        operation: `${operation.method.toUpperCase()} ${operation.path}`,
        stepId,
      },
      onClose: closed,
    })
      .open()
      .catch(closed);
  });
}

/** The dialog's top line: the step's name and a Close button. */
function showDialogHeader(stepId) {
  document.getElementById("step").textContent = stepId;
  document.getElementById("close").addEventListener("click", () => view.close());
  document.getElementById("dialog-header").hidden = false;
}

/** Each macro, by its key in manifest.yml: how to make its element and load the attached file. */
const MACROS = {
  "rapidoc-operation": async (config) => {
    if (!config.operation) return null;
    const spec = await readSpec(config.pageId, config.attachmentId);
    if (!listOperations(spec).some((o) => o.id === config.operation)) {
      throw new Error(`${config.operation} is no longer in the OpenAPI spec`);
    }
    await import("./rapidoc-min.js");
    return { element: operationElement(config), load: (el) => el.loadSpec(spec) };
  },
  "rapidoc-reference": async (config) => {
    const spec = await readSpec(config.pageId, config.attachmentId);
    await import("./rapidoc-min.js");
    return { element: referenceElement(config), load: (el) => el.loadSpec(spec) };
  },
  "rapiflow-workflow": async (config) => {
    const { arazzo, sources, ids } = await readWorkflows(config.pageId, config.attachmentId);
    if (config.workflow && !listWorkflows(arazzo).some((w) => w.id === config.workflow)) {
      throw new Error(`The workflow ${config.workflow} is no longer in the Arazzo spec`);
    }
    await import("./rapidoc-flow-min.js");
    const element = workflowElement(config);
    if (config.details !== "off") openDetailsOnClick(element, config.pageId, ids);
    return { element, load: (el) => el.loadArazzo(arazzo, { sources }) };
  },
};

async function show() {
  await view.theme.enable();
  const { extension, moduleKey } = await view.getContext();
  // In the dialog a workflow's step opened, which shows an operation as that macro does
  const dialog = extension.modal?.operation ? extension.modal : null;
  if (dialog) showDialogHeader(dialog.stepId);
  const config = dialog ?? extension.config ?? {};
  const key = dialog ? "rapidoc-operation" : moduleKey;
  const macro = config.attachmentId && (await MACROS[key](config));
  if (!macro) {
    message.textContent = "Edit this macro to choose what it shows.";
    return;
  }
  const { element, load } = macro;
  // Confluence can switch between light and dark while the page is open
  const followColorMode = () => element.setAttribute("color-scheme", colorScheme());
  followColorMode();
  new MutationObserver(followColorMode).observe(html, { attributeFilter: ["data-color-mode"] });
  // Confluence sizes the frame to its content, but notices only changes to the page's own elements,
  // not those inside RapiDoc's shadow DOM: an attribute on the body tells it to measure again
  new ResizeObserver(() => {
    document.body.dataset.contentHeight = element.offsetHeight;
  }).observe(element);
  document.addEventListener("click", openLink);
  message.replaceWith(element);
  await load(element);
}

show().catch((err) => {
  message.textContent = `Could not show the API: ${err.message}`;
});
