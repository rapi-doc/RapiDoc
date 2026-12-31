import { LitElement, noChange } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { fixRenderedAnchorLinks } from "~/utils/markdown-utils";
import { parseYaml } from "./utils/yaml.js";
import { marked } from "marked";
import Slugger from "github-slugger";
import { scheduleHighlight } from "~/utils/highlighter";

// Styles
import FontStyles from "~/styles/font-styles";
import InputStyles from "~/styles/input-styles";
import FlexStyles from "~/styles/flex-styles";
import AuthStyles from "~/styles/auth-styles";
import ParamListStyles from "~/styles/param-list-styles";
import EndpointStyles from "~/styles/endpoint-styles";
import MicrolighterStyles from "~/styles/microlighter-styles";
import TabStyles from "~/styles/tab-styles";
import NavStyles from "~/styles/nav-styles";
import InfoStyles from "~/styles/info-styles";
import CustomStyles from "~/styles/custom-styles";
import DialogBoxStyles from "~/styles/dialog-box-styles";
import LayoutStyles from "~/styles/layout-styles";
import ThemeTokens, {
  DEFAULT_THEME,
  applyCustomTheme,
  isValidHexColor,
  normalizeTheme,
} from "~/styles/theme-tokens";

import {
  advancedSearch,
  elementIdOfHash,
  getMatchedPaths,
  getMatchedComponents,
  rapidocApiKey,
  sleep,
} from "~/utils/common-utils";
import ProcessSpec from "~/utils/spec-parser";
import { enableMockServer, disableMockServer, updateMockConfig } from "~/utils/mock-interceptor";
import mainBodyTemplate from "~/templates/main-body-template";
import { expandParentNavContainers, markNavItem } from "~/templates/navbar-template";
import {
  applyApiKey,
  onClearAllApiKeys,
  recoverPersistedApiKeys,
} from "~/templates/security-scheme-template";
import { setApiServer } from "~/templates/server-template";
import {
  generateMcpServer as mcpServerGenerator,
  buildMcpManifest,
  estimateTokenCost,
  parseMcpEnabled,
  createZip,
} from "~/utils/mcp-generator";
import { bindNavBar } from "~/utils/bind-navbar";
import { pagesOf } from "~/templates/tag-page-template";
import { methodPathSlug } from "~/utils/slugger";
import { defaultLayoutOf, isPagedStyle, RENDER_STYLES } from "~/utils/render-style";
import {
  firstOperation,
  pageOfLink,
  resolveLink,
  startPage,
  visibleOperations,
  visibleTags,
} from "~/utils/spec-navigation";
import { AutoColorSchemeController } from "~/utils/auto-color-scheme";
import { fill, textsOf } from "~/utils/language";
import { LanguageController } from "~/utils/language-packs";

const paramsConverter = {
  fromAttribute: (attr) => {
    if (!attr) {
      return null;
    }
    const trimmed = attr.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  },
  toAttribute: (prop) => {
    if (typeof prop === "object" && prop !== null) {
      return JSON.stringify(prop);
    }
    return prop;
  },
};

// Input that marks the reader's first interaction with the page (see getContentScrollBehavior)
const INTERACTION_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"];

/**
 * `<rapi-doc>`: an OpenAPI reference with a built-in console.
 *
 * The doc comments in this class are the element's public API reference. `scripts/rapidoc-api.js` reads
 * them, with each attribute's type and initial value, into the manifest that the docs /api page and the
 * metadata in dist/ (schema, custom elements manifest, types) are built from. Descriptions are HTML.
 *
 * On an attribute: `@summary` (one line, for places too small for the description, such as the tuner),
 * `@group` (heading on /api), `@default` (when it is not the initial value),
 * `@allowedNote`, `@example` (a page showing it), `@hidden` (kept off /api), `@internal` (not an
 * attribute for page authors). On a method: `@public` (followed by the signature to document, when the
 * method takes internal arguments too), `@example`, `@code`. On the class: `@fires` and `@slot`.
 * An attribute the element no longer reads is not listed here: it goes in the migration guide and
 * in the docs page of removed attributes.
 *
 * @fires before-render - Dispatched before rendering starts. Provides the parsed OpenAPI
 * specification object via <span class="mono yellow">e.detail.spec</span>, allowing programmatic
 * modifications before the UI tree is built.
 * @fires spec-loaded - Dispatched after the OpenAPI specification has been fully fetched, parsed,
 * resolved, and rendered into the DOM. Provides the resolved spec object in <span class="mono
 * yellow">e.detail</span>.
 * @fires nav-active-change - Dispatched when the active section changes: a click in the sidebar,
 * <span class="mono yellow">scrollToPath</span>, a hash change, or scrolling that brings a
 * different section into view. Bubbles and is composed, so a page-level listener outside the
 * shadow DOM receives it. The detail is the same from every source: <span class="mono
 * yellow">e.detail.elementId</span> is the section's element id, <span class="mono
 * yellow">e.detail.type</span> is <span class="mono yellow">operation</span>, <span class="mono
 * yellow">tag</span> or <span class="mono yellow">section</span> (the overview, servers,
 * authentication, a description heading, a component), and <span class="mono
 * yellow">e.detail.operationId</span> is the operation's <span class="mono
 * yellow">operationId</span> from the spec, present only for an operation that has one. Static
 * sidebars rendered with <span class="mono yellow">@rapidoc/prerender</span> and <span
 * class="mono yellow">bindNavBar</span> use it to highlight the current item.
 * @fires before-try - Dispatched when a user clicks "TRY" before the network request is initiated.
 * Provides a mutable <a href="https://developer.mozilla.org/en-US/docs/Web/API/Request"
 * target="_blank" rel="noopener">Request-like object</a> via <span class="mono
 * yellow">e.detail.request</span> to append headers, rewrite parameters, or modify payloads, along
 * with an <a href="https://developer.mozilla.org/en-US/docs/Web/API/AbortController"
 * target="_blank" rel="noopener">AbortController</a> via <span class="mono
 * yellow">e.detail.controller</span> to abort requests conditionally. <br/><br/> <span
 * class="yellow">Example:</span> Append custom authorization headers before sending:
 * <pre><code class="language-js"> rapidocEl.addEventListener('before-try', (e) => {
 *   if (e.detail.request.method === 'POST') {
 *     e.detail.request.headers.append('X-Tenant-ID', 'corp-acme-123');
 *   }
 * }); </code></pre>
 * <span class="yellow">Example:</span> Append query parameters to all GET requests:
 * <pre><code class="language-js"> rapidocEl.addEventListener('before-try', (e) => {
 *   if (e.detail.request.method === 'GET') {
 *     const url = new URL(e.detail.request.url);
 *     url.searchParams.append('client_version', '2.4.0');
 *     e.detail.request.url = url.toString();
 *   }
 * }); </code></pre>
 * <span class="yellow">Example:</span> Abort specific requests conditionally:
 * <pre><code class="language-js"> rapidocEl.addEventListener('before-try', (e) => {
 *   if (e.detail.request.method === 'DELETE') {
 *     alert('DELETE operations are disabled in this sandbox environment.');
 *     e.detail.controller.abort();
 *   }
 * }); </code></pre>
 * @fires after-try - Dispatched after a try request completes. Provides <span class="mono
 * yellow">e.detail.request</span> and <span class="mono yellow">e.detail.response</span>. In the
 * event of a network or protocol error, provides request and error objects.
 * @fires request-aborted - Dispatched when an in-flight API try request is aborted by the user or
 * programmatically via AbortController.
 * @fires api-server-change - Dispatched when the active target API server is modified in the
 * dropdown.
 * @fires before-authorize - Dispatched immediately before opening the OAuth authorization popup
 * window. Provides <span class="mono yellow">e.detail.securitySchemeId</span>, <span class="mono
 * yellow">e.detail.flowType</span>, <span class="mono yellow">e.detail.authUrl</span>, and mutable
 * <span class="mono yellow">e.detail.authParams</span> (<a
 * href="https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams" target="_blank"
 * rel="noopener">URLSearchParams</a>). Calling <span class="mono yellow">e.preventDefault()</span>
 * cancels opening the authorization window. <br/><br/> <span class="yellow">Example:</span>
 * Dynamically inject a launch token or proxy parameter:
 * <pre><code class="language-js"> rapidocEl.addEventListener('before-authorize', (e) => {
 *   e.detail.authParams.set('launch', 'xyz123');
 * }); </code></pre>
 * @fires before-token-request - Dispatched immediately before sending the POST request to the
 * OAuth2 token endpoint. Provides <span class="mono yellow">e.detail.securitySchemeId</span>, <span
 * class="mono yellow">e.detail.grantType</span>, <span class="mono
 * yellow">e.detail.tokenUrl</span>, mutable <span class="mono yellow">e.detail.params</span> (<a
 * href="https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams" target="_blank"
 * rel="noopener">URLSearchParams</a>), <span class="mono yellow">e.detail.headers</span> (<a
 * href="https://developer.mozilla.org/en-US/docs/Web/API/Headers" target="_blank"
 * rel="noopener">Headers</a>), and mutable <span class="mono yellow">e.detail.request</span>.
 * Calling <span class="mono yellow">e.preventDefault()</span> cancels the token request. <br/><br/>
 * <span class="yellow">Example:</span> Add a custom token audience or header:
 * <pre><code class="language-js"> rapidocEl.addEventListener('before-token-request', (e) => {
 *   e.detail.params.set('audience', 'https://api.mycompany.com');
 *   e.detail.headers.set('X-Client-Version', '1.0.0');
 * }); </code></pre>
 *
 * @slot - Any standard markup placed directly inside the `<rapi-doc>` tag renders immediately below
 * the header bar and above the specification info overview.
 * @slot logo - Custom HTML or image markup to replace the default brand logo in the top header bar.
 * @slot header - Custom HTML elements rendered in the top header bar following the spec URL input
 * controls.
 * @slot footer - Custom HTML elements rendered at the bottom of the documentation canvas.
 * @slot nav-logo - Custom image or branding markup placed at the top of the sidebar navigation
 * panel (available in read mode).
 * @slot overview - Custom HTML rendered inside the overview section at the top of the document.
 * Link directly to this anchor using <span class="mono yellow">#overview</span>.
 * @slot servers - Custom HTML rendered inside the server configuration section located under the
 * overview container. Link directly using <span class="mono yellow">#servers</span>.
 * @slot auth - Custom HTML rendered inside the authentication controls panel under the overview
 * section. Link directly using <span class="mono yellow">#auth</span>.
 * @slot operations-top - Custom HTML displayed directly above the operations list. Use this slot to
 * provide global announcements, common headers, or usage instructions applicable across all API
 * calls. Link directly using <span class="mono yellow">#operations-top</span>.
 * @slot tag--{tag-name} - Inserts custom HTML under a tag's heading, in every render mode. The name
 * is <span class="mono yellow">tag--</span> and the tag name in lowercase kebab-case (the tag
 * <span class="mono yellow">User Management</span> is <span class="mono yellow">tag--user-management</span>).
 * @slot {operation-id} - Inserts custom HTML inside one operation, in every render mode. The name is
 * the operation's element ID: its operationId in kebab-case (<span class="mono yellow">getPetById</span>
 * is <span class="mono yellow">get-pet-by-id</span>), or without one its summary or method and path.
 */
@customElement("rapi-doc")
export default class RapiDoc extends LitElement {
  constructor() {
    super();
    this.showSummaryWhenCollapsed = true;
    this._intersectingElements = new Map();
    // Will activate intersection observer only after spec load and hash analyze
    // to scroll to the proper element without being reverted by observer behavior
    this.isIntersectionObserverActive = false;
    this._userSetLayout = false;
    this._isDefaultingLayout = false;
    this._observerLockTimeout = null;
    this._observerLockCleanup = null;
    // Set on the reader's first pointer, key, wheel or touch input (see getContentScrollBehavior)
    this._readerHasInteracted = false;
    // render-style="tag": the page on screen
    this._shownPageId = "";
    this._isStyleChange = false;
    this._tagListEl = null;
    this._tagListObserver = null;
    this._onFirstInteraction = null;
    this._onHashChange = null;
    // Spec loads carry a token; only the latest load may apply its result (see loadSpec)
    this._specLoadSeq = 0;
    // The spec-url attribute value whose load has been handled, or that an inlined spec superseded
    this._lastSpecUrlRequested = null;
    // The spec (URL or object) of the latest load: a filter-operations change re-filters this one
    this._lastLoadedSpec = null;
    // The address of a spec loaded as an object (loadSpec's url, an inlined spec's spec-url)
    this._lastLoadedSpecAddress = "";
    // What the reader was looking at when filter-operations changed (resolveLink), until the spec is filtered
    this._placeBeforeFilter = null;
    // Set by bindNavBar: the addresses of a sidebar outside the component
    this._navBinding = null;
    this.initIntersectionObserver();
  }

  // Spec & Content
  /**
   * URL of the OpenAPI specification file (JSON or YAML) to load and render.
   * @group Spec & Content
   */
  @property({ type: String, attribute: "spec-url" })
  specUrl = "";

  /**
   * Shows tags that no operation uses, as long as they have a <span class="mono
   * fg-color">description</span>, so a tag can hold a guide or concepts section (written in
   * markdown) next to the operations. Each such tag gets a section and a sidebar link. When
   * "false", tags without operations are left out, except those the spec lists in <span class="mono
   * fg-color">x-tagGroups</span>, which show either way. Either way, an OpenAPI 3.2 tag that is the
   * <span class="mono fg-color">parent</span> of other tags is drawn as their group's heading, not
   * as a section, and a tag whose <span class="mono fg-color">kind</span> is not <span class="mono
   * fg-color">nav</span> never gets one.<br/> <span class="green">ⓘ This is a
   * static initialization attribute. It will not have any effect if modified using JavaScript after
   * the spec is rendered.</span>
   * @group Spec & Content
   */
  @property({ type: String, attribute: "show-unused-tags" })
  showUnusedTags: "true" | "false" = "false";

  /**
   * Groups operations that have no tag under a tag made from the first segment of their path (<span
   * class="mono fg-color">/users/{id}</span> goes under <span class="mono fg-color">users</span>).
   * A version or <span class="mono fg-color">api</span> at the start is skipped: <span class="mono
   * fg-color">/api/v1/users</span> goes there too. A list of path parts, separated by commas or
   * spaces, skips those as well: with <span class="mono fg-color">rest, 3</span>, <span class="mono
   * fg-color">/rest/api/3/issue</span> goes under <span class="mono fg-color">issue</span>.
   * When "false", they are all under one tag, <span class="mono fg-color">General</span>.
   * @summary Make tags from paths for operations without a tag
   * @group Spec & Content
   * @allowedNote (or path parts to skip, e.g. rest, 3)
   * @example /examples/generate-missing-tags
   */
  @property({ type: String, attribute: "generate-missing-tags" })
  generateMissingTags: "true" | "false" | (string & {}) = "false";

