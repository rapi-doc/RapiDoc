// The shape of a product comparison (components/ComparisonTable.astro). One data file per product:
// page-data/rapidoc-comparison.ts, page-data/rapi-mock-comparison.ts, page-data/rapi-flow-comparison.ts.
// Every cell about another product is checked against the pages listed in `sources` (that product's own
// documentation; for RapiFlow, a published third-party comparison), and `checked` says when.

/**
 * yes: included (and open source, for ours). partial: part of it, by hand, or only a basic part free.
 * paid: needs the vendor's paid or hosted plan. no: not offered.
 */
export type Verdict = 'yes' | 'partial' | 'paid' | 'no';

export interface Cell {
  verdict: Verdict;
  /** A few words under the mark: what it is, or the limit. Leave it out where it would only say what
   * the mark says (Included, Not offered, a paid plan) */
  text?: string;
  /** The full words, for the Markdown copy only (docs/compare.md, read by llms.txt and search): the
   * table shows `text`, kept short */
  note?: string;
  /** Makes `text` a link (used in our column, to the docs) */
  href?: string;
}

export interface ComparisonProduct {
  key: string;
  name: string;
  /** Under our product's name in the header, e.g. "MIT · open source" (where no row says it) */
  sub?: string;
}

export interface ComparisonRow {
  feature: string;
  /** What the feature means, for the Markdown copy only */
  detail?: string;
  /** By product key; every product has a cell */
  cells: Record<string, Cell>;
}

export interface Comparison {
  /** The key of our product: its column comes first and is marked */
  ours: string;
  /** For screen readers, and the table's description */
  caption: string;
  products: ComparisonProduct[];
  /** Rows in groups; a group's title is a heading row */
  groups: { title?: string; rows: ComparisonRow[] }[];
  /** The legend's wording, where a comparison needs its own */
  legend?: Partial<Record<Verdict, string>>;
  /** The day the other products' docs were checked, as YYYY-MM-DD */
  checked: string;
  /** Where the other products' cells come from, when not their own documentation; the date follows it */
  sourceNote?: string;
  /** The pages each verdict was checked against, by product key */
  sources: Record<string, { label: string; url: string }[]>;
}
