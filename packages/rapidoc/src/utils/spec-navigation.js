/**
 * Reading the parsed spec (`ProcessSpec`) as navigation: which tags and operations are shown, in which
 * order, and what a link points to. The sidebar, the page body, the static sidebar of
 * `@rapidoc/prerender` and the portal's search use it, so they show the same things. Headless.
 */
import { isInternalOrHidden } from "./common-utils.js";

/** A tag's operations, without the hidden ones (x-internal, x-hidden). */
export function visibleOperations(tag) {
  return (tag?.paths || []).filter((operation) => !isInternalOrHidden(operation));
}

/** A tag is shown when it is not hidden and has something to show: an operation, or only its description. */
function isTagShown(tag) {
  return (
    Boolean(tag) &&
    !isInternalOrHidden(tag) &&
    (Boolean(tag.descriptionOnly) || visibleOperations(tag).length > 0)
  );
}

/**
 * The tags in the order of the sidebar: each tag group with its tags, then one entry (`group: null`)
 * with the tags in no group. Hidden groups, tags and operations are left out, and so is a group or
 * entry with no tags. The tags of a hidden group are hidden with it.
 *
 * @param {object} resolvedSpec - The parsed spec
 * @returns {Array<{ group: object | null, tags: object[] }>}
 */
export function navigationSections(resolvedSpec) {
  const groups = resolvedSpec?.tagGroups || [];
  const nameOf = (tag) => String(tag?.name || "").toLowerCase();
  const grouped = new Set(groups.flatMap((group) => (group.tags || []).map(nameOf)));
  return [
    ...groups
      .filter((group) => !isInternalOrHidden(group))
      .map((group) => ({ group, tags: (group.tags || []).filter(isTagShown) })),
    {
      group: null,
      tags: (resolvedSpec?.tags || []).filter(
        (tag) => isTagShown(tag) && !grouped.has(nameOf(tag)),
      ),
    },
  ].filter((section) => section.tags.length > 0);
}

/** The shown tags in the spec's own order (after `sort-tags`), whatever group they are in. */
export function visibleTags(resolvedSpec) {
  const shown = new Set(navigationSections(resolvedSpec).flatMap((section) => section.tags));
  return (resolvedSpec?.tags || []).filter((tag) => shown.has(tag));
}

/** The first shown operation and its tag: what `focused` starts on without an overview. */
export function firstOperation(resolvedSpec) {
  const tag = visibleTags(resolvedSpec).find((t) => visibleOperations(t).length > 0);
  return tag ? { tag, operation: visibleOperations(tag)[0] } : null;
}

const isIdOrHeadingOf = (id, sectionId) => id === sectionId || id.startsWith(`${sectionId}--`);

/**
 * What an element ID (a link without its `#`) points to in the parsed spec, or null when nothing shown
 * has it. `tag` is set for a tag, a heading in its description and an operation.
 *
 * @param {object} resolvedSpec - The parsed spec
 * @param {string} elementId
 * @returns {{ type: "overview" | "servers" | "auth" | "operations-top" | "component" | "tag" | "tag-heading" | "operation", tag?: object, operation?: object } | null}
 */
export function resolveLink(resolvedSpec, elementId) {
  const id = String(elementId || "").replace(/^#/, "");
  if (!id) return null;
  if (isIdOrHeadingOf(id, "overview")) return { type: "overview" };
  if (id === "servers" || id === "auth" || id === "operations-top") return { type: id };
  if (id.startsWith("cmp--")) return { type: "component" };
  for (const tag of visibleTags(resolvedSpec)) {
    if (tag.elementId === id) return { type: "tag", tag };
    if (isIdOrHeadingOf(id, tag.elementId)) return { type: "tag-heading", tag };
    const operation = visibleOperations(tag).find((op) => op.elementId === id);
    if (operation) return { type: "operation", tag, operation };
  }
  return null;
}
