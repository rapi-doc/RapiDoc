import { appendText, asContent, prependText, smallMarkdown } from "./markdown.js";
import { headedRows, wholeRow } from "./page-breaks.js";
import {
  flattenAllOf,
  getTypeInfo,
  schemaToAST,
  typeLabel,
} from "../../../rapidoc/src/utils/schema-utils.js";

/*
 * Schemas as pdfmake content, in the two styles of the PDF: an indented object tree and a flat table.
 * Both are drawn from the AST of RapiDoc's schema-utils.js (schemaToAST), the same reading of a schema
 * that <rapi-doc> renders: allOf merged, anyOf/oneOf and OpenAPI 3.1 type lists as options, a schema
 * inside itself as `{recursive: Name}`, and very deep or very large schemas cut off.
 */

// RapiDoc joins alternatives with a box-drawing bar, which the PDF fonts have no glyph for
const BAR = /\s*┃\s*/g;
const asTypes = (text) =>
  String(text ?? "")
    .replace(BAR, " | ")
    .trim();
const asList = (text) =>
  String(text ?? "")
    .replace(BAR, ", ")
    .trim();

// What RapiDoc adds after an object's or array's own description: its limits, then its items' description
const LIMITS = /(?:^|\n\n)<div class="item-details">(.*?)<\/div>(?=\n\n⮕|$)/;
const ITEMS = /(?:^|\n\n)⮕ (.*?) ?\[ ([\s\S]*) \]$/;

const withoutTags = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * A node's description as pdfmake nodes, from its markdown. The limits and the items' description that
 * RapiDoc adds to it as HTML are printed after it: `Tags [Min Items: 1] — [ a tag ]`. (The arrow it
 * puts between the two descriptions has no glyph in the PDF fonts.)
 */
function descriptionNodes(description) {
  let text = String(description ?? "");
  const items = text.match(ITEMS);
  if (items) text = text.slice(0, items.index);
  const limits = text.match(LIMITS);
  if (limits) text = text.slice(0, limits.index);

  let nodes = smallMarkdown(text);
  if (limits) nodes = appendText(nodes, `[${withoutTags(limits[1])}]`);
  if (items) {
    const label = ["—", withoutTags(items[1])].filter(Boolean).join(" ");
    const content = asContent(smallMarkdown(items[2]));
    if (content.stack) nodes = [...appendText(nodes, label), content];
    else
      nodes = appendText(nodes, [
        { text: `${label} [ ` },
        ...[content.text].flat().map(asRun),
        { text: " ]" },
      ]);
  }
  return nodes;
}

const asRun = (run) => (typeof run === "string" ? { text: run } : run);

/** Description nodes after a prefix such as `READ ONLY`; the prefix alone when there are none. */
function withPrefix(prefix, nodes) {
  if (!prefix) return nodes;
  return nodes.length ? prependText(nodes, `${prefix}: `) : [{ text: prefix }];
}

// A table needs one row with every cell for colSpan to work. lineHeight 0 keeps it from taking a line.
const spacerRow = () => [
  { text: "", lineHeight: 0, margin: 0 },
  { text: "", lineHeight: 0, margin: 0 },
  { text: "", lineHeight: 0, margin: 0 },
];

const NO_LINES = {
  defaultBorder: false,
  hLineWidth() {
    return 0;
  },
  vLineWidth() {
    return 0;
  },
  paddingTop() {
    return 0;
  },
  paddingBottom() {
    return 0;
  },
};

/** Rows of [name, type, description] as a borderless, indented table. */
function rowsTable(rows) {
  return {
    margin: [10, 0, 0, 0],
    layout: NO_LINES,
    table: {
      headerRows: 0,
      widths: ["auto", "auto", "*"],
      dontBreakRows: false,
      body: [spacerRow(), ...rows],
    },
  };
}

/** The star after the name of what is required. */
export const REQUIRED_STAR = { text: "*", style: ["mono", "red"] };

