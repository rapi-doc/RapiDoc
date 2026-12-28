import { html, css, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { ifDefined } from "lit/directives/if-defined.js";
import ApiRequest from "~/components/api-request";
import { constructFetchURL } from "~/utils/url-utils";
import { generateCurlCommand } from "~/utils/curl-utils";
import {
  serializeHeaderValue,
  buildUrlEncodedBody,
  buildMultipartFormData,
} from "~/utils/request-utils";
import { copyToClipboard, downloadResource, viewResource } from "~/utils/common-utils";
import { requestStatusText } from "~/utils/request-status";
import { exampleLabel } from "~/utils/schema-utils";
import { fill, fillHtml } from "~/utils/language";
import {
  addEnumValues,
  automaticHeaders,
  checkJsonBody,
  createDraft,
  editRow,
  filterEnumOptions,
  formatJsonBody,
  hasValue,
  maskSecret,
  missingRequired,
  rowsToSend,
  splitPastedValues,
  withTrailingBlank,
  schemeTypeLabel,
  isSendable,
} from "~/utils/try-draft";

/** Chosen values shown in a closed picker; the rest fold into "+N" */
const PICKER_CHIPS_SHOWN = 3;

type RowList = "query" | "headers" | "form";

/**
 * The Try dialog of try-style="dialog": one operation's request as one scrolling form (Auth, Query,
 * Headers, Body), with the response beside it. <rapi-doc> renders one and opens it with openFor().
 *
 * It is an <api-request>: sending, streaming, Stop, the before-try / after-try / request-aborted events,
 * the mock server and fetch-credentials are the inline console's. Only where the request comes from
 * differs: the draft (utils/try-draft.js) instead of the inline fields.
 *
 * @fires try-dialog-close - When the dialog closes: `detail.key` (method and path), `detail.draft` (the
 * request as left), `detail.result` (the last response's status and time, or null).
 */
@customElement("api-try-dialog")
export default class ApiTryDialog extends ApiRequest {
  @property({ type: Object }) responses: any = {};
  @property({ type: String }) summary = "";
  @property({ type: Array }) securitySchemes: any[] = [];
  @property({ type: Array }) serverOptions: string[] = [];
  @state() draft: any = null;
  @state() openSections: Record<string, boolean> = {
    auth: true,
    query: true,
    headers: true,
    body: true,
  };
  @state() pickerRow = "";
  @state() pickerFilter = "";
  @state() pickerActive = 0;
  @state() missing: string[] = [];
  @state() respHeadersOpen = false;
  // the cURL of the request last sent, which the response pane keeps under "Request sent"
  @state() sentCurl = "";
  @state() sentCurlOpen = false;
  @state() copied = false;
  @state() lastHttp: { status: number; statusText: string } | null = null;
  opKey = "";

  constructor() {
    super();
    this.addEventListener("after-try", (e: any) => {
      const resp = e.detail?.response;
      this.lastHttp = resp ? { status: resp.status, statusText: resp.statusText } : null;
    });
  }

  get trySource() {
    return "dialog";
  }

  // The inline console's field-reading hooks: the dialog has no inline fields
  syncTryBarState() {}
  applyCURLSyntax() {}

  static get styles() {
    return [
      ...super.styles,
      css`
        dialog.try-dialog {
          width: min(1240px, 94vw);
          height: min(836px, 92vh);
          max-width: none;
          max-height: none;
          padding: 0;
          border: 1px solid var(--border);
          border-radius: min(var(--radius), 0.625rem);
          background: var(--card);
          color: var(--card-foreground);
          box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
          overflow: hidden;
        }
        dialog.try-dialog[open] {
          display: flex;
          flex-direction: column;
          container-type: inline-size;
        }
        dialog.try-dialog::backdrop {
          background: rgba(0, 0, 0, 0.5);
        }
        .td-header {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          padding: 12px 14px;
          border-bottom: 1px solid var(--border);
        }
        .td-url {
          flex: 1 1 520px;
          min-width: 0;
          display: flex;
          align-items: stretch;
          height: 2.75em;
          border: 1px solid var(--input);
          border-radius: var(--radius);
          background: var(--input-background);
          overflow: hidden;
          font-size: var(--font-size-small);
        }
        .td-method {
          display: flex;
          align-items: center;
          padding: 0 12px;
          font-family: var(--font-mono);
          font-weight: 700;
          color: var(--method-badge-fg);
          background: var(--method-default);
          text-transform: uppercase;
        }
        .td-method.get { background: var(--method-get); }
        .td-method.post { background: var(--method-post); }
        .td-method.put { background: var(--method-put); }
        .td-method.patch { background: var(--method-patch); }
        .td-method.delete { background: var(--method-delete); }
        .td-method.head { background: var(--method-head); }
        .td-method.options { background: var(--method-options); }
        .td-method.trace { background: var(--method-trace); }
        .td-method.query { background: var(--method-query); }
        .td-server {
          border: none;
          background: transparent;
          color: var(--muted-foreground);
          font-family: var(--font-mono);
          font-size: var(--font-size-small);
          padding-block: 0;
          padding-inline: 10px 4px;
          max-width: 40%;
          align-self: center;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        select.td-server {
          align-self: stretch;
          height: auto;
          border-radius: 0;
        }
        .td-path {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 1px;
          font-family: var(--font-mono);
          color: var(--foreground);
          white-space: nowrap;
          overflow-x: auto;
          padding-inline-end: 8px;
        }
        input.td-path-param {
          font-family: var(--font-mono);
          font-size: var(--font-size-small);
          padding: 2px 6px;
          height: auto;
          min-height: 0;
          border-radius: calc(var(--radius) * 0.75);
          border: 1px solid color-mix(in srgb, var(--primary) 45%, transparent);
          background: color-mix(in srgb, var(--primary) 8%, transparent);
          color: var(--foreground);
        }
        input.td-path-param.missing,
        input.td-cell.missing {
          border-color: var(--destructive);
          background: color-mix(in srgb, var(--destructive) 10%, transparent);
        }
        .td-icon-btn {
          border: none;
          border-inline-start: 1px solid var(--border);
          background: transparent;
          color: var(--muted-foreground);
          padding: 0 12px;
          cursor: pointer;
          font-size: var(--font-size-small);
        }
        .td-icon-btn:hover {
          color: var(--primary);
        }
        .td-close {
          width: 2.5em;
          height: 2.5em;
          border: none;
          background: transparent;
          color: var(--muted-foreground);
          border-radius: var(--radius);
          cursor: pointer;
          font-size: 1.25rem;
          line-height: 1;
        }
        .td-close:hover {
          background: var(--muted);
          color: var(--foreground);
        }
        .td-main {
          flex: 1;
          min-height: 0;
          display: flex;
        }
        .td-request {
          flex: 1.15 1 0;
          min-width: 0;
          max-height: 100%;
          overflow: auto;
          border-inline-end: 1px solid var(--border);
        }
        .td-response {
          flex: 1 1 0;
          min-width: 0;
          max-height: 100%;
          overflow: auto;
          display: flex;
          flex-direction: column;
          background: color-mix(in srgb, var(--muted) 40%, transparent);
        }
        .td-section {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
          min-height: 2.75em;
          padding: 0 16px;
          border: none;
          border-bottom: 1px solid var(--border);
          background: color-mix(in srgb, var(--muted) 55%, transparent);
          color: var(--foreground);
          font: 600 var(--font-size-regular) var(--font-sans);
          text-align: start;
          cursor: pointer;
        }
        .td-section:hover {
          background: var(--muted);
        }
        .td-section .td-summary {
          margin-inline-start: auto;
          font-weight: 400;
          font-size: var(--font-size-small);
          color: var(--muted-foreground);
        }
        .td-section-tools {
          display: flex;
          align-items: center;
          gap: 6px;
          padding-block: 0;
          padding-inline: 0 16px;
          border-bottom: 1px solid var(--border);
          background: color-mix(in srgb, var(--muted) 55%, transparent);
        }
        .td-section-tools .td-section {
          flex: 1;
          border-bottom: none;
          background: transparent;
        }
        /* expand/collapse: a chevron that turns on its own centre, right of the summary */
        .td-chev {
          flex: none;
          width: 16px;
          height: 16px;
          margin-inline-start: 4px;
          color: var(--muted-foreground);
          transform: rotate(-90deg);
          transform-origin: 50% 50%;
          transition: transform 0.15s ease;
        }
        .td-chev path {
          fill: none;
          stroke: currentColor;
          stroke-width: 1.75;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .td-chev.open {
          transform: none;
        }
        .td-section:hover .td-chev {
          color: var(--foreground);
        }
        .td-row {
          display: grid;
          grid-template-columns: 30px minmax(0, 190px) minmax(0, 1fr);
          align-items: center;
          min-height: 2.75em;
          padding: 0 16px;
          border-bottom: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
          font-size: var(--font-size-small);
        }
        .td-row.auto {
          background: color-mix(in srgb, var(--muted) 30%, transparent);
          color: var(--muted-foreground);
        }
        /* whether a row is sent: a check mark, green when sent, muted when not */
        .td-check {
          justify-self: start;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 18px;
          height: 18px;
          margin: 0;
          padding: 0;
          border: 1.5px solid color-mix(in srgb, var(--muted-foreground) 60%, transparent);
          border-radius: 4px;
          background: transparent;
          color: var(--muted-foreground);
          cursor: pointer;
        }
        .td-check svg {
          width: 14px;
          height: 14px;
          opacity: 0.35;
        }
        .td-check path {
          fill: none;
          stroke: currentColor;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .td-check:hover:not(:disabled) {
          border-color: var(--foreground);
        }
        .td-check:focus-visible {
          outline: 2px solid var(--ring);
          outline-offset: 2px;
        }
        .td-check[aria-checked="true"] {
          border-color: var(--green);
          background: color-mix(in srgb, var(--green) 16%, transparent);
          color: var(--green);
        }
        .td-check[aria-checked="true"] svg {
          opacity: 1;
        }
        .td-check:disabled {
          cursor: default;
        }
        .td-check:disabled[aria-checked="false"] {
          opacity: 0.45;
        }
        .td-req {
          color: var(--destructive);
          font-weight: 700;
        }
        .td-auto-tag {
          justify-self: center;
          font-size: var(--font-size-xs);
          font-weight: 700;
          letter-spacing: 0.04em;
          color: var(--muted-foreground);
        }
        .td-name {
          padding-block: 0;
          padding-inline: 0 10px;
          font-family: var(--font-mono);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .td-name small {
          display: block;
          font-family: var(--font-sans);
          font-size: var(--font-size-xs);
          color: var(--muted-foreground);
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .td-row.deprecated .td-name {
          text-decoration: line-through;
        }
        input.td-cell {
          width: 100%;
          min-width: 0;
          height: 2.75em;
          border: 1px solid transparent;
          border-radius: 0;
          background: transparent;
          font-family: var(--font-mono);
          font-size: var(--font-size-small);
          color: var(--foreground);
          padding: 0 10px;
          box-shadow: none;
        }
        input.td-cell:focus {
          outline: 2px solid var(--ring);
          outline-offset: -2px;
          background: var(--input-background);
        }
        .td-auto-value {
          padding: 0 10px;
          font-family: var(--font-mono);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .td-auto-value small {
          font-family: var(--font-sans);
          font-size: var(--font-size-xs);
        }
        .td-chips {
          position: relative;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          padding-block: 6px;
          padding-inline: 10px 8px;
        }
        .td-chip {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          min-height: 1.9em;
          padding: 0 10px;
          border-radius: 999px;
          border: 1px solid var(--border);
          background: var(--card);
          color: var(--foreground);
          font-family: var(--font-mono);
          font-size: var(--font-size-xs);
          cursor: pointer;
        }
        .td-chip[aria-pressed="true"],
        .td-chip.chosen {
          border-color: var(--primary);
          background: color-mix(in srgb, var(--primary) 12%, transparent);
        }
        .td-chip.chosen {
          padding-inline-end: 2px;
          cursor: default;
        }
        .td-chip.unknown {
          border-style: dashed;
          border-color: var(--orange);
          background: color-mix(in srgb, var(--orange) 10%, transparent);
        }
        .td-chip-x {
          border: none;
          background: transparent;
          color: inherit;
          cursor: pointer;
          width: 1.6em;
          height: 1.6em;
          border-radius: 999px;
          font-size: var(--font-size-small);
        }
        .td-chip-x:hover {
          background: var(--muted);
        }
        input.td-filter {
          flex: 1 1 110px;
          min-width: 110px;
          height: 1.9em;
          border: none;
          background: transparent;
          font-family: var(--font-mono);
          font-size: var(--font-size-xs);
          color: var(--foreground);
          padding: 0 4px;
          box-shadow: none;
        }
        input.td-filter:focus {
          outline: none;
        }
        .td-list {
          position: absolute;
          top: calc(100% + 2px);
          inset-inline-start: 6px;
          inset-inline-end: 6px;
          z-index: 5;
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
          overflow: hidden;
        }
        .td-list-head {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 12px;
          border-bottom: 1px solid var(--border);
          font-size: var(--font-size-xs);
          color: var(--muted-foreground);
        }
        .td-list-head span {
          flex: 1;
        }
        .td-link {
          border: none;
          background: none;
          color: var(--primary);
          cursor: pointer;
          font-size: var(--font-size-xs);
          padding: 2px 4px;
        }
        .td-list ul {
          list-style: none;
          margin: 0;
          padding: 4px 0;
          max-height: 260px;
          overflow: auto;
        }
        .td-list li {
          display: grid;
          grid-template-columns: 20px minmax(0, max-content) minmax(0, 1fr);
          gap: 8px;
          align-items: center;
          padding: 6px 12px;
          cursor: pointer;
          font-size: var(--font-size-xs);
        }
        .td-list li.active {
          background: color-mix(in srgb, var(--primary) 12%, transparent);
        }
        .td-list li .td-opt-value {
          font-family: var(--font-mono);
          color: var(--foreground);
        }
        .td-list li .td-opt-desc {
          color: var(--muted-foreground);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .td-list li.td-unknown {
          display: block;
          color: var(--orange);
        }
        .td-list-hint {
          margin: 0;
          padding: 5px 12px;
          border-top: 1px solid var(--border);
          font-size: var(--font-size-xs);
          color: var(--muted-foreground);
        }
        /* auth: one row per way to authenticate, None first */
        .td-auth-row {
          display: flex;
          align-items: center;
          min-height: 2.75em;
          padding-block: 0;
          padding-inline: 0 16px;
          border-bottom: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
        }
        .td-auth-pick {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 12px;
          align-self: stretch;
          padding-block: 0;
          padding-inline: 16px 0;
          border: none;
          background: transparent;
          color: var(--foreground);
          font: inherit;
          font-size: var(--font-size-small);
          text-align: start;
          cursor: pointer;
        }
        .td-auth-pick:focus-visible {
          outline: 2px solid var(--ring);
          outline-offset: -2px;
        }
        .td-radio {
          flex: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          border: 1.5px solid var(--muted-foreground);
        }
        .td-auth-pick[aria-checked="true"] .td-radio {
          border-color: var(--primary);
          background: radial-gradient(circle, var(--primary) 0 3.5px, transparent 4px);
        }
        .td-auth-pick[aria-checked="true"] .td-auth-name {
          font-weight: 600;
        }
        .td-auth-type {
          color: var(--muted-foreground);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .td-auth-state {
          margin-inline-start: auto;
          padding-inline-start: 8px;
          font-size: var(--font-size-xs);
          color: var(--muted-foreground);
          white-space: nowrap;
        }
        .td-auth-state.set {
          color: var(--green);
        }
        .td-auth-setup {
          flex: none;
          margin-inline-start: 8px;
          padding: 4px 8px;
          border: 1px solid transparent;
          border-radius: var(--radius);
          background: transparent;
          color: var(--muted-foreground);
          font-size: var(--font-size-xs);
          cursor: pointer;
        }
        .td-auth-setup:hover {
          border-color: var(--border);
          color: var(--foreground);
        }
        .td-auth-note {
          margin: 0;
          padding: 8px 16px;
          border-bottom: 1px solid var(--border);
          font-size: var(--font-size-small);
          color: var(--muted-foreground);
        }
        .td-note {
          margin: 0;
          font-size: var(--font-size-small);
          color: var(--muted-foreground);
        }
        .td-body-text {
          display: block;
          width: 100%;
          min-height: 220px;
          height: 280px;
          resize: vertical;
          border: none;
          border-radius: 0;
          padding: 12px 16px;
          font-family: var(--font-mono);
          font-size: var(--font-size-small);
          line-height: 1.55;
          background: transparent;
          color: var(--foreground);
          box-shadow: none;
        }
        .td-body-text:focus {
          outline: 2px solid var(--ring);
          outline-offset: -2px;
        }
        .td-json {
          margin: 0;
          padding: 6px 16px 12px;
          font-size: var(--font-size-xs);
        }
        .td-json.ok {
          color: var(--green);
        }
        .td-json.bad {
          color: var(--destructive);
        }
        .td-pane {
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding: 16px 18px;
        }
        .td-label {
          margin: 0 0 6px;
          font-size: var(--font-size-xs);
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--muted-foreground);
        }
        .td-pre {
          margin: 0;
          padding: 12px;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: var(--code-bg);
          font-family: var(--font-mono);
          font-size: var(--font-size-small);
          line-height: 1.55;
          white-space: pre-wrap;
          word-break: break-all;
          overflow: auto;
        }
        .td-codes {
          display: grid;
          grid-template-columns: max-content minmax(0, 1fr);
          gap: 4px 12px;
          margin: 0;
          font-size: var(--font-size-small);
        }
        .td-codes dt {
          font-family: var(--font-mono);
          font-weight: 700;
        }
        .td-codes dd {
          margin: 0;
          color: var(--muted-foreground);
        }
        .td-alert {
          margin: 0;
          padding: 10px 12px;
          border-radius: var(--radius);
          border: 1px solid color-mix(in srgb, var(--destructive) 40%, transparent);
          background: color-mix(in srgb, var(--destructive) 8%, transparent);
          font-size: var(--font-size-small);
          color: var(--foreground);
        }
        .td-status {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
          min-height: 2.75em;
          padding: 4px 18px;
          border-bottom: 1px solid var(--border);
          font-size: var(--font-size-small);
        }
        .td-badge {
          padding: 2px 8px;
          border-radius: calc(var(--radius) * 0.75);
          font-weight: 700;
          font-family: var(--font-mono);
        }
        .td-badge.ok {
          color: var(--green);
          background: color-mix(in srgb, var(--green) 14%, transparent);
        }
        .td-badge.warn {
          color: var(--orange);
          background: color-mix(in srgb, var(--orange) 14%, transparent);
        }
        .td-badge.err {
          color: var(--destructive);
          background: color-mix(in srgb, var(--destructive) 12%, transparent);
        }
        .td-resp-body {
          margin: 0;
          padding: 14px 18px;
          font-family: var(--font-mono);
          font-size: var(--font-size-small);
          line-height: 1.55;
          white-space: pre-wrap;
          word-break: break-word;
        }
        .td-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .td-footer {
          display: flex;
          flex-wrap: wrap;
          gap: 6px 16px;
          justify-content: space-between;
          padding: 8px 16px;
          border-top: 1px solid var(--border);
          font-size: var(--font-size-xs);
          color: var(--muted-foreground);
        }
        .td-footer kbd {
          font-family: var(--font-mono);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 0 4px;
        }
        /* Narrow: the response goes under the request, and the two scroll together */
        @container (max-width: 900px) {
          .td-main {
            flex-direction: column;
            overflow: auto;
          }
          .td-request,
          .td-response {
            flex: none;
            max-height: none;
            overflow: visible;
            border-inline-end: none;
          }
          .td-response {
            border-top: 1px solid var(--border);
          }
          .td-row {
            grid-template-columns: 30px minmax(0, 140px) minmax(0, 1fr);
          }
        }
        @media (max-width: 767px) {
          dialog.try-dialog {
            width: 100vw;
            height: 100vh;
            border-radius: 0;
          }
        }
      `,
    ];
  }

  // ---------------------------------------------------------------------------------------------
  // Opening and closing

  /**
   * Shows the dialog for an operation. The same operation again keeps its response; another one
   * starts clear. `op.draft` is the request as the dialog last left it, if any.
   */
  async openFor(op) {
    if (op.key !== this.opKey) {
      this.clearResponseData();
      this.missing = [];
      this.lastHttp = null;
      this.respHeadersOpen = false;
      this.sentCurl = "";
    }
    this.opKey = op.key;
    this.method = op.method;
    this.path = op.path;
    this.webhook = op.webhook ? "true" : "false";
    this.parameters = op.parameters || [];
    this.request_body = op.requestBody;
    this.security = op.security || [];
    this.api_keys = op.apiKeys || [];
    this.servers = op.servers || [];
    this.serverUrl = op.serverUrl || "";
    this.accept = op.accept || "";
    this.responses = op.responses || {};
    this.summary = op.summary || "";
    this.securitySchemes = op.securitySchemes || [];
    this.serverOptions = op.serverOptions || [];
    const draft =
      op.draft ||
      createDraft(
        { parameters: this.parameters, requestBody: this.request_body },
        {
          fillExamples: this.fillRequestFieldsWithExample !== "false",
          webhook: op.webhook,
        },
      );
    if (!draft.serverUrl) draft.serverUrl = this.serverUrl;
    if (draft.auth === "all") {
      // the first scheme that is configured; with none configured, the first, which says so
      const schemes = this.acceptedSchemes();
      const pick = schemes.find((s) => s.set) || schemes[0];
      if (pick) draft.auth = pick.id;
    }
    this.draft = draft;
    await this.updateComplete;
    const dialogEl: any = this.shadowRoot.querySelector("dialog");
    if (!dialogEl.open) dialogEl.showModal();
    const firstEmpty = missingRequired(this.draft)[0];
    const focusEl: any = firstEmpty
      ? this.fieldEl(firstEmpty)
      : this.shadowRoot.querySelector(".td-send");
    focusEl?.focus();
  }

  close() {
    this.shadowRoot.querySelector("dialog")?.close();
  }

  onDialogClose() {
    this.pickerRow = "";
    const phase = this.requestPhase;
    const result =
      phase === "done" && this.lastHttp
        ? {
            status: this.lastHttp.status,
            statusText: this.lastHttp.statusText,
            ms: Math.round(this.requestElapsedMs || 0),
          }
        : phase === "failed"
          ? { status: 0, statusText: this.texts.noResponse, ms: 0 }
          : null;
    this.dispatchEvent(
      new CustomEvent("try-dialog-close", {
        bubbles: true,
        composed: true,
        detail: {
          key: this.opKey,
          method: this.method,
          path: this.path,
          draft: this.draft,
          result,
        },
      }),
    );
  }

  onDialogKeyDown(e) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      this.send();
    }
  }

  // ---------------------------------------------------------------------------------------------
  // The request, from the draft (overrides of api-request, which reads the inline fields)

  currentBody() {
    return this.draft?.bodyTypes?.find((t) => t.mimeType === this.draft.bodyType);
  }

  activeApiKeys() {
    const auth = this.draft?.auth || "all";
    if (auth === "none") return [];
    if (auth === "all") return this.api_keys || [];
    // from the page's schemes, which the Authorize modal updates while the dialog is open
    return (this.securitySchemes || []).filter(
      (k) => k.securitySchemeId === auth && k.finalKeyValue,
    );
  }

  arrayValue(row) {
    return row.isArray && typeof row.value === "string" ? splitPastedValues(row.value) : row.value;
  }

  buildFetchURL() {
    const d = this.draft;
    const pathParams = Object.fromEntries(d.pathParams.map((r) => [r.name, r.value]));
    const queryParams = rowsToSend(d.query).map((r) => ({
      name: r.name,
      value: this.arrayValue(r),
      style: r.spec ? r.style : "form",
      explode: r.spec ? r.explode : true,
      allowReserved: Boolean(r.allowReserved),
      isArray: Boolean(r.isArray),
      isObject: Boolean(r.isObject),
      itemType: r.itemType || "",
    }));
    return constructFetchURL({
      serverUrl: d.serverUrl || this.serverUrl,
      path: this.path,
      pathParams,
      queryParams,
      apiKeys: this.activeApiKeys(),
    });
  }

  autoHeaders() {
    const body = this.currentBody();
    return automaticHeaders(
      {
        contentType: body ? body.mimeType : "",
        accept: this.accept,
        apiKeys: this.activeApiKeys(),
      },
      this.texts,
    );
  }

  buildFetchHeaders() {
    const d = this.draft;
    const own = rowsToSend(d.headers);
    const ownNames = new Set(own.map((r) => r.name.toLowerCase()));
    const headers = new Headers();
    for (const h of this.autoHeaders()) {
      if (!ownNames.has(h.name.toLowerCase()) && !d.autoOff?.[h.name]) {
        headers.append(h.name, h.value);
      }
    }
    for (const r of own) {
      const value = serializeHeaderValue(this.arrayValue(r), {
        explode: r.explode === true,
        isObject: Boolean(r.isObject),
      });
      if (value) headers.append(r.name, value);
    }
    return headers;
  }

  buildFetchBodyOptions() {
    const options: any = { method: this.method.toUpperCase() };
    const body = this.currentBody();
    if (!body) return options;
    if (body.kind === "text") {
      if (this.draft.bodyText) options.body = this.draft.bodyText;
    } else if (body.kind === "binary") {
      if (this.draft.bodyFile) options.body = this.draft.bodyFile;
    } else if (body.mimeType.includes("form-data")) {
      options.body = buildMultipartFormData(
        rowsToSend(body.fields).map((r) => ({
          name: r.name,
          value: this.arrayValue(r),
          file: r.file || undefined,
          isArray: Array.isArray(this.arrayValue(r)),
        })),
      );
    } else {
      options.body = buildUrlEncodedBody(
        rowsToSend(body.fields).map((r) => ({
          name: r.name,
          value: this.arrayValue(r),
          isArray: Array.isArray(this.arrayValue(r)),
          isObject: false,
        })),
      );
    }
    return options;
  }

  generateCURLSyntax(fetchUrl, fetchHeaders, fetchOptions) {
    return generateCurlCommand({
      method: this.method,
      url: fetchUrl,
      headers: fetchHeaders,
      body: fetchOptions?.body,
      contentType: this.draft?.bodyType || "",
    });
  }

  currentCurl() {
    if (!this.draft) return "";
    return this.generateCURLSyntax(
      this.buildFetchURL(),
      this.buildFetchHeaders(),
      this.buildFetchBodyOptions(),
    )
      .trim()
      .replace(/\\$/, "");
  }

  async send() {
    if (this.loading || !this.draft) return;
    this.missing = missingRequired(this.draft);
    if (this.missing.length > 0) {
      this.fieldEl(this.missing[0])?.focus();
      return;
    }
    this.pickerRow = "";
    this.respHeadersOpen = false;
    this.sentCurl = this.currentCurl();
    this.sentCurlOpen = false;
    await this.onTryClick(undefined);
  }

  fieldEl(name) {
    return [...this.shadowRoot.querySelectorAll("[data-field]")].find(
      (el: any) => el.dataset.field === name,
    ) as any;
  }

  // ---------------------------------------------------------------------------------------------
  // Editing the draft

  rowsOf(list: RowList) {
    return list === "form" ? this.currentBody()?.fields || [] : this.draft[list];
  }

  setRows(list: RowList, rows) {
    const next = withTrailingBlank(rows);
    if (list === "form") {
      this.draft = {
        ...this.draft,
        bodyTypes: this.draft.bodyTypes.map((t) =>
          t.mimeType === this.draft.bodyType ? { ...t, fields: next } : t,
        ),
      };
    } else {
      this.draft = { ...this.draft, [list]: next };
    }
  }

  editRowIn(list: RowList, id, change) {
    this.setRows(
      list,
      this.rowsOf(list).map((r) => (r.id === id ? editRow(r, change) : r)),
    );
    if (this.missing.length) this.missing = missingRequired(this.draft);
  }

  toggleRow(list: RowList, id) {
    this.setRows(
      list,
      this.rowsOf(list).map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
    );
  }

  setPathParam(name, value) {
    this.draft = {
      ...this.draft,
      pathParams: this.draft.pathParams.map((r) => (r.name === name ? { ...r, value } : r)),
    };
    if (this.missing.length) this.missing = missingRequired(this.draft);
  }

  setDraft(change) {
    this.draft = { ...this.draft, ...change };
  }

  toggleSection(key) {
    this.openSections = { ...this.openSections, [key]: !this.openSections[key] };
  }

  resetDraft() {
    this.draft = createDraft(
      { parameters: this.parameters, requestBody: this.request_body },
      {
        fillExamples: this.fillRequestFieldsWithExample !== "false",
        webhook: this.webhook === "true",
      },
    );
    this.draft.serverUrl = this.serverUrl;
    this.missing = [];
  }

  // ---------------------------------------------------------------------------------------------
  // Auth

  /** The schemes the operation's `security` lists */
  acceptedSchemes() {
    const ids = [...new Set((this.security || []).flatMap((req) => (req ? Object.keys(req) : [])))];
    return ids.map((id) => this.schemeChoice(id));
  }

  schemeChoice(id) {
    const scheme = (this.securitySchemes || []).find((s) => s.securitySchemeId === id);
    return { id, type: schemeTypeLabel(scheme, this.texts), set: Boolean(scheme?.finalKeyValue) };
  }

  authTemplate() {
    const schemes = this.acceptedSchemes();
    if (schemes.length === 0) return nothing;
    const choice = this.draft.auth;
    const current = schemes.find((s) => s.id === choice);
    const { texts } = this;
    const stateOf = (scheme) => (scheme.set ? texts.configured : texts.notConfigured);
    const summary =
      choice === "none"
        ? texts.authNone
        : current
          ? `${current.id} · ${stateOf(current)}`
          : texts.asSetInAuthentication;
    const pick = (id, name, type, scheme = null) =>
      html`<div class="td-auth-row">
        <button
          type="button"
          role="radio"
          class="td-auth-pick"
          aria-checked="${choice === id ? "true" : "false"}"
          @click="${() => this.setDraft({ auth: id })}"
        >
          <span class="td-radio" aria-hidden="true"></span>
          <span class="td-auth-name">${name}</span>
          ${type ? html`<span class="td-auth-type">${type}</span>` : nothing}
          ${scheme ? html`<span class="td-auth-state ${scheme.set ? "set" : ""}">${stateOf(scheme)}</span>` : nothing}
        </button>
        ${
          id === "none"
            ? nothing
            : html`<button
                type="button"
                class="td-auth-setup"
                title="${fill(texts.setUpHint, { name })}"
                @click="${() => this.setUpAuth(id)}"
              >
                ${scheme?.set ? texts.change : texts.setUp} ↗
              </button>`
        }
      </div>`;
    return html`${this.sectionHeader("auth", texts.auth, summary)}
    ${
      this.openSections.auth
        ? html`<div role="radiogroup" aria-label="${texts.authForRequest}">
              ${pick("none", texts.authNone, texts.noCredentials)}
              ${schemes.map((s) => pick(s.id, s.id, s.type, s))}
            </div>
            ${
              current && !current.set
                ? html`<p class="td-auth-note">
                    ${fill(texts.authMissing, { name: current.id })}
                  </p>`
                : nothing
            }`
        : nothing
    }`;
  }

  /** "Set up" of a scheme: picks it, and asks <rapi-doc> for the Authorize modal over this dialog */
  setUpAuth(securitySchemeId) {
    this.setDraft({ auth: securitySchemeId });
    this.dispatchEvent(
      new CustomEvent("try-dialog-setup-auth", {
        detail: { securitySchemeId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  // ---------------------------------------------------------------------------------------------
  // Rows

  sectionHeader(key, label, summary) {
    return html`<button
      type="button"
      class="td-section"
      aria-expanded="${this.openSections[key] ? "true" : "false"}"
      @click="${() => this.toggleSection(key)}"
    >
      ${label}
      <span class="td-summary">${summary}</span>
      <svg class="td-chev ${this.openSections[key] ? "open" : ""}" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
    </button>`;
  }

  /** A row's check mark: green when the row is sent, muted when not */
  checkMark({ checked, disabled = false, label, title = "", onToggle = () => {} }) {
    return html`<button
      type="button"
      role="checkbox"
      class="td-check"
      aria-checked="${checked ? "true" : "false"}"
      aria-label="${label}"
      title="${title}"
      ?disabled="${disabled}"
      @click="${onToggle}"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
    </button>`;
  }

  checkCell(list: RowList, row) {
    const { texts } = this;
    if (row.required) {
      return this.checkMark({
        checked: true,
        disabled: true,
        label: fill(texts.nameAlwaysSent, { name: row.name }),
        title: texts.requiredAlwaysSent,
      });
    }
    // ticked only when the request sends the row, as the cURL shows
    const sendable = isSendable(row);
    return this.checkMark({
      checked: Boolean(row.enabled) && sendable,
      disabled: !sendable,
      label: fill(texts.sendName, { name: row.name || texts.thisRow }),
      title: sendable ? "" : row.name ? texts.addValue : texts.addNameAndValue,
      onToggle: () => this.toggleRow(list, row.id),
    });
  }

  nameCell(list: RowList, row) {
    if (row.spec) {
      return html`<span class="td-name" title="${row.description || row.name}"
        >${row.name}${row.required ? html`<span class="td-req" aria-hidden="true"> *</span>` : nothing}${row.type ? html`<small>${row.type}${row.deprecated ? ` · ${this.texts.deprecatedField}` : ""}</small>` : nothing}</span
      >`;
    }
    return html`<input
      class="td-cell"
      placeholder="${this.texts.name}"
      aria-label="${list === "headers" ? this.texts.headerName : list === "form" ? this.texts.fieldName : this.texts.parameterName}"
      .value="${live(row.name)}"
      @input="${(e) => this.editRowIn(list, row.id, { name: e.target.value })}"
    />`;
  }

  valueCell(list: RowList, row) {
    if (row.enum && row.enumControl === "chips") return this.chipsTemplate(list, row);
    if (row.enum && row.enumControl === "picker") return this.pickerTemplate(list, row);
    if (row.isFile) {
      return html`<input
        type="file"
        class="td-cell"
        aria-label="${fill(this.texts.fileOf, { name: row.name })}"
        @change="${(e) => this.editRowIn(list, row.id, { file: e.target.files?.[0] || null, value: e.target.files?.[0]?.name || "" })}"
      />`;
    }
    const text = Array.isArray(row.value) ? row.value.join(",") : row.value;
    return html`<input
      class="td-cell ${this.missing.includes(row.name) && row.required ? "missing" : ""}"
      data-field="${row.name}"
      placeholder="${row.placeholder || (row.isArray ? "a,b,c" : this.texts.value)}"
      aria-label="${fill(this.texts.valueOf, { name: row.name || this.texts.newRow })}"
      .value="${live(text ?? "")}"
      @input="${(e) => this.editRowIn(list, row.id, { value: e.target.value })}"
    />`;
  }

  rowTemplate(list: RowList, row) {
    return html`<div class="td-row ${row.deprecated ? "deprecated" : ""}">
      ${this.checkCell(list, row)} ${this.nameCell(list, row)} ${this.valueCell(list, row)}
    </div>`;
  }

  // Short enums: one chip per value, one click each
  chipsTemplate(list: RowList, row) {
    const chosen = row.isArray ? (Array.isArray(row.value) ? row.value : []) : [row.value];
    const pick = (value) => {
      if (row.isArray) {
        const next = chosen.includes(value)
          ? chosen.filter((v) => v !== value)
          : [...chosen, value];
        this.editRowIn(list, row.id, { value: next });
      } else {
        this.editRowIn(list, row.id, { value: row.value === value ? "" : value });
      }
    };
    return html`<div class="td-chips" role="group" aria-label="${fill(this.texts.valuesOf, { name: row.name })}" data-field="${row.name}">
      ${row.enum.map(
        (o) => html`<button
          type="button"
          class="td-chip"
          aria-pressed="${chosen.includes(o.value) ? "true" : "false"}"
          title="${o.description || o.value}"
          @click="${() => pick(o.value)}"
        >
          ${o.value}
        </button>`,
      )}
    </div>`;
  }

  // Long enums: chosen values as chips, a filter field and a list under it
  pickerTemplate(list: RowList, row) {
    const { texts } = this;
    const multiple = row.isArray;
    const chosen: string[] = multiple
      ? Array.isArray(row.value)
        ? row.value
        : []
      : hasValue(row.value)
        ? [row.value]
        : [];
    const open = this.pickerRow === row.id;
    const filter = open ? this.pickerFilter : "";
    const matches = filterEnumOptions(row.enum, filter, chosen, row.preferred || []);
    const active = Math.min(this.pickerActive, Math.max(matches.length - 1, 0));
    const known = new Set(row.enum.map((o) => o.value));
    const listId = `td-list-${row.id}`;
    const setChosen = (values) =>
      this.editRowIn(list, row.id, { value: multiple ? values : values[values.length - 1] || "" });
    const toggle = (value) => {
      if (!multiple) {
        setChosen([value]);
        this.pickerRow = "";
      } else {
        setChosen(chosen.includes(value) ? chosen.filter((v) => v !== value) : [...chosen, value]);
      }
      this.pickerFilter = "";
    };
    const addTyped = (values) => {
      const next = addEnumValues(multiple ? chosen : [], values, row.enum);
      setChosen(next);
      this.pickerFilter = "";
    };
    const onKey = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.pickerRow = row.id;
        this.pickerActive = Math.min(active + 1, matches.length - 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.pickerActive = Math.max(active - 1, 0);
      } else if (e.key === "Enter" && !(e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (open && matches.length > 0) toggle(matches[active].value);
        else if (filter.trim()) addTyped([filter.trim()]);
      } else if (e.key === "Escape" && open) {
        // Closes the list, not the dialog
        e.preventDefault();
        e.stopPropagation();
        this.pickerRow = "";
      } else if (e.key === "Backspace" && !filter && chosen.length > 0) {
        setChosen(chosen.slice(0, -1));
      }
    };
    const shown = open ? chosen : chosen.slice(0, PICKER_CHIPS_SHOWN);
    return html`<div class="td-chips">
      ${shown.map(
        (v) => html`<span
          class="td-chip chosen ${known.has(v) ? "" : "unknown"}"
          title="${known.has(v) ? row.enum.find((o) => o.value === v)?.description || v : texts.notInSpec}"
          >${known.has(v) ? "" : "⚠ "}${v}${
            multiple
              ? html`<button
                  type="button"
                  class="td-chip-x"
                  aria-label="${fill(texts.removeName, { name: v })}"
                  @click="${() => setChosen(chosen.filter((x) => x !== v))}"
                >
                  ×
                </button>`
              : nothing
          }</span
        >`,
      )}
      ${
        chosen.length > shown.length
          ? html`<button
              type="button"
              class="td-chip"
              @click="${() => {
                this.pickerRow = row.id;
              }}"
            >
              +${chosen.length - shown.length}
            </button>`
          : nothing
      }
      <input
        class="td-filter"
        role="combobox"
        data-field="${row.name}"
        aria-label="${fill(texts.filterValues, { name: row.name })}"
        aria-expanded="${open ? "true" : "false"}"
        aria-controls="${listId}"
        aria-activedescendant="${ifDefined(open && matches.length ? `${listId}-${active}` : undefined)}"
        placeholder="${chosen.length ? "" : texts.typeToFilter}"
        .value="${live(filter)}"
        @focus="${() => {
          this.pickerRow = row.id;
          this.pickerActive = 0;
        }}"
        @blur="${() => {
          if (this.pickerRow === row.id) this.pickerRow = "";
          this.pickerFilter = "";
        }}"
        @input="${(e) => {
          const text = e.target.value;
          if (/[,;\n]/.test(text)) {
            addTyped(splitPastedValues(text));
          } else {
            this.pickerRow = row.id;
            this.pickerFilter = text;
            this.pickerActive = 0;
          }
        }}"
        @keydown="${onKey}"
      />
      ${
        open
          ? html`<div class="td-list" @mousedown="${(e) => e.preventDefault()}">
              <div class="td-list-head">
                <span
                  >${
                    filter
                      ? fill(texts.countOfTotal, { count: matches.length, total: row.enum.length })
                      : fill(texts.valueCount, { count: row.enum.length })
                  } ·
                  ${fill(texts.chosenCount, { count: chosen.length })}</span
                >
                ${
                  multiple
                    ? html`<button type="button" class="td-link" @click="${() => setChosen(row.enum.map((o) => o.value))}">${texts.chooseAll}</button
                        ><button type="button" class="td-link" @click="${() => setChosen([])}">${texts.chooseNone}</button>`
                    : nothing
                }
              </div>
              <ul id="${listId}" role="listbox" aria-label="${fill(this.texts.valuesOf, { name: row.name })}" aria-multiselectable="${multiple ? "true" : "false"}">
                ${matches.map(
                  (o, i) => html`<li
                    id="${listId}-${i}"
                    role="option"
                    class="${i === active ? "active" : ""}"
                    aria-selected="${chosen.includes(o.value) ? "true" : "false"}"
                    @click="${() => toggle(o.value)}"
                  >
                    <span aria-hidden="true">${chosen.includes(o.value) ? "☑" : "☐"}</span>
                    <span class="td-opt-value">${o.value}</span>
                    <span class="td-opt-desc">${o.description}</span>
                  </li>`,
                )}
                ${
                  filter.trim() && matches.length === 0
                    ? html`<li role="option" aria-selected="false" class="td-unknown" @click="${() => addTyped([filter.trim()])}">
                        ${fill(texts.enterAdds, { value: filter.trim() })}
                      </li>`
                    : nothing
                }
              </ul>
              <p class="td-list-hint">${texts.pickerKeys}</p>
            </div>`
          : nothing
      }
    </div>`;
  }

  queryTemplate() {
    const { texts } = this;
    const rows = this.draft.query;
    const sent = rowsToSend(rows).length;
    const total = rows.filter((r) => r.spec || r.name).length;
    return html`${this.sectionHeader("query", texts.query, total ? fill(texts.sentOfTotal, { sent, total }) : texts.none)}
    ${this.openSections.query ? rows.map((r) => this.rowTemplate("query", r)) : nothing}`;
  }

  headersTemplate() {
    const { texts } = this;
    const auto = this.autoHeaders();
    const own = rowsToSend(this.draft.headers);
    const ownNames = new Set(own.map((r) => r.name.toLowerCase()));
    const autoOff = this.draft.autoOff || {};
    const autoSent = auto.filter((h) => !ownNames.has(h.name.toLowerCase()) && !autoOff[h.name]);
    const sent = fill(texts.sentCount, { count: autoSent.length + own.length });
    const summary = auto.length
      ? `${sent} · ${fill(texts.automaticCount, { count: autoSent.length })}`
      : sent;
    return html`${this.sectionHeader("headers", texts.headers, summary)}
    ${
      this.openSections.headers
        ? html`${auto.map((h) => {
            const replaced = ownNames.has(h.name.toLowerCase());
            return html`<div class="td-row auto">
              ${this.checkMark({
                checked: !autoOff[h.name] && !replaced,
                disabled: replaced,
                label: fill(texts.sendName, { name: h.name }),
                title: replaced
                  ? texts.replacedHeader
                  : fill(texts.addedFrom, { source: h.source }),
                onToggle: () =>
                  this.setDraft({ autoOff: { ...autoOff, [h.name]: !autoOff[h.name] } }),
              })}
              <span class="td-name">${h.name}<small>${fill(texts.automaticFrom, { source: h.source })}</small></span>
              <span class="td-auto-value">${h.secret ? maskSecret(h.value) : h.value}</span>
            </div>`;
          })}
          ${this.draft.headers.map((r) => this.rowTemplate("headers", r))}`
        : nothing
    }`;
  }

  bodyTemplate() {
    const body = this.currentBody();
    if (!body) return nothing;
    const { texts } = this;
    const types = this.draft.bodyTypes;
    const isJson = body.mimeType.includes("json");
    const json = isJson && body.kind === "text" ? checkJsonBody(this.draft.bodyText, texts) : null;
    const pickType = (mimeType) => {
      const t = types.find((x) => x.mimeType === mimeType);
      this.setDraft({
        bodyType: mimeType,
        bodyExample: t?.examples[0]?.id || "",
        bodyText: t?.examples[0]?.value ?? this.draft.bodyText,
      });
    };
    const pickExample = (id) => {
      const ex = body.examples.find((x) => x.id === id);
      this.setDraft({ bodyExample: id, bodyText: ex?.value ?? "" });
    };
    return html`<div class="td-section-tools">
        ${this.sectionHeader("body", texts.body, "")}
        ${
          types.length > 1
            ? html`<select class="select-sm" aria-label="${texts.bodyMediaType}" @change="${(e) => pickType(e.target.value)}">
                ${types.map((t) => html`<option value="${t.mimeType}" ?selected="${t.mimeType === body.mimeType}">${t.mimeType}</option>`)}
              </select>`
            : html`<span class="td-note">${body.mimeType}</span>`
        }
        ${
          body.examples.length > 1
            ? html`<select class="select-sm" aria-label="${texts.example}" @change="${(e) => pickExample(e.target.value)}">
                ${body.examples.map((x) => html`<option value="${x.id}" ?selected="${x.id === this.draft.bodyExample}">${exampleLabel({ exampleId: x.id, exampleSummary: x.summary === x.id ? "" : x.summary, exampleNumber: x.number }, texts)}</option>`)}
              </select>`
            : nothing
        }
        ${
          isJson && body.kind === "text"
            ? html`<button
                type="button"
                class="btn btn-sm btn-outline"
                @click="${() => this.setDraft({ bodyText: formatJsonBody(this.draft.bodyText) })}"
              >
                ${texts.formatBody}
              </button>`
            : nothing
        }
      </div>
      ${
        !this.openSections.body
          ? nothing
          : body.kind === "text"
            ? html`<textarea
                  class="td-body-text"
                  aria-label="${texts.requestBody}"
                  spellcheck="false"
                  .value="${live(this.draft.bodyText)}"
                  @input="${(e) => this.setDraft({ bodyText: e.target.value })}"
                ></textarea>
                ${json && json.message ? html`<p class="td-json ${json.ok ? "ok" : "bad"}">${json.ok ? "✓ " : ""}${json.message}</p>` : nothing}`
            : body.kind === "form"
              ? body.fields.map((r) => this.rowTemplate("form", r))
              : html`<div class="td-row">
                  <span></span><span class="td-name">${texts.file}</span>
                  <input
                    type="file"
                    class="td-cell"
                    aria-label="${texts.requestBodyFile}"
                    @change="${(e) => this.setDraft({ bodyFile: e.target.files?.[0] || null })}"
                  />
                </div>`
      }`;
  }

  // ---------------------------------------------------------------------------------------------
  // The response pane

  statusBadge() {
    const status = this.lastHttp?.status || 0;
    const tone = status >= 200 && status < 300 ? "ok" : status >= 400 ? "err" : "warn";
    return html`<span class="td-badge ${tone}">${status} ${this.lastHttp?.statusText || ""}</span>`;
  }

  /** The request last sent, as cURL: kept under the response, which replaces the live cURL */
  sentRequestTemplate(open = this.sentCurlOpen) {
    if (!this.sentCurl) return nothing;
    return html`<button
        type="button"
        class="td-section"
        aria-expanded="${open ? "true" : "false"}"
        @click="${() => {
          this.sentCurlOpen = !open;
        }}"
      >
        ${this.texts.sentAsCurl}
        <span class="td-summary">${this.method.toUpperCase()} ${this.path}</span>
        <svg class="td-chev ${open ? "open" : ""}" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
      </button>
      ${
        open
          ? html`<div class="td-pane td-sent">
              <pre class="td-pre">${this.sentCurl}</pre>
              <div class="td-actions">
                <button type="button" class="btn btn-sm btn-outline" @click="${(e) => copyToClipboard(this.sentCurl, e, this.texts)}">${this.texts.copy}</button>
              </div>
            </div>`
          : nothing
      }`;
  }

  responsePaneTemplate() {
    const { texts } = this;
    const phase = this.requestPhase || "idle";
    if (phase === "idle") {
      const codes = Object.keys(this.responses || {});
      return html`<div class="td-pane">
        ${
          this.missing.length
            ? html`<p class="td-alert" role="alert">
                ${fillHtml(texts.fillIn, {
                  names: this.missing.map((m, i) => html`${i ? ", " : ""}<code>${m}</code>`),
                })}
              </p>`
            : nothing
        }
        <div>
          <p class="td-label">${texts.requestAsCurl}</p>
          <pre class="td-pre">${this.currentCurl()}</pre>
        </div>
        ${
          codes.length
            ? html`<div>
                <p class="td-label">${texts.expectedResponses}</p>
                <dl class="td-codes">
                  ${codes.map(
                    (c) => html`<dt>${c}</dt>
                      <dd>${this.responses[c]?.description || ""}</dd>`,
                  )}
                </dl>
              </div>`
            : nothing
        }
      </div>`;
    }
    const statusLine = requestStatusText(
      {
        phase,
        elapsedMs:
          this.loading && this.requestStartedAt
            ? performance.now() - this.requestStartedAt
            : this.requestElapsedMs,
        url: this.requestTarget,
        responseText: this.responseText,
        contentType: this.responseContentType,
        wasStreaming: this.stoppedWhileStreaming,
      },
      texts,
    );
    if (phase === "failed" && !this.lastHttp) {
      return html`${this.sentRequestTemplate()}<div class="td-pane">
        <p class="td-alert" role="alert">${this.responseMessage}</p>
        <div class="td-actions">
          <button type="button" class="btn btn-outline" @click="${(e) => copyToClipboard(this.currentCurl(), e, texts, texts.copyAsCurl)}">${texts.copyAsCurl}</button>
          <button type="button" class="btn btn-outline" @click="${() => this.send()}">${texts.retry}</button>
        </div>
        <p class="td-note">${texts.corsHint}</p>
      </div>`;
    }
    return html`<div class="td-status">
        ${this.lastHttp ? this.statusBadge() : nothing}
        ${this.lastHttp && this.requestElapsedMs && !this.loading ? html`<span>${Math.round(this.requestElapsedMs)} ms</span>` : nothing}
        ${statusLine ? html`<span>${statusLine}</span>` : nothing}
        <span style="flex:1"></span>
        ${
          this.loading
            ? html`<button type="button" class="btn btn-sm btn-outline" part="btn btn-stop" @click="${this.onStopRequestClick}">
                ${this.streaming ? this.texts.dialogStop : this.texts.dialogCancel}
              </button>`
            : html`<button type="button" class="btn btn-sm btn-outline" @click="${(e) => copyToClipboard(this.responseText, e, texts)}">${texts.copy}</button>`
        }
      </div>
      ${this.sentRequestTemplate()}
      ${
        this.responseIsBlob
          ? html`<div class="td-pane">
              ${this.responseBlobType === "image" ? html`<img style="max-width:100%; object-fit:contain" src="${ifDefined(this.responseBlobUrl)}" alt="${texts.responseImage}" />` : nothing}
              <div class="td-actions">
                <button type="button" class="btn btn-outline" @click="${() => downloadResource(this.responseBlobUrl, this.respContentDisposition)}">${texts.dialogDownload}</button>
                ${
                  this.responseBlobType === "view" || this.responseBlobType === "image"
                    ? html`<button type="button" class="btn btn-outline" @click="${() => viewResource(this.responseBlobUrl)}">${texts.dialogViewInNewTab}</button>`
                    : nothing
                }
              </div>
            </div>`
          : html`<pre class="td-resp-body"><code class="language-${this.responseHeaders.includes("json") ? "json" : this.responseHeaders.includes("xml") || this.responseHeaders.includes("html") ? "html" : "text"}">${this.responseText}</code></pre>`
      }
      ${
        this.responseHeaders
          ? html`<button
                type="button"
                class="td-section"
                style="border-top:1px solid var(--border)"
                aria-expanded="${this.respHeadersOpen ? "true" : "false"}"
                @click="${() => {
                  this.respHeadersOpen = !this.respHeadersOpen;
                }}"
              >
                ${texts.responseHeaders}
                <span class="td-summary">${this.responseHeaders.trim().split("\n").length}</span>
                <svg class="td-chev ${this.respHeadersOpen ? "open" : ""}" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
              </button>
              ${this.respHeadersOpen ? html`<pre class="td-resp-body">${this.responseHeaders}</pre>` : nothing}`
          : nothing
      }`;
  }

  // ---------------------------------------------------------------------------------------------

  pathTemplate() {
    const d = this.draft;
    return this.path.split(/(\{[^}]+\})/).map((part) => {
      const m = part.match(/^\{([^}]+)\}$/);
      if (!m) return part;
      const name = m[1];
      const row = d.pathParams.find((r) => r.name === name);
      const value = row?.value ?? "";
      return html`<input
        class="td-path-param ${this.missing.includes(name) ? "missing" : ""}"
        data-field="${name}"
        aria-label="${fill(this.texts.pathParameterRequired, { name })}"
        title="${row?.description || name}"
        placeholder="${name}"
        size="${Math.max(String(value || name).length, 3)}"
        .value="${live(String(value))}"
        @input="${(e) => this.setPathParam(name, e.target.value)}"
      />`;
    });
  }

  render() {
    const { texts } = this;
    if (!this.draft) return html`<dialog class="try-dialog" part="try-dialog"></dialog>`;
    const method = String(this.method).toLowerCase();
    const serverUrl = this.draft.serverUrl || this.serverUrl;
    const servers = this.serverOptions.includes(serverUrl)
      ? this.serverOptions
      : [serverUrl, ...this.serverOptions].filter(Boolean);
    return html`<dialog
      class="try-dialog"
      part="try-dialog"
      aria-label="${fill(texts.tryOperation, { operation: `${method.toUpperCase()} ${this.path}` })}"
      @close="${this.onDialogClose}"
      @keydown="${this.onDialogKeyDown}"
    >
      <div class="td-header" part="try-dialog-header">
        <div class="td-url">
          <span class="td-method ${method}">${method}</span>
          ${
            servers.length > 1
              ? html`<select
                  class="td-server"
                  aria-label="${texts.server}"
                  @change="${(e) => this.setDraft({ serverUrl: e.target.value })}"
                >
                  ${servers.map((s) => html`<option value="${s}" ?selected="${s === serverUrl}">${s}</option>`)}
                </select>`
              : html`<span class="td-server" title="${serverUrl}">${serverUrl}</span>`
          }
          <div class="td-path">${this.pathTemplate()}</div>
          <button
            type="button"
            class="td-icon-btn"
            title="${texts.copyAsCurl}"
            @click="${(e) => {
              copyToClipboard(this.currentCurl(), e, texts);
              this.copied = true;
              setTimeout(() => {
                this.copied = false;
              }, 1200);
            }}"
          >
            ${this.copied ? texts.copied : "cURL"}
          </button>
        </div>
        ${
          this.loading
            ? html`<button type="button" class="btn btn-outline" part="btn btn-stop" @click="${this.onStopRequestClick}">
                ${this.streaming ? this.texts.dialogStop : this.texts.dialogCancel}
              </button>`
            : nothing
        }
        <button
          type="button"
          class="btn btn-primary td-send"
          part="btn btn-try btn-try-send"
          ?disabled="${this.loading}"
          aria-busy="${this.loading ? "true" : "false"}"
          @click="${() => this.send()}"
        >
          ${this.loading ? texts.sending : this.mockServer === "true" ? texts.sendMock : texts.send}
        </button>
        <button type="button" class="td-close" aria-label="${texts.close}" @click="${() => this.close()}">×</button>
      </div>
      <div class="td-main">
        <div class="td-request" part="try-dialog-request">
          ${this.authTemplate()} ${this.queryTemplate()} ${this.headersTemplate()} ${this.bodyTemplate()}
        </div>
        <div class="td-response" part="try-dialog-response" aria-live="polite">${this.responsePaneTemplate()}</div>
      </div>
      <div class="td-footer">
        <span
          >${this.summary ? `${this.summary} · ` : nothing}<button type="button" class="td-link" @click="${() => this.resetDraft()}">
            ${texts.resetToExamples}
          </button></span
        >
        <span>${fillHtml(texts.dialogKeys, { send: html`<kbd>Ctrl</kbd> + <kbd>Enter</kbd>`, close: html`<kbd>Esc</kbd>` })}</span>
      </div>
    </dialog>`;
  }
}
