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
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'One web component',
            },
            redocly: { verdict: 'yes', text: 'React or script' },
            scalar: { verdict: 'yes', text: 'Script or packages' },
            swagger: { verdict: 'yes', text: 'Bundle or React' },
          },
        },
        {
          feature: 'Try it console',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'With OAuth and PKCE',
              href: '/docs/rapidoc/authentication/oauth/',
            },
            redocly: { verdict: 'paid', text: 'Replay' },
            scalar: { verdict: 'yes' },
            swagger: { verdict: 'yes' },
          },
        },
        {
          feature: 'Layouts',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Three render styles',
              href: '/docs/rapidoc/performance/render-modes/',
            },
            redocly: { verdict: 'yes', text: 'Three panels' },
            scalar: { verdict: 'yes', text: 'Modern and classic' },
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
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Browser and standalone',
              href: '/rapi-mock/',
            },
            redocly: { verdict: 'paid' },
            scalar: { verdict: 'yes' },
            swagger: { verdict: 'paid', text: 'Swagger Studio' },
          },
        },
        {
          feature: 'Arazzo workflows',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'RapiFlow',
              href: '/rapi-flow/',
            },
            redocly: { verdict: 'yes', text: 'Respect CLI' },
            scalar: { verdict: 'no' },
            swagger: { verdict: 'no' },
          },
        },
        {
          feature: 'Workflow tests in CI',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'rapidoc flow run',
              href: 'https://flow.rapidocui.com/docs/ci/',
            },
            redocly: { verdict: 'yes', text: 'Respect' },
            scalar: { verdict: 'no' },
            swagger: { verdict: 'no' },
          },
        },
        {
          feature: 'Arazzo validation',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'rapidoc validate',
              href: 'https://flow.rapidocui.com/docs/validating/',
            },
            redocly: { verdict: 'yes', text: 'Redocly CLI lint' },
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
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'RapiDoc Portal',
              href: 'https://portal.rapidocui.com/',
            },
            redocly: { verdict: 'paid', text: 'Redocly platform' },
            scalar: { verdict: 'paid', text: 'Scalar Docs' },
            swagger: { verdict: 'paid', text: 'Swagger Portal' },
          },
        },
        {
          feature: 'Single sign-on (SSO) and access rules',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Any OpenID Connect provider',
              href: 'https://portal.rapidocui.com/docs/access/overview/',
            },
            redocly: { verdict: 'paid', text: 'Scale plan' },
            scalar: { verdict: 'paid', text: 'Business and Enterprise' },
            swagger: { verdict: 'paid', text: 'Enterprise' },
          },
        },
        {
          feature: 'AI agents (MCP)',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'Export and hosting',
              href: '/docs/mcp/',
            },
            redocly: { verdict: 'paid' },
            scalar: { verdict: 'paid', text: 'Hosted' },
            swagger: { verdict: 'paid', text: 'Swagger Studio' },
          },
        },
        {
          feature: 'Command line',
          cells: {
            rapidoc: {
              verdict: 'yes',
              text: 'rapidoc CLI',
              href: '/docs/cli/',
            },
            redocly: { verdict: 'yes', text: 'Redocly CLI' },
            scalar: { verdict: 'yes', text: 'Scalar CLI' },
            swagger: { verdict: 'paid', text: 'SwaggerHub CLI' },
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
            rapidoc: { verdict: 'yes', text: 'MIT, every package' },
            redocly: { verdict: 'partial', text: 'Redoc and CLI only' },
            scalar: { verdict: 'partial', text: 'Core only' },
            swagger: {
              verdict: 'partial',
              text: 'Open-source tools only',
            },
          },
        },
        {
          feature: 'Self-hosted',
          cells: {
            rapidoc: { verdict: 'yes', text: 'Everything' },
            redocly: { verdict: 'partial', text: 'Basic Redoc' },
            scalar: { verdict: 'partial', text: 'Reference and mock' },
            swagger: {
              verdict: 'partial',
              text: 'Open-source tools',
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
