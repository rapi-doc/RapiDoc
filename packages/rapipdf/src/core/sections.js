import { markdownCell, markdownToPdfmake, lineOfText, smallMarkdown } from "./markdown.js";
import { indentBlocks } from "./indent.js";
import { rowLinesTableLayout } from "./table-layouts.js";
import { isTall, keepWithNext, startHeight, titledTable } from "./page-breaks.js";
import { CONTENT_WIDTH, fillLayout, sideBySide } from "./themes/shapes.js";
import {
  fieldRows,
  flattenAllOf,
  hasMembers,
  labelled,
  BESIDE_NAME,
  nameRuns,
  REQUIRED_STAR,
  parameterTypeInfo,
  schemaObjectTree,
  schemaTableRows,
} from "./schema-tree.js";

/** The header row of a table, from its labels. */
const headerRow = (labels) =>
  labels.map((label) => ({ text: label.toUpperCase(), style: ["sub", "b", "tableHeader"] }));

/**
 * A schema in the table style: a header row, a row saying so when the rows describe the objects in an
 * array, then the rows. Nothing when the schema has no rows to show.
 */
function schemaTableDef(schema, labels, margin) {
  const { root, rows } = schemaTableRows(schema, labels);
  if (rows.length === 0) return undefined;
  const isArray = root === "array";
  const arrayRow = [{ text: labels.arrayOfObject, style: ["sub", "b", "alternate"], colSpan: 3 }];
  return {
    table: {
      headerRows: 1,
      widths: ["auto", "auto", "*"],
      body: [
        headerRow([labels.name, labels.type, labels.description]),
        ...(isArray ? [arrayRow] : []),
        ...rows,
      ],
      ...(isArray ? { keepWithHeaderRows: 2 } : {}),
      dontBreakRows: true,
    },
    layout: rowLinesTableLayout,
    margin,
  };
}

