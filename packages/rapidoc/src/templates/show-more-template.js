/**
 * "Show more" for content that is cut short. The styles are in tab-styles.js.
 */
import { html } from "lit";
import { keyed } from "lit/directives/keyed.js";

/** The button. A <details>, not a script: it also works in pre-rendered HTML without the element. */
export function showMoreButton(texts) {
  return html`<details class="show-more">
    <summary><span class="more">${texts.showMore}</span><span class="less">${texts.showLess}</span></summary>
  </details>`;
}

/**
 * Content that CSS cuts at --resp-area-height when it is taller, in browsers with scroll-state queries;
 * the others show all of it. `key` is what the content is made from: another one starts cut short again.
 */
export function cutShortTemplate(key, content, texts) {
  return keyed(key, html`<div class="cut-short">${content}${showMoreButton(texts)}</div>`);
}
