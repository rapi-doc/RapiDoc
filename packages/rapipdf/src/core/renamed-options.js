/*
 * The names options had before RapiPdf 4. An old name is an error here and a warning in the element, never
 * a setting that silently does nothing.
 */
const RENAMED = {
  pdfTitle: "coverTitle",
  pdfFooterText: "footer",
  pdfPrimaryColor: "primaryColor",
  pdfAlternateColor: "alternateColor",
  pdfSchemaStyle: "schemaStyle",
  pdfSortTags: "sortTags",
  includeExample: "includeExamples",
  localize: "labels",
};

/** Throws for an option by its old name, or with a value that has a new one. */
export function rejectOldOptions(options) {
  for (const [old, name] of Object.entries(RENAMED)) {
    if (options[old] !== undefined) throw new Error(`The option ${old} is now ${name}`);
  }
  if (options.schemaStyle === "object") throw new Error('schemaStyle "object" is now "tree"');
}
