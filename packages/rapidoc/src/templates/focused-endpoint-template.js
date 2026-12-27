/**
 * Renders the single active API operation, overview, or component in focused (3-column) rendering mode.
 */
import { html } from "lit";
import { expandedEndpointBodyTemplate } from "~/templates/expanded-endpoint-template";
import "~/components/api-request";
import "~/components/api-response";
import componentsTemplate from "~/templates/components-template";
import introTemplate from "~/templates/intro-template";
import tagHeaderTemplate from "~/templates/tag-header-template";
import { expandCollapseNavBarTag } from "~/templates/navbar-template";
import {
  pagesOf,
  previousTemplate,
  tagListTemplate,
  tagOperationsTemplate,
} from "~/templates/tag-page-template";
import {
  firstOperation,
  pageOfLink,
  resolveLink,
  visibleOperations,
} from "~/utils/spec-navigation";
import { tagTitle } from "~/utils/language";

/** The pages of focused mode, in the order of the sidebar: like tag mode, and one for each operation */
function focusedPages() {
  return pagesOf(this).flatMap((page) => {
    if (!page.tag) return [page];
    const operations = visibleOperations(page.tag).map((operation) => ({
      id: operation.elementId,
      label: operation.shortSummary || `${operation.method.toUpperCase()} ${operation.path}`,
    }));
    // A tag's page with only its title is not worth a stop on the way back
    const hasContent = page.tag.description || this.showTagOperations !== "false";
    return hasContent || operations.length === 0 ? [page, ...operations] : operations;
  });
}

/** The small link to the page before this one; `pageId` is an operation's, a tag's or a section's ID */
function topTemplate(pageId) {
  const pages = focusedPages.call(this);
  const previous = previousTemplate(
    this,
    pages,
    pages.find((page) => page.id === pageId),
  );
  return previous ? html`<div class="tag-top">${previous}</div>` : "";
}

function wrapFocusedTemplate(templateToWrap, pageId) {
  return html`<div class="regular-font section-gap--focused-mode" part="section-operations-in-tag">${pageId ? topTemplate.call(this, pageId) : ""}${templateToWrap}</div>`;
}

/** The overview, servers and authentication, and then the list of tags (show-tag-list) */
function firstPageTemplate() {
  return html`${introTemplate.call(this)}${tagListTemplate.call(this, pagesOf(this))}`;
}

function defaultContentTemplate() {
  // In focused mode default content is overview or first path
  if (this.showInfo === "true") {
    return wrapFocusedTemplate.call(this, firstPageTemplate.call(this));
  }
  // the first tag with operations: a description-only tag (show-unused-tags) has none
  const first = firstOperation(this.resolvedSpec);
  return first
    ? wrapFocusedTemplate.call(
        this,
        operationTemplate.call(this, first.tag, first.operation),
        first.operation.elementId,
      )
    : wrapFocusedTemplate.call(this, "");
}

/** An operation under its tag's name; the tag's first operation also shows the tag's description */
function operationTemplate(tag, operation) {
  return expandedEndpointBodyTemplate.call(
    this,
    operation,
    tagTitle(tag, this.texts),
    tag.description || "",
    visibleOperations(tag)[0] === operation,
  );
}

export default function focusedEndpointTemplate() {
  if (!this.focusedElementId && this.resolvedSpec) {
    this.focusedElementId =
      this.showInfo === "false" || this.showInfo === false
        ? firstOperation(this.resolvedSpec)?.operation.elementId || ""
        : "overview";
  }
  if (!this.focusedElementId || !this.resolvedSpec) {
    return;
  }
  const focusElId = this.focusedElementId;
  const link = resolveLink(this.resolvedSpec, focusElId);
  switch (link?.type) {
    case "overview":
      if (this.showInfo !== "true") break;
      return firstPageTemplate.call(this);
    case "auth":
      if (this.allowAuthentication !== "true") break;
      return firstPageTemplate.call(this);
    case "servers":
      if (this.allowServerSelection !== "true") break;
      return firstPageTemplate.call(this);
    case "operations-top":
      return html`<div id="operations-top" class="observe-me"><slot name="operations-top"></slot></div>`;
    case "component":
      if (this.showComponents !== "true") break;
      return html`${topTemplate.call(this, pageOfLink(this.resolvedSpec, pagesOf(this), focusElId)?.id)}${componentsTemplate.call(this)}`;
    case "tag":
    case "tag-heading":
      return wrapFocusedTemplate.call(
        this,
        html`${tagHeaderTemplate.call(this, link.tag, link.tag.elementId)}${tagOperationsTemplate.call(this, visibleOperations(link.tag))}`,
        link.tag.elementId,
      );
    case "operation": {
      // In focused mode we must expand the nav-bar tag element if it is collapsed
      const newNavEl = this.shadowRoot?.getElementById(`link-${focusElId}`); // no shadowRoot when pre-rendering
      expandCollapseNavBarTag(newNavEl, "expand");
      return wrapFocusedTemplate.call(
        this,
        operationTemplate.call(this, link.tag, link.operation),
        link.operation.elementId,
      );
    }
  }
  // A link to nothing shown: the default content (overview or first operation)
  return defaultContentTemplate.call(this);
}