/** The name of a field or a parameter as text runs, with a star after it when it is required. */
export const nameRuns = (name, required) => [
  { text: name ?? "", style: ["mono"] },
  ...(required ? [REQUIRED_STAR] : []),
];

function primitiveType(node) {
  const label = asTypes(node.typeLabel || node.type);
  return node.formatNote ? `${label} (${node.formatNote})` : label;
}

/** READ ONLY, WRITE ONLY, DEPRECATED: the flags of a node, as one label. */
function flagsOf(node, labels) {
  return [
    node.readOnly && labels.readOnly,
    node.writeOnly && labels.writeOnly,
    node.deprecated && labels.deprecated,
  ]
    .filter(Boolean)
    .join(", ");
}

/** `Label: value` in small print. Only what must be read letter by letter is `mono`: a pattern. */
export function labelled(label, value, valueStyle = []) {
  return {
    text: [
      { text: `${label}: `, style: ["sub", "b", "gray"] },
      { text: value, style: ["sub", "gray", ...valueStyle] },
    ],
  };
}

/** What the description column says about a value: flags, constraints, default, allowed values, pattern, text. */
function detailStack(node, labels, description = node.description) {
  const stack = [];
  const flags = flagsOf(node, labels);
  if (flags) stack.push({ text: flags, style: ["sub", "b", "gray"] });
  if (node.constraints) {
    stack.push({ text: asList(node.constraints), style: ["sub", "gray"] });
  }
  if (node.defaultValue) {
    stack.push(labelled(labels.default, node.defaultValue));
  }
  if (node.example) {
    const label = labels.example.charAt(0) + labels.example.slice(1).toLowerCase();
    stack.push(labelled(label, node.example));
  }
  if (node.allowedValues) {
    stack.push(labelled(labels.allowed, asList(node.allowedValues)));
  }
  if (node.pattern) {
    stack.push(labelled(labels.pattern, node.pattern, ["mono"]));
  }
  const nodes = descriptionNodes(description);
  if (nodes.length) {
    stack.push({ ...asContent(nodes), style: ["sub", "gray"] });
  }
  return stack;
}

/**
 * Whether a node is printed without its contents: a schema inside itself (`truncated`), or an object or array the
 * schema tree starts collapsed (`collapsed`: the tree is past its node budget), which a page can't open.
 */
const isCut = (node) => Boolean(node?.truncated || node?.collapsed);

const hasOwnRows = (node) =>
  node && !isCut(node) && (node.kind === "object" || node.kind === "union");

const MAX_NODES = 1000;

/** What is printed inside a node, an array's items by what is inside them. */
function childrenOf(node) {
  if (!node || isCut(node)) return [];
  if (node.kind === "array") return childrenOf(node.items);
  return [
    ...(node.properties ?? []),
    ...(node.patternProperties ?? []),
    node.additionalProperties,
    ...(node.unions ?? []),
    ...(node.options ?? []),
  ].filter(Boolean);
}

/**
 * The AST of a schema to print. One that would take more than MAX_NODES lines is printed only as deep as
 * fits, the same depth everywhere, with `{…}` for what is further down: a spec of a few kilobytes can
 * describe millions of lines.
 */
function printedAST(schema) {
  const ast = schemaToAST(schema);
  let level = childrenOf(ast);
  let count = level.length;
  while (level.length) {
    const next = [];
    for (const node of level) {
      next.push(...childrenOf(node));
      if (count + next.length > MAX_NODES) {
        for (const parent of level) cut(parent);
        return ast;
      }
    }
    count += next.length;
    level = next;
  }
  return ast;
}

/** Leaves out what is inside a node, or inside the items of an array. */
function cut(node) {
  const { inner } = unwrapArray(node);
  if (inner?.kind === "object" || inner?.kind === "union") inner.collapsed = true;
}

/** The array nesting of a node: how many arrays deep, and the node at the bottom. */
function unwrapArray(node) {
  let depth = 0;
  let inner = node;
  while (inner?.kind === "array" && !isCut(inner) && inner.items) {
    depth += 1;
    inner = inner.items;
  }
  return { depth, inner };
}

