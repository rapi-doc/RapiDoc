import { LitElement, html, css } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { guard } from "lit/directives/guard.js";
import { scheduleHighlight } from "~/utils/highlighter";
import ParamListStyles from "~/styles/param-list-styles";
import FlexStyles from "~/styles/flex-styles";
import InputStyles from "~/styles/input-styles";
import FontStyles from "~/styles/font-styles";
import BorderStyles from "~/styles/border-styles";
import TabStyles from "~/styles/tab-styles";
import MicrolighterStyles from "~/styles/microlighter-styles";
import CustomStyles from "~/styles/custom-styles";
import { constructFetchURL } from "~/utils/url-utils";
import { generateCurlCommand } from "~/utils/curl-utils";
import {
  constructFetchHeaders,
  buildUrlEncodedBody,
  buildMultipartFormData,
  serializeMultipartBody,
} from "~/utils/request-utils";
import { processFetchResponse } from "../utils/response-utils.js";
import { isStreamingResponse, readStreamText } from "../utils/stream-utils.js";
import {
  countStreamItems,
  formatElapsed,
  itemsLabel,
  networkErrorText,
} from "../utils/request-status.js";
import { inputParametersTemplate } from "~/templates/request-params-template";
import requestBodyTemplate from "~/templates/request-body-template";
import apiCallTemplate from "~/templates/api-response-template";
import { isExpandedStyle } from "~/utils/render-style";
import { fill, textsOf } from "~/utils/language";

@customElement("api-request")
export default class ApiRequest extends LitElement {
  @property({ type: Object }) config: any;
  /** Every text, in the page's language (utils/language.js) */
  @property({ attribute: false }) texts: any = textsOf();
  @property({ type: String, attribute: "server-url" }) serverUrl = "";
  @property({ type: Array }) servers: any = [];
  @property({ type: String }) method = "";
  @property({ type: String }) path = "";
  @property({ type: Array }) security: any = [];
  @property({ type: Array }) parameters: any = [];
  @property({ type: Object }) request_body: any;
  @property({ type: Array }) api_keys: any = [];
  @property({ type: Object }) parser: any;
  @property({ type: String }) accept = "";
  @property({ type: String }) callback = "";
  @property({ type: String }) webhook = "";
  @property({ type: String, attribute: "fill-request-fields-with-example" })
  fillRequestFieldsWithExample = "";
  @property({ type: String, attribute: "allow-try" }) allowTry = "true";
  // "dialog": the fields are documentation and TRY opens <rapi-doc>'s Try dialog (api-try-dialog.ts)
  @property({ type: String, attribute: "try-style" }) tryStyle = "inline";
  // The dialog's last response for this operation: { status, statusText, ms }
  @property({ type: Object }) lastTryResult: any = null;
  // Why Try is off for this operation (allow-try="disabled"): shown next to TRY DISABLED
  @property({ type: String, attribute: "try-disabled-reason" }) tryDisabledReason = "";
  @property({ type: String, attribute: "show-curl-before-try" }) showCurlBeforeTry = "false";
  @property({ type: String, attribute: "render-style" }) renderStyle = "view";
  @property({ type: String, attribute: "schema-style" }) schemaStyle = "tree";
  @property({ type: String, attribute: "active-schema-tab" }) activeSchemaTab = "schema";
  @property({
    type: Object,
    converter: {
      fromAttribute: (attr: string) => JSON.parse(attr),
      toAttribute: (prop: any) => JSON.stringify(prop),
    },
    attribute: "active-parameter-schema-tabs",
  })
  activeParameterSchemaTabs: any = {};
  @property({ type: Number, attribute: "schema-expand-level" }) schemaExpandLevel = 99999;
  @property({ type: String, attribute: "schema-description-expanded" }) schemaDescriptionExpanded =
    "false";
  @property({ type: String, attribute: "allow-schema-description-expand-toggle" })
  allowSchemaDescriptionExpandToggle = "false";
  @property({ type: String, attribute: "schema-hide-read-only" }) schemaHideReadOnly = "true";
  @property({ type: String, attribute: "schema-hide-write-only" }) schemaHideWriteOnly = "false";
  @property({ type: String, attribute: "fetch-credentials" }) fetchCredentials = "";
  // "true" when the host <rapi-doc>'s in-browser mock answers Try (from its config): a MOCK badge
  @property({ type: String, attribute: "mock-server" }) mockServer = "false";

