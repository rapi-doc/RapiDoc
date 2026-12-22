/**
 * Renders the interactive API response panel (status, headers, body, blob actions),
 * live cURL preview/copy, and the execute/Try action controls for <api-request>.
 */
import { html } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { copyToClipboard, downloadResource, viewResource } from "~/utils/common-utils";
import { requestStatusText, SLOW_AFTER_MS } from "~/utils/request-status";

export function curlSyntaxTemplate(display = "flex") {
  return html`
    <div class="col m-markdown" style="flex:1; display:${display}; position:relative; max-width: 100%;">
      <button
        class="btn btn-sm btn-outline toolbar-btn"
        style="position:absolute; top:12px; right:8px"
        @click="${(e) => {
          copyToClipboard(this.curlSyntax.trim().replace(/\\$/, ""), e);
        }}"
        part="btn btn-outline btn-copy"
      >
        Copy
      </button>
      <pre style="white-space:pre"><code class="language-shell">${this.curlSyntax.trim().replace(/\\$/, "")}</code></pre>
    </div>
  `;
}

export function apiResponseTabTemplate() {
  let responseFormat = "";
  let responseContent = "";
  if (!this.responseIsBlob) {
    if (
      this.responseHeaders.includes("application/x-ndjson") ||
      this.responseHeaders.includes("json")
    ) {
      responseFormat = "json";
    } else if (this.responseHeaders.includes("html") || this.responseHeaders.includes("xml")) {
      responseFormat = "html";
    } else {
      responseFormat = "text";
    }
    responseContent = html`<code class="language-${responseFormat}">${this.responseText}</code>`;
  }
  // The status line: waiting / streaming / stopped (requestPhase); "" once the response status says it all
  const statusLine = requestStatusText({
    phase: this.requestPhase,
    // Live while open (each streamed chunk redraws too), the stored total after
    elapsedMs:
      this.loading && this.requestStartedAt
        ? performance.now() - this.requestStartedAt
        : this.requestElapsedMs,
    url: this.requestTarget,
    responseText: this.responseText,
    contentType: this.responseContentType,
    wasStreaming: this.stoppedWhileStreaming,
  });
  const slow = this.requestPhase === "waiting" && this.requestElapsedMs >= SLOW_AFTER_MS;
  // The response area stays in place from TRY to the response, empty while waiting
  // One row, one line: the spinner while open, the response status, then the status line
  return html` <div
      class="row response-status-row"
      style="font-size:var(--font-size-small); margin:5px 0; justify-content:space-between; align-items:center;"
    >
      <div class="response-status">
        ${this.loading ? html`<span class="response-spinner ${slow ? "slow" : ""}" part="response-spinner" aria-hidden="true"></span>` : ""}
        ${this.responseMessage === "" ? "" : html`<span class="response-message ${this.responseStatus}">Response Status: ${this.responseMessage}</span>`}
        ${statusLine ? html`<span class="response-status-line" part="response-status-line">${this.responseMessage === "" ? "" : "· "}${statusLine}</span>` : ""}
      </div>
      <button class="btn btn-outline" part="btn btn-outline btn-clear-response" @click="${this.clearResponseData}">CLEAR RESPONSE</button>
    </div>
    <div part="tab-panel" class="tab-panel col">
      <div
        id="tab_buttons"
        part="tab-btn-row"
        class="tab-buttons row"
        @click="${(e) => {
          if (
            e.target.classList.contains("tab-btn") === false &&
            e.target.classList.contains("tab") === false
          ) {
            return;
          }
          this.activeResponseTab = e.target.dataset.tab;
        }}"
      >
        <button part="tab-btn" class="tab-btn ${this.activeResponseTab === "response" ? "active" : ""}" data-tab="response">
          RESPONSE
        </button>
        <button part="tab-btn" class="tab-btn ${this.activeResponseTab === "headers" ? "active" : ""}" data-tab="headers">
          RESPONSE HEADERS
        </button>
        ${
          this.showCurlBeforeTry === "true"
            ? ""
            : html`<button part="tab-btn" class="tab-btn ${this.activeResponseTab === "curl" ? "active" : ""}" data-tab="curl">
                CURL
              </button>`
        }
      </div>
      ${
        this.responseIsBlob
          ? html`<div
              part="tab-content"
              class="tab-content col"
              style="flex:1; display:${this.activeResponseTab === "response" ? "flex" : "none"};"
            >
              ${
                this.responseBlobType === "image"
                  ? html`<img style="max-height:var(--resp-area-height); object-fit:contain;" class="mar-top-8" src="${ifDefined(this.responseBlobUrl)}"></img>`
                  : ""
              }
              <button
                class="btn btn-outline mar-top-8"
                style="width:135px"
                @click="${() => {
                  downloadResource(this.responseBlobUrl, this.respContentDisposition);
                }}"
                part="btn btn-outline"
              >
                DOWNLOAD
              </button>
              ${
                this.responseBlobType === "view" || this.responseBlobType === "image"
                  ? html`<button
                      class="btn btn-outline mar-top-8"
                      style="width:135px"
                      @click="${() => {
                        viewResource(this.responseBlobUrl);
                      }}"
                      part="btn btn-outline"
                    >
                      VIEW (NEW TAB)
                    </button>`
                  : ""
              }
            </div>`
          : html`<div
              part="tab-content"
              class="tab-content col m-markdown"
              style="flex:1; display:${this.activeResponseTab === "response" ? "flex" : "none"};"
            >
              <button
                class="btn btn-sm btn-outline toolbar-btn"
                @click="${(e) => {
                  copyToClipboard(this.responseText, e);
                }}"
                part="btn btn-outline btn-copy"
              >
                Copy
              </button>
              <pre style="white-space:pre; min-height:50px; height:var(--resp-area-height); resize:vertical; overflow:auto">
