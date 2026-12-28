/**
 * Loads a language pack in the browser, and keeps an element's texts up to date with its `language` and
 * `labels`. Only the elements import this: the build makes each import() below a file of its own
 * (dist/lang/de.js, ...), fetched from the folder rapidoc-min.js is in.
 */
import { languageCode, textsOf } from "./language.js";

// Written out one by one: bundlers can only follow an import() with a fixed path
const PACKS = {
  ar: () => import("../lang/ar.js"),
  de: () => import("../lang/de.js"),
  es: () => import("../lang/es.js"),
  fr: () => import("../lang/fr.js"),
  ja: () => import("../lang/ja.js"),
  pt: () => import("../lang/pt.js"),
  ru: () => import("../lang/ru.js"),
  zh: () => import("../lang/zh.js"),
};

/** The languages with a pack, besides English */
export const LANGUAGES = Object.keys(PACKS);

/**
 * A controller for an element with `language`, `labels` and `texts`. It sets `texts`:
 * - at once for English, `labels`, and a language without a pack
 * - once the pack is there for the others. Until then the element keeps the texts it has
 *
 * A pack that can't be loaded gives English. The element waits for `loaded()` before it shows a spec, so a
 * page never starts in English and then changes.
 */
export class LanguageController {
  constructor(host) {
    this.host = host;
    /** The pack being loaded, or null when nothing is */
    this.ready = null;
    host.addController(this);
  }

  /** Resolves when no pack is being loaded (another one may start while the first loads) */
  async loaded() {
    while (this.ready) await this.ready;
  }

  // The element's attributes are set, and no spec is loading yet
  hostConnected() {
    this.update();
  }

  // Before each render: `language` or `labels` may have changed
  hostUpdate() {
    this.update();
  }

  update() {
    const { language, labels } = this.host;
    if (this.started && language === this.language && labels === this.labels) return;
    this.started = true;
    this.language = language;
    this.labels = labels;
    const code = languageCode(language);
    const load = Object.hasOwn(PACKS, code) ? PACKS[code] : null;
    if (!load) {
      this.ready = null;
      this.host.texts = textsOf(null, labels);
      return;
    }
    const ready = load()
      .then(
        (pack) => pack.default,
        (err) => {
          console.error(`RapiDoc: could not load the language "${language}": ${err.message}`);
          return null;
        },
      )
      .then((pack) => {
        if (this.ready !== ready) return; // another language was set since
        this.ready = null;
        this.host.texts = textsOf(pack, labels);
      });
    this.ready = ready;
  }
}