  /**
   * Which operations to show: a space- or comma-separated list of terms. An operation is shown when
   * it matches any include term (every one is, without one) and no <span class="mono
   * yellow">!</span> term. A term is an operationId (<span class="mono yellow">getPetById</span>), a
   * method and path (<span class="mono yellow">GET /pet/{petId}</span>), a path for all its methods,
   * a path glob (<span class="mono yellow">/pet/**</span>; <span class="mono yellow">*</span> is one
   * segment, <span class="mono yellow">**</span> any number), <span class="mono
   * yellow">tag:store</span>, <span class="mono yellow">badge:Beta</span> (an x-badges label, or an OpenAPI 3.2 tag of kind: badge) or
   * <span class="mono yellow">deprecated</span>; <span class="mono yellow">!</span> before a term
   * leaves out what it matches (<span class="mono yellow">!badge:Internal</span>). Shown operations
   * keep the order of the first term they match, so a list of operationIds shows them in that
   * order. A webhook has a name instead of a path: its name selects it, as do its operationId, tags
   * and badges, and <span class="mono yellow">/**</span>, which stands for everything.
   * @summary Show only some operations
   * @group Spec & Content
   * @example /examples/filter-operations
   */
  @property({ type: String, attribute: "filter-operations" })
  filterOperations = "";

  // Language
  /**
   * The language of RapiDoc's own texts: headings, buttons, labels and messages. What the spec says
   * stays as written, and so do names such as HTTP methods and schema types. For a language other than
   * English, RapiDoc loads its texts from <code>lang/</code> next to <code>rapidoc-min.js</code>, so
   * host that folder too when you serve the file yourself. A region is ignored (<span class="mono
   * yellow">pt-BR</span> is <span class="mono yellow">pt</span>). An unknown language, or one that
   * can't be loaded, gives English. RapiDoc does not guess: without this attribute it is English,
   * whatever the page or the browser uses.
   * @summary Language of headings, buttons and messages
   * @group Language
   * @allowedNote (a region is ignored: pt-BR is pt)
   * @example /examples/language
   */
  @property({ type: String })
  language: "en" | "ar" | "de" | "es" | "fr" | "ja" | "pt" | "ru" | "zh" | (string & {}) = "en";

  /**
   * Your own words for some of RapiDoc's texts, as a JSON object: <code>labels='{"overview":
   * "Start"}'</code>, or a JavaScript object in the <code>labels</code> property. They go over the texts
   * of <code>language</code>; the rest stays as it is. The names of the texts are in <a
   * href="https://rapidocui.com/assets/lang/en.json" target="_blank" rel="noopener">en.json</a>. With all of them, RapiDoc is in a language it doesn't
   * come with.
   * @summary Replace single texts
   * @group Language
   * @default (empty)
   * @example /examples/language
   */
  @property({ type: Object, converter: paramsConverter })
  labels: any;

  // Layout & Scrolling
  /**
   * Controls the overall documentation presentation layout. Four distinct modes are supported:
   * <ul> <li> <span class="yellow">view</span>: Optimized for interactive exploration with
   * collapsible operations | <a href="/examples/render-view">Example</a> </li> <li> <span
   * class="yellow">read</span>: Continuous narrative page layout, ideal for reading through API
   * specifications from top to bottom | <a href="/examples/render-read">Example</a> </li> <li>
   * <span class="yellow">focused</span>: Displays a single endpoint at a time with a dedicated
   * sidebar, ideal for large enterprise schemas | <a href="/examples/render-focused">Example</a>
   * </li> <li> <span class="yellow">tag</span>: One tag at a time: its description, then all its
   * operations in one continuous page, with links to the previous and next tag. As light as focused on
   * large specs, and reads like read | <a href="/examples/render-tag">Example</a> </li> </ul>
   * @summary Display mode: Read for docs, View with tabs, Focused for single endpoint, Tag for one tag at a time
   * @group Layout & Scrolling
   */
  @property({ type: String, attribute: "render-style" })
  renderStyle: "read" | "view" | "focused" | "tag" = "read";

  /**
   * With <span class="mono yellow">render-style="tag"</span> or <span class="mono
   * yellow">"focused"</span>: what a tag's page shows below the tag's description. <span class="mono
   * yellow">count</span> is one line with the number of operations by HTTP method, <span class="mono
   * yellow">list</span> a link to each operation with its method, path and summary, <span class="mono
   * yellow">chips</span> the same links as small chips side by side, with the method and summary, and <span
   * class="mono yellow">false</span> nothing. In <span class="mono yellow">tag</span> mode the operations follow, so a
   * tag with only one shows none of them.
   * @summary What a tag's page shows below its description: a count, a list of links, chips or nothing
   * @example /examples/tag-lists
   * @group Layout & Scrolling
   */
  @property({ type: String, attribute: "show-tag-operations" })
  showTagOperations: "list" | "count" | "chips" | "false" = "count";

  /**
   * With <span class="mono yellow">render-style="tag"</span> or <span class="mono
   * yellow">"focused"</span>: what the first page shows about the tags, at its end.
   * <span class="mono yellow">"list"</span>: one line for each tag, with a link, its description and
   * its number of operations. When a tag has more to show, an icon beside the title switches to the
   * whole descriptions. Nested tags are shown with every level.
   * <span class="mono yellow">"count"</span>: one line, such as "80 tags · 644 operations", for an API
   * whose list would be very long. <span class="mono yellow">"chips"</span>: each tag as a small chip with
   * its number of operations, side by side, without the descriptions; a nested tag has its parents' names
   * in front.
   * <span class="mono yellow">"auto"</span>: the list for up to 15 tags and whenever tags are nested, chips
   * for more.
   * <span class="mono yellow">"false"</span>: nothing.
   * <span class="mono yellow">"true"</span> is the old name of <span class="mono yellow">"list"</span>.
   * An API with one tag, or without the overview
   * (<span class="mono yellow">show-info="false"</span>), shows none of them.
   * @summary What the first page shows about the tags: a list, a count, chips or nothing
   * @example /examples/tag-lists
   * @group Layout & Scrolling
   */
  @property({ type: String, attribute: "show-tag-list" })
  showTagList: "list" | "count" | "chips" | "auto" | "false" | "true" = "list";

  /**
   * Controls the multi-column orientation of request parameters and response panels on desktop
   * screens (>768px). In 'row' layout, request and response sections sit side-by-side; in 'column'
   * layout, they stack vertically. Defaults to 'column' when render-style is 'read', 'focused'
   * or 'tag', and 'row' when render-style is 'view'.
   * @summary Request and response layout: row (side-by-side) or column (stacked)
   * @group Layout & Scrolling
   * @default column (read, focused, tag) / row (view)
   */
  @property({ type: String, reflect: true })
  layout: "row" | "column" = "row";

  /**
   * Text direction of the page. Without it, the direction of <code>language</code>: right to left for
   * Arabic, left to right for the others.
   * @group Layout & Scrolling
   * @default (of the language)
   * @hidden
   */
  @property({ type: String, attribute: "page-direction" })
  pageDirection: "ltr" | "rtl" | "" = "";

  /**
   * <span class="yellow-dim">Allowed: </span>A number of pixels (e.g. 96).<br/> With
   * <code>auto-height="true"</code>, where the page scrolls instead of RapiDoc, this is the height
   * of a sticky or fixed page header. Navigation scrolls a section to just below it, and the active
   * navigation item ignores sections hidden under it. When not set, RapiDoc uses the scroll root's
   * <code>scroll-padding-top</code>, so a page that already sets it needs no extra configuration.
   * @group Layout & Scrolling
   * @default (scroll-padding-top of the page)
   */
  @property({ type: String, attribute: "scroll-offset" })
  scrollOffset = "";

  /**
   * How the page scrolls when a navigation item is clicked.
   * @group Layout & Scrolling
   * @hidden
   */
  @property({ type: String, attribute: "scroll-behavior" })
  scrollBehavior: "smooth" | "auto" = "smooth";

  /**
   * CSS selector of the ancestor element that scrolls, when it cannot be detected.
   * @group Layout & Scrolling
   * @hidden
   */
  @property({ type: String, attribute: "scroll-container" })
  scrollContainer = "";

  /**
   * Lets the element grow to the height of its content, so the host page scrolls instead of the
   * element.
   * @group Layout & Scrolling
   * @hidden
   */
  @property({ type: String, attribute: "auto-height" })
  autoHeight: "true" | "false" = "false";

  // Theme
  /**
   * Brand color preset, or a custom brand color as a hex code. Each preset defines a dark and a
   * light palette.
   * @summary Color palette preset
   * @group Theme
   * @allowedNote (or custom hex color e.g. #2563eb)
   * @default amber
   * @example /examples/themes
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
   * Corner radius scale applied across cards, buttons, badges, inputs, and dialogs.
   * @summary Border radius for cards, inputs, and buttons
   * @group Theme
   */
  @property({ type: String, reflect: true })
  radius: "none" | "sm" | "md" | "lg" | "full" = "sm";

  /**
   * Relative scale factor for typography and UI elements across the documentation portal.
   * @summary Global scale for typography and spacing
   * @group Theme
   */
  @property({ type: String, reflect: true })
  scale: "sm" | "default" | "lg" = "default";

  /**
   * A custom brand color as a hex code. Same as passing the hex code to <span class="mono
   * yellow">theme</span>.
   * @group Theme
   * @hidden
   */
  @property({ type: String, attribute: "primary-color" })
  primaryColor = "";

  /**
   * File name of a stylesheet the page already loads with a <span class="yellow
   * mono">&lt;link&gt;</span> tag. Its rules are copied into the shadow DOM.
   * @group Theme
   * @hidden
   */
  @property({ type: String, attribute: "css-file" })
  cssFile = "";

  /**
   * Space-separated CSS class names, defined in <span class="yellow mono">css-file</span>, to add
   * to the element's root.
   * @group Theme
   * @hidden
   */
  @property({ type: String, attribute: "css-classes" })
  cssClasses = "";

  // Sidebar & Navigation
  /**
   * The navigation sidebar (read and focused modes). <span class="mono yellow">true</span> docks
   * it beside the content on wide layouts and turns it into a menu button with a slide-over menu
   * when the element is narrower than 768px; <span class="mono yellow">floating</span> uses the
   * menu button and slide-over menu at every width, so the content takes the whole width;
   * <span class="mono yellow">false</span> shows no sidebar.
   * @summary Docked, floating or no navigation sidebar
   * @group Sidebar & Navigation
   */
  @property({ type: String, attribute: "show-side-nav" })
  showSideNav: "true" | "false" | "floating" = "true";

  /**
   * Shows each operation's HTTP method (GET, POST, etc.) at the start of its sidebar item, in a
   * column of its own: as plain text, colored text, or a colored block with a three-letter method.
   * <span class="mono yellow">false</span> shows the summary alone.
   * @summary Sidebar HTTP method badge presentation style
   * @group Sidebar & Navigation
   * @example /examples/nav-styles
   */
  @property({ type: String, attribute: "show-method-in-nav-bar" })
  showMethodInNavBar: "false" | "as-plain-text" | "as-colored-text" | "as-colored-block" =
    "as-colored-text";

  /**
   * Displays raw API URL paths in the navigation bar instead of operation summaries. <div
   * class="orange"> <span class="bold yellow-dim">NOTE: </span> Setting this to <span class="mono
   * yellow">true</span> displays the path only. To display the HTTP method alongside the path, also
   * configure <span class="mono yellow">show-method-in-nav-bar</span>. </div>
   * @summary Show URL paths instead of summaries in the sidebar
   * @group Sidebar & Navigation
   * @example /examples/nav-styles
   */
  @property({ type: String, attribute: "use-path-in-nav-bar" })
  usePathInNavBar: "true" | "false" = "false";

  /**
   * Controls text truncation behavior for long endpoint paths and operation summaries in the
   * navigation sidebar. When set to <span class="mono yellow">ellipsis</span> (default), long paths
   * truncate with a clean ellipsis. When set to <span class="mono yellow">wrap</span>, long items
   * wrap across multiple lines without clipping.
   * @group Sidebar & Navigation
   */
  @property({ type: String, attribute: "nav-item-overflow", reflect: true })
  navItemOverflow: "ellipsis" | "wrap" = "ellipsis";

  /**
   * Extracts Markdown headings (H1 and H2) from the specification's info description and adds them
   * to the sidebar navigation menu (read mode only).
   * @summary Extract H1 and H2 markdown headings into sidebar navigation
   * @group Sidebar & Navigation
   * @example /examples/markdown-headings
   */
  @property({ type: String, attribute: "info-description-headings-in-navbar" })
  infoDescriptionHeadingsInNavBar: "true" | "false" = "false";

  /**
   * When set to "true", automatically updates the browser's URL address hash as the user scrolls
   * through or clicks on different sections.
   * @summary Update browser URL hash when navigating endpoints
   * @group Sidebar & Navigation
   */
  @property({ type: String, attribute: "update-route" })
  updateRoute: "true" | "false" = "true";

  /**
   * Target endpoint location to navigate to automatically after the specification finishes loading.
   * Must be provided in the format of <span class="mono fg-color">{method}-{path}</span> (e.g., to
   * focus on <span class="mono fg-color">GET /user/login</span>, provide <span class="mono
   * fg-color">get-/user/login</span>).
   * @group Sidebar & Navigation
   */
  @property({ type: String, attribute: "goto-path" })
  gotoPath = "";

  // Header & Sections
  /**
   * Toggles the top navigation header bar. Set to <span class="mono fg-color">false</span> to
   * prevent users from loading alternative spec URLs or to seamlessly embed inside existing
   * layouts.
   * @summary Display the top navbar header
   * @group Header & Sections
   */
  @property({ type: String, attribute: "show-header" })
  showHeader: "true" | "false" = "true";

  /**
   * Custom title text displayed on the top-left corner of the header.
   * @summary Top header title text
   * @group Header & Sections
   */
  @property({ type: String, attribute: "heading-text" })
  headingText = "";

  /**
   * Toggles visibility of the OpenAPI document info section (title, description, version, terms of
   * service). Useful when embedding `<rapi-doc>` into an existing developer portal or knowledge
   * base that already contains its own header.
   * @summary Display OpenAPI document title and overview info
   * @group Header & Sections
   */
  @property({ type: String, attribute: "show-info" })
  showInfo: "true" | "false" = "true";

  /**
   * Toggles the components section (schemas, responses, examples, request bodies, headers, security
   * schemes) in both the document body and sidebar menu (not in the view render-style, which has no sidebar).
   * @summary Show the components section
   * @group Header & Sections
   */
  @property({ type: String, attribute: "show-components" })
  showComponents: "true" | "false" = "false";

  /**
   * Enables the instant search and filtering input in the navigation sidebar.
   * @summary Enable quick endpoint search bar
   * @group Header & Sections
   */
  @property({ type: String, attribute: "allow-search" })
  allowSearch: "true" | "false" = "true";

  /**
   * Enables deep multi-property search modal, indexing paths, descriptions, parameter names, and
   * response schemas.
   * @summary Enable advanced full-text schema and parameter search
   * @group Header & Sections
   * @example /tests/search
   */
  @property({ type: String, attribute: "allow-advanced-search" })
  allowAdvancedSearch: "true" | "false" = "true";

