import { css, html, LitElement, nothing, svg, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";

import ThemeTokens, {
  DEFAULT_THEME,
  applyCustomTheme,
  normalizeTheme,
} from "~/styles/theme-tokens";
import FlowStyles from "~/styles/flow-styles";
import { CHIP_CSS } from "~/utils/flow-animation/chip.js";
import InputStyles from "~/styles/input-styles";
import { AutoColorSchemeController } from "~/utils/auto-color-scheme";
import { pickStatusCode } from "~/utils/status-codes.js";
import { buildAnimationPath } from "~/utils/flow-animation/index.js";
import { FlowAnimator } from "~/components/flow-animator.js";
import workflowRuntimeSource from "~/utils/mcp/workflow-runtime.js?raw";
import {
  parseDocument,
  validateArazzo,
  indexOperations,
  indexResolvedSpec,
  buildFlowGraph,
  renderFlowDiagram,
} from "~/utils/arazzo/index.js";
import { baseUrlOf, buildMcpManifest } from "~/utils/mcp/manifest.js";
import { generateMcpServer } from "~/utils/mcp-generator.js";
import { createZip } from "~/utils/mcp/zip.js";
import { createMcpWorkflowRuntime, describeFailure } from "~/utils/mcp/workflow-runtime.js";
import { readRunReport, findRecordedRun } from "~/utils/arazzo/run-report.js";
import { parseWorkflowRef } from "~/utils/arazzo/refs.js";
import { coerceInput } from "~/utils/arazzo/inputs.js";
import {
  MAX_ARAZZO_DEPTH,
  createSourceRegistry,
  loadArazzoSources,
} from "~/utils/arazzo/sources.js";

let instanceCount = 0;

/**
 * Steps a run in the page may take before it stops, retries and gotos included. A goto back to an
 * earlier step loops for as long as its condition holds, which with a mock that always answers the
 * same is for ever; the runtime's own limit (1000) is meant for servers.
 */
const MAX_RUN_STEPS = 50;

/** The OpenAPI source descriptions of an Arazzo spec that can be loaded, in order. */
const openapiSources = (doc): any[] =>
  (doc?.sourceDescriptions || []).filter(
    (s) => s?.name && s?.url && (!s.type || s.type === "openapi"),
  );

/** The speeds the speed chip goes through, in turn */
const SPEEDS = [1, 1.5, 0.5];

/** The report's file in the list's header: an outlined page with a folded corner. */
const FILE_ICON = html`<svg class="flow-tally-icon" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
  <path d="M14 2v6h6" />
</svg>`;

/**
 * How a workflow ended in a recorded run, in the order the tally lists them: its mark (the
 * dropdown, the sidebar, the tally) and its label (the run panel, and what a screen reader says
 * for the mark); the tally's word is the label in lower case ("2 could not run"). A log entry uses
 * the first two for its step.
 */
const RESULTS: Record<string, { mark: string; label: string }> = {
  passed: { mark: "✓", label: "Passed" },
  failed: { mark: "✗", label: "Failed" },
  // a warning sign, not ✗: the workflow never got to test the API (inputs, server, the file);
  // U+FE0E keeps it a text glyph in the theme's color instead of an emoji
  error: { mark: "⚠\uFE0E", label: "Could not run" },
  // in the report, not run: a workflow it depends on failed
  skipped: { mark: "–", label: "Skipped" },
  // the loaded report has no run of it: hollow, so it reads as neither passed nor failed
  notrun: { mark: "○", label: "Not in the report" },
};

/** A log entry's duration: "87 ms", "1.4 s"; nothing when it wasn't measured. */
const formatDuration = (ms?: number) =>
  typeof ms !== "number" ? "" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;

/**
 * `<rapi-flow>`: draws the workflows of an Arazzo spec and can run them. Its doc comments are
 * read like those of `<rapi-doc>` (see the class comment in rapidoc.ts) into the custom elements
 * manifest and the types in dist/.
 *
 * @fires after-load - The Arazzo spec and its sources are loaded (a recorded run loading does not fire it). <span class="mono
 * yellow">e.detail</span> is <span class="mono yellow">{ doc, problems }</span>; <span class="mono
 * yellow">problems</span> lists validation findings.
 * @fires step-click - A step box is clicked or activated with the keyboard. <span class="mono
 * yellow">e.detail</span> is <span class="mono yellow">{ workflowId, stepId, operation, workflowRef
 * }</span>.
 * @fires workflow-change - The reader picked another workflow, from the dropdown or the
 * sidebar. <span class="mono yellow">e.detail</span> is <span class="mono yellow">{ workflowId
 * }</span>.
 * @fires view-change - The reader switched the view: minimal, compact or expanded. <span class="mono
 * yellow">e.detail</span> is <span class="mono yellow">{ view }</span>.
 * @fires before-step - Before each request of a run, retries included (one event per attempt), with the credentials
 * applied. <span class="mono yellow">e.detail</span> is <span class="mono yellow">{ workflowId,
 * stepId, attempt, operation, inputs, request }</span>; changing <span class="mono
 * yellow">request</span> (url, headers, body) changes what is sent, and <span class="mono
 * yellow">e.preventDefault()</span> stops the run there.
 * @fires after-step - After each response of a run and its success criteria. <span class="mono
 * yellow">e.detail</span> is <span class="mono yellow">{ workflowId, stepId, attempt, operation,
 * inputs, request, response, outcome, failedCriterion, outputs, checks }</span>, copies the run
 * doesn't read back: <span class="mono yellow">outcome</span> is <span class="mono
 * yellow">success</span> or <span class="mono yellow">failure</span>, and <span class="mono
 * yellow">checks</span> lists every check made on the response, passed or not.
 * @fires after-workflow - A run of the workflow finished. <span class="mono yellow">e.detail</span> is <span
 * class="mono yellow">{ workflowId, inputs, result, trace }</span>: <span class="mono
 * yellow">result</span> is the MCP tool result, and <span class="mono yellow">trace</span> has one
 * entry per step attempt with its request and response.
 * @fires animate-step - The animation enters a step's box (<span class="mono
 * yellow">animate</span>). <span class="mono yellow">e.detail</span> is <span class="mono
 * yellow">{ workflowId, stepId, attempt, outcome, path }</span>: <span class="mono
 * yellow">outcome</span> is how the step ends, <span class="mono yellow">passed</span> or <span
 * class="mono yellow">failed</span>, and <span class="mono yellow">path</span> the index of the
 * tour's path (0 otherwise). A page can highlight its text about the step being played.
 * @fires animate-path - Each path of <span class="mono yellow">animate="tour"</span> starts: the
 * default path, then each branch a run could take.
 * <span class="mono yellow">e.detail</span> is <span class="mono yellow">{ index, count, label, caption
 * }</span>: <span class="mono yellow">label</span> is its short name (Retry · recovers),
 * <span class="mono yellow">caption</span> the whole sentence.
 * @fires after-animate - The animation's last loop finished. <span class="mono
 * yellow">e.detail</span> is <span class="mono yellow">{ loops }</span>.
 * @slot header - Markup shown at the top, above the source panel: a logo, a title, or
 * controls such as a mock / real server switch. It stays in the page's DOM, so page styles and
 * scripts reach it.
 * @slot footer - Markup shown at the bottom, below the run panel: links, notes, or legal text.
 */
@customElement("rapi-flow")
export default class RapiFlow extends LitElement {
  /**
   * URL of the Arazzo spec (Arazzo 1.x), YAML or JSON.
   * @group Workflow
   */
  @property({ type: String, attribute: "arazzo-url" })
  arazzoUrl = "";
  /**
   * <span class="mono yellow">true</span> shows a box above the diagram to load any Arazzo
   * spec by URL (YAML or JSON; the server must allow cross-origin requests). Loading one shows
   * its first workflow. The element then manages the Arazzo spec: with <span class="mono
   * yellow">for</span>, whenever the Arazzo spec changes (from the box or <span class="mono
   * yellow">arazzo-url</span>), each paired element loads its OpenAPI source, unless it already
   * shows that OpenAPI spec, so steps resolve and runs go to that API.
   * @group Workflow
   */
  @property({ type: String, attribute: "allow-arazzo-url-load" })
  allowArazzoUrlLoad: "true" | "false" = "false";
  /**
   * Replaces the URL of the first OpenAPI source description. Other sources are fetched relative to
   * the Arazzo spec.
   * @group Workflow
   */
  @property({ type: String, attribute: "openapi-url" })
  openapiUrl = "";
  /**
   * <span class="mono yellow">id</span> of a <span class="mono yellow">&lt;rapi-doc&gt;</span> or
   * <span class="mono yellow">&lt;rapi-doc-mini&gt;</span> on the page, or several ids separated by
   * spaces, one element per OpenAPI source of the Arazzo spec. Each element supplies its source's
   * OpenAPI spec, server, credentials and mock; clicking a step shows its operation in the element of its
   * source. An element is paired with the source its <span class="mono yellow">arazzo-source</span>
   * attribute names, else the source whose URL it has loaded, else the next source not paired yet.
   * A paired <span class="mono yellow">&lt;rapi-doc-mini&gt;</span> gets <span class="mono
   * yellow">filter-operations</span>: the shown workflow's operations of its source, in step order.
   * @group Workflow
   */
  @property({ type: String, attribute: "for" })
  for = "";
  /**
   * The workflow to show. With several workflows, a picker in the header switches between them.
   * @group Workflow
   * @default (the first workflow)
   */
  @property({ type: String, attribute: "workflow-id" })
  workflowId = "";
  /**
   * How the reader picks one of the document's workflows.
   * <span class="mono yellow">dropdown</span>: a dropdown above the diagram.
   * <span class="mono yellow">sidebar</span>: a list of every workflow in a column beside the
   * diagram, with its summary and, with a recorded run, its result; where the element is narrower
   * than 720px, the dropdown instead. Either way, with a recorded run each workflow is marked
   * with its result: ✓ passed, ✗ failed, ⚠ could not run, – skipped, ○ not in the report.
   * <span class="mono yellow">none</span>: no picker; the page chooses the workflow with
   * <span class="mono yellow">workflow-id</span>, and the element shows its id.
   * @group Workflow
   */
  @property({ type: String, attribute: "workflow-picker" })
  workflowPicker: "dropdown" | "sidebar" | "none" = "dropdown";
  /**
   * Shows the workflow's title (its summary, else its id) and description above the diagram. With
   * <span class="mono yellow">false</span>, for a page that has its own heading, they go; the
   * picker stays (<span class="mono yellow">workflow-picker="none"</span> hides it), and with
   * neither, nor another control above the diagram, nothing is left there.
   * @summary Show the workflow's title and description
   * @group Workflow
   */
  @property({ type: String, attribute: "show-info" })
  showInfo: "true" | "false" = "true";
  /**
   * <span class="mono yellow">true</span> keeps the shown workflow and the selected step in the
   * page's address as query parameters, <span class="mono yellow">?workflow=&lt;id&gt;&amp;step=&lt;id&gt;</span>,
   * so a link opens that workflow with that step selected and scrolled into view. It uses the query
   * string, not the hash, which <span class="mono yellow">&lt;rapi-doc&gt;</span> keeps for its
   * operations; the address is replaced (no history entries) and <span class="mono
   * yellow">history.state</span> is kept for the page's router. Set it on one element per page.
   * @group Workflow
   */
  @property({ type: String, attribute: "update-route" })
  updateRoute: "true" | "false" = "false";
  /**
   * <span class="mono yellow">expanded</span> shows each step's inputs and actions in its box;
   * <span class="mono yellow">compact</span> shows the operation, the values that come from the
   * inputs or earlier steps, and the gotos and retries whose lines leave the box;
   * <span class="mono yellow">minimal</span> shows only each step's name, method and path, in
   * smaller boxes.
   * @group Workflow
   */
  @property({ type: String, reflect: true })
  view: "expanded" | "compact" | "minimal" = "expanded";
  /**
   * <span class="mono yellow">true</span> shows the Minimal / Compact / Expanded picker, three
   * icons beside the diagram's top right corner, so the reader can change <span class="mono yellow">view</span>.
   * @group Workflow
   */
  @property({ type: String, attribute: "show-view-picker" })
  showViewPicker: "true" | "false" = "false";
  /**
   * <span class="mono yellow">true</span> shows the source panel above the workflow: the Arazzo
   * spec's URL and the API sources it names, each with its OpenAPI spec's URL. With
   * <span class="mono yellow">allow-arazzo-url-load</span>, the box that loads an Arazzo spec by URL
   * shows either way; this adds the API sources under it.
   * @group Workflow
   */
  @property({ type: String, attribute: "show-source-panel" })
  showSourcePanel: "true" | "false" = "false";
  /**
   * Brand color preset, or a custom brand color as a hex code. Each preset defines a dark and a
   * light palette.
   * @summary Color palette preset
   * @group Theme
   * @allowedNote (or custom hex color e.g. #2563eb)
   * @default amber
   */
  @property({ type: String, reflect: true })
  theme: "ember" | "carbon" | "cobalt" | "jade" | "indigo" | "amber" | (string & {}) =
    DEFAULT_THEME;
  /**
   * Base color scheme mode. 'system' automatically matches the user's OS preference. 'auto' follows
   * the host page: it reads the page's CSS <code>color-scheme</code> (for example
   * <code>:root[data-theme='light'] { color-scheme: light }</code>, as Starlight sets it) and
   * updates when the page switches theme; when the page declares none, it falls back to the OS
   * preference.
   * @summary Dark, light, or follow the system or the page
   * @group Theme
   */
  @property({ type: String, attribute: "color-scheme", reflect: true })
  colorScheme: "dark" | "light" | "system" | "auto" = "dark";
  /**
   * <span class="mono yellow">false</span> turns off live runs: no inputs form or Run button, so no
   * request is sent. A recorded run (<span class="mono yellow">report-url</span>) still shows.
   * @group Live Run
   */
  @property({ type: String, attribute: "allow-try" })
  allowTry: "true" | "false" = "true";
  /**
   * Base URL the first OpenAPI source's requests go to in runs, instead of the server its paired
   * element selected or the OpenAPI spec's first server.
   * @group Live Run
   */
  @property({ type: String, attribute: "server-url" })
  serverUrl = "";
  /**
   * <span class="mono yellow">true</span> says the server runs go to is a mock that picks its
   * response status from a <span class="mono yellow">Prefer: code=</span> header, such as
   * <span class="mono yellow">rapidoc mock</span> or Prism. The run panel then shows Mock Response
   * Status, sent with each step's request, and the button reads "RUN WORKFLOW (Mock)". Not needed
   * when the paired elements have <span class="mono yellow">mock-server="true"</span>; against a real API, leave it off: the header is ignored.
   * @group Live Run
   */
  @property({ type: String, attribute: "server-is-mock" })
  serverIsMock: "true" | "false" = "false";
  /**
   * URL of a recorded run to show: the <span class="mono yellow">report.json</span> or <span
   * class="mono yellow">run.har</span> that <span class="mono yellow">rapidoc flow run</span>
   * writes (its <span class="mono yellow">junit.xml</span> is not read: it holds no requests or
   * responses). The shown workflow's run is drawn on the diagram (each step passed, failed or
   * skipped, and its attempts) and listed in the run panel as the Recorded run, with the request
   * and response of each attempt; clicking a step opens its entries. The panel then shows no
   * inputs form: Run live sets the recorded run aside and runs here, and Show recorded run brings
   * it back.
   * @group Recorded Run
   */
  @property({ type: String, attribute: "report-url" })
  reportUrl = "";
  /**
   * <span class="mono yellow">true</span> shows a report file (<span class="mono
   * yellow">report.json</span> or <span class="mono yellow">run.har</span>) dropped on the element
   * as <span class="mono yellow">report-url</span> does.
   * @group Recorded Run
   */
  @property({ type: String, attribute: "allow-report-drop" })
  allowReportDrop: "true" | "false" = "false";
  /**
   * <span class="mono yellow">true</span> shows an Export MCP Server button that downloads an MCP
   * server with one tool per workflow of the Arazzo spec (every one the runtime can run), and
   * no tool per operation. Its steps call every API source of the Arazzo spec; <span class="mono
   * yellow">&lt;rapi-doc&gt;</span>'s own export covers one API's operations.
   * @group MCP
   */
  @property({ type: String, attribute: "mcp" })
  mcp: "true" | "false" = "false";
  /**
   * Name of the exported MCP server. Defaults to the Arazzo spec's title.
   * @group MCP
   */
  @property({ type: String, attribute: "mcp-server-name" })
  mcpServerName = "";
  /**
   * Plays the shown workflow through its diagram: a dot travels the lines and step boxes light up
   * as they run, on a layer marked "Simulated". Nothing is sent. <span class="mono
   * yellow">happy</span> plays the default path: each step gets the first 2xx its operation
   * documents, a condition on the response body counts as met in success criteria and as not met
   * in an action's criteria. <span class="mono yellow">tour</span> plays the default path, then
   * each branch a run could take once (one path per action, two for a retry), with a caption.
   * <span class="mono yellow">report</span> replays the run of a loaded report (<span
   * class="mono yellow">report-url</span> or a dropped file) as it happened. A scenario tells one
   * story: <span class="mono
   * yellow">pay:503,200; ship:409</span> gives steps their status codes in turn per attempt, <span
   * class="mono yellow">pay:bigOrder</span> has a step take one of its actions. Empty: no
   * animation. Every other <span class="mono yellow">animate-*</span> attribute does nothing while
   * this one is empty.
   * @group Animation
   * @allowedNote (or a scenario, e.g. pay:503,200; ship:409)
   * @example https://rapidocui.com/examples/arazzo-animate/
   */
  @property({ type: String, attribute: "animate" })
  animate: "happy" | "tour" | "report" | (string & {}) = "";
  /**
   * When the animation starts: <span class="mono yellow">visible</span> when the element scrolls
   * into view, <span class="mono yellow">load</span> at once, <span class="mono
   * yellow">manual</span> only from <span class="mono yellow">playAnimation()</span> or START on the
   * first box.
   * @group Animation
   */
  @property({ type: String, attribute: "animate-start" })
  animateStart: "visible" | "load" | "manual" = "visible";
  /**
   * How many times the animation plays: a whole number, or <span class="mono
   * yellow">infinite</span>.
   * @group Animation
   * @allowedNote (or a whole number)
   */
  @property({ type: String, attribute: "animate-loop" })
  animateLoop: "infinite" | (string & {}) = "1";
  /**
   * How fast the animation plays, as a multiplier: <span class="mono yellow">2</span> is twice as
   * fast, <span class="mono yellow">0.5</span> half as fast.
   * @group Animation
   */
  @property({ type: String, attribute: "animate-speed" })
  animateSpeed = "1";
  /**
   * Makes START, on the diagram's first box, a button that plays the animation from the start,
   * with the speed and pause beside it. With <span class="mono yellow">false</span>, an animation
   * that plays for more than 5 seconds needs a way to pause it on the page (WCAG 2.2.2): call
   * <span class="mono yellow">pauseAnimation()</span>.
   * @group Animation
   */
  @property({ type: String, attribute: "animate-controls" })
  animateControls: "true" | "false" = "true";

  @state() private doc: any = null;
  @state() private sources: Map<string, any> = new Map();
  @state() private problems: any[] = [];
  @state() private loading = false;
  @state() private loadError = "";
  @state() private selectedStepId = "";
  /** `animate` asks for a path there is nothing to make from: `report` with no recorded run */
  @state() private animEmpty = false;
  // The workflow has one path only: nothing to tell apart, so the diagram names no path
  @state() private animSingle = false;
  /** The animation path being played, as JSON: a rebuilt path that is the same keeps playing */
  private animKey = "";
  /** A live run stopped the animation: it starts again only when asked (Play, a new path) */
  private animStoppedByRun = false;
  private animator = new FlowAnimator(this, {
    // Its state shows on the diagram, which the animator draws itself: nothing to render
    onChange: () => {},
    reveal: (box: Element) => this.scrollToCenter(box.getBoundingClientRect()),
    onVisible: () => {
      if (this.animateStart !== "visible" || this.animator.state !== "idle") return;
      // Not after a live run stopped it: it would play over the run's results
      if (!this.animStoppedByRun) this.animator.play();
    },
    onStep: (m) =>
      this.emit("animate-step", {
        workflowId: this.animator.path?.workflowId || "",
        stepId: m.stepId,
        attempt: m.attempt,
        outcome: m.outcome,
        path: m.variant,
      }),
    onVariant: (v) => this.emit("animate-path", v),
    onEnd: (loops) => this.emit("after-animate", { loops }),
  });
  // The OpenAPI documents this element loaded itself, by source name (sources with no paired element)
  private specObjects: Map<string, any> = new Map();
  /** The Arazzo sources loaded, by name (see loadArazzoSources), for runs and for opening them. */
  private arazzoSources: Record<string, any> = {};
  /** Their OpenAPI documents, by their name in runs. */
  private importedSpecs: Map<string, any> = new Map();
  /** The documents a reader came from, by opening a step's workflow of another document. */
  @state() private openedFrom: { url: string; workflowId: string }[] = [];
  /** The workflow to show once the document being opened (or gone back to) loads. */
  private pendingWorkflow = "";
  /** The next load opens a document from a step, or goes back: the trail stays. */
  private followingStep = false;
  // Running a workflow: the inputs form, the step whose request is in flight, and a log
  @state() private runState: "idle" | "running" | "done" = "idle";
  /** Set when a run starts: the first log entry (or the reason it could not run) is scrolled into view */
  private revealRunOutput = false;
  @state() private runInputs: Record<string, string> = {};
  /**
   * Status codes a mock answers with during a run, by step id, `*` for every other step; each a
   * list such as "503, 200", used in turn per attempt, or with a prefix: `random:200,500`,
   * `cycle:503,503,200`. A step's `x-mock-server-status-code` in the Arazzo spec is its starting
   * value; a key set here (even to "") wins over it. A paired element's in-browser mock gets them
   * per operation; any other server gets `Prefer: code=<status>` on the request, which
   * `rapidoc mock` honours.
   */
  @property({ type: Object, attribute: false }) statusCodes: Record<string, string> = {};
  /**
   * Request and response hooks for runs, the same module `rapidoc flow run --hooks` imports:
   * `{ beforeRequest(ctx), afterResponse(ctx), authenticate(info) }`, each may be async.
   * beforeRequest may change `ctx.request` in place or return false to stop the run; afterResponse
   * only reads; authenticate returns a security scheme's credentials (`{ token }`, `{ apiKey }` or
   * `{ username, password }`), asked once per run and again after a 401, over those of a paired
   * element. A hook that throws fails its step. Called before the `before-step` and `after-step`
   * events.
   */
  @property({ type: Object, attribute: false }) hooks: {
    beforeRequest?: (ctx: any) => unknown;
    afterResponse?: (ctx: any) => unknown;
    authenticate?: (info: any) => unknown;
  } | null = null;
  // Credentials typed into the run panel, by security scheme id, for sources with no paired element
  @state() private manualCredentials: Record<string, string> = {};
  @state() private runningStepId = "";
  @state() private trace: any[] = [];
  // Log entries the reader opened or closed, by index, over the default (open when the step
  // failed or is selected); cleared with the log
  private entryOpen = new Map<number, boolean>();
  @state() private runResult: any = null;
  /** The inputs the last run was given, as the workflow got them: the start of its log. */
  @state() private runSentInputs: Record<string, unknown> | null = null;
  @state() private runProblem = "";
  /** A run report read from `report-url`, a dropped file or showReport(); null for none. */
  @state() private report: any = null;
  /**
   * Run live sets the report aside: the panel shows the inputs form and live runs, of every
   * workflow, until Show recorded run. Clear logs leaves it as it is.
   */
  @state() private reportAside = false;
  /** The report's file name, for the note above the log. */
  private reportName = "";
  /** The shown workflow's run in the report, while its log is the one shown. */
  @state() private reportRun: any = null;
  /** Why the report could not be read; set only while there is no report. */
  @state() private reportError = "";
  /** Each workflow's run in the report, as looked up for the shown document (see recordedRunOf). */
  private recordedRuns: { report: any; arazzoUrl: string; byId: Map<string, any> } | null = null;

  private loadId = 0;
  /** The next load comes from the URL box: the paired elements follow their sources. */
  private followArazzo = false;
  /** The source URL each paired element was asked to show; its other specs are ignored. */
  private awaited: Map<any, string> = new Map();
  /** What the box showed before a load from it, put back if that load fails. */
  private beforeBoxLoad: { arazzoUrl: string; workflowId: string; openapiUrl: string } | null =
    null;
  /** Put back after a failed box load: set the properties without loading again. */
  private skipLoad = false;
  /** Documents given to loadArazzo, parsed, by absolute URL: read from here instead of fetched. */
  private givenDocs: Map<string, any> = new Map();
  /** The source each paired mini was handed a given document for, by URL (a mini keeps no URL for it). */
  private handedOver: WeakMap<any, string> = new WeakMap();
  /** The given document (of loadArazzo) each paired element was handed last */
  private handedDocs: WeakMap<any, object> = new WeakMap();
  /** Why the last load from the URL box failed, and the URL that was typed; the diagram stays. */
  @state() private boxError = "";
  @state() private boxValue: string | null = null;
  /** Stops the run in progress (the Stop button, another workflow, Clear, disconnect). */
  private runAbort: AbortController | null = null;
  /** The elements named by `for`, listened to for spec-loaded and mock-server changes. */
  private watched: any[] = [];
  /** OpenAPI source name -> the element paired with it (see `for`). */
  private paired: Map<string, any> = new Map();
  /** OpenAPI source name -> the processed spec its paired <rapi-doc> loaded, and its index. */
  private pairedSpecs: Map<string, { el: any; url: string; spec: any; index: any }> = new Map();
  /** Sources being fetched by repair(), so a second call does not fetch them again. */
  private fetching: Set<string> = new Set();
  /** Sources of the shown document that could not load (listed in problems), not fetched again. */
  private unloadable: Set<string> = new Set();
  private onSpecLoaded = (e: Event) => {
    this.useElementSpecs(e.currentTarget);
    if (this.linkedFocus) this.showLinkedOperation(e.currentTarget);
  };
  /** A linked step (update-route) whose operation waits for its element's spec. */
  private linkedFocus = "";
  /** Redraws when a paired element's mock-server attribute changes, for the "(Mock)" labels. */
  private mockObserver: MutationObserver | null = null;
  // Step whose box, lines and output rows are highlighted while the pointer is over one of them
  private linkedStepId = "";
  private idPrefix = `rf${++instanceCount}`;
  _autoColorScheme = new AutoColorSchemeController(this);

  static styles = [
    ThemeTokens,
    // Buttons, inputs and selects as in <rapi-doc>: .btn and its variants, one height per size
    InputStyles,
    FlowStyles,
    unsafeCSS(CHIP_CSS),
    css`
      /* The element paints its own background, so it keeps its content off the edges; a page
         can set rapi-flow { padding: 0 } */
      :host {
        display: block;
        padding: 1rem 1.25rem;
        color: var(--foreground);
        background: var(--background);
        font-family: var(--font-sans);
        font-size: var(--font-size-regular);
        line-height: var(--line-height);
      }
      /* The page's own markup at the top and bottom; its spacing is the page's */
      slot[name="header"],
      slot[name="footer"] {
        display: block;
      }
      /* The source panel: the Arazzo URL (box or text) above the API sources it names */
      .flow-doc {
        margin-bottom: 1rem;
        background: var(--muted);
        border: 3px solid var(--border);
        border-radius: var(--radius);
        overflow: hidden;
      }
      /* The URL row: darker than the panel, so the box and the Load button stand out */
      .flow-doc-url {
        padding: 0.5rem;
        background: var(--background);
      }
      .flow-doc-url + .flow-sources {
        border-top: 1px solid var(--border);
      }
      .flow-url {
        display: flex;
        gap: 0.5rem;
      }
      .flow-sources {
        padding: 0.5rem 0.75rem;
        font-size: var(--font-size-small);
      }
      .flow-doc-title {
        margin: 0 0 0.375rem;
        font-size: var(--font-size-small);
        font-weight: 400;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted-foreground);
      }
      .flow-sources dl {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 0.125rem 1.25rem;
        margin: 0;
      }
      .flow-sources dt {
        color: var(--foreground);
      }
      .flow-sources dd {
        margin: 0;
        min-width: 0;
        overflow-wrap: anywhere;
        color: var(--muted-foreground);
        font-family: var(--font-mono);
      }
      .flow-src-type {
        margin-right: 0.5rem;
      }
      /* One Arazzo spec and one OpenAPI spec: a pair of rows, their labels in one column, on the
         element's background (as the URL row of the list), so the box and Load stand out */
      .flow-doc-pair {
        background: var(--background);
      }
      .flow-pair {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        align-items: center;
        gap: 0.375rem 1rem;
        margin: 0;
        padding: 0.5rem 0.75rem;
        font-size: var(--font-size-small);
      }
      .flow-pair dt {
        font-size: var(--font-size-xs);
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted-foreground);
      }
      .flow-pair dd {
        margin: 0;
        min-width: 0;
        overflow-wrap: anywhere;
        color: var(--foreground);
        font-family: var(--font-mono);
      }
      .flow-pair .flow-src-type {
        color: var(--muted-foreground);
      }
      .flow-pair-box {
        font-family: var(--font-sans);
      }
      .flow-url input {
        flex: 1 1 auto;
        min-width: 0;
      }
      /* No browser history list for the box (autocomplete="off"); and if a browser fills it anyway,
         keep the field's own colors instead of its light autofill background */
      .flow-url input:autofill,
      .flow-url input:-webkit-autofill {
        -webkit-text-fill-color: var(--foreground);
        caret-color: var(--foreground);
        box-shadow: 0 0 0 100vmax var(--input-background) inset;
        transition: background-color 9999s;
      }
      .flow-url-error {
        margin: 0.5rem 0 0;
        color: var(--destructive);
        font-size: var(--font-size-small);
      }
      .flow-source {
        margin: 0;
        color: var(--muted-foreground);
        font-size: var(--font-size-small);
        overflow-wrap: anywhere;
      }
      .flow-source-label {
        font-size: var(--font-size-xs);
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      .flow-source-url {
        margin-left: 1rem;
        color: var(--foreground);
        font-family: var(--font-mono);
      }
      /* Which workflow (picker or id) on one row, then the summary and the description */
      .flow-header {
        margin-bottom: 0.75rem;
      }
      /* workflow-picker="sidebar": the list in a column beside the diagram; where the element is narrower
         than 720px, the dropdown instead */
      .flow-layout {
        container-type: inline-size;
      }
      .flow-layout-grid {
        display: grid;
        grid-template-columns: minmax(11rem, 15rem) minmax(0, 1fr);
        gap: 1.25rem;
        align-items: start;
      }
      .flow-layout .flow-picker {
        display: none;
      }
      @container (max-width: 720px) {
        .flow-layout-grid {
          display: block;
        }
        .flow-layout .flow-list {
          display: none;
        }
        .flow-layout .flow-picker {
          display: inline-flex;
        }
      }
      .flow-list {
        position: sticky;
        top: 0.5rem;
        max-height: calc(100vh - 1rem);
        overflow-y: auto;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        background: var(--card);
      }
      /* WORKFLOWS and the report's count stay in sight while the rows scroll under them */
      .flow-list-head {
        position: sticky;
        top: 0;
        z-index: 1;
        /* frosted: the rows blur as they scroll under it */
        background: color-mix(in srgb, var(--card) 72%, transparent);
        -webkit-backdrop-filter: blur(10px) saturate(1.4);
        backdrop-filter: blur(10px) saturate(1.4);
        /* darker than the panel's border, so it reads as the header's edge */
        border-bottom: 1px solid color-mix(in srgb, var(--foreground) 22%, var(--border));
      }
      .flow-list ol {
        margin: 0;
        /* rows run edge to edge: the current one's bar is on the panel's inner edge */
        padding: 0.25rem 0;
        list-style: none;
      }
      /* WORKFLOWS and how many, in the run panel's label style */
      .flow-list-heading {
        margin: 0;
        /* 2px for the rows' left border, so the heading lines up with their marks */
        padding: 0.625rem 0.75rem 0.375rem calc(0.75rem + 2px);
        font-size: var(--font-size-xs);
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted-foreground);
      }
      .flow-list-count {
        margin-left: 0.25rem;
        padding: 0 0.375rem;
        border-radius: 999px;
        background: var(--muted);
        font-variant-numeric: tabular-nums;
      }
      .flow-list-item {
        display: grid;
        grid-template-columns: 1.1em auto minmax(0, 1fr);
        column-gap: 0.375rem;
        width: 100%;
        /* 0.75rem + the 2px bar: the marks line up with the header's text */
        padding: 0.375rem 0.75rem;
        border: 0;
        border-left: 2px solid transparent;
        border-radius: 0;
        background: none;
        color: var(--foreground);
        font: inherit;
        font-size: var(--font-size-small);
        text-align: left;
        cursor: pointer;
      }
      .flow-list-item:hover {
        background: var(--muted);
      }
      .flow-list-item[aria-current="true"] {
        border-left-color: var(--primary);
        background: var(--muted);
        font-weight: 600;
      }
      .flow-list-number {
        grid-column: 2;
        grid-row: 1;
        color: var(--muted-foreground);
        font-weight: 400;
        font-variant-numeric: tabular-nums;
      }
      .flow-list-name,
      .flow-list-id {
        grid-column: 3;
        overflow-wrap: anywhere;
      }
      .flow-list-id {
        font-family: var(--font-mono);
        font-size: var(--font-size-xs);
        font-weight: 400;
        color: var(--muted-foreground);
      }
      .flow-list-result {
        grid-column: 1;
        grid-row: 1;
        font-weight: 700;
        color: var(--muted-foreground);
      }
      /* What the report holds, under WORKFLOWS and after the dropdown */
      .flow-tally {
        display: inline-flex;
        flex-wrap: wrap;
        gap: 0.25rem 0.625rem;
        font-size: var(--font-size-small);
        color: var(--muted-foreground);
      }
      /* in the list: label and file lined up with the heading, a row per result indented under them */
      .flow-tally.stacked {
        display: block;
        padding: 0 0.75rem 0.5rem calc(0.75rem + 2px);
      }
      .flow-tally.stacked > span {
        display: block;
      }
      .flow-tally-label {
        font-weight: 600;
      }
      /* the file icon, then the name in mono; the time under the name, lined up with it */
      .flow-tally-file {
        display: inline-flex;
        align-items: baseline;
        gap: 0.375rem;
      }
      .flow-tally-name {
        font-family: var(--font-mono);
        color: var(--foreground);
        overflow-wrap: anywhere;
      }
      .flow-tally-icon {
        flex: none;
        align-self: center;
        width: 1em;
        height: 1em;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .flow-tally-time {
        font-size: var(--font-size-xs);
        font-variant-numeric: tabular-nums;
      }
      .flow-tally.stacked .flow-tally-file {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
        column-gap: 0.375rem;
        margin-top: 0.125rem;
      }
      .flow-tally.stacked .flow-tally-time {
        grid-column: 2;
      }
      .flow-tally-results {
        margin: 0.25rem 0 0;
        padding: 0 0 0 1rem;
        list-style: none;
      }
      .flow-tally-mark {
        display: inline-block;
        width: 1.25em;
        font-weight: 700;
      }
      .flow-tally-part.passed {
        color: var(--green);
      }
      .flow-tally-part.failed {
        color: var(--destructive);
      }
      .flow-tally-part.error {
        color: var(--orange);
      }
      .flow-not-run {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin: 0.75rem 0;
        color: var(--muted-foreground);
      }
      .run-report-status.notrun {
        background: transparent;
        border: 1px solid var(--border);
        color: var(--muted-foreground);
      }
      .flow-list-result.passed {
        color: var(--green);
      }
      .flow-list-result.failed {
        color: var(--destructive);
      }
      .flow-list-result.error {
        color: var(--orange);
      }
      .flow-back {
        margin-bottom: 0.5rem;
        text-transform: none;
      }
      .flow-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem 1rem;
      }
      .flow-title {
        margin: 0.75rem 0 0;
        font-size: var(--h4-font-size);
        font-weight: var(--heading-weight);
        color: var(--heading-color);
      }
      .flow-toolbar .flow-title {
        margin: 0;
      }
      /* WORKFLOW before the dropdown, in the source panel's label style */
      .flow-picker {
        display: inline-flex;
        align-items: center;
        gap: 0.625rem;
      }
      .flow-picker-label {
        font-size: var(--font-size-small);
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted-foreground);
      }
      .flow-id {
        font-family: var(--font-mono);
        font-size: var(--font-size-small);
        color: var(--muted-foreground);
      }
      .flow-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin-left: auto;
      }
      /* Outline buttons joined into one control; the pressed one is filled */
      /* The diagram with the view picker beside its top right corner: a gap after the diagram,
         however narrow it is, and never past the element's right edge. Where the diagram is too
         wide to leave room beside it, the picker gets a line of its own above */
      .flow-stage {
        position: relative;
        container-type: inline-size;
      }
      .flow-stage.has-view-picker .flow-diagram {
        padding-top: clamp(0px, (var(--flow-width) + 6.5rem - 100cqw) * 999, 2.25rem);
      }
      .view-picker {
        display: inline-flex;
        position: absolute;
        top: 0;
        left: min(var(--flow-width) + 1rem, 100% - 5.5rem);
        width: 5.5rem;
        z-index: 1;
      }
      .view-picker .btn {
        flex: 1;
        padding: 0.3rem 0;
      }
      .view-picker svg {
        width: 1rem;
        height: 1rem;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.25;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      /* Segmented: only the outer corners are rounded, whatever the number of buttons */
      .view-picker .btn {
        font-weight: 400;
        border-radius: 0;
      }
      .view-picker .btn:first-child {
        border-top-left-radius: var(--radius);
        border-bottom-left-radius: var(--radius);
      }
      .view-picker .btn:last-child {
        border-top-right-radius: var(--radius);
        border-bottom-right-radius: var(--radius);
      }
      .view-picker .btn + .btn {
        margin-left: -1px;
      }
      /* One control: hover fills a segment without outlining it, and a press doesn't shrink it */
      .view-picker .btn:hover {
        border-color: var(--input);
      }
      .view-picker .btn:active {
        transform: none;
      }
      .view-picker .btn:focus-visible {
        position: relative;
        z-index: 1;
      }
      /* The chosen view: its icon in the primary color on a tint of it, no solid fill */
      .view-picker .btn {
        color: var(--muted-foreground);
      }
      .view-picker .btn[aria-pressed="true"] {
        color: var(--primary);
        background: color-mix(in srgb, var(--primary) 14%, transparent);
      }
      .flow-description {
        margin: 0.25rem 0 0;
        color: var(--muted-foreground);
        font-size: var(--font-size-description);
      }
      .flow-diagram {
        overflow-x: auto;
      }
      /* The animation (animate): its own layer, never the run-state classes of a run or report */
      /* What is playing: in the diagram, left of its first box (the animator draws it) */
      .flow-anim {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.2rem;
        font-size: var(--font-size-small);
        line-height: 1.3;
        color: var(--muted-foreground);
      }
      /* One path: the label alone, under the first box at its right */
      .flow-anim-under {
        align-items: flex-end;
      }
      .flow-anim-under .flow-anim-head {
        padding-bottom: 0;
        border-bottom: 0;
      }
      /* No recorded run: a line above the diagram says so */
      .flow-anim-empty {
        margin: 0.25rem 0;
        font-size: var(--font-size-small);
        color: var(--muted-foreground);
      }
      /* For screen readers only: what a tooltip says */
      .flow-sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* Simulated and a tour's position, over a rule */
      .flow-anim-head {
        display: flex;
        align-items: baseline;
        gap: 0.5em;
        padding-bottom: 0.2rem;
        border-bottom: 1px solid var(--border);
      }
      /* Simulated: plain text, a label and not a button (nothing is sent) */
      .flow-anim-label {
        font-size: 0.6875rem;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        cursor: help;
      }
      /* Three lines at most; the tooltip has the whole caption */
      .flow-anim-caption {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
        line-clamp: 3;
        overflow: hidden;
        overflow-wrap: anywhere;
      }
      .flow-anim-text {
        color: var(--foreground);
      }
      .flow-anim-count {
        font-size: 0.6875rem;
        font-variant-numeric: tabular-nums;
      }
      .flow-anim-count:empty {
        display: none;
      }
      .flow-anim-pointer {
        position: fixed;
        z-index: 2;
        transform: translateX(-50%);
        padding: 0.25rem 0.6rem;
        border: 1px solid var(--primary);
        border-radius: 999px;
        background: var(--background);
        color: var(--foreground);
        font: inherit;
        font-size: var(--font-size-small);
        cursor: pointer;
        max-width: min(32rem, 90vw);
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        animation: flow-anim-fade 0.2s ease-out;
      }
      .flow-anim-pointer[data-edge="right"] {
        transform: translateX(-100%);
      }
      .flow-anim-pointer[data-edge="left"] {
        transform: none;
      }
      .flow-anim-pointer[hidden] {
        display: none;
      }
      @keyframes flow-anim-fade {
        from {
          opacity: 0;
        }
      }
      .rf-anim-dot {
        fill: var(--primary);
        stroke: var(--background);
        stroke-width: 2;
        filter: drop-shadow(0 0 4px var(--primary));
        pointer-events: none;
      }
      .rf-node.rf-anim-running > rect:first-of-type {
        stroke: var(--primary);
        stroke-width: 2;
        filter: drop-shadow(0 0 6px color-mix(in srgb, var(--primary) 55%, transparent));
      }
      .rf-node.rf-anim-passed > rect:first-of-type {
        stroke: var(--green);
        stroke-width: 2;
      }
      .rf-node.rf-anim-failed > rect:first-of-type {
        stroke: var(--destructive);
        stroke-width: 2;
      }
      /* The chip takes the box's top right corner, where compact shows its checks */
      .rf-node.rf-anim-running .rf-criteria,
      .rf-node.rf-anim-passed .rf-criteria,
      .rf-node.rf-anim-failed .rf-criteria {
        visibility: hidden;
      }
      /* While it plays, lines are dimmed until the dot has travelled them; the colors stay */
      .rf-svg.rf-anim-on :is(.rf-seq, .rf-goto) {
        opacity: 0.35;
      }
      .rf-svg.rf-anim-on :is(.rf-seq, .rf-goto).rf-anim-lit {
        opacity: 1;
        stroke-width: 2.25;
      }
      /* While an animation is on, the selected step is outlined in the text color: the accent is
         the running step's */
      .rf-svg.rf-anim-on .rf-step.rf-selected > rect:first-of-type {
        stroke: var(--foreground);
        stroke-width: 2;
      }
      /* Paused: the dot, the chips and the running glow fade, so the selected step stands out */
      .rf-svg.rf-anim-paused .rf-anim-chips {
        opacity: 0.4;
      }
      /* The dot's own opacity is set as it plays (it fades out on a failure) */
      .rf-svg.rf-anim-paused .rf-anim-dot {
        fill-opacity: 0.4;
        stroke-opacity: 0.4;
        filter: none;
      }
      .rf-svg.rf-anim-paused .rf-node.rf-anim-running > rect:first-of-type {
        filter: none;
        stroke-opacity: 0.5;
      }
      .flow-message {
        color: var(--muted-foreground);
        font-size: var(--font-size-description);
      }
      .flow-problems {
        margin: 0.75rem 0 0;
        padding-left: 1.25rem;
        font-size: var(--font-size-small);
        color: var(--destructive);
      }
      .flow-run {
        margin-top: 1rem;
        font-size: var(--font-size-description);
      }
      .flow-run h3 {
        margin: 1rem 0 0.5rem;
        font-size: var(--h5-font-size);
        font-weight: var(--heading-weight);
        color: var(--heading-color);
      }
      .flow-run h4 {
        margin: 0.5rem 0 0.25rem;
        font-size: var(--font-size-small);
        font-weight: var(--heading-weight);
        color: var(--muted-foreground);
      }
      .run-log-note {
        font-weight: 400;
      }
      .flow-run pre {
        margin: 0;
        border: 0;
        padding: 0.5rem;
        overflow-x: auto;
        background: var(--muted);
        border-radius: var(--radius);
        font-family: var(--font-mono);
        font-size: var(--font-size-small);
        white-space: pre-wrap;
        word-break: break-word;
      }
      .flow-run .muted {
        color: var(--muted-foreground);
      }
      .run-inputs {
        container-type: inline-size;
        margin: 0 0 0.75rem;
        padding: 0.5rem 0.75rem;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        background: var(--card);
      }
      .run-inputs h3 {
        margin: 0.25rem 0 0.5rem;
        font-size: var(--font-size-small);
        font-weight: var(--heading-weight);
        color: var(--muted-foreground);
      }
      .run-inputs p {
        margin: 0.25rem 0 0.5rem;
      }
      /*
       * One field per row, laid out like <rapi-doc>'s parameter rows: a right-aligned two-line label
       * (name over type) and a control as tall as the label: 1.25em + 2 x 0.75em + 2px border.
       */
      .run-field {
        display: grid;
        grid-template-columns: minmax(8rem, 14rem) minmax(0, 1fr);
        column-gap: 1rem;
        align-items: center;
        margin: 0.5rem 0;
        font-size: var(--font-size-small);
      }
      .run-field-label {
        display: flex;
        flex-direction: column;
        min-width: 0;
        text-align: right;
      }
      .run-field-name,
      .run-field-type {
        margin: 1px 0;
        line-height: 1.35;
        overflow-wrap: anywhere;
      }
      .run-field-name {
        color: var(--foreground);
        font-family: var(--font-mono);
      }
      .run-field-type {
        color: var(--muted-foreground);
        font-family: var(--font-sans);
      }
      .run-field-required {
        color: var(--destructive);
      }
      /* The "Param" control size of the shared input styles, as tall as the two-line label */
      .run-inputs .run-field :is(input, select) {
        font-family: var(--font-mono);
        line-height: 1.25;
        padding: 0.75em;
        min-width: 0;
      }
      @container (max-width: 28rem) {
        .run-field {
          grid-template-columns: minmax(0, 1fr);
          row-gap: 0.25rem;
        }
        .run-field-label {
          flex-direction: row;
          flex-wrap: wrap;
          gap: 0.5rem;
          text-align: start;
        }
      }
      /* A bordered box with the log's + / − toggle, so it reads as something to open */
      .run-mock {
        margin-top: 0.75rem;
        border: 1px solid var(--input);
        border-radius: var(--radius);
        background: var(--card);
      }
      .run-mock > summary {
        font-weight: 600;
        border-radius: var(--radius);
      }
      .run-mock > summary:hover {
        background: color-mix(in srgb, var(--card) 88%, var(--foreground));
      }
      .run-mock[open] > summary {
        border-bottom-left-radius: 0;
        border-bottom-right-radius: 0;
      }
      .run-mock summary .muted {
        font-weight: 400;
        margin-left: 0.5rem;
      }
      .run-mock > :not(summary) {
        margin-left: 0.75rem;
        margin-right: 0.75rem;
      }
      .run-mock > :last-child {
        margin-bottom: 0.75rem;
      }
      .run-mock-rows {
        margin-top: 0.25rem;
      }
      .run-inputs p.run-mock-help {
        max-width: 48rem;
        margin: 0.5rem 0.75rem 0.25rem;
        font-size: var(--font-size-small);
      }
      /* Where a live run sends its requests, above its buttons */
      .run-target {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem 0.75rem;
        align-items: baseline;
        margin: 0.75rem 0 0;
        font-size: var(--font-size-small);
      }
      .run-target-source {
        display: inline-flex;
        gap: 0.375rem;
        align-items: baseline;
        min-width: 0;
      }
      .run-target-url {
        font-family: var(--font-mono);
        overflow-wrap: anywhere;
      }
      .run-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        margin-top: 0.75rem;
      }
      .run-trace {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .run-trace li {
        border: 1px solid var(--border);
        border-radius: var(--radius);
        margin-bottom: 0.375rem;
        background: var(--card);
      }
      .run-trace li.trace-failure {
        border-color: var(--destructive);
      }
      .run-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }
      .run-report-note {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin: 0 0 0.75rem;
      }
      .run-report-status {
        padding: 0.1rem 0.5rem;
        border-radius: var(--radius);
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        color: var(--background);
        background: var(--muted-foreground);
      }
      .run-report-status.passed {
        background: var(--green);
      }
      .run-report-status.failed {
        background: var(--destructive);
      }
      .run-report-status.error {
        background: var(--orange);
      }
      .run-mock > summary {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem 0.75rem;
        align-items: baseline;
        position: relative;
        padding: 0.375rem 2.75rem 0.375rem 0.75rem;
        cursor: pointer;
        list-style: none;
      }
      .run-trace summary::-webkit-details-marker,
      .run-mock > summary::-webkit-details-marker {
        display: none;
      }
      /* A bordered + in the top-right corner, − when it is open; out of the flow, so a wrapping
         line never leaves it on a line of its own */
      .run-mock > summary::after {
        content: "+";
        position: absolute;
        top: 0.5rem;
        right: 0.75rem;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 1.25em;
        height: 1.25em;
        border: 1px solid var(--input);
        border-radius: 3px;
        color: var(--muted-foreground);
        font-family: var(--font-mono);
        font-size: var(--font-size-small);
        line-height: 1;
      }
      .run-mock[open] > summary::after {
        content: "−";
      }
      .run-mock > summary:hover::after {
        color: var(--foreground);
        border-color: var(--muted-foreground);
      }
      /* The Execution Log heading row: the title, then the layout toggle on the right */
      .run-log-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        margin: 0.75rem 0 0.375rem;
      }
      .run-log-head h4 {
        margin: 0;
      }
      .log-toggle {
        padding: 2px 8px;
        font-size: var(--font-size-xs);
        font-weight: 400;
      }
      /* An entry's row: #, step, method and URL, status, outcome, expander. Closed: fixed columns,
         one row, the URL cut with an ellipsis. Open: the URL whole, on a second line. */
      .run-trace summary {
        display: grid;
        grid-template-columns: 1.75em 9em minmax(0, 1fr) 5.5em 4.25em 1em 1.25em;
        align-items: center;
        gap: 0.625rem;
        padding: 0.375rem 0.75rem;
        cursor: pointer;
        list-style: none;
      }
      .run-trace summary > span {
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* Open: the method and URL get a line of their own under the step, the whole row wide,
         and every cell wraps (the URL breaks anywhere); the outcome and expander stay on the
         first line */
      .run-trace details[open] > summary {
        grid-template-columns: 1.75em minmax(0, 1fr) auto 4.25em 1em 1.25em;
        grid-template-areas:
          "seq step status time outcome expander"
          ". request request request request request";
        align-items: start;
        row-gap: 0.125rem;
      }
      .run-trace details[open] > summary > span {
        white-space: normal;
        overflow: visible;
        overflow-wrap: anywhere;
      }
      .run-trace details[open] > summary > .trace-seq {
        grid-area: seq;
      }
      .run-trace details[open] > summary > .trace-step {
        grid-area: step;
      }
      .run-trace details[open] > summary > .trace-request {
        grid-area: request;
      }
      .run-trace details[open] > summary > .trace-status {
        grid-area: status;
      }
      .run-trace details[open] > summary > .trace-time {
        grid-area: time;
      }
      .run-trace details[open] > summary > .trace-outcome {
        grid-area: outcome;
      }
      .run-trace details[open] > summary > .trace-expander {
        grid-area: expander;
      }
      .run-trace details[open] > summary > .trace-request:empty {
        display: none;
      }
      .trace-seq {
        color: var(--muted-foreground);
        font-variant-numeric: tabular-nums;
      }
      .trace-status {
        font-variant-numeric: tabular-nums;
      }
      .trace-time {
        text-align: right;
        color: var(--muted-foreground);
        font-size: var(--font-size-small);
        font-variant-numeric: tabular-nums;
      }
      .trace-outcome {
        text-align: center;
        font-weight: 700;
      }
      /* The expander: a bordered +, − when the entry is open */
      .trace-expander {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 1.25em;
        height: 1.25em;
        border: 1px solid var(--input);
        border-radius: 3px;
        color: var(--muted-foreground);
        font-family: var(--font-mono);
        font-size: var(--font-size-small);
        line-height: 1;
      }
      .trace-expander::before {
        content: "+";
      }
      .run-trace details[open] .trace-expander::before {
        content: "−";
      }
      .run-trace summary:hover .trace-expander {
        color: var(--foreground);
        border-color: var(--muted-foreground);
      }
      .trace-check-failed {
        color: var(--destructive);
        font-weight: 600;
      }
      /* The expanded entry's first line: the failed check and its action, the attempt, mocked */
      .trace-detail {
        margin: 0.5rem 0.75rem 0;
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem 0.75rem;
        align-items: baseline;
      }
      .run-trace details[open] summary,
      .run-mock[open] > summary {
        border-bottom: 1px solid var(--border);
      }
      .run-trace details > :not(summary) {
        margin-left: 0.75rem;
        margin-right: 0.75rem;
      }
      .run-trace details > pre:last-child {
        margin-bottom: 0.75rem;
      }
      .trace-step {
        font-weight: 600;
      }
      .trace-request {
        font-family: var(--font-mono);
        font-size: var(--font-size-small);
        color: var(--muted-foreground);
      }
      .trace-success .trace-outcome {
        color: var(--green);
      }
      .trace-failure .trace-outcome,
      .run-problem,
      .run-error {
        color: var(--destructive);
      }
      /* The run's error under the log: on the darker input surface, for contrast with the red */
      .flow-run pre.run-error {
        margin-top: 0.5rem;
        padding: 0.75rem;
        border-radius: var(--radius);
        background: var(--input-background);
      }
      .flow-problems .warning {
        color: var(--muted-foreground);
      }
      code,
      pre {
        font-family: var(--font-mono);
        font-size: var(--font-size-small);
      }
    `,
  ];

  connectedCallback() {
    super.connectedCallback();
    this.theme = normalizeTheme(this.theme).theme;
    if (!this.getAttribute("theme")) this.setAttribute("theme", this.theme);
    if (!"dark, light, system, auto,".includes(`${this.colorScheme},`)) this.colorScheme = "dark";
    if (!this.getAttribute("color-scheme")) this.setAttribute("color-scheme", this.colorScheme);
    applyCustomTheme(this, this.theme);
    this.animator.connect();
    // Reconnected after a load: listen to the paired elements again
    if (this.doc) {
      this.watchElements();
      this.useElementSpecs();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.runAbort?.abort();
    this.unwatchElements();
    this.animator.disconnect();
  }

  constructor() {
    super();
    // A report dropped on the element is shown like `report-url`, when the page allows it
    this.addEventListener("dragover", (e: DragEvent) => {
      if (this.allowReportDrop !== "true" || !e.dataTransfer?.types?.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    });
    this.addEventListener("drop", async (e: DragEvent) => {
      const file = e.dataTransfer?.files?.[0];
      if (this.allowReportDrop !== "true" || !file) return;
      e.preventDefault();
      this.showReport(await file.text(), file.name);
    });
  }

  /**
   * Shows a recorded run of <span class="mono yellow">rapidoc flow run</span>: its report.json or
   * run.har, as text or parsed, as <span class="mono yellow">report-url</span> does. <span
   * class="mono yellow">name</span> is shown above the log. Returns false, and says why in the run
   * panel, when it is neither.
   * @public
   */
  showReport(report: string | object, name = "report"): boolean {
    try {
      this.report = readRunReport(report);
      this.reportName = name;
      this.reportError = "";
      this.reportAside = false;
      return true;
    } catch (err) {
      // applyReport clears the log of the report shown until now
      this.report = null;
      this.reportError = `Could not read ${name}: ${err.message}`;
      return false;
    }
  }

  private async loadReport(url: string) {
    if (!url) {
      this.report = null;
      this.reportError = "";
      return;
    }
    const name = url.split(/[?#]/)[0].split("/").pop() || url;
    try {
      const text = await this.fetchText(new URL(url, document.baseURI).href);
      if (this.reportUrl === url) this.showReport(text, name);
    } catch (err) {
      if (this.reportUrl !== url) return;
      this.report = null;
      this.reportError = `Could not load ${url}: ${err.message}`;
    }
  }

  willUpdate(changed) {
    // The shown workflow's run from the report, in place of the run panel's log: on a new report,
    // document or workflow
    if (
      changed.has("report") ||
      changed.has("reportAside") ||
      changed.has("doc") ||
      changed.has("workflowId")
    ) {
      this.applyReport();
    }
  }

  /**
   * Puts the shown workflow's run from the report into the log, or clears a report's log when
   * there is none to show any more (the report is gone or set aside, or has no run of this
   * workflow). A live run in progress is left alone, and so is its result: the reader gets the
   * recorded run with Show recorded run, or by picking a workflow.
   */
  private applyReport() {
    const graph = this.report && !this.reportAside && this.graph;
    const run = graph ? this.recordedRunOf(graph.workflowId) : null;
    if (!run) {
      if (this.reportRun) this.resetRun();
      return;
    }
    if (this.runState === "running") return;
    const mocked = new Set(this.report.mocked || []);
    this.clearLog();
    this.reportRun = run;
    this.runState = "done";
    this.runSentInputs = run.inputs || null;
    this.trace = run.log.map((e) => ({ ...e, mocked: mocked.has(e.source) }));
    this.runResult = run.outputs
      ? { isError: false, content: [{ text: JSON.stringify(run.outputs, null, 2) }] }
      : run.message && run.status !== "passed"
        ? { isError: true, content: [{ text: run.message }] }
        : null;
  }

  /**
   * After a run, live or from a report: each step's box marked passed, failed or skipped (its
   * last attempt), and its number of attempts when there were several.
   */
  private runMarks(graph) {
    const classes: Record<string, string[]> = {};
    const badges: Record<string, string> = {};
    if (!this.trace.length && !this.reportRun) return { classes, badges };
    const last = new Map();
    const attempts = new Map();
    for (const e of this.trace) {
      if (String(e.stepId).includes(" › ")) continue;
      last.set(e.stepId, e.outcome);
      attempts.set(e.stepId, (attempts.get(e.stepId) || 0) + 1);
    }
    for (const step of graph.steps) {
      const id = step.stepId;
      const recorded = this.reportRun?.steps?.[id];
      const outcome = last.get(id);
      const status =
        recorded?.status === "skipped"
          ? "skipped"
          : outcome
            ? outcome === "success"
              ? "passed"
              : "failed"
            : recorded?.status === "passed" || recorded?.status === "failed"
              ? recorded.status
              : this.runState === "done"
                ? "skipped"
                : "";
      if (status) classes[id] = [`rf-${status}`];
      const n = attempts.get(id) || 0;
      if (n > 1) badges[id] = `${n} attempts`;
    }
    return { classes, badges };
  }

  updated(changed) {
    if (this.revealRunOutput) this.scrollToRunOutput();
    if (changed.has("theme")) {
      const normalized = normalizeTheme(this.theme).theme;
      if (normalized !== this.theme) this.theme = normalized;
      applyCustomTheme(this, this.theme);
    }
    if (changed.has("reportUrl")) this.loadReport(this.reportUrl);
    if (changed.has("arazzoUrl") || changed.has("openapiUrl")) {
      if (this.skipLoad) this.skipLoad = false;
      else this.load();
    } else if (changed.has("for")) {
      // Other elements to pair with: the document and the specs this element loaded stay. While
      // the first document loads, that load pairs them when it is done.
      if (this.doc) this.repair(this.allowArazzoUrlLoad === "true");
      else if (!this.loading) this.load();
    }
    if (changed.has("sources") || changed.has("doc") || changed.has("workflowId")) {
      this.applyFilters();
    }
    this.updateAnimation(changed);
    // A redrawn diagram has lost the highlight classes
    this.linkedStepId = "";
  }

  /**
   * Loads the Arazzo spec and its OpenAPI sources. Fires <span class="mono
   * yellow">after-load</span> when done.
   * @public
   */
  async load() {
    const id = ++this.loadId;
    if (!this.arazzoUrl) {
      this.doc = null;
      // A load this one replaces no longer clears it
      this.loading = false;
      return;
    }
    this.loading = true;
    this.loadError = "";
    const fromBox = this.followArazzo;
    this.followArazzo = false;
    // Another document set by the page (or the box) starts a new trail
    if (!this.followingStep) {
      this.openedFrom = [];
      this.pendingWorkflow = "";
    }
    this.followingStep = false;
    try {
      const arazzoUrl = this.arazzoHref;
      const doc = await this.readDocument(arazzoUrl);
      const problems = validateArazzo(doc);
      const sources = new Map();
      const specObjects = new Map();
      const unloadable = new Set<string>();
      // With the URL box, this element manages the document: on any load (from the box, or the
      // page setting arazzo-url), each paired element loads its source when it shows another spec
      // (or none). Without the box the page decides what the elements show.
      const following = fromBox || this.allowArazzoUrlLoad === "true";
      const pairs = this.pairElements(doc, arazzoUrl);
      await Promise.all(
        openapiSources(doc).map(async (s) => {
          // A <rapi-doc>'s source is its own (loaded already, or loaded once this load is done;
          // its spec-loaded indexes it), so it is fetched once
          if (this.suppliesSpec(doc, s.name, pairs.get(s.name))) return;
          const read = await this.readSource(doc, s, arazzoUrl);
          if (read.problem) {
            unloadable.add(s.name);
            problems.push(read.problem);
          } else {
            sources.set(s.name, indexOperations(read.openapi));
            specObjects.set(s.name, read.openapi);
          }
        }),
      );
      // The Arazzo sources, for steps that call their workflows; an OpenAPI document this one
      // names already (the same URL) keeps its name
      const registry = createSourceRegistry();
      for (const s of openapiSources(doc))
        registry.reserve(s.name, this.sourceUrl(doc, s, arazzoUrl));
      const read = (url: string) => this.readDocument(url);
      const arazzoSources = await loadArazzoSources(
        doc,
        arazzoUrl,
        registry,
        { resolve: (url, base) => new URL(url, base).href, readSpec: read, readArazzo: read },
        {
          // A source that can't load is a problem, and the steps calling it can't run
          onError: (err) => {
            const why =
              err.kind === "cycle"
                ? `it loads ${err.from}, which loads it`
                : err.kind === "depth"
                  ? `Arazzo documents load each other more than ${MAX_ARAZZO_DEPTH} deep`
                  : err.message;
            problems.push({
              level: "warning",
              path: `sourceDescriptions.${err.description.name}`,
              message: `could not load ${err.description.url || err.description.name}: ${why}`,
            });
          },
        },
      );
      if (id !== this.loadId) return;
      this.boxError = "";
      this.boxValue = null;
      this.beforeBoxLoad = null;
      this.doc = doc;
      this.sources = sources;
      this.specObjects = specObjects;
      this.arazzoSources = arazzoSources;
      this.importedSpecs = new Map(registry.sources.map((o) => [o.name, o.spec]));
      this.problems = problems;
      this.unloadable = unloadable;
      // A link's workflow (update-route), unless this document came from the URL box: the link
      // was to the one before
      const linked = this.updateRoute === "true" && !fromBox ? this.readRoute() : null;
      if (linked?.workflow && this.workflowIds.includes(linked.workflow)) {
        this.workflowId = linked.workflow;
      }
      // Opened from a step that calls one of its workflows, or gone back to
      if (this.pendingWorkflow && this.workflowIds.includes(this.pendingWorkflow)) {
        this.workflowId = this.pendingWorkflow;
      }
      this.pendingWorkflow = "";
      this.resetRun();
      if (fromBox) {
        this.selectedStepId = "";
        this.writeRoute();
      }
      this.emit("after-load", { doc, problems });
      // Then the elements, as `for` names them now (an after-load listener may have changed it):
      // paired, told to load their sources, and the specs they hold already indexed
      await this.repair(following);
      // A link's step: selected (its operation shown in its element) and scrolled into view
      if (linked?.step && id === this.loadId) await this.showLinkedStep(linked.step);
    } catch (err) {
      if (id !== this.loadId) return;
      // From the URL box with a document already shown: keep it, and the elements that go with
      // it (it only follows a document that loaded), say why next to the box, and keep the typed URL
      const before = this.beforeBoxLoad;
      this.beforeBoxLoad = null;
      if (fromBox && this.doc && before) {
        this.boxValue = this.arazzoUrl;
        this.boxError = `Could not load ${this.arazzoUrl}: ${err.message}. Still showing ${before.arazzoUrl}.`;
        this.skipLoad =
          before.arazzoUrl !== this.arazzoUrl || before.openapiUrl !== this.openapiUrl;
        this.arazzoUrl = before.arazzoUrl;
        this.workflowId = before.workflowId;
        this.openapiUrl = before.openapiUrl;
        return;
      }
      this.doc = null;
      this.loadError = err.message;
    } finally {
      if (id === this.loadId) this.loading = false;
    }
  }

  private async fetchText(url: string) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`${resp.status} ${resp.statusText}`);
    return resp.text();
  }

  /** An Arazzo or OpenAPI document, parsed: one given to loadArazzo, or else fetched. */
  private async readDocument(url: string) {
    if (this.givenDocs.has(url)) return this.givenDocs.get(url);
    return parseDocument(await this.fetchText(url));
  }

  /**
   * Shows an Arazzo document given as an object or as YAML or JSON text, instead of one fetched
   * from <span class="mono yellow">arazzo-url</span>, for pages that read their documents
   * themselves (an attachment, a file picker, an editor). <span class="mono
   * fg-color">options.url</span> is the address it is given for (default <span class="mono
   * yellow">arazzo.yaml</span>, relative to the page): its source descriptions resolve against it.
   * <span class="mono fg-color">options.sources</span> gives the documents they name, objects or
   * text, each keyed by its source description's name or by its URL (relative to <span class="mono
   * fg-color">options.url</span>); an Arazzo source's own sources can be given by URL too. Any
   * document not given is fetched as usual. When this element follows the document (<span
   * class="mono yellow">allow-arazzo-url-load</span>), it hands paired elements the given specs;
   * otherwise the page loads them, as with <span class="mono yellow">arazzo-url</span>. The
   * given documents are read from memory at those addresses until the next call, also when a step
   * opens another of them. Resolves once loaded (after <span class="mono
   * yellow">after-load</span>); rejects if a given document is not valid YAML or JSON.
   * @public loadArazzo(arazzo, options)
   */
  async loadArazzo(
    arazzo: string | object,
    options: { url?: string; sources?: Record<string, string | object> } = {},
  ) {
    const doc = parseDocument(arazzo);
    const address = String(options.url ?? "").trim() || "arazzo.yaml";
    const href = new URL(address, document.baseURI).href;
    // A source's name → the address it is read from (for the first OpenAPI source, openapi-url's)
    const byName = new Map<string, string>();
    for (const s of Array.isArray(doc.sourceDescriptions) ? doc.sourceDescriptions : []) {
      if (!s?.name || typeof s.url !== "string") continue;
      const url = s.type === "arazzo" ? new URL(s.url, href).href : this.sourceUrl(doc, s, href);
      byName.set(s.name, url);
    }
    const given = new Map<string, any>([[href, doc]]);
    for (const [key, value] of Object.entries(options.sources ?? {})) {
      given.set(byName.get(key) ?? new URL(key, href).href, parseDocument(value));
    }
    this.givenDocs = given;
    // Loaded here, so the returned promise waits for it; the property change does not load again
    this.skipLoad = this.arazzoUrl !== address;
    this.arazzoUrl = address;
    await this.load();
  }

  /**
   * Has a paired element show a source: the given document when there is one (with the source's
   * URL, which a <rapi-doc> keeps as its spec-url), else its URL.
   */
  private handOver(el, url: string) {
    const given = this.givenDocs.get(url);
    const mini = el.tagName === "RAPI-DOC-MINI";
    if (given) {
      this.handedDocs.set(el, given);
      if (mini) this.handedOver.set(el, url);
      // A copy: the element may resolve its spec in place, and this element indexes the given one
      el.loadSpec?.(structuredClone(given), { url });
      return;
    }
    this.handedOver.delete(el);
    this.handedDocs.delete(el);
    if (mini) el.setAttribute("spec-url", url);
    else el.loadSpec?.(url);
  }

  /**
   * Whether a paired element shows a source already: its spec-url, or the document handed over.
   * A given document counts only when it is the one handed over: loadArazzo() again with the
   * same address and another document hands that one over.
   */
  private showsSource(el, url: string) {
    const given = this.givenDocs.get(url);
    if (given && this.handedDocs.get(el) !== given) return false;
    return this.elementSpecUrl(el) === url || this.handedOver.get(el) === url;
  }

  /** The parsed Arazzo spec, for a <rapi-doc> that exports workflow tools; null until loaded. */
  get arazzoDocument(): any {
    return this.doc;
  }

  /** The text of workflow-runtime.js, for the project a paired <rapi-doc> exports. */
  get workflowRuntimeSource(): string {
    return workflowRuntimeSource;
  }

  /** The Arazzo spec's address in full, as fetched; "" without one. */
  private get arazzoHref(): string {
    return this.arazzoUrl ? new URL(this.arazzoUrl, document.baseURI).href : "";
  }

  private get workflowIds(): string[] {
    return (this.doc?.workflows || []).map((w) => w?.workflowId).filter(Boolean);
  }

  private get graph() {
    if (!this.doc) return null;
    const ids = this.workflowIds;
    const wanted = ids.includes(this.workflowId) ? this.workflowId : ids[0];
    return buildFlowGraph(this.doc, wanted, { sources: this.sources });
  }

  /** The elements `for` names, in order (ids separated by spaces). */
  private forElements(): any[] {
    const root = this.getRootNode() as Document | ShadowRoot;
    return String(this.for || "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => root.getElementById?.(id) || document.getElementById(id))
      .filter(Boolean);
  }

  /** Listens to the elements `for` names: spec-loaded indexes their spec, mock-server redraws. */
  private watchElements() {
    const elements = this.forElements();
    if (
      elements.length === this.watched.length &&
      elements.every((el, i) => el === this.watched[i])
    )
      return;
    this.unwatchElements();
    this.watched = elements;
    this.mockObserver = new MutationObserver(() => this.requestUpdate());
    for (const el of elements) {
      el.addEventListener("spec-loaded", this.onSpecLoaded);
      this.mockObserver.observe(el, { attributes: true, attributeFilter: ["mock-server"] });
    }
  }

  private unwatchElements() {
    for (const el of this.watched) el.removeEventListener("spec-loaded", this.onSpecLoaded);
    this.watched = [];
    this.mockObserver?.disconnect();
    this.mockObserver = null;
  }

  /** Where an OpenAPI source is fetched from: openapi-url for the first, else its URL. */
  private sourceUrl(doc, source, arazzoUrl: string) {
    if (this.overridesUrl(doc, source)) return new URL(this.openapiUrl, document.baseURI).href;
    return new URL(source.url, arazzoUrl).href;
  }

  /** Whether openapi-url replaces a source's own URL: it does for the first OpenAPI source. */
  private overridesUrl(doc, source) {
    return Boolean(this.openapiUrl) && openapiSources(doc)[0] === source;
  }

  /**
   * Reads an OpenAPI source: its document, or the problem to show when it can't be loaded (which
   * names the URL as the page wrote it: openapi-url, or the source's own).
   */
  private async readSource(doc, source, arazzoUrl: string) {
    try {
      return { openapi: await this.readDocument(this.sourceUrl(doc, source, arazzoUrl)) };
    } catch (err) {
      const url = this.overridesUrl(doc, source) ? this.openapiUrl : source.url;
      return {
        problem: {
          level: "warning",
          path: `sourceDescriptions.${source.name}`,
          message: `could not load ${url}: ${err.message}`,
        },
      };
    }
  }

  /**
   * Whether a paired element supplies its source's spec: a <rapi-doc> does, unless openapi-url names
   * the first source's. A <rapi-doc-mini> does not, since it is filtered to the shown workflow:
   * this element loads that source itself.
   */
  private suppliesSpec(doc, name: string, el: any) {
    if (!el || el.tagName === "RAPI-DOC-MINI") return false;
    return !(this.openapiUrl && openapiSources(doc)[0]?.name === name);
  }

  /** The URL of the spec an element shows, absolute; "" for none or a spec object. */
  private elementSpecUrl(el): string {
    return el?.specUrl ? new URL(el.specUrl, document.baseURI).href : "";
  }

  /** Which element `for` names goes with which OpenAPI source, by source name (see `for`). */
  private pairElements(doc, arazzoUrl: string): Map<string, any> {
    const list = openapiSources(doc);
    const elements = this.forElements();
    const pairs = new Map();
    const unnamed = [];
    for (const el of elements) {
      const name = el.getAttribute("arazzo-source");
      if (!name) unnamed.push(el);
      else if (list.some((s) => s.name === name) && !pairs.has(name)) pairs.set(name, el);
    }
    const rest = [];
    for (const el of unnamed) {
      const url = this.elementSpecUrl(el);
      const match =
        url && list.find((s) => !pairs.has(s.name) && this.sourceUrl(doc, s, arazzoUrl) === url);
      if (match) pairs.set(match.name, el);
      else rest.push(el);
    }
    for (const el of rest) {
      const free = list.find((s) => !pairs.has(s.name));
      if (!free) break;
      pairs.set(free.name, el);
    }
    return pairs;
  }

  /**
   * Pairs the elements `for` names with the document's OpenAPI sources and, when `following`, has
   * each <rapi-doc> load its source unless it shows it already (a mini loads its source once its
   * filter is set, see applyFilters). Specs a <rapi-doc> loaded before stay while it keeps its source.
   */
  private pairUp(doc, arazzoUrl: string, following: boolean) {
    this.watchElements();
    const list = openapiSources(doc);
    const pairs = this.pairElements(doc, arazzoUrl);
    this.awaited = new Map();
    for (const [name, el] of pairs) {
      const source = list.find((s) => s.name === name);
      if (!following || (this.openapiUrl && source === list[0])) continue;
      const url = this.sourceUrl(doc, source, arazzoUrl);
      this.awaited.set(el, url);
      if (el.tagName !== "RAPI-DOC-MINI" && !this.showsSource(el, url)) this.handOver(el, url);
    }
    const kept = new Map();
    for (const [name, entry] of this.pairedSpecs) {
      if (pairs.get(name) === entry.el) kept.set(name, entry);
    }
    this.paired = pairs;
    this.pairedSpecs = kept;
  }

  /**
   * Pairs the elements `for` names again, indexes the specs they hold, and loads the sources that
   * no element supplies and this element has not loaded yet (one that a mini took over from a
   * <rapi-doc>, say).
   */
  private async repair(following: boolean) {
    const doc = this.doc;
    if (!doc) return;
    const arazzoUrl = this.arazzoHref;
    this.pairUp(doc, arazzoUrl, following);
    this.useElementSpecs();
    this.applyFilters();
    const missing = openapiSources(doc).filter(
      (s) =>
        !this.specObjects.has(s.name) &&
        !this.fetching.has(s.name) &&
        !this.unloadable.has(s.name) &&
        !this.suppliesSpec(doc, s.name, this.paired.get(s.name)),
    );
    await Promise.all(
      missing.map(async (s) => {
        this.fetching.add(s.name);
        const read = await this.readSource(doc, s, arazzoUrl);
        this.fetching.delete(s.name);
        if (this.doc !== doc) return;
        if (read.problem) {
          this.unloadable.add(s.name);
          this.problems = [...this.problems, read.problem];
        } else {
          this.specObjects = new Map(this.specObjects).set(s.name, read.openapi);
          this.sources = new Map(this.sources).set(s.name, indexOperations(read.openapi));
        }
      }),
    );
  }

  /**
   * Indexes the specs the paired <rapi-doc> elements have processed, each as its source. Runs
   * after a load and on each `spec-loaded`, since they often finish after <rapi-flow>. Until then,
   * steps of those sources show their operationId. `only` limits it to one element.
   */
  private useElementSpecs(only?: any) {
    if (!this.doc) return;
    const sources = new Map(this.sources);
    const specs = new Map(this.pairedSpecs);
    let changed = false;
    for (const [name, el] of this.paired) {
      if (!this.suppliesSpec(this.doc, name, el) || (only && el !== only)) continue;
      const spec = el.resolvedSpec;
      if (!spec || spec.isSpecLoading || spec.specLoadError || el.loading) continue;
      // Asked to load its source (the URL box): not until it holds that one
      const awaited = this.awaited.get(el);
      if (awaited && this.elementSpecUrl(el) !== awaited) continue;
      const held = specs.get(name);
      const index = held?.spec === spec ? held.index : indexResolvedSpec(spec);
      if (sources.get(name) === index) continue;
      specs.set(name, { el, url: this.elementSpecUrl(el), spec, index });
      sources.set(name, index);
      changed = true;
    }
    if (!changed) return;
    this.pairedSpecs = specs;
    this.sources = sources;
  }

  /**
   * Shows each paired <rapi-doc-mini> the shown workflow's operations of its source, in step order
   * (filter-operations; a source the workflow does not call shows none), once this element has
   * loaded that source; then, when it follows the document, has the mini load its source, filtered
   * from its first load.
   */
  private applyFilters() {
    const graph = this.graph;
    if (!graph) return;
    for (const [name, el] of this.paired) {
      if (el.tagName !== "RAPI-DOC-MINI" || !this.specObjects.has(name)) continue;
      const terms = graph.steps
        .map((s) => s.operation)
        .filter((op) => op?.source === name)
        .map((op) => `${op.method.toUpperCase()} ${op.path}`);
      const text = [...new Set(terms)].join(" ") || "!/**";
      if (el.getAttribute("filter-operations") !== text) el.setAttribute("filter-operations", text);
      const url = this.awaited.get(el);
      if (url && !this.showsSource(el, url)) this.handOver(el, url);
    }
  }

  /** The OpenAPI document of the first source and every source's, by name, for the runtime. */
  private specInputs() {
    const first = openapiSources(this.doc)[0];
    const sources = Object.fromEntries(this.specObjects);
    for (const [name, entry] of this.pairedSpecs) sources[name] = entry.spec;
    // The OpenAPI documents of the Arazzo sources that are not this document's own
    for (const [name, spec] of this.importedSpecs) sources[name] ??= spec;
    return { first, spec: first ? sources[first.name] : null, sources };
  }

  /** The paired elements whose in-browser mock is on, by source name. */
  private get mockedSources(): Set<string> {
    const names = new Set<string>();
    for (const [name, el] of this.paired) if (el.mockServer === "true") names.add(name);
    return names;
  }

  /** A paired element's in-browser mock answers runs (all of them, or the steps on its source). */
  private get inBrowserMock(): boolean {
    return this.mockedSources.size > 0;
  }

  /** A mock answers runs: a paired element's in the browser, or a mock server (server-is-mock). */
  private get runsMocked(): boolean {
    return this.inBrowserMock || this.serverIsMock === "true";
  }

  /** Shows another Arazzo document at one of its workflows, keeping the trail that led there. */
  private openDocument(url: string, workflowId: string) {
    this.pendingWorkflow = workflowId;
    this.followingStep = true;
    this.selectedStepId = "";
    this.arazzoUrl = url;
  }

  /** Back to the document (and workflow) a step's call came from. */
  private goBack() {
    const trail = [...this.openedFrom];
    const back = trail.pop();
    if (!back) return;
    this.openedFrom = trail;
    this.openDocument(back.url, back.workflowId);
  }

  /** The link back above the diagram, after opening another document's workflow from a step. */
  private renderBackLink() {
    const back = this.openedFrom[this.openedFrom.length - 1];
    if (!back) return nothing;
    const file = decodeURIComponent(new URL(back.url).pathname.split("/").pop() || back.url);
    return html`<button type="button" class="btn btn-outline flow-back" part="btn btn-outline back-button" @click=${() => this.goBack()}>
      ‹ Back to ${file} · ${back.workflowId}
    </button>`;
  }

  /** The workflow and step a link names (update-route): `?workflow=` and `?step=`. */
  private readRoute() {
    const params = new URLSearchParams(window.location.search);
    return { workflow: params.get("workflow") || "", step: params.get("step") || "" };
  }

  /**
   * Puts the shown workflow and the selected step in the address (update-route), replacing the
   * entry and keeping history.state, which a router may hold. The hash stays <rapi-doc>'s.
   */
  private writeRoute() {
    const graph = this.graph;
    if (this.updateRoute !== "true" || !graph) return;
    const url = new URL(window.location.href);
    url.searchParams.set("workflow", graph.workflowId);
    if (graph.steps.some((s) => s.stepId === this.selectedStepId))
      url.searchParams.set("step", this.selectedStepId);
    else url.searchParams.delete("step");
    if (url.href !== window.location.href)
      window.history.replaceState(window.history.state, "", url.href);
  }

  /** Selects a step from a link and scrolls its box into view, once the diagram is drawn. */
  private async showLinkedStep(stepId: string) {
    const step = this.graph?.steps.find((s) => s.stepId === stepId);
    if (!step) return;
    this.selectStep(stepId);
    // Its element may still be loading its spec: show the operation on its spec-loaded then
    if (!(await this.showOperation(step))) this.linkedFocus = stepId;
    await this.updateComplete;
    this.scrollToStep(stepId);
  }

  /** Scrolls a step's box to the middle of the view. */
  private scrollToStep(stepId: string) {
    const box = this.renderRoot.querySelector(`.rf-step[data-step-id="${CSS.escape(stepId)}"]`);
    if (box) this.scrollToCenter(box.getBoundingClientRect());
  }

  private selectStep(stepId: string) {
    const graph = this.graph;
    const step = graph?.steps.find((s) => s.stepId === stepId);
    if (!step) return;
    this.selectedStepId = stepId;
    const op = step.operation;
    this.emit("step-click", {
      workflowId: graph.workflowId,
      stepId,
      operation: op,
      workflowRef: step.workflowId,
    });
    if (step.kind === "workflow" && this.workflowIds.includes(step.workflowId)) {
      this.workflowId = step.workflowId;
      this.selectedStepId = "";
      this.writeRoute();
      return;
    }
    // A workflow of another Arazzo document: open that document at it, with a way back
    const other = step.kind === "workflow" && parseWorkflowRef(step.workflowId);
    const target = other && this.arazzoSources[other.source];
    if (target) {
      this.openedFrom = [
        ...this.openedFrom,
        { url: this.arazzoHref, workflowId: graph.workflowId },
      ];
      this.openDocument(target.location, other.workflowId);
      return;
    }
    this.writeRoute();
    this.linkedFocus = "";
    // The step's entries open, also ones the reader closed
    this.trace.forEach((e, n) => e.stepId === stepId && this.entryOpen.delete(n));
    this.showOperation(step).then((shown) => {
      // No element shows its operation: bring the step's entries in the log into view, opened
      if (shown || !this.trace.some((e) => e.stepId === stepId)) return;
      this.updateComplete.then(() => {
        const entry = this.renderRoot.querySelector(
          `.run-trace li[data-step-id="${CSS.escape(stepId)}"]`,
        );
        entry?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    });
  }

  /**
   * Shows a step's operation in the element paired with its source: a mini expands it in place,
   * <rapi-doc> scrolls its reference to it. False when that element does not have it (yet).
   */
  private async showOperation(step): Promise<boolean> {
    const op = step?.operation;
    const el = op && this.paired.get(op.source);
    if (!el) return false;
    if (typeof el.showOperation === "function") {
      return el.showOperation(`${op.method.toUpperCase()} ${op.path}`);
    }
    const target = (el.resolvedSpec?.tags || [])
      .flatMap((t) => t.paths || [])
      .find(
        (p) =>
          (op.operationId && p.operationId === op.operationId) ||
          (p.method === op.method && p.path === op.path),
      );
    if (!target?.elementId) return false;
    el.scrollToPath(target.elementId);
    return true;
  }

  /**
   * A linked step whose operation's element had not loaded its spec yet: shown on that element's
   * spec-loaded, after <rapi-doc> has gone to its own hash or first section (it does right after
   * the event, or 100ms later in read mode).
   */
  private showLinkedOperation(el) {
    const step = this.graph?.steps.find((s) => s.stepId === this.linkedFocus);
    if (!step || this.paired.get(step.operation?.source) !== el) return;
    const stepId = this.linkedFocus;
    window.setTimeout(async () => {
      if (this.linkedFocus !== stepId) return;
      if (await this.showOperation(step)) this.linkedFocus = "";
    }, 150);
  }

  private onDiagramEvent(e: Event) {
    if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ") return;
    const target = e.target as Element;
    // The animation's controls, on the first box: START plays from the start, pause holds it or
    // goes on, the speed cycles
    const control = target?.closest?.(".rf-anim-btn");
    if (control) {
      e.preventDefault();
      if (control.classList.contains("rf-anim-start-btn")) this.replayAnimation();
      else if (control.classList.contains("rf-anim-pause-btn")) {
        if (this.animator.state === "playing") this.pauseAnimation();
        else this.playAnimation();
      } else {
        const next = SPEEDS[(SPEEDS.indexOf(this.animSpeed) + 1) % SPEEDS.length];
        this.animateSpeed = String(next);
      }
      return;
    }
    const el = target?.closest?.(".rf-jump, .rf-clickable");
    if (!el) return;
    e.preventDefault();
    // A step name in the outputs box or a value line: bring that step into view, then select it
    if (el.classList.contains("rf-jump")) {
      const stepId = el.getAttribute("data-from-step") || "";
      this.selectStep(stepId);
      // Selecting redraws the diagram, so scroll to the new step box once it is drawn
      this.updateComplete.then(() => this.scrollToStep(stepId));
      return;
    }
    this.selectStep(el.getAttribute("data-step-id") || "");
  }

  /**
   * Highlights the step under the pointer together with its goto and retry lines, the value lines
   * that read it and its rows in the outputs box (or, from an output row, the step it comes from). The diagram is an SVG string,
   * so the classes are set on its elements directly.
   */
  private onDiagramHover(e: Event) {
    const el =
      e.type === "mouseleave"
        ? null
        : (e.target as Element)?.closest?.("[data-step-id], [data-from-step]");
    const id = el?.getAttribute("data-step-id") || el?.getAttribute("data-from-step") || "";
    if (id === this.linkedStepId) return;
    this.linkedStepId = id;
    const svg = this.renderRoot.querySelector(".flow-diagram svg");
    if (!svg) return;
    svg.querySelectorAll(".rf-linked").forEach((n) => n.classList.remove("rf-linked"));
    if (!id) return;
    const sel = CSS.escape(id);
    svg
      .querySelectorAll(`[data-step-id="${sel}"], [data-from-step="${sel}"]`)
      .forEach((n) => n.classList.add("rf-linked"));
  }

  /**
   * Scrolls the nearest scrolling ancestor (or the window) so a rect is centered. Used instead of
   * scrollIntoView, which does not move SVG groups in every browser.
   */
  private scrollToCenter(rect: DOMRect) {
    // Walk up through shadow roots too, in case <rapi-flow> sits inside another component
    const up = (node: Element) =>
      node.parentElement || ((node.getRootNode() as ShadowRoot).host as Element) || null;
    let el = up(this);
    while (el) {
      const { overflowY } = getComputedStyle(el);
      if (/(auto|scroll)/.test(overflowY) && el.scrollHeight > el.clientHeight) break;
      el = up(el);
    }
    const view = el ? el.getBoundingClientRect() : { top: 0, height: window.innerHeight };
    const top = rect.top - view.top - (view.height - Math.min(rect.height, view.height)) / 2;
    (el || window).scrollBy({ top, behavior: "smooth" });
  }

  private setView(view: string) {
    if (view === this.view) return;
    this.view = view as "expanded" | "compact" | "minimal";
    this.emit("view-change", { view });
  }

  /** Empties the log and what goes with it, of a live run or a recorded one. */
  private clearLog() {
    this.reportRun = null;
    this.runningStepId = "";
    this.trace = [];
    this.entryOpen.clear();
    this.runResult = null;
    this.runSentInputs = null;
    this.runProblem = "";
  }

  /**
   * Back to the form, with the shown workflow's input defaults filled in. A run in progress is
   * stopped and forgotten: its result belongs to no log any more.
   */
  private resetRun() {
    this.runAbort?.abort();
    this.runAbort = null;
    this.runState = "idle";
    this.clearLog();
    const defaults = {};
    for (const i of this.graph?.inputDetails || []) {
      if (i.default !== undefined) {
        defaults[i.name] = typeof i.default === "string" ? i.default : JSON.stringify(i.default);
      }
    }
    this.runInputs = defaults;
  }

  /** The credentials a paired element holds, by security scheme id, as the runtime takes them. */
  private credentialsFromElement(el) {
    const credentials = {};
    for (const s of el?.resolvedSpec?.securitySchemes || []) {
      const value = s?.finalKeyValue;
      if (!value || !s.securitySchemeId) continue;
      if (s.type === "apiKey") credentials[s.securitySchemeId] = value;
      else if (/^basic /i.test(value)) credentials[s.securitySchemeId] = atob(value.slice(6));
      else credentials[s.securitySchemeId] = value.replace(/^(bearer|mac)\s+/i, "");
    }
    return credentials;
  }

  /**
   * The runtime and tool that run the shown workflow, or why it cannot run. Each source's OpenAPI
   * document is its paired element's, else the one this element loaded; its requests go to the
   * server its element selected, else the spec's (`server-url` replaces the first source's);
   * credentials are the typed ones and the paired elements'.
   */
  private prepareRun(graph) {
    const { first, spec, sources } = this.specInputs();
    if (!spec) return { problem: "the OpenAPI document of the first source is not loaded" };
    const problems = [];
    const manifest = buildMcpManifest(spec, {
      arazzo: this.doc,
      sources,
      arazzoSources: this.arazzoSources,
      onProblem: (p) => problems.push(p),
    });
    const tool = manifest.tools.find((t) => t.workflow === graph.workflowId);
    if (!tool) {
      const why = problems.find((p) => p.workflowId === graph.workflowId);
      return { problem: why ? why.reasons.join("; ") : "this workflow cannot be run" };
    }
    const baseUrls = {};
    let credentials = this.typedCredentials();
    for (const [name, el] of this.paired) {
      if (el.selectedServer?.computedUrl) baseUrls[name] = el.selectedServer.computedUrl;
      credentials = { ...credentials, ...this.credentialsFromElement(el) };
    }
    if (this.serverUrl) baseUrls[first.name] = this.serverUrl;
    // x-operation URLs computed at run time may go anywhere: the page's own fetch, which the
    // browser limits (CORS), not a server's
    const runtime = createMcpWorkflowRuntime(manifest, {
      credentials,
      baseUrls,
      externalHosts: ["*"],
    });
    return { runtime, tool };
  }

  /**
   * The form's values as the workflow's inputs, by each input's type, as `rapidoc flow run` reads
   * `--input key=value`; a field left empty is no input.
   */
  private coerceInputs(graph) {
    const inputs = {};
    for (const i of graph.inputDetails) {
      const raw = this.runInputs[i.name];
      if (raw === undefined || raw === "") continue;
      inputs[i.name] = coerceInput(i.type, raw);
    }
    return inputs;
  }

  /** Runs the shown workflow in the browser, logging each step, then fires `after-workflow`. */
  private async executeRun(graph) {
    // A real run replaces the animation, which doesn't resume by itself
    this.animator.stop();
    this.animStoppedByRun = true;
    const prepared = this.prepareRun(graph);
    // A run here replaces the last one's log, or the report's
    this.clearLog();
    this.revealRunOutput = true;
    if (!prepared.runtime) {
      this.runProblem = prepared.problem;
      this.runState = "done";
      return;
    }
    const inputs = this.coerceInputs(graph);
    this.runSentInputs = inputs;
    this.runState = "running";
    // Status codes for this run: an in-browser mock reads them from its element (set for the run
    // only, for the steps on its source), any other server gets them as Prefer: code=
    const mockedSources = this.mockedSources;
    const sourceOfStep = new Map(graph.steps.map((st) => [st.stepId, st.operation?.source]));
    // x-operation steps call endpoints outside the API sources: no mock answers them
    const externalSteps = new Set(
      graph.steps.filter((st) => st.kind === "external").map((st) => st.stepId),
    );
    const codes = this.statusCodesByStep(graph);
    const restore = [];
    if (Object.keys(codes).length) {
      for (const name of mockedSources) {
        const el = this.paired.get(name);
        const byOperation = {};
        for (const step of graph.steps) {
          const op = step.operation;
          if (op?.source === name && codes[step.stepId])
            byOperation[`${op.method.toUpperCase()} ${op.path}`] = codes[step.stepId];
        }
        if (codes["*"]) byOperation["*"] = codes["*"];
        restore.push({ el, code: el.mockServerStatusCode });
        // Codes without a prefix are used in turn; a prefix (random:, cycle:) on a value says otherwise
        el.mockServerStatusCode = byOperation;
      }
      await Promise.all(restore.map((r) => r.el.updateComplete));
    }
    // A step's attempts take the codes in turn (or at random with random:)
    const pick = (list: string, attempt: number) => pickStatusCode(list, attempt - 1);
    const abort = new AbortController();
    this.runAbort = abort;
    // Read once: a run keeps the hooks it started with
    const hooks = this.hooks;
    // When each step's attempt started, for its duration in the log
    const started = new Map<string, number>();
    const result = await prepared.runtime.callTool(prepared.tool.name, inputs, {
      signal: abort.signal,
      maxStepRuns: MAX_RUN_STEPS,
      onStepStart: (e) => {
        // Steps of a workflow a step calls run inside that step, which stays the one running
        if (this.runAbort === abort && !e.calledFrom) this.runningStepId = e.stepId;
        if (!e.calledFrom) started.set(`${e.stepId}#${e.attempt}`, performance.now());
      },
      onStep: (e) => {
        // A step that finishes after Clear or a switch belongs to no log any more
        if (this.runAbort !== abort || e.calledFrom) return;
        this.runningStepId = "";
        const external = externalSteps.has(e.stepId);
        const inBrowser = mockedSources.has(sourceOfStep.get(e.stepId));
        const mocked = !external && (inBrowser || this.serverIsMock === "true");
        const since = started.get(`${e.stepId}#${e.attempt}`);
        const durationMs = since === undefined ? undefined : Math.round(performance.now() - since);
        this.trace = [...this.trace, { ...e, mocked, external, durationMs }];
      },
      beforeRequest: async (ctx) => {
        if ((await hooks?.beforeRequest?.(ctx)) === false) return false;
        const event = new CustomEvent("before-step", {
          detail: ctx,
          bubbles: true,
          composed: true,
          cancelable: true,
        });
        return this.dispatchEvent(event) ? undefined : false;
      },
      afterResponse: async (ctx) => {
        await hooks?.afterResponse?.(ctx);
        this.emit("after-step", ctx);
      },
      ...(hooks?.authenticate && { authenticate: hooks.authenticate }),
      // Steps answered in the browser take their codes from the element's mock instead
      requestHeaders: (e) => {
        if (mockedSources.has(sourceOfStep.get(e.stepId)) || externalSteps.has(e.stepId))
          return undefined;
        const code = pick(codes[e.stepId] || codes["*"] || "", e.attempt);
        return code ? { Prefer: `code=${code}` } : undefined;
      },
    });
    for (const r of restore) r.el.mockServerStatusCode = r.code;
    // Cleared or switched to another workflow while it ran: that view has moved on
    if (this.runAbort !== abort) return;
    this.runAbort = null;
    this.runningStepId = "";
    this.runResult = result;
    this.runState = "done";
    this.emit("after-workflow", {
      workflowId: graph.workflowId,
      inputs,
      result,
      trace: this.trace,
    });
  }

  /**
   * Starts the animation, or resumes it after a pause, clearing the selected step. Needs <span
   * class="mono yellow">animate</span>.
   * @public
   */
  playAnimation() {
    this.clearSelectedStep();
    this.animator.play();
  }

  /** A selected step pauses the animation: playing starts from no selection. */
  private clearSelectedStep() {
    if (!this.selectedStepId) return;
    this.selectedStepId = "";
    this.writeRoute();
  }

  /**
   * Pauses the animation where it is.
   * @public
   */
  pauseAnimation() {
    this.animator.pause();
  }

  /**
   * Plays the animation again from its first move.
   * @public
   */
  replayAnimation() {
    this.clearSelectedStep();
    this.animator.restart();
  }

  /**
   * Rebuilds the animation path when what it is made from changed (the value, the document, the
   * workflow, the OpenAPI sources), restarting it if it was playing; reads the settings; puts the
   * animation's layer back on a redrawn diagram.
   */
  private updateAnimation(changed) {
    const a = this.animator;
    const loop = this.animateLoopValue.toLowerCase();
    a.loop = loop === "infinite" ? Infinity : Math.max(1, parseInt(loop, 10) || 1);
    a.speed = this.animSpeed;
    a.controls = this.animateControls !== "false";
    a.info = this.animSingle ? "under" : "side";
    // Selecting a step pauses it, as the pause chip does: playing clears the selection and goes on
    if (changed.has("selectedStepId") && this.selectedStepId) a.pause();
    const inputs = ["animate", "doc", "workflowId", "sources", "report"];
    if (inputs.some((k) => changed.has(k))) {
      const graph = this.animateValue ? this.graph : null;
      const given = graph && {
        responses: (step) => this.documentedResponses(step),
        graphOf: (id) =>
          this.workflowIds.includes(id)
            ? buildFlowGraph(this.doc, id, { sources: this.sources })
            : null,
        run: this.recordedRunOf(graph.workflowId),
      };
      const path = graph ? buildAnimationPath(graph, this.animateValue, given) : null;
      this.animEmpty = Boolean(path) && !path.variants.length;
      // One path through the workflow (a tour of it has no branch); a recorded run is always named
      this.animSingle =
        path?.variants.length === 1 &&
        path.mode !== "report" &&
        (path.mode === "tour" || buildAnimationPath(graph, "tour", given).variants.length === 1);
      const key = path ? JSON.stringify(path.variants) : "";
      if (key !== this.animKey) {
        for (const w of path?.warnings || []) console.warn(`<rapi-flow> ${w}`);
        const wasPlaying = a.state === "playing";
        this.animKey = key;
        this.animStoppedByRun = false;
        a.setPath(path);
        if (path && (wasPlaying || this.animateStart === "load")) a.play();
        else if (path && this.animateStart === "visible" && !a.held.has("offscreen")) a.play();
      }
    }
    a.sync();
  }

  /** The status codes the OpenAPI operation of a step documents, from its loaded source. */
  private documentedResponses(step): string[] {
    const op = step.operation;
    if (!op) return [];
    const raw = this.specObjects.get(op.source) || this.importedSpecs.get(op.source);
    const responses = raw?.paths?.[op.path]?.[op.method]?.responses;
    if (responses) return Object.keys(responses);
    for (const tag of this.pairedSpecs.get(op.source)?.spec?.tags || []) {
      const p = (tag.paths || []).find(
        (x) => x.path === op.path && String(x.method).toLowerCase() === op.method,
      );
      if (p) return Object.keys(p.responses || {});
    }
    return [];
  }

  /** animate, trimmed: empty when the attribute is removed (Lit sets the property to null then). */
  private get animateValue(): string {
    return (this.animate ?? "").trim();
  }

  /** animate-loop, trimmed: its default, 1, when the attribute is removed. */
  private get animateLoopValue(): string {
    return (this.animateLoop ?? "").trim() || "1";
  }

  /** animate-speed as a number: 1 for anything that is not above 0. */
  private get animSpeed() {
    const speed = Number(this.animateSpeed);
    return speed > 0 ? speed : 1;
  }

  /**
   * A line over the diagram when `animate="report"` has no run to play. An animation's label and
   * caption are in the diagram, left of its first box, and its controls on that box: START, the
   * speed and pause (the animator draws them all).
   */
  private renderAnimation() {
    if (!this.animateValue || !this.animEmpty) return nothing;
    return html`<div class="flow-anim-empty" part="animation-label">
      <span class="flow-anim-note" part="animation-label-descr">No recorded run to play</span>
    </div>`;
  }

  /** Fires one of the element's events, out of its shadow root. */
  private emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  /**
   * The security schemes of the loaded OpenAPI sources, for the credentials fields of a standalone
   * element: `{ id, type, scheme, in, name }` each, one per scheme id (a credential applies to every
   * source that names the scheme). Sources with a paired element are left out: it has its own.
   */
  private standaloneSchemes() {
    const byId = new Map();
    for (const [name, spec] of this.specObjects) {
      if (this.paired.has(name)) continue;
      const schemes = spec?.components?.securitySchemes || spec?.securityDefinitions || {};
      for (const [id, s] of Object.entries(schemes) as [string, any][]) {
        if (s && typeof s === "object" && s.type && !byId.has(id)) {
          byId.set(id, { id, type: s.type, scheme: s.scheme, in: s.in, name: s.name });
        }
      }
    }
    return [...byId.values()];
  }

  /** The typed credentials as the runtime takes them: a string ("user:password" for Basic). */
  private typedCredentials() {
    const credentials = {};
    const schemes = this.standaloneSchemes();
    for (const [id, value] of Object.entries(this.manualCredentials)) {
      if (!value) continue;
      const scheme = schemes.find((s) => s.id === id);
      const basic = scheme?.type === "http" && String(scheme.scheme).toLowerCase() === "basic";
      credentials[id] = basic ? value : value.replace(/^bearer\s+/i, "");
    }
    return credentials;
  }

  /** One run-panel field: a two-line label (name over type) and its control, as <rapi-doc> lays out parameters. */
  private field(name, type, control, { required = false, mono = true } = {}) {
    return html`<label class="run-field">
      <span class="run-field-label">
        <span class="run-field-name" style=${mono ? "" : "font-family: var(--font-sans)"}>
          ${required ? html`<span class="run-field-required" title="Required">*</span>` : nothing}${name}
        </span>
        ${type ? html`<span class="run-field-type">${type}</span>` : nothing}
      </span>
      ${control}
    </label>`;
  }

  private renderCredentials() {
    const schemes = this.standaloneSchemes();
    if (!schemes.length) return nothing;
    const hint = (s) =>
      s.type === "apiKey"
        ? `API key (${s.in || "header"} ${s.name})`
        : s.type === "http" && String(s.scheme).toLowerCase() === "basic"
          ? "user:password"
          : "token";
    return html`<h3 part="heading heading-3">Credentials <span class="muted">kept in this page only</span></h3>
      ${schemes.map((s) =>
        this.field(
          s.id,
          s.type,
          html`<input
            type="password"
            part="textbox"
            name=${`credential-${s.id}`}
            autocomplete="off"
            .value=${this.manualCredentials[s.id] ?? ""}
            placeholder=${hint(s)}
            @input=${(e) => (this.manualCredentials = { ...this.manualCredentials, [s.id]: e.target.value })}
          />`,
        ),
      )}`;
  }

  /** A field's value: what statusCodes says (typed, or set by the host), else the step's extension */
  private statusCodeFor(graph, key: string): string {
    if (this.statusCodes && key in this.statusCodes) return String(this.statusCodes[key] ?? "");
    return graph.steps.find((s) => s.stepId === key)?.mockStatusCode || "";
  }

  /** The run's status codes with blanks dropped: `{ "*": "...", <stepId>: "..." }`. */
  private statusCodesByStep(graph): Record<string, string> {
    const out = {};
    for (const key of ["*", ...graph.steps.map((s) => s.stepId)]) {
      const codes = this.statusCodeFor(graph, key).trim();
      if (codes) out[key] = codes;
    }
    return out;
  }

  /**
   * Status codes to answer with, one row per step plus a default: for a paired element's
   * in-browser mock, or for a mock server that honours Prefer: code= (server-is-mock); not shown
   * otherwise, since a real API ignores it. Folded until a
   * status is set (statusCodes, or typed in it), so the inputs and the Run button come first.
   */
  private renderStatusCodes(graph) {
    // Only where a mock reads it: a paired element's in the browser, or a mock server
    if (!this.runsMocked) return nothing;
    const mocked = this.inBrowserMock;
    const set = (key, value) => (this.statusCodes = { ...this.statusCodes, [key]: value });
    const steps = graph.steps.filter((s) => s.operation);
    return html`<details class="run-mock" ?open=${Object.keys(this.statusCodesByStep(graph)).length > 0}>
      <summary>
        Mock Response Status
        <span class="muted">${mocked ? "the in-browser mock answers with" : "the mock server answers with (sent as Prefer: code=)"}</span>
      </summary>
      <p class="muted run-mock-help">
        Make the mock answer with an HTTP status, to try the workflow's failure paths: its
        retries, gotos and ends. Enter one code (<code>404</code>), or several separated by
        commas (<code>503, 503, 200</code>) to give a step's attempts one each, in turn;
        <code>random:200, 500</code> picks one at random for each attempt. Leave a field empty
        for the success response; a step's own field overrides Every step. A step's
        <code>x-mock-server-status-code</code> in the workflow fills its field.
      </p>
      <div class="run-mock-rows">
        ${this.field(
          "Every step",
          "empty: success response",
          html`<input
            type="text"
            part="textbox"
            name="mock-status"
            .value=${this.statusCodeFor(graph, "*")}
            placeholder="e.g. 404, 503, 200 or random:200, 500"
            @input=${(e) => set("*", e.target.value)}
          />`,
          { mono: false },
        )}
        ${steps.map((s) =>
          this.field(
            s.stepId,
            `${s.operation.method.toUpperCase()} ${s.operation.path}`,
            html`<input
              type="text"
              part="textbox"
              name=${`mock-status-${s.stepId}`}
              .value=${this.statusCodeFor(graph, s.stepId)}
              placeholder="Same as every step"
              @input=${(e) => set(s.stepId, e.target.value)}
            />`,
          ),
        )}
      </div>
    </details>`;
  }

  private renderInputsForm(graph) {
    const set = (name, value) => (this.runInputs = { ...this.runInputs, [name]: value });
    const running = this.runState === "running";
    // Answered by a mock (a paired element's in the browser, or a mock server): said on the button
    const mocked = this.runsMocked;
    const mockTitle = this.inBrowserMock
      ? "The in-browser mock of the paired elements answers this run's requests to their APIs; they do not reach the server"
      : "Runs go to a mock server (server-is-mock)";
    return html`<form
      class="run-inputs"
      part="run-inputs"
      @submit=${(e) => {
        e.preventDefault();
        if (!running) this.executeRun(graph);
      }}
    >
      ${this.renderCredentials()}
      ${graph.inputDetails.length ? html`<h3 part="heading heading-3">Inputs</h3>` : html`<p class="muted">This workflow takes no inputs.</p>`}
      ${graph.inputDetails.map((i) =>
        this.field(
          i.name,
          i.type,
          i.enum
            ? html`<select name=${i.name} @change=${(e) => set(i.name, e.target.value)}>
                <option value="" ?selected=${!this.runInputs[i.name]}></option>
                ${i.enum.map(
                  (v) =>
                    html`<option value=${String(v)} ?selected=${String(v) === this.runInputs[i.name]}>${String(v)}</option>`,
                )}
              </select>`
            : html`<input
                type=${i.format === "password" ? "password" : "text"}
                part="textbox"
                autocomplete=${i.format === "password" ? "off" : nothing}
                name=${i.name}
                .value=${this.runInputs[i.name] ?? ""}
                placeholder=${i.description || ""}
                ?required=${i.required}
                @input=${(e) => set(i.name, e.target.value)}
              />`,
          { required: i.required },
        ),
      )}
      ${this.renderStatusCodes(graph)}
      ${this.renderRunTargets(graph)}
      <div class="run-actions">
        ${running ? html`<button type="button" class="btn btn-outline run-stop" part="btn btn-outline run-stop" @click=${() => this.runAbort?.abort()}>STOP</button>` : nothing}
        ${this.runState === "done" ? html`<button type="button" class="btn btn-outline run-clear" part="btn btn-outline run-clear" @click=${() => this.resetRun()}>CLEAR LOGS</button>` : nothing}
        <button type="submit" class="btn btn-primary run-button" part="btn btn-primary run-button" ?disabled=${running} title=${mocked ? mockTitle : nothing}>
          ${running ? "RUNNING..." : `RUN WORKFLOW${mocked ? " (Mock)" : ""}`}
        </button>
      </div>
    </form>`;
  }

  /**
   * Brings the run's output into view once it appears: the log as soon as its first entry is in, or the
   * reason the run could not start. The log grows below the inputs, often under the fold, so without
   * this a reader who clicks Run workflow sees nothing happen. Scrolls only when the output is not
   * already on screen, and without animation for a reader who asks for reduced motion.
   */
  private scrollToRunOutput() {
    const target = this.shadowRoot?.querySelector(".run-log-head, .run-problem");
    if (!target) return;
    this.revealRunOutput = false;
    const { top, bottom } = target.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }

  /** Whether a log entry is open: as the reader left it, else when its step failed or is selected. */
  private isEntryOpen(e, n: number) {
    return (
      this.entryOpen.get(n) ??
      (e.outcome === "failure" || (!!this.selectedStepId && e.stepId === this.selectedStepId))
    );
  }

  private entryToggled(n: number, open: boolean) {
    // A details element reports its toggle after the fact: the log may have been replaced since
    const entry = this.trace[n];
    if (!entry || open === this.isEntryOpen(entry, n)) return;
    this.entryOpen.set(n, open);
    this.requestUpdate();
  }

  /** Expand all / Collapse all */
  private openAllEntries(open: boolean) {
    this.trace.forEach((_, n) => this.entryOpen.set(n, open));
    this.requestUpdate();
  }

  /** One log entry; `showMocked` tags a mocked response (when the heading does not say all are). */
  private renderTraceEntry(e, n, showMocked = true) {
    const result = RESULTS[e.outcome === "success" ? "passed" : "failed"];
    const pretty = (v) => {
      const text = typeof v === "string" ? v : JSON.stringify(v, null, 2);
      return text && text.length > 4000 ? `${text.slice(0, 4000)}…` : text;
    };
    // A step that calls a workflow sends no request itself: its row names the workflow
    const request = e.request
      ? `${e.request.method || ""} ${e.request.url || ""}`.trim()
      : e.workflow
        ? `→ workflow ${e.workflow}`
        : "";
    const hasDetail = e.failedCriterion || e.action || e.attempt > 1 || (e.mocked && showMocked);
    return html`<li class="trace-${e.outcome}" data-step-id=${e.stepId}>
      <details ?open=${this.isEntryOpen(e, n)} @toggle=${(ev) => this.entryToggled(n, ev.target.open)}>
        <summary>
          <span class="trace-seq">${n + 1}.</span>
          <span class="trace-step" title=${e.stepId}>${e.stepId}</span>
          <span class="trace-request" title=${request}>${request}</span>
          <span class="trace-status">${e.response ? `HTTP ${e.response.status}` : e.workflow ? "" : "no response"}</span>
          <span class="trace-time">${formatDuration(e.durationMs)}</span>
          <span class="trace-outcome" aria-label=${result.label}>${result.mark}</span>
          <span class="trace-expander" aria-hidden="true"></span>
        </summary>
        ${
          hasDetail
            ? html`<p class="trace-detail">
                ${e.failedCriterion ? html`<span class="trace-check-failed">Check Failed:</span><code>${describeFailure(e.failedCriterion, e.got)}</code>` : nothing}
                ${e.action ? html`<span class="muted">→ ${e.action.type}${e.action.stepId ? ` ${e.action.stepId}` : ""}</span>` : nothing}
                ${e.attempt > 1 ? html`<span class="muted">attempt ${e.attempt}</span>` : nothing}
                ${e.mocked && showMocked ? html`<span class="muted">mocked response</span>` : nothing}
              </p>`
            : nothing
        }
        ${
          e.external && !e.response && e.request
            ? html`<p class="muted run-log-note">This step calls a URL outside the workflow's APIs (<code>x-operation</code>): that server must allow cross-origin requests from this page.</p>`
            : nothing
        }
        ${e.request?.body !== undefined ? html`<h4 part="heading heading-4">Request body</h4><pre>${pretty(e.request.body)}</pre>` : nothing}
        ${e.response ? html`<h4 part="heading heading-4">Response</h4><pre>${pretty(e.response.body)}</pre>` : nothing}
        ${e.outputs && Object.keys(e.outputs).length ? html`<h4 part="heading heading-4">Outputs</h4><pre>${pretty(e.outputs)}</pre>` : nothing}
      </details>
    </li>`;
  }

  /**
   * Where a live run of the workflow sends its requests, for each API source its steps call: the
   * in-browser mock of a paired element, the server `prepareRun` gives the runtime (a paired
   * element's selected server, `server-url`), else the spec's own server, as the runtime finds it.
   */
  private runTargets(graph): { name: string; url: string; mock: string }[] {
    const used = [...new Set(graph.steps.map((st) => st.operation?.source).filter(Boolean))];
    const { first, sources } = this.specInputs();
    const names = used.length ? used : first ? [first.name] : [];
    const mocked = this.mockedSources;
    const paired = new Map(this.paired);
    return names.map((name: string) => {
      if (mocked.has(name)) return { name, url: "", mock: "the in-browser mock" };
      const selected = paired.get(name)?.selectedServer?.computedUrl;
      const url =
        selected ||
        (name === first?.name && this.serverUrl) ||
        (sources[name] && baseUrlOf(sources[name], false, "")) ||
        "";
      return { name, url, mock: this.serverIsMock === "true" ? "a mock server" : "" };
    });
  }

  private renderRunTargets(graph) {
    const targets = this.runTargets(graph);
    if (!targets.length) return nothing;
    return html`<p class="run-target" part="run-target">
      <span class="muted">Sends requests to</span>
      ${targets.map(
        (t) => html`<span class="run-target-source">
          ${targets.length > 1 ? html`<code>${t.name}</code>` : nothing}
          ${
            t.url
              ? html`<span class="run-target-url">${t.url}</span>`
              : html`<span>${t.mock || "no server: the spec names none"}</span>`
          }
          ${t.url && t.mock ? html`<span class="muted">(${t.mock})</span>` : nothing}
        </span>`,
      )}
    </p>`;
  }

  /**
   * A workflow's run in the loaded report, for the shown document; null without one. Looked up
   * once per workflow for a report and a document: the pickers ask for every workflow on each
   * render, and a live run renders with every log entry.
   */
  private recordedRunOf(workflowId: string): any {
    if (!this.report) return null;
    let cache = this.recordedRuns;
    if (cache?.report !== this.report || cache.arazzoUrl !== this.arazzoUrl)
      cache = this.recordedRuns = {
        report: this.report,
        arazzoUrl: this.arazzoUrl,
        byId: new Map(),
      };
    if (!cache.byId.has(workflowId)) {
      let href = "";
      try {
        href = this.arazzoHref;
      } catch {
        // an address that can't be read names no file to match
      }
      cache.byId.set(workflowId, findRecordedRun(this.report, workflowId, href));
    }
    return cache.byId.get(workflowId);
  }

  /**
   * A workflow's result in the loaded report, a key of RESULTS: how its run ended (passed, failed,
   * error, skipped), `notrun` when the report has no run of it, "" without a report.
   */
  private workflowMark(workflowId: string): string {
    if (!this.report) return "";
    return this.recordedRunOf(workflowId)?.status || "notrun";
  }

  /** When the report's run started: for `datetime`, to the second, and short ("17 Dec 2026, 06:43"). */
  private get reportStarted(): { iso: string; full: string; short: string } | null {
    if (!this.report?.start) return null;
    const start = new Date(this.report.start);
    if (Number.isNaN(start.getTime())) return null;
    return {
      iso: start.toISOString(),
      full: start.toLocaleString(),
      short: start.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
    };
  }

  /**
   * What the loaded report holds of the listed workflows, so a report of a few of a file's
   * workflows does not read as the rest failing. In the sidebar, under WORKFLOWS: "Workflow run
   * report", the report's file, then a row per result with its mark ("✓ 4 passed"). After the
   * dropdown, on one line: the file, then the counts.
   */
  private renderReportTally(ids: string[], stacked = false) {
    if (!this.report) return nothing;
    const counts: Record<string, number> = {};
    for (const id of ids) {
      const mark = this.workflowMark(id);
      counts[mark] = (counts[mark] || 0) + 1;
    }
    const results = Object.entries(RESULTS)
      .filter(([key]) => counts[key])
      .map(([key, { mark, label }]) => ({
        key,
        mark,
        text: `${counts[key]} ${label.toLowerCase()}`,
      }));
    const start = this.reportStarted;
    // when the run started: short in sight, to the second on hover
    const when = start
      ? html`<time class="flow-tally-time" datetime=${start.iso} title=${start.full}
          >${start.short}</time
        >`
      : nothing;
    // the icon, the name and (stacked) the time under the name: one grid, so the two line up
    const file = (time = nothing as unknown) =>
      html`<span class="flow-tally-file"
        >${FILE_ICON}<span class="flow-tally-name">${this.reportName}</span>${time}</span
      >`;
    if (!stacked) {
      return html`<span class="flow-tally" part="report-tally">${file()}${when}${results.map(
        (r) => html`<span class="flow-tally-part ${r.key}">${r.text}</span>`,
      )}</span
      >`;
    }
    return html`<div class="flow-tally stacked" part="report-tally">
      <span class="flow-tally-label">Workflow run report</span>
      ${file(when)}
      <ul class="flow-tally-results">
        ${results.map(
          (r) =>
            html`<li class="flow-tally-part ${r.key}">
              <span class="flow-tally-mark" aria-hidden="true">${r.mark}</span>${r.text}
            </li>`,
        )}
      </ul>
    </div>`;
  }

  /** Shows another workflow, from the dropdown or the sidebar. */
  private pickWorkflow(id: string) {
    if (id === this.graph?.workflowId) return;
    this.workflowId = id;
    this.selectedStepId = "";
    this.linkedFocus = "";
    this.resetRun();
    this.writeRoute();
    this.emit("workflow-change", { workflowId: id });
  }

  /** The workflow's content, with the sidebar beside it when `workflow-picker="sidebar"`. */
  private withWorkflowList(graph, ids: string[], content) {
    if (this.workflowPicker !== "sidebar" || ids.length < 2) return content;
    return html`<div class="flow-layout">
      <div class="flow-layout-grid">
        ${this.renderWorkflowList(graph, ids)}
        <div class="flow-main">${content}</div>
      </div>
    </div>`;
  }

  /** The sidebar: every workflow, its summary, and its result in the loaded report. */
  private renderWorkflowList(graph, ids: string[]) {
    return html`<nav class="flow-list" part="workflow-list" aria-labelledby="flow-list-heading">
      <div class="flow-list-head">
        <h3 class="flow-list-heading" id="flow-list-heading" part="heading heading-3">
          Workflows <span class="flow-list-count">${ids.length}</span>
        </h3>
        ${this.renderReportTally(ids, true)}
      </div>
      <ol>
        ${ids.map((id, n) => {
          const result = this.workflowMark(id);
          const summary = this.doc?.workflows?.find((w) => w?.workflowId === id)?.summary;
          return html`<li>
            <button
              type="button"
              class="flow-list-item"
              aria-current=${id === graph.workflowId ? "true" : "false"}
              @click=${() => this.pickWorkflow(id)}
            >
              ${
                result
                  ? html`<span class="flow-list-result ${result}" aria-label=${RESULTS[result]?.label || result}
                      >${RESULTS[result]?.mark || ""}</span
                    >`
                  : nothing
              }
              <span class="flow-list-number">${n + 1}.</span>
              <span class="flow-list-name">${summary || id}</span>
              ${summary ? html`<span class="flow-list-id">${id}</span>` : nothing}
            </button>
          </li>`;
        })}
      </ol>
    </nav>`;
  }

  /** Sets the recorded run aside: the panel shows the inputs form and live runs. */
  private runLive() {
    this.reportAside = true;
    this.resetRun();
  }

  /**
   * Brings the recorded run back, over the form or a live run's result. A live run in progress is
   * stopped. Applied here, not left to willUpdate: the report may not be set aside at all (it
   * came while a live run was going, whose result stayed), and then nothing changes.
   */
  private showRecorded() {
    this.resetRun();
    this.reportAside = false;
    this.applyReport();
  }

  /** Above the diagram, when the loaded report has no run of the shown workflow. */
  private renderNotRunNote(graph) {
    if (this.workflowMark(graph.workflowId) !== "notrun" || this.reportAside) return nothing;
    const when = this.reportStarted?.full;
    return html`<p class="flow-not-run" part="not-run">
      <span class="run-report-status notrun">${RESULTS.notrun.label}</span>
      <span>${this.reportName}${when ? `, ${when}` : ""}, has no run of this workflow.</span>
    </p>`;
  }

  /** Above the log of a run from a report: where it comes from, when it ran and how it ended. */
  private renderReportNote() {
    const run = this.reportRun;
    // a workflow the report has no run of says so above the diagram (renderNotRunNote)
    if (!this.report || !run) return nothing;
    const when = this.reportStarted?.full;
    return html`<p class="run-report-note" part="run-report">
      <span class="run-report-status ${run.status}">${RESULTS[run.status]?.label || run.status}</span>
      <span>Run from <strong>${this.reportName}</strong>${when ? `, ${when}` : ""}</span>
      ${this.report.tool ? html`<span class="muted">${this.report.tool}</span>` : nothing}
    </p>`;
  }

  /** The inputs as the log shows them: those with `format: password` (secrets) read `••••••`. */
  private maskSecrets(graph, inputs: Record<string, unknown>) {
    const secret = new Set(
      (graph.inputDetails || []).filter((i) => i.format === "password").map((i) => i.name),
    );
    if (!secret.size) return inputs;
    return Object.fromEntries(
      Object.entries(inputs).map(([k, v]) => [k, secret.has(k) ? "••••••" : v]),
    );
  }

  /** The run panel under the diagram: the inputs form and button, then the log and the result. */
  private renderRun(graph) {
    // Without runs, the panel still shows a recorded run
    const canRun = this.allowTry !== "false";
    const recorded = !!this.reportRun;
    if (!canRun && !recorded && !this.reportError) return nothing;
    // Every response mocked: the Log heading says so once, instead of each entry
    const allMocked = this.trace.length > 0 && this.trace.every((e) => e.mocked);
    const allOpen = this.trace.length > 0 && this.trace.every((e, n) => this.isEntryOpen(e, n));
    // With a report loaded, the panel says which run it shows: the recorded one or live ones
    const title = recorded ? "Recorded run" : this.report ? "Live run" : "Run";
    return html`<section class="flow-run ${recorded ? "recorded" : ""}" part="run-panel">
      <div class="run-head">
        <h3 part="heading heading-3">${title}</h3>
        ${
          recorded && canRun
            ? html`<button type="button" class="btn btn-primary run-live" part="btn btn-primary run-live" title="Set the recorded run aside and run this workflow here" @click=${() => this.runLive()}>RUN LIVE</button>`
            : !recorded && this.recordedRunOf(graph.workflowId)
              ? html`<button type="button" class="btn btn-outline run-recorded" part="btn btn-outline run-recorded" @click=${() => this.showRecorded()}>SHOW RECORDED RUN</button>`
              : nothing
        }
      </div>
      ${this.reportError ? html`<p class="run-problem" role="alert">${this.reportError}</p>` : nothing}
      ${this.renderReportNote()}
      ${canRun && !recorded ? this.renderInputsForm(graph) : nothing}
      ${
        this.runSentInputs
          ? html`<h4 part="heading heading-4">Inputs</h4><pre class="run-sent-inputs">${JSON.stringify(this.maskSecrets(graph, this.runSentInputs), null, 2)}</pre>`
          : nothing
      }
      ${
        this.trace.length
          ? html`<div class="run-log-head">
                <h4 part="heading heading-4">Execution Log${allMocked ? html`&nbsp;<span class="run-log-note">(mocked responses)</span>` : nothing}</h4>
                <button type="button" class="btn btn-outline log-toggle" part="btn btn-outline run-log-toggle" @click=${() => this.openAllEntries(!allOpen)}>
                  ${allOpen ? "Collapse all" : "Expand all"}
                </button>
              </div>
              <ol class="run-trace">${this.trace.map((e, n) => this.renderTraceEntry(e, n, !allMocked))}</ol>`
          : nothing
      }
      ${this.runProblem ? html`<p class="run-problem">Cannot run this workflow: ${this.runProblem}</p>` : nothing}
      ${
        this.runResult
          ? this.runResult.isError
            ? this.errorShownInLog()
              ? nothing
              : html`<pre class="run-error">${this.runResult.content[0].text}</pre>`
            : html`<h4 part="heading heading-4">Outputs</h4><pre class="run-outputs">${this.runResult.content[0].text}</pre>`
          : nothing
      }
    </section>`;
  }

  /**
   * Whether the run's error only repeats a failed step's "Check Failed" line: its first line is
   * "… at step <id>: <that message>", and the rest is the response the step's entry already has.
   * An error no step shows (missing inputs, the loop limit, a timeout) stays under the log.
   */
  private errorShownInLog() {
    // `flow run` adds the retries to a report's message; the entry shows its attempts
    const first = String(this.runResult?.content?.[0]?.text || "")
      .split("\n")[0]
      .replace(/ \(after \d+ retr(?:y|ies)\)$/, "");
    return this.trace.some(
      (e) =>
        e.outcome === "failure" &&
        e.failedCriterion &&
        first.endsWith(`at step ${e.stepId}: ${describeFailure(e.failedCriterion, e.got)}`),
    );
  }

  /** The view to draw: an unknown value draws expanded. */
  private viewName() {
    return ["compact", "minimal"].includes(this.view) ? this.view : "expanded";
  }

  private renderViewPicker() {
    if (this.showViewPicker !== "true") return nothing;
    const current = this.viewName();
    // Each icon is the same step box, with as many lines as the view shows
    const icon = (lines) => {
      const n = lines.length;
      const y = (i) => 8 + (i - (n - 1) / 2) * 3;
      return html`<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.5"/>${lines.map((w, i) => svg`<path d="M4.75 ${y(i)}h${w}"/>`)}</svg>`;
    };
    const button = (view, label, lines) =>
      html`<button type="button" class="btn btn-outline" part="btn btn-outline" title=${label} aria-label=${label} aria-pressed=${current === view ? "true" : "false"} @click=${() => this.setView(view)}>${icon(lines)}</button>`;
    return html`<div class="view-picker" part="view-picker" role="group" aria-label="Diagram view">
      ${button("minimal", "Minimal view", [6.5])}${button("compact", "Compact view", [6.5, 4])}${button("expanded", "Expanded view", [6.5, 4, 6.5])}
    </div>`;
  }

  /**
   * What an MCP export builds on: the first OpenAPI source's spec and every loaded source by name
   * (each paired element's, else the one this element loaded). Null until they are loaded.
   */
  private mcpExportInput() {
    const { spec, sources } = this.specInputs();
    if (!this.doc || !spec) return null;
    return {
      spec,
      options: {
        arazzo: this.doc,
        sources,
        arazzoSources: this.arazzoSources,
        includeOperations: false,
        serverName: this.mcpServerName || this.doc.info?.title || "workflows",
        workflowRuntime: workflowRuntimeSource,
      },
    };
  }

  // The last count of exportable workflows, by the documents it was built from
  private mcpCount: { doc: any; loaded: any; paired: any; count: number } | null = null;

  /** How many workflows the export would have; 0 hides the button. */
  private get mcpWorkflowCount(): number {
    const input = this.mcpExportInput();
    if (!input) return 0;
    const cached = this.mcpCount;
    if (
      cached?.doc === this.doc &&
      cached.loaded === this.specObjects &&
      cached.paired === this.pairedSpecs
    )
      return cached.count;
    let count = 0;
    try {
      count = buildMcpManifest(input.spec, input.options).tools.length;
    } catch {
      count = 0;
    }
    this.mcpCount = {
      doc: this.doc,
      loaded: this.specObjects,
      paired: this.pairedSpecs,
      count,
    };
    return count;
  }

  /**
   * Builds the MCP server of the document's workflows: <span class="mono fg-color">{ manifest,
   * files, budget, hostConfig, problems }</span>, as <span class="mono
   * fg-color">&lt;rapi-doc&gt;</span>'s <span class="mono fg-color">generateMcpServer</span>, with
   * one tool per workflow the runtime can run and none per operation; <span class="mono
   * fg-color">problems</span> says why a workflow was left out. Null until the document and its
   * first source are loaded.
   * @public
   */
  generateMcpServer() {
    const input = this.mcpExportInput();
    return input ? generateMcpServer(input.spec, input.options) : null;
  }

  /**
   * Downloads that server as <span class="mono fg-color">&lt;server-name&gt;-mcp.zip</span>.
   * @public
   */
  downloadMcpServer() {
    const result = this.generateMcpServer();
    if (!result) return;
    const blob = new Blob([createZip(result.files)], { type: "application/zip" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const base = result.manifest.server.name.replace(/_/g, "-").replace(/-mcp$/, "");
    link.download = `${base}-mcp.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  }

  /**
   * The source panel (show-source-panel): the Arazzo spec's URL (the box that loads one by URL,
   * with allow-arazzo-url-load, else the URL as text) and the API sources it names. With one
   * OpenAPI source, the two as a pair, Arazzo above OpenAPI; with several, the list of API
   * sources under the Arazzo URL. Without show-source-panel, only the box that loads a URL, when
   * there is one.
   */
  private renderSourcePanel() {
    const shown = this.showSourcePanel === "true";
    const form = this.renderUrlForm();
    const sources = shown ? (this.doc?.sourceDescriptions || []).filter((s) => s?.name) : [];
    if (!shown) {
      return form === nothing
        ? nothing
        : html`<section class="flow-doc" part="source-panel"><div class="flow-doc-url">${form}</div></section>`;
    }
    if (form === nothing && !this.arazzoUrl && !sources.length) return nothing;
    const isOpenapi = (s) => !s.type || s.type === "openapi";
    // A source's type, when it is not openapi (another Arazzo spec), and the URL it is read from
    const value = (s) =>
      html`<dd part=${isOpenapi(s) ? "openapi-url" : nothing}>${
        isOpenapi(s) ? nothing : html`<span class="flow-src-type">${s.type}</span>`
      }<span title=${s.name}>${this.sourceShownUrl(s)}</span></dd>`;
    const apis = openapiSources(this.doc);
    if (apis.length <= 1) {
      // The usual case: one Arazzo spec, one OpenAPI spec, drawn as a pair
      const others = sources.filter((s) => s !== apis[0]);
      return html`<section class="flow-doc flow-doc-pair" part="source-panel">
        <dl class="flow-pair">
          <dt>Arazzo</dt>
          ${
            form === nothing
              ? html`<dd part="arazzo-url">${this.arazzoUrl}</dd>`
              : html`<dd class="flow-pair-box">${form}</dd>`
          }
          ${apis.length ? html`<dt>OpenAPI</dt>${value(apis[0])}` : nothing}
          ${others.map((s) => html`<dt>${s.name}</dt>${value(s)}`)}
        </dl>
      </section>`;
    }
    // Without the box, the Arazzo spec's URL as text, so a reader knows what is drawn
    const top =
      form !== nothing
        ? form
        : this.arazzoUrl
          ? html`<p class="flow-source"><span class="flow-source-label">Arazzo</span><span class="flow-source-url" part="arazzo-url">${this.arazzoUrl}</span></p>`
          : nothing;
    return html`<section class="flow-doc" part="source-panel">
      ${top === nothing ? nothing : html`<div class="flow-doc-url">${top}</div>`}
      <div class="flow-sources" part="source-list">
        <h3 class="flow-doc-title" part="heading heading-3">API sources</h3>
        <dl>${sources.map((s) => html`<dt>${s.name}</dt>${value(s)}`)}</dl>
      </div>
    </section>`;
  }

  /**
   * Where a source's document comes from, as the panel shows it: a paired <rapi-doc>'s spec,
   * openapi-url for the first OpenAPI source, else its URL taken relative to the Arazzo spec. A URL
   * on this page's origin is shown as its path.
   */
  private sourceShownUrl(source): string {
    const short = (href: string) => {
      const u = new URL(href);
      return u.origin === location.origin ? `${u.pathname}${u.search}${u.hash}` : href;
    };
    try {
      const el = this.paired.get(source.name);
      if (this.suppliesSpec(this.doc, source.name, el)) {
        const href = this.elementSpecUrl(el);
        return href ? short(href) : `from <${el.localName}${el.id ? ` id="${el.id}"` : ""}>`;
      }
      const base = this.arazzoHref || document.baseURI;
      // A source description with no URL (not valid Arazzo) has nothing to show
      if (typeof source.url !== "string" && !this.overridesUrl(this.doc, source)) return "";
      if (source.type && source.type !== "openapi") return short(new URL(source.url, base).href);
      return short(this.sourceUrl(this.doc, source, base));
    } catch {
      return String(source.url ?? "");
    }
  }

  /** The box that loads an Arazzo spec by URL (allow-arazzo-url-load); nothing without it. */
  private renderUrlForm() {
    if (this.allowArazzoUrlLoad !== "true") return nothing;
    const submit = (e: Event) => {
      e.preventDefault();
      const input = (e.target as HTMLFormElement).querySelector("input");
      const url = input?.value.trim();
      if (!url) return;
      this.beforeBoxLoad = {
        arazzoUrl: this.arazzoUrl,
        workflowId: this.workflowId,
        openapiUrl: this.openapiUrl,
      };
      this.boxError = "";
      this.followArazzo = true;
      this.workflowId = "";
      // A page's openapi-url belonged to the previous document
      this.openapiUrl = "";
      if (url === this.arazzoUrl) this.load();
      else this.arazzoUrl = url;
    };
    return html`<form class="flow-url" part="arazzo-url-form" @submit=${submit}>
      <input
        type="text"
        name="arazzo-url"
        part="textbox arazzo-url-input"
        autocomplete="off"
        aria-label="Arazzo spec URL"
        placeholder="Arazzo spec URL (YAML or JSON)"
        spellcheck="false"
        .value=${this.boxValue ?? this.arazzoUrl}
        @input=${() => (this.boxError = "")}
      />
      <button type="submit" class="btn btn-outline" part="btn btn-outline arazzo-url-load" ?disabled=${this.loading}>Load</button>
    </form>
    ${this.boxError ? html`<p class="flow-url-error" part="arazzo-url-error" role="alert">${this.boxError}</p>` : nothing}`;
  }

  render() {
    // The edge pointer is fixed to the viewport, so it is outside the layout: a container (the
    // sidebar layout is one) can make itself the reference of fixed elements inside it
    const pointer = this.animateValue
      ? html`<button type="button" class="flow-anim-pointer" part="animation-pointer" hidden></button>`
      : nothing;
    return html`<slot name="header"></slot>${this.renderSourcePanel()}${this.renderBody()}${pointer}<slot
        name="footer"
      ></slot>`;
  }

  private renderBody() {
    if (this.loadError) {
      return html`<p class="flow-message" part="message">Could not load the workflows: ${this.loadError}</p>`;
    }
    if (!this.doc) {
      return this.loading
        ? html`<p class="flow-message" part="message">Loading workflows…</p>`
        : nothing;
    }
    const graph = this.graph;
    const ids = this.workflowIds;
    const view = this.viewName();
    // The selected step and, during a run, the step whose request is in flight, as box classes
    const stepClasses: Record<string, string[]> = {};
    const mark = (id: string, cls: string) =>
      id && (stepClasses[id] = [...(stepClasses[id] || []), cls]);
    const marks = graph ? this.runMarks(graph) : { classes: {}, badges: {} };
    for (const [id, list] of Object.entries(marks.classes)) for (const c of list) mark(id, c);
    mark(this.selectedStepId, "rf-selected");
    mark(this.runningStepId, "rf-running");
    const diagram = renderFlowDiagram(graph, {
      view,
      idPrefix: this.idPrefix,
      interactive: true,
      stepClasses,
      stepBadges: marks.badges,
      // Shrink to fit the pane down to 85%, so the text stays readable; past that, scroll
      minScale: 0.85,
      // In the source panel above, with the URL
      showSources: false,
      // The animation's START is on the first box, so a workflow with no inputs gets one too
      startBox: Boolean(this.animateValue) && !this.animEmpty,
      // Its controls are in that box, which makes room for them
      startControls:
        Boolean(this.animateValue) && !this.animEmpty && this.animateControls !== "false",
      // What is playing is written left of that box
      gutter: this.animateValue && !this.animEmpty && !this.animSingle ? 130 : 0,
    });
    // Only problems a reader can't miss; the graph's authoring warnings are left to tooling
    const shown = this.problems.filter(
      (p) => p.level === "error" || p.path.startsWith("sourceDescriptions"),
    );
    // show-info="false" drops the title and description; the header goes when nothing is left in it
    const info = this.showInfo !== "false";
    const picker = ids.length > 1 && this.workflowPicker !== "none";
    const mcpButton = this.mcp === "true" && this.mcpWorkflowCount > 0;
    // The view picker is on the diagram, not in the header
    const header = info || picker || mcpButton || this.openedFrom.length > 0;
    return html`
      ${
        graph
          ? this.withWorkflowList(
              graph,
              ids,
              html`${
                header
                  ? html`<div class="flow-header" part="workflow-header">
              ${this.renderBackLink()}
              <div class="flow-toolbar">
                ${
                  // Which workflow: the picker when there are several (it shows the id), else the id;
                  // the id is the title when the workflow has no summary
                  picker
                    ? html`<label class="flow-picker" part="workflow-picker">
                    <span class="flow-picker-label">Workflow</span>
                    <select
                      class="flow-select"
                      part="workflow-select"
                      .value=${graph.workflowId}
                      @change=${(e) => this.pickWorkflow(e.target.value)}
                    >
                      ${ids.map((id, n) => {
                        // the mark is a glyph: a screen reader gets the result in words
                        const result = RESULTS[this.workflowMark(id)];
                        return html`<option value=${id} ?selected=${id === graph.workflowId} aria-label=${result ? `${n + 1}. ${id}, ${result.label}` : nothing}>${n + 1}. ${result ? `${result.mark} ${id}` : id}</option>`;
                      })}
                    </select>
                    ${this.renderReportTally(ids)}
                  </label>`
                    : graph.summary && info
                      ? html`<span class="flow-id">${graph.workflowId}</span>`
                      : nothing
                }
                ${
                  graph.summary || !info
                    ? nothing
                    : html`<h2 class="flow-title" part="heading heading-2 workflow-title">${graph.workflowId}</h2>`
                }
                <div class="flow-controls">
                  ${
                    mcpButton
                      ? html`<button
                          type="button"
                          class="btn btn-outline"
                          part="btn btn-outline mcp-export"
                          title="Download an MCP server with one tool per workflow of this document"
                          @click=${() => this.downloadMcpServer()}
                        >
                          Export MCP Server
                        </button>`
                      : nothing
                  }
                </div>
              </div>
              ${info && graph.summary ? html`<h2 class="flow-title" part="heading heading-2 workflow-title">${graph.summary}</h2>` : nothing}
              ${
                info && graph.description
                  ? html`<p class="flow-description" part="workflow-description">${graph.description}</p>`
                  : nothing
              }
            </div>`
                  : nothing
              }
            ${this.renderNotRunNote(graph)}
            ${this.renderAnimation()}
            <div class="flow-stage ${this.showViewPicker === "true" ? "has-view-picker" : ""}" style="--flow-width:${diagram.width}px">
              ${this.renderViewPicker()}
              <div class="flow-diagram" part="diagram" @click=${this.onDiagramEvent} @keydown=${this.onDiagramEvent} @mouseover=${this.onDiagramHover} @mouseleave=${this.onDiagramHover}>
                ${unsafeSVG(diagram.svg)}
              </div>
            </div>
            ${this.renderRun(graph)}`,
            )
          : html`<p class="flow-message" part="message">No workflow to show.</p>`
      }
      ${
        shown.length
          ? html`<ul class="flow-problems" part="problems">
            ${shown.map(
              (p) =>
                html`<li class=${p.level}>${p.path ? html`<code>${p.path}</code>&nbsp;` : nothing}${p.message}</li>`,
            )}
          </ul>`
          : nothing
      }
    `;
  }
}