/** A URL as a text run: a link when it is a web address, plain text otherwise (`/v1`). */
function urlRun(url, style = ["sub"]) {
  if (!/^https?:\/\//i.test(url)) return { text: url, style };
  return { text: url, style: [...style, "blue"], link: url };
}

/** What there is to say about a server besides its URL: its description, and the variables in the URL. */
function serverDetails({ description = "", variables }, labels) {
  const about = markdownCell(description);
  const lines = about.text === "" ? [] : [{ ...about, style: ["sub", "gray"] }];
  for (const [name, variable] of Object.entries(variables)) {
    const text = markdownCell(variable.description ?? "", smallMarkdown);
    lines.push({
      margin: [8, 2, 0, 0],
      stack: [
        {
          text: [
            { text: name, style: ["mono"] },
            variable.default !== undefined && labelled(`   ${labels.default}`, variable.default),
            variable.enum.length > 0 && labelled(`   ${labels.allowed}`, variable.enum.join(", ")),
          ].filter(Boolean),
        },
        ...(text.text === "" ? [] : [{ ...text, style: ["sub", "gray"] }]),
      ],
    });
  }
  return lines;
}

const NUMBER_COLUMN = 14;

/** Servers, each with its URL and details; numbered when there are several. */
function serverLines(servers, labels) {
  const listed = servers.filter((server) => server.url);
  return listed.map((server, i) => {
    const stack = [{ text: [urlRun(server.url)] }, ...serverDetails(server, labels)];
    const margin = [0, i === 0 ? 5 : 7, 0, 0];
    if (listed.length === 1) return { stack, margin };
    const number = { text: `${i + 1}.`, width: NUMBER_COLUMN, style: ["sub", "gray"] };
    return { columns: [number, { stack, width: "*" }], margin };
  });
}

/** The license's name, a link to its text when it has one, and its SPDX identifier if that is not the name. */
function licenseRun({ name, url, identifier }) {
  if (!name) return url ? urlRun(url) : (identifier ?? "");
  const run = url && /^https?:/i.test(url) ? { ...urlRun(url), text: name } : { text: name };
  return identifier && identifier !== name ? { text: [run, { text: ` (${identifier})` }] } : run;
}

const DETAILS_LAYOUT = fillLayout(null, [0, 5, 10, 0]);
const NEXT_PAGE = { text: "", lineHeight: 0, pageBreak: "after" };
const CARD_GAP = 14;
const MAX_CARD_SERVERS = 8; // a card does not break across pages
const MAX_COVER_SUMMARY = 240;

/** The cover page: its text, and the logo. */
export function getCoverDef(spec, bookTitle, labels, theme, logo) {
  const { title = "", version, summary = "", contact } = spec.info ?? {};
  return [
    ...theme.cover({
      title: bookTitle || labels.apiReference,
      name: title,
      version: version ? `${labels.apiVersion} ${version}` : "",
      versionNumber: version ?? "",
      summary: summary.length > MAX_COVER_SUMMARY ? "" : summary,
      server: spec.servers[0]?.url ?? "",
      contact: contact?.name ?? "",
      logo,
    }),
    NEXT_PAGE,
  ];
}

/** The page after the cover: the API's description, servers, contact, terms and license. */
export function getAboutDef(spec, labels, theme) {
  const { description, summary = "", contact = {}, termsOfService, license } = spec.info ?? {};
  const intro = markdownToPdfmake(description);
  if (summary.length > MAX_COVER_SUMMARY) intro.unshift(...markdownToPdfmake(summary));

  const row = (label, value) => [
    { text: label, style: ["sub", "gray"] },
    { text: [value], style: ["sub"] },
  ];
  const contactRows = [
    contact.name && row(labels.name, contact.name),
    contact.email && row(labels.email, contact.email),
    contact.url && row(labels.url, urlRun(contact.url)),
    termsOfService && row(labels.termsOfService, urlRun(termsOfService)),
    license && row(labels.license, licenseRun(license)),
  ].filter(Boolean);
  const contactLines = contactRows.length
    ? [{ table: { widths: ["auto", "*"], body: contactRows }, layout: DETAILS_LAYOUT }]
    : [];
  const servers = serverLines(spec.servers, labels);
  const listed = servers.length > MAX_CARD_SERVERS || isTall(servers);

  const cards = [
    [labels.servers.toUpperCase(), listed ? [] : servers],
    [labels.contact.toUpperCase(), contactLines],
  ].filter(([, lines]) => lines.length);
  if (intro.length === 0 && servers.length === 0 && cards.length === 0) return [];
  const width = (CONTENT_WIDTH - CARD_GAP * (cards.length - 1)) / cards.length;
  const blocks = cards.map(([title, lines]) => theme.card(title, lines, width));
  return [
    ...theme.pageTitle(labels.aboutApi),
    { stack: intro, fontSize: 11 },
    ...(cards.length
      ? [
          {
            ...sideBySide(blocks, { width, gap: CARD_GAP, fill: theme.cardFill }),
            margin: [0, 14, 0, 0],
          },
        ]
      : []),
    ...(listed ? [...sectionLabel(labels.servers, theme, servers), ...servers] : []),
    NEXT_PAGE,
  ];
}

/** The description column of a security scheme: its description, then its details. */
function schemeCell(scheme, labels) {
  const description = markdownCell(scheme.description ?? "");
  const details = schemeDetails(scheme, labels);
  if (details.length === 0) return description;
  return { stack: description.text === "" ? details : [description, ...details] };
}

/** What a client needs to use a security scheme, as lines of `Label: value` and lists of scopes. */
function schemeDetails(scheme, labels) {
  const line = (label, value) => ({
    text: [{ text: `${label}: `, style: ["sub", "b", "darkGray"] }, value],
    margin: [0, 2, 0, 0],
  });
  if (scheme.type === "apiKey" && scheme.name) {
    const where = scheme.in ? ` (${scheme.in})` : "";
    return [
      line(labels.name, {
        text: [
          { text: scheme.name, style: ["mono"] },
          { text: where, style: ["sub"] },
        ],
      }),
    ];
  }
  if (scheme.type === "openIdConnect" && scheme.openIdConnectUrl) {
    return [line(labels.openIdConnectUrl, urlRun(scheme.openIdConnectUrl))];
  }
  const details = [];
  for (const [flowName, flow] of Object.entries(scheme.flows ?? {})) {
    if (!flow || typeof flow !== "object") continue; // an x- extension
    details.push({ text: flowName, style: ["sub", "b"], margin: [0, 5, 0, 0] });
    for (const key of ["authorizationUrl", "deviceAuthorizationUrl", "tokenUrl", "refreshUrl"]) {
      if (flow[key]) details.push(line(labels[key], urlRun(flow[key])));
    }
    const scopes = Object.entries(flow.scopes ?? {});
    if (scopes.length) {
      details.push(line(labels.scopes, ""), {
        ul: scopes.map(([scope, description]) => ({
          text: [
            { text: scope, style: ["mono"] },
            { text: description ? ` - ${description}` : "", style: ["sub"] },
          ],
        })),
      });
    }
  }
  return details;
}

/**
 * The schemes an operation accepts, as one line: `oauth (read:pets) or api_key + app_id`. Each entry of
 * `security` is an alternative, and needs all of its schemes; an empty entry means it can be left out.
 */
function getAuthorizationDef(security, labels, theme) {
  if (!Array.isArray(security)) return undefined;
  const alternatives = security.map((requirement) =>
    Object.entries(requirement ?? {})
      .map(([name, scopes]) => (scopes?.length ? `${name} (${scopes.join(", ")})` : name))
      .join(" + "),
  );
  const text = alternatives.map((item) => item || labels.noAuthorization).join(` ${labels.or} `);
  return theme.authorization(
    labels.authorization,
    text || labels.noAuthorization,
    alternatives.some(Boolean),
  );
}

// Security Def
export function getSecurityDef(spec, labels, theme) {
  const schemes = Object.entries(spec.securitySchemes ?? {});
  if (schemes.length === 0) return [];
  const rows = schemes.map(([key, scheme]) => [
    { text: key, style: ["small"] },
    {
      text: [scheme.type, scheme.scheme, scheme.bearerFormat].filter(Boolean).join(", "),
      style: ["small"],
    },
    { stack: [schemeCell(scheme, labels)], style: ["small"] },
  ]);
  return [
    ...theme.pageTitle(labels.securityAndAuthentication),
    {
      table: {
        headerRows: 1,
        widths: ["auto", "auto", "*"],
        body: [headerRow([labels.key, labels.type, labels.description]), ...rows],
      },
      layout: rowLinesTableLayout,
      style: "tableMargin",
      pageBreak: "after",
    },
  ];
}

/**
 * The example to print for a parameter: its `example`, else the first of its `examples` (a map of
 * `{ value }` objects in OpenAPI 3, which is also where a Swagger 2.0 parameter's example ends up).
 */
function paramExample(param) {
  const [first] = Object.values(param.examples ?? {});
  const ofExamples = first && typeof first === "object" && "value" in first ? first.value : first;
  const value = param.example ?? ofExamples;
  if (value === undefined || value === null) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

/** The schema of a parameter or header: its own, or that of its content. */
const schemaOf = ({ schema, content }) => schema ?? Object.values(content ?? {})[0]?.schema;

/** The type column of a parameter: its type, limits, default, allowed values and pattern. */
function typeLines({ type, constrain, defaultValue, allowedValues, pattern }, labels) {
  return [
    { text: type ?? "", style: ["sub"] },
    constrain && { text: constrain, style: ["sub", "gray"] },
    defaultValue && labelled(labels.default, defaultValue),
    allowedValues && labelled(labels.allowed, allowedValues),
    pattern && labelled(labels.pattern, pattern, ["mono"]),
  ].filter(Boolean);
}

const tableTitle = (label) => ({
  text: label.toUpperCase(),
  style: ["small", "b"],
  margin: [0, 10, 0, 0],
});

const DEPRECATED_STYLE = ["sub", "red", "b"];

/** A table of parameters, or of the fields of a form. */
function getParameterTableDef(parameters, labels, includeExamples = false) {
  if (parameters.length === 0) return;
  const hasExamples = includeExamples && parameters.some((param) => paramExample(param) !== "");
  const tableContent = [
    headerRow([
      labels.name,
      labels.type,
      ...(hasExamples ? [labels.example] : []),
      labels.description,
    ]),
  ];
  for (const param of parameters) {
    const schema = schemaOf(param);
    const info = (schema && parameterTypeInfo(schema)) ?? {};
    const name = [
      ...nameRuns(param.name, param.required),
      ...(param.deprecated || info.deprecated
        ? [{ text: `\n${labels.deprecated}`, style: DEPRECATED_STYLE }]
        : []),
    ];
    tableContent.push([
      { text: name },
      { stack: typeLines(info, labels), margin: BESIDE_NAME },
      ...(hasExamples ? [{ text: paramExample(param), style: ["sub"], margin: BESIDE_NAME }] : []),
      { ...markdownCell(param.description, smallMarkdown), style: ["sub"], margin: BESIDE_NAME },
    ]);
  }

  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ["auto", "auto", ...(hasExamples ? ["auto"] : []), "*"],
      body: tableContent,
    },
    layout: rowLinesTableLayout,
    margin: [0, 5, 0, 4],
  };
}

