/** What the values of `render-style` have in common, so a style is described in one place. Headless. */

export const RENDER_STYLES = ["read", "view", "focused", "tag"];

/** The styles that show operations open beside the sidebar; `view` lists them as rows that expand. */
export function isExpandedStyle(renderStyle) {
  return renderStyle === "read" || renderStyle === "focused" || renderStyle === "tag";
}

/** The styles that show operations one below the other, so the current one follows the scroll. */
export function isContinuousStyle(renderStyle) {
  return renderStyle === "read" || renderStyle === "tag";
}

/** The styles that show one page at a time, and replace it when the reader goes elsewhere. */
export function isPagedStyle(renderStyle) {
  return renderStyle === "focused" || renderStyle === "tag";
}

/** `layout` when the page does not set it. */
export function defaultLayoutOf(renderStyle) {
  return isExpandedStyle(renderStyle) ? "column" : "row";
}

/** The class that spaces a top-level section (servers, authentication, overview). */
export function sectionGapClass(renderStyle) {
  return isExpandedStyle(renderStyle) ? "section-gap--read-mode" : "section-gap";
}