  /**
   * When set to <span class="mono fg-color">false</span>, disables the input field allowing users
   * to load arbitrary external OpenAPI specification URLs.
   * @summary Allow loading arbitrary OpenAPI spec by URL
   * @group Header & Sections
   */
  @property({ type: String, attribute: "allow-spec-url-load" })
  allowSpecUrlLoad: "true" | "false" = "true";

  /**
   * When set to <span class="mono fg-color">false</span>, hides the file picker allowing users to
   * upload and preview local OpenAPI spec files (desktop viewports >768px).
   * @summary Allow uploading and viewing local OpenAPI spec file
   * @group Header & Sections
   */
  @property({ type: String, attribute: "allow-spec-file-load" })
  allowSpecFileLoad: "true" | "false" = "true";

  /**
   * When set to <span class="mono fg-color">true</span>, displays convenient buttons in the
   * overview section to download the raw OpenAPI specification file or view it in a new tab.
   * @summary Show download button for the active OpenAPI spec
   * @group Header & Sections
   */
  @property({ type: String, attribute: "allow-spec-file-download" })
  allowSpecFileDownload: "true" | "false" = "false";

  // Schemas
  /**
   * Controls the visual representation of complex JSON schemas in request and response panels.
   * 'tree' provides an interactive collapsible tree view; 'table' renders structured tabular rows.
   * @summary Display schemas as visual table or tree hierarchy
   * @group Schemas
   * @example /examples/schema-styles
   */
  @property({ type: String, attribute: "schema-style" })
  schemaStyle: "tree" | "table" = "tree";

  /**
   * Initial depth level for auto-expanding complex nested schema properties and sub-objects (the
   * default expands all levels). Whatever the value, in a very large schema the objects and arrays nested more
   * than 4 levels deep start collapsed, once it has drawn 8000 fields, and open on click.
   * @summary Initial expansion depth for nested schemas
   * @group Schemas
   * @example /examples/schema-expand-level
   */
  @property({ type: Number, attribute: "schema-expand-level" })
  schemaExpandLevel = 99999;

  /**
   * Controls whether schema field constraints, validation rules, and descriptions are fully
   * expanded by default or collapsed to a single line.
   * @summary Display full multiline schema property descriptions by default
   * @group Schemas
   */
  @property({ type: String, attribute: "schema-description-expanded" })
  schemaDescriptionExpanded: "true" | "false" = "false";

  /**
   * Shows or hides the button allowing users to toggle between single-line summary and multi-line
   * detailed schema property descriptions.
   * @summary Show toggle button for multiline schema descriptions
   * @group Schemas
   */
  @property({ type: String, attribute: "allow-schema-description-expand-toggle" })
  allowSchemaDescriptionExpandToggle: "true" | "false" = "true";

  /**
   * 'default' hides read-only properties in request bodies while displaying them in response models
   * and webhook callbacks. Set to 'never' to always display read-only fields across all payloads.
   * <span class="orange">Note: This does not affect example generation.</span>
   * @summary Hide read-only fields from request body schemas
   * @group Schemas
   * @example /examples/hide-read-only-write-only
   */
  @property({ type: String, attribute: "schema-hide-read-only" })
  schemaHideReadOnly: "default" | "never" = "default";

  /**
   * 'default' hides write-only properties in response bodies while displaying them in request
   * payloads. Set to 'never' to always display write-only fields across all payloads. <span
   * class="orange">Note: This does not affect example generation.</span>
   * @summary Hide write-only fields from response body schemas
   * @group Schemas
   * @example /examples/hide-read-only-write-only
   */
  @property({ type: String, attribute: "schema-hide-write-only" })
  schemaHideWriteOnly: "default" | "never" = "default";

  /**
   * Selects which tab is active by default, and listed first, for request bodies, responses and
   * object parameters: 'schema' (data contract model) or 'example' (sample JSON payload).
   * @summary Default active tab in request and response bodies
   * @group Schemas
   */
  @property({ type: String, attribute: "default-schema-tab" })
  defaultSchemaTab: "schema" | "example" = "example";

  // Try & Servers
  /**
   * Enables the interactive "TRY" console allowing users to test live API calls directly from their
   * browser. Besides <span class="mono yellow">true</span> and <span class="mono
   * yellow">false</span>, it takes the terms of <span class="mono yellow">filter-operations</span>
   * to turn Try on only for the operations they select: <span class="mono yellow">!deprecated
   * !tag:pending-implementation</span> keeps it off for deprecated operations and those tagged
   * pending-implementation. The others keep their request documentation and show a disabled TRY
   * DISABLED button. The Authentication section stays usable unless it is <span class="mono
   * yellow">false</span>.
   * @summary Live interactive endpoint testing console
   * @group Try & Servers
   * @allowedNote (or filter-operations terms, e.g. !deprecated)
   * @example /examples/try
   */
  @property({ type: String, attribute: "allow-try" })
  allowTry: "true" | "false" | (string & {}) = "true";

  /**
   * When set to <span class="mono fg-color">true</span>, generates and displays copyable cURL
   * commands directly within the endpoint documentation prior to clicking "TRY".
   * @summary Display cURL command before invoking API
   * @group Try & Servers
   * @example /examples/show-curl-before-try
   */
  @property({ type: String, attribute: "show-curl-before-try" })
  showCurlBeforeTry: "true" | "false" = "false";

  /**
   * Where requests are tried. <span class="mono yellow">inline</span> keeps the Try console in each
   * operation. <span class="mono yellow">dialog</span> shows the operation's request as documentation
   * and opens a request dialog from its TRY button: the parameters and body in one scrolling form,
   * headers and query parameters the spec doesn't list, a long enum as a filterable list, and the
   * response beside the request. The dialog keeps what was typed for each operation while the page
   * is open, and the operation shows the last response it got.
   * @summary Try inline, or in a request dialog
   * @group Try & Servers
   * @example /examples/try-dialog
   */
  @property({ type: String, attribute: "try-style" })
  tryStyle: "inline" | "dialog" = "inline";

  /**
   * Pre-populates interactive request parameter inputs and request body fields using example values
   * defined in the OpenAPI spec.
   * @summary Pre-populate "Try" console parameters with sample values
   * @group Try & Servers
   */
  @property({ type: String, attribute: "fill-request-fields-with-example" })
  fillRequestFieldsWithExample: "true" | "false" = "true";

  /**
   * Enables the dropdown allowing users to switch between target servers declared in the OpenAPI
   * spec.
   * @summary Allow switching between configured API server URLs
   * @group Try & Servers
   */
  @property({ type: String, attribute: "allow-server-selection" })
  allowServerSelection: "true" | "false" = "true";

  /**
   * Custom API server base URL. Overrides the servers array defined in the OpenAPI specification.
   * Particularly useful when sharing a single spec across development, staging, and production
   * environments.
   * @group Try & Servers
   */
  @property({ type: String, attribute: "server-url" })
  serverUrl = "";

  /**
   * Selects which server URL from the spec's servers list should be selected by default.
   * @group Try & Servers
   */
  @property({ type: String, attribute: "default-api-server" })
  defaultApiServerUrl = "";

  /**
   * Configures credentials mode for cross-origin browser Fetch requests as defined in the <a
   * href="https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials" target="_blank"
   * rel="noopener">Fetch Standard</a>, enabling transmission of cookies and Authorization headers
   * in CORS requests.
   * @group Try & Servers
   */
  @property({ type: String, attribute: "fetch-credentials" })
  fetchCredentials: "" | "omit" | "same-origin" | "include" = "";

  // Authentication
  /**
   * Controls the display of interactive authentication controls (HTTP Basic, Bearer Token, API Key,
   * OAuth2). Disable to hide authentication dialogs when using hardcoded or pre-authenticated API
   * keys.
   * @summary Show the authentication controls
   * @group Authentication
   */
  @property({ type: String, attribute: "allow-authentication" })
  allowAuthentication: "true" | "false" = "true";

  /**
   * Keeps API keys, bearer tokens and OAuth access tokens in localStorage across page reloads; an
   * OAuth token is dropped once it expires. Basic credentials and OAuth client secrets are never
   * stored.
   * @summary Persist API keys and tokens in browser localStorage
   * @group Authentication
   */
  @property({ type: String, attribute: "persist-auth" })
  persistAuth: "true" | "false" = "false";

  /**
   * Name of the header or query parameter used when transmitting the API key in interactive console
   * requests.
   * @group Authentication
   */
  @property({ type: String, attribute: "api-key-name" })
  apiKeyName = "";

  /**
   * Specifies whether the API key is passed as an HTTP request header or query parameter.
   * @group Authentication
   */
  @property({ type: String, attribute: "api-key-location" })
  apiKeyLocation: "header" | "query" = "header";

  /**
   * Pre-configured API key value sent during interactive console requests. Can also be set or
   * overwritten directly in the UI.
   * @group Authentication
   * @default (empty)
   */
  @property({ type: String, attribute: "api-key-value" })
  apiKeyValue = "";

  /**
   * Relative or absolute path to the OAuth receiver HTML file for handling authorization
   * redirection callbacks.
   * @group Authentication
   */
  @property({ type: String, attribute: "oauth-receiver" })
  oauthReceiver = "oauth-receiver.html";

  /**
   * Custom query parameters appended to the OAuth2 authorization URL query string (e.g. proxy
   * launch tokens, prompt, audience).<br/><br/> <strong>Supported Formats:</strong> <ul>
   * <li><strong>JSON String</strong> (recommended for HTML
   * attributes):<br/><code>additional-authorize-params='{"launch": "xyz123", "prompt":
   * "consent"}'</code></li> <li><strong>URL Query
   * String</strong>:<br/><code>additional-authorize-params="launch=xyz123&amp;prompt=consent"</code></li>
   * <li><strong>JavaScript Object</strong> (via
   * property):<br/><code>rapidocEl.additionalAuthorizeParams = { launch: 'xyz123', prompt:
   * 'consent' };</code></li> </ul>
   * @group Authentication
   * @default (empty)
   */
  @property({ type: Object, attribute: "additional-authorize-params", converter: paramsConverter })
  additionalAuthorizeParams: any;

  /**
   * Custom parameters included in the POST request body sent to the OAuth2 token endpoint (e.g.
   * custom proxy parameters, resource, audience).<br/><br/> <strong>Supported Formats:</strong>
   * <ul> <li><strong>JSON String</strong> (recommended for HTML
   * attributes):<br/><code>additional-token-params='{"audience": "https://api.example.com",
   * "resource": "urn:my:api"}'</code></li> <li><strong>URL-Encoded
   * String</strong>:<br/><code>additional-token-params="audience=https%3A%2F%2Fapi.example.com"</code></li>
   * <li><strong>JavaScript Object</strong> (via
   * property):<br/><code>rapidocEl.additionalTokenParams = { audience: 'https://api.example.com'
   * };</code></li> </ul>
   * @group Authentication
   * @default (empty)
   */
  @property({ type: Object, attribute: "additional-token-params", converter: paramsConverter })
  additionalTokenParams: any;

  // Mock Server
  /**
   * Enables the built-in, zero-dependency in-browser mock server. Transparently intercepts outgoing
   * network requests (both RapiDoc's Try console and host application fetch/XHR calls) and serves
   * mock responses based on OpenAPI examples or generated from schemas.
   * @summary Answer Try requests from the in-browser mock server
   * @group Mock Server
   */
  @property({ type: String, attribute: "mock-server" })
  mockServer: "true" | "false" = "false";

  // A string of codes for every operation, or a map by operation (`{ "POST /orders": "503, 200", "*": "200" }`)
  /**
   * HTTP status code to answer with, or several separated by commas, used in turn per operation
   * (<span class="mono yellow">503, 503, 200</span>: two failures, then a success); a <span
   * class="mono yellow">random:</span> prefix picks one at random for each call (<span class="mono
   * yellow">random:200, 500</span>), <span class="mono yellow">cycle:</span> says in turn
   * explicitly. Or a JSON map by operation, each with its own codes and prefix (<span class="mono
   * yellow">{ "POST /orders": "cycle:503, 200", "*": "200" }</span>). Set it to an empty string to
   * use the first 2xx response in the spec.
   * @group Mock Server
   */
  @property({ type: String, attribute: "mock-server-status-code" })
  mockServerStatusCode: string | Record<string, string> = "200";

  /**
   * Simulated network latency in milliseconds before resolving mock responses. Useful for testing
   * client loading spinners and optimistic UI updates. For a streamed response (OpenAPI 3.2
   * <span class="mono fg-color">itemSchema</span>: Server-Sent Events, JSON Lines), the response
   * starts at once and this is the gap between its items (300 ms when 0).
   * @group Mock Server
   */
  @property({ type: Number, attribute: "mock-server-delay" })
  mockServerDelay = 0;

  /**
   * Logs one line per answered request (method, path and status code) to the browser console.
   * @group Mock Server
   */
  @property({ type: String, attribute: "mock-server-log" })
  mockServerLog: "true" | "false" = "false";

  // MCP
  /**
   * Enables Model Context Protocol (MCP) server export for AI agents. <span class="mono
   * fg-color">true</span> renders an <span class="mono fg-color">Export MCP Server</span> button in
   * the overview section that downloads a zip with the MCP manifest (<span class="mono
   * fg-color">manifest.json</span>), a fixed runtime (<span class="mono
   * fg-color">runtime.js</span>) and a stdio TypeScript server (<span class="mono
   * fg-color">server.ts</span>). <span class="mono fg-color">false</span> or an empty value hides
   * the button.
   * @summary Shows the Export MCP Server button
   * @group MCP
   * @example /examples/mcp-server
   */
  @property({ type: String, attribute: "mcp" })
  mcp: "true" | "false" = "false";

  /**
   * Custom name for the generated MCP server. Defaults to the API specification title.
   * @group MCP
   */
  @property({ type: String, attribute: "mcp-server-name" })
  mcpServerName = "";

  // Not attributes
  @property({ type: String, attribute: false }) specFile: any;
  _lastSpecUrlRequested: string | null;
  _lastLoadedSpec: any;
  _lastLoadedSpecAddress: string;
  // color-scheme="auto": follows the page's theme (see utils/auto-color-scheme.js)
  _autoColorScheme = new AutoColorSchemeController(this);

  // Internal state, reactive so a change re-renders
  // Every text, in `language` and with `labels` (see utils/language-packs.js)
  @state() texts = textsOf();
  _language = new LanguageController(this);

  @state() loading = false;
  @state() focusedElementId = "";

  /** The tag list of the first page shows whole descriptions, not one line of each */
  @state() tagListExpanded = false;

  /** A row of the tag list is too narrow for its name and description, so there is more to show */
  @state() isTagListCut = false;
  // try-style="dialog": the scheme the Authorize modal over the Try dialog sets up, while it is open
  @state() tryAuthSchemeId = "";
  @state() advancedSearchMatches: any;
  @state() searchVal = "";
  // Why the local file chosen last could not be opened, shown next to the button
  @state() specFileError = "";