  // Internal reactive state
  @state() responseMessage: any = "";
  @state() responseText = "";
  @state() responseHeaders: any = "";
  @state() responseStatus = "success";
  @state() responseUrl = "";
  @state() curlSyntax = "";
  @state() responseIsBlob = false;
  @state() responseBlobType = "";
  @state() responseBlobUrl = "";
  @state() respContentDisposition = "";
  @state() activeResponseTab = "response"; // allowed values: response, headers, curl
  @state() selectedRequestBodyType = "";
  @state() selectedRequestBodyExample = "";
  @state() fileInputKeys: any = {};
  @state() loading = false;
  // A streamed response (SSE, JSON Lines) is being read; its text grows in responseText
  @state() streaming = false;
  // Where the Try request is: idle → waiting → (streaming) → done | failed | stopped. The status line
  // and the response panel render from it; responseText only ever holds what the server sent.
  @state() requestPhase: "idle" | "waiting" | "streaming" | "done" | "failed" | "stopped" = "idle";
  // Milliseconds since the request was sent, updated while it is open (the status line's timer)
  @state() requestElapsedMs = 0;
  @state() requestTarget = "";
  @state() responseContentType = "";
  // For a stopped request: whether its response had started streaming
  @state() stoppedWhileStreaming = false;
  requestStartedAt = 0;
  requestTimer: any = null;
  // Bumped by every Try and by clearResponseData: a request whose number is no longer current (it was
  // cleared, or the focused view moved to another operation) writes nothing
  requestSeq = 0;
  // Try-bar buttons follow the fields: Fill Example shows only when a field has an example,
  // Clear is enabled only while a field holds a value
  @state() hasExampleToFill = false;
  @state() hasValueToClear = false;

  activeAbortController: any = null;

  constructor() {
    super();
    this.responseMessage = "";
    this.responseStatus = "success";
    this.responseHeaders = "";
    this.responseText = "";
    this.responseUrl = "";
    this.curlSyntax = "";
    this.responseIsBlob = false;
    this.responseBlobType = "";
    this.responseBlobUrl = "";
    this.respContentDisposition = "";
    this.activeResponseTab = "response";
    this.selectedRequestBodyType = "";
    this.selectedRequestBodyExample = "";
    this.activeParameterSchemaTabs = {};
    this.fileInputKeys = {};
    this.loading = false;
  }

  static get styles() {
    return [
      ParamListStyles,
      InputStyles,
      FontStyles,
      FlexStyles,
      BorderStyles,
      TabStyles,
      MicrolighterStyles,
      css`
        *,
        *:before,
        *:after {
          box-sizing: border-box;
        }
        :where(button, input[type='checkbox'], [tabindex='0']):focus-visible {
          box-shadow: var(--focus-shadow);
        }
        :where(input[type='text'], input[type='password'], select, textarea):focus-visible {
          border-color: var(--primary);
        }
        tag-input:focus-within {
          outline: 1px solid;
        }
        .top-gap {
          margin-top: 24px;
        }
        /* The first label under the Request heading belongs to it; no section gap */
        .request-panel > div > .top-gap:first-child,
        .request-panel > div > .request-body-container:first-child > .top-gap {
          margin-top: 4px;
        }

        .textarea {
          min-height: 220px;
          padding: 5px;
          resize: vertical;
          direction: ltr;
        }

        /* The Try status row: one line from TRY to the response (no layout shift). While a request is
           open a small spinner leads it, orange once the server is slow (SLOW_AFTER_MS). */
        .response-status-row {
          min-height: 32px;
          gap: 8px;
        }
        .response-status {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          flex-wrap: wrap;
        }
        .response-status-line {
          font-weight: bold;
          color: var(--muted-foreground);
          font-variant-numeric: tabular-nums;
        }
        .response-meta {
          font-weight: normal;
          color: var(--muted-foreground);
          font-variant-numeric: tabular-nums;
        }
        .response-spinner {
          flex: none;
          box-sizing: border-box;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 2px solid color-mix(in srgb, var(--blue) 25%, transparent);
          border-top-color: var(--blue);
          animation: response-spin 0.8s linear infinite;

          &.slow {
            border-color: color-mix(in srgb, var(--orange) 25%, transparent);
            border-top-color: var(--orange);
          }
        }
        @keyframes response-spin {
          to {
            transform: rotate(360deg);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .response-spinner {
            animation: none;
            border-color: var(--blue);
          }
          .response-spinner.slow {
            border-color: var(--orange);
          }
        }

        /* Next to the TRY DISABLED button: why Try is off for this operation (allow-try's terms) */
        .try-disabled-reason {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          flex: 0 1 auto;
          min-width: 0;
          max-width: 22rem;
          color: var(--muted-foreground);
          font-size: var(--font-size-small);
          line-height: 1.35;
          text-align: end;
        }
        .response-message {
          font-weight: bold;
          text-overflow: ellipsis;

          &.error {
            color: var(--destructive);
          }
          &.success {
            color: var(--blue);
          }
        }

        .file-input-container {
          align-items: flex-start;
          width: 100%;

          /* Each file input spans the full width; its remove button sits inside the box, at the right edge */
          & .input-set {
            position: relative;
            width: 100%;
            display: flex;
            align-items: center;

            &:first-child .file-input-remove-btn {
              display: none;
            }

            &:not(:first-child) input[type='file'] {
              padding-inline-end: 2.25em;
            }
          }

          /* Inset by the file input's border + padding, so it lines up with Choose File */
          & .file-input-add-btn {
            align-self: flex-start;
            margin-top: 4px;
            margin-bottom: 0;
            margin-inline: 0.45em 0;
            font-weight: 400;
          }
        }

        .file-input-remove-btn {
          position: absolute;
          top: 50%;
          inset-inline-end: 0.45em;
          transform: translateY(-50%);
          padding: 0 0.25em;
          font-size: 1.25em;
          line-height: 1;
          color: var(--destructive);
          border: none;
          border-radius: var(--radius);
          background: none;
          cursor: pointer;

          &:hover {
            background: color-mix(in srgb, var(--destructive) 15%, transparent);
          }

          &:focus-visible {
            outline: none;
            box-shadow: var(--focus-shadow);
          }
        }

        .v-tab-btn {
          font-size: var(--font-size-small);
          height: 24px;
          border: none;
          background: none;
          opacity: 0.3;
          cursor: pointer;
          padding: 4px 8px;

          &.active {
            font-weight: bold;
            background: var(--background);
            opacity: 1;
          }
        }

        @container (min-width: 768px) {
          .textarea {
            padding: 8px;
          }
        }

        /*
         * Try bar: server/auth summary on the left, actions on the right. The summary is a two-row
         * label/value list sized like a parameter label (name over type). The bar is its own container,
         * so it reflows by the width it has, not the viewport.
         */
        .try-bar {
          container-type: inline-size;
          margin: 16px 0;
          font-size: var(--font-size-small);
        }
        /* One wrapping row: the summary keeps at least 18rem and takes the free space; the actions sit
           on the right, and move under the summary (still on the right) when both do not fit */
        .try-layout {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.75em 1.5em;
        }
        .try-info {
          display: grid;
          grid-template-columns: max-content minmax(0, 1fr);
          gap: 0.25em 0.75em;
          margin: 0;
          line-height: 1.35;
          flex: 1 1 18rem;
          min-width: 0;

          & > dt {
            font-weight: 600;
            color: var(--foreground);
          }
          & > dd {
            margin: 0;
            min-width: 0;
            color: var(--muted-foreground);
            overflow-wrap: anywhere;
          }
        }
        .try-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: flex-end;
          gap: 0.5em;
          flex: 0 1 auto;
          max-width: 100%;
          margin-inline-start: auto;
        }
        /* try-style="dialog": the dialog's last response, a click reopens it */
        .try-last-result {
          border: 1px solid var(--border);
          border-radius: 999px;
          background: transparent;
          color: var(--muted-foreground);
          font-size: var(--font-size-small);
          padding: 0.3em 0.9em;
          cursor: pointer;

          &.success strong {
            color: var(--green);
          }
          &.error strong {
            color: var(--destructive);
          }
          &:hover {
            border-color: var(--primary);
          }
        }
        /* Very narrow: each label above its value */
        @container (max-width: 20rem) {
          .try-info {
            grid-template-columns: minmax(0, 1fr);
            gap: 0;

            & > dd + dt {
              margin-top: 0.5em;
            }
          }
        }
      `,
      CustomStyles,
    ];
  }

