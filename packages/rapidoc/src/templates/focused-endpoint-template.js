/**
 * Renders the single active API operation, overview, or component in focused (3-column) rendering mode.
 */
import { html } from "lit";
import { tryAnywhere } from "~/utils/try-filter";
import { expandedEndpointBodyTemplate } from "~/templates/expanded-endpoint-template";
import "~/components/api-request";
import "~/components/api-response";
import componentsTemplate from "~/templates/components-template";
import overviewTemplate from "~/templates/overview-template";
import downloadsTemplate from "~/templates/downloads-template";
import serverTemplate from "~/templates/server-template";
import securitySchemeTemplate from "~/templates/security-scheme-template";
import tagHeaderTemplate from "~/templates/tag-header-template";
import { expandCollapseNavBarTag } from "~/templates/navbar-template";
import { firstOperation, resolveLink, visibleOperations } from "~/utils/spec-navigation";

function wrapFocusedTemplate(templateToWrap) {
  return html`<div class="regular-font section-gap--focused-mode" part="section-operations-in-tag">${templateToWrap}</div>`;
}

function defaultContentTemplate() {
  // In focused mode default content is overview or first path
  if (this.showInfo === "true") {
    return wrapFocusedTemplate(html`${overviewTemplate.call(this)}${downloadsTemplate.call(this)}`);
  }
  // the first tag with operations: a description-only tag (show-unused-tags) has none
  const first = firstOperation(this.resolvedSpec);
  return wrapFocusedTemplate(first ? operationTemplate.call(this, first.tag, first.operation) : "");
}

/** An operation under its tag's name; the tag's first operation also shows the tag's description */
function operationTemplate(tag, operation) {
  return expandedEndpointBodyTemplate.call(
    this,
    operation,
    tag.displayName || tag.name || "",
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
      return html`${overviewTemplate.call(this)}${downloadsTemplate.call(this)}`;
    case "auth":
      if (this.allowAuthentication !== "true") break;
      return securitySchemeTemplate.call(this, tryAnywhere(this.allowTry));
    case "servers":
      if (this.allowServerSelection !== "true") break;
      return serverTemplate.call(this);
    case "operations-top":
      return html`<div id="operations-top" class="observe-me"><slot name="operations-top"></slot></div>`;
    case "component":
      if (this.showComponents !== "true") break;
      return componentsTemplate.call(this);
    case "tag":
    case "tag-heading":
      return wrapFocusedTemplate(tagHeaderTemplate.call(this, link.tag, link.tag.elementId));
    case "operation": {
      // In focused mode we must expand the nav-bar tag element if it is collapsed
      const newNavEl = this.shadowRoot?.getElementById(`link-${focusElId}`); // no shadowRoot when pre-rendering
      expandCollapseNavBarTag(newNavEl, "expand");
      return wrapFocusedTemplate(operationTemplate.call(this, link.tag, link.operation));
    }
  }
  // A link to nothing shown: the default content (overview or first operation)
  return defaultContentTemplate.call(this);
}
