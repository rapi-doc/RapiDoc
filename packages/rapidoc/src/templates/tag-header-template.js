/**
 * Renders a tag's title, its `tag--{tag-name}` slot and its description (`read`, `focused` and `tag`).
 */
import { fixRenderedAnchorLinks } from "~/utils/markdown-utils";
import { html, nothing } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { sanitizeHTML } from "../utils/sanitize.js";
import { marked } from "marked";
import Slugger from "github-slugger";
import { tagTitle } from "~/utils/language";

/** Gives a tag description's headings the ids the sidebar links to (info-description-headings-in-navbar) */
function headingRenderer(tagElementId) {
  const slugger = new Slugger();
  const renderer = new marked.Renderer();
  renderer.heading = ({ text, depth }) =>
    `<h${depth} class="observe-me" id="${tagElementId}--${slugger.slug(text)}">${text}</h${depth}>`;
  fixRenderedAnchorLinks(renderer);
  return renderer;
}

/**
 * @param {object} tag
 * @param {string} [titleId] - The title's id, when no element around it has the tag's id
 */
export default function tagHeaderTemplate(tag, titleId) {
  return html`
    <h2 id="${titleId || nothing}" class="rapidoc-heading title tag" part="section-tag-title label-tag-title heading heading-2">
      ${tagTitle(tag, this.texts)}
    </h2>
    <slot name="${tag.elementId}"></slot>
    ${
      tag.description
        ? html`<div class="m-markdown regular-font">
            ${unsafeHTML(
              sanitizeHTML(
                marked(
                  tag.description,
                  this.infoDescriptionHeadingsInNavBar === "true"
                    ? { renderer: headingRenderer(tag.elementId) }
                    : undefined,
                ),
              ),
            )}
          </div>`
        : ""
    }
  `;
}
