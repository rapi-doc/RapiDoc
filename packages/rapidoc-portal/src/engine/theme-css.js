/**
 * Renders the portal theme stylesheet (styles/portal-theme.css) for a portal config.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_PRIMARY_COLOR, DEFAULT_LIGHT_ACCENT } from "../config/normalizer.js";
import { rapidocThemeAttributes } from "../components/rapidoc-theme.js";
import { accentColors } from "./accent-colors.js";

export { DEFAULT_PRIMARY_COLOR };

const THEME_CSS_PATH = fileURLToPath(new URL("../styles/portal-theme.css", import.meta.url));

/** The code blocks' background without --portal-code-bg: that of the github-dark and github-light code themes. */
export const CODE_BACKGROUND = { dark: "#24292e", light: "#ffffff" };

const SYSTEM_SANS_STACK = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`;
const SYSTEM_MONO_STACK = `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
const DEFAULT_MONO_STACK = `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Roboto Mono', monospace`;

/**
 * The CSS variables a portal's own stylesheets set, in them or in the files they `@import` by a relative path.
 *
 * @param {string[]} files - Absolute paths (`theme.css`)
 * @returns {Set<string>} Names, with their dashes
 */
export function declaredVariables(files = []) {
  const names = new Set();
  const seen = new Set();
  const read = (file) => {
    if (seen.has(file) || !fs.existsSync(file)) return;
    seen.add(file);
    const css = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, name] of css.matchAll(/(?:^|[\s;{])(--[\w-]+)\s*:/g)) names.add(name);
    for (const [, url] of css.matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/g))
      if (!/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(url)) read(path.resolve(path.dirname(file), url));
  };
  files.forEach(read);
  return names;
}

// RapiDoc's elements, each in the part of the page the portal draws it in. :where() keeps the rules as light as
// the portal's other defaults, so a plain `rapi-doc` selector in theme.css wins.
// An API with a RapiDoc theme of its own (`apis[].rapidoc.theme`) keeps that theme's surfaces.
const RAPIDOC_ELEMENTS =
  ":where(.portal-api-main rapi-doc:not([data-portal-preset]), .portal-api-operation rapi-doc-mini, .portal-workflow rapi-flow)";
const API_SIDEBAR = ":where(#portal-api-sidebar:not(.portal-api-preset))";

/**
 * Passes the colors a portal sets itself on to RapiDoc's own variables, so its API reference and the
 * operations and workflows in guides match. Only those: RapiDoc derives the rest from its background, and
 * a portal that sets none keeps RapiDoc's surfaces. None with a RapiDoc theme (`rapidoc.theme`), whose
 * colors go the other way, to the page around the reference (styles/api-reference.css).
 */
function referenceColorsCss(portalConfig) {
  if (rapidocThemeAttributes(portalConfig.rapidoc).usesPreset) return "";
  const names = declaredVariables(portalConfig.theme?.css);
  const pageOrSidebar = "var(--portal-sidebar-bg, var(--portal-bg))";
  const rules = [
    [
      "--portal-bg",
      RAPIDOC_ELEMENTS,
      `--background: var(--portal-bg); --sidebar: ${pageOrSidebar};`,
    ],
    ["--portal-fg", RAPIDOC_ELEMENTS, "--foreground: var(--portal-fg);"],
    ["--portal-heading", RAPIDOC_ELEMENTS, "--heading-color: var(--portal-heading);"],
    ["--portal-card-bg", RAPIDOC_ELEMENTS, "--card: var(--portal-card-bg);"],
    ["--portal-border", RAPIDOC_ELEMENTS, "--border: var(--portal-border);"],
    ["--portal-code-bg", RAPIDOC_ELEMENTS, "--code-bg: var(--portal-code-bg);"],
    // The filter box and the row under the pointer, which RapiDoc derives from its own page color
    [
      ["--portal-bg", "--portal-sidebar-bg"],
      API_SIDEBAR,
      `--input-background: color-mix(in srgb, ${pageOrSidebar} 80%, light-dark(#ffffff, #000000)); --sidebar-accent: var(--portal-hover-bg);`,
    ],
    ["--portal-border", API_SIDEBAR, "--input: var(--portal-border);"],
  ];
  return rules
    .filter(([when]) => [when].flat().some((name) => names.has(name)))
    .map(([, selector, declarations]) => `${selector} { ${declarations} }\n`)
    .join("");
}

/**
 * @param {object} portalConfig - Normalized rapidoc.config.yaml
 * @returns {string} CSS with the accent colors and font stacks filled in
 */
export function renderThemeCss(portalConfig = {}) {
  const primaryColor = portalConfig.theme?.primary || DEFAULT_PRIMARY_COLOR;
  const primaryLight =
    portalConfig.theme?.primaryLight || portalConfig.theme?.primary || DEFAULT_LIGHT_ACCENT.primary;
  const accent = accentColors(primaryColor);
  const accentLight = accentColors(primaryLight);
  // White on amber's light accent, as in RapiDoc's amber theme (4.52:1; black measures a little higher)
  const onPrimaryLight =
    primaryLight === DEFAULT_LIGHT_ACCENT.primary
      ? DEFAULT_LIGHT_ACCENT.onPrimary
      : accentLight.onPrimary;
  const fonts = portalConfig.theme?.fonts || {};
  const fontSans = fonts.sans ? `'${fonts.sans.family}', ${SYSTEM_SANS_STACK}` : SYSTEM_SANS_STACK;
  const fontMono = fonts.mono ? `'${fonts.mono.family}', ${SYSTEM_MONO_STACK}` : DEFAULT_MONO_STACK;

  const css = fs
    .readFileSync(THEME_CSS_PATH, "utf8")
    .replaceAll("__PORTAL_PRIMARY_COLOR__", primaryColor)
    .replaceAll("__PORTAL_ON_PRIMARY__", accent.onPrimary)
    .replaceAll("__PORTAL_PRIMARY_LIGHT__", primaryLight)
    .replaceAll("__PORTAL_ON_PRIMARY_LIGHT__", onPrimaryLight)
    .replaceAll("__PORTAL_PRIMARY_TEXT_LIGHT__", accentLight.textLight)
    .replaceAll("__PORTAL_PRIMARY_TEXT_DARK__", accent.textDark)
    .replaceAll("__CODE_BACKGROUND_DARK__", CODE_BACKGROUND.dark)
    .replaceAll("__CODE_BACKGROUND_LIGHT__", CODE_BACKGROUND.light)
    .replaceAll("__FONT_SANS_STACK__", fontSans)
    .replaceAll("__FONT_MONO_STACK__", fontMono);
  return css + referenceColorsCss(portalConfig);
}