/** The heading of a body: `BODY  application/json`. */
const bodyHeading = (label, contentType, left = 0) => ({
  text: [
    { text: label, style: ["small", "b"] },
    { text: contentType ? `   ${contentType}` : "", style: ["small", "gray"] },
  ],
  margin: [left, 10, 0, 0],
});

/** The examples of a body, each under a label and in line with the schema above it. */
function getExamplesDef({ example, examples }, label, left = 0) {
  const values = Object.values(examples ?? {}).map((item) =>
    // An Example Object carries the example in `value`; a bare value is printed as it is
    item !== null && typeof item === "object" && "value" in item ? item.value : item,
  );
  const blocks = values.map((value, i) => [`${label} ${i + 1}`, value]);
  if (example) blocks.unshift([label, example]);
  return blocks.map(([title, value]) => [
    ...keepWithNext([{ text: title, margin: [left, 10, 0, 0], style: ["small", "b"] }], 45),
    {
      text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
      margin: [left, 4, 0, 0],
      style: "monoSub",
      preserveLeadingSpaces: true,
    },
  ]);
}

/** The schema of a body in either style, as a list of blocks. */
function schemaDef(schema, schemaStyle, labels, left = 0) {
  if (!schema) return [];
  if (schemaStyle !== "table") {
    const blocks = schemaObjectTree(schema, labels);
    if (blocks.length > 0) blocks[0].margin = [left, 5, 0, 0];
    return blocks;
  }
  const table = schemaTableDef(schema, labels, [left, 3, 0, 0]);
  return table ? [table] : [];
}

