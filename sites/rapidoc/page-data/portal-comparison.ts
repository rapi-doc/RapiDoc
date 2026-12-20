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
          detail: 'Pages in your repository, reviewed like code',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Markdown, Markdoc and MDX',
              href: `${PORTAL_DOCS}/writing/markdown/`,
              note: 'Markdown, Markdoc and MDX; One rapidoc.config.yaml for the rest',
            },
            mintlify: { verdict: 'yes', text: 'MDX from Git', note: 'MDX synced from GitHub or GitLab' },
            readme: { verdict: 'yes', text: 'Two-way Git sync' },
            redocly: { verdict: 'paid', text: 'Markdown from Git', note: 'Markdown and Markdoc from Git; From $249 a month' },
            zudoku: { verdict: 'yes', text: 'Markdown and MDX' },
            docusaurus: { verdict: 'yes', text: 'Markdown and MDX' },
          },
        },
        {
          feature: 'API reference with Try',
          detail: 'Call the API from the page',
          cells: {
            portal: { verdict: 'yes', note: 'Rendered by RapiDoc; OpenAPI 3.0, 3.1 and Swagger 2.0, with OAuth 2.0 and PKCE', href: `${PORTAL_DOCS}/api-reference/reference-pages/` },
            mintlify: { verdict: 'yes', note: 'API playground' },
            readme: { verdict: 'yes', note: 'Interactive reference' },
            redocly: { verdict: 'paid', note: 'Replay; On every plan' },
            zudoku: { verdict: 'yes', note: 'Built-in playground' },
            docusaurus: { verdict: 'partial', text: 'Community plugin', note: 'Community plugin; docusaurus-openapi-docs' },
          },
        },
        {
          feature: 'Several APIs and versions',
          detail: 'A catalog, and a version switcher',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Catalog and versions',
              href: `${PORTAL_DOCS}/api-reference/catalog/`,
              note: 'API catalog and versions',
            },
            mintlify: { verdict: 'yes', text: 'Specs and versions', note: 'Several specs, versions menu' },
            readme: { verdict: 'paid', text: 'One version free', note: 'One version free; More from Pro, $250 a month' },
            redocly: { verdict: 'paid', text: 'Scale plan', note: 'Catalog from the Scale plan; $729 a month; versions on Pro' },
            zudoku: { verdict: 'yes', text: 'APIs and versions', note: 'Several APIs, version selector' },
            docusaurus: { verdict: 'partial', text: 'Via plugin', note: 'Through the plugin' },
          },
        },
        {
          feature: 'Search',
          detail: 'Across guides and references',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Built in, no service',
              href: `${PORTAL_DOCS}/configuration/docs-search-redirects/`,
              note: 'Built in; The index is built with the site; no service to run or pay for',
            },
            mintlify: { verdict: 'yes', note: 'Built in' },
            readme: { verdict: 'yes', note: 'Built in; Ask AI is a paid add-on' },
            redocly: { verdict: 'paid', note: 'On every plan; Facets from the Scale plan' },
            zudoku: { verdict: 'yes', note: 'Pagefind; Or Algolia or Inkeep' },
            docusaurus: { verdict: 'partial', text: 'Third-party service', note: 'A third-party service; Algolia DocSearch or a plugin' },
          },
        },
      ],
    },
    {
      title: 'Sign-in and access',
      rows: [
        {
          feature: 'Single sign-on for readers',
          detail: 'Partner and internal docs',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Any OpenID Connect provider',
              href: `${PORTAL_DOCS}/access/overview/`,
              note: 'Any OpenID Connect provider; Okta, Entra ID, Google, Keycloak',
            },
            mintlify: { verdict: 'paid', text: 'Enterprise', note: 'OAuth, OIDC or JWT on Enterprise' },
            readme: { verdict: 'paid', text: 'Enterprise', note: 'SSO on Enterprise; A password on Pro' },
            redocly: { verdict: 'paid', text: 'Scale plan', note: 'SSO from the Scale plan; Email or social login on Pro' },
            zudoku: { verdict: 'yes', text: 'OIDC, Auth0, Clerk', note: 'OIDC, Auth0, Clerk and more' },
            docusaurus: { verdict: 'no', note: 'Not documented' },
          },
        },
        {
          feature: 'Access rules per page',
          detail: 'Checked on the server before anything is sent',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Pages, APIs and files',
              href: `${PORTAL_DOCS}/access/access-rules/`,
              note: 'Pages, APIs and files; By group or claim, checked by rapidoc serve',
            },
            mintlify: { verdict: 'paid', text: 'Enterprise', note: 'Groups per page, on Enterprise' },
            readme: { verdict: 'paid', text: 'Whole project only', note: 'Whole project only; Private docs from Pro' },
            redocly: { verdict: 'paid', text: 'Page-level RBAC', note: 'Page-level RBAC; Scale add-on, in Enterprise' },
            zudoku: { verdict: 'partial', text: 'Client-side only', note: 'In the browser on a static build; On the server with an SSR build' },
            docusaurus: { verdict: 'no', note: 'Not documented' },
          },
        },
      ],
    },
    {
      title: 'AI agents',
      rows: [
        {
          feature: 'llms.txt',
          detail: 'The docs as Markdown for AI tools',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'llms.txt and llms-full.txt',
              href: `${PORTAL_DOCS}/configuration/llms/`,
              note: 'llms.txt and llms-full.txt; And every page as Markdown',
            },
            mintlify: { verdict: 'yes', note: 'Generated' },
            readme: { verdict: 'yes', note: 'Generated' },
            redocly: { verdict: 'paid', note: 'Generated' },
            zudoku: { verdict: 'yes', note: 'Generated; Off by default' },
            docusaurus: { verdict: 'partial', text: 'Community plugins' },
          },
        },
        {
          feature: 'MCP server for your APIs',
          detail: 'Operations as tools for agents',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Every API and workflow',
              href: `${PORTAL_DOCS}/tools/mcp-server/`,
              note: 'Every API and workflow; Hosted at /mcp, with the reader’s own access',
            },
            mintlify: { verdict: 'partial', text: 'Searches the docs', note: 'Searches the docs; Not the API’s operations' },
            readme: { verdict: 'yes', note: 'API tools; Docs search is a paid add-on' },
            redocly: { verdict: 'paid', note: 'Docs and APIs; On every plan' },
            zudoku: { verdict: 'partial', text: 'Existing server only', note: 'Shows an existing server; Does not generate one' },
            docusaurus: { verdict: 'no', note: 'Not documented' },
          },
        },
      ],
    },
    {
      title: 'Beyond the docs',
      rows: [
        {
          feature: 'Mock server',
          detail: 'Try before the API exists',
          cells: {
            portal: { verdict: 'yes', note: 'RapiMock; Every API on one port, with OAuth scope checks', href: `${PORTAL_DOCS}/tools/mock-server/` },
            mintlify: { verdict: 'no', note: 'Not documented' },
            readme: { verdict: 'no', note: 'Not documented' },
            redocly: { verdict: 'paid', note: 'Built in; On every plan' },
            zudoku: { verdict: 'no', note: 'Not documented' },
            docusaurus: { verdict: 'no', note: 'Not documented' },
          },
        },
        {
          feature: 'Arazzo workflows',
          detail: 'Multi-step journeys, in the portal',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'A page per workflow',
              href: `${PORTAL_DOCS}/configuration/workflows/`,
              note: 'A page per workflow; A diagram, run step by step against the API or the mock',
            },
            mintlify: { verdict: 'no', note: 'Not documented' },
            readme: { verdict: 'no', note: 'Not documented' },
            redocly: { verdict: 'partial', text: 'CLI only', note: 'Run by Respect, in the CLI; Not shown in the portal' },
            zudoku: { verdict: 'no', note: 'Not documented' },
            docusaurus: { verdict: 'no', note: 'Not documented' },
          },
        },
        {
          feature: 'Spec checks in CI',
          detail: 'Validate and lint before you publish',
          cells: {
            portal: { verdict: 'yes', note: 'rapidoc validate and lint; And rapidoc migrate, from Zudoku or Redocly', href: `${PORTAL_DOCS}/tools/spec-checks/` },
            mintlify: { verdict: 'yes', note: 'mint validate' },
            readme: { verdict: 'yes', note: 'rdme openapi validate' },
            redocly: { verdict: 'yes', note: 'Redocly CLI lint; MIT' },
            zudoku: { verdict: 'no', note: 'Not documented; The CLI runs dev, build and preview' },
            docusaurus: { verdict: 'no', note: 'Not documented; The plugin only generates pages' },
          },
        },
      ],
    },
    {
      title: 'License and hosting',
      rows: [
        {
          feature: 'License and price',
          detail: 'What it costs to run',
          cells: {
            portal: { verdict: 'yes', text: 'MIT, every package', note: 'MIT, every package; No paid tier' },
            mintlify: { verdict: 'paid', text: 'Pro $450/mo', note: 'Free plan; Pro $450 a month; Closed source' },
            readme: { verdict: 'paid', text: 'Pro $250/mo', note: 'Free plan; Pro $250 a month; Closed source' },
            redocly: { verdict: 'paid', text: 'From $249/mo', note: 'From $249 a month; No free plan; Redoc and the CLI are MIT' },
            zudoku: { verdict: 'yes', text: 'MIT', note: 'MIT; Optional hosting on Zuplo' },
            docusaurus: { verdict: 'yes', text: 'MIT' },
          },
        },
        {
          feature: 'Self-hosted',
          detail: 'Your servers, no third party',
          cells: {
            portal: {
              verdict: 'yes',
              text: 'Static or rapidoc serve',
              href: `${PORTAL_DOCS}/deploy/static-hosting/`,
              note: 'Static files, or rapidoc serve; Sign-in on your servers; no telemetry',
            },
            mintlify: { verdict: 'paid', text: 'Enterprise only', note: 'Enterprise only; Set up with Mintlify' },
            readme: { verdict: 'no', text: 'Hosted only' },
            redocly: { verdict: 'no', text: 'Hosted only', note: 'Hosted only; Single-tenant on Enterprise' },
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