  /** `detail.source` of the try events: where the request was sent from */
  get trySource() {
    return "inline";
  }

  /** TRY in try-style="dialog": asks <rapi-doc> to open its Try dialog for this operation */
  openTryDialog() {
    this.dispatchEvent(
      new CustomEvent("try-dialog-open", {
        bubbles: true,
        composed: true,
        detail: {
          method: this.method,
          path: this.path,
          webhook: this.webhook === "true",
          parameters: this.parameters,
          requestBody: this.request_body,
          security: this.security,
          apiKeys: this.api_keys,
          servers: this.servers,
          serverUrl: this.serverUrl,
          accept: this.accept,
        },
      }),
    );
  }

  /** Shared schema & display configurations that affect both parameters and request body */
  get commonConfigDeps() {
    return [
      this.schemaStyle,
      this.schemaExpandLevel,
      this.schemaDescriptionExpanded,
      this.allowSchemaDescriptionExpandToggle,
      this.schemaHideReadOnly,
      this.schemaHideWriteOnly,
      this.fillRequestFieldsWithExample,
      this.renderStyle,
      this.allowTry,
      this.tryStyle,
      this.callback,
      this.webhook,
      this.texts,
    ];
  }

  /** Dependencies for query/path/header/cookie parameters */
  get parameterGuardDeps() {
    return [
      this.method,
      this.path,
      this.parameters,
      this.activeParameterSchemaTabs,
      ...this.commonConfigDeps,
    ];
  }

  /** Dependencies for the request body template */
  get requestBodyGuardDeps() {
    return [
      this.method,
      this.path,
      this.request_body,
      this.selectedRequestBodyType,
      this.selectedRequestBodyExample,
      this.activeSchemaTab,
      this.fileInputKeys,
      ...this.commonConfigDeps,
    ];
  }

