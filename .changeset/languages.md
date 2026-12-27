---
"rapidoc": minor
"@rapidoc/prerender": minor
"rapipdf": patch
---

RapiDoc in other languages: `language="de"` on `<rapi-doc>` and `<rapi-doc-mini>` shows RapiDoc's own texts in German. Also Arabic (`ar`, laid out from right to left), Spanish (`es`), French (`fr`), Japanese (`ja`), Portuguese (`pt`), Russian (`ru`) and Chinese (`zh`); the default is English. `labels='{"overview": "Start"}'` replaces single texts; `lang/en.json` has them all, to translate into a language of your own. The languages are files of their own (`lang/de.js`, next to `rapidoc-min.js`), loaded only when used: if you host `rapidoc-min.js` yourself, copy the `lang` folder too. `@rapidoc/prerender` takes the same two options and writes the HTML in that language. RapiPdf only changes inside.
