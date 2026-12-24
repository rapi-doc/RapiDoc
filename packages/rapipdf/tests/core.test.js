import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildDocDefinition, buildSpecModel, markdownToPdfmake } from "../src/core/index.js";
import { loadSpec } from "../src/load-spec.js";
import { serializeDefinition } from "./helpers/definitions.js";

const operation = (extra = {}) => ({ responses: { 200: { description: "ok" } }, ...extra });
const spec = (paths, extra = {}) => ({
  openapi: "3.0.0",
  info: { title: "T", version: "1" },
  paths,
  ...extra,
});

/** Every `text` string in a definition (or part of one), in document order. */
function texts(node, out = []) {
  if (typeof node === "string" || typeof node === "number") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => texts(item, out));
  else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if (key === "text" || typeof value === "object") texts(value, out);
    }
  }
  return out;
}

// Small print has a style for inline code; other text gives it only the font, in its own size
const isFixedWidth = (node) => node.font === "RobotoMono" || node.style?.includes("mono");

describe("loadSpec", () => {
  it("rejects when the input is not a spec", async () => {
    await assert.rejects(() => loadSpec(42));
  });

  it("reads spec text as JSON or YAML", async () => {
    const fromYaml = await loadSpec(
      "openapi: 3.0.0\ninfo:\n  title: Y\n  version: '1'\npaths: {}\n",
    );
    assert.equal(fromYaml.info.title, "Y");
    const fromJson = await loadSpec(JSON.stringify(spec({})));
    assert.equal(fromJson.info.title, "T");
  });

  it("converts Swagger 2.0 to OpenAPI 3", async () => {
    const loaded = await loadSpec({
      swagger: "2.0",
      info: { title: "S", version: "1" },
      paths: {
        "/a": {
          post: {
            consumes: ["application/json"],
            parameters: [{ in: "body", name: "body", schema: { $ref: "#/definitions/A" } }],
            responses: { 200: { description: "ok" } },
          },
        },
      },
      definitions: { A: { type: "object", properties: { id: { type: "integer" } } } },
    });
    assert.match(loaded.openapi, /^3\./);
    const body = loaded.paths["/a"].post.requestBody.content["application/json"].schema;
    assert.deepEqual(Object.keys(body.properties), ["id"]);
  });

  it("leaves a schema inside itself as a $ref, so the result is a tree", async () => {
    const loaded = await loadSpec(
      spec(
        {},
        {
          components: {
            schemas: {
              Node: {
                type: "object",
                properties: { parent: { $ref: "#/components/schemas/Node" } },
              },
            },
          },
        },
      ),
    );
    assert.deepEqual(loaded.components.schemas.Node.properties.parent, {
      $ref: "#/components/schemas/Node",
    });
    assert.doesNotThrow(() => JSON.stringify(loaded));
  });
});

describe("buildSpecModel", () => {
  it("lists each tag once, however many paths there are", () => {
    const model = buildSpecModel(
      spec(
        {
          "/a": { get: operation({ tags: ["one"] }) },
          "/b": { get: operation({ tags: ["two"] }) },
          "/c": { get: operation({ tags: ["one"] }) },
        },
        { tags: [{ name: "one" }, { name: "two" }] },
      ),
      false,
    );
    assert.deepEqual(
      model.tags.map((tag) => [tag.name, tag.paths.length]),
      [
        ["one", 2],
        ["two", 1],
      ],
    );
  });

  it("includes trace operations", () => {
    const model = buildSpecModel(spec({ "/a": { trace: operation({ tags: ["t"] }) } }), false);
    assert.deepEqual(
      model.tags[0].paths.map((path) => path.method),
      ["trace"],
    );
  });
});

