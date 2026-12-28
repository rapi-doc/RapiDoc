/**
 * Maps a normalized rapidoc.config.yaml onto Starlight integration options.
 */

import { fileURLToPath } from "node:url";
import { pagefindMergeIndex } from "../access/split-output.js";
import { portalHeadEntries } from "./page-head.js";
import { CODE_BACKGROUND } from "./theme-css.js";

const componentPath = (name) => fileURLToPath(new URL(`../components/${name}`, import.meta.url));

export const THEME_CSS_MODULE = "virtual:rapidoc-portal/theme.css";
/**
 * Imports the `theme.css` files after the portal's own styles, on every page (Starlight's pages get it as customCss).
 * A stylesheet's place in a build is that of its first import, so this module first imports every component whose
 * styles a portal's CSS may want to change: with equal selectors, the later rule wins.
 */
export const USER_CSS_MODULE = "virtual:rapidoc-portal/user-css";
export const ROUTE_MIDDLEWARE_PATH = fileURLToPath(
  new URL("./route-middleware.js", import.meta.url),
);

/**
 * A code block's background in the dark and the light theme: the portal's --portal-code-bg, else the color of
 * the code theme (`themes` below). Values, not functions: a page that uses <Code> gets these options as JSON.
 */
const codeBackground = (dark, light) => [
  `var(--portal-code-bg, ${dark})`,
  `var(--portal-code-bg, ${light})`,
];

/**
 * Starlight's sidebar: one group per documentation tab, in tab order. route-middleware.js shows only
 * the group of the current page's tab. Without documentation tabs, every page in docs/.
 *
 * @param {Array} tabs - Normalized `tabs`
 */
export function buildStarlightSidebar(tabs = []) {
  const docsTabs = tabs.filter((tab) => tab.kind === "docs");
  if (docsTabs.length === 0)
    return [{ label: "Documentation", items: [{ autogenerate: { directory: "docs" } }] }];
  return docsTabs.map((tab) => ({ label: tab.label, items: tab.sidebar.map(withoutIcons) }));
}

// Starlight's sidebar schema is strict, so the portal's `icon` (drawn by PortalSidebarSublist) stays out.
function withoutIcons(item) {
  const entry = { ...item };
  delete entry.icon;
  return entry.items ? { ...entry, items: entry.items.map(withoutIcons) } : entry;
}

/** Pagefind search: off, on, or on with one merged bundle per protected zone (split-output.js). */
function pagefindOptions(portalConfig) {
  if (!portalConfig.search) return false;
  const mergeIndex = pagefindMergeIndex(portalConfig);
  return mergeIndex.length ? { mergeIndex } : true;
}

/**
 * Builds the options passed to starlight() for a portal.
 *
 * @param {object} portalConfig - Normalized rapidoc.config.yaml
 * @returns {object} Starlight user config
 */
export function createStarlightOptions(portalConfig) {
  const { site, docs } = portalConfig;

  return {
    title: site.title,
    ...(site.description && { description: site.description }),
    ...(site.favicon && { favicon: site.favicon }),
    disable404Route: true,
    sidebar: buildStarlightSidebar(portalConfig.tabs),
    routeMiddleware: [ROUTE_MIDDLEWARE_PATH],
    tableOfContents:
      docs.toc === false ? false : { minHeadingLevel: 2, maxHeadingLevel: 3, ...docs.toc },
    pagefind: pagefindOptions(portalConfig),
    // Starlight's own Footer stays: it renders prev/next links, the edit link and the last-updated
    // date. The site footer is rendered by PortalPageFrame below the whole shell.
    components: {
      Header: componentPath("PortalHeader.astro"),
      PageFrame: componentPath("PortalPageFrame.astro"),
      TwoColumnContent: componentPath("PortalTwoColumnContent.astro"),
      Sidebar: componentPath("PortalSidebar.astro"),
      ThemeProvider: componentPath("PortalThemeProvider.astro"),
      ThemeSelect: componentPath("PortalThemeSelect.astro"),
      PageTitle: componentPath("PortalPageTitle.astro"),
      Hero: componentPath("PortalHero.astro"),
      Pagination: componentPath("PortalPagination.astro"),
      TableOfContents: componentPath("PortalTableOfContents.astro"),
    },
    // The theme.css files come after all of the portal's styles, so their plain selectors win.
    customCss: [THEME_CSS_MODULE, USER_CSS_MODULE],
    expressiveCode: {
      themes: ["github-dark", "github-light"],
      // Same corners and border as the callouts. Shell code too gets the code frame, so a header (lightly
      // tinted) shows only for a block with a title, never as an empty terminal title bar. A block asks for
      // the terminal window with `frame="terminal"` (its dots are colored in styles/portal-theme.css).
      defaultProps: { frame: "code" },
      // Shiki has no Markdoc grammar; Markdown highlighting fits ```markdoc examples best.
      shiki: { langAlias: { markdoc: "md", mdoc: "md" } },
      styleOverrides: {
        borderRadius: "var(--portal-radius)",
        borderColor: "var(--portal-border)",
        codeBackground: codeBackground(CODE_BACKGROUND.dark, CODE_BACKGROUND.light),
        frames: {
          frameBoxShadowCssValue: "none",
          terminalBackground: codeBackground("#1f2428", "#f6f8fa"),
          editorTabBarBackground: "color-mix(in oklab, var(--portal-fg) 5%, var(--portal-bg))",
          editorTabBarBorderBottomColor: "var(--portal-border)",
          editorActiveTabBackground: "transparent",
          editorActiveTabBorderColor: "transparent",
          editorActiveTabIndicatorTopColor: "transparent",
          editorActiveTabIndicatorBottomColor: "transparent",
          terminalTitlebarBackground: "color-mix(in oklab, var(--portal-fg) 5%, var(--portal-bg))",
          terminalTitlebarBorderBottomColor: "var(--portal-border)",
          terminalTitlebarDotsOpacity: "1",
        },
      },
    },
    // No <rapi-doc> on documentation pages: the RapiDoc bundle is loaded by the API reference pages only.
    head: portalHeadEntries(portalConfig),
  };
}
