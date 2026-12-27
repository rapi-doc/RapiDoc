/**
 * Renders the top-level main layout shell, orchestrating header, navbar, content panels, and modal dialogs based on renderStyle.
 */
import { html } from "lit";

// Templates
import expandedEndpointTemplate from "~/templates/expanded-endpoint-template";
import focusedEndpointTemplate from "~/templates/focused-endpoint-template";
import tagPageTemplate from "~/templates/tag-page-template";
import overviewTemplate from "~/templates/overview-template";
import endpointTemplate from "~/templates/endpoint-template";
import serverTemplate from "~/templates/server-template";
import securitySchemeTemplate, {
  securitySchemeItemTemplate,
} from "~/templates/security-scheme-template";
import headerTemplate from "~/templates/header-template";
import { tryAnywhere } from "~/utils/try-filter";
import navbarTemplate from "~/templates/navbar-template";
import advancedSearchDialogTemplate from "~/templates/advanced-search-dialog-template";
import componentsTemplate from "~/templates/components-template";
import downloadsTemplate from "~/templates/downloads-template";
import "~/components/api-try-dialog";
import { isExpandedStyle } from "~/utils/render-style";
import { directionOf, fillHtml, specErrorText } from "~/utils/language";

export default function mainBodyTemplate(isMini = false, pathsExpanded = false) {
  if (!this.resolvedSpec) {
    // Nothing given to show: say how to give it. Delayed by CSS, so a page that loads the spec
    // from script (a <rapi-flow> with its URL box, say) never shows it
    if (!this.specUrl && !this.loading) {
      return html`<p class="no-spec" part="no-spec" role="status">
        ${fillHtml(this.texts.noSpec, {
          attribute: html`<code>spec-url</code>`,
          method: html`<code>loadSpec()</code>`,
        })}
      </p>`;
    }
    return "";
  }
  if (this.resolvedSpec.specLoadError) {
    return html` <div id="spec-not-found">${specErrorText(this.resolvedSpec, this.texts)}</div>`;
  }

  if (this.resolvedSpec.isSpecLoading) {
    return html` <main class="main-content regular-font" part="section-main-content">
      <slot></slot>
      <div class="main-content-inner--${this.renderStyle}-mode">
        <div class="loader"></div>
      </div>
    </main>`;
  }

  return html` <slot name="fixed-header"></slot>
    <!-- Header -->
    ${this.showHeader === "false" ? "" : headerTemplate.call(this)}

    <!-- Advanced Search -->
    ${this.allowAdvancedSearch === "false" ? "" : advancedSearchDialogTemplate.call(this)}

    <!-- try-style="dialog": one Try dialog, opened by the operations' TRY buttons -->
    ${
      this.tryStyle === "dialog" && tryAnywhere(this.allowTry) === "true"
        ? html`<api-try-dialog
            dir="${directionOf(this)}"
            .config="${this.config}"
            .texts="${this.texts}"
            fetch-credentials="${this.fetchCredentials}"
            fill-request-fields-with-example="${this.fillRequestFieldsWithExample}"
            @try-dialog-close="${(e) => this.onTryDialogClose(e)}"
            @try-dialog-setup-auth="${(e) => this.onTryDialogSetupAuth(e)}"
            exportparts="try-dialog:try-dialog, try-dialog-header:try-dialog-header, try-dialog-request:try-dialog-request,
              try-dialog-response:try-dialog-response, btn:btn, btn-try:btn-try, btn-try-send:btn-try-send, btn-stop:btn-stop"
          ></api-try-dialog>
          ${tryAuthDialogTemplate.call(this)}`
        : ""
    }

    <div id="the-main-body" class="body ${this.showSideNav === "floating" ? "nav-floating" : ""} ${this.cssClasses}" dir="${directionOf(this)}">
      <!-- Side Nav -->
      ${
        isExpandedStyle(this.renderStyle) &&
        (this.showSideNav === "true" || this.showSideNav === "floating") &&
        this.resolvedSpec
          ? navbarTemplate.call(this)
          : ""
      }

      <!-- Main Content -->
      <main class="main-content regular-font" tabindex="-1" part="section-main-content">
        <slot></slot>
        <div class="main-content-inner--${this.renderStyle}-mode">
          ${
            this.loading === true
              ? html`<div class="loader"></div>`
              : html` ${
                  this.loadFailed === true
                    ? html`<div style="text-align: center;margin: 16px;">${this.texts.specLoadFailed}</div>`
                    : html`
                        <div
                          class="operations-root"
                          @click="${(e) => {
                            this.handleHref(e);
                          }}"
                          @try-dialog-open="${(e) => this.onTryDialogOpen(e)}"
                        >
                          ${
                            this.renderStyle === "focused"
                              ? html`${this.showInfo === "false" ? downloadsTemplate.call(this) : ""}${focusedEndpointTemplate.call(this)}`
                              : this.renderStyle === "tag"
                                ? tagPageTemplate.call(this)
                                : html`
                                  ${this.showInfo === "true" ? overviewTemplate.call(this) : ""} ${downloadsTemplate.call(this)}
                                  ${this.allowServerSelection === "true" ? serverTemplate.call(this) : ""}
                                  ${this.allowAuthentication === "true" ? securitySchemeTemplate.call(this, tryAnywhere(this.allowTry)) : ""}
                                  <div id="operations-top" class="observe-me">
                                    <slot name="operations-top"></slot>
                                  </div>
                                  ${
                                    this.renderStyle === "read"
                                      ? expandedEndpointTemplate.call(this)
                                      : endpointTemplate.call(this, isMini, pathsExpanded)
                                  }
                                  ${this.showComponents === "true" ? componentsTemplate.call(this) : ""}
                                `
                          }
                        </div>
                      `
                }`
          }
        </div>
        <slot name="footer"></slot>
      </main>
    </div>`;
}

/**
 * try-style="dialog": the Authorize modal a scheme's "Set up" opens over the Try dialog. It shows
 * the scheme as the Authentication section does, so what is set here applies to every operation.
 */
function tryAuthDialogTemplate() {
  const scheme = this.tryAuthSchemeId
    ? this.resolvedSpec?.securitySchemes?.find((v) => v.securitySchemeId === this.tryAuthSchemeId)
    : null;
  const close = (e) => e.target.closest("dialog")?.close();
  return html`<dialog
    id="try-auth-dialog"
    class="try-auth-dialog"
    dir="${directionOf(this)}"
    part="try-auth-dialog"
    aria-labelledby="try-auth-title"
    @close="${() => this.onTryAuthClose()}"
    @click="${(e) => {
      if (e.target === e.currentTarget) e.currentTarget.close();
    }}"
  >
    <div class="try-auth-head">
      <h2 id="try-auth-title" class="try-auth-title">${this.texts.authorize}</h2>
      <button type="button" class="try-auth-x" aria-label="${this.texts.close}" @click="${close}">×</button>
    </div>
    <p class="try-auth-note">
      ${this.persistAuth === "true" ? this.texts.appliesToAllRemembered : this.texts.appliesToAll}
    </p>
    ${scheme ? html`<ul class="auth-list" role="list">${securitySchemeItemTemplate.call(this, scheme, "true", { inModal: true })}</ul>` : ""}
    <div class="try-auth-foot">
      <button type="button" class="btn btn-primary" part="btn btn-primary" @click="${close}">${this.texts.done}</button>
    </div>
  </dialog>`;
}