describe("buildDocDefinition", () => {
  const examplesSpec = spec({
    "/a": {
      get: operation({
        tags: ["t"],
        parameters: [
          {
            name: "limit",
            in: "query",
            schema: { type: "integer" },
            examples: { low: { value: 5 } },
          },
        ],
        responses: {
          200: {
            description: "ok",
            content: {
              "application/json": {
                schema: { type: "object", properties: { id: { type: "integer" } } },
                examples: { first: { value: { id: 1 } }, second: { value: "plain text" } },
              },
            },
          },
        },
      }),
    },
  });

  it("prints the values of named examples, not their names", () => {
    const all = texts(buildDocDefinition(examplesSpec, { includeExamples: true }).content);
    assert.ok(all.includes(JSON.stringify({ id: 1 }, null, 2)));
    assert.ok(all.includes("plain text"));
    assert.ok(!all.includes('"first"'));
  });

  it("prints a parameter's first named example", () => {
    const all = texts(buildDocDefinition(examplesSpec, { includeExamples: true }).content);
    assert.ok(all.includes(5));
  });

  it("renders an array request body in the table style", () => {
    const definition = buildDocDefinition(
      spec({
        "/a": {
          post: operation({
            tags: ["t"],
            requestBody: {
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { type: "object", properties: { petName: { type: "string" } } },
                  },
                },
              },
            },
          }),
        },
      }),
      { schemaStyle: "table" },
    );
    assert.ok(texts(definition.content).includes("petName"));
  });

  it("leaves no blank placeholder in a list of blocks", () => {
    const definition = buildDocDefinition(examplesSpec);
    (function check(node) {
      if (Array.isArray(node)) {
        assert.ok(!node.includes("") && !node.includes(undefined) && !node.includes(null));
        node.forEach(check);
      } else if (node && typeof node === "object") {
        if (node.stack) check(node.stack);
      }
    })(definition.content);
  });

  it("is plain data apart from the footer and table layouts", () => {
    const text = serializeDefinition(buildDocDefinition(examplesSpec, { footer: "f" }));
    assert.ok(JSON.parse(text).footer["[fn footer(3,7)]"]);
  });

  it("rejects an option by the name it had before version 4", () => {
    const spec = { info: {}, paths: {} };
    const build = (options) => () => buildDocDefinition(spec, options);
    assert.throws(build({ pdfTitle: "Orders" }), /pdfTitle is now coverTitle/);
    assert.throws(build({ localize: {} }), /localize is now labels/);
    assert.throws(build({ schemaStyle: "object" }), /"object" is now "tree"/);
  });

  it("uses the labels given in labels and keeps the other defaults", () => {
    const all = texts(buildDocDefinition(examplesSpec, { labels: { request: "ANFRAGE" } }).content);
    assert.ok(all.includes("ANFRAGE"));
    assert.ok(all.includes("RESPONSE"));
  });
});