  render() {
    return html`<div
      @input="${this.syncTryBarState}"
      @change="${this.syncTryBarState}"
      class="col regular-font request-panel ${
        isExpandedStyle(this.renderStyle) || this.callback === "true" ? "read-mode" : "view-mode"
      }"
    >
      ${
        this.callback === "true"
          ? html`<h6 class="rapidoc-heading label-heading tiny-title" part="section-request-title heading heading-6">${this.texts.callbackRequest}</h6>`
          : html`<h4 class="rapidoc-heading label-heading req-res-title" part="section-request-title heading heading-4">${this.texts.request}</h4>`
      }
      <div>
        ${guard(this.parameterGuardDeps, () => inputParametersTemplate.call(this, "path"))}
        ${guard(this.parameterGuardDeps, () => inputParametersTemplate.call(this, "query"))}
        ${guard(this.requestBodyGuardDeps, () => requestBodyTemplate.call(this))}
        ${guard(this.parameterGuardDeps, () => inputParametersTemplate.call(this, "header"))}
        ${guard(this.parameterGuardDeps, () => inputParametersTemplate.call(this, "cookie"))}
        ${this.allowTry === "false" ? "" : html`${apiCallTemplate.call(this)}`}
      </div>
    </div>`;
  }

  async updated(changedProperties) {
    // Another operation in the same element
    if (["method", "path", "request_body"].some((name) => changedProperties?.has(name))) {
      this.resetBodyFields();
    }
    if (this.showCurlBeforeTry === "true") {
      if (
        !changedProperties ||
        !changedProperties.has("curlSyntax") ||
        changedProperties.size > 1
      ) {
        this.applyCURLSyntax(this.shadowRoot);
      }
    }
    scheduleHighlight(this.getRootNode()?.host?.shadowRoot || this.shadowRoot);

    if (this.webhook === "true") {
      this.allowTry = "false";
    }
    // After the fields are in the DOM; deferred so the update is not requested mid-update
    queueMicrotask(() => this.syncTryBarState());
  }

  // This method is called before navigation change in focused mode
  async beforeNavigationFocusedMode() {}

  // Called by rapi-doc after navigating to a new endpoint in focused renderStyle.
  // In focused mode, the single <api-request> element instance is reused across operations.
  // We reset selectedRequestBodyType and selectedRequestBodyExample so stale MIME type/example selections
  // from a previous endpoint don't carry over to an endpoint that may not support them.
  // The first valid MIME type will be automatically selected by request-body-template during render.
  async afterNavigationFocusedMode() {
    this.selectedRequestBodyType = "";
    this.selectedRequestBodyExample = "";
    this.clearResponseData();
  }

  /**
   * Puts every field of the request body back to its starting text (`data-start`: the example, or
   * blank when examples are off). Called when this element gets another operation.
   *
   * Why: focused mode reuses one <api-request>, with the same inputs, for every operation. Lit
   * compares a new value with the last value *it* wrote, not with what is in the input. When two
   * operations start with the same text, Lit sees no change and leaves what the reader typed for the
   * previous operation, and Try would send it to this one.
   *
   * - The inputs are set here, not through the template, because the template can't: see above.
   * - Not `live()`: it compares with the input itself, but on every render of the body, so switching
   *   between the EXAMPLE and SCHEMA tabs would erase what the reader has typed.
   * - A file input is always set to "": that is how a chosen file is removed, and browsers throw on
   *   any other text.
   */
  resetBodyFields() {
    this.shadowRoot.querySelectorAll("[data-start], input[type='file']").forEach((el: any) => {
      const start = el.type === "file" ? "" : el.dataset.start;
      el.value = el.tagName === "TAG-INPUT" ? start.split("~|~").filter(Boolean) : start;
    });
  }

  // Request-Body Event Handlers
  async onSelectExample(e) {
    const requestPanelEl = this.getRequestPanel(e);
    this.selectedRequestBodyExample = e.target.value;
    await this.showSelectedExample();
    this.liveCURLSyntaxUpdate(requestPanelEl);
  }

  async onMimeTypeChange(e) {
    this.selectedRequestBodyType = e.target.value;
    this.selectedRequestBodyExample = "";
    await this.showSelectedExample();
  }

  // Puts the selected example in the body's editor. Set here because Lit skips a value it has already
  // written: with the same text in two examples, it would leave what the reader has typed since (more
  // in resetBodyFields).
  async showSelectedExample() {
    await this.updateComplete;
    const editorEl = this.shadowRoot.querySelector(".request-body-param-user-input");
    if (editorEl) editorEl.value = editorEl.dataset.example;
  }

  async onFillRequestData(e) {
    const requestPanelEl = e.target.closest(".request-panel");
    const requestPanelInputEls = [...requestPanelEl.querySelectorAll("input, tag-input, textarea")];
    requestPanelInputEls.forEach((el) => {
      if (el.dataset.example) {
        if (el.tagName.toUpperCase() === "TAG-INPUT") {
          el.value = el.dataset.example.split("~|~");
        } else {
          el.value = el.dataset.example;
        }
      }
    });
    this.syncTryBarState();
  }

  async onClearRequestData(e) {
    const requestPanelEl = e.target.closest(".request-panel");
    const requestPanelInputEls = [...requestPanelEl.querySelectorAll("input, tag-input, textarea")];
    requestPanelInputEls.forEach((el) => {
      el.value = "";
    });
    this.syncTryBarState();
  }

