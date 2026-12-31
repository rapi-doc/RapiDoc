/**
 * The static sidebar and the navigation model of an OpenAPI spec.
 *
 * - `getNavBarHtml(specInput, options)`: loads the spec and returns the sidebar's HTML
 * - `renderNavBarHtml(resolvedSpec, options)`: the same from an already parsed model (internal)
 * - `getSpecNavigation(specInput, options)`: the tag groups, tags and operations as data
 *
 * With tag groups (x-tagGroups / x-tag-groups) the sidebar has three levels, otherwise two.
 */

import { resolveSpecInput } from "./render.js";
import { SPEC_OPTIONS, isTrue, pick, readOptions } from "./options.js";
import { escapeHtml } from "./serializer.js";
import { LANGUAGE_OPTIONS, textsFor } from "./languages.js";
import { OperationSlugger, tagSlugOf, toKebabCase } from "../../rapidoc/src/utils/slugger.js";
import { fill, tagTitle } from "../../rapidoc/src/utils/language.js";
import { bindNavBar } from "../../rapidoc/src/utils/bind-navbar.js";
import {
  navigationSections,
  visibleOperations,
  visibleTags,
} from "../../rapidoc/src/utils/spec-navigation.js";
import { navBadgeDot, navIconSvg, navItemTitle } from "../../rapidoc/src/utils/common-utils.js";

/** Values of show-method-in-nav-bar (rapidoc.ts accepts the same). */
const METHOD_STYLES = ["false", "as-plain-text", "as-colored-text", "as-colored-block"];

/**
 * Normalizes HTTP method badge string (3-character format matching core RapiDoc).
 * e.g., 'delete' -> 'DEL', 'post' -> 'POS', 'get' -> 'GET', 'put' -> 'PUT'
 *
 * @param {string} method
 * @param {'3-char'|'full'} [format='3-char']
 * @returns {string}
 */
export function getMethodBadge(method, format = "3-char") {
  if (!method) return "";
  const m = String(method).toLowerCase();
  if (format === "3-char") {
    return m.substring(0, 3).toUpperCase();
  }
  return m.toUpperCase();
}

/** An operation as getSpecNavigation returns it: these fields and no others (index.d.ts: NavigationOperation). */
function toNavigationOperation(op) {
  return {
    method: op.method || "",
    path: op.path || "",
    summary: op.summary || "",
    description: op.description || "",
    elementId: op.elementId || "",
    deprecated: Boolean(op.deprecated),
    operationId: op.operationId || "",
    isWebhook: Boolean(op.isWebhook),
  };
}

/**
 * The navigation of a spec as data: tag groups, tags and their operations, without the hidden ones.
 *
 * @param {string|Object} specInput - File path, URL, JSON or YAML text, or object
 * @param {Object} [options] - The spec options (`filterOperations`,
 *   `showUnusedTags`, `generateMissingTags`, ...), as on <rapi-doc>, and `language` and `labels` for the
 *   `displayName` of the tag "General"
 * @returns {Promise<{ title: string, version: string, description: string, tagGroups: Array, tags: Array, remainingTags: Array }>}
 */
export async function getSpecNavigation(specInput, options) {
  const o = readOptions("getSpecNavigation", options, {
    attributes: [...SPEC_OPTIONS, ...LANGUAGE_OPTIONS],
  });
  const texts = textsFor(o);
  const resolvedSpec = await resolveSpecInput(specInput, pick(o, SPEC_OPTIONS));
  const slugger = new OperationSlugger();

  const toNavigationTag = (t) => ({
    name: t.name || t.displayName || "",
    displayName: tagTitle(t, texts),
    slug: tagSlugOf(t),
    description: t.description || "",
    elementId: t.elementId || slugger.slugTag(t.name),
    expanded: t.expanded !== false,
    paths: visibleOperations(t).map(toNavigationOperation),
    ...(t.descriptionOnly ? { descriptionOnly: true } : {}),
  });
  const sections = navigationSections(resolvedSpec);
  const tagGroups = sections
    .filter(({ group }) => group)
    .map(({ group, tags }) => ({
      name: group.name || group.displayName || "",
      displayName: group.displayName || group.name || "",
      description: group.description || "",
      elementId: group.elementId || slugger.slugTagGroup(group.name),
      expanded: group.expanded !== false,
      tags: tags.map(toNavigationTag),
    }));
  const ungrouped = sections.find(({ group }) => !group)?.tags || [];

  return {
    title: resolvedSpec.info?.title || "",
    version: resolvedSpec.info?.version || "",
    description: resolvedSpec.info?.description || "",
    tagGroups,
    tags: visibleTags(resolvedSpec).map(toNavigationTag),
    remainingTags: tagGroups.length > 0 ? ungrouped.map(toNavigationTag) : [],
  };
}

