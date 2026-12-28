import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";

import { getNavBarHtml } from "@rapidoc/prerender";
import {
  stripMarkup,
  extractDocSections,
  extractPageRecords,
  indexOpenApiSpec,
  buildSearchIndex,
} from "../src/search/indexer.js";
import { loadConfig } from "../src/config/loader.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEMO_PORTAL_DIR =
  process.env.RAPIDOC_DEMO_PORTAL_DIR ?? path.resolve(__dirname, "fixtures/petstore");

test("RapiDoc Portal Full-Text Search Engine (Milestone 5)", async (t) => {
  await t.test(
    "stripMarkup should strip frontmatter, markdoc tags, code blocks and formatting",
    () => {
      const raw = `---
title: Test Page
---
# Heading
{% callout type="info" %}Alert message{% /callout %}
Some paragraph with **bold** and \`inline code\`.
\`\`\`javascript
const secret = 42;
\`\`\`
Visit [Our Docs](https://example.com) for details.`;

      const cleaned = stripMarkup(raw);
      assert.strictEqual(cleaned.includes("title: Test Page"), false);
      assert.strictEqual(cleaned.includes("{% callout"), false);
      assert.strictEqual(cleaned.includes("const secret"), false);
      assert.strictEqual(cleaned.includes("Some paragraph with bold and inline code."), true);
      assert.strictEqual(cleaned.includes("Visit Our Docs for details."), true);
    },
  );

  await t.test("extractDocSections should extract headings and section anchors", () => {
    const markdown = `# Main Title
First intro paragraph.

## Section One
Content under section one.

### Sub Section
Content under subsection.`;

    const sections = extractDocSections(markdown, "/docs/test", "Test Page");
    assert.strictEqual(sections.length, 3);
    assert.strictEqual(sections[0].title, "Main Title");
    assert.strictEqual(sections[0].url, "/docs/test#main-title");
    assert.strictEqual(sections[1].title, "Section One");
    assert.strictEqual(sections[1].url, "/docs/test#section-one");
    assert.strictEqual(sections[2].title, "Sub Section");
    assert.strictEqual(sections[2].url, "/docs/test#sub-section");
  });

  await t.test("indexOpenApiSpec should index operations from OpenAPI YAML spec", () => {
    const apiConfig = {
      id: "petstore",
      title: "Petstore API",
      path: "/apis/petstore",
      fullPath: path.join(DEMO_PORTAL_DIR, "specs/petstore.yaml"),
    };

    const records = indexOpenApiSpec(apiConfig);
    assert.equal(records.filter((r) => r.type === "api" && r.method).length, 19);

    const placeOrder = records.find((r) => r.method === "POST" && r.endpoint === "/store/order");
    assert.ok(placeOrder, "POST /store/order operation should be found");
    assert.strictEqual(placeOrder.type, "api");
    assert.strictEqual(placeOrder.title, "Place an order for a pet");
    assert.strictEqual(placeOrder.category, "Petstore API");
    assert.strictEqual(
      placeOrder.url,
      "/apis/petstore/store#place-order",
      "the tag's page and the operation's anchor, as the API sidebar links it",
    );
  });

  await t.test("indexOpenApiSpec links operations as the API sidebar does", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-search-links-"));
    const operation = (operationId, tags, extra = {}) => ({ operationId, tags, ...extra });
    const spec = (extra = {}) => ({
      openapi: "3.1.0",
      info: { title: "Links", version: "1" },
      tags: [{ name: "Order Items" }, { name: "Secret", "x-internal": true }],
      paths: {
        "/items": {
          get: operation("listItems", ["Order Items"], { summary: "List items" }),
          post: operation("createItem", ["Order Items", "Admin"]),
        },
        "/items/{id}": {
          get: operation("getItem", ["Admin"], { summary: "Get an item" }),
          delete: operation("deleteItem", ["Order Items"], { "x-internal": true }),
          patch: operation("patchItem", ["Order Items"], { "x-hidden": true }),
        },
        "/hidden-path": { "x-hidden": true, get: operation("hiddenPath", ["Admin"]) },
        "/secret": { get: operation("secretThing", ["Secret"]) },
        "/items/{id}/parts": { get: { summary: "List parts", tags: ["Order Items"] } },
        "/ping": { get: { summary: "Ping the API" } },
      },
      ...extra,
    });
    try {
      for (const [name, document] of [
        ["flat", spec()],
        ["grouped", spec({ "x-tagGroups": [{ name: "All", tags: ["Order Items", "Admin"] }] })],
      ]) {
        const fullPath = path.join(dir, `${name}.json`);
        fs.writeFileSync(fullPath, JSON.stringify(document));
        const records = indexOpenApiSpec({
          id: name,
          title: name,
          path: `/apis/${name}`,
          fullPath,
        });
        assert.deepEqual(
          records.map((r) => r.subtitle),
          ["GET /items", "POST /items", "GET /items/{id}", "GET /items/{id}/parts", "GET /ping"],
          `${name}: x-internal and x-hidden operations, paths and tags are left out`,
        );
        // Every record's URL is a link of the sidebar the API pages show
        const sidebar = await getNavBarHtml(fullPath, {
          basePath: `/apis/${name}`,
          routingMode: "tag-pages",
        });
        const hrefs = new Set([...sidebar.matchAll(/href="([^"]+)"/g)].map((m) => m[1]));
        for (const record of records) {
          assert.ok(hrefs.has(record.url), `${name}: ${record.url} is a sidebar link`);
        }
        assert.equal(records[0].url, `/apis/${name}/order-items#list-items`);
        assert.equal(records[4].url, `/apis/${name}/general#ping-the-api`, "untagged: a page too");
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  await t.test(
    "buildSearchIndex should build unified index across the Petstore fixture docs & specs",
    async () => {
      const { config } = await loadConfig(DEMO_PORTAL_DIR);
      const docFiles = [
        path.join(DEMO_PORTAL_DIR, "docs/getting-started.md"),
        path.join(DEMO_PORTAL_DIR, "docs/guides/book-a-checkup.mdoc"),
        path.join(DEMO_PORTAL_DIR, "docs/store/find-a-pet.mdx"),
      ];

      const index = buildSearchIndex(config, DEMO_PORTAL_DIR, docFiles);
      assert.ok(index.totalRecords > 15, "Index should contain doc and API records");

      const types = new Set(index.records.map((record) => record.type));
      assert.deepEqual([...types].sort(), ["api", "doc"]);
      assert.ok(
        index.records.some((record) => record.type === "api" && /book/i.test(record.title)),
        "an operation about booking is in the index",
      );
    },
  );

  await t.test("indexes MDX and inline code as the reader sees them", () => {
    const text = stripMarkup(
      [
        "import { Tabs, TabItem } from '@rapidoc/portal/components';",
        "import Demo from '../components/Demo.astro';",
        "",
        "`<rapi-doc>` is a standard <b>custom</b> element.",
        "<Tabs><TabItem label='npm'>Install it</TabItem></Tabs>",
        "We import the bundle from a CDN.",
      ].join("\n"),
    );
    assert.equal(
      text,
      "<rapi-doc> is a standard custom element. Install it We import the bundle from a CDN.",
    );
  });

  await t.test("titles a section as its heading reads, without Markdown", () => {
    const [section] = extractDocSections(
      "## `<rapi-doc>` or [`<rapi-doc-mini>`](/docs/mini)?\n\nWhich one.\n",
      "/docs/pick",
      "Pick",
    );
    assert.equal(section.title, "<rapi-doc> or <rapi-doc-mini>?");
    assert.equal(section.url, "/docs/pick#rapi-doc-or-rapi-doc-mini");
  });

  await t.test(
    "makes records from a built page: the page, then its headings that have an id",
    () => {
      const html = [
        "<html><head><title>Pricing | Acme</title>",
        '<meta name="description" content="Plans &amp; prices"></head>',
        "<body><header>Menu</header><main><h1>Our &lt;plans&gt;</h1><p>Free for open source.</p>",
        '<h2 id="teams">Teams</h2><p>Ten seats.</p><h2>No id</h2><p>Skipped as a section.</p>',
        "<script>var hidden = 1;</script></main><footer>Legal</footer></body></html>",
      ].join("");
      const [page, section, ...rest] = extractPageRecords(html, "/pricing", { siteTitle: "Acme" });
      assert.equal(rest.length, 0);
      assert.deepEqual(
        { type: page.type, title: page.title, subtitle: page.subtitle, url: page.url },
        { type: "page", title: "Our <plans>", subtitle: "Plans & prices", url: "/pricing" },
      );
      assert.doesNotMatch(page.content, /Menu|Legal|hidden/);
      assert.deepEqual(
        { title: section.title, url: section.url, content: section.content },
        { title: "Teams", url: "/pricing#teams", content: "Ten seats." },
      );
      // Without an <h1>: the <title>, less the site's name
      const untitled = extractPageRecords(
        "<title>Pricing | Acme</title><body><p>x</p></body>",
        "/p",
        {
          siteTitle: "Acme",
        },
      );
      assert.equal(untitled[0].title, "Pricing");
    },
  );

  await t.test("leaves a page out of the search when the page asks", () => {
    const html =
      '<head><meta name="portal-search" content="off"></head><body><h1>Hidden</h1></body>';
    assert.deepEqual(extractPageRecords(html, "/hidden"), []);
  });

  await t.test("labels a docs result with the navigation tab its page is in", () => {
    const docsDir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-search-tabs-"));
    try {
      const write = (file, title) => {
        fs.mkdirSync(path.dirname(path.join(docsDir, file)), { recursive: true });
        fs.writeFileSync(
          path.join(docsDir, file),
          `---\ntitle: ${title}\n---\n\n## Setup\n\nText.\n`,
        );
        return path.join(docsDir, file);
      };
      const files = [
        write("guides/start.md", "Start"),
        write("sdk/node.md", "Node SDK"),
        write("loose.md", "Loose page"),
      ];
      const config = {
        docs: { fullPath: docsDir, home: true },
        apis: [],
        tabs: [
          { label: "Guides", match: ["/docs/guides"] },
          { label: "SDKs", match: ["/docs/sdk"] },
        ],
      };
      const { records } = buildSearchIndex(config, docsDir, files);
      const labelOf = (url) => records.find((record) => record.url === url).category;
      assert.equal(labelOf("/docs/guides/start"), "Guides");
      // A heading's result carries its page's label
      assert.equal(labelOf("/docs/guides/start#setup"), "Guides");
      assert.equal(labelOf("/docs/sdk/node"), "SDKs");
      // A page no tab lists keeps the plain label
      assert.equal(labelOf("/docs/loose"), "Documentation");
    } finally {
      fs.rmSync(docsDir, { recursive: true, force: true });
    }
  });
});

test("stripMarkup reads fields with % or > in a quoted value", () => {
  assert.equal(stripMarkup('{% field name="rate" default="10%" %}Text{% /field %}'), "rate Text");
  assert.equal(stripMarkup(`<Field name='m' type="Map<string, number>">Text</Field>`), "m Text");
});

test("stripMarkup keeps the names of fields", () => {
  assert.equal(
    stripMarkup('{% field name="syncKey" type="string" %}\nTabs switch.\n{% /field %}'),
    "syncKey Tabs switch.",
  );
  assert.equal(stripMarkup('<Field name="syncKey" required>Tabs.</Field>'), "syncKey Tabs.");
});