describe("schemas in the PDF", () => {
  const responseSpec = (schema, extra = {}) =>
    spec(
      {
        "/a": {
          get: {
            tags: ["t"],
            responses: {
              200: { description: "ok", content: { "application/json": { schema } } },
            },
          },
        },
      },
      extra,
    );
  const printed = async (schema, options, extra) =>
    texts(buildDocDefinition(await loadSpec(responseSpec(schema, extra)), options).content);

  const employee = {
    description: "an employee",
    allOf: [
      {
        type: "object",
        required: ["first"],
        properties: { first: { type: "string" } },
      },
      {
        type: "object",
        required: ["title"],
        properties: { title: { type: "string", description: "job title" } },
      },
    ],
  };

  for (const schemaStyle of ["tree", "table"]) {
    describe(`${schemaStyle} style`, () => {
      it("merges allOf into one object, required from every member", async () => {
        const all = await printed(employee, { schemaStyle });
        assert.ok(all.join(" ").includes("first mono * mono red"));
        assert.ok(all.join(" ").includes("title mono * mono red"));
        assert.ok(all.includes("job title"));
      });

      it("prints each anyOf / oneOf option", async () => {
        const all = await printed(
          {
            type: "object",
            properties: {
              pet: {
                oneOf: [
                  { type: "object", properties: { bark: { type: "boolean" } } },
                  { type: "object", title: "Cat", properties: { purr: { type: "boolean" } } },
                ],
              },
            },
          },
          { schemaStyle },
        );
        assert.ok(all.includes("bark"));
        assert.ok(all.includes("purr"));
        assert.ok(all.some((text) => String(text).startsWith("OPTION 1")));
        assert.ok(all.some((text) => String(text).startsWith("OPTION 2 Cat")));
      });

      it("prints an OpenAPI 3.1 type list, formats and nullable", async () => {
        const all = await printed(
          {
            type: "object",
            properties: {
              code: { type: ["string", "null"] },
              count: { type: "integer", format: "int64" },
              id: { type: "string", format: "uuid" },
              old: { type: "string", nullable: true },
            },
          },
          { schemaStyle },
          { openapi: "3.1.0" },
        );
        assert.ok(all.includes("string | null"));
        assert.ok(all.includes("int64"));
        assert.ok(all.includes("uuid"));
        assert.ok(!all.join(" ").includes("┃"), "the bar RapiDoc joins types with has no glyph");
      });

      it("prints additionalProperties and a schema inside itself", async () => {
        const all = await printed(
          { $ref: "#/components/schemas/Node" },
          { schemaStyle },
          {
            components: {
              schemas: {
                Node: {
                  type: "object",
                  properties: { parent: { $ref: "#/components/schemas/Node" } },
                  additionalProperties: { type: "string" },
                },
              },
            },
          },
        );
        assert.ok(all.includes("parent"));
        assert.ok(all.includes("{recursive: Node}"));
        assert.ok(all.includes("[any-key]"));
      });

      it("prints a deeply nested schema to its last level", async () => {
        let schema = { type: "object", properties: { leaf: { type: "string" } } };
        for (let depth = 0; depth < 12; depth++) {
          schema = { type: "object", properties: { [`level${depth}`]: schema } };
        }
        const all = await printed(schema, { schemaStyle });
        assert.ok(all.includes("leaf"));
        assert.ok(!all.includes("{…}"));
      });

      it("cuts off an object that takes a schema past the size RapiDoc expands", async () => {
        // an object with more properties than a schema's node budget, 6 levels down
        let schema = {
          type: "object",
          properties: Object.fromEntries(
            Array.from({ length: 9000 }, (_, i) => [`wide${i}`, { type: "string" }]),
          ),
        };
        for (let depth = 0; depth < 6; depth++) {
          schema = { type: "object", properties: { [`level${depth}`]: schema } };
        }
        const all = await printed(schema, { schemaStyle });
        assert.ok(all.includes("{…}"));
        assert.ok(!all.includes("wide0"));
      });

      it("prints a default of false or 0", async () => {
        const all = await printed(
          {
            type: "object",
            properties: {
              on: { type: "boolean", default: false },
              n: { type: "integer", default: 0 },
            },
          },
          { schemaStyle },
        );
        assert.ok(all.includes("false"));
        assert.ok(all.includes("0"));
      });
    });
  }

  it("prints a parameter's format, constraints and allowed values", () => {
    const all = texts(
      buildDocDefinition(
        spec({
          "/a": {
            get: operation({
              tags: ["t"],
              parameters: [
                {
                  name: "limit",
                  in: "query",
                  schema: { type: "integer", format: "int32", minimum: 1, maximum: 50 },
                },
                {
                  name: "sort",
                  in: "query",
                  schema: { type: "array", items: { type: "string", enum: ["asc", "desc"] } },
                },
              ],
            }),
          },
        }),
      ).content,
    );
    assert.ok(all.includes("int32"));
    assert.ok(all.includes("Min 1, Max 50"));
    assert.ok(all.includes("array of string"));
    assert.ok(all.includes("asc, desc"));
  });
});

