// The texts of the elements in other languages: the packs in packages/rapidoc/src/lang, how `language` and
// `labels` decide a text, and the HTML of @rapidoc/prerender.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import en from "../../packages/rapidoc/src/lang/en.js";
import {
  fill,
  fillHtml,
  languageCode,
  textsOf,
} from "../../packages/rapidoc/src/utils/language.js";
import { LANGUAGES } from "../../packages/rapidoc/src/utils/language-packs.js";
import {
  getNavBarHtml,
  getSpecNavigation,
  renderRapiDoc,
} from "../../packages/rapidoc-prerender/src/index.js";

const packs = Object.fromEntries(
  await Promise.all(
    LANGUAGES.map(async (code) => [
      code,
      (await import(`../../packages/rapidoc/src/lang/${code}.js`)).default,
    ]),
  ),
);

const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g))].sort();

const spec = {
  openapi: "3.1.0",
  info: { title: "Pets", version: "1.0.0" },
  paths: { "/pets": { get: { summary: "List pets", responses: { 200: { description: "OK" } } } } },
};

describe("language packs", () => {
  it("has a pack for every file, and a file for every pack", () => {
    const files = fs
      .readdirSync(new URL("../../packages/rapidoc/src/lang/", import.meta.url))
      .filter((name) => name.endsWith(".js") && name !== "en.js")
      .map((name) => name.slice(0, -3));
    assert.deepEqual(files.sort(), [...LANGUAGES].sort());
  });

  for (const [code, pack] of Object.entries(packs)) {
    it(`${code} has every text, and no other`, () => {
      assert.deepEqual(Object.keys(pack).sort(), Object.keys(en).sort());
      for (const [name, text] of Object.entries(pack)) {
        assert.ok(text.trim(), `${name} is empty`);
      }
      assert.match(pack.direction, /^(ltr|rtl)$/);
    });

    it(`${code} has the placeholders of the English texts`, () => {
      for (const [name, text] of Object.entries(pack)) {
        // "1 operation": a language may leave the number out, or write it with a placeholder
        if (name.endsWith("CountOne")) continue;
        assert.deepEqual(placeholders(text), placeholders(en[name]), name);
      }
    });
  }
});

describe("the texts of an element", () => {
  it("reads a language without its region", () => {
    for (const language of ["pt", "pt-BR", "PT_br", " pt "]) {
      assert.equal(languageCode(language), "pt");
    }
    for (const language of ["", undefined, null]) assert.equal(languageCode(language), "en");
  });

  it("puts labels over the pack, and English under it", () => {
    assert.equal(textsOf().overview, en.overview);
    const texts = textsOf({ overview: "Überblick" }, { search: "Finden" });
    assert.equal(texts.overview, "Überblick");
    assert.equal(texts.search, "Finden");
    assert.equal(texts.authentication, en.authentication);
  });

  it("leaves out labels that are no text", () => {
    assert.equal(textsOf(null, { overview: 3, search: null }).overview, en.overview);
    assert.equal(textsOf(null, "overview").overview, en.overview);
  });

  it("fills placeholders in the text's own order", () => {
    assert.equal(fill("{b} von {a}", { a: 1, b: 2 }), "2 von 1");
    assert.equal(fill("{a} {other}", { a: 0 }), "0 {other}", "an unknown one stays");
    assert.deepEqual(fillHtml("in {place}: {name}", { name: "N", place: "P" }), [
      "in ",
      "P",
      ": ",
      "N",
      "",
    ]);
  });
});

describe("@rapidoc/prerender in another language", () => {
  it("writes the HTML in the language, and the attribute for the element that takes it over", async () => {
    const html = await renderRapiDoc({ spec, language: "de-AT" });
    assert.match(html, /<rapi-doc[^>]* language="de-AT"/);
    assert.ok(html.includes(packs.de.authentication) || html.includes(packs.de.overview));
    assert.ok(html.includes(packs.de.response));
    assert.ok(html.includes("List pets"), "the spec's own texts stay");
    assert.ok(!html.includes(`>${en.overview}<`), "no English overview");
  });

  it("takes labels as an object or as JSON, and writes them on the tag", async () => {
    for (const labels of [{ response: "Rückgabe" }, '{"response":"Rückgabe"}']) {
      const html = await renderRapiDoc({ spec, language: "de", labels });
      assert.ok(html.includes("Rückgabe"));
      assert.match(html, /<rapi-doc[^>]* labels="{&quot;response&quot;:&quot;Rückgabe&quot;}"/);
    }
    await assert.rejects(renderRapiDoc({ spec, labels: "{response}" }), /"labels" is not valid/);
  });

  it("is in English for a language without a pack", async () => {
    const plain = await getNavBarHtml(spec);
    assert.equal(await getNavBarHtml(spec, { language: "xx" }), plain);
    assert.notEqual(await getNavBarHtml(spec, { language: "ja" }), plain);
  });

  it("keeps the links the same in every language", async () => {
    const links = (html) => html.match(/href="[^"]*"/g);
    const plain = links(await getNavBarHtml(spec));
    assert.ok(plain.length);
    for (const language of LANGUAGES) {
      assert.deepEqual(links(await getNavBarHtml(spec, { language })), plain, language);
    }
  });

  it("names the tag of operations without one", async () => {
    const navigation = await getSpecNavigation(spec, { language: "de" });
    assert.ok(JSON.stringify(navigation).includes(packs.de.generalTag));
  });
});