/** The heading of a body, its description and its schema, which starts on the page of the heading. */
function headedBody(heading, description, content) {
  const [first, ...rest] = content;
  if (first?.table?.headerRows && description.length === 0)
    return [titledTable(heading, first), ...rest];
  if (content.length === 0) return [heading, ...description];
  if (isTall(description)) return [...keepWithNext([heading], 30), ...description, ...content];
  return [...keepWithNext([heading, ...description], startHeight(content)), ...content];
}

const isForm = (contentType) =>
  /^\s*(multipart\/|application\/x-www-form-urlencoded)/i.test(contentType);

/** The fields of a form, as parameters; undefined when a table can't show them, such as an object's own fields. */
function formFields(schema) {
  const { properties, required, anyOf, oneOf, allOf, additionalProperties } = flattenAllOf(schema);
  const fields = Object.entries(properties ?? {});
  if (anyOf || oneOf || allOf || typeof additionalProperties === "object") return undefined;
  if (fields.length === 0 || fields.some(([, field]) => hasMembers(field))) return undefined;
  const requiredNames = Array.isArray(required) ? required : [];
  return fields.map(([name, field]) => ({
    name,
    required: requiredNames.includes(name),
    description: field.description,
    schema: field,
  }));
}

// Request Body Def
function getRequestBodyDef(requestBody, schemaStyle, labels, includeExamples = false) {
  if (!requestBody) return;
  const bodies = Object.entries(requestBody.content ?? {});
  const text = markdownCell(requestBody.description ?? "");
  const description = text.text === "" ? [] : [{ ...text, style: ["small"], margin: [0, 3, 0, 0] }];
  if (bodies.length === 0) {
    return description.length ? [bodyHeading(labels.requestBody), ...description] : [];
  }
  return bodies.map(([contentType, body], i) => {
    const { schema } = body;
    const fields = schema && isForm(contentType) ? formFields(schema) : undefined;
    const content = fields
      ? [getParameterTableDef(fields, labels)]
      : schemaDef(schema, schemaStyle, labels);
    return [
      ...headedBody(
        bodyHeading(labels.requestBody, contentType),
        i === 0 ? description : [],
        content,
      ),
      ...(includeExamples ? getExamplesDef(body, labels.example) : []),
    ];
  });
}