describe("markdown in small print", () => {
  const MD = "Some **bold** and `code`";
  const RUNS = ["Some ", "bold", " and ", "code"];
  /** Every node in a definition (or part of one). */
  const nodes = (node, out = []) => {
    if (Array.isArray(node)) node.forEach((item) => nodes(item, out));
    else if (node && typeof node === "object") {
      out.push(node);
      Object.values(node).forEach((value) => nodes(value, out));
    }
    return out;
  };
  const post = (extra) => spec({ "/a": { post: operation({ tags: ["t"], ...extra }) } });
  const json = (schema) => ({ content: { "application/json": { schema } } });
  const BARE = { includeInfo: false, includeToc: false, includeSecurity: false };

  const places = {
    "a parameter": post({
      parameters: [{ name: "q", in: "query", description: MD, schema: { type: "string" } }],
    }),
    "a form field": post({
      requestBody: {
        content: {
          "multipart/form-data": {
            schema: { type: "object", properties: { f: { type: "string", description: MD } } },
          },
        },
      },
    }),
    "a request body": post({ requestBody: { description: MD, ...json({ type: "string" }) } }),
    "a response": post({ responses: { 200: { description: MD } } }),
    "a property": post({
      requestBody: json({
        type: "object",
        properties: { p: { type: "string", description: MD } },
      }),
    }),
    "an object": post({
      requestBody: json({
        type: "object",
        properties: { o: { type: "object", description: MD, properties: { a: {} } } },
      }),
    }),
    "an array of objects": post({
      requestBody: json({
        type: "object",
        properties: {
          list: {
            type: "array",
            description: MD,
            items: { type: "object", properties: { a: { type: "string" } } },
          },
        },
      }),
    }),
  };
  for (const schemaStyle of ["tree", "table"]) {
    for (const [place, document] of Object.entries(places)) {
      it(`formats the description of ${place} (${schemaStyle} style)`, () => {
        const { content } = buildDocDefinition(document, { ...BARE, schemaStyle });
        const all = nodes(content);
        assert.ok(all.some((node) => node.text === "bold" && node.bold));
        assert.ok(all.some((node) => node.text === "code" && isFixedWidth(node)));
        assert.ok(!texts(content).join("").includes("**"));
      });
    }
  }

  it("formats a security scheme's description", () => {
    const document = spec(
      {},
      {
        components: {
          securitySchemes: { key: { type: "apiKey", in: "header", name: "K", description: MD } },
        },
      },
    );
    const all = texts(buildDocDefinition(document, { includeInfo: false }).content);
    for (const run of RUNS) assert.ok(all.includes(run), run);
  });

  it("formats tags and summaries in the API list", () => {
    const document = spec(
      { "/a": { get: operation({ tags: ["t"], summary: "Get **it**" }) } },
      { tags: [{ name: "t", description: "The **tag**" }] },
    );
    const { content } = buildDocDefinition(document, {
      ...BARE,
      includeApiDetails: false,
      includeApiList: true,
    });
    const bold = nodes(content).filter((node) => node.bold);
    assert.deepEqual(
      bold.map((node) => node.text),
      ["API List", "tag", "it"],
    );
  });

  it("prints a request body's description once, under the first body", () => {
    const schema = { type: "string" };
    const document = post({
      requestBody: {
        description: "The pet",
        content: { "application/json": { schema }, "application/xml": { schema } },
      },
    });
    const all = texts(buildDocDefinition(document, BARE).content);
    assert.equal(all.filter((text) => text === "The pet").length, 1);
    assert.equal(all.filter((text) => text === "BODY").length, 2);
  });

  it("prints lists and tables, without the margins and heading sizes of the full-size text", () => {
    const description = "Intro\n\n# Title\n\n- one\n- two\n\n| A |\n| - |\n| 1 |";
    const document = post({ responses: { 200: { description } } });
    const all = nodes(buildDocDefinition(document, BARE).content);
    assert.ok(all.some((node) => node.text === "Intro"));
    assert.deepEqual(all.find((node) => node.text === "Title").bold, true);
    assert.equal(all.find((node) => node.text === "Title").fontSize, undefined);
    assert.deepEqual(all.find((node) => node.ul).ul, [{ text: "one" }, { text: "two" }]);
    assert.ok(all.some((node) => node.table?.body[0][0].text === "A"));
  });

  it("prints an array's limits and its items' description after its own", () => {
    const list = {
      type: "array",
      minItems: 1,
      description: "The *tags*",
      items: { type: "string", description: "A `tag`" },
    };
    const document = post({ requestBody: json({ type: "object", properties: { list } }) });
    const { content } = buildDocDefinition(document, BARE);
    const text = nodes(content).filter((node) => typeof node.text === "string");
    const printed = text.map((node) => node.text).join("");
    assert.ok(printed.includes("The tags [Min Items: 1] — [ A tag ]"), printed);
  });

  it("keeps a plain description as one string", () => {
    const document = post({ responses: { 200: { description: "Not found" } } });
    assert.ok(texts(buildDocDefinition(document, BARE).content).includes("Not found"));
  });
});

