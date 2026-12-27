# RapiDoc Texts

## Overview

Every text `<rapi-doc>` and `<rapi-doc-mini>` show by themselves, one file per language. `en.js` is in
`dist/rapidoc-min.js`; each other file is a language pack, built to `dist/lang/<code>.js` and loaded when
`language` asks for it. `@rapidoc/prerender` has them all. `<rapi-flow>` and RapiDoc Portal don't use them.

## Interface

- `en.js`: default export, all texts by name; `LIMITS`, the part `utils/schema-utils.js` needs (`rapipdf`
  bundles that file, and must not get the rest).
- `dist/lang/en.json`: `en.js` as JSON, written by every build (`scripts/rapidoc-metadata.js`) for people who
  translate it for `labels`. Nothing loads it, and `integration.json` does not list it.
- `<code>.js`: default export, the same names in that language.

## Invariants

- **A name is public.** Pages replace texts by name with `labels`; renaming or removing one breaks them.
- **A pack has every name, and the `{placeholders}` of the English text**, in any order. Only a `...One` text
  (a count of exactly 1) may leave its number out.
- **Texts are plain text**, never HTML: templates escape them.
- **`direction` is not a text**: `"rtl"` or `"ltr"`, the direction of the page unless `page-direction` sets it.
- **Stays as it is**: HTTP methods, header names, schema types, and names such as OAuth, cURL and MCP.

## Changing texts

- **A new text**: add it to `en.js` and to every pack, then read it from `texts` in the template.
- **A new language**: add `<code>.js`, its line in `PACKS` of `utils/language-packs.js`, the value in the
  `language` type of `rapidoc.ts` and `rapidoc-mini.ts`, its import in `packages/rapidoc-prerender/src/languages.js`,
  the file in `.github/workflows/dist-branch.yml` (cache refresh), and the table in the docs
  (`sites/rapidoc/docs/rapidoc/customizing/language.mdx`).

## Verification

`tests/unit/language.test.js` (every pack complete, same placeholders), `tests/e2e/language.test.js`.