  static get styles() {
    return [
      ThemeTokens,
      FontStyles,
      InputStyles,
      FlexStyles,
      AuthStyles,
      ParamListStyles,
      EndpointStyles,
      MicrolighterStyles,
      TabStyles,
      NavStyles,
      InfoStyles,
      DialogBoxStyles,
      LayoutStyles,
      CustomStyles,
    ];
  }

  // Startup
  connectedCallback() {
    super.connectedCallback();
    this.initIntersectionObserver();
    // Only before the first render: an element moved in the page has what it rendered itself
    if (!this.hasUpdated && this.shadowRoot?.querySelector(".main-content")) {
      this._hasDsd = true;
    }
    const parent = this.parentElement;
    if (parent && parent.tagName === "BODY") {
      if (parent.offsetWidth === 0 && parent.style.width === "") {
        parent.style.width = "100vw";
      }
      if (parent.offsetHeight === 0 && parent.style.height === "") {
        parent.style.height = "100vh";
      }
      if (!parent.style.marginTop) {
        parent.style.marginTop = "0";
      }
      if (!parent.style.marginRight) {
        parent.style.marginRight = "0";
      }
      if (!parent.style.marginBottom) {
        parent.style.marginBottom = "0";
      }
      if (!parent.style.marginLeft) {
        parent.style.marginLeft = "0";
      }
    }

    if (!RENDER_STYLES.includes(this.renderStyle)) {
      this.renderStyle = "focused";
    }
    if (!["count", "list", "chips", "false"].includes(this.showTagOperations)) {
      this.showTagOperations = "count";
    }

    if (this.hasAttribute("layout")) {
      const attrLayout = this.getAttribute("layout");
      if ("row, column,".includes(`${attrLayout},`)) {
        this.layout = attrLayout as "row" | "column";
        this._userSetLayout = true;
      }
    }

    if (!this._userSetLayout) {
      this.applyDefaultLayout(this.renderStyle);
    } else if (!this.layout || !"row, column,".includes(`${this.layout},`)) {
      this.layout = defaultLayoutOf(this.renderStyle);
      this.setAttribute("layout", this.layout);
    }
    if (!this.schemaStyle || !"tree, table,".includes(`${this.schemaStyle},`)) {
      this.schemaStyle = "tree";
    }
    if (this.primaryColor && isValidHexColor(this.primaryColor)) {
      this.theme = this.primaryColor;
    }
    const normalizedTheme = normalizeTheme(this.theme);
    this.theme = normalizedTheme.theme;
    this.setAttribute("theme", this.theme);
    if (!this.colorScheme || !"dark, light, system,".includes(`${this.colorScheme},`)) {
      this.colorScheme = "dark";
    }
    if (!this.radius || !"none, sm, md, lg, full,".includes(`${this.radius},`)) {
      this.radius = "sm";
    }
    if (!this.scale || !"sm, default, lg,".includes(`${this.scale},`)) {
      this.scale = "default";
    }
    if (!this.getAttribute("theme")) {
      this.setAttribute("theme", this.theme);
    }
    if (!this.getAttribute("color-scheme")) {
      this.setAttribute("color-scheme", this.colorScheme);
    }
    if (!this.getAttribute("radius")) {
      this.setAttribute("radius", this.radius);
    }
    if (!this.getAttribute("scale")) {
      this.setAttribute("scale", this.scale);
    }
    applyCustomTheme(this, this.theme);
    if (!this.defaultSchemaTab || !"example, schema,".includes(`${this.defaultSchemaTab},`)) {
      this.defaultSchemaTab = "example";
    }
    if (!this.schemaExpandLevel || this.schemaExpandLevel < 1) {
      this.schemaExpandLevel = 99999;
    }
    if (
      !this.schemaDescriptionExpanded ||
      !"true, false,".includes(`${this.schemaDescriptionExpanded},`)
    ) {
      this.schemaDescriptionExpanded = "false";
    }

    if (!this.schemaHideReadOnly || !"default, never,".includes(`${this.schemaHideReadOnly},`)) {
      this.schemaHideReadOnly = "default";
    }
    if (!this.schemaHideWriteOnly || !"default, never,".includes(`${this.schemaHideWriteOnly},`)) {
      this.schemaHideWriteOnly = "default";
    }

    if (
      !this.fillRequestFieldsWithExample ||
      !"true, false,".includes(`${this.fillRequestFieldsWithExample},`)
    ) {
      this.fillRequestFieldsWithExample = "true";
    }
    if (!this.persistAuth || !"true, false,".includes(`${this.persistAuth},`)) {
      this.persistAuth = "false";
    }

    if (!this.allowSearch || !"true, false,".includes(`${this.allowSearch},`)) {
      this.allowSearch = "true";
    }
    if (!this.allowAdvancedSearch || !"true, false,".includes(`${this.allowAdvancedSearch},`)) {
      this.allowAdvancedSearch = "true";
    }

    // "true", "false", or filter-operations terms (utils/try-filter.js)
    if (!this.allowTry || !String(this.allowTry).trim()) {
      this.allowTry = "true";
    }
    if (!this.apiKeyLocation) {
      this.apiKeyLocation = "header";
    }
    if (!this.apiKeyName) {
      this.apiKeyName = "";
    }

    if (!this.oauthReceiver) {
      this.oauthReceiver = "oauth-receiver.html";
    }
    if (!this.updateRoute || !"true, false,".includes(`${this.updateRoute},`)) {
      this.updateRoute = "true";
    }
    if (!this.generateMissingTags) {
      this.generateMissingTags = "false";
    }
    if (!this.showUnusedTags || !"true, false,".includes(`${this.showUnusedTags},`)) {
      this.showUnusedTags = "false";
    }

    if (
      !this.showMethodInNavBar ||
      !"false, as-plain-text, as-colored-text, as-colored-block,".includes(
        `${this.showMethodInNavBar},`,
      )
    ) {
      this.showMethodInNavBar = "as-colored-text";
    }
    if (!this.usePathInNavBar || !"true, false,".includes(`${this.usePathInNavBar},`)) {
      this.usePathInNavBar = "false";
    }
    if (!this.navItemOverflow || !"ellipsis, wrap,".includes(`${this.navItemOverflow},`)) {
      this.navItemOverflow = "ellipsis";
    }
    if (!this.getAttribute("nav-item-overflow")) {
      this.setAttribute("nav-item-overflow", this.navItemOverflow);
    }
    if (!this.showInfo || !"true, false,".includes(`${this.showInfo},`)) {
      this.showInfo = "true";
    }
    if (!this.allowServerSelection || !"true, false,".includes(`${this.allowServerSelection},`)) {
      this.allowServerSelection = "true";
    }
    if (!this.allowAuthentication || !"true, false,".includes(`${this.allowAuthentication},`)) {
      this.allowAuthentication = "true";
    }
    if (
      !this.allowSchemaDescriptionExpandToggle ||
      !"true, false,".includes(`${this.allowSchemaDescriptionExpandToggle},`)
    ) {
      this.allowSchemaDescriptionExpandToggle = "true";
    }

    if (!["true", "false", "floating"].includes(this.showSideNav)) {
      this.showSideNav = "true";
    }
    if (!this.showComponents || !"true false".includes(this.showComponents)) {
      this.showComponents = "false";
    }
    if (
      !this.infoDescriptionHeadingsInNavBar ||
      !"true, false,".includes(`${this.infoDescriptionHeadingsInNavBar},`)
    ) {
      this.infoDescriptionHeadingsInNavBar = "false";
    }
    if (
      !this.fetchCredentials ||
      !"omit, same-origin, include,".includes(`${this.fetchCredentials},`)
    ) {
      this.fetchCredentials = "";
    }
    if (!this.scrollBehavior || !"smooth, auto,".includes(`${this.scrollBehavior},`)) {
      this.scrollBehavior = "auto";
    }

    if (!this.cssFile) {
      this.cssFile = null;
    }
    if (!this.cssClasses) {
      this.cssClasses = "";
    }
    if (!this.mcp) {
      this.mcp = "false";
    }

    if (!this._onHashChange) {
      this._onHashChange = () => {
        this.scrollToPath(this.getElementIDFromURL());
      };
      window.addEventListener("hashchange", this._onHashChange, true);
    }

    if (!this._readerHasInteracted && !this._onFirstInteraction) {
      this._onFirstInteraction = () => {
        this._readerHasInteracted = true;
        this.removeFirstInteractionListeners();
      };
      INTERACTION_EVENTS.forEach((type) =>
        window.addEventListener(type, this._onFirstInteraction, { capture: true, passive: true }),
      );
    }

    // Moved in the page (disconnected, then connected again): disconnectedCallback turned the mock off
    if (this.mockServer === "true" && this.resolvedSpec?.tags && !this.resolvedSpec.isSpecLoading) {
      this.enableMock();
    }

    // Auto-hydrate from inlined spec or spec-url attribute if not already loaded. This block owns
    // the initial load; the deferred spec-url path in attributeChangedCallback skips the value
    // recorded in _lastSpecUrlRequested so one <rapi-doc spec-url> loads once.
    if (!this.resolvedSpec) {
      const inlinedSpecEl = this.querySelector(
        'script[type="application/json"][slot="rapidoc-spec"]',
      );
      if (inlinedSpecEl?.textContent) {
        try {
          const parsed = JSON.parse(inlinedSpecEl.textContent);
          // The inlined spec wins over a spec-url attribute present at connect
          this._lastSpecUrlRequested = this.getAttribute("spec-url");
          // spec-url stays the spec's URL (download, view), so not through loadSpec, which would clear
          // it; it is also the spec's address, which relative server URLs resolve against
          this._loadSpec(parsed, this.getAttribute("spec-url") || "");
        } catch {
          // ignore parse error
        }
      } else if (this.getAttribute("spec-url")) {
        this.loadSpec(this.getAttribute("spec-url"));
      }
    }
  }

  // Cleanup
  disconnectedCallback() {
    if (this._intersectionRaf) {
      cancelAnimationFrame(this._intersectionRaf);
    }
    if (typeof this._observerLockCleanup === "function") {
      this._observerLockCleanup();
      this._observerLockCleanup = null;
    }
    if (this._observerLockTimeout) {
      clearTimeout(this._observerLockTimeout);
      this._observerLockTimeout = null;
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
    }
    if (this._onHashChange) {
      window.removeEventListener("hashchange", this._onHashChange, true);
      this._onHashChange = null;
    }
    this.removeFirstInteractionListeners();
    if (this.mockServer === "true") {
      disableMockServer(this);
    }
    super.disconnectedCallback();
  }

  removeFirstInteractionListeners() {
    if (!this._onFirstInteraction) return;
    INTERACTION_EVENTS.forEach((type) =>
      window.removeEventListener(type, this._onFirstInteraction, { capture: true }),
    );
    this._onFirstInteraction = null;
  }

  /** Whether navigation goes straight to its target, without a scroll animation. */
  get _jumps() {
    return this.renderStyle === "tag" || this._isStyleChange;
  }

  /**
   * Behavior of scrolls that move the content to a section. Scrolls before the reader's first input are
   * load-time navigation (location hash, goto-path, back/forward) and jump, like the browser's own
   * fragment navigation. A smooth scroll advances only while the page renders frames, and a background
   * tab renders none: the scroll would not happen, and the active-section tracking would then report the
   * section at the top of the page (and rewrite the URL to it).
   */
  getContentScrollBehavior() {
    // render-style="tag": a click goes straight to its target, in the same tag or another one
    return this._readerHasInteracted && !this._jumps ? this.scrollBehavior : "instant";
  }

  infoDescriptionHeadingRenderer() {
    const renderer = new marked.Renderer();
    const slugger = new Slugger();
    renderer.heading = ({ text, depth }) =>
      `<h${depth} class="observe-me" id="${slugger.slug(text)}">${text}</h${depth}>`;
    fixRenderedAnchorLinks(renderer);
    return renderer;
  }

  willUpdate(changedProperties) {
    super.willUpdate?.(changedProperties);
    if (changedProperties.has("layout") && !this._isDefaultingLayout) {
      this._userSetLayout = Boolean(this.layout && "row, column,".includes(`${this.layout},`));
    }
    if (
      changedProperties.has("renderStyle") &&
      !this._userSetLayout &&
      this.layout !== defaultLayoutOf(this.renderStyle)
    ) {
      this.applyDefaultLayout(this.renderStyle);
    }
  }

  /** The render style's own layout, for a page that sets none (it does not count as set by the page). */
  applyDefaultLayout(renderStyle: string) {
    const layout = defaultLayoutOf(renderStyle);
    this._isDefaultingLayout = true;
    this.layout = layout;
    this.setAttribute("layout", layout);
    this._isDefaultingLayout = false;
  }

  _clearDsdIfNeeded() {
    if (this._hasDsd && this.shadowRoot) {
      // What the reader scrolled before the spec was ready: the new elements start at the top
      const scrolled = [".main-content", ".nav-scroll"]
        .map((selector) => ({
          selector,
          top: this.shadowRoot.querySelector(selector)?.scrollTop || 0,
        }))
        .filter(({ top }) => top > 0);
      if (scrolled.length > 0) {
        // After every element inside has rendered, and before the browser paints
        requestAnimationFrame(() => {
          scrolled.forEach(({ selector, top }) => {
            const el = this.shadowRoot.querySelector(selector);
            if (el && el.scrollTop === 0) el.scrollTop = top;
          });
        });
      }
      this.shadowRoot.replaceChildren();
      if (this.renderOptions) {
        delete this.renderOptions.renderBefore;
      }
      this._hasDsd = false;
    }
  }

  render() {
    if (this._hasDsd && !this.resolvedSpec) {
      return noChange;
    }
    this._clearDsdIfNeeded();

    // adding custom style for RapiDoc: the page's <link> whose href contains the css-file value
    // (copied once per css-file value, not on every render)
    if (this.cssFile && this._cssFileLinked !== this.cssFile) {
      const cssLinkEl = document.querySelector(`link[href*="${CSS.escape(this.cssFile)}"]`);
      if (cssLinkEl) {
        this._cssLinkEl?.remove();
        this._cssLinkEl = this.shadowRoot.appendChild(cssLinkEl.cloneNode());
        this._cssFileLinked = this.cssFile;
      }
    }
    return mainBodyTemplate.call(this);
  }

  get config() {
    return {
      renderStyle: this.renderStyle,
      schemaStyle: this.schemaStyle,
      defaultSchemaTab: this.defaultSchemaTab,
      schemaExpandLevel: this.schemaExpandLevel,
      schemaDescriptionExpanded: this.schemaDescriptionExpanded,
      allowSchemaDescriptionExpandToggle: this.allowSchemaDescriptionExpandToggle,
      schemaHideReadOnly: this.schemaHideReadOnly,
      schemaHideWriteOnly: this.schemaHideWriteOnly,
      fillRequestFieldsWithExample: this.fillRequestFieldsWithExample,
      allowTry: this.allowTry,
      showCurlBeforeTry: this.showCurlBeforeTry,
      tryStyle: this.tryStyle,
      fetchCredentials: this.fetchCredentials,
      mockServer: this.mockServer,
    };
  }