/** The headers of a response under their label, drawn like the fields of a body and in line with it. */
function headersDef(headers, labels, includeExamples) {
  const fields = Object.entries(headers).map(([name, header]) => ({
    name,
    required: header.required,
    example: includeExamples ? paramExample(header) : "",
    schema: {
      ...schemaOf(header),
      description: header.description ?? schemaOf(header)?.description,
      deprecated: Boolean(header.deprecated || schemaOf(header)?.deprecated),
    },
  }));
  if (fields.length === 0) return [];
  const rows = { ...fieldRows(fields, labels), margin: [10, 5, 0, 0] };
  return headedBody(bodyHeading(labels.responseHeaders.toUpperCase(), "", 10), [], [rows]);
}

// Response Def
function getResponseDef(responses, schemaStyle, labels, theme, includeExamples = false) {
  const respDef = [];
  let isListed = false; // under a response of one line: those read as one list
  for (const [statusCode, { content, description, headers }] of Object.entries(responses ?? {})) {
    const text = markdownCell(description ?? "");
    const status = theme.status(statusCode, text, isListed);
    const bodies = Object.entries(content ?? {}).map(([contentType, body]) => [
      ...headedBody(
        bodyHeading(labels.responseModel, contentType, 10),
        [],
        schemaDef(body.schema, schemaStyle, labels, 10),
      ),
      ...(includeExamples ? getExamplesDef(body, labels.example, 10) : []),
    ]);
    const details = [...headersDef(headers, labels, includeExamples), ...bodies];
    respDef.push(
      ...(details.length && !isTall(text)
        ? keepWithNext([status], startHeight(details))
        : [status]),
      ...details,
    );
    isListed = details.length === 0;
  }
  return respDef;
}

/** A name with a capital, unless it has one: `iOS devices` stays. */
const capitalize = (name) =>
  /\p{Lu}/u.test(name) ? name : name.charAt(0).toUpperCase() + name.slice(1);

/** The label over the request or response of an operation, never alone at the bottom of a page. */
const sectionLabel = (text, theme, content) =>
  keepWithNext(theme.sectionLabel(text), startHeight(content));

// The widths of digits, a point and a space in Roboto, and of the methods in bold Roboto, of the font size:
// they line up the numbers, methods and paths in the index, where pdfmake makes each entry a single text,
// which can't have columns or tabs
const METHOD_WIDTHS = {
  GET: 1.863,
  PUT: 1.898,
  HEAD: 2.595,
  POST: 2.54,
  PATCH: 3.116,
  TRACE: 3.104,
  QUERY: 3.118,
  DELETE: 3.507,
  OPTIONS: 4.223,
};
const DIGIT_WIDTH = 0.562;
const POINT_WIDTH = 0.263;
const SPACE_WIDTH = 0.248;
const INDEX_FONT_SIZE = 10;
const METHOD_FONT_SIZE = 8.5; // its capitals look as large as the path beside them
const methodWidth = (method) => (METHOD_WIDTHS[method] ?? method.length * 0.62) * METHOD_FONT_SIZE;

/** The width of an operation's number, such as 2.10. */
const numberWidth = (number) => ((number.length - 1) * DIGIT_WIDTH + POINT_WIDTH) * INDEX_FONT_SIZE;