/* ---------------------------------------------------------------- Object tree */

// Puts small print on the baseline of a name in the taller fixed-width font beside it
export const BESIDE_NAME = [0, 0.5, 0, 0];

const ROW_GAP = 2;

/** `name`: a node. */
function leafRow(name, type, stack) {
  return wholeRow([
    { ...name, margin: [0, 0, 0, ROW_GAP] },
    { text: type, style: ["sub", "gray"], margin: BESIDE_NAME },
    { stack, margin: [0, BESIDE_NAME[1], 0, ROW_GAP] },
  ]);
}

/** `name {` … `}`: a block that spans the row, with its own rows indented inside. `description`: nodes. */
function blockRow(heading, description, rows, closing) {
  const keyDef = { stack: [heading] };
  if (description.length) {
    keyDef.stack.push({ ...asContent(description), style: ["sub", "gray"], margin: [0, 0, 0, 4] });
  }
  return [
    {
      colSpan: 3,
      stack: [...headedRows(keyDef, rowsTable(rows)), { text: closing, style: ["mono"] }],
    },
  ];
}

function memberRows(node, labels) {
  const rows = [];
  for (const child of node.properties ?? []) rows.push(treeRow(child, labels));
  for (const child of node.patternProperties ?? []) rows.push(treeRow(child, labels));
  if (node.additionalProperties) rows.push(treeRow(node.additionalProperties, labels));
  // allOf members that are themselves a choice (anyOf/oneOf) follow the merged properties
  for (const union of node.unions ?? []) rows.push(treeRow(union, labels));
  return rows;
}

const operatorLabel = ({ operator }, labels) =>
  operator === "anyOf" ? labels.anyOf : labels.oneOf;

function optionLabel(option, labels) {
  const title = option.optionTitle ? ` ${option.optionTitle}` : "";
  return `${labels.option} ${option.optionIndex}${title}`;
}

function optionRows(node, labels) {
  return node.options.map((option) =>
    treeRow(option, labels, { name: "", label: optionLabel(option, labels) }),
  );
}

/**
 * One row of an object tree for an AST node: [name, type, details] for a value, or one cell across
 * the row for an object, an array of objects or a choice. `label` is printed in front (OPTION 1).
 */
function treeRow(node, labels, { name = node.name, label = "" } = {}) {
  const labelRun = label ? [{ text: `${label} `, style: ["sub", "b", "blue"] }] : [];
  const heading = (opening = "") => ({
    text: [
      ...labelRun,
      ...nameRuns(name, node.required),
      // No space before the brace of an object without a name: it would stand right of the closing one
      ...(opening ? [{ text: name ? ` ${opening}` : opening, style: ["mono"] }] : []),
    ],
  });
  const isNamed = Boolean(label || name);

  if (isCut(node)) {
    const type = node.kind === "array" ? "[…]" : "{…}";
    return leafRow(heading(), type, detailStack(node, labels));
  }

  if (node.kind === "union") {
    const description = descriptionNodes(node.description);
    return [
      {
        colSpan: 3,
        stack: [
          ...(isNamed ? [heading()] : []),
          ...(description.length ? [{ ...asContent(description), style: ["sub", "gray"] }] : []),
          {
            margin: [isNamed ? 10 : 0, 0, 0, 0],
            stack: [
              {
                text: operatorLabel(node, labels),
                style: ["sub", "blue", "b"],
                margin: [0, 5, 0, 0],
              },
              rowsTable([...memberRows(node, labels), ...optionRows(node, labels)]),
            ],
          },
        ],
      },
    ];
  }

  if (node.kind === "object") {
    const about = withPrefix(flagsOf(node, labels), descriptionNodes(node.description));
    return blockRow(heading("{"), about, memberRows(node, labels), "}");
  }

  if (node.kind === "array") {
    const { depth, inner } = unwrapArray(node);
    const open = "[".repeat(depth);
    const close = "]".repeat(depth);
    const { description } = node;
    if (!inner || inner.kind === "array") {
      // No items schema, or cut off further down
      const type = `${open || "["}${isCut(inner) ? "…" : ""}${close || "]"}`;
      return leafRow(heading(), type, detailStack(node, labels));
    }
    if (inner.kind === "object" && !isCut(inner)) {
      const about = withPrefix(
        flagsOf(node, labels),
        descriptionNodes(description || inner.description),
      );
      return blockRow(
        heading(`${open}{`),
        withPrefix(labels.arrayOfObject, about),
        memberRows(inner, labels),
        `}${close}`,
      );
    }
    if (inner.kind === "union") {
      const rows = [treeRow(inner, labels, { name: "" })];
      return blockRow(heading(open), descriptionNodes(description), rows, close);
    }
    // An array of plain values: one row, typed [string]
    const type = isCut(inner) ? "{…}" : primitiveType(inner);
    const details = detailStack(inner, labels, description || inner.description);
    const arrayFlags = flagsOf(node, labels);
    if (arrayFlags && !flagsOf(inner, labels)) {
      details.unshift({ text: arrayFlags, style: ["sub", "b", "gray"] });
    }
    return leafRow(heading(), `${open}${type}${close}`, details);
  }

  return leafRow(heading(), primitiveType(node), detailStack(node, labels));
}