  // Reads the request fields (the same ones Fill Example and Clear act on) and updates the
  // try-bar flags; setting a flag to its current value schedules no render
  syncTryBarState() {
    const requestPanelEl = this.shadowRoot?.querySelector(".request-panel");
    const inputEls: any[] = requestPanelEl
      ? [...requestPanelEl.querySelectorAll("input, tag-input, textarea")]
      : [];
    this.hasExampleToFill = inputEls.some((el) => !!el.dataset.example);
    this.hasValueToClear = inputEls.some((el) =>
      Array.isArray(el.value) ? el.value.length > 0 : el.value !== "",
    );
  }

  buildFetchURL(requestPanelEl) {
    const pathParamEls = [...requestPanelEl.querySelectorAll("[data-ptype='path']")];
    const queryParamEls = [...requestPanelEl.querySelectorAll("[data-ptype='query']")];
    const queryParamObjTypeEls = [
      ...requestPanelEl.querySelectorAll("[data-ptype='query-object']"),
    ];

    const pathParams = {};
    pathParamEls.forEach((el) => {
      pathParams[el.dataset.pname] = el.value;
    });

    const queryParams = [];
    queryParamEls.forEach((el) => {
      const isArray = el.dataset.array !== "false";
      const style = el.dataset.paramSerializeStyle || "form";
      const explode =
        el.dataset.paramSerializeExplode !== undefined
          ? el.dataset.paramSerializeExplode === "true"
          : style === "form";
      const allowReserved = el.dataset.paramAllowReserved === "true";

      queryParams.push({
        name: el.dataset.pname,
        value: el.value,
        style,
        explode,
        allowReserved,
        isArray,
        itemType: el.dataset.itemType || "",
      });
    });

    queryParamObjTypeEls.forEach((el) => {
      const style = el.dataset.paramSerializeStyle || "form";
      const explode =
        el.dataset.paramSerializeExplode !== undefined
          ? el.dataset.paramSerializeExplode === "true"
          : style === "form";
      const allowReserved = el.dataset.paramAllowReserved === "true";

      queryParams.push({
        name: el.dataset.pname,
        value: el.value,
        style,
        explode,
        allowReserved,
        isObject: true,
      });
    });

    return constructFetchURL({
      serverUrl: this.serverUrl,
      path: this.path,
      pathParams,
      queryParams,
      apiKeys: this.api_keys,
    });
  }

  buildFetchHeaders(requestPanelEl) {
    const respEl = this.closest(
      ".expanded-req-resp-container, .req-resp-container",
    )?.getElementsByTagName("api-response")[0];
    const headerParamEls = [
      ...requestPanelEl.querySelectorAll("[data-ptype='header'], [data-ptype='header-object']"),
    ];
    const requestBodyContainerEl = requestPanelEl.querySelector(".request-body-container");
    const accept = respEl?.selectedMimeType || this.accept || "";
    const contentType = requestBodyContainerEl?.dataset?.selectedRequestBodyType || "";

    const headerParams = headerParamEls.map((el) => ({
      name: el.dataset.pname,
      value: el.value,
      explode: el.dataset.paramSerializeExplode === "true",
      isObject: el.dataset.ptype === "header-object",
    }));

    return constructFetchHeaders({
      accept,
      apiKeys: this.api_keys,
      headerParams,
      contentType,
    });
  }

  buildFetchBodyOptions(requestPanelEl) {
    const requestBodyContainerEl = requestPanelEl.querySelector(".request-body-container");
    const fetchOptions: any = {
      method: this.method.toUpperCase(),
    };
    if (requestBodyContainerEl) {
      const requestBodyType = requestBodyContainerEl.dataset.selectedRequestBodyType || "";
      if (requestBodyType.includes("form-urlencoded")) {
        const formUrlDynamicTextAreaEl = requestPanelEl.querySelector(
          "[data-ptype='dynamic-form']",
        );
        if (formUrlDynamicTextAreaEl) {
          fetchOptions.body = buildUrlEncodedBody([], formUrlDynamicTextAreaEl.value);
        } else {
          const formUrlEls = [...requestPanelEl.querySelectorAll("[data-ptype='form-urlencode']")];
          const fields = formUrlEls
            .filter((v: any) => v.type !== "file")
            .map((el: any) => ({
              name: el.dataset.pname,
              value: el.value,
              isArray: el.dataset.array !== "false",
              isObject: el.dataset.object === "true",
              style: el.dataset.paramSerializeStyle,
              explode:
                el.dataset.paramSerializeExplode === undefined
                  ? undefined
                  : el.dataset.paramSerializeExplode === "true",
            }));
          fetchOptions.body = buildUrlEncodedBody(fields);
        }
      } else if (requestBodyType.includes("form-data")) {
        const formDataEls = [...requestPanelEl.querySelectorAll("[data-ptype='form-data']")];
        const fields = formDataEls.map((el: any) => ({
          name: el.dataset.pname,
          value: el.value,
          file: el.type === "file" ? el.files?.[0] : undefined,
          isArray: el.dataset.array !== "false",
        }));
        fetchOptions.body = buildMultipartFormData(fields);
        // Content-Type of the parts that need one (application/json for objects, or the spec's encoding)
        const partContentTypes = Object.fromEntries(
          formDataEls
            .filter((el: any) => el.dataset.contentType)
            .map((el: any) => [el.dataset.pname, el.dataset.contentType]),
        );
        if (Object.keys(partContentTypes).length > 0) {
          fetchOptions.partContentTypes = partContentTypes;
        }
      } else if (
        /^audio\/|^image\/|^video\/|^font\/|tar$|zip$|7z$|rtf$|msword$|excel$|\/pdf$|\/octet-stream$/.test(
          requestBodyType,
        )
      ) {
        const bodyParamFileEl: any = requestPanelEl.querySelector(".request-body-param-file");
        if (bodyParamFileEl?.files[0]) {
          fetchOptions.body = bodyParamFileEl.files[0];
        }
      } else if (
        requestBodyType.includes("json") ||
        requestBodyType.includes("xml") ||
        requestBodyType.includes("text")
      ) {
        const exampleTextAreaEl: any = requestPanelEl.querySelector(
          ".request-body-param-user-input",
        );
        if (exampleTextAreaEl?.value) {
          fetchOptions.body = exampleTextAreaEl.value;
        }
      }
    }

    return fetchOptions;
  }