/**
 * The sidebar's link to every shown operation. With `tag-pages`, an operation is on its tag's page and
 * the anchor leaves out the tag (`/orders#create-order` for `orders--create-order`), unless that short
 * anchor is another operation's: the second copy of an operation that is in two tags keeps its full id.
 *
 * @param {object} resolvedSpec - The parsed model, or the result of `parseSpecTags`
 * @param {{ basePath?: string, routingMode?: "single-page" | "tag-pages" }} [options]
 * @returns {Map<object, { tag: object, elementId: string, slug: string, href: string }>} By operation, in
 *   the sidebar's order
 */
export function operationLinks(resolvedSpec, { basePath = "", routingMode = "single-page" } = {}) {
  const slugger = new OperationSlugger();
  const entries = navigationSections(resolvedSpec).flatMap(({ tags }) =>
    tags.flatMap((tag) => {
      const tagSlug = tagSlugOf(tag);
      return visibleOperations(tag).map((operation) => {
        // An operation's ID can start with the plain slug of the name, though the tag's own has a number
        const prefix =
          [tagSlug, toKebabCase(tag.name)]
            .filter((start) => start && start !== "general")
            .map((start) => `${start}--`)
            .find(
              (start, i, all) => i === all.length - 1 || operation.elementId?.startsWith(start),
            ) || "";
        const elementId = operation.elementId || `${prefix}${slugger.slugOp(operation)}`;
        let slug = elementId;
        if (prefix) {
          slug = elementId.startsWith(prefix)
            ? elementId.slice(prefix.length)
            : slugger.slugOp(operation);
        }
        return { operation, tag, tagSlug, elementId, slug };
      });
    }),
  );
  // Whose short anchor it is: an operation with exactly that id, else the first one listed
  const owners = new Map(entries.map((entry) => [entry.elementId, entry.elementId]));
  for (const { slug, elementId } of entries) if (!owners.has(slug)) owners.set(slug, elementId);

  return new Map(
    entries.map(({ operation, tag, tagSlug, elementId, slug }) => {
      const isTagPage = routingMode === "tag-pages" && tagSlug;
      const anchor = isTagPage && owners.get(slug) === elementId ? slug : elementId;
      const href = `${basePath}${isTagPage ? `/${tagSlug}` : ""}#${anchor}`;
      return [operation, { tag, elementId, slug, href }];
    }),
  );
}

/**
 * Renders a single operation item link.
 */
function renderOperation(op, ctx) {
  const method = op.method ? op.method.toLowerCase() : "get";
  const path = op.path || "";
  const { href, slug: opSlug, elementId: contentId } = ctx.links.get(op);

  const label = ctx.usePathInNavBar
    ? `<span class="mono-font">${escapeHtml(path)}</span>`
    : escapeHtml(op.summary || op.shortSummary || `${method.toUpperCase()} ${path}`);
  // As in <rapi-doc>: a three-letter badge for as-colored-block, the full method otherwise, nothing for false.
  const methodStyle = ctx.showMethodInNavBar;
  const methodBadge = getMethodBadge(
    method,
    methodStyle === "as-colored-block" ? ctx.methodBadgeFormat : "full",
  );
  const methodHtml =
    methodStyle === "false"
      ? ""
      : `\n      <span class="nav-method ${methodStyle} ${method}">${methodBadge}</span>`;
  const isActive = Boolean(
    ctx.activeHref &&
    (ctx.activeHref === href ||
      ctx.activeHref.endsWith(`#${contentId}`) ||
      (opSlug && ctx.activeHref.endsWith(`#${opSlug}`))),
  );
  const deprecatedClass = op.deprecated ? " deprecated" : "";
  const extraClass = ctx.itemClassName ? ` ${ctx.itemClassName}` : "";

  return `
    <a
      href="${escapeHtml(href)}"
      class="nav-bar-path${extraClass} ${isActive ? "active" : ""}${deprecatedClass}"${isActive ? ' aria-current="true"' : ""}
      part="section-navbar-item section-navbar-path"
      data-action="navigate"
      data-content-id="${contentId}"
      data-op-slug="${opSlug}"
      data-path="${escapeHtml(path)}"
      id="link-${contentId}"
      data-title="${escapeHtml(navItemTitle(ctx.usePathInNavBar ? path : op.summary || op.shortSummary || `${method.toUpperCase()} ${path}`, op.xBadges))}"
    >
${methodHtml}
      <span class="nav-bar-path-label">${label}</span>${badgeDotHtml(op.xBadges, ctx.texts)}
    </a>`;
}

