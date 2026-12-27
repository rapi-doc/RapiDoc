/**
 * Renders the modal search dialog for full-text search across paths, operation summaries, descriptions, and tags.
 */
import { html } from "lit";
import { directionOf } from "~/utils/language";
export default function advancedSearchDialogTemplate() {
  return html`<dialog id="advanced-search-dialog" class="dialog-box" dir="${directionOf(this)}">
    <header class="dialog-box-header">
      <span class="dialog-box-title">${this.texts.search}</span>
      <button type="button" @click="${(e) => this.onAdvancedSearchClose(e)}">&times;</button>
    </header>
    <div class="dialog-box-content">
      <div class="advanced-search-options">
        <input
          id="input-advanced-search-dialog"
          style="width:100%; padding-inline-end:20px;"
          type="text"
          part="textbox textbox-search-dialog"
          placeholder="${this.texts.searchText}"
          spellcheck="false"
          @keyup="${(e) => this.onAdvancedSearch(e, 400)}"
        />
        <div class="search-options-row">
          <label class="search-option-label" for="search-api-path">
            <input
              type="checkbox"
              part="checkbox checkbox-search-dialog"
              id="search-api-path"
              checked
              @change="${(e) => this.onAdvancedSearch(e, 0)}"
            />
            ${this.texts.searchInPath}
          </label>
          <label class="search-option-label" for="search-api-descr">
            <input
              type="checkbox"
              part="checkbox checkbox-search-dialog"
              id="search-api-descr"
              checked
              @change="${(e) => this.onAdvancedSearch(e, 0)}"
            />
            ${this.texts.searchInDescription}
          </label>
          <label class="search-option-label" for="search-api-params">
            <input
              type="checkbox"
              part="checkbox checkbox-search-dialog"
              id="search-api-params"
              @change="${(e) => this.onAdvancedSearch(e, 0)}"
            />
            ${this.texts.searchInParameters}
          </label>
          <label class="search-option-label" for="search-api-request-body">
            <input
              type="checkbox"
              part="checkbox checkbox-search-dialog"
              id="search-api-request-body"
              @change="${(e) => this.onAdvancedSearch(e, 0)}"
            />
            ${this.texts.searchInRequestBody}
          </label>
          <label class="search-option-label" for="search-api-resp-descr">
            <input
              type="checkbox"
              part="checkbox checkbox-search-dialog"
              id="search-api-resp-descr"
              @change="${(e) => this.onAdvancedSearch(e, 0)}"
            />
            ${this.texts.searchInResponse}
          </label>
        </div>
      </div>
      ${this.advancedSearchMatches?.map(
        (path) => html`
          <div
            class="mono-font small-font-size hover-bg search-match-row"
            style="${path.deprecated ? "filter:opacity(0.5);" : ""}"
            data-content-id="${path.elementId}"
            tabindex="0"
            @click="${(e) => {
              this.searchVal = ""; // clear quick filter if applied
              this.shadowRoot.getElementById("advanced-search-dialog").close();
              this.requestUpdate();
              this.scrollToEventTarget(e, true);
            }}"
          >
            <span class="upper bold-text method-fg ${path.method}">${path.method}</span>
            <span class="spec-text">${path.path}</span>
            <span class="regular-font gray-text">${path.summary}</span>
          </div>
        `,
      )}
    </div>
  </dialog>`;
}
