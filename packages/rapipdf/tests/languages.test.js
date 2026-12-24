import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { buildDocDefinition, DEFAULT_LABELS, LANGUAGES } from "../src/core/index.js";
import { labelsFor } from "../src/core/labels.js";
import { TRANSLATIONS } from "../src/core/translations.js";
import montserrat from "../src/fonts/montserrat.js";
import fontFiles from "../src/vfs_fonts.js";

const require = createRequire(import.meta.url);
const fontkit = createRequire(require.resolve("pdfmake/package.json"))("fontkit");

const spec = {
  info: { title: "Orders", version: "1" },
  paths: {
    "/orders/{id}": {
      get: {
        tags: ["orders"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "ok" } },
      },
    },
  },
};
const printed = (options) => JSON.stringify(buildDocDefinition(spec, options).content);

describe("languages", () => {
  for (const [language, labels] of Object.entries(TRANSLATIONS)) {
    it(`${language} has every label, in letters the fonts have`, () => {
      assert.deepEqual(Object.keys(labels).sort(), Object.keys(DEFAULT_LABELS).sort());
      const fonts = Object.entries({ ...fontFiles, ...montserrat })
        .filter(([name]) => !name.startsWith("RobotoMono"))
        .map(([name, base64]) => [name, fontkit.create(Buffer.from(base64, "base64"))]);
      assert.ok(fonts.length >= 3);
      for (const [key, text] of Object.entries(labels)) {
        assert.ok(text.trim(), key);
        for (const char of text + text.toUpperCase()) {
          for (const [name, font] of fonts)
            assert.ok(
              font.hasGlyphForCodePoint(char.codePointAt(0)),
              `${name}: "${char}" of ${key}`,
            );
        }
      }
    });
  }

  it("prints the labels of the language, with your own over them", () => {
    const german = printed({ language: "de" });
    assert.match(german, /"ANFRAGE"/);
    assert.match(german, /"PFADPARAMETER"/);
    assert.doesNotMatch(german, /"REQUEST"|PATH PARAMETERS/);
    const own = printed({ language: "de", labels: { request: "AUFRUF" } });
    assert.match(own, /"AUFRUF"/);
    assert.match(own, /"ANTWORT"/);
    assert.equal(printed({ language: "" }), printed({}));
  });

  it("takes a region, and rejects a language it doesn't have", () => {
    assert.equal(labelsFor("pt-BR").request, "REQUISIÇÃO");
    assert.throws(() => labelsFor("ja"), /No labels for the language "ja": use en, de/);
    assert.deepEqual(LANGUAGES, ["en", "de", "fr", "es", "pt", "ru"]);
  });

  it("keeps the label `parameters` of earlier versions working", () => {
    assert.match(printed({ labels: { parameters: "Params" } }), /"PATH PARAMS"/);
  });
});