  /** Measures the rows of the tag list when it appears and whenever its width changes. */
  observeTagList() {
    const listEl = this.shadowRoot?.querySelector(".tag-list") || null;
    if (listEl === this._tagListEl) return;
    this._tagListEl = listEl;
    this._tagListObserver?.disconnect();
    if (!listEl) return;
    this._tagListObserver ??= new ResizeObserver(() => {
      // Whole descriptions are not cut: what was measured before still holds
      if (this.tagListExpanded && this.isTagListCut) return;
      const texts = [
        ...(this._tagListEl?.querySelectorAll(".tag-list-name, .tag-list-description") || []),
      ];
      // A long name can leave its description no width
      this.isTagListCut = texts.some(
        (el) => el.textContent.trim() && (el.clientWidth === 0 || el.scrollWidth > el.clientWidth),
      );
    });
    this._tagListObserver.observe(listEl);
  }

  updated(changedProperties) {
    // try-style="dialog": a key set or removed (here, in the Authorize modal or by an OAuth reply)
    // updates the open Try dialog's auth list and headers
    const tryDialogEl: any = this.shadowRoot?.querySelector("api-try-dialog");
    if (tryDialogEl?.shadowRoot?.querySelector("dialog")?.open) tryDialogEl.requestUpdate();
    super.updated?.(changedProperties);
    scheduleHighlight(this.shadowRoot);
    this.observeTagList();

    if (changedProperties.has("theme")) {
      const normalizedTheme = normalizeTheme(this.theme);
      if (this.theme !== normalizedTheme.theme) {
        this.theme = normalizedTheme.theme;
        this.setAttribute("theme", this.theme);
      }
      applyCustomTheme(this, this.theme);
    }

    if (
      changedProperties.has("primaryColor") &&
      this.primaryColor &&
      isValidHexColor(this.primaryColor)
    ) {
      this.theme = normalizeTheme(this.primaryColor).theme;
      this.setAttribute("theme", this.theme);
      applyCustomTheme(this, this.theme);
    }

    if (changedProperties.has("colorScheme")) {
      if (!this.colorScheme || !"dark, light, system,".includes(`${this.colorScheme},`)) {
        this.colorScheme = "dark";
      }
      if (this.getAttribute("color-scheme") !== this.colorScheme) {
        this.setAttribute("color-scheme", this.colorScheme);
      }
    }

    if (changedProperties.has("mockServer")) {
      if (this.mockServer === "true" && this.resolvedSpec) {
        this.enableMock();
      } else if (this.mockServer !== "true") {
        disableMockServer(this);
      }
    }
    if (
      changedProperties.has("mockServerStatusCode") ||
      changedProperties.has("mockServerDelay") ||
      changedProperties.has("mockServerLog")
    ) {
      updateMockConfig({
        owner: this,
        statusCode: this.mockServerStatusCode,
        delay: this.mockServerDelay,
        log: this.mockServerLog,
      });
    }
    if (changedProperties.has("scrollContainer")) {
      this.initIntersectionObserver();
    }
  }

  // Answers this element's Try requests (and the page's calls to the spec's servers) from the mock
  enableMock() {
    enableMockServer(this.resolvedSpec, {
      owner: this,
      statusCode: this.mockServerStatusCode,
      delay: this.mockServerDelay,
      log: this.mockServerLog,
    });
  }

  /** After a change of render-style: goes to the reader's section at once, without scrolling through the page. */
  async showInNewStyle(place: string) {
    const renderStyle = this.renderStyle;
    await this.updateComplete;
    if (renderStyle !== this.renderStyle) return; // changed again
    this._isStyleChange = true;
    try {
      if (place || renderStyle === "tag") await this.scrollToPath(place);
    } finally {
      this._isStyleChange = false;
    }
    if (renderStyle === "read") this.observeNewPage();
  }

  /** The page on screen was replaced (tag and focused style): follow the scroll through the new one. */
  observeNewPage(hasSections = true) {
    this.intersectionObserver.disconnect();
    this._intersectingElements?.clear();
    if (hasSections) this.observeExpandedContent();
  }

  observeExpandedContent() {
    // Main Container
    const observeOverviewEls = this.shadowRoot.querySelectorAll(".observe-me");
    observeOverviewEls.forEach((targetEl) => {
      this.intersectionObserver.observe(targetEl);
    });
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (name === "spec-url") {
      if (oldVal !== newVal) {
        // put it at the end of event-loop to load all the attributes
        window.setTimeout(async () => {
          // Already loaded by connectedCallback (or superseded by an inlined spec there)
          if (newVal === this._lastSpecUrlRequested) {
            return;
          }
          await this.loadSpec(newVal);
          // If goto-path is provided and no location-hash is present then try to scroll there
          if (this.gotoPath && !window.location.hash) {
            this.scrollToPath(this.gotoPath);
          }
        }, 0);
      }
    }
    if (name === "filter-operations") {
      if (oldVal !== newVal) {
        window.setTimeout(async () => {
          // Where the reader is, in the spec as it was: the filter can take that section away. A second
          // change before the first has loaded keeps the place of the first.
          this._placeBeforeFilter ??= resolveLink(
            this.resolvedSpec,
            this.resolveOperationAlias(
              (this.renderStyle === "focused" && this.focusedElementId) ||
                this.getElementIDFromURL() ||
                this._activeElementId,
            ),
          );
          await this._loadSpec(
            this._lastLoadedSpec || this.specUrl,
            this._lastLoadedSpec ? this._lastLoadedSpecAddress : "",
          );
        }, 0);
      }
    }
    if (name === "scroll-offset" && oldVal !== newVal) {
      window.setTimeout(() => this.initIntersectionObserver(), 0);
    }
    if (name === "layout") {
      if (!this._isDefaultingLayout) {
        if (newVal !== null && "row, column,".includes(`${newVal},`)) {
          this._userSetLayout = true;
          this.layout = newVal;
        } else if (newVal === null) {
          this._userSetLayout = false;
          this.applyDefaultLayout(this.renderStyle);
        }
      }
    }
    if (name === "render-style") {
      this._shownPageId = "";
      this.intersectionObserver?.disconnect();
      if (this.resolvedSpec?.tags) {
        // Changed at runtime: stay on the section the reader is on. Taken now, before the new page's
        // sections come into view
        const place = this._activeElementId || this.gotoPath;
        window.setTimeout(() => this.showInNewStyle(place), 0);
      } else if (newVal === "read") {
        window.setTimeout(() => this.observeExpandedContent(), 100);
      }
      if (!this._userSetLayout) {
        this.applyDefaultLayout(newVal);
      }
    }
    if (name === "api-key-name" || name === "api-key-location" || name === "api-key-value") {
      let updateSelectedApiKey = false;
      let apiKeyName = "";
      let apiKeyLocation = "";
      let apiKeyValue = "";

      if (name === "api-key-name") {
        if (this.getAttribute("api-key-location") && this.getAttribute("api-key-value")) {
          apiKeyName = newVal;
          apiKeyLocation = this.getAttribute("api-key-location");
          apiKeyValue = this.getAttribute("api-key-value");
          updateSelectedApiKey = true;
        }
      } else if (name === "api-key-location") {
        if (this.getAttribute("api-key-name") && this.getAttribute("api-key-value")) {
          apiKeyLocation = newVal;
          apiKeyName = this.getAttribute("api-key-name");
          apiKeyValue = this.getAttribute("api-key-value");
          updateSelectedApiKey = true;
        }
      } else if (name === "api-key-value") {
        if (this.getAttribute("api-key-name") && this.getAttribute("api-key-location")) {
          apiKeyValue = newVal;
          apiKeyLocation = this.getAttribute("api-key-location");
          apiKeyName = this.getAttribute("api-key-name");
          updateSelectedApiKey = true;
        }
      }

      if (updateSelectedApiKey) {
        // While the spec is loading, resolvedSpec is a placeholder without securitySchemes
        if (this.resolvedSpec?.securitySchemes) {
          const rapiDocApiKey = this.resolvedSpec.securitySchemes.find(
            (v) => v.securitySchemeId === rapidocApiKey,
          );
          if (!rapiDocApiKey) {
            this.resolvedSpec.securitySchemes.push({
              securitySchemeId: rapidocApiKey,
              description: "api-key provided in rapidoc element attributes",
              type: "apiKey",
              name: apiKeyName,
              in: apiKeyLocation,
              value: apiKeyValue,
              finalKeyValue: apiKeyValue,
            });
          } else {
            rapiDocApiKey.name = apiKeyName;
            rapiDocApiKey.in = apiKeyLocation;
            rapiDocApiKey.value = apiKeyValue;
            rapiDocApiKey.finalKeyValue = apiKeyValue;
          }
          this.requestUpdate();
        }
      }
    }
    super.attributeChangedCallback(name, oldVal, newVal);
  }

  onSpecUrlChange() {
    this.setAttribute("spec-url", this.shadowRoot.getElementById("spec-url").value);
  }

