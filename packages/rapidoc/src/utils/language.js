/**
 * The texts RapiDoc shows, in the language of `language`, with the page's own (`labels`) over them.
 * Headless: the templates, the elements and @rapidoc/prerender use it. The packs are not imported here:
 * <rapi-doc> loads the one it needs (language-packs.js), @rapidoc/prerender has them all.
 */
import EN from "../lang/en.js";

/** `pt-BR` and `PT_br` are `pt`: the packs have no regions */
export function languageCode(language) {
  return String(language || "en")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
}

/**
 * Every text, by the names in lang/en.js. English where the pack has none (or there is no pack).
 *
 * @param {object} [pack] - A language pack
 * @param {object} [labels] - The page's own texts; what is not text is left out
 */
export function textsOf(pack, labels) {
  if (!pack && !labels) return EN;
  const own = labels && typeof labels === "object" ? Object.entries(labels) : [];
  return {
    ...EN,
    ...pack,
    ...Object.fromEntries(own.filter(([, text]) => typeof text === "string")),
  };
}

/**
 * The direction of an element's page: `page-direction`, or else that of the language. The header and the
 * dialogs set it themselves: they are outside the main body.
 */
export function directionOf(host) {
  return host.pageDirection || host.texts.direction;
}

/** A text with its `{name}`s replaced: `fill("Send {name}", { name: "X-Key" })` */
export function fill(text, values) {
  return text.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);
}

/** The same for a Lit template, where a value can be a template too: the parts, in the text's order */
export function fillHtml(text, values) {
  return text.split(/(\{\w+\})/).map((part) => values[part.slice(1, -1)] ?? part);
}

/** The limits of `getTypeInfo` as one text: "Min 1┃Max 10" */
export function limitsText(limits, texts) {
  return (limits || []).map(([name, values]) => fill(texts[name], values)).join("┃");
}

/** A counted thing: "1 operation", "3 operations". `noun` is the start of its names: `operation` */
export function countText(texts, noun, count) {
  return fill(texts[count === 1 ? `${noun}CountOne` : `${noun}Count`], { count });
}

// Names the spec parser makes. They stay English in the parsed spec, where links and ids are made from
// them, and are translated where they are shown.

/** A tag's name; the tag of operations without one is "General" */
export function tagTitle(tag, texts) {
  return tag.isForUntagged ? texts.generalTag : tag.displayName || tag.name || "";
}

/** The name of a kind of component (Schemas, Responses, ...); one of the spec's own keeps its name */
export function componentTitle(component, texts) {
  return texts[`${component.key}Component`] || component.name;
}

/** What a kind of component is for */
export function componentAbout(component, texts) {
  return texts[`${component.key}ComponentAbout`] || component.description || "";
}

/** A security scheme's type: "API Key (X-Key)", "HTTP Basic", ... */
export function schemeTitle(scheme, texts) {
  return scheme?.type === "apiKey"
    ? fill(texts.apiKeyNamed, { name: scheme.name })
    : scheme?.typeDisplay || "";
}

/** Why a spec could not be shown */
export function specErrorText(spec, texts) {
  const { text, values } = spec.specError || {};
  return text ? fill(texts[text], values || {}) : spec.info?.description || "";
}