  async onTryClick(e) {
    const tryBtnEl = e?.target;
    const requestPanelEl = tryBtnEl
      ? this.getRequestPanel(e)
      : this.shadowRoot.querySelector(".request-panel");
    const fetchUrl = this.buildFetchURL(requestPanelEl);
    const fetchOptions = this.buildFetchBodyOptions(requestPanelEl);
    const reqHeaders = this.buildFetchHeaders(requestPanelEl);
    this.responseUrl = "";
    this.responseHeaders = [];
    this.curlSyntax = this.generateCURLSyntax(fetchUrl, reqHeaders, fetchOptions, requestPanelEl);
    this.responseStatus = "success";
    this.responseIsBlob = false;

    this.respContentDisposition = "";
    if (this.responseBlobUrl) {
      URL.revokeObjectURL(this.responseBlobUrl);
      this.responseBlobUrl = "";
    }
    if (this.fetchCredentials) {
      fetchOptions.credentials = this.fetchCredentials;
    }
    const controller = new AbortController();
    this.activeAbortController = controller;
    const { signal } = controller;
    fetchOptions.headers = reqHeaders;
    const tempRequest = { url: fetchUrl, ...fetchOptions };
    this.dispatchEvent(
      new CustomEvent("before-try", {
        bubbles: true,
        composed: true,
        detail: {
          request: tempRequest,
          controller,
          source: this.trySource,
        },
      }),
    );
    const updatedFetchOptions = {
      method: tempRequest.method,
      headers: tempRequest.headers,
      credentials: tempRequest.credentials,
      body: tempRequest.body,
    };
    // FormData can't give a text part a Content-Type, so such bodies are serialized here
    if (tempRequest.body instanceof FormData && tempRequest.partContentTypes) {
      const multipart = serializeMultipartBody(tempRequest.body, tempRequest.partContentTypes);
      const headers = new Headers(tempRequest.headers);
      headers.set("Content-Type", multipart.contentType);
      updatedFetchOptions.headers = headers;
      updatedFetchOptions.body = multipart.body;
    }
    let fetchRequest;
    let fetchResponse;
    let responseClone;
    const seq = ++this.requestSeq;
    const stale = () => seq !== this.requestSeq;
    try {
      this.loading = true;
      this.responseText = "";
      this.responseHeaders = "";
      this.responseMessage = "";
      this.responseContentType = "";
      this.stoppedWhileStreaming = false;
      this.requestTarget = tempRequest.url;
      this.startRequestTimer();
      this.requestPhase = "waiting";
      fetchRequest = new Request(tempRequest.url, updatedFetchOptions);
      const startTime = this.requestStartedAt;
      fetchResponse = await fetch(fetchRequest, { signal });
      if (stale()) return;
      const endTime = performance.now();
      responseClone = fetchResponse.clone(); // create a response clone to allow reading response body again (response.json, response.text etc)
      // One line, so the status row keeps its height from TRY to the response
      this.responseMessage = html`${fetchResponse.statusText ? `${fetchResponse.statusText}:${fetchResponse.status}` : fetchResponse.status}
        <span class="response-meta">· ${fill(this.texts.took, { time: formatElapsed(endTime - startTime) })}</span>`;
      this.responseUrl = fetchResponse.url;
      const respHeadersObj = {};
      fetchResponse.headers.forEach((hdrVal, hdr) => {
        respHeadersObj[hdr] = hdrVal;
        this.responseHeaders = `${this.responseHeaders}${hdr}: ${hdrVal}\n`;
      });

      // OpenAPI 3.2 streams: show the body as it arrives instead of waiting for its end
      let processed;
      this.responseContentType = fetchResponse.headers.get("content-type") || "";
      if (isStreamingResponse(this.responseContentType) && fetchResponse.body) {
        this.streaming = true;
        this.requestPhase = "streaming";
        this.responseText = "";
        const streamedText = await readStreamText(fetchResponse, (textSoFar) => {
          if (!stale()) this.responseText = textSoFar;
        });
        if (stale()) return;
        // A stream's status: its whole time and how many items came, not the time to its first byte
        this.responseMessage = html`${fetchResponse.statusText ? `${fetchResponse.statusText}:${fetchResponse.status}` : fetchResponse.status}
          <span class="response-meta"
            >· ${fill(this.texts.itemsInTime, {
              items: itemsLabel(
                countStreamItems(streamedText, this.responseContentType),
                this.responseContentType,
                this.texts,
              ),
              time: formatElapsed(performance.now() - startTime),
            })}</span
          >`;
        processed = {
          responseText: streamedText,
          respText: streamedText,
          responseIsBlob: false,
          responseBlobType: "",
          responseBlobUrl: "",
          respContentDisposition: "",
        };
      } else {
        processed = await processFetchResponse(fetchResponse);
      }
      if (stale()) {
        if (processed.responseBlobUrl) URL.revokeObjectURL(processed.responseBlobUrl);
        return;
      }
      this.responseText = processed.responseText;
      this.responseIsBlob = processed.responseIsBlob;
      this.responseBlobType = processed.responseBlobType;
      this.responseBlobUrl = processed.responseBlobUrl;
      this.respContentDisposition = processed.respContentDisposition;
      this.requestPhase = "done";

      this.dispatchEvent(
        new CustomEvent("after-try", {
          bubbles: true,
          composed: true,
          detail: {
            request: fetchRequest,
            response: responseClone,
            responseHeaders: respHeadersObj,
            responseBody: processed.respJson || processed.respText || processed.respBlob,
            responseStatus: responseClone.ok,
            source: this.trySource,
          },
        }),
      );
    } catch (err) {
      if (err.name === "AbortError") {
        this.dispatchEvent(
          new CustomEvent("request-aborted", {
            bubbles: true,
            composed: true,
            detail: {
              err,
              request: fetchRequest,
              source: this.trySource,
            },
          }),
        );
        if (stale()) return;
        // Stopped by the reader (STOP / CANCEL) or a before-try listener: a stream keeps what it sent
        this.stoppedWhileStreaming = this.streaming;
        this.requestPhase = "stopped";
      } else {
        this.dispatchEvent(
          new CustomEvent("after-try", {
            bubbles: true,
            composed: true,
            detail: {
              err,
              request: fetchRequest,
              source: this.trySource,
            },
          }),
        );
        if (stale()) return;
        this.responseStatus = "error";
        this.responseMessage = fetchResponse
          ? `${err.message}` // the response came, reading its body failed
          : networkErrorText(tempRequest.url, tempRequest.method, this.texts);
        this.requestPhase = "failed";
      }
    } finally {
      if (!stale()) {
        this.stopRequestTimer();
        this.loading = false;
        this.streaming = false;
        this.activeAbortController = null;
      }
    }
  }