/** An item's badge dot, as <rapi-doc>'s sidebar draws it */
function badgeDotHtml(xBadges, texts) {
  const dot = navBadgeDot(xBadges);
  if (!dot) return "";
  const label = escapeHtml(fill(texts.badges, { badges: dot.labels.join(", ") }));
  return `\n      <span class="nav-badge-dot" part="nav-badge-dot" role="img" aria-label="${label}" style="background:${escapeHtml(dot.color)}"></span>`;
}

/**
 * Renders a tag accordion section and its underlying operations.
 */
function renderTag(tag, ctx) {
  const tagSlug = tagSlugOf(tag);
  const elementId = tag.elementId || ctx.slugger.slugTag(tag.name);
  const title = tagTitle(tag, ctx.texts);
  const isExpanded = tag.expanded !== false;
  const pathsHtml = visibleOperations(tag)
    .map((op) => renderOperation(op, ctx))
    .join("");
  const tagHref =
    ctx.routingMode === "tag-pages" && tagSlug
      ? `${ctx.cleanBase}/${tagSlug}`
      : `${ctx.cleanBase}#${elementId}`;

  const isActive = Boolean(
    ctx.activeHref && (ctx.activeHref === tagHref || ctx.activeHref.endsWith(`#${elementId}`)),
  );

  // A description-only tag (show-unused-tags) is a link to its section, with nothing to expand
  if (tag.descriptionOnly) {
    return `
    <div class="nav-bar-tag-and-paths description-only">
      <a
        href="${escapeHtml(tagHref)}"
        class="nav-bar-tag ${isActive ? "active" : ""}"${isActive ? ' aria-current="true"' : ""}
        part="section-navbar-item section-navbar-tag"
        id="link-${elementId}"
        data-action="navigate"
        data-content-id="${elementId}"
      >
        <span class="nav-bar-tag-title">${escapeHtml(title)}</span>
      </a>
    </div>`;
  }

  return `
    <div class="nav-bar-tag-and-paths ${isExpanded ? "expanded" : "collapsed"}">
      <div class="nav-bar-tag${isActive ? " active" : ""}" part="section-navbar-item section-navbar-tag">
        <a
          href="${escapeHtml(tagHref)}"
          id="link-${elementId}"
          class="nav-bar-tag-title"${isActive ? ' aria-current="true"' : ""}
          data-action="navigate"
          data-content-id="${elementId}"
        >${escapeHtml(title)}</a>
        <button
          type="button"
          class="nav-bar-tag-icon"
          aria-label="${escapeHtml(fill(ctx.texts.expandOrCollapse, { name: title }))}"
          aria-expanded="${isExpanded ? "true" : "false"}"
          data-action="expand-collapse-tag"
        ></button>
      </div>
      <div class="nav-bar-paths-under-tag">
        ${pathsHtml}
      </div>
    </div>`;
}

/**
 * Renders a 3-tier tag group accordion.
 */
function renderGroup(group, groupTagsHtml, ctx) {
  const groupId = group.elementId || ctx.slugger.slugTagGroup(group.name);
  const title = group.displayName || group.name || "";

  return `
    <div class="nav-bar-tag-group expanded" id="link-${groupId}">
      <div
        class="nav-bar-tag-group-header nav-bar-section-label"
        part="section-navbar-item section-navbar-tag-group section-navbar-label"
      >
        <div class="nav-bar-tag-group-title">${escapeHtml(title)}</div>
      </div>
      <div class="nav-bar-tags-under-group">
        ${groupTagsHtml}
      </div>
    </div>`;
}

/**
 * Renders standard RapiDoc navigation filter/search header HTML.
 *
 * @param {Object} [options]
 * @param {string} [options.searchPlaceholder] - Default: "Filter...", in the language
 * @param {string} [options.inputClassName='']
 * @param {string} [options.language='en'] - As `language` of <rapi-doc>
 * @param {object|string} [options.labels] - As `labels` of <rapi-doc>
 * @returns {string}
 */
