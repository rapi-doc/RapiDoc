/**
 * TypeScript type definitions for `rapipdf/node`.
 */

/** The labels printed in the PDF. Any of them can be replaced. */
export type Labels = Record<string, string>;

/** The design of the PDF. */
export type PdfTheme = "plain" | "modern" | "classic";

/** A logo that `loadLogo` has read. */
export interface PdfLogo {
  svg?: string;
  image?: string;
  width: number;
  height: number;
}

/** What goes into the PDF and how it looks. Every option has a default (`DEFAULT_OPTIONS`). */
export interface PdfOptions {
  /** The design (default: "modern"). */
  theme?: PdfTheme;
  /** A logo for the cover page, from `loadLogo`. */
  logo?: PdfLogo | null;
  /** Sort the tags by name (default: true). */
  sortTags?: boolean;
  /** The brand color: the cover's shapes in "modern" (default: #1f2430), headings in "plain", tabs and lines in "classic". As #rrggbb; "plain" also takes a color's name. */
  primaryColor?: string;
  /** Color of section labels, and of table headers in plain and classic (default: #d9600a in modern; in modern and classic, the primary color when set). Links have it too. */
  alternateColor?: string;
  /** Title on the cover page (default: the label `apiReference`, "API Reference"). */
  coverTitle?: string;
  /** Schemas as an indented tree or as a table (default: "tree"). */
  schemaStyle?: "tree" | "table";
  /** Operations in the table of contents by method and path, or by summary (default: "path"). */
  tocStyle?: "path" | "summary";
  /** Text at the bottom left of every page but the cover (default: the API's title and version). */
  footer?: string;
  /** The cover, and the page after it with the API's description, servers, contact and license (default: true). */
  includeInfo?: boolean;
  /** Table of contents (default: true). */
  includeToc?: boolean;
  /** Security schemes section (default: true). */
  includeSecurity?: boolean;
  /** Request and response examples (default: false). */
  includeExamples?: boolean;
  /** The operations, with parameters, request bodies and responses (default: true). */
  includeApiDetails?: boolean;
  /** A closing list of every operation, by tag (default: false). */
  includeApiList?: boolean;
  /** The language of the labels: "en" (default), "de", "fr", "es", "pt" or "ru". The spec's own text stays as it is. */
  language?: string;
  /** Labels to replace, over those of `language`. */
  labels?: Labels;
}

export interface FontOptions {
  /** A TrueType/OpenType file used in place of Roboto (and of the modern theme's Montserrat), for text Roboto has no glyphs for. */
  font?: string;
  /** A TrueType/OpenType file used in place of Roboto Mono. */
  monoFont?: string;
}

/** A pdfmake document definition. */
export type DocDefinition = Record<string, unknown>;

export declare const DEFAULT_OPTIONS: Required<PdfOptions>;
/** The labels in English. */
export declare const DEFAULT_LABELS: Labels;
/** The values of `language`. */
export declare const LANGUAGES: string[];
/** The values of `theme`. */
export declare const THEME_NAMES: PdfTheme[];

/**
 * A spec as a PDF. `spec` is a file path, an http(s) URL, the text of a spec (JSON or YAML) or a
 * spec object. Rejects when the spec can't be loaded.
 */
export declare function generatePdf(
  spec: string | object,
  options?: Omit<PdfOptions, "logo"> &
    FontOptions & {
      /** A logo for the cover page: a file path, a URL, the bytes of a file, or a loaded logo. */
      logo?: string | Uint8Array | PdfLogo | null;
    },
): Promise<Buffer>;

/**
 * Loads a logo for the cover: SVG, PNG or JPEG, from a file path, an http(s) or data: URL, or bytes.
 * Rejects when it can't be loaded or has no size.
 */
export declare function loadLogo(logo: string | Uint8Array | PdfLogo): Promise<PdfLogo>;

/** Loads a spec and resolves every $ref (Swagger 2.0 is converted to OpenAPI 3). */
export declare function loadSpecFile(spec: string | object): Promise<Record<string, unknown>>;

/** The pdfmake document definition for a resolved spec. Pure: no file or network access. */
export declare function buildDocDefinition(
  spec: Record<string, unknown>,
  options?: PdfOptions,
): DocDefinition;

/** Renders a document definition to a PDF. */
export declare function renderPdf(
  docDefinition: DocDefinition,
  options?: FontOptions,
): Promise<Buffer>;
