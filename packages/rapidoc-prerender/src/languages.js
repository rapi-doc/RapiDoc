/**
 * The texts of the HTML, in the language asked for. All the language packs of `<rapi-doc>` are in this
 * package: rendering can't wait for one, and nothing here is downloaded by a browser.
 */
import ar from "../../rapidoc/src/lang/ar.js";
import de from "../../rapidoc/src/lang/de.js";
import es from "../../rapidoc/src/lang/es.js";
import fr from "../../rapidoc/src/lang/fr.js";
import ja from "../../rapidoc/src/lang/ja.js";
import pt from "../../rapidoc/src/lang/pt.js";
import ru from "../../rapidoc/src/lang/ru.js";
import zh from "../../rapidoc/src/lang/zh.js";
import { languageCode, textsOf } from "../../rapidoc/src/utils/language.js";

const PACKS = { ar, de, es, fr, ja, pt, ru, zh };

/** The options that decide the texts, each an attribute of <rapi-doc>. */
export const LANGUAGE_OPTIONS = ["language", "labels"];

/** `labels` as an object: it can be given as one, or as the JSON text of the attribute. */
function readLabels(labels) {
  if (typeof labels !== "string") return labels;
  try {
    return JSON.parse(labels);
  } catch (err) {
    throw new Error(`The option "labels" is not valid JSON: ${err.message}`, { cause: err });
  }
}

/**
 * Every text for `language` and `labels`, as <rapi-doc> has them: English for a language without a pack.
 *
 * @param {{ language?: string, labels?: object | string }} options
 */
export function textsFor({ language, labels } = {}) {
  const code = languageCode(language);
  return textsOf(Object.hasOwn(PACKS, code) ? PACKS[code] : null, readLabels(labels));
}
