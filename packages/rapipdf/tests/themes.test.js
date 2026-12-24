import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import zlib from "node:zlib";
import { contrast, readableOn, textOn } from "../src/core/colors.js";
import { COVERED, HEADING_FONT } from "../src/core/themes/heading-font.js";
import montserrat from "../src/fonts/montserrat.js";
import fontFiles from "../src/vfs_fonts.js";
import { placeLogo, readLogo } from "../src/core/logo.js";
import {
  buildDocDefinition,
  generatePdf,
  loadLogo,
  loadSpecFile,
  renderPdf,
  THEME_NAMES,
} from "../src/node.js";
import { readSpec } from "./helpers/definitions.js";
import { nodesOf, spec, textOf } from "./helpers/orders.js";

/*
 * The themes, their colors and the logo. Pages are checked after a render: pdfmake writes to each node
 * where it printed it.
 */

const STRICT_COLORS = THEME_NAMES.filter((name) => name !== "plain");

const allText = (definition) => nodesOf(definition.content).map(textOf).join("\n");
/** The shapes of a cover: their corners as [x, y], and the two colors each fades between. */
const coverShapes = (definition) => {
  const { svg } = definition.background(1);
  const corners = [...svg.matchAll(/ points="([^"]+)"/g)];
  const colors = [...svg.matchAll(/stop-color="(#[0-9a-f]{6})"/g)].map(([, color]) => color);
  return corners.map(([, points], i) => ({
    corners: points.split(" ").map((point) => point.split(",").map(Number)),
    colors: colors.slice(i * 2, i * 2 + 2),
  }));
};
/** The logo in a document: not the shapes a theme draws. */
const logosIn = (content) =>
  nodesOf(content).filter((node) => node.image || (node.svg && !node.svg.includes("fade0")));
const isInside = (corners, [x, y]) => {
  let inside = false;
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners.at(i - 1);
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
};
/** The shapes that a point of the cover is on, the last one in front. */
const shapesAt = (definition, point) =>
  coverShapes(definition).filter(({ corners }) => isInside(corners, point));
const coverFill = (definition) => shapesAt(definition, [380, 20]).at(-1).colors[0];

const png = (width, height) => {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  new DataView(bytes.buffer).setUint32(16, width);
  new DataView(bytes.buffer).setUint32(20, height);
  return bytes;
};
const svg = (attributes, before = "") =>
  new TextEncoder().encode(
    `${before}<svg xmlns="http://www.w3.org/2000/svg" ${attributes}><rect width="9" height="9"/></svg>`,
  );
// A 1x1 image that pdfmake can decode
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("themes", () => {
  it("modern is the default, and a name that does not exist is an error", () => {
    const modern = JSON.stringify(buildDocDefinition(spec(), { theme: "modern" }));
    assert.equal(JSON.stringify(buildDocDefinition(spec())), modern);
    assert.throws(() => buildDocDefinition(spec(), { theme: "dark" }), /plain, modern, classic/);
  });

  for (const theme of THEME_NAMES) {
    it(`${theme} prints everything there is to say`, () => {
      const definition = buildDocDefinition(spec(), { theme, includeExamples: true });
      const text = allText(definition);
      const expected = `API REFERENCE|Orders API|2.4.0|Orders from any channel|here|Limits
        |https://api.example.com/v2|Production|Orders team|orders@example.com|MIT License|MIT
        |api_key|X-Key|1. ORDERS|/orders|List orders|Newest first.|limit|integer|200
        |A page of orders|sku|ord_1`;
      for (const part of expected.split("|").map((item) => item.trim())) {
        assert.ok(text.toUpperCase().includes(part.toUpperCase()), `${theme} leaves out "${part}"`);
      }
    });

    it(`${theme} has a cover only with includeInfo, and no footer on it`, () => {
      const withCover = buildDocDefinition(spec(), { theme });
      assert.equal(withCover.background(2), null);
      assert.equal(withCover.footer(1, 9), null);
      assert.match(JSON.stringify(withCover.footer(2, 9)), /Orders API {2}2\.4\.0/);
      const without = buildDocDefinition(spec(), { theme, includeInfo: false });
      assert.equal(without.background(1), null);
      assert.ok(without.footer(1, 9));
      assert.doesNotMatch(allText(without), /About this API/);
    });

    it(`${theme} renders every fixture spec, and one with almost nothing in it`, async () => {
      for (const file of [
        "petstore_extended.yaml",
        "data-types.yaml",
        "openapi3_with_examples.json",
      ])
        for (const schemaStyle of ["tree", "table"]) {
          const options = { theme, schemaStyle, includeExamples: true, includeApiList: true };
          const pdf = await generatePdf(readSpec(file), options);
          assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
        }
      await generatePdf(
        { openapi: "3.0.0", paths: { "/a": { get: { responses: {} } } } },
        { theme },
      );
    });

    it(`${theme} replaces any label`, () => {
      const labels = { aboutApi: "Info", index: "Inhalt", contact: "KONTAKT" };
      const text = allText(buildDocDefinition(spec(), { theme, labels }));
      for (const label of Object.values(labels)) assert.ok(text.includes(label), label);
    });
  }
});