${responseContent}</pre>
            </div>`
      }
      <div
        part="tab-content"
        class="tab-content col m-markdown"
        style="flex:1; display:${this.activeResponseTab === "headers" ? "flex" : "none"};"
      >
        <button
          class="btn btn-sm btn-outline toolbar-btn"
          @click="${(e) => {
            copyToClipboard(this.responseHeaders, e);
          }}"
          part="btn btn-outline btn-copy"
        >
          Copy
        </button>
        <pre style="white-space:pre"><code class="language-css">${this.responseHeaders}</code></pre>
      </div>
      ${this.showCurlBeforeTry === "true" ? "" : curlSyntaxTemplate.call(this, this.activeResponseTab === "curl" ? "flex" : "none")}
    </div>`;
}

// The longest second line the reason shows: about one line at its maximum width (22rem)
const REASON_DETAIL_MAX = 40;

/**
 * The TRY DISABLED reason on two lines, to balance the API Server / Authentication pair beside it:
 * "Try is off for" / "operations tagged pending-implementation" (split after the first " for ").
 * A detail longer than one line (a long path, many include terms) becomes "this operation"; the
 * button's tooltip keeps the whole reason.
 */
export function reasonLines(reason) {
  const at = reason.indexOf(" for ");
  if (at < 0) return reason;
  const detail = reason.slice(at + 5);
  if (detail.length > REASON_DETAIL_MAX) {
    return html`<span>Try is off for</span><span>this operation</span>`;
  }
  return html`<span>${reason.slice(0, at + 4)}</span><span>${detail}</span>`;
}

/**
 * The try bar's actions in try-style="dialog": the last response the dialog got for this operation
 * (a click reopens it) and TRY, which opens the dialog.
 */
function tryDialogActionsTemplate() {
  const last = this.lastTryResult;
  const tone = !last?.status
    ? "error"
    : last.status >= 200 && last.status < 400
      ? "success"
      : "error";
  return html`${
    last
      ? html`<button
          type="button"
          class="try-last-result ${tone}"
          part="try-last-result"
          title="Reopens the Try dialog with this response"
          @click="${this.openTryDialog}"
        >
          Last: <strong>${last.status ? `${last.status} ${last.statusText || ""}` : last.statusText}</strong>${last.ms ? ` · ${last.ms} ms` : ""}
        </button>`
      : ""
  }<button
      class="btn btn-primary"
      part="btn btn-try"
      aria-haspopup="dialog"
      title="${this.mockServer === "true" ? "Opens the Try dialog; the in-browser mock answers" : "Opens the Try dialog for this operation"}"
      @click="${this.openTryDialog}"
    >
      ${this.mockServer === "true" ? "TRY (Mock) ↗" : "TRY ↗"}
    </button>`;
}

