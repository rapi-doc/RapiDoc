// Generated from the element sources by scripts/rapidoc-metadata.js. Do not edit.

/** The attributes of `<rapi-flow>`, as written in HTML: every value is a string. */
export interface RapiFlowAttributes {
  /** URL of the Arazzo spec (Arazzo 1.x), YAML or JSON. */
  "arazzo-url"?: string;
  /** true shows a box above the diagram to load any Arazzo spec by URL (YAML or JSON; the server must allow cross-origin requests). Loading one shows its first workflow. The element then manages the Arazzo spec: with for, whenever the Arazzo spec changes (from the box or arazzo-url), each paired element loads its OpenAPI source, unless it already shows that OpenAPI spec, so steps resolve and runs go to that API. */
  "allow-arazzo-url-load"?: "true" | "false";
  /** Replaces the URL of the first OpenAPI source description. Other sources are fetched relative to the Arazzo spec. */
  "openapi-url"?: string;
  /** id of a <rapi-doc> or <rapi-doc-mini> on the page, or several ids separated by spaces, one element per OpenAPI source of the Arazzo spec. Each element supplies its source's OpenAPI spec, server, credentials and mock; clicking a step shows its operation in the element of its source. An element is paired with the source its arazzo-source attribute names, else the source whose URL it has loaded, else the next source not paired yet. A paired <rapi-doc-mini> gets filter-operations: the shown workflow's operations of its source, in step order. */
  "for"?: string;
  /** The workflow to show. With several workflows, a picker in the header switches between them. */
  "workflow-id"?: string;
  /** How the reader picks one of the document's workflows. dropdown: a dropdown above the diagram. sidebar: a list of every workflow in a column beside the diagram, with its summary and, with a recorded run, its result; where the element is narrower than 720px, the dropdown instead. Either way, with a recorded run each workflow is marked with its result: ✓ passed, ✗ failed, ⚠ could not run, – skipped, ○ not in the report. none: no picker; the page chooses the workflow with workflow-id, and the element shows its id. */
  "workflow-picker"?: "dropdown" | "sidebar" | "none";
  /** Shows the workflow's title (its summary, else its id) and description above the diagram. With false, for a page that has its own heading, they go; the picker stays (workflow-picker="none" hides it), and with neither, nor another control above the diagram, nothing is left there. */
  "show-info"?: "true" | "false";
  /** true keeps the shown workflow and the selected step in the page's address as query parameters, ?workflow=<id>&step=<id>, so a link opens that workflow with that step selected and scrolled into view. It uses the query string, not the hash, which <rapi-doc> keeps for its operations; the address is replaced (no history entries) and history.state is kept for the page's router. Set it on one element per page. */
  "update-route"?: "true" | "false";
  /** expanded shows each step's inputs and actions in its box; compact shows the operation, the values that come from the inputs or earlier steps, and the gotos and retries whose lines leave the box; minimal shows only each step's name, method and path, in smaller boxes. */
  "view"?: "expanded" | "compact" | "minimal";
  /** true shows the Minimal / Compact / Expanded picker, three icons beside the diagram's top right corner, so the reader can change view. */
  "show-view-picker"?: "true" | "false";
  /** true shows the source panel above the workflow: the Arazzo spec's URL and the API sources it names, each with its OpenAPI spec's URL. With allow-arazzo-url-load, the box that loads an Arazzo spec by URL shows either way; this adds the API sources under it. */
  "show-source-panel"?: "true" | "false";
  /** Brand color preset, or a custom brand color as a hex code. Each preset defines a dark and a light palette. */
  "theme"?: "ember" | "carbon" | "cobalt" | "jade" | "indigo" | "amber" | (string & {});
  /** Base color scheme mode. 'system' automatically matches the user's OS preference. 'auto' follows the host page: it reads the page's CSS color-scheme (for example :root[data-theme='light'] { color-scheme: light }, as Starlight sets it) and updates when the page switches theme; when the page declares none, it falls back to the OS preference. */
  "color-scheme"?: "dark" | "light" | "system" | "auto";
  /** false turns off live runs: no inputs form or Run button, so no request is sent. A recorded run (report-url) still shows. */
  "allow-try"?: "true" | "false";
  /** Base URL the first OpenAPI source's requests go to in runs, instead of the server its paired element selected or the OpenAPI spec's first server. */
  "server-url"?: string;
  /** true says the server runs go to is a mock that picks its response status from a Prefer: code= header, such as rapidoc mock or Prism. The run panel then shows Mock Response Status, sent with each step's request, and the button reads "RUN WORKFLOW (Mock)". Not needed when the paired elements have mock-server="true"; against a real API, leave it off: the header is ignored. */
  "server-is-mock"?: "true" | "false";
  /** URL of a recorded run to show: the report.json or run.har that rapidoc flow run writes (its junit.xml is not read: it holds no requests or responses). The shown workflow's run is drawn on the diagram (each step passed, failed or skipped, and its attempts) and listed in the run panel as the Recorded run, with the request and response of each attempt; clicking a step opens its entries. The panel then shows no inputs form: Run live sets the recorded run aside and runs here, and Show recorded run brings it back. */
  "report-url"?: string;
  /** true shows a report file (report.json or run.har) dropped on the element as report-url does. */
  "allow-report-drop"?: "true" | "false";
  /** true shows an Export MCP Server button that downloads an MCP server with one tool per workflow of the Arazzo spec (every one the runtime can run), and no tool per operation. Its steps call every API source of the Arazzo spec; <rapi-doc>'s own export covers one API's operations. */
  "mcp"?: "true" | "false";
  /** Name of the exported MCP server. Defaults to the Arazzo spec's title. */
  "mcp-server-name"?: string;
  /** Plays the shown workflow through its diagram: a dot travels the lines and step boxes light up as they run, on a layer marked "Simulated". Nothing is sent. happy plays the default path: each step gets the first 2xx its operation documents, a condition on the response body counts as met in success criteria and as not met in an action's criteria. tour plays the default path, then each branch a run could take once (one path per action, two for a retry), with a caption. report replays the run of a loaded report (report-url or a dropped file) as it happened. A scenario tells one story: pay:503,200; ship:409 gives steps their status codes in turn per attempt, pay:bigOrder has a step take one of its actions. Empty: no animation. Every other animate-* attribute does nothing while this one is empty. */
  "animate"?: "happy" | "tour" | "report" | (string & {});
  /** When the animation starts: visible when the element scrolls into view, load at once, manual only from playAnimation() or START on the first box. */
  "animate-start"?: "visible" | "load" | "manual";
  /** How many times the animation plays: a whole number, or infinite. */
  "animate-loop"?: "infinite" | (string & {});
  /** How fast the animation plays, as a multiplier: 2 is twice as fast, 0.5 half as fast. */
  "animate-speed"?: string;
  /** Makes START, on the diagram's first box, a button that plays the animation from the start, with the speed and pause beside it. With false, an animation that plays for more than 5 seconds needs a way to pause it on the page (WCAG 2.2.2): call pauseAnimation(). */
  "animate-controls"?: "true" | "false";
}

