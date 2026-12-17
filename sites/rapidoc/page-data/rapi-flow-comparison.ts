// RapiFlow against other tools that validate and run Arazzo, on the /rapi-flow/ page
// (components/ComparisonTable.astro): a short version of flow.rapidocui.com/docs/compare/, which has
// every row. The other tools' cells are the answers of UseArazzo's comparison (`sources`) on `checked`,
// not tests made here; RapiFlow's column is ours. Change this file and sites/rapi-flow/docs/compare.mdx
// together.

import type { Comparison } from './comparison-types';

const DOCS = 'https://flow.rapidocui.com/docs';
const source = [{ label: "UseArazzo's comparison", url: 'https://usearazzo.com/compare/' }];

export const rapiFlowComparison: Comparison = {
  ours: 'rapiflow',
  caption: 'RapiFlow compared with UseArazzo, Redocly CLI and Jentic',
  checked: '2026-12-15',
  sourceNote: "Other tools as described in UseArazzo's comparison, not tested here,",
  legend: { yes: 'Yes', partial: 'Some of it', no: 'No' },
  products: [
    { key: 'rapiflow', name: 'RapiFlow', sub: 'MIT · open source' },
    { key: 'usearazzo', name: 'UseArazzo' },
    { key: 'redocly', name: 'Redocly CLI' },
    { key: 'jentic', name: 'Jentic' },
  ],
  groups: [
    {
      rows: [
        {
          feature: 'Validates Arazzo 1.0 and 1.1',
          detail: 'Schema, expressions and operations',
          cells: {
            rapiflow: { verdict: 'yes', text: 'rapidoc validate', href: `${DOCS}/validating/` },
            usearazzo: { verdict: 'yes' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'partial', text: '1.0 only' },
          },
        },
        {
          feature: 'Runs workflows in CI',
          detail: 'From a terminal, with an exit code',
          cells: {
            rapiflow: { verdict: 'yes', text: 'rapidoc flow run', href: `${DOCS}/ci/` },
            usearazzo: { verdict: 'yes' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'yes' },
          },
        },
        {
          feature: 'Checks responses against the OpenAPI spec',
          detail: 'Beyond the workflow’s own success criteria',
          cells: {
            rapiflow: { verdict: 'yes', text: 'Status, content type and schema' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'no' },
          },
        },
        {
          feature: 'Catches a mistyped step name or operationId',
          detail: 'Before a request is sent',
          cells: {
            rapiflow: { verdict: 'yes', text: 'With file, line and a "did you mean"' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'no' },
          },
        },
        {
          feature: 'Custom validation rules',
          detail: 'Your own checks on an Arazzo file',
          cells: {
            rapiflow: { verdict: 'no' },
            usearazzo: { verdict: 'yes' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'yes' },
          },
        },
      ],
    },
  ],
  sources: { usearazzo: source, redocly: source, jentic: source },
};
