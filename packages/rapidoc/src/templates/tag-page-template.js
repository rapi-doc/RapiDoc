/**
 * render-style="tag": one page at a time. A tag's page has the tag's documentation and then all its
 * operations in full; the overview, servers and authentication share a page, and components have one.
 */
import { html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { marked } from "marked";
import { firstLineHtml } from "../utils/markdown-utils.js";
import { sanitizeHTML } from "../utils/sanitize.js";
import {
  pageOfLink,
  specPages,
  startPage,
  tagContext,
  tagTree,
  visibleOperations,
} from "~/utils/spec-navigation";
import { expandedEndpointBodyTemplate } from "~/templates/expanded-endpoint-template";
import tagHeaderTemplate from "~/templates/tag-header-template";
import introTemplate from "~/templates/intro-template";
import downloadsTemplate from "~/templates/downloads-template";
import componentsTemplate from "~/templates/components-template";
import { sectionGapClass } from "~/utils/render-style";
import { countText, fill, tagTitle } from "~/utils/language";

/** The pages of a <rapi-doc>, in the order of its sidebar */
export function pagesOf(host) {
  return specPages(
    host.resolvedSpec,
    {
      info: host.showInfo === "true",
      servers: host.allowServerSelection === "true",
      auth: host.allowAuthentication === "true",
      components: host.showComponents === "true",
    },
    host.texts,
  );
}

/** The address of a section: `#id`, or the one a sidebar outside the component has for it (bindNavBar) */
const hrefOf = (host, id) => host.sectionHref?.(id) ?? `#${id}`;

const METHOD_ORDER = ["get", "post", "put", "patch", "delete"];

function operationCountTemplate(operations, texts) {
  const counts = new Map(METHOD_ORDER.map((method) => [method, 0]));
  for (const { method } of operations) counts.set(method, (counts.get(method) || 0) + 1);
  // The build removes white space between elements: the spaces are values
  return html`<p class="tag-operations-count" part="section-tag-operations">
    ${countText(texts, "operation", operations.length)}${[...counts]
      .filter(([, count]) => count > 0)
      .map(
        ([method, count]) =>
          html`${" · "}<span class="tag-operations-method">${count}${" "}<span class="method-fg ${method}">${method.toUpperCase()}</span></span>`,
      )}
  </p>`;
}

function operationListTemplate(host, operations) {
  return html`<ul class="tag-operations-list" part="section-tag-operations" role="list">
    ${operations.map(
      (op) => html`<li>
        <a href="${hrefOf(host, op.elementId)}" data-section-id="${op.elementId}">
          <span class="method-fg bold-text ${op.method}">${op.method.toUpperCase()}</span>
          <span class="tag-operations-path spec-text mono-font">${op.path}</span>
          <span class="tag-operations-summary">${op.summary || op.shortSummary}</span>
        </a>
      </li>`,
    )}
  </ul>`;
}

/**
 * One chip per operation: its method and summary, or its path without one (`shortSummary` can start with
 * the method). The tooltip has both in full: a long name is cut.
 */
function operationChipsTemplate(host, operations) {
  return html`<ul class="tag-chips tag-chips-columns" part="section-tag-operations" role="list">
    ${operations.map((op) => {
      const address = `${op.method.toUpperCase()} ${op.path}`;
      return html`<li>
        <a class="tag-chip" part="tag-chip" href="${hrefOf(host, op.elementId)}" data-section-id="${op.elementId}" title="${op.summary ? `${op.summary}\n${address}` : address}">
          <span class="method-fg bold-text ${op.method}">${op.method.toUpperCase()}</span>
          <span class="tag-chip-name">${op.summary || op.path}</span>
        </a>
      </li>`;
    })}
  </ul>`;
}

/** Below the tag's description (show-tag-operations) */
export function tagOperationsTemplate(operations) {
  // In focused mode the operations are not on the page, so a single one is worth showing too
  const least = this.renderStyle === "focused" ? 1 : 2;
  if (operations.length < least || this.showTagOperations === "false") return "";
  if (this.showTagOperations === "list") return operationListTemplate(this, operations);
  if (this.showTagOperations === "chips") return operationChipsTemplate(this, operations);
  return operationCountTemplate(operations, this.texts);
}

/** At the top of a page: a small link to the one before it, for a reader who scrolls up to the start */
export function previousTemplate(host, pages, page) {
  const previous = pages[pages.indexOf(page) - 1];
  if (!previous) return "";
  return html`<a class="tag-previous" part="tag-pagination-top" href="${hrefOf(host, previous.id)}" data-section-id="${previous.id}" aria-label="${fill(host.texts.previousPage, { page: previous.label })}">
    <span class="tag-pagination-arrow" aria-hidden="true">←</span>${" "}${previous.label}
  </a>`;
}

function tagTemplate(page, pages) {
  const { tag } = page;
  const operations = visibleOperations(tag);
  const { parents, introductions } = tagContext(pages, tag);
  return html`
    <section id="${tag.elementId}" part="section-tag" class="regular-font section-gap--read-mode observe-me">
      <div class="tag-top">
      ${previousTemplate(this, pages, page)}
      ${
        parents.length > 0
          ? html`<p class="tag-parents" part="section-tag-parents">
              ${parents.map(
                ({ label, pageId }) =>
                  html`${pageId ? html`<a href="${hrefOf(this, pageId)}" data-section-id="${pageId}">${label}</a>` : label}${" › "}`,
              )}<span>${tagTitle(tag, this.texts)}</span>
            </p>`
          : ""
      }
      </div>
      ${introductions.map(
        ({
          label,
          description,
          elementId,
        }) => html`<div class="tag-introduction" id="${elementId || nothing}" part="section-tag-group">
          <h2 class="rapidoc-heading title tag-group" part="section-tag-group-title heading heading-2">${label}</h2>
          <div class="m-markdown tag-group-description">${unsafeHTML(sanitizeHTML(marked(description)))}</div>
        </div>`,
      )}
      ${tagHeaderTemplate.call(this, tag)} ${tagOperationsTemplate.call(this, operations)}
    </section>
    ${
      operations.length > 0
        ? html`<section class="regular-font section-gap--read-mode" part="section-operations-in-tag">
            ${operations.slice(0, this.operationLimit).map((op, idx) => expandedEndpointBodyTemplate.call(this, op, tag.name, tag.description, idx === 0))}
          </section>`
        : ""
    }
  `;
}

/** The first paragraph of a description as text: the row it is in is a link, so it can't have links */
function firstParagraph(description) {
  const paragraph = marked.lexer(description || "").find((token) => token.type === "paragraph");
  return paragraph ? sanitizeHTML(firstLineHtml(paragraph).replace(/<[^>]*>/g, "")) : "";
}

/**
 * Whether a description has something its row leaves out, whatever the width: another block, a list, a
 * table. Whether the row cuts its text is measured on the page (`isTagListCut` of the element).
 */
function isMoreThanRow(description) {
  const blocks = marked
    .lexer(description || "")
    .filter(({ type }) => type !== "space" && type !== "def");
  if (blocks.length === 0) return false;
  if (blocks.length > 1 || blocks[0].type !== "paragraph") return true;
  return firstParagraph(description).trim() === ""; // no text: only an image
}

/** One tag of the list with those below it, on one line until the list is expanded. A parent without a page of its own is text, not a link. */
function tagListItemTemplate(host, { label, description, tag, children }, isExpanded) {
  // In full, a description can have links, tables and lists: it is below the row, not in its link
  const isOpen = isExpanded && Boolean(description);
  const count = visibleOperations(tag).length;
  const row = html`<span class="tag-list-name" title="${isExpanded ? nothing : label}">${label}</span>
    ${isOpen ? "" : html`<span class="tag-list-description">${unsafeHTML(firstParagraph(description))}</span>`}
    ${count > 0 ? html`<span class="tag-list-count">${countText(host.texts, "operation", count)}</span>` : ""}`;
  const rowClass = `tag-list-row ${isOpen ? "open" : ""}`;
  return html`<li>
    ${
      tag
        ? html`<a class="${rowClass}" href="${hrefOf(host, tag.elementId)}" data-section-id="${tag.elementId}">${row}</a>`
        : html`<div class="${rowClass}">${row}</div>`
    }
    ${isOpen ? html`<div class="m-markdown tag-list-markdown">${unsafeHTML(sanitizeHTML(marked(description)))}</div>` : ""}
    ${children.length > 0 ? html`<ul class="tag-list-children" role="list">${children.map((child) => tagListItemTemplate(host, child, isExpanded))}</ul>` : ""}
  </li>`;
}

/** In place of the list of tags: "80 tags · 644 operations · 12 webhooks" */
function tagCountTemplate(host, tags) {
  // An operation in several tags is one operation
  const operations = new Map();
  for (const op of tags.flatMap(visibleOperations)) {
    operations.set(`${op.isWebhook ? "webhook " : ""}${op.method} ${op.path}`, op);
  }
  const webhooks = [...operations.values()].filter((op) => op.isWebhook).length;
  const counts = [
    [tags.length, "tag"],
    [operations.size - webhooks, "operation"],
    [webhooks, "webhook"],
  ];
  const text = counts
    .filter(([count]) => count > 0)
    .map(([count, name]) => countText(host.texts, name, count))
    .join(" · ");
  return html`<section class="regular-font ${sectionGapClass(host.renderStyle)}" part="section-tag-list">
    <p class="tag-operations-count">${text}</p>
  </section>`;
}

/** A list has more to read per tag; from this many tags on, `show-tag-list="auto"` shows chips */
const AUTO_CHIPS_FROM = 16;

/** Every tag of the tree that has a page, in order and on one level, each with the names of its parents */
function flatTags(nodes, parents = []) {
  return nodes.flatMap((node) => [
    ...(node.tag ? [{ ...node, parents }] : []),
    ...flatTags(node.children, [...parents, node.label]),
  ]);
}

/**
 * One tag as a chip with its number of operations, on one line. A nested tag has its parents' names in
 * front ("Sales / Orders"); when the chip is too long, they are cut first, then the name. The whole name is
 * in the title.
 */
function tagChipTemplate(host, { label, tag, parents }) {
  const count = visibleOperations(tag).length;
  const name = [...parents, label].join(" / ");
  return html`<li>
    <a class="tag-chip tag-shape" part="tag-chip" href="${hrefOf(host, tag.elementId)}" data-section-id="${tag.elementId}" title="${name}" aria-label="${count > 0 ? `${name} ${countText(host.texts, "operation", count)}` : name}">
      <span class="tag-chip-name">${parents.length > 0 ? html`<span class="tag-chip-parents">${parents.join(" / ")}</span><span class="tag-chip-separator">${" / "}</span>` : ""}<span class="tag-chip-label">${label}</span></span>
      ${count > 0 ? html`<span class="tag-chip-count">${count}</span>` : ""}
    </a>
  </li>`;
}

/**
 * Nested tags as chips: a card for each tag of the first level, with its name, the first line of its
 * description and every tag below it as a chip. The name is a link when the tag has a page of its own.
 */
function tagCardTemplate(host, node) {
  const count = visibleOperations(node.tag).length;
  const description = firstParagraph(node.description);
  const chips = flatTags(node.children);
  return html`<li class="tag-card" part="tag-card">
    <div class="tag-card-title" part="tag-card-title">
      ${
        node.tag
          ? html`<a href="${hrefOf(host, node.tag.elementId)}" data-section-id="${node.tag.elementId}">${node.label}</a>`
          : node.label
      }
      ${count > 0 ? html`<span class="tag-chip-count">${count}</span>` : ""}
    </div>
    ${description ? html`<p class="tag-card-description">${unsafeHTML(description)}</p>` : ""}
    ${chips.length > 0 ? html`<ul class="tag-chips" role="list">${chips.map((chip) => tagChipTemplate(host, chip))}</ul>` : ""}
  </li>`;
}

/** At the end of the first page (show-tag-list): every tag, at its own level of the hierarchy, or a count */
export function tagListTemplate(pages) {
  if (this.showTagList === "false" || this.showInfo !== "true") return "";
  const tags = pages.filter((page) => page.tag).map((page) => page.tag);
  if (tags.length < 2) return "";
  if (this.showTagList === "count") return tagCountTemplate(this, tags);
  const tree = tagTree(this.resolvedSpec, this.texts);
  // auto: chips for many tags, but the list whenever tags are nested, since only it shows the levels
  const isNested = tree.some((node) => node.children.length > 0);
  const asChips =
    this.showTagList === "chips" ||
    (this.showTagList === "auto" && !isNested && tags.length >= AUTO_CHIPS_FROM);
  if (asChips) {
    return html`<section class="regular-font ${sectionGapClass(this.renderStyle)}" part="section-tag-list">
      <h2 class="rapidoc-heading sub-title" part="section-tag-list-title heading heading-2">${this.texts.tags}</h2>
      ${
        isNested
          ? html`<ul class="tag-cards" role="list">${tree.map((node) => tagCardTemplate(this, node))}</ul>`
          : html`<ul class="tag-chips" role="list">${flatTags(tree).map((node) => tagChipTemplate(this, node))}</ul>`
      }
    </section>`;
  }
  // The button for whole descriptions is there only when one has more to show, and not in plain HTML
  // (@rapidoc/prerender), where no element answers a click
  const hasMore = (nodes) =>
    nodes.some(({ description, children }) => isMoreThanRow(description) || hasMore(children));
  const canExpand = !this.isStaticHtml && (this.isTagListCut || hasMore(tree));
  const isExpanded = canExpand && this.tagListExpanded;
  const toggleLabel = isExpanded ? this.texts.showOneLine : this.texts.showFullDescriptions;
  return html`<section class="regular-font ${sectionGapClass(this.renderStyle)}" part="section-tag-list">
    <div class="tag-list-header">
      <h2 class="rapidoc-heading sub-title" part="section-tag-list-title heading heading-2">${this.texts.tags}</h2>
      ${
        canExpand
          ? html`<button
              type="button"
              class="tag-list-toggle"
              part="tag-list-toggle"
              title="${toggleLabel}"
              aria-label="${toggleLabel}"
              aria-expanded="${isExpanded ? "true" : "false"}"
              @click="${() => {
                this.tagListExpanded = !this.tagListExpanded;
              }}"
            ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${isExpanded ? "M7 4l5 5 5-5M7 20l5-5 5 5" : "M7 9l5-5 5 5M7 15l5 5 5-5"}" /></svg></button>`
          : ""
      }
    </div>
    <ul class="tag-operations-list tag-list ${isExpanded ? "" : "one-line"}" role="list">
      ${tree.map((node) => tagListItemTemplate(this, node, isExpanded))}
    </ul>
  </section>`;
}

const caret = (d) =>
  html`<svg class="tag-pagination-arrow" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

