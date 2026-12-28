import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addEnumValues,
  automaticHeaders,
  bodyKind,
  checkJsonBody,
  createDraft,
  editRow,
  enumControl,
  enumOptions,
  filterEnumOptions,
  formatJsonBody,
  missingRequired,
  paramRow,
  rowsToSend,
  splitPastedValues,
  withTrailingBlank,
  blankRow,
  schemeTypeLabel,
} from "../../packages/rapidoc/src/utils/try-draft.js";

const STATUSES = Array.from({ length: 30 }, (_, i) => `STATUS_${i}`);

describe("try-draft", () => {
  describe("rows", () => {
    it("keeps exactly one blank row at the end", () => {
      const rows = withTrailingBlank([
        { id: "a", name: "x", value: "1", enabled: true, spec: true },
      ]);
      assert.equal(rows.length, 2);
      assert.equal(rows[1].name, "");
      // a typed blank row gets a new blank row after it; inner blank rows go
      const typed = withTrailingBlank([blankRow(), { ...blankRow(), name: "X-Tenant" }]);
      assert.deepEqual(
        typed.map((r) => r.name),
        ["X-Tenant", ""],
      );
    });

    it("ticks a row when a value is typed and unticks it when cleared", () => {
      const row = { id: "a", name: "limit", value: "", enabled: false, spec: true };
      assert.equal(editRow(row, { value: "10" }).enabled, true);
      assert.equal(editRow({ ...row, value: "10", enabled: true }, { value: "" }).enabled, false);
      assert.equal(editRow({ ...row, required: true }, { value: "" }).enabled, true);
      // a row the cURL can't send yet isn't ticked: it needs a name and a value
      assert.equal(editRow(blankRow(), { name: "X-Debug" }).enabled, false);
      assert.equal(editRow(blankRow(), { value: "1" }).enabled, false);
      assert.equal(editRow({ ...blankRow(), name: "X-Debug" }, { value: "1" }).enabled, true);
      assert.equal(
        editRow({ ...blankRow(), name: "X-Debug", value: "1", enabled: true }, { name: "" })
          .enabled,
        false,
      );
    });

    it("sends only ticked rows that have a name and a value", () => {
      const rows = [
        { name: "a", value: "1", enabled: true },
        { name: "b", value: "2", enabled: false },
        { name: "", value: "3", enabled: true },
        { name: "c", value: [], enabled: true },
        { name: "d", value: ["x"], enabled: true },
      ];
      assert.deepEqual(
        rowsToSend(rows).map((r) => r.name),
        ["a", "d"],
      );
    });
  });

  describe("enums", () => {
    it("reads enum, items.enum and oneOf const values with descriptions", () => {
      assert.deepEqual(enumOptions({ type: "string", enum: ["a", "b"] }), [
        { value: "a", description: "" },
        { value: "b", description: "" },
      ]);
      assert.deepEqual(
        enumOptions({
          type: "array",
          items: { type: "string", enum: ["x"], "x-enumDescriptions": { x: "The x" } },
        }),
        [{ value: "x", description: "The x" }],
      );
      assert.deepEqual(
        enumOptions({ oneOf: [{ const: "LOST", title: "Can't be found" }, { const: 2 }] }),
        [
          { value: "LOST", description: "Can't be found" },
          { value: "2", description: "" },
        ],
      );
      assert.equal(enumOptions({ type: "string" }), null);
    });

    it("uses chips while the values fit on one line, a picker beyond", () => {
      assert.equal(enumControl(enumOptions({ enum: ["asc", "desc"] })), "chips");
      assert.equal(enumControl(enumOptions({ enum: STATUSES })), "picker");
      // few values, but long ones
      assert.equal(
        enumControl(
          enumOptions({ enum: ["ARRIVED_DESTINATION_HUB", "CUSTOMS_PENDING_DOCUMENTS"] }),
        ),
        "picker",
      );
      assert.equal(enumControl(null), "");
    });

    it("filters anywhere in the value, chosen first, then preferred", () => {
      const options = ["DELAYED", "IN_TRANSIT", "DELIVERED", "LOST"].map((value) => ({
        value,
        description: "",
      }));
      assert.deepEqual(
        filterEnumOptions(options, "del").map((o) => o.value),
        ["DELAYED", "DELIVERED"],
      );
      assert.deepEqual(
        filterEnumOptions(options, "", ["LOST"], ["IN_TRANSIT"]).map((o) => o.value),
        ["LOST", "IN_TRANSIT", "DELAYED", "DELIVERED"],
      );
    });

    it("adds pasted values, matching the spec's spelling and keeping others", () => {
      const options = [{ value: "DELAYED" }, { value: "LOST" }];
      assert.deepEqual(splitPastedValues("delayed, LOST;\nHELD"), ["delayed", "LOST", "HELD"]);
      assert.deepEqual(addEnumValues(["LOST"], ["delayed", "LOST", "HELD"], options), [
        "LOST",
        "DELAYED",
        "HELD",
      ]);
    });
  });

  describe("drafts", () => {
    const op = {
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } },
        { name: "limit", in: "query", schema: { type: "integer", example: 20 } },
        {
          name: "status",
          in: "query",
          schema: { type: "array", items: { type: "string", enum: STATUSES } },
        },
        { name: "X-Trace", in: "header", required: true, schema: { type: "string" } },
      ],
      requestBody: {
        content: {
          "application/json": {
            schema: { type: "object", properties: { name: { type: "string", example: "Rex" } } },
          },
        },
      },
    };

    it("makes rows from the parameters, with examples and a trailing blank row", () => {
      const draft = createDraft(op);
      assert.deepEqual(
        draft.pathParams.map((r) => r.name),
        ["id"],
      );
      assert.deepEqual(
        draft.query.map((r) => r.name),
        ["limit", "status", ""],
      );
      const limit = draft.query[0];
      assert.equal(limit.value, "20");
      assert.equal(limit.enabled, true);
      const status = draft.query[1];
      assert.equal(status.isArray, true);
      assert.deepEqual(status.value, []);
      assert.equal(status.enumControl, "picker");
      assert.equal(draft.bodyType, "application/json");
      assert.match(draft.bodyText, /"name": "Rex"/);
    });

    it("leaves fields empty without fill-request-fields-with-example", () => {
      const draft = createDraft(op, { fillExamples: false });
      assert.equal(draft.query[0].value, "");
      assert.equal(draft.bodyText, "");
    });

    it("leaves form fields empty without it, and a field or parameter with x-fill-example: no", () => {
      const form = {
        parameters: [
          { name: "a", in: "query", example: "A", schema: { type: "string" } },
          {
            name: "b",
            in: "query",
            example: "B",
            schema: { type: "string" },
            "x-fill-example": "no",
          },
        ],
        requestBody: {
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  text: { type: "string", example: "T" },
                  list: { type: "array", items: { type: "string" }, example: ["L"] },
                  off: {
                    type: "array",
                    items: { type: "string" },
                    example: ["L"],
                    "x-fill-example": "no",
                  },
                },
              },
            },
          },
        },
      };
      const valuesOf = (options) => {
        const draft = createDraft(form, options);
        return [...draft.query, ...draft.bodyTypes[0].fields]
          .filter((row) => row.spec)
          .map((row) => [row.name, row.value, row.enabled]);
      };
      assert.deepEqual(valuesOf({}), [
        ["a", "A", true],
        ["b", "", false],
        ["text", "T", true],
        ["list", ["L"], true],
        ["off", "", false],
      ]);
      assert.ok(valuesOf({ fillExamples: false }).every(([, value, on]) => value === "" && !on));
    });

    it("keeps a list of objects in a form as one JSON value", () => {
      const list = { type: "array", items: { type: "object" }, example: [{ a: 1, b: 2 }] };
      const schema = { type: "object", properties: { list } };
      const body = { content: { "multipart/form-data": { schema } } };
      const [row] = createDraft({ requestBody: body }).bodyTypes[0].fields;
      assert.equal(row.value, '[{"a":1,"b":2}]');
      assert.equal(row.isArray, false);
    });

    it("lists empty required fields, path parameters first", () => {
      assert.deepEqual(missingRequired(createDraft(op)), ["id", "X-Trace"]);
    });

    it("reads a header row's serialization style", () => {
      const row = paramRow({ name: "X-Ids", in: "header", schema: { type: "array", items: {} } });
      assert.equal(row.style, "simple");
      assert.equal(row.explode, false);
    });
  });

  describe("body", () => {
    it("edits text media types in an editor, forms as rows, the rest as a file", () => {
      assert.equal(bodyKind("application/json"), "text");
      assert.equal(bodyKind("application/xml"), "text");
      assert.equal(bodyKind("multipart/form-data"), "form");
      assert.equal(bodyKind("application/x-www-form-urlencoded"), "form");
      assert.equal(bodyKind("image/png"), "binary");
    });

    it("checks and formats JSON", () => {
      assert.equal(checkJsonBody('{"a":1}').ok, true);
      assert.equal(checkJsonBody("").ok, true);
      assert.equal(checkJsonBody("{a:1}").ok, false);
      assert.equal(formatJsonBody('{"a":1}'), '{\n  "a": 1\n}');
      assert.equal(formatJsonBody("{nope"), "{nope");
    });
  });

  it("lists the headers RapiDoc adds and where each comes from", () => {
    const auto = automaticHeaders({
      contentType: "application/json",
      accept: "application/json",
      apiKeys: [{ in: "header", name: "Authorization", finalKeyValue: "Bearer abc" }],
    });
    assert.deepEqual(
      auto.map((h) => `${h.name}:${h.source}`),
      ["Content-Type:Body", "Accept:Responses", "Authorization:Auth"],
    );
    // a browser sets multipart's Content-Type with its boundary
    assert.equal(automaticHeaders({ contentType: "multipart/form-data" }).length, 0);
  });
});

describe("schemeTypeLabel", () => {
  it("says what kind of credential a scheme takes", () => {
    assert.equal(schemeTypeLabel({ type: "http", scheme: "basic" }), "HTTP Basic");
    assert.equal(
      schemeTypeLabel({ type: "http", scheme: "Bearer", bearerFormat: "JWT" }),
      "HTTP Bearer · JWT",
    );
    assert.equal(schemeTypeLabel({ type: "http", scheme: "bearer" }), "HTTP Bearer");
    assert.equal(
      schemeTypeLabel({ type: "apiKey", in: "header", name: "X-API-Key" }),
      "API key · header X-API-Key",
    );
    assert.equal(
      schemeTypeLabel({ type: "oauth2", flows: { authorizationCode: {}, clientCredentials: {} } }),
      "OAuth 2 · authorization code, client credentials",
    );
    assert.equal(schemeTypeLabel({ type: "openIdConnect" }), "OpenID Connect");
    assert.equal(schemeTypeLabel(undefined), "");
  });
});
