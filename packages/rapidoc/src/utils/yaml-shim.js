/**
 * What @scalar/openapi-parser and its packages import from `yaml`, on our own reader (yaml.js). The builds
 * that bundle the parser alias `yaml` to this file (`resolve.alias` in the Vite configs of `rapidoc` and
 * `rapipdf`), so a bundle holds js-yaml only. Nothing imports this file by path.
 *
 * It has the names those packages use and no others: `tests/unit/yaml-shim.test.js` fails when an update of
 * theirs imports another one. Options are ignored: the reader always applies merge keys and has no limit on
 * aliases, which is what they ask for.
 */
import { dump } from "js-yaml";
import { parseYaml } from "./yaml.js";

/** @param {string} text */
export const parse = (text) => parseYaml(text);

/** @param {unknown} value */
export const stringify = (value) => dump(value);

export default { parse, stringify };