export function getNavFilterHtml(options) {
  const o = readOptions("getNavFilterHtml", options, {
    own: ["searchPlaceholder", "inputClassName"],
    attributes: LANGUAGE_OPTIONS,
  });
  const texts = textsFor(o);
  const placeholder = o.searchPlaceholder || texts.navFilter;
  const extraClass = o.inputClassName ? ` ${o.inputClassName}` : "";
  return `
      <div class="nav-bar-header" part="section-navbar-header">
        <div class="nav-bar-search-container" part="section-navbar-search">
          <div class="nav-bar-search-input-wrapper">
            <input
              id="nav-bar-search"
              part="textbox textbox-nav-filter"
              class="nav-bar-search-input portal-filter-input${extraClass}"
              type="text"
              placeholder="${escapeHtml(placeholder)}"
              aria-label="${escapeHtml(texts.navFilterEndpoints)}"
              spellcheck="false"
            />
            <svg class="nav-bar-search-icon" viewBox="0 0 256 256" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z"/></svg>
          </div>
        </div>
      </div>`;
}

/**
 * The address of every section of an API with a page per tag, as the links of `<rapi-doc>` have it once the
 * sidebar is bound to it (`sectionHref` of the element).
 *
 * @param {object} resolvedSpec - The parsed model
 * @param {string} basePath - The API's address
 * @returns {(elementId: string) => string}
 */
export function sectionLinks(resolvedSpec, basePath) {
  const links = operationLinks(resolvedSpec, { basePath, routingMode: "tag-pages" });
  const hrefs = new Map([...links.values()].map(({ elementId, href }) => [elementId, href]));
  for (const tag of visibleTags(resolvedSpec)) {
    hrefs.set(tag.elementId, `${basePath}/${tagSlugOf(tag)}`);
  }
  return (elementId) => hrefs.get(elementId) || `${basePath}#${elementId}`;
}

/** Options of the sidebar that are not attributes of <rapi-doc>. */
const NAV_OWN_OPTIONS = [
  "basePath",
  "activeHref",
  "includeSearch",
  "searchPlaceholder",
  "backToDocsHref",
  "backToDocsLabel",
  "itemClassName",
  "includeOverview",
  "methodBadgeFormat",
  "routingMode",
];
/** Options of the sidebar that are attributes of <rapi-doc>. */
const NAV_ATTRIBUTE_OPTIONS = ["showMethodInNavBar", "usePathInNavBar", ...LANGUAGE_OPTIONS];

/**
 * The sidebar's HTML for a spec: the options of `renderNavBarHtml` below, plus the spec options
 * (`filterOperations`, `showUnusedTags`, ...), as on <rapi-doc>.
 *
 * @param {string|Object} specInput - File path, URL, JSON or YAML text, or object
 * @param {Object} [options]
 * @returns {Promise<string>}
 */
export async function getNavBarHtml(specInput, options) {
  const o = readOptions("getNavBarHtml", options, {
    own: NAV_OWN_OPTIONS,
    attributes: [...NAV_ATTRIBUTE_OPTIONS, ...SPEC_OPTIONS],
  });
  const resolvedSpec = await resolveSpecInput(specInput, pick(o, SPEC_OPTIONS));
  return renderNavBarHtml(resolvedSpec, pick(o, [...NAV_OWN_OPTIONS, ...NAV_ATTRIBUTE_OPTIONS]));
}

/**
 * The sidebar's HTML from an already parsed model (`resolveSpecInput`), in the structure <rapi-doc>'s
 * own sidebar has. Internal: the model's shape follows the parser.
 *
 * @param {Object} resolvedSpec - The parsed model
 * @param {Object} [options]
 * @param {string} [options.basePath=''] - Base URL prefix for all links (e.g. '/apis/shipments'); a closing slash is ignored
 * @param {string} [options.activeHref=''] - Currently active path or anchor
 * @param {boolean} [options.includeSearch=true] - Render filter/search input header
 * @param {string} [options.searchPlaceholder] - Default: "Filter...", in the language
 * @param {string} [options.backToDocsHref=''] - Optional back-link to documentation
 * @param {string} [options.backToDocsLabel] - Label for back-link; default: "Documentation", in the language
 * @param {string} [options.itemClassName=''] - Additional CSS class for endpoint link items
 * @param {boolean} [options.includeOverview=true] - Include overview/info link
 * @param {'3-char'|'full'} [options.methodBadgeFormat='3-char'] - Badge format (with `as-colored-block`)
 * @param {'false'|'as-plain-text'|'as-colored-text'|'as-colored-block'} [options.showMethodInNavBar='as-colored-text'] -
 *   How each operation shows its HTTP method, as `show-method-in-nav-bar` of <rapi-doc>
 * @param {boolean|string} [options.usePathInNavBar=false] - Each operation's path instead of its summary, as
 *   `use-path-in-nav-bar` of <rapi-doc>
 * @param {'single-page'|'tag-pages'} [options.routingMode='single-page'] - `tag-pages`: links go to a page per tag
 *   (`<basePath>/<tag slug>#<operation>`)
 * @param {string} [options.language='en'] - As `language` of <rapi-doc>
 * @param {object|string} [options.labels] - As `labels` of <rapi-doc>
 * @returns {string} Standard RapiDoc navigation HTML
 */