/** The widths of the columns in the index, each with the space after it. */
function indexColumns(tags) {
  const listed = tags.filter((tag) => tag.paths.length > 0);
  const numbers = listed.map((tag, i) => numberWidth(`${i + 1}.${tag.paths.length}`));
  const methods = listed.flatMap(({ paths }) =>
    paths.map(({ method }) => methodWidth(method.toUpperCase())),
  );
  return { number: Math.max(0, ...numbers) + 8, method: Math.max(0, ...methods) + 10 };
}

/** `run`, `width` wide, and the space up to the end of its column. */
const inColumn = (run, width, column) => [
  run,
  // The space between two characters is the only width that can be set in a text
  { text: "  ", characterSpacing: column - width - 2 * SPACE_WIDTH * INDEX_FONT_SIZE },
];

const MAX_INDEX_TEXT = 160; // about two lines

/** An operation's summary for the index, on one line; empty when it has none. */
function indexSummary(summary) {
  const text = lineOfText(summary);
  if (text.length <= MAX_INDEX_TEXT) return text;
  // A summary taken from a long description
  return `${text.slice(0, MAX_INDEX_TEXT).replace(/\s+\S*$/, "")}…`;
}

/**
 * An operation's line in the index: its number, then its method and path, or only its summary where that is
 * asked for and there is one. The index copies the line from here, where it takes no space. A long path or
 * summary continues under itself, not under the number.
 */
function indexEntry({ path, summary }, { number, method }, indexListStyle, columns, theme) {
  const text = indexListStyle === "summary" ? indexSummary(summary) : "";
  const left = columns.number + (text ? 0 : columns.method);
  const numberRun = { text: number, style: ["gray"], leadingIndent: -left };
  const methodRun = {
    text: method,
    bold: true,
    fontSize: METHOD_FONT_SIZE,
    color: theme.methodColor(method),
  };
  return {
    tocItem: true,
    tocStyle: ["small"],
    tocNumberStyle: ["small", "blue"],
    tocMargin: [left, 0, 0, 0],
    fontSize: 0.1,
    lineHeight: 0,
    margin: [left, 18, 0, 0],
    opacity: 0, // the method keeps its size
    text: [
      ...inColumn(numberRun, numberWidth(number), columns.number),
      ...(text ? [] : inColumn(methodRun, methodWidth(method), columns.method)),
      { text: text || path, color: theme.ink },
    ],
  };
}

/** The parameters and the body of an operation. */
function getRequestDef({ parameters, requestBody }, schemaStyle, labels, includeExamples) {
  const tables = (place) => {
    const listed = (parameters ?? []).filter((param) => param.in === place);
    const table = getParameterTableDef(listed, labels, includeExamples);
    return table ? [titledTable(tableTitle(labels[`${place}Parameters`]), table)] : [];
  };
  const def = [
    ...tables("path"),
    ...tables("query"),
    ...(getRequestBodyDef(requestBody, schemaStyle, labels, includeExamples) ?? []),
    ...tables("header"),
    ...tables("cookie"),
  ];
  if (def.length > 0) return def;
  const none = {
    text: labels.noRequestParameters,
    style: ["small", "gray"],
    margin: [0, 5, 0, 0],
  };
  return [none];
}

/** Whether the star of something required is anywhere in `content`. */
const hasStar = (content) =>
  content === REQUIRED_STAR ||
  (content !== null && typeof content === "object" && Object.values(content).some(hasStar));