/** The events `<rapi-flow>` dispatches. */
export interface RapiFlowEventMap extends HTMLElementEventMap {
  /** The Arazzo spec and its sources are loaded (a recorded run loading does not fire it). e.detail is { doc, problems }; problems lists validation findings. */
  "after-load": CustomEvent;
  /** A step box is clicked or activated with the keyboard. e.detail is { workflowId, stepId, operation, workflowRef }. */
  "step-click": CustomEvent;
  /** The reader picked another workflow, from the dropdown or the sidebar. e.detail is { workflowId }. */
  "workflow-change": CustomEvent;
  /** The reader switched the view: minimal, compact or expanded. e.detail is { view }. */
  "view-change": CustomEvent;
  /** Before each request of a run, retries included (one event per attempt), with the credentials applied. e.detail is { workflowId, stepId, attempt, operation, inputs, request }; changing request (url, headers, body) changes what is sent, and e.preventDefault() stops the run there. */
  "before-step": CustomEvent;
  /** After each response of a run and its success criteria. e.detail is { workflowId, stepId, attempt, operation, inputs, request, response, outcome, failedCriterion, outputs, checks }, copies the run doesn't read back: outcome is success or failure, and checks lists every check made on the response, passed or not. */
  "after-step": CustomEvent;
  /** A run of the workflow finished. e.detail is { workflowId, inputs, result, trace }: result is the MCP tool result, and trace has one entry per step attempt with its request and response. */
  "after-workflow": CustomEvent;
  /** The animation enters a step's box (animate). e.detail is { workflowId, stepId, attempt, outcome, path }: outcome is how the step ends, passed or failed, and path the index of the tour's path (0 otherwise). A page can highlight its text about the step being played. */
  "animate-step": CustomEvent;
  /** Each path of animate="tour" starts: the default path, then each branch a run could take. e.detail is { index, count, label, caption }: label is its short name (Retry · recovers), caption the whole sentence. */
  "animate-path": CustomEvent;
  /** The animation's last loop finished. e.detail is { loops }. */
  "after-animate": CustomEvent;
}