/**
 * A schema as an object tree: a list of blocks for a `stack`. An object or an array of objects is one
 * braced block; anything else (a plain value, a choice) is a one-row table.
 */
export function schemaObjectTree(schema, labels) {
  const ast = printedAST(schema);
  if (!ast) return [];
  const row = treeRow(ast, labels, { name: "" });
  // A block row is a single cell that holds everything; outside a table its content is what is drawn
  if (row.length === 1) return [{ stack: row[0].stack }];
  const table = rowsTable([row]);
  delete table.margin;
  return [table];
}

// A very light line between the rows; the first is the empty one of rowsTable
const FIELD_LINES = {
  ...NO_LINES,
  defaultBorder: true,
  hLineWidth: (i, { table }) => (i > 1 && i < table.body.length ? 0.5 : 0),
  hLineColor: () => "#e9e9e9",
  paddingLeft: (i) => (i > 0 ? 4 : 0), // the lines start where the names do
  paddingTop: (i) => (i > 1 ? 3 : 0),
  paddingBottom: (i, { table }) => (i > 0 && i < table.body.length - 1 ? 1 : 0),
};

/** Named values as the rows of an object tree without the object: `{ name, required, schema, example }`. */
export function fieldRows(fields, labels) {
  const rows = fields.map(({ name, required, schema, example }) => {
    const node = schemaToAST(schema, 0, name, Boolean(required));
    // The row of a list of plain values has the details of its items
    unwrapArray(node).inner.example = example;
    return treeRow(node, labels);
  });
  return { ...rowsTable(rows), layout: FIELD_LINES };
}

/* ---------------------------------------------------------------- Table */

