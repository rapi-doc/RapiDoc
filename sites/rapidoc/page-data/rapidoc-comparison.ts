// RapiDoc (and the family around it) against Redocly, Scalar and Swagger, on the /rapidoc/ page
// (components/ComparisonTable.astro). Every cell about another product was checked against its own
// documentation or pricing page on `checked`; the pages are in `sources`.

import type { Comparison } from './comparison-types';
import { rapidocBuildInfo } from './rapidoc-build-info';

export const rapidocComparison: Comparison = {
  ours: 'rapidoc',
  caption: 'RapiDoc compared with Redocly, Scalar and Swagger',
  checked: '2026-11-23',
  legend: {
    yes: 'Included, open source',
    partial: 'Limited, the rest is commercial',
  },
  products: [
    { key: 'rapidoc', name: 'RapiDoc' },
    { key: 'redocly', name: 'Redocly' },
    { key: 'scalar', name: 'Scalar' },
    { key: 'swagger', name: 'Swagger' },
  ],
  groups: [
    {
      title: 'API reference',
      rows: [
        {
          feature: 'How you add it',
          detail: 'What goes into your page',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'One web component',
              note: `One web component; <rapi-doc> in any framework or plain HTML, ${rapidocBuildInfo.bundle.gzip.formatted} gzipped, no dependencies`,
            },
            redocly: { verdict: 'yes', text: 'React or script', note: 'React app or standalone script' },
            scalar: { verdict: 'yes', text: 'Script or packages', note: 'Script tag or framework packages' },
            swagger: { verdict: 'yes', text: 'Bundle or React', note: 'Standalone bundle or React component' },
          },
        },
        {
          feature: 'Try it console',
          detail: 'Call the API from the docs',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'With OAuth and PKCE',
              href: '/docs/rapidoc/authentication/oauth/',
              note: 'With OAuth 2.0, PKCE and API keys',
            },
            redocly: { verdict: 'paid', note: 'Replay, on paid plans; Not in open-source Redoc' },
            scalar: { verdict: 'yes', note: 'Included (API client)' },
            swagger: { verdict: 'yes', note: 'Included (Try it out)' },
          },
        },
        {
          feature: 'Layouts',
          detail: 'One reference, several audiences',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Four render styles',
              href: '/docs/rapidoc/performance/render-modes/',
              note: 'Four render styles; Read, view, focused and tag, plus <rapi-doc-mini> for one operation',
            },
            redocly: { verdict: 'yes', text: 'Three panels', note: 'Three-panel layout' },
            scalar: { verdict: 'yes', text: 'Modern and classic', note: 'Modern and classic layouts' },
            swagger: { verdict: 'yes', text: 'One collapsible list' },
          },
        },
      ],
    },
    {
      title: 'Mocking & workflows',
      rows: [
        {
          feature: 'Mock server',
          detail: 'Responses before the backend exists',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Browser and standalone',
              href: '/rapi-mock/',
              note: 'In the browser and standalone; RapiMock: examples, generated data, request validation, OAuth scope checks',
            },
            redocly: { verdict: 'paid', note: 'On every paid plan' },
            scalar: { verdict: 'yes', note: 'Open-source mock server' },
            swagger: { verdict: 'paid', note: 'Swagger Studio (commercial)' },
          },
        },
        {
          feature: 'Arazzo workflows',
          detail: 'Multi-step API journeys',
          cells: {
            rapidoc: { verdict: 'yes', note: 'RapiFlow; A diagram next to the reference, run step by step in the page, and tested in CI', href: '/rapi-flow/' },
            redocly: { verdict: 'yes', note: 'Respect, in Redocly CLI; Runs and lints them' },
            scalar: { verdict: 'no' },
            swagger: { verdict: 'no' },
          },
        },
        {
          feature: 'Workflow tests in CI',
          detail: 'Arazzo files run as API tests',
          cells: {
            rapidoc: { verdict: 'yes', note: 'rapidoc flow run; Responses checked against the spec; CTRF, JUnit, HAR and HTML reports; a stateful mock built in', href: 'https://flow.rapidocui.com/docs/ci/' },
            redocly: { verdict: 'yes', note: 'Respect; In Redocly CLI' },
            scalar: { verdict: 'no' },
            swagger: { verdict: 'no' },
          },
        },
        {
          feature: 'Arazzo validation',
          detail: 'Mistakes found before a request is sent',
          cells: {
            rapidoc: { verdict: 'yes', note: 'rapidoc validate; Arazzo 1.0 and 1.1: schema, expressions, operations, with line and column', href: 'https://flow.rapidocui.com/docs/validating/' },
            redocly: { verdict: 'yes', note: 'Redocly CLI lint' },
            scalar: { verdict: 'no' },
            swagger: { verdict: 'no' },
          },
        },
      ],
    },
    {
      title: 'Developer portal',
      rows: [
        {
          feature: 'Docs-as-code portal',
          detail: 'Guides, references and a catalog',
          cells: {
            rapidoc: { verdict: 'yes', note: 'RapiDoc Portal; Markdown, Markdoc and MDX guides, API catalog, versions, search', href: 'https://portal.rapidocui.com/' },
            redocly: { verdict: 'paid', note: 'Redocly platform; From $249 a month' },
            scalar: { verdict: 'paid', note: 'Scalar Docs; Guides and custom domains from Pro' },
            swagger: { verdict: 'paid', note: 'Swagger Portal; A separate paid product' },
          },
        },
        {
          feature: 'Single sign-on (SSO) and access rules',
          detail: 'Private APIs and partner docs',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Any OpenID Connect provider',
              href: 'https://portal.rapidocui.com/docs/access/overview/',
              note: 'SSO with any OpenID Connect provider; Okta, Entra ID, Google, Keycloak; per-page access rules, served by rapidoc serve on your servers',
            },
            redocly: { verdict: 'paid', text: 'Scale plan', note: 'SSO and RBAC from the Scale plan' },
            scalar: { verdict: 'paid', text: 'Business and Enterprise', note: 'SSO on Business and Enterprise' },
            swagger: { verdict: 'paid', text: 'Enterprise', note: 'SAML SSO on Enterprise; In Swagger Studio' },
          },
        },
        {
          feature: 'AI agents (MCP)',
          detail: 'Your API as tools for agents',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Export and hosting',
              href: '/docs/mcp/',
              note: 'MCP export and hosting; Export a server from the browser, or host the tools at /mcp behind sign-in; llms.txt',
            },
            redocly: { verdict: 'paid', note: 'MCP server and llms.txt on paid plans' },
            scalar: { verdict: 'paid', text: 'Hosted', note: 'Hosted MCP servers; From the Pro plan' },
            swagger: { verdict: 'paid', note: 'MCP server for Swagger Studio; And MCP server generation from an API' },
          },
        },
        {
          feature: 'Command line',
          detail: 'Checks in CI and local preview',
          cells: {
            rapidoc: { verdict: 'yes', note: 'rapidoc CLI; validate, lint, bundle, mock, workflow tests, and migrate from Redocly or Zudoku', href: '/docs/cli/' },
            redocly: { verdict: 'yes', note: 'Redocly CLI; lint, bundle, Respect' },
            scalar: { verdict: 'yes', note: 'Scalar CLI' },
            swagger: { verdict: 'paid', note: 'SwaggerHub CLI; Publishes APIs to Swagger Studio from CI' },
          },
        },
      ],
    },
    {
      title: 'License and hosting',
      rows: [
        {
          feature: 'License',
          detail: 'What you may do with it',
          cells: {
            rapidoc: { verdict: 'yes', text: 'MIT, every package', note: 'MIT, every package; No paid tier' },
            redocly: { verdict: 'partial', text: 'Redoc and CLI only', note: 'Only Redoc and the CLI are MIT; Everything else is commercial' },
            scalar: { verdict: 'partial', text: 'Core only', note: 'Only the core is MIT; Docs and MCP are on hosted plans' },
            swagger: {
              verdict: 'partial',
              text: 'Open-source tools only',
              note: 'Only Swagger UI, Editor and Codegen are Apache 2.0; Swagger Studio and Portal are commercial',
            },
          },
        },
        {
          feature: 'Self-hosted',
          detail: 'Your servers, no third party',
          cells: {
            rapidoc: { verdict: 'yes', text: 'Everything', note: 'Everything; Static files, or rapidoc serve with sign-in; no telemetry' },
            redocly: { verdict: 'partial', text: 'Basic Redoc', note: 'Limited to basic Redoc; The platform is hosted only' },
            scalar: { verdict: 'partial', text: 'Reference and mock', note: 'Limited to the reference, client and mock; Scalar Docs is hosted' },
            swagger: {
              verdict: 'partial',
              text: 'Open-source tools',
              note: 'Limited to the open-source tools; Swagger Studio self-managed on a paid plan',
            },
          },
        },
      ],
    },
  ],
  sources: {
    redocly: [
      { label: 'Pricing', url: 'https://redocly.com/pricing' },
      { label: 'Redoc', url: 'https://github.com/Redocly/redoc' },
      { label: 'Redocly CLI', url: 'https://github.com/Redocly/redocly-cli' },
      { label: 'Mock server', url: 'https://redocly.com/docs/realm/config/mock-server' },
      { label: 'MCP server', url: 'https://redocly.com/docs/realm/customization/mcp-server' },
    ],
    scalar: [
      { label: 'Pricing', url: 'https://scalar.com/pricing' },
      { label: 'Scalar on GitHub', url: 'https://github.com/scalar/scalar' },
      { label: 'API reference configuration', url: 'https://scalar.com/scalar/scalar-api-references/configuration' },
      { label: 'Mock server', url: 'https://scalar.com/products/mock-server/getting-started' },
      { label: 'MCP servers', url: 'https://scalar.com/products/agent/mcp' },
    ],
    swagger: [
      { label: 'Swagger UI', url: 'https://github.com/swagger-api/swagger-ui' },
      { label: 'Swagger Editor', url: 'https://github.com/swagger-api/swagger-editor' },
      { label: 'Swagger Studio', url: 'https://swagger.io/tools/swaggerhub/' },
      { label: 'Self-managed', url: 'https://swagger.io/tools/swaggerhub/enterprise' },
      { label: 'Swagger MCP server', url: 'https://support.smartbear.com/swaggerhub/docs/en/integrations/smartbear-mcp-server.html' },
      { label: 'SwaggerHub CLI', url: 'https://github.com/SmartBear/swaggerhub-cli' },
    ],
  },
};