describe("the same document in every theme", () => {
  const document = () => {
    const doc = spec();
    const { schema } = doc.paths["/orders"].get.responses[200].content["application/json"];
    Object.assign(schema.properties, {
      status: { type: "string", enum: ["paid", "sent"], default: "paid", description: "Now" },
      sku: { type: "string", pattern: "^[A-Z]l1$" },
    });
    return doc;
  };
  const build = (options) => buildDocDefinition(document(), { includeApiList: true, ...options });

  it("has the same pages, tables and text, in the same sizes", () => {
    // What the sections write: everything with a named style, which the themes' own blocks don't use
    const written = (theme) =>
      nodesOf(build({ theme }).content)
        .filter((node) => node.style)
        .map((node) => `${[node.style].flat().join(" ")}: ${textOf(node)}`);
    const plain = written("plain");
    assert.ok(plain.length > 40);
    for (const theme of STRICT_COLORS) assert.deepEqual(written(theme), plain, theme);
  });

  const runsOf = (node) => (Array.isArray(node.text) ? node.text.flatMap(runsOf) : [node]);

  it("prints only names, patterns and code in the fixed-width font", () => {
    for (const schemaStyle of ["tree", "table"]) {
      const runs = nodesOf(build({ schemaStyle }).content)
        .flatMap(runsOf)
        .filter((node) => [node.style].flat().includes("mono") && typeof node.text === "string")
        .map((node) => node.text.replace(/[[\]{}*]/g, "").trim())
        .filter(Boolean);
      assert.deepEqual(
        [...new Set(runs)].sort(),
        ["X-Key", "^A-Zl1$", "before", "id", "limit", "lines", "sku", "status"].sort(),
        schemaStyle,
      );
    }
  });

  it("prints names in a size that goes with the text beside them, on the same baseline", async () => {
    for (const schemaStyle of ["tree", "table"]) {
      const doc = spec();
      doc.paths["/orders"].get.parameters[0].description = "Up to `100`";
      const definition = buildDocDefinition(await loadSpecFile(doc), { schemaStyle });
      const { styles } = definition;
      assert.deepEqual([styles.mono.fontSize, styles.sub.fontSize], [8.5, 9]);
      const nodes = nodesOf(definition.content);
      const code = nodes.flatMap(runsOf).find((run) => run.text === "100");
      assert.deepEqual(code.style, ["mono"]);
      await renderPdf(definition);

      // The tallest font of a line puts all of it down, also that of an empty run
      const ascent = (run) => {
        const [names, inherited] = [[run.style].flat(), { fontSize: 12 }];
        const { font, fontSize } = Object.assign(inherited, ...names.map((name) => styles[name]));
        return fontSize * (font === "RobotoMono" ? 1.0478515625 : 0.927734375);
      };
      const baselines = (text) =>
        nodes
          .filter((node) => textOf(node) === text && node.positions?.length)
          .map((node) => {
            const runs = runsOf(node).map((run) => (typeof run === "string" ? { text: run } : run));
            return node.positions[0].top + Math.max(...runs.map(ascent));
          });
      for (const [name, type] of [
        ["limit", "integer"],
        ["id", "string"],
        ["sku", "string"],
      ]) {
        const [at] = baselines(name);
        const gaps = baselines(type).map((beside) => Math.abs(beside - at));
        assert.ok(Math.min(...gaps) < 0.2, `${schemaStyle} ${name}: ${gaps}`);
      }
    }
  });

  it("marks what is required with the same star after its name, wherever it is", () => {
    const doc = spec();
    const schema = { type: "object", required: ["id"], properties: { id: { type: "string" } } };
    Object.assign(doc.paths["/orders"].get, {
      parameters: [{ name: "id", in: "query", required: true, schema: { type: "string" } }],
      requestBody: {
        content: { "application/json": { schema }, "multipart/form-data": { schema } },
      },
      responses: {},
    });
    doc.paths = { "/orders": { get: doc.paths["/orders"].get } };
    for (const theme of THEME_NAMES) {
      for (const schemaStyle of ["tree", "table"]) {
        const { content } = buildDocDefinition(doc, { theme, schemaStyle });
        const names = nodesOf(content).filter((node) => textOf(node).trim() === "id*");
        assert.equal(names.length, 3, `${theme} ${schemaStyle}`); // parameter, field, form field
        for (const { text } of names) {
          assert.deepEqual(text.find((run) => run.text === "*").style, ["mono", "red"]);
        }
      }
    }
  });

  it("starts an object without a name at its brace, in line with the closing one", () => {
    const { content } = buildDocDefinition(spec());
    const texts = nodesOf(content).map(textOf);
    assert.ok(texts.includes("{") && texts.includes("}"));
    assert.ok(!texts.includes(" {"));
    assert.ok(texts.includes("lines [{"));
  });

  it("shades examples, in line with the schema and with their own indentation", () => {
    const doc = spec();
    const body = doc.paths["/orders"].get.responses[200].content["application/json"];
    delete body.example;
    body.examples = { one: { value: { id: "a" } }, two: { value: "<id>b</id>" } };
    for (const theme of THEME_NAMES) {
      const { content } = buildDocDefinition(doc, { theme, includeExamples: true });
      const nodes = nodesOf(content);
      const heading = nodes.find((node) => textOf(node) === "BODY   application/json");
      for (const text of ['{\n  "id": "a"\n}', "<id>b</id>"]) {
        // In plain, between the shapes that make the corners round
        const codeOf = (node) => {
          const cell = node.table?.body[0][0];
          return cell?.stack?.[1] ?? cell;
        };
        const box = nodes.find((node) => codeOf(node)?.text === text);
        assert.equal(codeOf(box).preserveLeadingSpaces, true);
        assert.equal(box.margin[0], heading.margin[0], theme);
        assert.match(box.layout.fillColor(), /^#[ef]/);
        assert.equal(box.layout.hLineWidth(0) + box.layout.vLineWidth(0), 0);
      }
    }
  });

  it("prints a request body of any type", () => {
    const doc = spec();
    const schema = { type: "string", description: "One order a line" };
    doc.paths["/orders"].get.requestBody = { content: { "text/csv": { schema } } };
    const text = allText(buildDocDefinition(doc));
    assert.match(text, /BODY {3}text\/csv[^]*One order a line/);
  });

  it("lines up the numbers, methods and paths in the index", async () => {
    const doc = spec();
    const operation = doc.paths["/orders"].get;
    for (const method of ["options", "patch", "put", "post", "head", "trace"]) {
      doc.paths["/orders"][method] = { ...operation, summary: method };
    }
    // Numbers of one and of two digits: 1.1 to 1.10
    doc.paths["/returns"] = { get: operation, post: operation };
    const pdfmakeRequire = createRequire(createRequire(import.meta.url).resolve("pdfmake"));
    const fontkit = pdfmakeRequire("fontkit");
    const [regular, bold] = ["Regular", "Medium"].map((weight) =>
      fontkit.create(Buffer.from(fontFiles[`Roboto-${weight}.ttf`], "base64")),
    );
    const widthOf = ({ text, bold: isBold, fontSize = 10, characterSpacing = 0 }) => {
      const font = isBold ? bold : regular;
      return (font.layout(text).advanceWidth / font.unitsPerEm) * fontSize + characterSpacing;
    };
    for (const tocStyle of ["path", "summary"]) {
      const definition = buildDocDefinition(await loadSpecFile(doc), { tocStyle });
      const entries = nodesOf(definition.content).filter((node) => node.tocNumberStyle);
      assert.equal(entries.length, 10);
      assert.equal(entries.at(-1).text[0].text, "1.10");
      for (const { text, tocMargin } of entries) {
        const start = text.slice(0, -1).reduce((sum, run) => sum + widthOf(run), 0);
        // Where a second line starts, too
        assert.ok(Math.abs(start - tocMargin[0]) < 0.1, `${start} ${tocMargin[0]}`);
        assert.equal(tocMargin[0], entries[0].tocMargin[0]);
      }
    }
  });

  it("numbers the operations in the index as in their headings", () => {
    for (const theme of THEME_NAMES) {
      const doc = spec();
      delete doc.paths["/orders"].delete.summary;
      const { content } = buildDocDefinition(doc, { theme });
      const nodes = nodesOf(content);
      const index = nodes.filter((node) => node.tocNumberStyle).map((node) => node.text[0].text);
      assert.deepEqual(index, ["1.1", "1.2"]);
      const headings = nodes.filter((node) => !node.tocItem).map(textOf);
      for (const number of index) {
        const found = headings.filter((text) => text.split(" ")[0] === number);
        assert.equal(found.length, 1, `${theme} ${number}`);
      }
    }
  });

  it("modern: prints the number of an operation on the line of its title", async () => {
    const definition = buildDocDefinition(await loadSpecFile(spec()), { theme: "modern" });
    const nodes = nodesOf(definition.content);
    await renderPdf(definition);
    for (const [number, title] of [
      ["1.1", "List orders"],
      ["1.2", "Delete orders"],
    ]) {
      const [a, b] = [number, title].map((text) => nodes.find((node) => textOf(node) === text));
      assert.equal(a.positions[0].top, b.positions[0].top, title);
    }
  });
});

describe("what the index lists operations by", () => {
  const entriesOf = (doc, options) =>
    nodesOf(buildDocDefinition(doc, options).content)
      .filter((node) => node.tocNumberStyle)
      .map(({ text }) => text.map((run) => run.text.trim() || " ").join(""));

  it("is the path, or the summary", () => {
    const paths = ["1.1 GET /orders", "1.2 DELETE /orders"];
    assert.deepEqual(entriesOf(spec()), paths);
    assert.deepEqual(entriesOf(spec(), { tocStyle: "path" }), paths);
    for (const theme of THEME_NAMES) {
      const options = { theme, tocStyle: "summary" };
      assert.deepEqual(entriesOf(spec(), options), ["1.1 List orders", "1.2 Delete orders"]);
    }
  });

  it("prints a summary as plain text, and falls back to the description and the path", () => {
    const by = (operation) => {
      const doc = spec();
      doc.paths = { "/orders": { get: { responses: {}, ...operation } } };
      return entriesOf(doc, { tocStyle: "summary" })[0];
    };
    assert.equal(by({ summary: "List **all**\n`orders`" }), "1.1 List all orders");
    assert.equal(by({ description: "Newest first." }), "1.1 Newest first.");
    assert.equal(by({}), "1.1 GET /orders");
    const long = by({ description: "word ".repeat(200) });
    assert.ok(long.length < 170 && long.endsWith("word…"), long);
  });

  it("continues a long path under the path", async () => {
    const doc = spec();
    doc.paths = { [`/customers${"/orders-by-customer".repeat(8)}`]: doc.paths["/orders"] };
    const definition = buildDocDefinition(await loadSpecFile(doc));
    const entry = nodesOf(definition.content).find((node) => node.tocNumberStyle);
    const [column] = entry.tocMargin;
    assert.equal(entry.text[0].leadingIndent, -column);
    await renderPdf(definition);
    const index = nodesOf(definition.content).find((node) => node.toc).toc._table;
    const cell = index.table.body.flat().find((item) => /by-customer/.test(textOf(item)));
    assert.equal(new Set(cell.positions.map((at) => at.top)).size, 2);
  });
});

describe("heading font", () => {
  const headings = (title, options) => {
    const doc = spec();
    doc.info.title = title;
    doc.paths["/orders"].get.summary = `**${title}** list`;
    const nodes = nodesOf(buildDocDefinition(doc, options).content);
    return {
      title: nodes.find((node) => node.text === title),
      // The columns of the number and the title
      summary: nodes.find(
        (node) => textOf(node.columns?.[1]?.stack?.[0] ?? {}) === `${title} list`,
      ),
      page: nodes.find((node) => node.text === "About this API"),
      limits: nodes.find((node) => node.text === "Limits"),
    };
  };

  it("is on modern's headings, and in no other theme", () => {
    const nodes = Object.values(headings("Orders API", { theme: "modern" }));
    assert.deepEqual(
      nodes.map((node) => node.font),
      nodes.map(() => HEADING_FONT),
    );
    for (const theme of ["plain", "classic"]) {
      const definition = buildDocDefinition(spec(), { theme });
      assert.ok(!JSON.stringify(definition.content).includes(HEADING_FONT), theme);
    }
  });

  it("is left out of a heading with a character it lacks", () => {
    for (const title of ["Комиссии API", "Đơn hàng – “API”"])
      assert.equal(headings(title, { theme: "modern" }).title.font, HEADING_FONT, title);
    for (const title of ["Ελληνικό API", "注文 API"]) {
      const { title: node, summary, page } = headings(title, { theme: "modern" });
      assert.equal(node.font, undefined, title);
      assert.equal(summary.font, undefined, title);
      assert.equal(page.font, HEADING_FONT);
    }
  });

  it("has every character the theme takes it to have", () => {
    const pdfmakeRequire = createRequire(createRequire(import.meta.url).resolve("pdfmake"));
    const file = Buffer.from(Object.values(montserrat)[0], "base64");
    const characters = new Set(pdfmakeRequire("fontkit").create(file).characterSet);
    for (const [first, last] of COVERED) {
      for (let code = first; code <= last; code++) {
        assert.ok(characters.has(code), `U+${code.toString(16)} is not in the font`);
      }
    }
  });

  it("prints a long word in one piece", async () => {
    const title = "OrganizationMembershipInvitationManagementService";
    const doc = spec();
    doc.info.title = title;
    doc.paths["/orders"].get.tags = [title];
    const definition = buildDocDefinition(await loadSpecFile(doc), { theme: "modern" });
    const nodes = nodesOf(definition.content);
    await renderPdf(definition);
    const printed = nodes.filter((item) => item.text === title); // on the cover and the banner
    assert.deepEqual(
      printed.map((node) => node.positions.length),
      [1, 1],
    );
  });
});

describe("brand colors", () => {
  it("modern: the primary color is that of the cover's shapes, and the alternate follows it", () => {
    const build = (options) => buildDocDefinition(spec(), { theme: "modern", ...options });
    const own = build({});
    assert.equal(coverFill(own), "#1f2430");
    assert.equal(own.styles.alternate.color, readableOn("#d9600a"));
    const brand = build({ primaryColor: "#0F4C81" });
    assert.equal(coverFill(brand), "#0f4c81");
    assert.equal(brand.styles.alternate.color, "#0f4c81");
    const both = build({ primaryColor: "#0f4c81", alternateColor: "#8a2be2" });
    assert.equal(both.styles.alternate.color, "#8a2be2");
  });

  it("text stays readable in every color", () => {
    for (const color of [
      "#ffd23f",
      "#ffffff",
      "#e63946",
      "#777777",
      "#000000",
      "#0f4c81",
      "#fc0",
    ]) {
      assert.ok(contrast(textOn(color), color) >= 4, `${textOn(color)} on ${color}`);
      assert.ok(contrast(readableOn(color), "#ffffff") >= 4.5, `${color} on white`);
      for (const theme of STRICT_COLORS) {
        const { styles } = buildDocDefinition(spec(), { theme, primaryColor: color });
        assert.ok(contrast(styles.alternate.color, "#ffffff") >= 4.5, `${theme} ${color}`);
      }
    }
  });

  it("modern and classic: methods and responses keep their own colors, readable on white", () => {
    const document = spec();
    document.paths["/orders"].put = { summary: "Replace", responses: { 500: { description: "" } } };
    const colorsOf = (theme, primaryColor) => {
      const nodes = nodesOf(buildDocDefinition(document, { theme, primaryColor }).content);
      const index = nodes.filter((node) => node.tocItem && Array.isArray(node.text));
      return index.map(({ text }) => text.find((run) => /^[A-Z]+$/.test(run.text)).color);
    };
    for (const theme of STRICT_COLORS) {
      const colors = colorsOf(theme);
      assert.equal(new Set(colors).size, 3, theme);
      assert.deepEqual(colorsOf(theme, "#0f4c81"), colors, theme);
      for (const color of colors) assert.ok(contrast(color, "#ffffff") >= 4.5, color);
    }
    assert.equal(new Set(colorsOf("plain")).size, 1);
  });

  it("a color name is an error in the other themes, and passes through in plain", () => {
    const options = { primaryColor: "navy" };
    const plain = buildDocDefinition(spec(), { ...options, theme: "plain" });
    assert.equal(plain.styles.primary.color, "navy");
    for (const theme of STRICT_COLORS) {
      assert.throws(() => buildDocDefinition(spec(), { ...options, theme }), /#rrggbb/);
    }
  });
});

describe("logo", () => {
  it("reads the size of a PNG, a JPEG and an SVG", () => {
    assert.partialDeepStrictEqual(readLogo(png(1200, 300)), { width: 1200, height: 300 });
    // An APP0 segment, then the frame header: 100 high, 260 wide
    const jpeg = [0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc2, 0, 11, 8, 0, 100, 1, 4, 0, 0, 0];
    assert.partialDeepStrictEqual(readLogo(new Uint8Array(jpeg)), { width: 260, height: 100 });
    for (const [bytes, size] of [
      [svg('viewBox="0 0 240 60"'), [240, 60]],
      [svg('width="100%" height="100%" viewBox="0,0,240,60"'), [240, 60]],
      [svg("width='80px' height='20'"), [80, 20]],
      [svg('viewBox="0 0 24 24"', '<?xml version="1.0"?><!-- an <svg> file -->'), [24, 24]],
    ]) {
      const logo = readLogo(bytes);
      assert.deepEqual([logo.width, logo.height], size);
      assert.match(logo.svg, new RegExp(`^<svg width="${size[0]}" height="${size[1]}" `));
      assert.doesNotMatch(logo.svg, /100%/);
    }
  });

  it("refuses what it can't print", () => {
    assert.throws(() => readLogo(svg("")), /viewBox/);
    assert.throws(() => readLogo(svg('width="100%" height="100%"')), /viewBox/);
    assert.throws(() => readLogo(new TextEncoder().encode("GIF89a")), /not an SVG, PNG or JPEG/);
  });

  it("fits the space in its own proportions, and an image is not enlarged", () => {
    const size = ({ width, height }) => [width, height];
    assert.deepEqual(size(placeLogo({ image: "", width: 1000, height: 100 }, 220, 70)), [220, 22]);
    assert.deepEqual(size(placeLogo({ image: "", width: 100, height: 700 }, 220, 70)), [10, 70]);
    assert.deepEqual(size(placeLogo({ image: "", width: 48, height: 24 }, 220, 70)), [48, 24]);
    assert.deepEqual(size(placeLogo({ svg: "<svg/>", width: 24, height: 24 }, 220, 70)), [70, 70]);
  });

  it("is on the cover of every theme, and does not move the title", async () => {
    for (const theme of THEME_NAMES) {
      const tops = [];
      for (const logo of [null, readLogo(svg('viewBox="0 0 90 90"')), await loadLogo(PIXEL)]) {
        const definition = buildDocDefinition(await loadSpecFile(spec()), { theme, logo });
        const nodes = nodesOf(definition.content);
        assert.equal(logosIn(definition.content).length, logo ? 1 : 0);
        await renderPdf(definition);
        const title = nodes.find((node) => node.text === "Orders API");
        assert.equal(title.positions[0].pageNumber, 1);
        tops.push(Math.round(title.positions[0].top));
      }
      assert.equal(new Set(tops).size, 1, `${theme}: ${tops}`);
    }
  });

  it("modern: the logo and most text of the cover are on white, the title on the dark shape", async () => {
    const doc = spec();
    doc.info.title = "International shipments and customs documents for merchants of all sizes";
    doc.info.summary = "Everything about shipments. ".repeat(8).trim();
    doc.info.contact = { name: "The international shipments team" };
    doc.servers = [{ url: `https://api.example.com/${"long/".repeat(15)}` }];
    const coverTitle = "Developer documentation for the international shipping services";
    const definition = buildDocDefinition(await loadSpecFile(doc), {
      theme: "modern",
      coverTitle,
    });
    await renderPdf(definition);
    const nodes = nodesOf(definition.content);
    const topOf = (text) => nodes.find((node) => node.text === text).positions[0].top;
    const white = [
      [40, 236, 240, 300], // the logo's space
      [40, topOf(doc.info.title), 555, topOf(doc.info.summary) + 60],
      [280, topOf(doc.info.contact.name), 555, topOf(doc.servers[0].url) + 30],
    ];
    const heading = [355, topOf(coverTitle.toUpperCase()), 555, topOf("2.4.0") + 20];
    for (const [left, top, right, bottom] of [...white, heading]) {
      for (let x = left; x <= right; x += 5) {
        for (let y = top; y <= bottom; y += 5) {
          assert.equal(shapesAt(definition, [x, y]).length > 0, top === heading[1], `${x}, ${y}`);
        }
      }
    }
  });

  it("modern: the band in the bottom corner fades out into the white page", () => {
    for (const primaryColor of ["", "#0f4c81"]) {
      const definition = buildDocDefinition(spec(), { theme: "modern", primaryColor });
      const [band] = shapesAt(definition, [77, 842 - 180]);
      assert.equal(band.colors[0], "#ffffff");
      assert.notEqual(band.colors[1], "#ffffff");
    }
  });

  it("modern: the title is readable where the shape behind it fades, in every color", () => {
    for (const primaryColor of ["", "#ffd23f", "#ffffff", "#e63946", "#777777", "#000000"]) {
      const definition = buildDocDefinition(spec(), { theme: "modern", primaryColor });
      const colorOf = (text) =>
        nodesOf(definition.content).find((node) => node.text === text).color;
      const { colors } = shapesAt(definition, [500, 60]).at(-1);
      for (const text of ["API REFERENCE", "2.4.0"]) {
        for (const color of colors) {
          assert.ok(contrast(colorOf(text), color) >= 4, `${text} on ${color}`);
        }
      }
    }
  });

  it("loads from a file, a data: URL or bytes, and never from the spec", async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapipdf-logo-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, "logo.svg");
    fs.writeFileSync(file, svg('viewBox="0 0 240 60"'));
    assert.equal((await loadLogo(file)).width, 240);
    assert.equal((await loadLogo(fs.readFileSync(file))).width, 240);
    const url = `data:image/svg+xml,${encodeURIComponent(fs.readFileSync(file, "utf8"))}`;
    assert.equal((await loadLogo(url)).width, 240);
    await assert.rejects(() => loadLogo(path.join(dir, "none.png")), /Logo file not found/);
    await generatePdf(spec(), { theme: "modern", logo: file });

    const withLogo = spec();
    withLogo.info["x-logo"] = { url: file };
    const { content } = buildDocDefinition(withLogo, { theme: "modern" });
    assert.equal(logosIn(content).length, 0);
  });
});