  onSpecFileChange(e) {
    this.setAttribute("spec-file", this.shadowRoot.getElementById("spec-file").value);
    const specFile = e.target.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      let specObj;
      try {
        // The YAML reader also reads JSON
        specObj = parseYaml(reader.result as string);
      } catch {
        // reported below
      }
      if (!specObj || typeof specObj !== "object") {
        this.specFileError = fill(this.texts.notJsonOrYaml, { file: specFile.name });
        return;
      }
      this.specFileError = "";
      this.loadSpec(specObj);
      const specUrlEl = this.shadowRoot.getElementById("spec-url");
      if (specUrlEl) {
        specUrlEl.value = "";
      }
    };
    // Read the Text file
    reader.readAsText(specFile);
  }

  onFileLoadClick() {
    this.shadowRoot.getElementById("spec-file").click();
  }

  onSearchChange(e) {
    // The event may come from the ↩ icon (a div without `value`): read the nav-bar input instead
    const input =
      e.target instanceof HTMLInputElement
        ? e.target
        : this.shadowRoot.getElementById("nav-bar-search");
    this.searchVal = input?.value ?? "";
    this.resolvedSpec.tags.forEach((tag) =>
      tag.paths.filter((path) => {
        if (this.searchVal) {
          if (getMatchedPaths(this.searchVal, path, tag.name)) {
            tag.expanded = true;
          }
        }
      }),
    );
    this.resolvedSpec.components.forEach((component) =>
      component.subComponents.filter((v) => {
        v.expanded = false;
        if (getMatchedComponents(this.searchVal, v)) {
          v.expanded = true;
        }
      }),
    );
    this.requestUpdate();
  }

  onClearSearch() {
    const searchEl = this.shadowRoot.getElementById("nav-bar-search");
    searchEl.value = "";
    this.searchVal = "";
    this.resolvedSpec.components.forEach((component) =>
      component.subComponents.filter((v) => {
        v.expanded = true;
      }),
    );
  }

  onOpenNavBarToggle() {
    const navBarEL = this.shadowRoot.getElementById("nav-bar");
    const open = navBarEL.classList.toggle("floating-nav");
    this.shadowRoot.getElementById("nav-bar-btn")?.setAttribute("aria-expanded", String(open));
  }

  onShowAdvancedSearchClicked() {
    this.shadowRoot.getElementById("advanced-search-dialog").showModal();
  }
  onAdvancedSearchClose() {
    this.shadowRoot.getElementById("advanced-search-dialog").close();
  }

  // try-style="dialog": what each operation's dialog was left with (its draft) and its last response,
  // by "METHOD path", while the page is open
  tryDialogState = new Map<string, any>();

  /** "Set up" of a scheme in the Try dialog: opens the Authorize modal over it, for that scheme */
  async onTryDialogSetupAuth(e) {
    this.tryAuthSchemeId = e.detail?.securitySchemeId || "";
    await this.updateComplete;
    (this.shadowRoot.getElementById("try-auth-dialog") as HTMLDialogElement)?.showModal();
  }

  /** The Authorize modal closed: the Try dialog shows what is now configured */
  onTryAuthClose() {
    this.tryAuthSchemeId = "";
    (this.shadowRoot.querySelector("api-try-dialog") as any)?.requestUpdate();
  }

  /** TRY of an operation in try-style="dialog" (api-request's try-dialog-open): opens the Try dialog */
  onTryDialogOpen(e) {
    const d = e.detail || {};
    const key = `${String(d.method).toUpperCase()} ${d.path}`;
    const operation = (this.resolvedSpec?.tags || [])
      .flatMap((t) => t.paths || [])
      .find(
        (p) =>
          p.method === d.method && p.path === d.path && Boolean(p.isWebhook) === Boolean(d.webhook),
      );
    const serverOptions =
      d.servers?.length > 0
        ? d.servers.map((s) => s.computedUrl || s.url)
        : this.allowServerSelection === "true"
          ? (this.resolvedSpec?.servers || []).map((s) => s.computedUrl).filter(Boolean)
          : [];
    const dialogEl: any = this.shadowRoot.querySelector("api-try-dialog");
    dialogEl?.openFor({
      ...d,
      key,
      responses: operation?.responses || {},
      summary: operation?.summary || "",
      securitySchemes: this.resolvedSpec?.securitySchemes || [],
      serverOptions,
      draft: this.tryDialogState.get(key)?.draft,
    });
  }

  /** The Try dialog closed: keeps its draft, and shows its last response on the operation */
  onTryDialogClose(e) {
    const { key, method, path, draft, result } = e.detail || {};
    const previous = this.tryDialogState.get(key);
    const lastResult = result || previous?.result || null;
    this.tryDialogState.set(key, { draft, result: lastResult });
    this.shadowRoot.querySelectorAll("api-request").forEach((el: any) => {
      if (el.method === method && el.path === path) el.lastTryResult = lastResult;
    });
  }

  /**
   * Programmatically loads a new OpenAPI specification. Accepts either a string URL or a valid
   * in-memory JSON/JavaScript spec object. For a spec object, <span class="mono
   * fg-color">options.url</span> is the address the spec is also served at (relative to the page):
   * relative server URLs and <span class="mono fg-color">$ref</span>s resolve against it, as they
   * would had the spec been loaded from there; without it they resolve against the page. The
   * download and view buttons and the header's spec URL box follow the spec loaded: its URL (for a
   * spec object, <span class="mono fg-color">options.url</span>), or none (the spec download
   * buttons are then hidden).
   * @public loadSpec(spec, options)
   * @example https://github.com/rapi-doc/RapiDoc/blob/master/docs/examples/example9.html
   */
  async loadSpec(specUrl, options: { url?: string } = {}) {
    if (!specUrl) {
      return;
    }
    const specAddress =
      typeof specUrl !== "string" && typeof options?.url === "string" ? options.url.trim() : "";
    // The download / view buttons and the Spec URL box follow the spec loaded last: its URL, or the
    // address given for a spec object (the property doesn't reflect, so this starts no second load)
    this.specUrl = typeof specUrl === "string" ? specUrl : specAddress;
    await this._loadSpec(specUrl, specAddress);
  }

  async _loadSpec(specUrl, specAddress = "") {
    if (!specUrl) {
      return;
    }
    this._lastLoadedSpec = specUrl;
    this._lastLoadedSpecAddress = typeof specUrl === "string" ? "" : specAddress;
    if (typeof specUrl === "string") {
      this._lastSpecUrlRequested = specUrl;
    }
    // Each load gets a token; a load whose token is no longer current never applies its result
    const token = ++this._specLoadSeq;
    this.searchVal = "";
    try {
      if (!this._hasDsd) {
        this.resolvedSpec = {
          specLoadError: false,
          isSpecLoading: true,
          tags: [],
        };
        this.loading = true;
      }
      this.loadFailed = false;
      const spec = await ProcessSpec.call(
        this,
        specUrl,
        this.generateMissingTags,
        this.getAttribute("api-key-name"),
        this.getAttribute("api-key-location"),
        this.getAttribute("api-key-value"),
        this.getAttribute("server-url"),
        this.filterOperations,
        this.showUnusedTags === "true",
        this._lastLoadedSpecAddress,
      );
      await this._language.loaded();
      if (token !== this._specLoadSeq) {
        return; // a newer load started while this one was parsing
      }
      this.loading = false;
      this.afterSpecParsedAndValidated(spec, token);
    } catch (err) {
      await this._language.loaded();
      if (token !== this._specLoadSeq) {
        return;
      }
      this.loading = false;
      this._clearDsdIfNeeded();
      this.loadFailed = true;
      this.resolvedSpec = null;
      console.error(`RapiDoc: Unable to resolve the API spec..  ${err.message}`);
    }
  }

  async afterSpecParsedAndValidated(spec, token = this._specLoadSeq) {
    const readerPlace = this._hasDsd && this.growsWithContent ? this.placeOfReader() : null;
    // Read by bindNavBar, which then marks that section and leaves the page where it is
    this._hasKeptPlace = Boolean(readerPlace?.hasScrolled);
    this._keptPlaceId = this._hasKeptPlace ? readerPlace.id : "";
    this._clearDsdIfNeeded();
    this.resolvedSpec = spec;
    // Once per load and before spec-loaded, so a key the page sets there (setApiKey) is not overwritten
    if (this.persistAuth === "true" && !spec.specLoadError) {
      recoverPersistedApiKeys.call(this);
    }
    this.selectedServer = undefined;
    if (this.defaultApiServerUrl) {
      if (this.defaultApiServerUrl === this.serverUrl) {
        this.selectedServer = {
          url: this.serverUrl,
          computedUrl: this.serverUrl,
        };
      } else if (this.resolvedSpec.servers) {
        this.selectedServer = this.resolvedSpec.servers.find(
          (v) => v.url === this.defaultApiServerUrl,
        );
      }
    }
    if (!this.selectedServer) {
      if (this.resolvedSpec.servers) {
        this.selectedServer = this.resolvedSpec.servers[0];
      }
    }
    if (this.renderStyle === "tag" && !this.focusedElementId) {
      // Render the linked tag at once, not the start page first
      const linkedId = this.resolveOperationAlias(
        this.getElementIDFromURL() || this.gotoPath || "",
      );
      this.focusedElementId = this.isOnOtherPage(linkedId) ? "" : linkedId;
    }
    this.requestUpdate();
    while (!(await this.updateComplete));
    if (token !== this._specLoadSeq) {
      return; // a newer load took over while this one was rendering; it fires its own spec-loaded
    }
    if (readerPlace?.hasScrolled) {
      // After every element inside has rendered, and before the browser paints
      requestAnimationFrame(() => this.returnToPlace(readerPlace));
    }
    const specLoadedEvent = new CustomEvent("spec-loaded", { detail: spec });
    this.dispatchEvent(specLoadedEvent);

    if (this.mockServer === "true") {
      this.enableMock();
    }

    // Initiate IntersectionObserver and put it at the end of event loop, to allow loading all the child elements (must for larger specs)
    this.intersectionObserver.disconnect();
    if (this._intersectingElements) {
      this._intersectingElements.clear();
    }
    this._shownPageId = "";
    // Another spec: its tag list is measured anew
    this.tagListExpanded = false;
    this.isTagListCut = false;
    this._tagListEl = null;
    this.observeTagList();
    if (this.renderStyle === "read") {
      await sleep(100);
      if (token !== this._specLoadSeq) {
        return;
      }
      this.observeExpandedContent(); // This will auto-highlight the selected nav-item while scrolling (tag: showPageOf)
    }

    this.isIntersectionObserverActive = true;

    // filter-operations changed: when it took the reader's operation or tag away, go to the operation's
    // tag, or to the start, and take the old link out of the address
    const place = this._placeBeforeFilter;
    this._placeBeforeFilter = null;
    const placeId = place?.operation?.elementId || place?.tag?.elementId;
    if (placeId && !spec.specLoadError && !resolveLink(spec, placeId)) {
      const tagLeft = resolveLink(spec, place.tag.elementId)?.tag;
      if (this.updateRoute === "true") this.replaceHistoryState("");
      const startId =
        tagLeft?.elementId ||
        (this.showInfo === "true" ? "overview" : firstOperation(spec)?.operation.elementId);
      if (startId) this.scrollToPath(startId);
      return;
    }

    // On first time Spec load, try to navigate to location hash if provided
    const elementId = this.getElementIDFromURL();

    if (readerPlace?.hasScrolled && this.renderStyle !== "focused") {
      // Shows the page and marks it as the current one, without a scroll to its start
      const start = this.renderStyle === "tag" ? startPage(pagesOf(this))?.id : readerPlace.id;
      const shownId = this.resolveOperationAlias(elementId || this.gotoPath || start);
      if (this.renderStyle === "view") {
        this.expandAndGotoOperation(shownId, false);
        this.dispatchNavActiveChange(shownId);
      } else {
        this._staysInPlace = true;
        await this.scrollToPath(shownId);
        this._staysInPlace = false;
      }
    } else if (elementId) {
      if (this.renderStyle === "view") {
        this.expandAndGotoOperation(elementId, true, true);
      } else {
        this.scrollToPath(elementId);
      }
    } else if (this.gotoPath) {
      this.scrollToPath(this.gotoPath);
    } else if (this.renderStyle === "tag") {
      // After a filter change without the address: stay on the reader's tag, else the start page
      this.scrollToPath(placeId || startPage(pagesOf(this))?.id);
    } else if (this.renderStyle === "focused") {
      // If goto-path is provided and no location-hash is present then try to scroll to default element
      if (!this.gotoPath) {
        const defaultElementId =
          this.showInfo === "true"
            ? "overview"
            : firstOperation(this.resolvedSpec)?.operation.elementId;
        if (defaultElementId) {
          this.scrollToPath(defaultElementId);
        }
      }
    }
  }

  /**
   * Return the URL from where is served the RapiDoc component, removing any hash
   */
  getComponentBaseURL() {
    return window.location.href.split("#")[0];
  }

  /**
   * From the URL return the ID of the element from the location hash
   */
  getElementIDFromURL() {
    if (!window.location.hash) return "";
    // With a page per tag, the path says which tag's operation a short #hash is
    return this._navBinding?.sectionOfAddress() || elementIdOfHash();
  }

  /** The address of a section, for links to it: `#id`, or as in the sidebar connected by `bindNavBar`. */
  sectionHref(elementId: string): string {
    const nav = this._navBinding;
    const own = nav?.hrefOf(elementId);
    if (own) return own;
    // A section the sidebar doesn't list: on its tag's page, else on the page of the overview
    const page = nav && this.pageOf(elementId);
    const pageHref = nav?.hrefOf(page?.tag ? page.id : "overview") || "";
    return `${pageHref.split("#")[0]}#${elementId}`;
  }

  replaceHistoryState(hashId) {
    const baseURL = this.getComponentBaseURL();
    // Keep history.state: routers (Vue Router, React Router) store their own data there
    window.history.replaceState(
      window.history.state,
      "",
      hashId ? `${baseURL}#${hashId}` : baseURL,
    );
  }

  expandAndGotoOperation(elementId, scrollToElement = true) {
    if (!this.resolvedSpec) {
      return;
    }
    // Expand full operation and tag
    const tmpElementId = this.resolveOperationAlias(elementId.replace(/^#/, ""));
    const link = resolveLink(this.resolvedSpec, tmpElementId);
    let isExpandingNeeded = !["overview", "servers", "auth"].includes(link?.type);
    if (link?.type === "tag" || link?.type === "operation") {
      const { tag, operation } = link;
      const group = this.resolvedSpec.tagGroups?.find((g) => g.tags?.includes(tag));
      const closed = [group, tag, operation].filter((item) => item && !item.expanded);
      isExpandingNeeded = closed.length > 0;
      closed.forEach((item) => {
        item.expanded = true;
      });
    }
    if (scrollToElement) {
      // requestUpdate() and delay required, else we cant find element
      if (isExpandingNeeded) {
        this.requestUpdate();
      }
      window.setTimeout(
        () => {
          const gotoEl = this.shadowRoot.getElementById(tmpElementId);
          if (gotoEl) {
            this.scrollToSection(gotoEl, tmpElementId);
            this._activeElementId = tmpElementId;
            this.dispatchNavActiveChange(tmpElementId);
            if (this.updateRoute === "true") {
              this.replaceHistoryState(tmpElementId);
            }
          }
        },
        isExpandingNeeded ? 150 : 0,
      );
    }
  }

  /**
   * auto-height: where the reader of a pre-rendered page is when the element takes it over, as the section
   * they see first and its place on the screen. The page may have only a part of what the element shows.
   */
  placeOfReader() {
    const offset = this.getScrollOffset();
    // Not operations-top: an empty place in front of whichever tag is first
    const sections = [
      ...this.shadowRoot.querySelectorAll(
        ".observe-me[id]:not(#operations-top), .rapidoc-heading.tag[id], .m-endpoint[id]",
      ),
    ];
    const passed = sections.filter((el) => el.getBoundingClientRect().top <= offset + 1);
    const section = passed.at(-1) || sections[0];
    if (!section) return null;
    const root = this._scrollRootContainer;
    return {
      id: section.id,
      top: section.getBoundingClientRect().top,
      // Not while a link they followed still scrolls: the element goes to its section
      hasScrolled: (root ? root.scrollTop : window.scrollY) > 0 && !this._observerLockCleanup,
    };
  }

  returnToPlace(place) {
    const section = this.shadowRoot.getElementById(place.id);
    if (!section) return;
    const moved = section.getBoundingClientRect().top - place.top;
    if (Math.abs(moved) < 1) return;
    (this._scrollRootContainer || window).scrollBy({ top: moved, behavior: "instant" });
  }

  /**
   * Scrolls the content to a section, with the IntersectionObserver held until the scroll ends. The
   * first section of the sidebar goes to the very top, so what is above it shows too.
   */
  scrollToSection(targetEl: HTMLElement, targetId: string, isFirstNavItem = false) {
    if (this._staysInPlace) return;
    if (this.growsWithContent) {
      this.scrollAutoHeightTarget(targetEl, targetId, isFirstNavItem);
      return;
    }
    const firstNavEl = this.shadowRoot.querySelector(".first-nav-item");
    const isFirst = isFirstNavItem || firstNavEl?.dataset.contentId === targetId;
    const behavior = this.getContentScrollBehavior();
    const mainContentEl = this.shadowRoot.querySelector(".main-content");
    let top: number | undefined;
    if (isFirst) {
      top = 0;
    } else if (mainContentEl) {
      top =
        targetEl.getBoundingClientRect().top -
        mainContentEl.getBoundingClientRect().top +
        mainContentEl.scrollTop;
    }
    this.lockObserverDuringScroll(targetEl, targetId, top);
    if (mainContentEl) {
      mainContentEl.scrollTo({ top, behavior });
    } else {
      targetEl.scrollIntoView({ behavior, block: "start" });
    }
  }

  /**
   * Fires nav-active-change for the section that became current. Every source goes through here, so the
   * detail has one shape: `{ elementId, type, operationId? }` (see the event's description on the class).
   */
  dispatchNavActiveChange(elementId: string) {
    const detail: { elementId: string; type: string; operationId?: string } = {
      elementId,
      type: "section",
    };
    const link = resolveLink(this.resolvedSpec, elementId);
    if (link?.type === "tag" || link?.type === "operation") detail.type = link.type;
    // The spec's own operationId: `operationId` on the parsed operation falls back to a generated one
    const operationId = link?.operation?.rawOperation?.operationId;
    if (operationId) detail.operationId = operationId;
    this.dispatchEvent(
      new CustomEvent("nav-active-change", { detail, bubbles: true, composed: true }),
    );
  }

  initIntersectionObserver() {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
    }
    let container = null;
    if (this.scrollContainer && typeof document !== "undefined") {
      try {
        container = document.querySelector(this.scrollContainer);
        const isAncestor = Boolean(
          container &&
          (container.contains(this) ||
            (this.assignedSlot && container.contains(this.assignedSlot)) ||
            (container.shadowRoot && container.shadowRoot.contains(this.assignedSlot))),
        );
        if (container && !isAncestor) {
          // If the specified element is not an ancestor of <rapi-doc>, IntersectionObserver cannot observe inside it
          console.warn(
            `RapiDoc: The element specified by scroll-container ("${this.scrollContainer}") is not an ancestor of <rapi-doc>. Falling back to auto-detection.`,
          );
          container = null;
        }
      } catch {
        // Ignore invalid query selector
      }
    }
    if (!container && typeof window !== "undefined") {
      let parent: any = this.assignedSlot ? this.assignedSlot.parentElement : this.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const overflowY = window.getComputedStyle(parent).overflowY;
        if (overflowY === "auto" || overflowY === "scroll") {
          container = parent;
          break;
        }
        parent =
          parent.parentElement ||
          (parent.getRootNode && parent.getRootNode() instanceof ShadowRoot
            ? (parent.getRootNode() as ShadowRoot).host
            : null);
      }
    }
    this._scrollRootContainer = container;
    const intersectionObserverOptions = {
      root: container,
      // Headings that slide under a sticky page header (getScrollOffset) count as scrolled past.
      rootMargin: `-${this.getScrollOffset()}px 0px -50% 0px`,
      threshold: 0,
    };
    this.intersectionObserver = new IntersectionObserver((entries) => {
      this.onIntersect(entries);
    }, intersectionObserverOptions);
    if (this.isIntersectionObserverActive) {
      this.observeExpandedContent();
    }
  }

  onIntersect(entries) {
    // In tag and focused style a new page's sections come into view while the observer is held: they are
    // noted, so that the first scroll after it knows them
    const isHeld = this.isIntersectionObserverActive === false;
    if (isHeld && !isPagedStyle(this.renderStyle)) {
      return;
    }

    if (!this._intersectingElements) {
      this._intersectingElements = new Map();
    }

    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio > 0) {
        this._intersectingElements.set(entry.target.id, entry.target);
      } else {
        this._intersectingElements.delete(entry.target.id);
      }
    }

    if (isHeld || this._intersectingElements.size === 0) {
      return;
    }

    const activeCandidates = Array.from(this._intersectingElements.values()).filter(
      (el) => el.isConnected,
    );
    if (activeCandidates.length === 0) {
      return;
    }

    const containerTop =
      (this._scrollRootContainer ? this._scrollRootContainer.getBoundingClientRect().top : 0) +
      this.getScrollOffset();
    const visibleHeadings = [];
    const scrolledPast = [];

    for (const el of activeCandidates) {
      const top = el.getBoundingClientRect().top - containerTop;
      // A section scrolled to (scrollToPath) can end up a fraction of a pixel above the top: the
      // browser rounds the scroll position to device pixels. It still counts as visible.
      if (top > -1) {
        visibleHeadings.push({ el, top });
      } else {
        scrolledPast.push({ el, top });
      }
    }

    let bestEl;
    if (visibleHeadings.length > 0) {
      // Preference to the topmost heading visible in the viewport/reading zone
      visibleHeadings.sort((a, b) => a.top - b.top);
      bestEl = visibleHeadings[0].el;
    } else {
      // If all visible candidates have their headings scrolled past top (< 0),
      // pick the one whose top is closest to 0 (the section currently filling the reading area)
      scrolledPast.sort((a, b) => b.top - a.top);
      bestEl = scrolledPast[0].el;
    }

    const targetId = bestEl.id;
    if (this._activeElementId === targetId) {
      return;
    }
    this._activeElementId = targetId;

    if (this._intersectionRaf) {
      cancelAnimationFrame(this._intersectionRaf);
    }

    this._intersectionRaf = requestAnimationFrame(() => {
      // 1. Tell the page (a static sidebar, a host app) which section is current
      this.dispatchNavActiveChange(targetId);

      if (this.updateRoute === "true") {
        this.replaceHistoryState(targetId);
      }

      // 2. If internal navbar is active (show-side-nav="true" or "floating"), update Shadow DOM elements
      const newNavEl = this.shadowRoot.getElementById(`link-${targetId}`);
      if (newNavEl) {
        const oldNavEl = this.shadowRoot.querySelector(
          ".nav-bar-tag.active, .nav-bar-path.active, .nav-bar-info.active, .nav-bar-h1.active, .nav-bar-h2.active",
        );

        if (oldNavEl && oldNavEl !== newNavEl) markNavItem(oldNavEl, false);

        expandParentNavContainers(newNavEl);
        markNavItem(newNavEl, true);

        // Scroll sidebar only if the active item is out of view
        const navScrollEl = newNavEl.closest(".nav-scroll");
        if (navScrollEl) {
          const headerEl =
            navScrollEl.querySelector(".nav-bar-header") ||
            navScrollEl.querySelector(".nav-bar-search-container");
          const topOffset = headerEl ? headerEl.offsetHeight : 0;

          const scrollRect = navScrollEl.getBoundingClientRect();
          const itemRect = newNavEl.getBoundingClientRect();
          // From the top of the sidebar's content: offsetTop counts from the item's own tag
          const itemTop = itemRect.top - scrollRect.top + navScrollEl.scrollTop;

          if (itemTop <= topOffset + 30) {
            if (navScrollEl.scrollTop > 0) {
              const behavior = this.scrollBehavior === "auto" ? "auto" : "smooth";
              navScrollEl.scrollTo({ top: 0, behavior });
            }
          } else {
            const isOutOfView =
              itemRect.top < scrollRect.top + topOffset + 15 ||
              itemRect.bottom > scrollRect.bottom - 40;
            if (isOutOfView) {
              const behavior = this.scrollBehavior === "auto" ? "auto" : "smooth";
              // Land the item below the sticky search header (which sits inside the scroll area), not under it
              navScrollEl.scrollTo({ top: itemTop - topOffset - 20, behavior });
            }
          }
        }
      }
    });
  }

  // Called by anchor tags created using markdown
  handleHref(e) {
    // Focused mode leaves links to the browser (hashchange), which does nothing for the hash it is on
    const link: HTMLAnchorElement = e.target.closest?.("a");
    const isSameHash = Boolean(link?.hash) && link.hash === window.location.hash;
    const isPaged =
      this.renderStyle === "tag" ||
      (this.renderStyle === "focused" && (isSameHash || Boolean(this._navBinding)));
    if (isPaged) {
      this.followLinkInTag(e);
      return;
    }
    if (e.target.tagName.toLowerCase() === "a") {
      if (e.target.getAttribute("href").startsWith("#")) {
        const gotoEl = this.shadowRoot.getElementById(
          e.target.getAttribute("href").replace("#", ""),
        );
        if (gotoEl) this.scrollToSection(gotoEl, gotoEl.id);
      }
    }
  }

  /** A link to a section can be to another page (tag and focused style), which is not shown yet. */
  followLinkInTag(e) {
    const link: HTMLAnchorElement = e.target.closest?.("a");
    // Links in descriptions have the page's address in front (renderAnchorLink)
    const sectionId = link?.dataset.sectionId;
    const isInPage =
      sectionId ||
      link?.getAttribute("href")?.startsWith("#") ||
      link?.classList.contains("anchor-link");
    if (!isInPage || !(sectionId || link.hash)) return;
    // A link opened in a new tab or window is the browser's business
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const elementId = sectionId || this.resolveOperationAlias(link.hash.slice(1));
    if (!this.pageOf(elementId) && !this.getTargetElement(elementId)) return;
    // Its address is another page: the browser's business, as in any link
    if (sectionId && this._navBinding && this.isOnOtherPage(elementId)) return;
    e.preventDefault();
    this.scrollToPath(elementId);
  }

  /** render-style="tag": the page that shows a section, or undefined. */
  pageOf(elementId: string) {
    return pageOfLink(this.resolvedSpec, pagesOf(this), elementId);
  }

  /**
   * render-style="tag" with a page of the site for each tag: the spec in this page has some operations of
   * that tag by name only (`x-partial`), so its page has to be loaded.
   */
  isOnOtherPage(elementId: string): boolean {
    if (this.renderStyle !== "tag") return false;
    return visibleOperations(this.pageOf(elementId)?.tag).some((operation) => operation.isPartial);
  }

  /**
   * render-style="tag": shows the page that holds a section, and waits until it is there. Returns the
   * ID to scroll to, or "" when there is none, or another page was asked for in the meantime.
   */
  async showPageOf(elementId: string): Promise<string> {
    let page = this.pageOf(elementId);
    if (!page) {
      // An anchor in a description, or a link to nothing: stay on this page
      if (this._shownPageId) return this.getTargetElement(elementId) ? elementId : "";
      page = startPage(pagesOf(this));
      if (!page) return "";
      elementId = page.id;
    }
    if (page.id === this._shownPageId) return elementId;
    if (this.isOnOtherPage(elementId)) {
      // Nothing shown yet: the address is an old one, which Back should not return to
      this._navBinding?.loadPage(this.sectionHref(elementId), !this._shownPageId);
      return "";
    }

    // The link that was followed goes away with the page it is on
    const hadFocus = this.shadowRoot
      .querySelector(".operations-root")
      ?.contains(this.shadowRoot.activeElement);
    // Another page is a new history entry, unless the address is there already (Back, or a link's own
    // navigation). Before the change, so the browser keeps the scroll position the reader leaves.
    if (this._shownPageId && this._navBinding) {
      this._navBinding.openAddress(this.sectionHref(elementId));
    } else if (
      this._shownPageId &&
      this.updateRoute === "true" &&
      this.resolveOperationAlias(this.getElementIDFromURL()) !== elementId
    ) {
      window.history.pushState(null, "", `${this.getComponentBaseURL()}#${elementId}`);
    }
    this._shownPageId = page.id;
    this.focusedElementId = elementId;
    await sleep(0); // the page and the elements in it render in microtasks
    if (this.focusedElementId !== elementId) return "";

    this.observeNewPage();
    if (hadFocus) {
      const heading: HTMLElement =
        this.shadowRoot.querySelector('[part~="section-tag-title"]') ||
        this.shadowRoot.querySelector(".operations-root :is(h1, h2)");
      heading?.setAttribute("tabindex", "-1");
      heading?.focus({ preventScroll: true });
    }
    return this.getTargetElement(elementId) ? elementId : page.id;
  }

  /**
   * Height of the area at the top of the scroll root that sticky or fixed page headers cover, in px.
   * Only applies with auto-height, where the page (or `scroll-container`) scrolls instead of RapiDoc.
   * Uses the `scroll-offset` attribute when set, otherwise the scroll root's `scroll-padding-top`,
   * so pages that already reserve space for their header need no extra configuration.
   */
  getScrollOffset(): number {
    if (!this.growsWithContent || typeof window === "undefined") {
      return 0;
    }
    const explicit = parseFloat(this.scrollOffset);
    if (Number.isFinite(explicit)) {
      return explicit;
    }
    const root: HTMLElement =
      this._scrollRootContainer ||
      (document.scrollingElement as HTMLElement) ||
      document.documentElement;
    const padding = getComputedStyle(root).scrollPaddingTop;
    const value = parseFloat(padding);
    if (!Number.isFinite(value)) {
      return 0;
    }
    return padding.endsWith("%") ? (value / 100) * root.clientHeight : value;
  }

  /**
   * auto-height: scrolls the page, or the `scroll-container`, so that `targetEl` starts just below
   * the area covered by sticky headers (see getScrollOffset). render-style="tag": the start of a page
   * that is already in view near the top stays where it is, so a page does not move when it opens.
   */
  scrollAutoHeightTarget(targetEl: HTMLElement, targetId: string, isPageStart = false) {
    let top = targetEl.getBoundingClientRect().top - this.getScrollOffset();
    if (this.renderStyle === "tag" && isPageStart && top > 0 && top < window.innerHeight / 4) {
      top = 0;
      const container = this._scrollRootContainer;
      if (container) top = container.getBoundingClientRect().top;
    }
    const container = this._scrollRootContainer;
    if (container) {
      const targetTop = top - container.getBoundingClientRect().top + container.scrollTop;
      this.lockObserverDuringScroll(targetEl, targetId, targetTop);
      container.scrollTo({ top: targetTop, behavior: this.getContentScrollBehavior() });
    } else {
      const targetTop = top + window.scrollY;
      this.lockObserverDuringScroll(targetEl, targetId, targetTop);
      window.scrollTo({ top: targetTop, behavior: this.getContentScrollBehavior() });
    }
  }

  /**
   * Temporarily deactivates the IntersectionObserver during navigation/programmatic scrolling,
   * preventing intermediate elements from hijacking the active navbar item while smooth scrolling.
   * Re-activates the observer once scrolling finishes (via 'scrollend', debounced scroll fallback, or safety timeout).
   *
   * @param {HTMLElement | null} targetEl - The element being scrolled to
   * @param {string} targetId - Element / operation identifier
   * @param {number} [targetTop] - Target scroll offset if known
   */
  lockObserverDuringScroll(
    targetEl: HTMLElement | null,
    targetId: string = "",
    targetTop?: number,
  ) {
    if (this._intersectionRaf) {
      cancelAnimationFrame(this._intersectionRaf);
      this._intersectionRaf = null;
    }

    if (typeof this._observerLockCleanup === "function") {
      this._observerLockCleanup();
      this._observerLockCleanup = null;
    }
    if (this._observerLockTimeout) {
      clearTimeout(this._observerLockTimeout);
      this._observerLockTimeout = null;
    }

    // onIntersect tracks elements by their DOM id; targetId can be a shorter slug of the same element
    // (e.g. "get-route-estimate" for "route-planning--get-route-estimate"). Keying by the slug would leave
    // an entry the observer never removes, pinning the active item to this element.
    const observedId = targetEl?.id || targetId;
    this.isIntersectionObserverActive = false;
    if (this._intersectingElements) {
      // tag and focused style keep the list right while the observer is held (onIntersect)
      if (!isPagedStyle(this.renderStyle)) this._intersectingElements.clear();
      if (targetEl && observedId) {
        this._intersectingElements.set(observedId, targetEl);
      }
    }
    if (observedId) {
      this._activeElementId = observedId;
    }

    const isAutoHeight = this.growsWithContent;
    const scrollContainer: any = isAutoHeight
      ? this._scrollRootContainer || (typeof window !== "undefined" ? window : null)
      : this.shadowRoot?.querySelector(".main-content") ||
        (typeof window !== "undefined" ? window : null);

    if (!scrollContainer || typeof window === "undefined") {
      this.isIntersectionObserverActive = true;
      return;
    }

    let isUnlocked = false;
    const unlock = () => {
      if (isUnlocked) return;
      isUnlocked = true;
      if (cleanup) {
        cleanup();
        cleanup = null;
        this._observerLockCleanup = null;
      }
      if (this._observerLockTimeout) {
        clearTimeout(this._observerLockTimeout);
        this._observerLockTimeout = null;
      }

      if (targetEl && observedId && this._intersectingElements) {
        this._intersectingElements.set(observedId, targetEl);
      }
      this.isIntersectionObserverActive = true;
    };

    let debounceTimer: any = null;
    const onScroll = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(unlock, 120);
    };

    const onScrollEnd = () => {
      unlock();
    };

    let cleanup: any = () => {
      scrollContainer.removeEventListener?.("scrollend", onScrollEnd);
      window.removeEventListener?.("scrollend", onScrollEnd);
      scrollContainer.removeEventListener?.("scroll", onScroll);
      window.removeEventListener?.("scroll", onScroll);
      clearTimeout(debounceTimer);
    };
    this._observerLockCleanup = cleanup;

    if ("onscrollend" in window) {
      scrollContainer.addEventListener?.("scrollend", onScrollEnd, { once: true, passive: true });
      window.addEventListener?.("scrollend", onScrollEnd, { once: true, passive: true });
    }
    scrollContainer.addEventListener?.("scroll", onScroll, { passive: true });
    window.addEventListener?.("scroll", onScroll, { passive: true });

    const currentScrollTop =
      scrollContainer === window ? window.scrollY : scrollContainer.scrollTop || 0;
    const isZeroDistance =
      typeof targetTop === "number" && Math.abs(targetTop - currentScrollTop) < 3;
    const maxSafetyDelay = isZeroDistance
      ? 60
      : this.getContentScrollBehavior() === "smooth"
        ? 1200
        : 100;
    this._observerLockTimeout = setTimeout(unlock, maxSafetyDelay);
  }

  /**
   * Called by
   *  - onClick of Navigation Bar
   *  - onClick of Advanced Search items
   *
   * Functionality:
   *  1. First deactivate IntersectionObserver
   *  2. Scroll to the element
   *  3. Activate IntersectionObserver (after scroll completes)
   */
  async scrollToEventTarget(event, scrollNavItemToView = true) {
    if (event.type !== "click") return;
    const navEl = ((event.target as HTMLElement)?.closest?.("[data-content-id]") ||
      event.target) as HTMLElement;
    if (!navEl?.dataset?.contentId) {
      return;
    }
    if (this.renderStyle === "focused") {
      const requestEl = this.shadowRoot.querySelector("api-request");
      if (typeof requestEl?.beforeNavigationFocusedMode === "function") {
        requestEl.beforeNavigationFocusedMode();
      }
    }
    const isFirstNavItem = navEl.dataset.firstNavItem === "true";
    this.scrollToPath(navEl.dataset.contentId, true, scrollNavItemToView, isFirstNavItem);
  }

  // Public Method - Returns the DOM element in ShadowRoot matching elementId, operationId, or slug
  getTargetElement(elementId: string): HTMLElement | null {
    if (!elementId || !this.shadowRoot) return null;
    return (this.shadowRoot.getElementById(elementId) ||
      this.shadowRoot.querySelector(`[data-op-slug="${CSS.escape(elementId)}"]`) ||
      this.shadowRoot.querySelector(`[id$="--${CSS.escape(elementId)}"]`) ||
      this.shadowRoot.getElementById(
        elementId.replace(/^[a-z0-9_-]+--/, ""),
      )) as HTMLElement | null;
  }

  /**
   * Every operation can also be reached by its method + path anchor (methodPathSlug, e.g.
   * "get-routes-id-estimate"), which stays the same when its operationId or summary changes. The
   * comparison ignores case and punctuation, so older RapiDoc anchors ("get-/routes/-id-/estimate") work too.
   * With tag groups an operation's id starts with its tag (`<tag>--<operation>`); the part after it,
   * which links to a page per tag use, works too.
   * Returns the operation's own element id for such an anchor, otherwise elementId unchanged.
   */
  resolveOperationAlias(elementId: string): string {
    if (!elementId || resolveLink(this.resolvedSpec, elementId)) return elementId;
    // In render-style="tag" the page has only one tag, whose element could be another tag's copy
    if (this.renderStyle !== "tag" && this.getTargetElement(elementId)) return elementId;
    const normalize = (id: string) =>
      id
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    const wanted = normalize(elementId);
    const operations = visibleTags(this.resolvedSpec).flatMap(visibleOperations);
    const match =
      operations.find((op) => normalize(methodPathSlug(op.method, op.path)) === wanted) ||
      operations.find((op) => op.elementId.endsWith(`--${elementId}`));
    return match?.elementId || elementId;
  }

  /**
   * Connects a sidebar rendered outside the component (for example the static HTML from <span
   * class="mono fg-color">getNavBarHtml</span> in <span class="mono
   * fg-color">@rapidoc/prerender</span>) to this element: clicks navigate with <span class="mono
   * fg-color">scrollToPath</span>, the active item follows <span class="mono
   * fg-color">nav-active-change</span>, and the filter box filters the sidebar. <span class="mono
   * fg-color">sidebar</span> is an element or a CSS selector; <span class="mono
   * fg-color">options</span> accepts <span class="mono fg-color">activeClass</span> (default <span
   * class="mono fg-color">active</span>) and <span class="mono fg-color">updateHistory</span>
   * (default <span class="mono fg-color">true</span>). Returns a function that removes the
   * bindings.
   * @public
   */
  bindNavBar(sidebar: HTMLElement | string, options?: any) {
    return bindNavBar(sidebar, this, options);
  }

  /**
   * Programmatically scrolls the viewport to focus on a specific endpoint section. The <span
   * class="mono fg-color">path</span> argument is the operation's element ID (e.g., <span
   * class="mono fg-color">login-user</span>) or its method + path anchor (e.g., <span class="mono
   * fg-color">get-user-login</span>; the older <span class="mono fg-color">get-/user/login</span>
   * format also works).
   * @public scrollToPath(path)
   * @example /tests/collapsable
   */
  async scrollToPath(
    elementId,
    expandPath = true,
    scrollNavItemToView = true,
    isFirstNavItem = false,
  ) {
    elementId = this.resolveOperationAlias(elementId);
    if (this.renderStyle === "tag") {
      elementId = await this.showPageOf(elementId);
      if (!elementId) return;
      // The top of a page also shows what is above its first section
      isFirstNavItem ||= elementId === this._shownPageId;
    }
    if (this.renderStyle === "focused") {
      // for focused mode update this.focusedElementId to update the rendering, else it wont find the needed html elements
      // focusedElementId will get validated in the template
      if (this.focusedElementId && this.focusedElementId !== elementId && this.pageOf(elementId)) {
        this._navBinding?.openAddress(this.sectionHref(elementId));
      }
      this.focusedElementId = elementId;
      await sleep(0);
      // Only the first page has sections to scroll through: the overview, servers and authentication
      const type = resolveLink(this.resolvedSpec, elementId)?.type;
      this.observeNewPage(type === "overview" || type === "servers" || type === "auth");
    }
    if (this.renderStyle === "view") {
      this.expandAndGotoOperation(elementId, expandPath, true);
    } else {
      const contentEl = this.getTargetElement(elementId);
      const isValidElementId = Boolean(contentEl);
      const navBehavior = this._jumps ? "instant" : this.scrollBehavior;
      if (contentEl) {
        // Focused mode: to the start of the page, where the link to the previous one is
        const link = this.renderStyle === "focused" && resolveLink(this.resolvedSpec, elementId);
        const isPage = link && (link.type === "tag" || link.type === "operation");
        const pageEl = isPage && contentEl.closest(".section-gap--focused-mode");
        this.scrollToSection((pageEl || contentEl) as HTMLElement, elementId, isFirstNavItem);
      }
      if (isValidElementId) {
        // In focused mode, <api-request> and <api-response> component instances are reused across endpoint switches
        // to avoid expensive DOM re-creation. Reset their selection state so selections from the previous operation
        // (such as alternative request bodies or non-default status codes) do not persist into the new operation.
        if (this.renderStyle === "focused") {
          const requestEl = this.shadowRoot.querySelector("api-request");
          if (typeof requestEl?.afterNavigationFocusedMode === "function") {
            requestEl.afterNavigationFocusedMode();
          }
          const responseEl = this.shadowRoot.querySelector("api-response");
          if (typeof responseEl?.resetSelection === "function") {
            responseEl.resetSelection();
          }
        }

        // Update Location Hash
        this._activeElementId = contentEl?.id || elementId;
        this.dispatchNavActiveChange(this._activeElementId);
        if (this.updateRoute === "true") {
          this.replaceHistoryState(elementId);
        }

        // Update NavBar View and Styles
        const newNavEl = this.shadowRoot.getElementById(`link-${elementId}`);

        if (newNavEl) {
          expandParentNavContainers(newNavEl);
          if (scrollNavItemToView) {
            const navScrollEl = this.shadowRoot.querySelector(".nav-scroll");
            if (navScrollEl) {
              const scrollRect = navScrollEl.getBoundingClientRect();
              const itemRect = newNavEl.getBoundingClientRect();
              const targetTop =
                itemRect.top -
                scrollRect.top +
                navScrollEl.scrollTop -
                navScrollEl.clientHeight / 2;
              navScrollEl.scrollTo({ top: targetTop, behavior: navBehavior });
            } else {
              newNavEl.scrollIntoView({ behavior: navBehavior, block: "center" });
            }
          }
          await sleep(0);
          const oldNavEl = this.shadowRoot.querySelector(
            ".nav-bar-tag.active, .nav-bar-path.active, .nav-bar-info.active, .nav-bar-h1.active, .nav-bar-h2.active",
          );
          if (oldNavEl) markNavItem(oldNavEl, false);
          markNavItem(newNavEl, true); // must be marked after scrolling
        }
      }
    }
  }

  /**
   * Programmatically supplies username and password credentials for an HTTP Basic security scheme
   * declared in the spec.
   * @public
   */
  setHttpUserNameAndPassword(securitySchemeId, username, password) {
    return applyApiKey.call(this, securitySchemeId, username, password);
  }

  /**
   * Programmatically provides the token or key for a declared API Key, Bearer Token or OAuth
   * security scheme. Optional <span class="mono fg-color">options.note</span> says where the key
   * came from (for example the reader's sign-in); the Authentication section shows it in place of
   * that scheme's form, with a link to open the form. Changing or removing the key drops the note.
   * @public setApiKey(securitySchemeId, token, options)
   * @code
   * <script>
   *   const rapidocEl = document.getElementById('the-doc');
   *   rapidocEl.addEventListener('spec-loaded', () => {
   *     rapidocEl.setApiKey('oauth2', 'Bearer ' + token, { note: 'Using your sign-in (ann@example.com).' });
   *   });
   * </script>
   */
  setApiKey(securitySchemeId, apiKeyValue, options: { note?: string } = {}) {
    return applyApiKey.call(this, securitySchemeId, "", "", apiKeyValue, options?.note || "");
  }

  // Public Method
  removeAllSecurityKeys() {
    return onClearAllApiKeys.call(this);
  }

  /**
   * Programmatically switches the active target API server URL.
   * @public
   * @code
   * <html>
   *   ...
   *   <rapi-doc id="the-doc" spec-url="https://.../spec.yaml"></rapi-doc>
   *   <script>
   *     window.addEventListener('DOMContentLoaded', () => {
   *       const rapidocEl = document.getElementById('the-doc');
   *       rapidocEl.addEventListener('spec-loaded', () => {
   *         rapidocEl.setApiServer(window.location.origin + "/api");
   *       });
   *     });
   *   </script>
   *   ...
   * </html>
   */
  setApiServer(apiServerUrl) {
    return setApiServer.call(this, apiServerUrl);
  }

  // auto-height is on with "true" or a bare attribute, off without it or with "false". The styles
  // match the same: :host([auto-height]:not([auto-height='false']))
  private get growsWithContent() {
    return this.autoHeight != null && (this.autoHeight as string) !== "false";
  }

  // True when the `mcp` attribute asks for the Export MCP Server button
  get mcpEnabled() {
    return parseMcpEnabled(this.mcp);
  }

  /**
   * The <rapi-flow> on the page whose Arazzo document the export takes workflow tools from: the
   * one whose `for` names this element, else one without `for`. Nothing when rapi-flow is not
   * loaded.
   */
  private findArazzoDocument() {
    if (typeof customElements === "undefined" || !customElements.get("rapi-flow")) return undefined;
    const flows = [...document.querySelectorAll("rapi-flow")] as any[];
    return (
      flows.find((f) => this.id && f.getAttribute("for") === this.id && f.arazzoDocument) ||
      flows.find((f) => !f.getAttribute("for") && f.arazzoDocument)
    );
  }

  private mcpOptions(options) {
    const flow = this.findArazzoDocument();
    return {
      serverName: this.mcpServerName,
      // Relative server URLs resolve against the spec's address
      specUrl: this.resolvedSpec?.specLocation,
      arazzo: flow?.arazzoDocument,
      // <rapi-flow> carries the workflow runtime; this bundle does not
      workflowRuntime: flow?.workflowRuntimeSource,
      ...options,
    };
  }

  /**
   * Builds the MCP manifest and the exported project in memory. Returns <span class="mono
   * fg-color">{ manifest, files, budget, hostConfig }</span>: <span class="mono
   * fg-color">manifest</span> is the plain JSON description of the server (one tool per operation
   * with a JSON Schema <span class="mono fg-color">inputSchema</span>, MCP <span class="mono
   * fg-color">annotations</span> and the <span class="mono fg-color">operation</span> the runtime
   * executes), <span class="mono fg-color">files</span> maps every file of the zip to its text
   * (<span class="mono fg-color">manifest.json</span>, <span class="mono
   * fg-color">server.ts</span>, <span class="mono fg-color">runtime.js</span>, <span class="mono
   * fg-color">package.json</span>, <span class="mono fg-color">README.md</span>, <span class="mono
   * fg-color">mcp.json</span>), <span class="mono fg-color">budget</span> is the
   * token diagnostics and <span class="mono fg-color">hostConfig</span> the text of
   * <span class="mono fg-color">mcp.json</span>, the entry for an AI app's MCP configuration. <span class="mono fg-color">options</span>: <span class="mono
   * fg-color">serverName</span>, <span class="mono fg-color">includeInternal</span>, <span
   * class="mono fg-color">includeDeprecated</span>, <span class="mono
   * fg-color">includeOperations</span> (<span class="mono fg-color">false</span>: only the workflow
   * tools of a paired <span class="mono fg-color">&lt;rapi-flow&gt;</span>).
   * @public
   */
  generateMcpServer(options = {}) {
    const spec = this.resolvedSpec || this.openApiSpec;
    if (!spec) return null;
    return mcpServerGenerator(spec, this.mcpOptions(options));
  }

  /**
   * Downloads the exported project as <span class="mono
   * fg-color">&lt;server-name&gt;-mcp.zip</span> (<span class="mono
   * fg-color">&lt;server-name&gt;-workflows-mcp.zip</span> with <span class="mono
   * fg-color">includeOperations: false</span>). Same <span class="mono fg-color">options</span>
   * as <span class="mono fg-color">generateMcpServer</span>.
   * @public
   */
  downloadMcpServer(options = {}) {
    const result = this.generateMcpServer(options);
    if (!result) return;
    const blob = new Blob([createZip(result.files)], { type: "application/zip" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    // A workflows-only export gets a name of its own, so the two downloads do not overwrite
    const kind =
      (options as { includeOperations?: boolean }).includeOperations === false ? "-workflows" : "";
    // A name that already ends in "mcp" (mcp-server-name="my-api-mcp") is not suffixed twice
    const base = result.manifest.server.name.replace(/_/g, "-").replace(/-mcp$/, "");
    link.download = `${base}${kind}-mcp.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  }

  /**
   * Returns prompt token overhead diagnostics for the current OpenAPI specification: <span
   * class="mono fg-color">{ totalTools, totalResources, estimatedTokens, consequentialCount,
   * warnings }</span>, where <span class="mono fg-color">consequentialCount</span> is the number of
   * tools that are not read-only and <span class="mono fg-color">warnings</span> lists context
   * footprint warnings (over 30 tools or 5,000 tokens).
   * @public
   */
  getMcpBudget(options = {}) {
    const spec = this.resolvedSpec || this.openApiSpec;
    if (!spec) return null;
    return estimateTokenCost(buildMcpManifest(spec, this.mcpOptions(options)));
  }

  // Event handler for Advanced Search text-inputs and checkboxes
  onAdvancedSearch(ev, delay) {
    const eventTargetEl = ev.target;
    clearTimeout(this.timeoutId);
    this.timeoutId = setTimeout(() => {
      let searchInputEl;
      if (eventTargetEl.type === "text") {
        searchInputEl = eventTargetEl;
      } else {
        searchInputEl = eventTargetEl
          .closest(".advanced-search-options")
          .querySelector("input[type=text]");
      }
      const searchOptions = [
        ...eventTargetEl.closest(".advanced-search-options").querySelectorAll("input:checked"),
      ].map((v) => v.id);
      this.advancedSearchMatches = advancedSearch(
        searchInputEl.value,
        visibleTags(this.resolvedSpec).map((tag) => ({ ...tag, paths: visibleOperations(tag) })),
        searchOptions,
      );
    }, delay);
  }
}
