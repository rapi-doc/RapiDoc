/**
 * Renders the interactive API response panel (status, headers, body, blob actions),
 * live cURL preview/copy, and the execute/Try action controls for <api-request>.
 */
import { html } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { copyToClipboard, downloadResource, viewResource } from "~/utils/common-utils";
import { requestStatusText, SLOW_AFTER_MS } from "~/utils/request-status";
import { fill, fillHtml, schemeTitle, textsOf } from "~/utils/language";

export function curlSyntaxTemplate(display = "flex") {
  return html`
    <div class="col m-markdown" style="flex:1; display:${display}; position:relative; max-width: 100%;">
      <button
        class="btn btn-sm btn-outline toolbar-btn"
        style="position:absolute; top:12px; inset-inline-end:8px"
        @click="${(e) => {
          copyToClipboard(this.curlSyntax.trim().replace(/\\$/, ""), e, this.texts);
        }}"
        part="btn btn-outline btn-copy"
      >
        ${this.texts.copy}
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
  const statusLine = requestStatusText(
    {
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
    },
    this.texts,
  );
  const slow = this.requestPhase === "waiting" && this.requestElapsedMs >= SLOW_AFTER_MS;
  // The response area stays in place from TRY to the response, empty while waiting
  // One row, one line: the spinner while open, the response status, then the status line
  return html` <div
      class="row response-status-row"
      style="font-size:var(--font-size-small); margin:5px 0; justify-content:space-between; align-items:center;"
    >
      <div class="response-status">
        ${this.loading ? html`<span class="response-spinner ${slow ? "slow" : ""}" part="response-spinner" aria-hidden="true"></span>` : ""}
        ${this.responseMessage === "" ? "" : html`<span class="response-message ${this.responseStatus}">${fillHtml(this.texts.responseStatusIs, { status: this.responseMessage })}</span>`}
        ${statusLine ? html`<span class="response-status-line" part="response-status-line">${this.responseMessage === "" ? "" : "· "}${statusLine}</span>` : ""}
      </div>
      <button class="btn btn-outline" part="btn btn-outline btn-clear-response" @click="${this.clearResponseData}">${this.texts.clearResponse}</button>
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
          ${this.texts.responseTab}
        </button>
        <button part="tab-btn" class="tab-btn ${this.activeResponseTab === "headers" ? "active" : ""}" data-tab="headers">
          ${this.texts.responseHeadersTab}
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
                ${this.texts.download}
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
                      ${this.texts.viewInNewTab}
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
                  copyToClipboard(this.responseText, e, this.texts);
                }}"
                part="btn btn-outline btn-copy"
              >
                ${this.texts.copy}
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
            copyToClipboard(this.responseHeaders, e, this.texts);
          }}"
          part="btn btn-outline btn-copy"
        >
          ${this.texts.copy}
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
 * "Try is off for" / "operations tagged pending-implementation". The operations are where the text has
 * `{operations}`, which in some languages is first, or in the middle (three lines).
 * A detail longer than one line (a long path, many include terms) becomes "this operation"; the
 * button's tooltip keeps the whole reason.
 */
export function reasonLines(reason, texts = textsOf()) {
  const lines = (text, detail) =>
    text
      .split("{operations}")
      .flatMap((part, i) => (i > 0 ? [detail, part] : [part]))
      .filter((line) => line.trim())
      .map((line) => html`<span>${line.trim()}</span>`);
  for (const text of [texts.tryOffFor, texts.tryOnlyFor]) {
    const [before, after = ""] = text.split("{operations}");
    if (!reason.startsWith(before) || !reason.endsWith(after)) continue;
    const detail = reason.slice(before.length, reason.length - after.length);
    return detail.length > REASON_DETAIL_MAX
      ? lines(texts.tryOffFor, texts.thisOperation)
      : lines(text, detail);
  }
  return reason;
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
          title="${this.texts.reopenTryDialog}"
          @click="${this.openTryDialog}"
        >
          ${this.texts.lastResponse} <strong>${last.status ? `${last.status} ${last.statusText || ""}` : last.statusText}</strong>${last.ms ? ` · ${last.ms} ms` : ""}
        </button>`
      : ""
  }<button
      class="btn btn-primary"
      part="btn btn-try"
      aria-haspopup="dialog"
      title="${this.mockServer === "true" ? this.texts.openTryDialogMock : this.texts.openTryDialog}"
      @click="${this.openTryDialog}"
    >
      ${this.mockServer === "true" ? this.texts.tryMock : this.texts.try} ↗
    </button>`;
}

export function apiCallTemplate() {
  let authHtml;
  if (this.security?.length > 0 && !this.security.every((s) => !s || Object.keys(s).length === 0)) {
    if (this.api_keys.length > 0) {
      authHtml = html`<span class="blue-text">
        ${
          this.api_keys.length === 1
            ? fill(this.texts.schemeIn, {
                scheme: schemeTitle(this.api_keys[0], this.texts),
                place: this.api_keys[0].in,
              })
            : fill(this.texts.keysAppliedToTry, { count: this.api_keys.length })
        }
      </span>`;
    } else if (this.security.some((s) => !s || Object.keys(s).length === 0)) {
      authHtml = html`${this.texts.authOptional} ${this.texts.noneApplied}`;
    } else {
      authHtml = html`${this.texts.authRequired} <span class="red-text">${this.texts.noneApplied}</span>`;
    }
  } else {
    authHtml = html`${this.texts.authNotRequired}`;
  }

  return html`<div class="try-bar" part="wrap-request-btn">
      <div class="try-layout">
        <dl class="try-info" part="try-info">
          ${
            this.serverUrl
              ? html`<dt>${this.texts.apiServer}</dt>
                  <dd class="try-server-url">${this.serverUrl}</dd>`
              : ""
          }
          <dt>${this.texts.authentication}</dt>
          <dd>${authHtml}</dd>
        </dl>
        <div class="try-actions">
          ${
            // allow-try's terms leave this operation out (utils/try-filter.js): documented, not tryable
            this.allowTry === "disabled"
              ? html`${
                  this.tryDisabledReason
                    ? html`<span class="try-disabled-reason" part="try-disabled-reason">${reasonLines(this.tryDisabledReason, this.texts)}</span>`
                    : ""
                }<button
                  class="btn btn-primary"
                  part="btn btn-try btn-try-disabled"
                  disabled
                  title="${this.tryDisabledReason || this.texts.tryOff}"
                >
                  ${this.texts.tryDisabled}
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
                          title="${this.texts.fillExampleHint}"
                        >
                          ${this.texts.fillExample}
                        </button>`
                    : ""
                }
                  <button
                    class="btn btn-outline"
                    part="btn btn-outline btn-clear"
                    ?disabled="${this.loading || !this.hasValueToClear}"
                    @click="${this.onClearRequestData}"
                  >
                    ${this.texts.clear}
                  </button>`
              : ""
          }
          ${
            this.loading
              ? html`<button
                  class="btn btn-outline"
                  part="btn btn-outline btn-stop"
                  title="${this.streaming ? this.texts.stopHint : this.texts.cancelHint}"
                  @click="${this.onStopRequestClick}"
                >
                  ${this.streaming ? this.texts.stop : this.texts.cancel}
                </button>`
              : ""
          }
          <button
            class="btn btn-primary"
            part="btn btn-try"
            ?disabled="${this.loading}"
            aria-busy="${this.loading}"
            title="${this.mockServer === "true" ? this.texts.tryMockHint : ""}"
            @click="${this.onTryClick}"
          >
            ${this.loading ? this.texts.trying : this.mockServer === "true" ? this.texts.tryMock : this.texts.try}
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