describe("the headings and responses", () => {
  const build = async (change = () => {}, options = {}) => {
    const doc = spec();
    change(doc.paths["/orders"]);
    const definition = buildDocDefinition(await loadSpecFile(doc), {
      theme: "modern",
      ...options,
    });
    const nodes = nodesOf(definition.content);
    await renderPdf(definition);
    return nodes;
  };
  const top = (node) => node.positions[0].top;
  const printed = (nodes, text) => nodes.find((node) => textOf(node) === text && !node.tocItem);

  it("have the summary above the path, or the number beside the path without one", async () => {
    for (const theme of THEME_NAMES) {
      const withSummary = await build(undefined, { theme });
      const number = printed(withSummary, "1.1");
      assert.equal(top(number), top(printed(withSummary, "List orders")), theme);
      assert.ok(top(number) + 14 < top(printed(withSummary, "/orders")), theme);

      const without = await build(
        ({ get }) => {
          delete get.summary;
          delete get.description;
        },
        { theme },
      );
      const apart = top(printed(without, "1.1")) - top(printed(without, "/orders"));
      assert.ok(Math.abs(apart) < 6, theme);
    }
  });

  it("print a path too long for the bar in full, on more lines of a higher bar", async () => {
    const paths = [
      `/organizations/{organizationId}${"/environments/{environmentId}".repeat(4)}`,
      `/${"no-slash-to-break-after-".repeat(9)}`,
    ];
    for (const path of paths) {
      for (const theme of THEME_NAMES) {
        for (const summary of ["List orders", undefined]) {
          const doc = spec();
          doc.paths = { [path]: doc.paths["/orders"] };
          doc.paths[path].get.summary = summary;
          delete doc.paths[path].get.description;
          const definition = buildDocDefinition(await loadSpecFile(doc), { theme });
          const nodes = nodesOf(definition.content);
          await renderPdf(definition);
          const bar = nodes.find(
            (node) => !node.tocItem && textOf(node).replace(/\n/g, "") === path,
          );
          const apart = top(bar) - top(printed(nodes, "GET"));
          assert.ok(Math.abs(apart) < 6, theme);
          // As many lines as were counted for the height of the bar
          const lines = textOf(bar).split("\n");
          assert.ok(lines.length > 1);
          assert.equal(bar.positions.length, lines.length);
          if (path === paths[0]) assert.ok(lines.slice(0, -1).every((line) => line.endsWith("/")));
        }
      }
    }
  });

  it("keep a tag's name of any length inside its banner", async () => {
    const names = [
      "Orders",
      "Everything about the management of international shipments and customs documents",
      "CUSTOMER MANAGEMENT, WAREHOUSE MOVEMENTS AND INTERNATIONAL SHIPMENTS",
      "\u8ba2\u5355\u7ba1\u7406\u63a5\u53e3".repeat(8),
    ];
    const cases = ["modern", "classic"].flatMap((theme) => names.map((name) => [theme, name]));
    for (const [theme, name] of cases) {
      const nodes = await build(
        ({ get }) => {
          get.tags = [name];
        },
        { theme },
      );
      const lines = printed(nodes, name).positions;
      const { table } = nodes.find((node) => node.table?.heights);
      const height = lines.at(-1).top - lines[0].top + 20;
      assert.ok(height <= table.heights, `${name}: ${height} in ${table.heights}`);
    }
  });

  it("modern: have the number on the alternate color, or on a shade of the only one", async () => {
    const bannerOf = async (options) => {
      const nodes = await build(undefined, options);
      const at = nodes.findIndex((node) => node.svg?.includes("fade0"));
      const block = nodes.slice(at).find((node) => node.canvas).canvas[0].color;
      const [, , start, end] = [...nodes[at].svg.matchAll(/stop-color="([^"]+)"/g)];
      const color = (text) => nodes.find((node) => node.text === text && node.bold).color;
      const base = nodes[at].svg.match(/stop-color="([^"]+)"/)[1];
      return { base, block, fade: [start[1], end[1]], number: color("1"), name: color("Orders") };
    };
    const two = await bannerOf({ primaryColor: "#0f4c81", alternateColor: "#0b7f73" });
    assert.deepEqual([two.base, two.block], ["#0f4c81", "#0b7f73"]);
    const one = await bannerOf({ primaryColor: "#0f4c81" });
    assert.equal(new Set([one.base, one.block, ...one.fade]).size, 4);
    for (const color of ["#d9600a", "#ffd23f", "#777777", "#0f4c81"]) {
      for (const options of [{ primaryColor: color }, { alternateColor: color }]) {
        const { base, block, fade, number, name } = await bannerOf(options);
        assert.ok(contrast(number, block) >= 3, `${number} on ${block}`);
        // A long name goes on over the start of the fade
        for (const behind of [base, fade[0]]) {
          assert.ok(contrast(name, behind) >= 3, `${name} on ${behind}`);
        }
      }
    }
  });

  it("modern: a name that fits the banner is on one line, and the banner not higher for it", async () => {
    const name = "Customer accounts and preferences";
    const nodes = await build(({ get }) => {
      get.tags = [name];
    });
    assert.equal(printed(nodes, name).positions.length, 1);
    assert.equal(nodes.find((node) => node.table?.heights).table.heights, 54);
  });

  it("modern: print a response on a bar, with a description of any length", async () => {
    const lines = Array.from({ length: 90 }, (_, i) => `Reason ${i + 1}`);
    const nodes = await build(({ get }) => {
      get.responses = {
        204: { description: "Cancelled" },
        409: { description: lines.join("\n\n") },
        default: { description: "" },
      };
    });
    const bar = (code) =>
      nodes.find(
        (node) => node.table && nodesOf(node.table.body[0][0]).some((n) => n.text === code),
      );
    const fill = (code) => bar(code).layout.fillColor();
    assert.equal(new Set(["204", "409", "default"].map(fill)).size, 3);
    for (const code of ["204", "409", "default"]) {
      const [block, text] = bar(code).table.body[0][0].stack;
      const shade = block.canvas[0].color;
      assert.ok(contrast(text.color, shade) >= 7, `${text.color} on ${shade}`);
      assert.ok(contrast(shade, "#ffffff") < 2, `${shade} is pale`);
    }
    const [first, last] = [lines[0], lines.at(-1)].map((text) => printed(nodes, text).positions[0]);
    assert.equal(first.pageNumber, printed(nodes, "409").positions[0].pageNumber);
    assert.ok(last.pageNumber > first.pageNumber);
  });

  it("print a response's description of any length in every theme", async () => {
    for (const theme of ["plain", "classic"]) {
      const lines = Array.from({ length: 90 }, (_, n) => `Reason ${n + 1}`);
      const nodes = await build(
        ({ get }) => {
          get.responses = { 409: { description: lines.join("\n\n") } };
        },
        { theme },
      );
      const [first, last] = [lines[0], lines.at(-1)].map(
        (text) => printed(nodes, text).positions[0],
      );
      assert.equal(first.pageNumber, printed(nodes, "409").positions[0].pageNumber, theme);
      assert.ok(last.pageNumber > first.pageNumber, theme);
    }
  });

  it("modern: have a lock only where authorization is needed", async () => {
    const locks = (nodes) =>
      nodes.filter((node) => node.columns?.[0]?.canvas?.[0].type === "polyline").length;
    const open = await build(({ get }) => {
      get.security = [];
    });
    assert.ok(printed(open, "AUTHORIZATION  none"));
    assert.equal(locks(open), locks(await build()) - 1);
  });
});