// API details def
export function getApiDef(
  spec,
  filterPath,
  schemaStyle,
  indexListStyle,
  labels,
  includeExamples,
  includeApiList,
  includeSecurity,
  theme,
) {
  const content = [];
  const columns = indexColumns(spec.tags);
  let tagSeq = 0;
  let isStarExplained = false;

  spec.tags.map((tag) => {
    const operationContent = [];
    let pathSeq = 0;

    for (let j = 0; j < tag.paths.length; j++) {
      const path = tag.paths[j];
      if (filterPath.trim() !== "") {
        if (path.path.includes(filterPath) === false) {
          continue;
        }
      }
      pathSeq += 1;
      const number = `${tagSeq + 1}.${pathSeq}`;
      const method = path.method.toUpperCase();

      const requestDef = getRequestDef(path, schemaStyle, labels, includeExamples);
      const requestLabel = sectionLabel(labels.request, theme, requestDef);
      const respDef = getResponseDef(path.responses, schemaStyle, labels, theme, includeExamples);

      const intro = [];
      if (path.deprecated) {
        intro.push({ text: labels.deprecated, style: DEPRECATED_STYLE, margin: [0, 3, 0, 3] });
      }
      if (path.description && path.description.trim() !== path.summary.trim()) {
        intro.push({ stack: markdownToPdfmake(path.description) });
      }
      const authorizationDef = includeSecurity && getAuthorizationDef(path.security, labels, theme);
      if (authorizationDef) intro.push(authorizationDef);

      const servers = serverLines(path.servers, labels);
      const serversDef = servers.length
        ? [
            ...sectionLabel(labels.servers.toUpperCase(), theme, servers),
            { stack: indentBlocks(servers, 10) },
          ]
        : [];

      operationContent.push(
        ...keepWithNext(
          [
            indexEntry(path, { number, method }, indexListStyle, columns, theme),
            ...theme.operationHeading(
              { number, method, path: path.path },
              path.summary ? markdownToPdfmake(path.summary) : undefined,
            ),
          ],
          intro.length ? 70 : startHeight([...serversDef, ...requestLabel]),
        ),
        ...intro,
        ...serversDef,
        ...requestLabel,
        { stack: indentBlocks(requestDef, 10) },
        ...sectionLabel(labels.response, theme, respDef),
      );
      if (respDef.length > 0) {
        operationContent.push({ stack: indentBlocks(respDef, 10), margin: [0, 0, 0, 5] });
      }
    }

    if (pathSeq > 0) {
      tagSeq += 1;
      let tagDescrMarkDef;
      if (tag.description) {
        tagDescrMarkDef = {
          stack: markdownToPdfmake(tag.description),
          style: ["topMarginRegular"],
        };
      } else {
        tagDescrMarkDef = { text: "", lineHeight: 0 };
      }

      // Once, before the first star
      const explainsStar = !isStarExplained && hasStar(operationContent);
      isStarExplained ||= explainsStar;

      content.push(
        {
          // For the index, which copies its text
          text: `${tagSeq}. ${tag.name.toUpperCase()}`,
          fontSize: 0.1,
          lineHeight: 0,
          opacity: 0,
          tocItem: true,
          tocStyle: ["small", "b"],
          tocMargin: [0, 10, 0, 0],
        },
        ...theme.tagHeading(String(tagSeq), capitalize(tag.name)),
        tagDescrMarkDef,
        ...(explainsStar
          ? [
              {
                text: [REQUIRED_STAR, ` ${labels.required}`],
                style: ["sub", "gray"],
                margin: [0, 4, 0, 0],
              },
            ]
          : []),
        operationContent,
        { text: "", lineHeight: 0, pageBreak: "after" },
      );
    }
  });

  // Remove last page break if api list not included
  if (!includeApiList) {
    content.pop();
  }

  return content;
}

// API List Def
export function getApiListDef(spec, sectionHeading, labels, theme) {
  const content = theme.pageTitle(sectionHeading);
  spec.tags.map((tag) => {
    const tableContent = [headerRow([labels.method, labels.api])];

    tag.paths.map((path) => {
      tableContent.push([
        {
          text: path.method.toUpperCase(),
          style: ["small", "b"],
          color: theme.methodColor(path.method.toUpperCase()),
        },
        {
          margin: [0, 0, 0, 2],
          stack: [
            { text: path.path, style: ["small"] },
            { ...markdownCell(path.summary), style: ["sub", "gray"] },
          ],
        },
      ]);
    });

    content.push(
      ...keepWithNext([{ text: tag.name, style: ["h6", "b", "primary", "tableMargin"] }], 70),
      { ...markdownCell(tag.description), style: ["p"] },
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ["auto", "*"],
          body: tableContent,
        },
        layout: rowLinesTableLayout,
        style: "tableMargin",
      },
    );
  });

  return content;
}
