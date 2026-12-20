// RapiMock against other mock servers, on the /rapi-mock/ page (components/ComparisonTable.astro).
// Every cell about another product was checked against its own documentation on `checked`; the pages
// are in `sources`. Where a product's docs say nothing either way, the cell is "no" with the text
// "Not documented". WireMock is the open-source WireMock; WireMock Cloud is named in the cells.

import type { Comparison } from './comparison-types';

const MOCK_DOCS = 'https://mock.rapidocui.com/docs';

export const rapiMockComparison: Comparison = {
  ours: 'rapimock',
  caption: 'RapiMock compared with Prism, WireMock, Mockoon, Postman mock servers and Microcks',
  checked: '2026-11-23',
  products: [
    { key: 'rapimock', name: 'RapiMock' },
    { key: 'prism', name: 'Prism' },
    { key: 'wiremock', name: 'WireMock' },
    { key: 'mockoon', name: 'Mockoon' },
    { key: 'postman', name: 'Postman mocks' },
    { key: 'microcks', name: 'Microcks' },
  ],
  groups: [
    {
      title: 'From the spec',
      rows: [
        {
          feature: 'Mock straight from the spec',
          cells: {
            rapimock: { verdict: 'yes', text: 'OpenAPI 3.0, 3.1 and 3.2', href: `${MOCK_DOCS}/getting-started/quickstart/` },
            prism: { verdict: 'yes', text: 'OpenAPI 2.0, 3.0 and 3.1' },
            wiremock: { verdict: 'paid', text: 'In WireMock Cloud' },
            mockoon: { verdict: 'partial', text: 'Imported, partly mapped' },
            postman: { verdict: 'partial', text: 'Via a collection' },
            microcks: { verdict: 'yes', text: 'Examples needed' },
          },
        },
        {
          feature: 'Data from the schemas',
          cells: {
            rapimock: { verdict: 'yes', text: 'Generated per field' },
            prism: { verdict: 'yes', text: 'Dynamic mode' },
            wiremock: { verdict: 'partial', text: 'Faker templates by hand' },
            mockoon: { verdict: 'partial', text: 'Once, at import' },
            postman: { verdict: 'partial', text: 'Faker variables by hand' },
            microcks: { verdict: 'partial', text: 'Templates by hand' },
          },
        },
        {
          feature: 'Request validation',
          cells: {
            rapimock: { verdict: 'yes', text: 'Parameters and bodies' },
            prism: { verdict: 'yes', text: 'Parameters and bodies' },
            wiremock: { verdict: 'paid', text: 'In WireMock Cloud' },
            mockoon: { verdict: 'no' },
            postman: { verdict: 'no' },
            microcks: { verdict: 'partial', text: 'Parameters only' },
          },
        },
        {
          feature: 'Tokens and OAuth scopes',
          cells: {
            rapimock: {
              verdict: 'yes',
              text: 'JWTs verified, scopes checked',
              href: `${MOCK_DOCS}/responses/tokens-and-scopes/`,
            },
            prism: { verdict: 'partial', text: 'Missing credentials only' },
            wiremock: { verdict: 'partial', text: 'Header rules by hand' },
            mockoon: { verdict: 'partial', text: 'Header rules by hand' },
            postman: { verdict: 'no' },
            microcks: { verdict: 'partial', text: 'Header pattern only' },
          },
        },
      ],
    },
    {
      title: 'State and tests',
      rows: [
        {
          feature: 'State between requests',
          cells: {
            rapimock: { verdict: 'yes', text: 'Worked out from the spec', href: `${MOCK_DOCS}/state/overview/` },
            prism: { verdict: 'no', text: 'On its roadmap' },
            wiremock: { verdict: 'partial', text: 'An extension' },
            mockoon: { verdict: 'yes', text: 'CRUD routes you set up' },
            postman: { verdict: 'partial', text: 'Handlers you write' },
            microcks: { verdict: 'partial', text: 'Scripts you write' },
          },
        },
        {
          feature: 'Separate data per test',
          cells: {
            rapimock: { verdict: 'yes', text: 'X-Mock-Session header', href: `${MOCK_DOCS}/state/sessions/` },
            prism: { verdict: 'no' },
            wiremock: { verdict: 'no' },
            mockoon: { verdict: 'no' },
            postman: { verdict: 'no' },
            microcks: { verdict: 'no' },
          },
        },
        {
          feature: 'Control API',
          cells: {
            rapimock: { verdict: 'yes', text: 'Under /__mock', href: `${MOCK_DOCS}/reference/control-api/` },
            prism: { verdict: 'no' },
            wiremock: { verdict: 'yes', text: 'Admin API' },
            mockoon: { verdict: 'yes', text: 'Admin API' },
            postman: { verdict: 'no' },
            microcks: { verdict: 'partial', text: 'No state reset' },
          },
        },
        {
          feature: 'A UI to look inside',
          cells: {
            rapimock: { verdict: 'yes', text: 'Mock UI in the browser', href: `${MOCK_DOCS}/mock-ui/tour/` },
            prism: { verdict: 'no' },
            wiremock: { verdict: 'paid', text: 'In WireMock Cloud' },
            mockoon: { verdict: 'partial', text: 'Desktop app logs' },
            postman: { verdict: 'yes', text: 'Logs and state' },
            microcks: { verdict: 'yes', text: 'Web console' },
          },
        },
        {
          feature: 'Latency and faults',
          cells: {
            rapimock: { verdict: 'partial', text: 'Delays and errors' },
            prism: { verdict: 'no' },
            wiremock: { verdict: 'yes', text: 'Delays and faults' },
            mockoon: { verdict: 'partial', text: 'Latency' },
            postman: { verdict: 'yes', text: 'Delays, errors, chaos' },
            microcks: { verdict: 'partial', text: 'Delays' },
          },
        },
      ],
    },
    {
      title: 'Beyond the spec',
      rows: [
        {
          feature: 'Record or proxy a real API',
          cells: {
            rapimock: { verdict: 'no' },
            prism: { verdict: 'partial', text: 'Proxy, no recording' },
            wiremock: { verdict: 'yes', text: 'Proxy, record and play back' },
            mockoon: { verdict: 'yes', text: 'Proxy and recording' },
            postman: { verdict: 'no' },
            microcks: { verdict: 'partial', text: 'Proxy; HAR import' },
          },
        },
        {
          feature: 'GraphQL, gRPC or AsyncAPI',
          cells: {
            rapimock: { verdict: 'no' },
            prism: { verdict: 'no' },
            wiremock: { verdict: 'partial', text: 'GraphQL, gRPC extensions' },
            mockoon: { verdict: 'no' },
            postman: { verdict: 'partial', text: 'gRPC' },
            microcks: { verdict: 'yes', text: 'All three' },
          },
        },
        {
          feature: 'MCP for AI agents',
          cells: {
            rapimock: { verdict: 'partial', text: 'Via rapidoc mcp serve' },
            prism: { verdict: 'no' },
            wiremock: { verdict: 'paid', text: 'WireMock Cloud Enterprise' },
            mockoon: { verdict: 'partial', text: 'Start and stop only' },
            postman: { verdict: 'no' },
            microcks: { verdict: 'yes', text: 'Mocks as MCP tools' },
          },
        },
      ],
    },
    {
      title: 'License and hosting',
      rows: [
        {
          feature: 'License',
          cells: {
            rapimock: { verdict: 'yes', text: 'MIT' },
            prism: { verdict: 'yes', text: 'Apache 2.0' },
            wiremock: { verdict: 'partial', text: 'Apache 2.0' },
            mockoon: { verdict: 'partial', text: 'MIT' },
            postman: { verdict: 'paid', text: 'Proprietary' },
            microcks: { verdict: 'yes', text: 'Apache 2.0' },
          },
        },
        {
          feature: 'Hosted URL a team shares',
          cells: {
            rapimock: { verdict: 'no', text: 'Your own server' },
            prism: { verdict: 'paid', text: 'Stoplight platform' },
            wiremock: { verdict: 'paid', text: 'WireMock Cloud' },
            mockoon: { verdict: 'paid', text: 'Enterprise' },
            postman: { verdict: 'yes' },
            microcks: { verdict: 'no', text: 'Self-hosted' },
          },
        },
      ],
    },
  ],
  sources: {
    prism: [
      { label: 'README and roadmap', url: 'https://github.com/stoplightio/prism' },
      { label: 'Mocking', url: 'https://github.com/stoplightio/prism/blob/master/docs/guides/01-mocking.md' },
      { label: 'Request validation', url: 'https://github.com/stoplightio/prism/blob/master/docs/guides/02-request-validation.md' },
      { label: 'Validation proxy', url: 'https://github.com/stoplightio/prism/blob/master/docs/guides/03-validation-proxy.md' },
      { label: 'Stoplight pricing', url: 'https://stoplight.io/pricing' },
    ],
    wiremock: [
      { label: 'WireMock Cloud vs. open source', url: 'https://wiremock.org/docs/wiremock-cloud/' },
      { label: 'Stateful behaviour', url: 'https://wiremock.org/docs/stateful-behaviour/' },
      { label: 'Simulating faults', url: 'https://wiremock.org/docs/simulating-faults/' },
      { label: 'Admin API', url: 'https://wiremock.org/docs/standalone/admin-api-reference/' },
      { label: 'Record and playback', url: 'https://wiremock.org/docs/record-playback/' },
      { label: 'AI', url: 'https://wiremock.org/docs/solutions/ai/' },
      { label: 'Pricing', url: 'https://www.wiremock.io/pricing' },
    ],
    mockoon: [
      { label: 'OpenAPI compatibility', url: 'https://mockoon.com/docs/latest/openapi/openapi-specification-compatibility/' },
      { label: 'CRUD routes', url: 'https://mockoon.com/docs/latest/api-endpoints/crud-routes/' },
      { label: 'Admin API', url: 'https://mockoon.com/docs/latest/admin-api/overview/' },
      { label: 'Recording', url: 'https://mockoon.com/docs/latest/logging-and-recording/auto-mocking-and-recording/' },
      { label: 'CLI and MCP command', url: 'https://github.com/mockoon/mockoon/blob/main/packages/cli/README.md' },
      { label: 'Pricing', url: 'https://mockoon.com/pricing/' },
    ],
    postman: [
      { label: 'Mock servers', url: 'https://learning.postman.com/docs/design-apis/mock-apis/overview/' },
      { label: 'Matching algorithm', url: 'https://learning.postman.com/docs/design-apis/mock-apis/mock-servers/matching-algorithm' },
      { label: 'JavaScript mocks', url: 'https://learning.postman.com/docs/design-apis/mock-apis/mocks/overview' },
      { label: 'Scenarios and behaviors', url: 'https://learning.postman.com/docs/design-apis/mock-apis/mocks/scenarios-and-behaviors' },
      { label: 'Pricing', url: 'https://www.postman.com/pricing/' },
    ],
    microcks: [
      { label: 'OpenAPI conventions', url: 'https://microcks.io/documentation/references/artifacts/openapi-conventions/' },
      { label: 'Mock constraints', url: 'https://microcks.io/documentation/guides/usage/mocks-constraints/' },
      { label: 'Stateful mocks', url: 'https://microcks.io/documentation/guides/usage/stateful-mocks/' },
      { label: 'Dispatching', url: 'https://microcks.io/documentation/explanations/dispatching/' },
      { label: 'MCP endpoints', url: 'https://microcks.io/documentation/explanations/mcp-endpoints/' },
    ],
  },
};