it("the text an index line is copied from can't be seen, and the copy can", () => {
  for (const theme of THEME_NAMES) {
    const nodes = nodesOf(buildDocDefinition(spec(), { theme }).content);
    const sources = nodes.filter((node) => node.tocItem && Array.isArray(node.text));
    assert.equal(sources.length, 2, theme);
    for (const { opacity, text } of sources) {
      assert.equal(opacity, 0, theme);
      assert.ok(!JSON.stringify(text).includes("opacity"), theme); // what the index copies
    }
  }
});

it("the methods and paths of the index line up, whatever the method", async () => {
  const doc = spec();
  const operation = { responses: { 200: { description: "ok" } } };
  doc.paths = { "/a": { get: operation, post: operation, delete: operation, options: operation } };
  const pdf = await generatePdf(doc, { includeInfo: false, includeSecurity: false });
  // Where the texts of the first page start, by line
  const start = pdf.indexOf("stream\n") + "stream\n".length;
  const page = zlib.inflateSync(pdf.subarray(start, pdf.indexOf("endstream", start)));
  const lines = new Map();
  for (const [, x, y] of page.toString("latin1").matchAll(/1 0 0 1 (\S+) (\S+) Tm/g))
    lines.set(y, [...(lines.get(y) ?? []), Math.round(Number(x))]);
  // A number, a method and a path, each with a space after it, then the page; the footer has fewer
  const entries = [...lines.values()].filter((starts) => starts.length > 5);
  assert.equal(entries.length, 4);
  for (const column of [0, 2, 4])
    assert.equal(new Set(entries.map((starts) => starts[column])).size, 1, `column ${column}`);
});