/**
 * The previous and next pages in one bar, at the end of a page:
 *
 *   [ ‹ Previous ] [                         Orders │ Next › ]
 *
 * The next page is the card: its title, a divider, "Next" and a caret. The previous page is a quiet button
 * that says only "Previous", with its title in the accessible name. On the last page the previous page is
 * the card instead, mirrored. RapiDoc Portal draws the same bar under its guides (PortalPagination.astro).
 */
function paginationTemplate(host, pages, page) {
  const index = pages.indexOf(page);
  const previous = pages[index - 1];
  const next = index === -1 ? undefined : pages[index + 1];
  if (!previous && !next) return "";
  const { texts } = host;
  const divider = html`<span class="tag-pagination-divider" role="none"></span>`;
  const title = (target) =>
    html`<span class="tag-pagination-title" part="tag-pagination-title">${target.label}</span>`;
  return html`<nav class="tag-pagination section-gap--read-mode" part="section-tag-pagination" aria-label="${texts.previousAndNext}">
    ${
      previous
        ? html`<a rel="prev" class="tag-pagination-link previous ${next ? "" : "card"}" part="tag-pagination-previous" href="${hrefOf(host, previous.id)}" data-section-id="${previous.id}" aria-label="${next ? fill(texts.previousPage, { page: previous.label }) : nothing}">
            ${caret("m10 3-5 5 5 5")}
            <span class="tag-pagination-hint">${texts.previous}</span>
            ${next ? "" : html`${divider}${title(previous)}`}
          </a>`
        : ""
    }
    ${
      next
        ? html`<a rel="next" class="tag-pagination-link next card" part="tag-pagination-next" href="${hrefOf(host, next.id)}" data-section-id="${next.id}">
            ${title(next)}${divider}
            <span class="tag-pagination-hint">${texts.next}</span>
            ${caret("m6 3 5 5-5 5")}
          </a>`
        : ""
    }
  </nav>`;
}

function pageTemplate(page, pages) {
  switch (page.type) {
    case "intro":
      return html`${introTemplate.call(this)}${tagListTemplate.call(this, pages)}`;
    case "operations-top":
      return html`<div id="operations-top" class="observe-me"><slot name="operations-top"></slot></div>`;
    case "component":
      return html`<div class="tag-top">${previousTemplate(this, pages, page)}</div>${componentsTemplate.call(this)}`;
    default:
      return tagTemplate.call(this, page, pages);
  }
}

/** Links in it are followed by `handleHref`, like links in descriptions. */
export default function tagPageTemplate() {
  const pages = pagesOf(this);
  const page = pageOfLink(this.resolvedSpec, pages, this.focusedElementId) || startPage(pages);
  if (!page) return "";
  // Without the overview, the start page has the download buttons
  const downloads =
    this.showInfo !== "true" && page === startPage(pages) ? downloadsTemplate.call(this) : "";
  // A new page is new elements: what was typed or opened on the last one does not carry over
  return keyed(
    page.id,
    html`${downloads}${pageTemplate.call(this, page, pages)}${paginationTemplate(this, pages, page)}`,
  );
}
