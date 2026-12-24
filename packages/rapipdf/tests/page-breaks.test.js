import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildDocDefinition, loadSpecFile, renderPdf, THEME_NAMES } from "../src/node.js";
import { nodesOf, pagesOf, spec, textOf } from "./helpers/orders.js";

/*
 * Where pages end (src/core/page-breaks.js). Each document is rendered many times, a line longer every
 * time, so that everything in it gets to the bottom of a page once.
 */

describe("page breaks", () => {
  for (const theme of THEME_NAMES) {
    it(`${theme}: no heading is left alone, and no table passes the margin`, async () => {
      let headings = 0;
      for (let lines = 0; lines < 40; lines++) {
        const doc = spec();
        doc.paths["/orders"].get.description += "\n\nline".repeat(lines);
        const definition = buildDocDefinition(await loadSpecFile(doc), { theme });
        const nodes = nodesOf(definition.content);
        // Drawn widths, while the lines of the table are drawn: pdfmake keeps them nowhere
        const widths = new Set();
        for (const node of nodes.filter((item) =>
          textOf(item.table?.body[0][0] ?? "").endsWith("PARAMETERS"),
        )) {
          const { hLineWidth } = node.layout;
          node.layout = {
            ...node.layout,
            hLineWidth(i, table) {
              const columns = table.table.widths.reduce((sum, width) => sum + width._calcWidth, 0);
              widths.add(Math.round(columns + table._offsets.total));
              return hLineWidth(i, table);
            },
          };
        }
        await renderPdf(definition);
        assert.deepEqual([...widths], [505], `${lines} lines: parameter tables`);

        const printed = nodes.filter((node) => node.positions?.length && textOf(node).trim());
        printed.forEach((node, i) => {
          if (!/^(REQUEST|RESPONSE|\d\.\d|List orders|GET|DELETE|\/orders)$/.test(textOf(node)))
            return;
          headings++;
          const page = node.positions[0].pageNumber;
          assert.equal(
            printed[i + 1].positions[0].pageNumber,
            page,
            `${lines} lines: "${textOf(node)}" ends page ${page}`,
          );
        });
      }
      assert.ok(headings >= 440, `only ${headings} headings found`);
    });
  }
});

