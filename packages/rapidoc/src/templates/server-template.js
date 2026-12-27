/**
 * Renders the API server selector dropdown and server variable configuration form.
 */
import { html } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { sanitizeHTML } from "../utils/sanitize.js";
import { marked } from "marked";
import { resolveServer } from "../utils/spec-parser.js";
import { sectionGapClass } from "~/utils/render-style";
import { fill } from "~/utils/language";

export function setApiServer(serverUrl) {
  const serverObj = this.resolvedSpec?.servers.find((s) => s.url === serverUrl);
  if (!serverObj) {
    return false;
  }
  this.selectedServer = serverObj;
  this.requestUpdate();
  this.dispatchEvent(
    new CustomEvent("api-server-change", {
      bubbles: true,
      composed: true,
      detail: {
        selectedServer: serverObj,
      },
    }),
  );
  return true;
}

function onApiServerVarChange(e, serverObj) {
  // The variables render as a list, <ul class="server-vars">
  const inputEls = [...e.currentTarget.closest(".server-vars").querySelectorAll("input, select")];
  const values = Object.fromEntries(inputEls.map((v) => [v.dataset.var, v.value]));
  // Resolved after the variables are replaced: a variable can hold a relative path or a full URL
  serverObj.computedUrl = resolveServer(
    serverObj,
    this.resolvedSpec?.specLocation,
    values,
  ).computedUrl;
  this.requestUpdate();
}

function serverVarsTemplate() {
  return this.selectedServer && this.selectedServer.variables
    ? html`
        <h3 class="rapidoc-heading label-heading table-title" part="heading heading-3">${this.texts.serverVariables}</h3>
        <div class="param-list-container">
          <ul class="param-list server-vars" part="param-list" role="list">
            ${Object.entries(this.selectedServer.variables).map(
              (kv) => html`
                <li class="param" part="param">
                  <div class="param-label" part="param-label">
                    <div class="param-name" part="param-name">${kv[0]}</div>
                  </div>
                  <div class="param-input" part="param-input">
                    ${
                      kv[1].enum
                        ? html` <select
                            data-var="${kv[0]}"
                            @input=${(e) => {
                              onApiServerVarChange.call(this, e, this.selectedServer);
                            }}
                          >
                            ${Object.entries(kv[1].enum).map((e) =>
                              kv[1].default === e[1]
                                ? html`<option selected label=${e[1]} value=${e[1]}></option>`
                                : html`<option label=${e[1]} value=${e[1]}></option>`,
                            )}
                          </select>`
                        : html` <input
                            type="text"
                            part="textbox textbox-server-var"
                            spellcheck="false"
                            data-var="${kv[0]}"
                            value="${kv[1].default}"
                            @input=${(e) => {
                              onApiServerVarChange.call(this, e, this.selectedServer);
                            }}
                          />`
                    }
                  </div>
                  ${
                    kv[1].description
                      ? html`<div class="param-details" part="param-details">
                          <div class="m-markdown-small">${unsafeHTML(sanitizeHTML(marked(kv[1].description)))}</div>
                        </div>`
                      : ""
                  }
                </li>
              `,
            )}
          </ul>
        </div>
      `
    : "";
}

export default function serverTemplate() {
  if (!this.resolvedSpec || this.resolvedSpec.specLoadError) {
    return "";
  }
  return html`<section
    id="servers"
    part="section-servers"
    style="margin-top:24px; margin-bottom:24px;"
    class="regular-font observe-me ${sectionGapClass(this.renderStyle)}"
  >
    <h2 part="section-servers-title heading heading-2" class="rapidoc-heading sub-title" style="display:flex; align-items:center; gap:8px;">
      ${this.texts.apiServer}
      ${
        this.mockServer === "true"
          ? html`<span class="mock-active" title="${this.texts.mockingHint}">
              <span class="mock-pulse" aria-hidden="true"></span>
              <span class="mock-label">${this.texts.mocking}</span>
            </span>`
          : ""
      }
    </h2>
    <div class="mono-font" style="margin: 12px 0; font-size:calc(var(--font-size-small) + 1px);">
      ${
        !this.resolvedSpec.servers || this.resolvedSpec.servers?.length === 0
          ? ""
          : html`<div class="server-list ${this.resolvedSpec.servers.some((s) => s.name) ? "with-names" : ""}">
              ${this.resolvedSpec?.servers.map(
                (server, i) => html`
                  <div class="server-opt-row">
                    <input
                      type="radio"
                      name="api_server"
                      id="srvr-opt-${i}"
                      value="${server.url}"
                      @change=${() => {
                        setApiServer.call(this, server.url);
                      }}
                      .checked="${this.selectedServer.url === server.url}"
                    />
                    ${
                      // OpenAPI 3.2 server name: its own column, so the URLs line up
                      this.resolvedSpec.servers.some((s) => s.name)
                        ? html`<label for="srvr-opt-${i}" class="server-name">${server.name || ""}</label>`
                        : ""
                    }
                    <label for="srvr-opt-${i}">
                      <span class="spec-text">${server.url}</span> ${server.description ? html`- <span class="regular-font">${unsafeHTML(sanitizeHTML(marked.parseInline(server.description)))} </span>` : ""}
                    </label>
                  </div>
                `,
              )}
            </div>`
      }
      <div class="table-title primary-text" part="label-selected-server">
        ${fill(this.texts.selectedServer, { server: this.selectedServer?.computedUrl || this.texts.none })}
      </div>
    </div>
    <slot name="servers"></slot>
    ${serverVarsTemplate.call(this)}
  </section>`;
}
