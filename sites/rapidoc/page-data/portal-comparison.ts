// RapiDoc Portal against other developer portals, on the /portal/ page (components/ComparisonTable.astro).
// Every cell about another product was checked against its own documentation or pricing page on
// `checked`; the pages are in `sources`. Where a product's docs say nothing either way, the cell is "no"
// with the text "Not documented". A hosted product's feature on its free plan is "yes"; one that needs
// a paid plan is "paid", with the plan. Docusaurus is Docusaurus with the community
// docusaurus-openapi-docs plugin, the usual way to put an API reference in it.

import type { Comparison } from './comparison-types';

const PORTAL_DOCS = 'https://portal.rapidocui.com/docs';

export const portalComparison: Comparison = {
  ours: 'portal',
  caption: 'RapiDoc Portal compared with Mintlify, ReadMe, Redocly, Zudoku and Docusaurus',
  checked: '2026-11-23',
  legend: {
    yes: 'Included, free',
  },
  products: [
    { key: 'portal', name: 'RapiDoc Portal' },
    { key: 'mintlify', name: 'Mintlify' },
    { key: 'readme', name: 'ReadMe' },
    { key: 'redocly', name: 'Redocly' },
    { key: 'zudoku', name: 'Zudoku' },
    { key: 'docusaurus', name: 'Docusaurus' },
  ],
  groups: [
    {
      title: 'Docs and API reference',
      rows: [
        {
          feature: 'Guides as code',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Markdown, Markdoc and MDX',
              href: `${PORTAL_DOCS}/writing/markdown/`,
            },
            mintlify: { verdict: 'yes', text: 'MDX from Git' },
            readme: { verdict: 'yes', text: 'Two-way Git sync' },
            redocly: { verdict: 'paid', text: 'Markdown from Git' },
            zudoku: { verdict: 'yes', text: 'Markdown and MDX' },
            docusaurus: { verdict: 'yes', text: 'Markdown and MDX' },
          },
        },
        {
          feature: 'API reference with Try',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Rendered by RapiDoc',
              href: `${PORTAL_DOCS}/api-reference/reference-pages/`,
            },
            mintlify: { verdict: 'yes', text: 'API playground' },
            readme: { verdict: 'yes', text: 'Interactive reference' },
            redocly: { verdict: 'paid', text: 'Replay' },
            zudoku: { verdict: 'yes', text: 'Built-in playground' },
            docusaurus: { verdict: 'partial', text: 'Community plugin' },
          },
        },
        {
          feature: 'Several APIs and versions',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Catalog and versions',
              href: `${PORTAL_DOCS}/api-reference/catalog/`,
            },
            mintlify: { verdict: 'yes', text: 'Specs and versions' },
            readme: { verdict: 'paid', text: 'One version free' },
            redocly: { verdict: 'paid', text: 'Scale plan' },
            zudoku: { verdict: 'yes', text: 'APIs and versions' },
            docusaurus: { verdict: 'partial', text: 'Via plugin' },
          },
        },
        {
          feature: 'Search',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Built in, no service',
              href: `${PORTAL_DOCS}/configuration/docs-search-redirects/`,
            },
            mintlify: { verdict: 'yes' },
            readme: { verdict: 'yes' },
            redocly: { verdict: 'paid' },
            zudoku: { verdict: 'yes', text: 'Pagefind' },
            docusaurus: { verdict: 'partial', text: 'Third-party service' },
          },
        },
      ],
    },
    {
      title: 'Sign-in and access',
      rows: [
        {
          feature: 'Single sign-on for readers',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Any OpenID Connect provider',
              href: `${PORTAL_DOCS}/access/overview/`,
            },
            mintlify: { verdict: 'paid', text: 'Enterprise' },
            readme: { verdict: 'paid', text: 'Enterprise' },
            redocly: { verdict: 'paid', text: 'Scale plan' },
            zudoku: { verdict: 'yes', text: 'OIDC, Auth0, Clerk' },
            docusaurus: { verdict: 'no' },
          },
        },
        {
          feature: 'Access rules per page',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Pages, APIs and files',
              href: `${PORTAL_DOCS}/access/access-rules/`,
            },
            mintlify: { verdict: 'paid', text: 'Enterprise' },
            readme: { verdict: 'paid', text: 'Whole project only' },
            redocly: { verdict: 'paid', text: 'Page-level RBAC' },
            zudoku: { verdict: 'partial', text: 'Client-side only' },
            docusaurus: { verdict: 'no' },
          },
        },
      ],
    },
    {
      title: 'AI agents',
      rows: [
        {
          feature: 'llms.txt',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'llms.txt and llms-full.txt',
              href: `${PORTAL_DOCS}/configuration/llms/`,
            },
            mintlify: { verdict: 'yes' },
            readme: { verdict: 'yes' },
            redocly: { verdict: 'paid' },
            zudoku: { verdict: 'yes' },
            docusaurus: { verdict: 'partial', text: 'Community plugins' },
          },
        },
        {
          feature: 'MCP server for your APIs',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Every API and workflow',
              href: `${PORTAL_DOCS}/tools/mcp-server/`,
            },
            mintlify: { verdict: 'partial', text: 'Searches the docs' },
            readme: { verdict: 'yes', text: 'API tools' },
            redocly: { verdict: 'paid', text: 'Docs and APIs' },
            zudoku: { verdict: 'partial', text: 'Existing server only' },
            docusaurus: { verdict: 'no' },
          },
        },
      ],
    },
    {
      title: 'Beyond the docs',
      rows: [
        {
          feature: 'Mock server',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'RapiMock',
              href: `${PORTAL_DOCS}/tools/mock-server/`,
            },
            mintlify: { verdict: 'no' },
            readme: { verdict: 'no' },
            redocly: { verdict: 'paid' },
            zudoku: { verdict: 'no' },
            docusaurus: { verdict: 'no' },
          },
        },
        {
          feature: 'Arazzo workflows',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'A page per workflow',
              href: `${PORTAL_DOCS}/configuration/workflows/`,
            },
            mintlify: { verdict: 'no' },
            readme: { verdict: 'no' },
            redocly: { verdict: 'partial', text: 'Respect CLI' },
            zudoku: { verdict: 'no' },
            docusaurus: { verdict: 'no' },
          },
        },
        {
          feature: 'Spec checks in CI',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'rapidoc validate and lint',
              href: `${PORTAL_DOCS}/tools/spec-checks/`,
            },
            mintlify: { verdict: 'yes', text: 'mint validate' },
            readme: { verdict: 'yes', text: 'rdme openapi validate' },
            redocly: { verdict: 'yes', text: 'Redocly CLI lint' },
            zudoku: { verdict: 'no' },
            docusaurus: { verdict: 'no' },
          },
        },
      ],
    },
    {
      title: 'License and hosting',
      rows: [
        {
          feature: 'License and price',
          cells: {
            portal: { verdict: 'yes', text: 'MIT, every package' },
            mintlify: { verdict: 'paid', text: 'Pro $450/mo' },
            readme: { verdict: 'paid', text: 'Pro $250/mo' },
            redocly: { verdict: 'paid', text: 'From $249/mo' },
            zudoku: { verdict: 'yes', text: 'MIT' },
            docusaurus: { verdict: 'yes', text: 'MIT' },
          },
        },
        {
          feature: 'Self-hosted',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Static or rapidoc serve',
              href: `${PORTAL_DOCS}/deploy/static-hosting/`,
            },
            mintlify: { verdict: 'paid', text: 'Enterprise only' },
            readme: { verdict: 'no', text: 'Hosted only' },
            redocly: { verdict: 'no', text: 'Hosted only' },
            zudoku: { verdict: 'yes', text: 'Static or SSR build' },
            docusaurus: { verdict: 'yes', text: 'Static build' },
          },
        },
      ],
    },
  ],
  sources: {
    mintlify: [
      { label: 'Pricing', url: 'https://www.mintlify.com/pricing' },
      { label: 'Git sync', url: 'https://www.mintlify.com/docs/deploy/github' },
      { label: 'API playground', url: 'https://www.mintlify.com/docs/api-playground/openapi-setup' },
      { label: 'Authentication', url: 'https://www.mintlify.com/docs/deploy/authentication-setup' },
      { label: 'llms.txt', url: 'https://www.mintlify.com/docs/ai/llmstxt' },
      { label: 'MCP', url: 'https://www.mintlify.com/docs/ai/model-context-protocol' },
      { label: 'CLI', url: 'https://www.mintlify.com/docs/cli/commands' },
      { label: 'Self-hosting', url: 'https://www.mintlify.com/docs/deploy/self-host' },
    ],
    readme: [
      { label: 'Pricing', url: 'https://readme.com/pricing' },
      { label: 'Bi-directional sync', url: 'https://docs.readme.com/main/docs/bi-directional-sync' },
      { label: 'Versions', url: 'https://docs.readme.com/main/docs/versions' },
      { label: 'Private docs', url: 'https://docs.readme.com/main/docs/internal-documentation' },
      { label: 'llms.txt', url: 'https://docs.readme.com/main/docs/llmstxt' },
      { label: 'MCP server', url: 'https://docs.readme.com/main/docs/your-projects-mcp-server' },
      { label: 'rdme CLI', url: 'https://github.com/readmeio/rdme' },
    ],
    redocly: [
      { label: 'Pricing', url: 'https://redocly.com/pricing' },
      { label: 'Connect Git', url: 'https://redocly.com/docs/realm/reunite/project/connect-git/connect-git-provider' },
      { label: 'Search', url: 'https://redocly.com/docs/realm/config/search' },
      { label: 'RBAC', url: 'https://redocly.com/docs/realm/access/rbac' },
      { label: 'AI-ready docs', url: 'https://redocly.com/docs/realm/ai-ready' },
      { label: 'Mock server', url: 'https://redocly.com/docs/realm/config/mock-server' },
      { label: 'Respect', url: 'https://redocly.com/docs/cli/commands/respect' },
    ],
    zudoku: [
      { label: 'Zudoku on GitHub', url: 'https://github.com/zuplo/zudoku' },
      { label: 'API reference', url: 'https://zudoku.dev/docs/configuration/api-reference' },
      { label: 'Search', url: 'https://zudoku.dev/docs/configuration/search' },
      { label: 'Authentication', url: 'https://zudoku.dev/docs/configuration/authentication' },
      { label: 'Server-side protection', url: 'https://zudoku.dev/docs/guides/server-side-content-protection' },
      { label: 'llms.txt', url: 'https://zudoku.dev/docs/configuration/llms' },
      { label: 'MCP servers', url: 'https://zudoku.dev/docs/guides/mcp-servers' },
    ],
    docusaurus: [
      { label: 'Docusaurus on GitHub', url: 'https://github.com/facebook/docusaurus' },
      { label: 'docusaurus-openapi-docs', url: 'https://github.com/PaloAltoNetworks/docusaurus-openapi-docs' },
      { label: 'Search', url: 'https://docusaurus.io/docs/search' },
      { label: 'Deployment', url: 'https://docusaurus.io/docs/deployment' },
      { label: 'llms.txt issue', url: 'https://github.com/facebook/docusaurus/issues/10899' },
    ],
  },
};
