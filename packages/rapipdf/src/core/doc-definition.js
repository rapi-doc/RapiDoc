import { buildSpecModel } from "./spec-model.js";
import { getAboutDef, getApiDef, getApiListDef, getCoverDef, getSecurityDef } from "./sections.js";
import { labelsFor } from "./labels.js";
import { rejectOldOptions } from "./renamed-options.js";
import { createTheme, dressContent, themeStyles } from "./themes/index.js";

const isBlank = (item) => item === "" || item === null || item === undefined;

/**
 * Removes the empty placeholders the sections leave where a part is absent (`condition ? node : ""`)
 * from every list of blocks: a nested array or a `stack`. pdfmake prints each as an empty line.
 * Table cells and the runs of a `text` are left alone.
 */
function withoutBlankBlocks(node) {
  if (Array.isArray(node)) return node.filter((item) => !isBlank(item)).map(withoutBlankBlocks);
  if (node === null || typeof node !== "object") return node;
  if (Array.isArray(node.stack)) node.stack = withoutBlankBlocks(node.stack);
  for (const list of ["ul", "ol", "columns"]) {
    if (Array.isArray(node[list])) node[list] = node[list].map(withoutBlankBlocks);
  }
  if (Array.isArray(node.table?.body)) {
    node.table.body = node.table.body.map((row) =>
      Array.isArray(row)
        ? row.map((cell) => (isBlank(cell) ? cell : withoutBlankBlocks(cell)))
        : row,
    );
  }
  return node;
}

/** The options of buildDocDefinition and their defaults (the element's attributes map onto these). */
export const DEFAULT_OPTIONS = {
  theme: "modern",
  logo: null, // what readLogo returns
  sortTags: true,
  primaryColor: "",
  alternateColor: "",
  coverTitle: "", // the label `apiReference`
  schemaStyle: "tree",
  tocStyle: "path",
  footer: "",
  includeInfo: true,
  includeToc: true,
  includeSecurity: true,
  includeExamples: false,
  includeApiDetails: true,
  includeApiList: false,
  language: "en",
  labels: {}, // over those of the language
};

/**
 * The pdfmake document definition for a spec. Pure: no DOM, network or file access, so it runs the
 * same in the browser and in Node.
 *
 * @param {object} spec a resolved OpenAPI 3 document (what `loadSpec` returns)
 * @param {Partial<typeof DEFAULT_OPTIONS>} [userOptions]
 */
export function buildDocDefinition(spec, userOptions = {}) {
  rejectOldOptions(userOptions);
  const options = {
    ...DEFAULT_OPTIONS,
    ...userOptions,
  };
  const { logo } = options;
  const labels = labelsFor(options.language, options.labels);
  const theme = createTheme(options);
  const parsedSpec = buildSpecModel(spec, options.sortTags, labels.webhooks);

  const pdfStyles = {
    h6: { fontSize: 12, bold: true },
    p: { fontSize: 12 },
    small: { fontSize: 10 },
    sub: { fontSize: 9 },
    right: { alignment: "right" },
    topMarginRegular: { margin: [0, 3, 0, 0] },
    tableMargin: { margin: [0, 5, 0, 15] },
    b: { bold: true },
    gray: { color: "gray" },
    darkGray: { color: "#666666" },
    red: { color: "orangered" },
    blue: { color: "#005b96" },
    // Its letters are wider than Roboto's: beside `sub`, half a point less looks the same size
    mono: { font: "RobotoMono", fontSize: 8.5 },
    code: { font: "RobotoMono", fontSize: 10 },
    monoSub: { font: "RobotoMono", fontSize: 8 },
    ...themeStyles(theme),
  };

  const content = [];
  if (options.includeInfo) content.push(getAboutDef(parsedSpec, labels, theme));
  if (options.includeToc) {
    content.push({
      toc: {
        title: { stack: theme.pageTitle(labels.index) },
        numberStyle: { bold: true, fontSize: 10 },
        style: ["small"],
      },
      pageBreak: "after",
    });
  }
  if (options.includeSecurity) content.push(getSecurityDef(parsedSpec, labels, theme));
  if (options.includeApiDetails) {
    content.push(
      getApiDef(
        parsedSpec,
        "",
        options.schemaStyle,
        options.tocStyle,
        labels,
        options.includeExamples,
        options.includeApiList,
        options.includeSecurity,
        theme,
      ),
    );
  }
  if (options.includeApiList) {
    content.push(getApiListDef(parsedSpec, labels.apiList, labels, theme));
  }

  const { title = "", version = "" } = parsedSpec.info ?? {};
  const footerText = options.footer || `${title}  ${version}`.trim();
  const isCover = (page) => options.includeInfo && page === 1;
  const cover = options.includeInfo
    ? getCoverDef(parsedSpec, options.coverTitle, labels, theme, logo)
    : [];
  return {
    pageMargins: [40, 46, 40, 50],
    background: (page) => (isCover(page) && theme.coverBackground?.()) || null,
    footer: (page, pages) => (isCover(page) ? null : theme.footer(footerText, page, pages)),
    content: [...cover, ...dressContent(withoutBlankBlocks(content), theme)],
    styles: pdfStyles,
  };
}
