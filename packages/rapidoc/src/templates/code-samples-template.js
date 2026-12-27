/**
 * Renders multi-language code snippets and custom x-codeSamples / x-code-samples tab panels.
 */
import { html } from "lit";
import { keyed } from "lit/directives/keyed.js";

import { copyToClipboard } from "~/utils/common-utils";
import { scheduleHighlight } from "~/utils/highlighter";

// A sample longer than this shows its first 15 lines (tab-styles.js) and "Show more". The difference is on
// purpose: a button that hides only a line or two is not worth it.
const LONG_SAMPLE_LINES = 20;

const isLong = (source) =>
  String(source ?? "")
    .trimEnd()
    .split("\n").length > LONG_SAMPLE_LINES;

export default function codeSamplesTemplate(xCodeSamples, texts) {
  // The open tab and "Show more" are only in the DOM, which focused mode uses again for the next operation:
  // keyed() gives each operation its own, so it starts with its first tab, cut short.
  return keyed(
    xCodeSamples,
    html` <div class="code-samples-container">
    <h4 class="rapidoc-heading label-heading table-title top-gap" part="heading heading-4">${texts.codeSamples}</h4>
    <div
      part="tab-panel"
      class="tab-panel col"
      @click="${(e) => {
        if (!e.target.classList.contains("tab-btn")) {
          return;
        }
        const clickedTab = e.target.dataset.tab;

        const tabButtons = [...e.currentTarget.querySelectorAll(".tab-btn")];
        const tabContents = [...e.currentTarget.querySelectorAll(".tab-content")];
        tabButtons.forEach((tabBtnEl) =>
          tabBtnEl.classList[tabBtnEl.dataset.tab === clickedTab ? "add" : "remove"]("active"),
        );
        tabContents.forEach((tabBodyEl) => {
          tabBodyEl.style.display = tabBodyEl.dataset.tab === clickedTab ? "block" : "none";
        });
        scheduleHighlight(e.currentTarget.getRootNode()?.host?.shadowRoot || e.currentTarget);
      }}"
    >
      <div part="tab-btn-row" class="tab-buttons row" style="width:100%; overflow:auto;">
        ${xCodeSamples.map((v, i) => html`<button part="tab-btn" class="tab-btn ${i === 0 ? "active" : ""}" data-tab="${v.lang}${i}">${v.label || v.lang}</button>`)}
      </div>
      ${xCodeSamples.map(
        (v, i) =>
          html`<div class="tab-content m-markdown" style="display:${i === 0 ? "block" : "none"}" data-tab="${v.lang}${i}">
            <button
              class="btn btn-sm btn-outline toolbar-btn"
              part="btn btn-outline btn-copy"
              @click="${(e) => {
                copyToClipboard(v.source, e, texts);
              }}"
            >
              ${texts.copy}
            </button>
            <pre><code class="language-${v.lang?.toLowerCase()}">${v.source}</code></pre>
            ${
              // <details> rather than a script: it also works in pre-rendered HTML without the element
              isLong(v.source)
                ? html`<details class="show-more">
                    <summary><span class="more">${texts.showMore}</span><span class="less">${texts.showLess}</span></summary>
                  </details>`
                : ""
            }
          </div>`,
      )}
    </div>
  </div>`,
  );
}
