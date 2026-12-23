import { appendText, asContent, compactMarkdown, prependText } from "./markdown.js";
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

  let nodes = compactMarkdown(text);
  if (limits) nodes = appendText(nodes, `[${withoutTags(limits[1])}]`);
  if (items) {
    const label = ["—", withoutTags(items[1])].filter(Boolean).join(" ");
    const content = asContent(compactMarkdown(items[2]));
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

const displayName = (node, name = node.name) => `${name ?? ""}${node.required ? "*" : ""}`;

function primitiveType(node) {
  const label = asTypes(node.typeLabel || node.type);
  return node.formatNote ? `${label} (${node.formatNote})` : label;
}

/** READ ONLY, WRITE ONLY, DEPRECATED: the flags of a node, as one label. */
function flagsOf(node, localize) {
  return [
    node.readOnly && localize.readOnly,
    node.writeOnly && localize.writeOnly,
    node.deprecated && localize.deprecated,
  ]
    .filter(Boolean)
    .join(", ");
}

function labelled(label, value, valueStyle) {
  return {
    text: [
      { text: `${label}:`, style: ["sub", "b", "darkGray"] },
      { text: value, style: valueStyle },
    ],
  };
}

/** What the description column says about a value: flags, constraints, default, allowed values, pattern, text. */
function detailStack(node, localize, description = node.description) {
  const stack = [];
  const flags = flagsOf(node, localize);
  if (flags) stack.push({ text: flags, style: ["sub", "b", "darkGray"], margin: [0, 3, 0, 0] });
  if (node.constraints) {
    stack.push({ text: asList(node.constraints), style: ["small", "mono", "darkGray"] });
  }
  if (node.defaultValue) {
    stack.push(labelled(localize.default, node.defaultValue, ["small", "darkGray", "mono"]));
  }
  if (node.allowedValues) {
    stack.push(
      labelled(localize.allowed, asList(node.allowedValues), ["small", "lightGray", "mono"]),
    );
  }
  if (node.pattern) {
    stack.push(labelled(localize.pattern, node.pattern, ["small", "lightGray", "mono"]));
  }
  const nodes = descriptionNodes(description);
  if (nodes.length) {
    stack.push({ ...asContent(nodes), style: ["sub", "lightGray"], margin: [0, 3, 0, 0] });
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

function leafRow(name, type, stack) {
  return [
    { text: name, style: ["small", "mono"], margin: 0 },
    { text: type, style: ["small", "mono", "lightGray"], margin: 0 },
    { stack, margin: 0 },
  ];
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
      stack: [keyDef, rowsTable(rows), { text: closing, style: ["small", "mono"] }],
    },
  ];
}

function memberRows(node, localize) {
  const rows = [];
  for (const child of node.properties ?? []) rows.push(treeRow(child, localize));
  for (const child of node.patternProperties ?? []) rows.push(treeRow(child, localize));
  if (node.additionalProperties) rows.push(treeRow(node.additionalProperties, localize));
  // allOf members that are themselves a choice (anyOf/oneOf) follow the merged properties
  for (const union of node.unions ?? []) rows.push(treeRow(union, localize));
  return rows;
}

function optionLabel(option, localize) {
  const title = option.optionTitle ? ` ${option.optionTitle}` : "";
  return `${localize.option} ${option.optionIndex}${title}`;
}

function optionRows(node, localize) {
  return node.options.map((option) =>
    treeRow(option, localize, { name: "", label: optionLabel(option, localize) }),
  );
}

/**
 * One row of an object tree for an AST node: [name, type, details] for a value, or one cell across
 * the row for an object, an array of objects or a choice. `label` is printed in front (OPTION 1).
 */
function treeRow(node, localize, { name = node.name, label = "" } = {}) {
  const shownName = displayName(node, name);
  const labelRun = label ? [{ text: `${label} `, style: ["sub", "b", "blue"] }] : [];
  const heading = (text) => ({ text: [...labelRun, { text, style: ["small", "mono"] }] });
  const leafName = [label, shownName].filter(Boolean).join(" ");

  if (isCut(node)) {
    const type = node.kind === "array" ? "[…]" : "{…}";
    return leafRow(leafName, type, detailStack(node, localize));
  }

  if (node.kind === "union") {
    const operator = node.operator === "anyOf" ? localize.anyOf : localize.oneOf;
    const description = descriptionNodes(node.description);
    return [
      {
        colSpan: 3,
        stack: [
          ...(leafName ? [heading(shownName)] : []),
          ...(description.length ? [{ ...asContent(description), style: ["sub", "gray"] }] : []),
          {
            margin: [leafName ? 10 : 0, 0, 0, 0],
            stack: [
              { text: operator, style: ["sub", "blue", "b"], margin: [0, 5, 0, 0] },
              rowsTable([...memberRows(node, localize), ...optionRows(node, localize)]),
            ],
          },
        ],
      },
    ];
  }

  if (node.kind === "object") {
    const about = withPrefix(flagsOf(node, localize), descriptionNodes(node.description));
    return blockRow(heading(`${shownName} {`), about, memberRows(node, localize), "}");
  }

  if (node.kind === "array") {
    const { depth, inner } = unwrapArray(node);
    const open = "[".repeat(depth);
    const close = "]".repeat(depth);
    const { description } = node;
    if (!inner || inner.kind === "array") {
      // No items schema, or cut off further down
      const type = `${open || "["}${isCut(inner) ? "…" : ""}${close || "]"}`;
      return leafRow(leafName, type, detailStack(node, localize));
    }
    if (inner.kind === "object" && !isCut(inner)) {
      const about = withPrefix(
        flagsOf(node, localize),
        descriptionNodes(description || inner.description),
      );
      return blockRow(
        heading(`${shownName} ${open}{`),
        withPrefix(localize.arrayOfObject, about),
        memberRows(inner, localize),
        `}${close}`,
      );
    }
    if (inner.kind === "union") {
      const rows = [treeRow(inner, localize, { name: "" })];
      return blockRow(heading(`${shownName} ${open}`), descriptionNodes(description), rows, close);
    }
    // An array of plain values: one row, typed [string]
    const type = isCut(inner) ? "{…}" : primitiveType(inner);
    const details = detailStack(inner, localize, description || inner.description);
    const arrayFlags = flagsOf(node, localize);
    if (arrayFlags && !flagsOf(inner, localize)) {
      details.unshift({ text: arrayFlags, style: ["sub", "b", "darkGray"], margin: [0, 3, 0, 0] });
    }
    return leafRow(leafName, `${open}${type}${close}`, details);
  }

  return leafRow(leafName, primitiveType(node), detailStack(node, localize));
}

/**
 * A schema as an object tree: a list of blocks for a `stack`. An object or an array of objects is one
 * braced block; anything else (a plain value, a choice) is a one-row table.
 */
export function schemaObjectTree(schema, localize) {
  const ast = schemaToAST(schema);
  if (!ast) return [];
  const row = treeRow(ast, localize, { name: "" });
  // A block row is a single cell that holds everything; outside a table its content is what is drawn
  if (row.length === 1) return [{ stack: row[0].stack }];
  const table = rowsTable([row]);
  delete table.margin;
  return [table];
}

/* ---------------------------------------------------------------- Table */

function tableRows(node, localize, rows, level, { name = node.name, label = "" } = {}) {
  const leftMargin = level * 10;
  const shownName = [label, displayName(node, name)].filter(Boolean).join(" ");
  const containerRow = (type, details) => {
    rows.push([
      { text: shownName, style: ["small", "b"], margin: [leftMargin, 0, 0, 0] },
      { text: type, style: ["small", "mono", "lightGray"], margin: 0 },
      details.length ? { stack: details, margin: 0 } : { text: "", lineHeight: 0, margin: 0 },
    ]);
  };
  const valueRow = (type, details) => {
    rows.push([
      { text: shownName, style: ["small"], margin: [leftMargin, 0, 0, 0] },
      { text: type, style: ["small", "mono", "lightGray"], margin: 0 },
      { stack: details.length ? details : [{ text: "", lineHeight: 0 }], margin: 0 },
    ]);
  };

  if (isCut(node)) {
    valueRow(node.kind === "array" ? "[…]" : "{…}", detailStack(node, localize));
    return rows;
  }

  if (node.kind === "union") {
    containerRow(node.operator, detailStack(node, localize));
    childTableRows(node, localize, rows, level + 1);
    return rows;
  }

  if (node.kind === "object") {
    containerRow("object", detailStack(node, localize));
    childTableRows(node, localize, rows, level + 1);
    return rows;
  }

  if (node.kind === "array") {
    const { depth, inner } = unwrapArray(node);
    const { description } = node;
    if (hasOwnRows(inner)) {
      const of = inner.kind === "object" ? "object" : inner.operator;
      containerRow(
        `${"array of ".repeat(depth)}${of}`,
        detailStack(node, localize, description || inner.description),
      );
      childTableRows(inner, localize, rows, level + 1);
      return rows;
    }
    if (!inner || inner.kind === "array" || isCut(inner)) {
      valueRow("array", detailStack(node, localize));
      return rows;
    }
    valueRow(
      `${"array of ".repeat(depth)}${primitiveType(inner)}`,
      detailStack(inner, localize, description || inner.description),
    );
    return rows;
  }

  valueRow(primitiveType(node), detailStack(node, localize));
  return rows;
}

function childTableRows(node, localize, rows, level) {
  for (const child of node.properties ?? []) tableRows(child, localize, rows, level);
  for (const child of node.patternProperties ?? []) tableRows(child, localize, rows, level);
  if (node.additionalProperties) tableRows(node.additionalProperties, localize, rows, level);
  for (const union of node.unions ?? []) tableRows(union, localize, rows, level);
  for (const option of node.options ?? []) {
    tableRows(option, localize, rows, level, { name: "", label: optionLabel(option, localize) });
  }
}

/**
 * A schema as table rows of [name, type, description], nested names indented.
 * `root` says what the rows describe: the members of an "object", of the objects in an "array", or
 * ("value") the schema itself as a single row.
 *
 * @returns {{ root: "object" | "array" | "value", rows: object[][] }}
 */
export function schemaTableRows(schema, localize) {
  const ast = schemaToAST(schema);
  if (!ast) return { root: "value", rows: [] };
  const rows = [];
  if (ast.kind === "object" && !isCut(ast)) {
    childTableRows(ast, localize, rows, 0);
    return { root: "object", rows };
  }
  const { depth, inner } = unwrapArray(ast);
  if (depth === 1 && inner?.kind === "object" && !isCut(inner)) {
    childTableRows(inner, localize, rows, 0);
    return { root: "array", rows };
  }
  tableRows(ast, localize, rows, 0, { name: "" });
  return { root: "value", rows };
}

/* ---------------------------------------------------------------- Parameters */

export { flattenAllOf };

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
    allowedValues: asList(info.allowedValues),
    pattern: info.pattern,
    deprecated: Boolean(info.deprecated),
  };
}
