// RapiFlow against other tools that validate and run Arazzo, on the /rapi-flow/ page
// (components/ComparisonTable.astro): a short version of flow.rapidocui.com/docs/compare/, which has
// every row. In "Validating and running", the other tools' cells are the answers of UseArazzo's
// comparison (`sources`) on `checked`, not tests made here. "In the browser" is the docs page's "What
// only RapiFlow does": the other three are command-line tools and libraries with no page to draw or run
// in. RapiFlow's column is ours. Change this file and sites/rapi-flow/docs/compare.mdx together.

import type { Comparison } from './comparison-types';

const source = [{ label: "UseArazzo's comparison", url: 'https://usearazzo.com/compare/' }];

export const rapiFlowComparison: Comparison = {
  ours: 'rapiflow',
  caption: 'RapiFlow compared with UseArazzo, Redocly CLI and Jentic',
  checked: '2026-12-15',
  sourceNote:
    "Validating and running: other tools as described in UseArazzo's comparison, not tested here,",
  legend: { yes: 'Yes', partial: 'Some of it', no: 'No' },
  products: [
    { key: 'rapiflow', name: 'RapiFlow', sub: 'MIT · open source' },
    { key: 'usearazzo', name: 'UseArazzo' },
    { key: 'redocly', name: 'Redocly CLI' },
    { key: 'jentic', name: 'Jentic' },
  ],
  groups: [
    {
      title: 'In the browser',
      rows: [
        {
          feature: 'Draws the workflow',
          cells: {
            rapiflow: { verdict: 'yes', text: 'Steps, branches and retries' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'no' },
            jentic: { verdict: 'no' },
          },
        },
        {
          feature: 'Runs it from the docs',
          cells: {
            rapiflow: { verdict: 'yes', text: 'With every request and response' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'no' },
            jentic: { verdict: 'no' },
          },
        },
        {
          feature: 'Runs it against a mock in the page',
          cells: {
            rapiflow: { verdict: 'yes', text: 'No server needed' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'no' },
            jentic: { verdict: 'no' },
          },
        },
        {
          feature: 'Workflow and API reference side by side',
          cells: {
            rapiflow: { verdict: 'yes', text: 'A step opens its operation' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'no' },
            jentic: { verdict: 'no' },
          },
        },
      ],
    },
    {
      title: 'Validating and running',
      rows: [
        {
          feature: 'Validates Arazzo 1.0 and 1.1',
          cells: {
            rapiflow: { verdict: 'yes' },
            usearazzo: { verdict: 'yes' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'partial', text: '1.0 only' },
          },
        },
        {
          feature: 'Runs workflows in CI',
          cells: {
            rapiflow: { verdict: 'yes' },
            usearazzo: { verdict: 'yes' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'yes' },
          },
        },
        {
          feature: 'Checks responses against the OpenAPI spec',
          cells: {
            rapiflow: { verdict: 'yes', text: 'Status, content type and schema' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'no' },
          },
        },
        {
          feature: 'Catches a mistyped step name or operationId',
          cells: {
            rapiflow: { verdict: 'yes', text: 'With line and a suggestion' },
            usearazzo: { verdict: 'no' },
            redocly: { verdict: 'yes' },
            jentic: { verdict: 'no' },
          },
        },
        {
          feature: 'Custom validation rules',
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