function tableRows(node, labels, rows, level, { name = node.name, label = "" } = {}) {
  const leftMargin = level * 10;
  const shownName = [
    ...(label ? [{ text: `${label} `, style: ["sub", "b", "blue"] }] : []),
    ...nameRuns(name, node.required),
  ];
  const containerRow = (type, details) => {
    rows.push([
      { text: shownName, margin: [leftMargin, 0, 0, 0] },
      { text: type, style: ["sub", "gray"], margin: BESIDE_NAME },
      details.length
        ? { stack: details, margin: BESIDE_NAME }
        : { text: "", lineHeight: 0, margin: 0 },
    ]);
  };
  const valueRow = (type, details) => {
    rows.push([
      { text: shownName, margin: [leftMargin, 0, 0, 0] },
      { text: type, style: ["sub", "gray"], margin: BESIDE_NAME },
      { stack: details.length ? details : [{ text: "", lineHeight: 0 }], margin: BESIDE_NAME },
    ]);
  };

  if (isCut(node)) {
    valueRow(node.kind === "array" ? "[…]" : "{…}", detailStack(node, labels));
    return rows;
  }

  if (node.kind === "union") {
    containerRow(operatorLabel(node, labels), detailStack(node, labels));
    childTableRows(node, labels, rows, level + 1);
    return rows;
  }

  if (node.kind === "object") {
    containerRow("object", detailStack(node, labels));
    childTableRows(node, labels, rows, level + 1);
    return rows;
  }

  if (node.kind === "array") {
    const { depth, inner } = unwrapArray(node);
    const { description } = node;
    if (hasOwnRows(inner)) {
      const of = inner.kind === "object" ? "object" : operatorLabel(inner, labels);
      containerRow(
        `${"array of ".repeat(depth)}${of}`,
        detailStack(node, labels, description || inner.description),
      );
      childTableRows(inner, labels, rows, level + 1);
      return rows;
    }
    if (!inner || inner.kind === "array" || isCut(inner)) {
      valueRow("array", detailStack(node, labels));
      return rows;
    }
    valueRow(
      `${"array of ".repeat(depth)}${primitiveType(inner)}`,
      detailStack(inner, labels, description || inner.description),
    );
    return rows;
  }

  valueRow(primitiveType(node), detailStack(node, labels));
  return rows;
}

function childTableRows(node, labels, rows, level) {
  for (const child of node.properties ?? []) tableRows(child, labels, rows, level);
  for (const child of node.patternProperties ?? []) tableRows(child, labels, rows, level);
  if (node.additionalProperties) tableRows(node.additionalProperties, labels, rows, level);
  for (const union of node.unions ?? []) tableRows(union, labels, rows, level);
  for (const option of node.options ?? []) {
    tableRows(option, labels, rows, level, { name: "", label: optionLabel(option, labels) });
  }
}

/**
 * A schema as table rows of [name, type, description], nested names indented.
 * `root` says what the rows describe: the members of an "object", of the objects in an "array", or
 * ("value") the schema itself as a single row.
 *
 * @returns {{ root: "object" | "array" | "value", rows: object[][] }}
 */
export function schemaTableRows(schema, labels) {
  const ast = printedAST(schema);
  if (!ast) return { root: "value", rows: [] };
  const rows = [];
  if (ast.kind === "object" && !isCut(ast)) {
    childTableRows(ast, labels, rows, 0);
    return { root: "object", rows };
  }
  const { depth, inner } = unwrapArray(ast);
  if (depth === 1 && inner?.kind === "object" && !isCut(inner)) {
    childTableRows(inner, labels, rows, 0);
    return { root: "array", rows };
  }
  tableRows(ast, labels, rows, 0, { name: "" });
  return { root: "value", rows };
}

/* ---------------------------------------------------------------- Parameters */

export { flattenAllOf };

/** Whether a schema has fields or a choice inside, which its type alone doesn't tell. */
export function hasMembers(schema) {
  const { inner } = unwrapArray(schemaToAST(schema));
  return inner?.kind === "union" || (inner?.kind === "object" && childrenOf(inner).length > 0);
}

const asDefault = (value) => (typeof value === "object" ? JSON.stringify(value) : String(value));

/**
 * What a parameter table prints for a parameter's schema: its type (`array of string`, `int32`, a
 * choice as `string | integer`), constraints, allowed values and pattern, as plain text.
 */
export function parameterTypeInfo(schema) {
  const info = getTypeInfo(flattenAllOf(schema));
  if (!info) return undefined;
  // The format in place of the type when it implies it (int64), otherwise beside it: string (uuid)
  const label = typeLabel(info.baseType, info.format, info.type);
  const type = label.formatNote ? `${label.label} (${label.formatNote})` : label.label;
  return {
    type: asTypes(info.arrayType || type),
    constrain: asList(info.constrain),
    defaultValue: info.default === undefined ? "" : asDefault(info.default),
    allowedValues: asList(info.allowedValues),
    pattern: info.pattern,
    deprecated: Boolean(info.deprecated),
  };
}
