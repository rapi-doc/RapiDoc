/**
 * `@rapidoc/prerender/internal`: used by the other RapiDoc packages. Not public API and not covered by
 * semver; the parsed model (`ResolvedSpec`) follows RapiDoc's parser and changes with it.
 */

import type { NavBarOptions, SpecOptions } from "./index.js";

/** The parsed model the templates render. Opaque: pass it on, don't read it. */
export type ResolvedSpec = Record<string, any>;

/**
 * Loads and parses a spec: a URL, a file path, JSON or YAML text, or an object. Throws when it cannot
 * be loaded or parsed ("file not found: <path>" for a path that is not a file).
 */
export function resolveSpecInput(
  specInput: string | object,
  options?: SpecOptions,
): Promise<ResolvedSpec>;

/**
 * One page of a reference with a page per tag, in any render style, for the shadow root of a `<rapi-doc>`. It has the first of
 * these that is within `maxBytes`: everything, titles with descriptions and parameters, titles with
 * descriptions, those of as many operations as fit (`partial`), or nothing (`none`).
 */
export function renderReferencePage(
  resolvedSpec: ResolvedSpec,
  options: {
    tagId?: string;
    sectionHref?: (elementId: string) => string;
    maxBytes?: number;
    [attribute: string]: unknown;
  },
): { html: string; detail: "full" | "parameters" | "descriptions" | "partial" | "none" };

/** The inline style `<rapi-doc>` gives itself for a hex accent color; "" for a preset. */
export function customThemeStyle(color: string): string;

/** The CSS of pre-rendered HTML: `<rapi-doc>`'s and that of the elements inside it. */
export function getPrerenderCss(options?: { scope?: string }): string;

/** The address of a section, by its element id, in a reference with a page per tag. */
export function sectionLinks(
  resolvedSpec: ResolvedSpec,
  basePath: string,
): (elementId: string) => string;

/** The sidebar's HTML from a parsed model; `getNavBarHtml` without loading the spec. */
export function renderNavBarHtml(resolvedSpec: ResolvedSpec, options?: NavBarOptions): string;

/**
 * The tags, tag groups and operations of a spec object, without resolving its `$ref`s: synchronous, with
 * the ids and order `resolveSpecInput` gives. Changes the object (`filterOperations` removes operations).
 */
export function parseSpecTags(
  spec: object,
  options?: {
    generateMissingTags?: boolean | string;
    filterOperations?: string;
    showUnusedTags?: boolean;
  },
): { tags: Record<string, any>[]; tagGroups: Record<string, any>[] };

/** The sidebar's link to every shown operation, by the model's operation object, in the sidebar's order. */
export function operationLinks(
  resolvedSpec: ResolvedSpec,
  options?: { basePath?: string; routingMode?: "single-page" | "tag-pages" },
): Map<object, { tag: Record<string, any>; elementId: string; slug: string; href: string }>;

/** Serializes a Lit `TemplateResult` to HTML without a DOM. */
export function renderTemplateToString(result: any, options?: { stripComments?: boolean }): string;
export function escapeHtml(str: string): string;

/** The slug of a parsed tag: the end of its element ID, and of its page's address in a portal. */
export function tagSlugOf(tag: { name: string; slug?: string }): string;

/** The anchors of a spec's operations and tags, as `<rapi-doc>` computes them. */
export class OperationSlugger {
  reset(): void;
  slugOp(op: { method?: string; path?: string; operationId?: string; summary?: string }): string;
  slug(
    op: { method?: string; path?: string; operationId?: string; summary?: string },
    tagSlug?: string,
    tagKey?: string,
  ): string;
  slugTag(name: string): string;
  slugTagGroup(name: string): string;
}