export function apiCallTemplate() {
  let authHtml;
  if (this.security?.length > 0 && !this.security.every((s) => !s || Object.keys(s).length === 0)) {
    if (this.api_keys.length > 0) {
      authHtml = html`<span class="blue-text">
        ${this.api_keys.length === 1 ? `${this.api_keys[0]?.typeDisplay} in ${this.api_keys[0].in}` : `${this.api_keys.length} API keys applied`}
      </span>`;
    } else if (this.security.some((s) => !s || Object.keys(s).length === 0)) {
      authHtml = html`Optional (None Applied)`;
    } else {
      authHtml = html`Required <span class="red-text">(None Applied)</span>`;
    }
  } else {
    authHtml = html`Not Required`;
  }

  return html`<div class="try-bar" part="wrap-request-btn">
      <div class="try-layout">
        <dl class="try-info" part="try-info">
          ${
            this.serverUrl
              ? html`<dt>API Server</dt>
                  <dd class="try-server-url">${this.serverUrl}</dd>`
              : ""
          }
          <dt>Authentication</dt>
          <dd>${authHtml}</dd>
        </dl>
        <div class="try-actions">
          ${
            // allow-try's terms leave this operation out (utils/try-filter.js): documented, not tryable
            this.allowTry === "disabled"
              ? html`${
                  this.tryDisabledReason
                    ? html`<span class="try-disabled-reason" part="try-disabled-reason">${reasonLines(this.tryDisabledReason)}</span>`
                    : ""
                }<button
                  class="btn btn-primary"
                  part="btn btn-try btn-try-disabled"
                  disabled
                  title="${this.tryDisabledReason || "Try is turned off for this operation"}"
                >
                  TRY DISABLED
                </button>`
              : this.tryStyle === "dialog"
                ? tryDialogActionsTemplate.call(this)
                : html`
          ${
            this.parameters.length > 0 || this.request_body
              ? html`${
                  this.hasExampleToFill
                    ? html`<button
                          class="btn btn-outline"
                          part="btn btn-outline btn-fill btn-fill-example"
                          ?disabled="${this.loading}"
                          @click="${this.onFillRequestData}"
                          title="Fills the request fields with their examples"
                        >
                          FILL EXAMPLE
                        </button>`
                    : ""
                }
                  <button
                    class="btn btn-outline"
                    part="btn btn-outline btn-clear"
                    ?disabled="${this.loading || !this.hasValueToClear}"
                    @click="${this.onClearRequestData}"
                  >
                    CLEAR
                  </button>`
              : ""
          }
          ${
            this.loading
              ? html`<button
                  class="btn btn-outline"
                  part="btn btn-outline btn-stop"
                  title="${this.streaming ? "Stops reading the streamed response; what arrived stays" : "Cancels the request"}"
                  @click="${this.onStopRequestClick}"
                >
                  ${this.streaming ? "STOP" : "CANCEL"}
                </button>`
              : ""
          }
          <button
            class="btn btn-primary"
            part="btn btn-try"
            ?disabled="${this.loading}"
            aria-busy="${this.loading}"
            title="${this.mockServer === "true" ? "The in-browser mock answers this request; it does not reach the server" : ""}"
            @click="${this.onTryClick}"
          >
            ${this.loading ? "TRYING..." : this.mockServer === "true" ? "TRY (Mock)" : "TRY"}
          </button>
              `
          }
        </div>
      </div>
    </div>
    ${
      this.tryStyle === "dialog"
        ? ""
        : html`<div class="row" style="font-size:var(--font-size-small); margin:5px 0">
              ${this.showCurlBeforeTry === "true" ? curlSyntaxTemplate.call(this) : ""}
            </div>
            ${!this.requestPhase || this.requestPhase === "idle" ? "" : apiResponseTabTemplate.call(this)}`
    } `;
}

export default apiCallTemplate;
