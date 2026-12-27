/**
 * Reading the parsed spec (`ProcessSpec`) as navigation: which tags and operations are shown, in which
 * order, and what a link points to. The sidebar, the page body, the static sidebar of
 * `@rapidoc/prerender` and the portal's search use it, so they show the same things. Headless.
 */
import { isInternalOrHidden } from "./common-utils.js";
import { fill, tagTitle, textsOf } from "./language.js";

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

/** The shown tags in the spec's own order, whatever group they are in. */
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
  if (["overview", "servers", "auth", "operations-top"].includes(id)) return { type: id };
  const tags = visibleTags(resolvedSpec);
  // Before the headings: in a tag named "Overview", an operation's ID starts like those of the overview
  for (const tag of tags) {
    if (tag.elementId === id) return { type: "tag", tag };
    const operation = visibleOperations(tag).find((op) => op.elementId === id);
    if (operation) return { type: "operation", tag, operation };
  }
  if (isIdOrHeadingOf(id, "overview")) return { type: "overview" };
  if (id.startsWith("cmp--")) return { type: "component" };
  const tag = tags.find(({ elementId }) => isIdOrHeadingOf(id, elementId));
  return tag ? { type: "tag-heading", tag } : null;
}

/**
 * The pages of `render-style="tag"`, in the order of the sidebar: one per tag with operations of its
 * own (or only a description to show), and one for each section that is on.
 *
 * @param {object} resolvedSpec - The parsed spec
 * @param {{ info?: boolean, servers?: boolean, auth?: boolean, components?: boolean }} sections
 * @param {object} [texts] - The texts of the page's language
 * @returns {Array<{ id: string, type: "intro" | "tag" | "component", label: string, tag?: object, sections?: string[] }>}
 */
export function specPages(resolvedSpec, sections = {}, texts = textsOf()) {
  const pages = [];
  // The overview, servers and authentication are often a few lines each: they share one page
  const intro = [
    sections.info && { id: "overview", label: texts.overview },
    sections.servers && { id: "servers", label: texts.apiServers },
    sections.auth && { id: "auth", label: texts.authentication },
  ].filter(Boolean);
  if (intro.length > 0) {
    pages.push({
      id: intro[0].id,
      type: "intro",
      label: sections.info
        ? intro[0].label
        : intro
            .map(({ label }) => label)
            .reduce((first, second) => fill(texts.firstAndSecond, { first, second })),
      sections: intro.map(({ id }) => id),
    });
  }
  // A tag listed in two groups has one page
  for (const tag of new Set(navigationSections(resolvedSpec).flatMap((section) => section.tags))) {
    pages.push({ id: tag.elementId, type: "tag", label: tagTitle(tag, texts), tag });
  }
  const component = resolvedSpec?.components?.find((c) => c.subComponents?.length > 0);
  if (sections.components && component) {
    const id = `cmp--${component.name.toLowerCase()}`;
    pages.push({ id, type: "component", label: texts.components });
  }
  return pages;
}

/** The page of `specPages` that shows an element ID, or undefined. A tag group's ID gives its first tag. */
export function pageOfLink(resolvedSpec, pages, elementId) {
  const id = String(elementId || "").replace(/^#/, "");
  const link = resolveLink(resolvedSpec, id);
  const tag =
    link?.tag ||
    (!link &&
      navigationSections(resolvedSpec).find(({ group }) => group?.elementId === id)?.tags[0]);
  if (tag) return pages.find((page) => page.tag === tag);
  // Reached only by a link: the slot has no place of its own in the sidebar
  if (link?.type === "operations-top") return { id, type: id, label: "" };
  return link
    ? pages.find((page) => page.type === link.type || page.sections?.includes(link.type))
    : undefined;
}

/** The page to open first: the overview, else the first tag with operations. */
export function startPage(pages) {
  return (
    pages.find((page) => page.sections?.includes("overview")) ||
    pages.find((page) => visibleOperations(page.tag).length > 0) ||
    pages[0]
  );
}

/**
 * Where a tag's page is in nested tags: the names above it, from the top, each with the ID of its own
 * page if it has one, and the descriptions to show on this page because the tag or group they belong to
 * has no page and this is the first one below it.
 *
 * @param {Array<object>} pages - From `specPages`
 * @param {object} tag
 * @returns {{ parents: Array<{ label: string, pageId: string }>, introductions: Array<{ label: string, description: string, elementId: string }> }}
 */
export function tagContext(pages, tag) {
  const tags = pages.filter((page) => page.tag).map((page) => page.tag);
  const isBelow = (t, name) => t.ancestors?.some((ancestor) => ancestor.name === name);
  const pageOfAncestor = (ancestor) =>
    ancestor.isTag ? tags.find((t) => t.name.toLowerCase() === ancestor.name.toLowerCase()) : null;
  const ancestors = (tag.ancestors || []).filter((ancestor) => !isInternalOrHidden(ancestor));
  return {
    parents: ancestors.map((ancestor) => ({
      label: ancestor.displayName,
      pageId: pageOfAncestor(ancestor)?.elementId || "",
    })),
    introductions: ancestors
      .filter(
        (ancestor) =>
          ancestor.description &&
          !pageOfAncestor(ancestor) &&
          tags.find((t) => isBelow(t, ancestor.name)) === tag,
      )
      .map(({ displayName, description, elementId }) => ({
        label: displayName,
        description,
        elementId: elementId || "",
      })),
  };
}

/**
 * The shown tags as a tree, with every level of nested tags; the sidebar has only the top one. A tag
 * group, and a parent tag with nothing of its own to show, has no `tag`.
 *
 * @param {object} resolvedSpec - The parsed spec
 * @param {object} [texts] - The texts of the page's language
 * @returns {Array<{ label: string, description: string, tag: object | null, children: Array<object> }>}
 */
export function tagTree(resolvedSpec, texts = textsOf()) {
  const roots = [];
  for (const { group, tags } of navigationSections(resolvedSpec)) {
    const nodes = new Map();
    // A group and a tag in it can have the same name; a parent tag and its own entry are one node
    const nodeOf = (item, isTag, siblings) => {
      const key = `${isTag ? "tag" : "group"}:${item.name.toLowerCase()}`;
      if (!nodes.has(key)) {
        const node = {
          label: tagTitle(item, texts),
          description: item.description || "",
          tag: null,
          children: [],
        };
        nodes.set(key, node);
        siblings.push(node);
      }
      return nodes.get(key);
    };
    for (const tag of tags) {
      // A tag listed in two groups keeps only the first as its ancestor
      const own = tag.ancestors || [];
      const ancestors = group && own.length > 0 && own[0].name !== group.name ? [group] : own;
      let siblings = roots;
      for (const ancestor of ancestors) {
        if (isInternalOrHidden(ancestor)) continue;
        siblings = nodeOf(ancestor, Boolean(ancestor.isTag), siblings).children;
      }
      nodeOf(tag, true, siblings).tag = tag;
    }
  }
  return roots;
}