  liveCURLSyntaxUpdate(requestPanelEl) {
    this.applyCURLSyntax(requestPanelEl);
  }

  onGenerateCURLClick(e) {
    const requestPanelEl = this.getRequestPanel(e);
    this.applyCURLSyntax(requestPanelEl);
  }

  getRequestPanel(e) {
    return e.target.closest(".request-panel");
  }

  applyCURLSyntax(requestPanelEl) {
    const fetchUrl = this.buildFetchURL(requestPanelEl);
    const fetchOptions = this.buildFetchBodyOptions(requestPanelEl);
    const fetchHeaders = this.buildFetchHeaders(requestPanelEl);

    const newCurlSyntax = this.generateCURLSyntax(
      fetchUrl,
      fetchHeaders,
      fetchOptions,
      requestPanelEl,
    );
    if (this.curlSyntax !== newCurlSyntax) {
      this.curlSyntax = newCurlSyntax;
    }
  }

  generateCURLSyntax(fetchUrl, fetchHeaders, fetchOptions, requestPanelEl) {
    const requestBodyContainerEl = requestPanelEl?.querySelector(".request-body-container");
    const requestBodyType = requestBodyContainerEl?.dataset?.selectedRequestBodyType || "";
    let body = fetchOptions?.body;

    if (!body && requestBodyContainerEl) {
      const exampleTextAreaEl: any = requestPanelEl.querySelector(".request-body-param-user-input");
      if (exampleTextAreaEl?.value) {
        body = exampleTextAreaEl.value;
      }
    }

    return generateCurlCommand({
      method: this.method,
      url: fetchUrl,
      headers: fetchHeaders,
      body,
      contentType: requestBodyType,
      partContentTypes: fetchOptions?.partContentTypes,
    });
  }

  onAddFileInput(fieldName) {
    const currentKeys = this.fileInputKeys[fieldName] ?? [0];
    const nextKey = currentKeys.length > 0 ? Math.max(...currentKeys) + 1 : 0;
    this.fileInputKeys = {
      ...this.fileInputKeys,
      [fieldName]: [...currentKeys, nextKey],
    };
  }