describe("what stays together at the end of a page", () => {
  // Titles of tables and bodies, table headers, statuses and labels, each followed by its content
  const HEADING =
    /^((QUERY|HEADER) PARAMETERS|BODY {3}\S+|NAME|EXAMPLE( \d)?|REQUEST|RESPONSE|200|\d\.\d|List orders|GET|\/orders)$/;
  const lines = (count, word) => Array.from({ length: count }, (_, i) => `${word}${i}`);
  const document = (before) => {
    const doc = spec();
    const operation = doc.paths["/orders"].get;
    const { schema } = operation.responses[200].content["application/json"];
    const form = { type: "object", properties: { file: { type: "string", format: "binary" } } };
    // An operation in front moves the one that is checked down the page
    doc.paths = {
      "/first": {
        get: {
          tags: ["orders"],
          description: lines(before, "x").join("\n\n"),
          responses: { 204: { description: "Done" } },
        },
      },
      "/orders": { get: operation },
    };
    delete operation.description;
    delete doc.security;
    operation.parameters = [
      {
        name: "q",
        in: "query",
        description: "A long text. ".repeat(20),
        schema: { type: "string" },
      },
      { name: "h", in: "header", schema: { type: "string" } },
    ];
    operation.requestBody = {
      content: {
        "application/json": { schema, example: { a: 1 } },
        "multipart/form-data": { schema: form },
      },
    };
    return doc;
  };

  for (const theme of THEME_NAMES) {
    it(`${theme}: a heading and what it is for`, async () => {
      let checked = 0;
      for (const schemaStyle of ["tree", "table"]) {
        for (let before = 0; before < 44; before += 1) {
          const doc = await loadSpecFile(document(before));
          const options = { theme, schemaStyle, includeExamples: true, includeInfo: false };
          const definition = buildDocDefinition(doc, options);
          const printed = nodesOf(definition.content);
          await renderPdf(definition);
          const texts = printed.filter((node) => node.positions?.length && textOf(node).trim());
          texts.forEach((node, i) => {
            if (!HEADING.test(textOf(node).trim())) return;
            // After a table header, the first cell of the first row
            const isHeader = textOf(node) === "NAME";
            const next = isHeader
              ? texts
                  .slice(i + 1)
                  .find((item) => !/^(TYPE|EXAMPLE|DESCRIPTION)$/.test(textOf(item)))
              : texts[i + 1];
            if (!next) return;
            checked++;
            const page = (item) => item.positions[0].pageNumber;
            const where = `${schemaStyle}, ${before} lines: "${textOf(node)}" and "${textOf(next)}"`;
            assert.equal(page(next), page(node), where);
          });
        }
      }
      assert.ok(checked > 1000, `only ${checked} headings found`);
    });
  }

  it("the cells of a schema row, and an opening brace with its first field", async () => {
    const field = (words) => ({
      type: "string",
      enum: ["a", "b"],
      description: "Word. ".repeat(words),
    });
    const inner = {
      type: "object",
      description: "Inside",
      properties: { e: field(40), f: field(1) },
    };
    const properties = {
      a: field(1),
      b: field(30),
      c: inner,
      d: { type: "array", items: inner },
      z: field(1),
    };
    const pagesIn = (nodes) =>
      new Set(nodes.flatMap((n) => n.positions.map((at) => at.pageNumber)));
    let checked = 0;
    let braces = 0;
    for (const schemaStyle of ["tree", "table"]) {
      for (let before = 0; before < 44; before += 1) {
        const doc = document(before);
        const { content } = doc.paths["/orders"].get.responses[200];
        content["application/json"].schema = { type: "object", properties };
        doc.paths["/orders"].get.requestBody = { content };
        const options = { schemaStyle, includeInfo: false };
        const definition = buildDocDefinition(await loadSpecFile(doc), options);
        const nodes = nodesOf(definition.content);
        await renderPdf(definition);
        const where = `${schemaStyle}, ${before} lines`;
        for (const { table } of nodes.filter((node) => node.table?.body[0].length === 3)) {
          for (const row of table.body.filter((cells) => !cells[0].colSpan)) {
            const texts = nodesOf(row).filter(
              (node) => node.positions?.length && textOf(node).trim(),
            );
            if (texts.length < 2) continue;
            checked++;
            assert.equal(pagesIn(texts).size, 1, `${where}: the row of ${textOf(texts[0])}`);
          }
        }
        const texts = nodes.filter((node) => node.positions?.length && textOf(node).trim());
        texts.forEach((node, i) => {
          if (!textOf(node).endsWith("{")) return;
          braces++;
          // The brace, the description where there is one, and the first field
          const field = texts.slice(i + 1).findIndex((item) => /^[ae]$/.test(textOf(item)));
          const together = texts.slice(i, i + field + 2);
          assert.equal(pagesIn(together).size, 1, `${where}: ${textOf(node)}`);
        });
      }
    }
    assert.ok(checked > 1000 && braces > 200, `${checked} rows, ${braces} braces`);
  });

  it("the rows of a table in a description", async () => {
    let moved = 0;
    for (let before = 0; before < 40; before += 1) {
      const cell = `start ${"and more text ".repeat(12)}end`;
      const rows = Array(12).fill(`| ${cell} | short |`).join("\n");
      const doc = spec();
      doc.info.description = `${lines(before, "line").join("\n\n")}\n\n| A | B |\n| - | - |\n${rows}`;
      const definition = buildDocDefinition(await loadSpecFile(doc));
      const cells = nodesOf(definition.content).filter((node) => textOf(node) === cell);
      await renderPdf(definition);
      assert.equal(cells.length, 12);
      const pages = cells.map((node) => new Set(node.positions.map((at) => at.pageNumber)));
      for (const on of pages) assert.equal(on.size, 1, `${before} lines before`);
      moved += new Set(pages.flatMap((on) => [...on])).size > 1 ? 1 : 0;
    }
    assert.ok(moved > 5, `the table was on two pages ${moved} times`);
  });

  it("prints all of a row that is taller than a page", async () => {
    const description = lines(120, "line").join("\n\n");
    for (const schemaStyle of ["tree", "table"]) {
      const doc = spec();
      const operation = doc.paths["/orders"].get;
      operation.parameters[0].description = description;
      const { schema } = operation.responses[200].content["application/json"];
      schema.properties.id.description = description;
      const definition = buildDocDefinition(await loadSpecFile(doc), { schemaStyle });
      const nodes = nodesOf(definition.content).filter((node) => /^line\d+$/.test(textOf(node)));
      assert.equal(nodes.length, 240);
      const pages = pagesOf(await renderPdf(definition));
      for (const node of nodes) assert.ok(node.positions.length, textOf(node));
      const last = Math.max(...nodes.flatMap((node) => node.positions.map((at) => at.pageNumber)));
      assert.ok(pages >= last && last >= 7, `${pages} pages, text up to page ${last}`);
      const tops = nodes.slice(0, 120).map((node) => node.positions[0]);
      assert.ok(new Set(tops.map((at) => at.pageNumber)).size >= 2);
    }
  });
});