/** The `<rapi-flow>` element. Method arguments and results are not typed yet. */
export declare class RapiFlowElement extends HTMLElement {
  /** Shows a recorded run of rapidoc flow run: its report.json or run.har, as text or parsed, as report-url does. name is shown above the log. Returns false, and says why in the run panel, when it is neither. */
  showReport(report?: any, name?: any): any;
  /** Loads the Arazzo spec and its OpenAPI sources. Fires after-load when done. */
  load(): any;
  /** Shows an Arazzo document given as an object or as YAML or JSON text, instead of one fetched from arazzo-url, for pages that read their documents themselves (an attachment, a file picker, an editor). options.url is the address it is given for (default arazzo.yaml, relative to the page): its source descriptions resolve against it. options.sources gives the documents they name, objects or text, each keyed by its source description's name or by its URL (relative to options.url); an Arazzo source's own sources can be given by URL too. Any document not given is fetched as usual. When this element follows the document (allow-arazzo-url-load), it hands paired elements the given specs; otherwise the page loads them, as with arazzo-url. The given documents are read from memory at those addresses until the next call, also when a step opens another of them. Resolves once loaded (after after-load); rejects if a given document is not valid YAML or JSON. */
  loadArazzo(arazzo?: any, options?: any): any;
  /** Starts the animation, or resumes it after a pause, clearing the selected step. Needs animate. */
  playAnimation(): any;
  /** Pauses the animation where it is. */
  pauseAnimation(): any;
  /** Plays the animation again from its first move. */
  replayAnimation(): any;
  /** Builds the MCP server of the document's workflows: { manifest, files, budget, hostConfig, problems }, as <rapi-doc>'s generateMcpServer, with one tool per workflow the runtime can run and none per operation; problems says why a workflow was left out. Null until the document and its first source are loaded. */
  generateMcpServer(): any;
  /** Downloads that server as <server-name>-mcp.zip. */
  downloadMcpServer(): any;
  addEventListener<K extends keyof RapiFlowEventMap>(
    type: K,
    listener: (this: RapiFlowElement, ev: RapiFlowEventMap[K]) => any,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof RapiFlowEventMap>(
    type: K,
    listener: (this: RapiFlowElement, ev: RapiFlowEventMap[K]) => any,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}

/** Importing `rapidoc/flow` registers `<rapi-flow>`. */
declare const _default: typeof RapiFlowElement;
export default _default;

declare global {
  interface HTMLElementTagNameMap {
    "rapi-flow": RapiFlowElement;
  }
}
