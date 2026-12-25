/** What the values of `render-style` have in common, so a style is described in one place. Headless. */

export const RENDER_STYLES = ["read", "view", "focused"];

/** The styles that show operations open beside the sidebar; `view` lists them as rows that expand. */
export function isExpandedStyle(renderStyle) {
  return renderStyle === "read" || renderStyle === "focused";
}

/** `layout` when the page does not set it. */
export function defaultLayoutOf(renderStyle) {
  return isExpandedStyle(renderStyle) ? "column" : "row";
}

/** The class that spaces a top-level section (servers, authentication, overview). */
export function sectionGapClass(renderStyle) {
  return isExpandedStyle(renderStyle) ? "section-gap--read-mode" : "section-gap";
}