describe("details of every theme", () => {
  const render = async (doc, options) => {
    const definition = buildDocDefinition(await loadSpecFile(doc), options);
    await renderPdf(definition);
    return nodesOf(definition.content);
  };

  it("all of the cover is on the first page, with a long title and version too", async () => {
    for (const theme of THEME_NAMES) {
      const doc = spec();
      doc.info.title = "International shipments and customs documents for merchants of all sizes";
      doc.info.version = "2026-12-24-preview.3+build.20261224.1837";
      doc.info.summary = "Everything about shipments. ".repeat(8).trim();
      doc.info.contact = { name: "The shipments team" };
      const nodes = await render(doc, { theme });
      const version = `${theme === "modern" ? "" : "API Version "}${doc.info.version}`;
      const bottom = theme === "classic" ? doc.info.contact.name : doc.servers[0].url;
      for (const text of [doc.info.title, version, doc.info.summary, bottom]) {
        const node = nodes.find((item) => item.text === text);
        assert.ok(node?.positions?.length, `${theme}: ${text}`);
        assert.ok(
          node.positions.every((at) => at.pageNumber === 1),
          `${theme}: ${text}`,
        );
      }
    }
  });

  it("the star of what is required is explained once, and only where there is one", async () => {
    const notes = (nodes) => nodes.filter((node) => textOf(node) === "* Required").length;
    const doc = spec();
    const operation = doc.paths["/orders"].get;
    operation.parameters[0].required = true;
    doc.paths["/refunds"] = { get: { ...structuredClone(operation), tags: ["refunds"] } };
    const optional = {
      openapi: "3.1.0",
      info: { title: "Optional", version: "1" },
      paths: { "/a": { get: { tags: ["a"], parameters: [{ name: "b", in: "query" }] } } },
    };
    for (const theme of THEME_NAMES) {
      assert.equal(notes(await render(doc, { theme })), 1, theme);
      assert.equal(notes(await render(optional, { theme })), 0, theme);
    }
  });

  it("a parameter table has a column for examples only when it has one", async () => {
    const columns = async (example) => {
      const doc = spec();
      for (const parameter of doc.paths["/orders"].get.parameters) {
        delete parameter.example;
        delete parameter.examples;
      }
      if (example) doc.paths["/orders"].get.parameters[0].example = example;
      const nodes = await render(doc, { includeExamples: true });
      const table = nodes.find((node) =>
        textOf(node.table?.body[0][0] ?? "").endsWith("PARAMETERS"),
      ).table;
      return table.body[1].map(textOf);
    };
    assert.deepEqual(await columns(), ["NAME", "TYPE", "DESCRIPTION"]);
    assert.deepEqual(await columns("abc"), ["NAME", "TYPE", "EXAMPLE", "DESCRIPTION"]);
  });

  it("responses are close together under one without a body, and apart under a body", async () => {
    const content = { "application/json": { schema: { type: "string" } } };
    for (const theme of THEME_NAMES) {
      const doc = spec();
      doc.paths["/orders"].get.responses = {
        200: { description: "Listed", content },
        401: { description: "No token" },
        404: { description: "Not found" },
        422: { description: "Not valid", content },
        500: { description: "Failed" },
      };
      const nodes = await render(doc, { theme });
      const top = (text) => nodes.find((node) => textOf(node) === text).positions[0].top;
      const [first, second, third] = ["No token", "Not found", "Not valid"].map(top);
      assert.ok(second - first < 23, `${theme}: ${second - first}`);
      assert.ok(Math.abs(third - second - (second - first)) < 0.1, theme);
      const bodies = nodes.filter((node) => /^BODY {3}/.test(textOf(node)));
      const under = bodies.map((node) => node.positions[0].top);
      assert.ok(first > under[0] + 25 && top("Failed") > under[1] + 25, theme);
    }
  });

  it("plain: paths, response codes and code are on the same shade, with the same corners", async () => {
    const doc = spec();
    doc.paths["/orders"].get.description = "```\ncode\n```";
    const nodes = await render(doc, { theme: "plain" });
    const rects = nodes.flatMap((node) => node.canvas ?? []).filter(({ type }) => type === "rect");
    const [shade, ...others] = new Set(rects.map(({ color, r }) => `${color} ${r}`));
    assert.ok(rects.length >= 2);
    assert.deepEqual(others, []);
    const box = nodes.find((node) => node.table?.body[0][0].stack?.[1]?.text === "code");
    const [corners] = box.table.body[0][0].stack;
    assert.equal(`${box.layout.fillColor()} ${corners.columns[0].width}`, shade);
    // The shapes take no more height than the padding of a block without them
    const [{ top }] = box.table.body[0][0].stack[1].positions;
    assert.ok(Math.abs(top - corners.columns[0].positions[0].top - 9) < 0.5);
  });
});
