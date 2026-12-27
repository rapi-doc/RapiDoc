import { css, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { scheduleHighlight } from "~/utils/highlighter";

// Styles
import FontStyles from "~/styles/font-styles";
import InputStyles from "~/styles/input-styles";
import FlexStyles from "~/styles/flex-styles";
import AuthStyles from "~/styles/auth-styles";
import ParamListStyles from "~/styles/param-list-styles";
import MicrolighterStyles from "~/styles/microlighter-styles";
import TabStyles from "~/styles/tab-styles";
import NavStyles from "~/styles/nav-styles";
import InfoStyles from "~/styles/info-styles";

import EndpointStyles from "~/styles/endpoint-styles";
import ThemeTokens, {
  DEFAULT_THEME,
  applyCustomTheme,
  isValidHexColor,
  normalizeTheme,
} from "~/styles/theme-tokens";
import { rapidocApiKey } from "~/utils/common-utils";
import ProcessSpec from "~/utils/spec-parser";
import { enableMockServer, disableMockServer, updateMockConfig } from "~/utils/mock-interceptor";
import mainBodyTemplate from "~/templates/main-body-template";
import {
  applyApiKey,
  onClearAllApiKeys,
  recoverPersistedApiKeys,
} from "~/templates/security-scheme-template";
import { setApiServer } from "~/templates/server-template";
import "~/utils/markdown-utils";
import { AutoColorSchemeController } from "~/utils/auto-color-scheme";
import { textsOf } from "~/utils/language";
import { LanguageController } from "~/utils/language-packs";

const paramsConverter = {
  fromAttribute: (attr: string | null) => {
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
  toAttribute: (prop: any) => {
    if (typeof prop === "object" && prop !== null) {
      return JSON.stringify(prop);
    }
    return prop;
  },
};

/**
 * `<rapi-doc-mini>`: the operations you pick from an OpenAPI document, with their parameters,
 * schemas and Try console, without navigation or search. Its doc comments are read like those of
 * `<rapi-doc>` (see the class comment in rapidoc.ts) into the custom elements manifest and the
 * types in dist/.
 *
 * @fires spec-loaded - Dispatched after the OpenAPI specification has been fully fetched, parsed,
 * resolved, and rendered into the DOM. Provides the resolved spec object in <span class="mono
 * yellow">e.detail</span>.
 */
@customElement("rapi-doc-mini")
export default class RapiDocMini extends LitElement {
  /**
   * URL of the OpenAPI specification file (JSON or YAML) to load and render.
   * @group Spec & Content
   */
  @property({ type: String, attribute: "spec-url" })
  specUrl = "";
  /**
   * Request and response side by side (<span class="mono yellow">row</span>), or one above the
   * other (<span class="mono yellow">column</span>).
   * @group Layout & Scrolling
   */
  @property({ type: String })
  layout: "row" | "column" = "row";
  /**
   * Shows operations open instead of collapsed.
   * @group Layout & Scrolling
   */
  @property({ type: String, attribute: "paths-expanded" })
  pathsExpanded: "true" | "false" | boolean = "false";
  /**
   * Selects which tab is active by default, and listed first, for request bodies, responses and
   * object parameters: 'schema' (data contract model) or 'example' (sample JSON payload).
   * @summary Default active tab in request and response bodies
   * @group Schemas
   */
  @property({ type: String, attribute: "default-schema-tab" })
  defaultSchemaTab: "schema" | "example" = "example";
  /**
   * Shows the summary on a collapsed operation.
   * @group Layout & Scrolling
   */
  @property({ type: String, attribute: "show-summary-when-collapsed" })
  showSummaryWhenCollapsed: "true" | "false" = "true";
  /**
   * Pre-populates interactive request parameter inputs and request body fields using example values
   * defined in the OpenAPI spec.
   * @summary Pre-populate "Try" console parameters with sample values
   * @group Try & Servers
   */
  @property({ type: String, attribute: "fill-request-fields-with-example" })
  fillRequestFieldsWithExample: "true" | "false" = "true";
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
   * Controls the visual representation of complex JSON schemas in request and response panels.
   * 'tree' provides an interactive collapsible tree view; 'table' renders structured tabular rows.
   * @summary Display schemas as visual table or tree hierarchy
   * @group Schemas
   */
  @property({ type: String, attribute: "schema-style" })
  schemaStyle: "tree" | "table" = "tree";
  /**
   * Initial depth level for auto-expanding complex nested schema properties and sub-objects (the
   * default expands all levels). Whatever the value, in a very large schema the objects and arrays nested more
   * than 4 levels deep start collapsed, once it has drawn 8000 fields, and open on click.
   * @summary Initial expansion depth for nested schemas
   * @group Schemas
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
   * Selects which server URL from the spec's servers list should be selected by default.
   * @group Try & Servers
   */
  @property({ type: String, attribute: "default-api-server" })
  defaultApiServerUrl = "";
  /**
   * Custom API server base URL. Overrides the servers array defined in the OpenAPI specification.
   * Particularly useful when sharing a single spec across development, staging, and production
   * environments.
   * @group Try & Servers
   */
  @property({ type: String, attribute: "server-url" })
  serverUrl = "";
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
   * client loading spinners and optimistic UI updates.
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
   */
  @property({ type: String, attribute: "allow-try" })
  allowTry: "true" | "false" | (string & {}) = "true";
  /**
   * When set to <span class="mono fg-color">true</span>, generates and displays copyable cURL
   * commands directly within the endpoint documentation prior to clicking "TRY".
   * @summary Display cURL command before invoking API
   * @group Try & Servers
   */
  @property({ type: String, attribute: "show-curl-before-try" })
  showCurlBeforeTry: "true" | "false" = "false";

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
   * A custom brand color as a hex code. Same as passing the hex code to <span class="mono
   * yellow">theme</span>.
   * @group Theme
   * @hidden
   */
  @property({ type: String, attribute: "primary-color" })
  primaryColor = "";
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
  // color-scheme="auto": follows the page's theme (see utils/auto-color-scheme.js)
  _autoColorScheme = new AutoColorSchemeController(this);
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
   * Configures credentials mode for cross-origin browser Fetch requests as defined in the <a
   * href="https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials" target="_blank"
   * rel="noopener">Fetch Standard</a>, enabling transmission of cookies and Authorization headers
   * in CORS requests.
   * @group Try & Servers
   */
  @property({ type: String, attribute: "fetch-credentials" })
  fetchCredentials: "" | "omit" | "same-origin" | "include" = "";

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
   */
  @property({ type: String, attribute: "filter-operations" })
  filterOperations = "";
  /**
   * <span class="mono yellow">true</span> shows each tag's name and description above its
   * operations. Off by default: a mini usually shows a few of a tag's operations, which its
   * description would not match. <span class="mono yellow">&lt;rapi-doc&gt;</span> always shows
   * tags.
   * @summary Show tag names and descriptions
   * @group Spec & Content
   */
  @property({ type: String, attribute: "show-tags" })
  showTags: "true" | "false" = "false";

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
   */
  @property({ type: Object, converter: paramsConverter })
  labels: any;

  // Every text, in `language` and with `labels` (see utils/language-packs.js)
  @state() texts = textsOf();
  _language = new LanguageController(this);

  @state() loading = false;

  isMini: boolean;
  _specLoadSeq: number;
  _lastLoadedSpec: any;
  // The address given for a spec object (loadSpec's options.url)
  _lastLoadedSpecAddress = "";
  updateRoute: string;
  renderStyle: string;
  showHeader: string;
  allowAdvancedSearch: string;
  resolvedSpec: any;
  selectedServer: any;
  loadFailed: boolean;
  generateMissingTags: any;
  allowSchemaDescriptionExpandToggle: any;

  constructor() {
    super();
    this.isMini = true;
    // Spec loads carry a token; only the latest load may apply its result (see loadSpec)
    this._specLoadSeq = 0;
    this.updateRoute = "false";
    this.renderStyle = "view";
    this.showHeader = "false";
    this.allowAdvancedSearch = "false";
    this.loadFailed = false;
  }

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
      css`
        :host {
          all: initial;
          /* Same crisp text rendering as <rapi-doc> (see layout-styles.js) */
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          display: flex;
          flex-direction: column;
          min-width: 360px;
          width: 100%;
          height: 100%;
          margin: 0;
          padding: 0;
          overflow: hidden;
          letter-spacing: normal;
          color: var(--foreground);
          background: var(--background);
          /* The card's own corners (endpoint-styles.js): a square background would show outside
             them wherever the page behind is another color */
          border-radius: min(var(--radius), 1rem);
          font-family: var(--font-sans);
          container-type: inline-size;
        }
        /* An expanded operation's bottom margin separates it from the next one: after the last,
           it would only leave a strip of background under the card */
        .section-tag-body > .m-endpoint:last-child {
          margin-bottom: 0;
        }

        @container (min-width: 768px) {
          .only-large-screen {
            display: block;
          }
          .only-large-screen-flex {
            display: flex;
          }
        }
      `,
    ];
  }

  // Startup
  connectedCallback() {
    super.connectedCallback();

    if (
      !this.showSummaryWhenCollapsed ||
      !"true, false,".includes(`${this.showSummaryWhenCollapsed},`)
    ) {
      this.showSummaryWhenCollapsed = "true";
    }
    if (!this.layout || !"row, column,".includes(`${this.layout},`)) {
      this.layout = "row";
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
    this.pathsExpanded = this.pathsExpanded === "true";
    if (!this.schemaExpandLevel || this.schemaExpandLevel < 1) {
      this.schemaExpandLevel = 99999;
    }
    if (
      !this.schemaDescriptionExpanded ||
      !"true, false,".includes(`${this.schemaDescriptionExpanded},`)
    ) {
      this.schemaDescriptionExpanded = "false";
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

    if (
      !this.allowSchemaDescriptionExpandToggle ||
      !"true, false,".includes(`${this.allowSchemaDescriptionExpandToggle},`)
    ) {
      this.allowSchemaDescriptionExpandToggle = "true";
    }
    if (
      !this.fetchCredentials ||
      !"omit, same-origin, include,".includes(`${this.fetchCredentials},`)
    ) {
      this.fetchCredentials = "";
    }
    // Moved in the page (disconnected, then connected again): disconnectedCallback turned the mock off
    if (this.mockServer === "true" && this.resolvedSpec?.tags && !this.resolvedSpec.isSpecLoading) {
      this.enableMock();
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

  disconnectedCallback() {
    if (this.mockServer === "true") {
      disableMockServer(this);
    }
    super.disconnectedCallback();
  }

  render() {
    return mainBodyTemplate.call(this, true, this.pathsExpanded);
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
      fetchCredentials: this.fetchCredentials,
      // The Try button reads "TRY (Mock)" while the in-browser mock answers
      mockServer: this.mockServer,
    };
  }

  updated(changedProperties) {
    super.updated?.(changedProperties);
    scheduleHighlight(this.shadowRoot);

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
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (name === "spec-url" && oldVal !== newVal) {
      this.queueLoad({ spec: newVal });
    }
    if (name === "filter-operations" && oldVal !== newVal) {
      this.queueLoad();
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
            (v: any) => v.securitySchemeId === rapidocApiKey,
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
    this.setAttribute("spec-url", (this.shadowRoot.getElementById("spec-url") as any).value);
  }

  /**
   * Programmatically loads a new OpenAPI specification. Accepts either a string URL or a valid
   * in-memory JSON/JavaScript spec object. The download and view buttons and the header's spec URL
   * box follow the spec loaded: its URL, or none for a spec object (the spec download buttons are
   * then hidden). For a spec object, <span class="mono fg-color">options.url</span> is the address
   * the spec is also served at: relative server URLs and <span class="mono fg-color">$ref</span>s
   * resolve against it instead of the page.
   * @public loadSpec(spec, options)
   */
  async loadSpec(specUrl, options: { url?: string } = {}) {
    if (!specUrl) {
      return;
    }
    // The spec (URL or object) of the latest load: a filter-operations change re-filters this one
    this._lastLoadedSpec = specUrl;
    this._lastLoadedSpecAddress =
      typeof specUrl !== "string" && typeof options?.url === "string" ? options.url.trim() : "";
    // Each load gets a token; a load whose token is no longer current never applies its result
    const token = ++this._specLoadSeq;
    try {
      this.resolvedSpec = {
        specLoadError: false,
        isSpecLoading: true,
        tags: [],
      };
      this.loading = true;
      this.loadFailed = false;
      this.requestUpdate();
      const spec = await ProcessSpec.call(
        this,
        specUrl,
        this.generateMissingTags === "true",
        this.getAttribute("api-key-name"),
        this.getAttribute("api-key-location"),
        this.getAttribute("api-key-value"),
        this.getAttribute("server-url"),
        this.filterOperations,
        false,
        this._lastLoadedSpecAddress,
      );
      await this._language.loaded();
      if (token !== this._specLoadSeq) {
        return; // a newer load started while this one was parsing
      }
      this.loading = false;
      this.afterSpecParsedAndValidated(spec, token);
    } catch (err: any) {
      await this._language.loaded();
      if (token !== this._specLoadSeq) {
        return;
      }
      this.loading = false;
      this.loadFailed = true;
      this.resolvedSpec = null;
      console.error(`RapiDoc: Unable to resolve the API spec..  ${err.message}`);
    }
  }

  // A load queued for the end of the event loop, after the other attributes are set
  private _loadQueued = false;
  private _queuedSpec: { spec: any } | null = null;

  /**
   * Loads at the end of the event loop, once for any number of attribute changes in one go
   * (filter-operations and spec-url set together load the new spec, filtered, once): the spec a
   * spec-url change names, else the one loaded last.
   */
  private queueLoad(next?: { spec: any }) {
    if (next) this._queuedSpec = next;
    if (this._loadQueued) return;
    this._loadQueued = true;
    window.setTimeout(async () => {
      this._loadQueued = false;
      const queued = this._queuedSpec;
      this._queuedSpec = null;
      const spec = queued ? queued.spec : this._lastLoadedSpec || this.specUrl;
      await this.loadSpec(spec, {
        url: !queued && spec === this._lastLoadedSpec ? this._lastLoadedSpecAddress : "",
      });
    }, 0);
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
   */
  setApiKey(securitySchemeId, apiKeyValue, options: { note?: string } = {}) {
    return applyApiKey.call(this, securitySchemeId, "", "", apiKeyValue, options?.note || "");
  }

  /**
   * Removes every API key, token and credential set on the element.
   * @public
   */
  removeAllSecurityKeys() {
    return onClearAllApiKeys.call(this);
  }

  /**
   * Expands one operation and scrolls it into view. <span class="mono fg-color">operation</span> is
   * its operationId (<span class="mono fg-color">getPetById</span>) or its method and path (<span
   * class="mono fg-color">GET /pet/{petId}</span>). Resolves to <span class="mono
   * fg-color">false</span> when the element shows no such operation (not loaded yet, or left out by
   * <span class="mono fg-color">filter-operations</span>).
   * @public
   */
  async showOperation(operation: string) {
    const text = String(operation || "").trim();
    const [method, ...rest] = text.split(/\s+/);
    const path = rest.join(" ");
    const target = (this.resolvedSpec?.tags || [])
      .flatMap((t) => t.paths || [])
      .find((p) =>
        path ? p.method === method.toLowerCase() && p.path === path : p.operationId === text,
      );
    if (!target) return false;
    target.expanded = true;
    this.requestUpdate();
    await this.updateComplete;
    const el = this.shadowRoot?.getElementById(target.elementId);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return true;
  }

  /**
   * Programmatically switches the active target API server URL.
   * @public
   */
  setApiServer(apiServerUrl) {
    return setApiServer.call(this, apiServerUrl);
  }

  async afterSpecParsedAndValidated(spec, token = this._specLoadSeq) {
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
          (v: any) => v.url === this.defaultApiServerUrl,
        );
      }
    }
    if (!this.selectedServer) {
      if (this.resolvedSpec.servers) {
        this.selectedServer = this.resolvedSpec.servers[0];
      }
    }
    this.requestUpdate();

    while (!(await this.updateComplete));
    if (token !== this._specLoadSeq) {
      return; // a newer load took over while this one was rendering; it fires its own spec-loaded
    }
    const specLoadedEvent = new CustomEvent("spec-loaded", { detail: spec });
    this.dispatchEvent(specLoadedEvent);

    if (this.mockServer === "true") {
      this.enableMock();
    }
  }

  // Called by anchor tags created using markdown
  handleHref(e) {
    if (e.target.tagName.toLowerCase() === "a") {
      if (e.target.getAttribute("href").startsWith("#")) {
        const gotoEl = this.shadowRoot.getElementById(
          e.target.getAttribute("href").replace("#", ""),
        );
        if (gotoEl) {
          gotoEl.scrollIntoView({ behavior: "auto", block: "start" });
        }
      }
    }
  }
}