export function renderNavBarHtml(resolvedSpec = {}, options) {
  const o = readOptions("renderNavBarHtml", options, {
    own: NAV_OWN_OPTIONS,
    attributes: NAV_ATTRIBUTE_OPTIONS,
  });
  const texts = textsFor(o);
  const {
    basePath = "",
    activeHref = "",
    includeSearch = true,
    searchPlaceholder,
    backToDocsHref = "",
    backToDocsLabel = texts.documentation,
    itemClassName = "",
    includeOverview = true,
    methodBadgeFormat = "3-char",
    routingMode = "single-page",
  } = o;
  // The same values as <rapi-doc>'s attributes; anything else is the default.
  const showMethodInNavBar = METHOD_STYLES.includes(String(o.showMethodInNavBar))
    ? String(o.showMethodInNavBar)
    : "as-colored-text";
  const usePathInNavBar = isTrue(o.usePathInNavBar);

  const slugger = new OperationSlugger();
  // One form for every link: `/apis/x/` and `/apis/x` both give `/apis/x#...` and `/apis/x/<tag>`
  const cleanBase = String(basePath).replace(/\/+$/, "");

  const ctx = {
    cleanBase,
    activeHref,
    routingMode,
    itemClassName,
    includeOverview,
    methodBadgeFormat,
    showMethodInNavBar,
    usePathInNavBar,
    links: operationLinks(resolvedSpec, { basePath: cleanBase, routingMode }),
    slugger,
    texts,
  };

  let overviewHtml = "";
  if (includeOverview && resolvedSpec.info) {
    const overviewTitle = resolvedSpec.info.title || texts.overview;
    const href = `${cleanBase}#overview`;
    const isActive = Boolean(
      activeHref &&
      (activeHref === href ||
        activeHref === cleanBase ||
        activeHref === `${cleanBase}/` ||
        activeHref.endsWith("#overview")),
    );
    overviewHtml = `
      <div class="nav-bar-section-label" part="section-navbar-label">${escapeHtml(texts.overview)}</div>
      <a
        href="${escapeHtml(href)}"
        class="nav-bar-info ${isActive ? "active" : ""}"${isActive ? ' aria-current="true"' : ""}
        id="link-overview"
        data-action="navigate"
        data-content-id="overview"
        part="section-navbar-item section-navbar-overview"
      >
        ${navIconSvg("overview")}<span class="nav-bar-info-title">${escapeHtml(overviewTitle)}</span>
      </a>`;
  }

  const hasTagGroups = Boolean(resolvedSpec.tagGroups && resolvedSpec.tagGroups.length > 0);
  const bodyHtml = navigationSections(resolvedSpec)
    .map(({ group, tags }) => {
      const tagsHtml = tags.map((tag) => renderTag(tag, ctx)).join("");
      return group ? renderGroup(group, tagsHtml, ctx) : tagsHtml;
    })
    .join("");

  // Dedicated in-place filter input header (without redundant SEARCH modal button)
  const searchHeaderHtml = includeSearch
    ? getNavFilterHtml({ searchPlaceholder, ...pick(o, LANGUAGE_OPTIONS) })
    : "";

  const backLinkHtml = backToDocsHref
    ? `
      <div class="portal-sidebar-footer-link">
        <a href="${escapeHtml(backToDocsHref)}" class="nav-bar-path">
          <span class="nav-bar-path-label">${texts.direction === "rtl" ? "&rarr;" : "&larr;"} ${escapeHtml(backToDocsLabel)}</span>
        </a>
      </div>`
    : "";

  return `
    ${searchHeaderHtml}
    <div class="nav-scroll${hasTagGroups ? "" : " tags-as-labels"}" tabindex="-1" part="section-navbar-scroll">
      ${overviewHtml}
      ${bodyHtml}
      ${backLinkHtml}
    </div>`;
}

export { bindNavBar };
export { getNavStateScript } from "../../rapidoc/src/templates/navbar-template.js";