describe("authorization and API details", () => {
  /** The text a reader sees: every `text` string, without the names of styles. */
  const printedText = (node) => {
    if (node === null || typeof node !== "object") return "";
    if (Array.isArray(node)) return node.map(printedText).join(" ");
    return Object.entries(node)
      .map(([key, value]) => {
        if (key === "style" || key === "table" || typeof value === "function") {
          return key === "table" ? printedText(value.body) : "";
        }
        if (key !== "text") return printedText(value);
        return Array.isArray(value) ? value.map((run) => printedText(run)).join("") : String(value);
      })
      .join("");
  };
  const print = (document, options) =>
    printedText(buildDocDefinition(document, { includeToc: false, ...options }).content);
  const withSchemes = (securitySchemes, paths = {}, extra = {}) =>
    spec(paths, { components: { securitySchemes }, ...extra });

  it("prints where an API key goes", () => {
    const all = print(withSchemes({ key: { type: "apiKey", in: "header", name: "X-Key" } }));
    assert.match(all, /Name: X-Key \(header\)/);
  });

  it("prints the URLs and scopes of every OAuth flow", () => {
    const all = print(
      withSchemes({
        oauth: {
          type: "oauth2",
          flows: {
            authorizationCode: {
              authorizationUrl: "https://example.com/auth",
              tokenUrl: "https://example.com/token",
              refreshUrl: "/refresh",
              scopes: { "read:pets": "Read pets", "write:pets": "" },
            },
            clientCredentials: { tokenUrl: "https://example.com/cc", scopes: {} },
            "x-note": "ignored",
          },
        },
      }),
    );
    assert.match(all, /authorizationCode/);
    assert.match(all, /Authorization URL: https:\/\/example.com\/auth/);
    assert.match(all, /Token URL: https:\/\/example.com\/token/);
    assert.match(all, /Refresh URL: \/refresh/);
    assert.match(all, /read:pets - Read pets/);
    assert.match(all, /clientCredentials.*https:\/\/example.com\/cc/);
    assert.doesNotMatch(all, /ignored|x-note/);
  });

  it("prints an OpenID Connect URL", () => {
    const openIdConnectUrl = "https://example.com/.well-known/openid-configuration";
    const all = print(withSchemes({ oidc: { type: "openIdConnect", openIdConnectUrl } }));
    assert.ok(all.includes(`OpenID Connect URL: ${openIdConnectUrl}`));
  });

  const authorizationOf = (security, apiSecurity) => {
    const get = operation({ tags: ["t"], ...(security ? { security } : {}) });
    const document = spec({ "/a": { get } }, apiSecurity ? { security: apiSecurity } : {});
    const all = print(document, { theme: "plain", includeInfo: false }); // modern has a lock instead of the word
    return all.match(/AUTHORIZATION +(.*?) *REQUEST/)?.[1];
  };

  it("prints what each operation accepts: alternatives, combinations and scopes", () => {
    assert.equal(
      authorizationOf([{ oauth: ["read", "write"] }, { key: [], app: [] }]),
      "oauth (read, write) or key + app",
    );
    assert.equal(authorizationOf([{ key: [] }, {}]), "key or none");
  });

  it("takes the API's security unless the operation has its own", () => {
    assert.equal(authorizationOf(undefined, [{ key: [] }]), "key");
    assert.equal(authorizationOf([{ jwt: [] }], [{ key: [] }]), "jwt");
    assert.equal(authorizationOf([], [{ key: [] }]), "none");
    assert.equal(authorizationOf(undefined, undefined), undefined);
  });

  it("leaves authorization out with the security section", () => {
    const get = operation({ tags: ["t"], security: [{ key: [] }] });
    const all = print(spec({ "/a": { get } }), { includeSecurity: false });
    assert.doesNotMatch(all, /AUTHORIZATION/);
  });

  it("prints the summary, servers, terms and license of the API, without a contact too", () => {
    const document = spec(
      {},
      { servers: [{ url: "https://api.example.com", description: "Live" }] },
    );
    document.info = {
      title: "T",
      version: "1",
      summary: "In short",
      termsOfService: "https://example.com/terms",
      license: { name: "Apache 2.0", identifier: "Apache-2.0" },
    };
    const all = print(document);
    assert.match(all, /In short/);
    assert.match(all, /SERVERS *https:\/\/api.example.com *Live/);
    assert.match(all, /Terms of service https:\/\/example.com\/terms/);
    assert.match(all, /License Apache 2.0 \(Apache-2.0\)/);
    assert.doesNotMatch(all, /Name|Email|URL/);
  });
});