  onRemoveFileInput(fieldName, keyToRemove) {
    const currentKeys = this.fileInputKeys[fieldName] ?? [0];
    this.fileInputKeys = {
      ...this.fileInputKeys,
      [fieldName]: currentKeys.filter((k) => k !== keyToRemove),
    };
  }

  clearResponseData() {
    // An open request is cancelled and can no longer write here (requestSeq)
    this.requestSeq++;
    this.activeAbortController?.abort();
    this.activeAbortController = null;
    this.stopRequestTimer();
    this.loading = false;
    this.streaming = false;
    this.requestPhase = "idle";
    this.requestElapsedMs = 0;
    this.responseContentType = "";
    this.responseUrl = "";
    this.responseHeaders = "";
    this.responseText = "";
    this.responseStatus = "success";
    this.responseMessage = "";
    this.responseIsBlob = false;
    this.responseBlobType = "";
    this.respContentDisposition = "";
    this.fileInputKeys = {};
    if (this.responseBlobUrl) {
      URL.revokeObjectURL(this.responseBlobUrl);
      this.responseBlobUrl = "";
    }
  }

  willUpdate(changedProperties) {
    super.willUpdate?.(changedProperties);
    // Sync configuration options passed down from parent <rapi-doc>
    if (this.config && changedProperties.has("config")) {
      if (this.config.renderStyle) this.renderStyle = this.config.renderStyle;
      if (this.config.schemaStyle) this.schemaStyle = this.config.schemaStyle;
      if (this.config.schemaExpandLevel !== undefined)
        this.schemaExpandLevel = this.config.schemaExpandLevel;
      if (this.config.schemaDescriptionExpanded !== undefined)
        this.schemaDescriptionExpanded = this.config.schemaDescriptionExpanded;
      if (this.config.allowSchemaDescriptionExpandToggle !== undefined)
        this.allowSchemaDescriptionExpandToggle = this.config.allowSchemaDescriptionExpandToggle;
      // In incoming requests, readOnly fields are hidden by default ('true') unless configured to 'never'.
      // For incoming webhooks, the direction is inverted (the external caller sends the payload), so readOnly fields are shown ('false').
      if (this.config.schemaHideReadOnly !== undefined)
        this.schemaHideReadOnly =
          this.config.schemaHideReadOnly === "never"
            ? "false"
            : this.webhook === "true"
              ? "false"
              : "true";
      // In incoming requests, writeOnly fields are shown by default ('false').
      // For webhooks, writeOnly fields are hidden ('true') unless configured to 'never'.
      if (this.config.schemaHideWriteOnly !== undefined)
        this.schemaHideWriteOnly =
          this.config.schemaHideWriteOnly === "never"
            ? "false"
            : this.webhook === "true"
              ? "true"
              : "false";
      if (this.config.fillRequestFieldsWithExample !== undefined)
        this.fillRequestFieldsWithExample = this.config.fillRequestFieldsWithExample;
      // The template's allow-try is per operation (try-filter.js); the element-wide value only
      // applies to a request rendered without one
      if (this.config.allowTry !== undefined && !this.hasAttribute("allow-try"))
        this.allowTry = this.config.allowTry === "false" ? "false" : "true";
      if (this.config.tryStyle !== undefined) this.tryStyle = this.config.tryStyle;
      if (this.config.showCurlBeforeTry !== undefined)
        this.showCurlBeforeTry = this.config.showCurlBeforeTry;
      if (this.config.fetchCredentials !== undefined)
        this.fetchCredentials = this.config.fetchCredentials;
      if (this.config.mockServer !== undefined) this.mockServer = this.config.mockServer;
      if (this.config.defaultSchemaTab) this.activeSchemaTab = this.config.defaultSchemaTab;
    }
  }

  /** CANCEL (waiting) / STOP (streaming): aborts the open request; a stream keeps the text so far */
  onStopRequestClick() {
    this.activeAbortController?.abort();
  }

  /** Starts the status line's timer: requestElapsedMs four times a second while the request is open */
  startRequestTimer() {
    this.stopRequestTimer();
    this.requestStartedAt = performance.now();
    this.requestElapsedMs = 0;
    this.requestTimer = setInterval(() => {
      this.requestElapsedMs = performance.now() - this.requestStartedAt;
    }, 250);
  }

  stopRequestTimer() {
    if (this.requestTimer) {
      clearInterval(this.requestTimer);
      this.requestTimer = null;
    }
    if (this.requestStartedAt) this.requestElapsedMs = performance.now() - this.requestStartedAt;
  }

  disconnectedCallback() {
    this.stopRequestTimer();
    this.curlSyntax = "";
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    // Cleanup ObjectURL for the blob data if this component created one
    if (this.responseBlobUrl) {
      URL.revokeObjectURL(this.responseBlobUrl);
      this.responseBlobUrl = "";
    }
    super.disconnectedCallback();
  }
}
