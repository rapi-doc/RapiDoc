import Slugger from "github-slugger";

/**
 * Converts any string (camelCase, PascalCase, snake_case, spaces, slashes) to clean kebab-case.
 *
 * @param {string} str
 * @returns {string}
 */
export function toKebabCase(str) {
  return kebabOf(str, /[^a-zA-Z0-9-]/g);
}

function kebabOf(str, dropped) {
  return String(str || "")
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/[_\s/\\.]+/g, "-")
    .replace(dropped, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

/**
 * A slug for every tag of a spec, no two alike: `toKebabCase` of the name for the first tag that has it, and
 * for the others the name with the letters of its own script, or a number. "用户" is `用户`, and "C++" next to
 * "C" is `c-2`. Names listed first come first.
 *
 * @param {Array<string>} names
 * @returns {Map<string, string>}
 */
export function uniqueTagSlugs(names) {
  const slugs = new Map();
  const used = new Set([""]);
  const give = (name, slug) => {
    if (used.has(slug)) return;
    slugs.set(name, slug);
    used.add(slug);
  };
  const others = () => [...new Set(names)].filter((name) => !slugs.has(name));
  // Every name with a slug to itself before any other: "C 2" keeps `c-2` although "C++" is first
  others().forEach((name) => give(name, toKebabCase(name)));
  const ownScript = (name) => kebabOf(String(name || "").normalize("NFC"), /[^\p{L}\p{M}\p{N}-]/gu);
  others().forEach((name) => give(name, ownScript(name)));
  others().forEach((name) => {
    for (let n = 2; !slugs.has(name); n += 1) give(name, `${ownScript(name) || "tag"}-${n}`);
  });
  return slugs;
}

/** The slug of a parsed tag: the end of its element ID, and of its page's address in a portal. */
export const tagSlugOf = (tag) => tag.slug ?? toKebabCase(tag.name);

/**
 * Clamps a slug at a word boundary to prevent URL bloat from lengthy summaries.
 *
 * @param {string} slug
 * @param {number} [maxLen=40]
 * @returns {string}
 */
export function clampWordBoundary(slug, maxLen = 40) {
  if (!slug || slug.length <= maxLen) return slug;
  const cut = slug.slice(0, maxLen);
  const lastHyphen = cut.lastIndexOf("-");
  return lastHyphen > 8 ? cut.slice(0, lastHyphen) : cut;
}

/**
 * Anchor for an operation built from its method and path only (e.g. "get-routes-id-estimate"). It changes
 * only when the endpoint itself changes, so every operation can also be reached by it (see getTargetElement).
 *
 * @param {string} method
 * @param {string} path
 * @returns {string}
 */
export function methodPathSlug(method, path) {
  const cleanMethod = (method || "get").toLowerCase();
  const cleanPath = (path || "")
    .replace(/[{}]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleanPath ? `${cleanMethod}-${cleanPath}` : cleanMethod;
}

/**
 * Which field an operation's anchor is built from: 'operationId' (stable), 'summary' (changes when the
 * summary is edited) or 'path' (method + path). Mirrors the candidate order of OperationSlugger.slugOp().
 *
 * @param {Object} op - Operation object with { operationId, summary }
 * @returns {'operationId' | 'summary' | 'path'}
 */
export function operationAnchorSource(op = {}) {
  if (typeof op.operationId === "string") {
    const trimmed = op.operationId.trim();
    if (
      trimmed.length > 0 &&
      trimmed.length <= 45 &&
      !/^(endpoint|operation|method|api)[-_]?\d+$/i.test(trimmed) &&
      toKebabCase(trimmed)
    ) {
      return "operationId";
    }
  }
  if (typeof op.summary === "string" && toKebabCase(op.summary.trim().slice(0, 100))) {
    return "summary";
  }
  return "path";
}

/**
 * Deterministic, collision-free operation anchor slugger for OpenAPI specs.
 */
export class OperationSlugger {
  constructor() {
    this.slugger = new Slugger();
    this.used = new Set();
    this.opMap = new Map();
  }

  reset() {
    this.slugger.reset();
    this.used.clear();
    this.opMap.clear();
  }

  /**
   * Generates a clean operation slug candidate (without tag prefix).
   *
   * @param {Object} op - Operation object with { method, path, operationId, summary }
   * @returns {string} Operation slug candidate
   */
  slugOp(op = {}) {
    const source = operationAnchorSource(op);

    // Candidate 1: operationId (if concise: <= 45 chars and not a generic placeholder)
    if (source === "operationId") {
      return toKebabCase(op.operationId.trim());
    }

    // Candidate 2: summary (with early 100-char pre-slice and 40-char word-boundary clamp)
    if (source === "summary") {
      return clampWordBoundary(toKebabCase(op.summary.trim().slice(0, 100)), 40);
    }

    // Candidate 3: Method + Clean Path (guaranteed fallback if both opId and summary are missing)
    return methodPathSlug(op.method, op.path);
  }

  /**
   * Generates a clean, unique elementId for an operation.
   *
   * @param {Object} op - Operation object with { method, path, operationId, summary }
   * @param {string} [tagSlug=''] - Optional tag slug for hierarchical routing
   * @param {string} [tagKey] - Which tag it is, when other tags have the same `tagSlug`
   * @returns {string} Unique elementId
   */
  slug(op = {}, tagSlug = "", tagKey = tagSlug) {
    const opKey = tagKey
      ? `${tagKey}:${(op.method || "get").toLowerCase()} ${op.path || ""}`
      : `${(op.method || "get").toLowerCase()} ${op.path || ""}`;

    if (this.opMap.has(opKey)) {
      return this.opMap.get(opKey);
    }

    // Hierarchical style prefixes with tag if provided; `used` holds the prefixed slugs
    const prefix = tagSlug && tagSlug !== "general" ? `${tagSlug}--` : "";
    const base = this.slugOp(op);
    let candidate = `${prefix}${base}`;

    // Smart semantic collision differentiator:
    // If the base candidate has already been seen in this spec, attempt method-prefix first (e.g. post-webhooks)
    if (this.used.has(candidate)) {
      const method = (op.method || "get").toLowerCase();
      const methodCandidate = `${prefix}${method}-${base}`;
      if (!this.used.has(methodCandidate)) {
        candidate = methodCandidate;
      }
    }

    // Guaranteed uniqueness via GitHub slugger registry
    const finalSlug = this.slugger.slug(candidate);
    this.used.add(finalSlug);
    if (opKey) {
      this.opMap.set(opKey, finalSlug);
    }
    return finalSlug;
  }

  /**
   * Generates a clean elementId for a tag.
   *
   * @param {string} name
   * @returns {string}
   */
  slugTag(name) {
    return `tag--${toKebabCase(name)}`;
  }

  /**
   * Generates a clean elementId for a tag group.
   *
   * @param {string} name
   * @returns {string}
   */
  slugTagGroup(name) {
    return `tag-group--${toKebabCase(name)}`;
  }
}

/**
 * Factory helper to create an OperationSlugger instance.
 *
 * @param {Object} [options]
 * @returns {OperationSlugger}
 */
export function createSlugger(options) {
  return new OperationSlugger(options);
}

export default OperationSlugger;