describe("markdownToPdfmake", () => {
  it("returns no nodes for empty or non-string input", () => {
    assert.deepEqual(markdownToPdfmake(""), []);
    assert.deepEqual(markdownToPdfmake(undefined), []);
  });

  it("makes a plain paragraph a text node", () => {
    assert.deepEqual(markdownToPdfmake("Hello world"), [
      { text: "Hello world", margin: [0, 5, 0, 10] },
    ]);
  });

  it("keeps words apart across a line break in the source", () => {
    assert.equal(markdownToPdfmake("first\nsecond")[0].text, "first second");
  });

  it("maps inline formatting to text runs", () => {
    const [paragraph] = markdownToPdfmake("a **b** *c* `d` [e](https://example.com) ~~f~~");
    assert.deepEqual(paragraph.text, [
      { text: "a " },
      { text: "b", bold: true },
      { text: " " },
      { text: "c", italics: true },
      { text: " " },
      { text: "d", style: ["code"] },
      { text: " " },
      { text: "e", color: "blue", decoration: "underline", link: "https://example.com" },
      { text: " " },
      { text: "f", decoration: "lineThrough" },
    ]);
  });

  it("nests formatting", () => {
    const [paragraph] = markdownToPdfmake("**bold and *both***");
    assert.deepEqual(paragraph.text, [
      { text: "bold and ", bold: true },
      { text: "both", bold: true, italics: true },
    ]);
  });

  it("has the same gap between list items, nested items and the blocks of an item", () => {
    const [list] = markdownToPdfmake(
      "- one\n  - nested\n  - nested too\n- two\n\n  more\n\n  ```\n  code\n  ```\n- three",
    );
    const [one, two, three] = list.ul;
    assert.deepEqual(one.stack[1].margin, [5, 5, 0, 0]);
    assert.deepEqual(one.stack[1].ul[1].margin, [0, 5, 0, 0]);
    assert.equal(two.margin[1], 5);
    assert.deepEqual(
      two.stack.map((block) => block.margin?.[1] ?? 0),
      [0, 5, 5],
    );
    assert.deepEqual(three.margin, [0, 5, 0, 0]);
  });

  it("maps headings, lists, code blocks, quotes, rules and tables", () => {
    const nodes = markdownToPdfmake(
      [
        "## Title",
        "",
        "- one",
        "- two",
        "",
        "3. three",
        "4. four",
        "",
        "```",
        "  code",
        "```",
        "",
        "> quoted",
        "",
        "---",
        "",
        "| A | B |",
        "| - | -: |",
        "| 1 | 2 |",
      ].join("\n"),
    );
    const [heading, bullets, numbers, code, quote, rule, table] = nodes;
    assert.deepEqual(heading, { text: "Title", fontSize: 22, bold: true, marginBottom: 5 });
    assert.deepEqual(bullets.ul, [{ text: "one" }, { text: "two", margin: [0, 5, 0, 0] }]);
    assert.deepEqual(numbers.ol, [{ text: "three" }, { text: "four", margin: [0, 5, 0, 0] }]);
    assert.equal(numbers.start, 3);
    assert.equal(code.text, "  code");
    assert.equal(code.preserveLeadingSpaces, true);
    assert.deepEqual(quote.stack, [{ text: "quoted", margin: [0, 5, 0, 10] }]);
    assert.ok(rule.canvas);
    assert.deepEqual(table.table.body, [
      [
        { text: "A", bold: true, fillColor: "#EEEEEE" },
        { text: "B", bold: true, fillColor: "#EEEEEE", alignment: "right" },
      ],
      [{ text: "1" }, { text: "2", alignment: "right" }],
    ]);
  });

  it("reduces HTML to its text and decodes entities", () => {
    assert.equal(markdownToPdfmake("<div>Tom &amp; Jerry</div>")[0].text, "Tom & Jerry");
    assert.deepEqual(markdownToPdfmake("a <b>b</b> &lt;c&gt; &#65;")[0].text, [
      { text: "a " },
      { text: "b" },
      { text: " <c> A" },
    ]);
  });

  it("prints an image's alt text", () => {
    assert.equal(markdownToPdfmake("![a diagram](https://example.com/x.png)")[0].text, "a diagram");
  });
});
