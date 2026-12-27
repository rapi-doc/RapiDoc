---
title: APIs
description: Add OpenAPI specs to the portal - ids, titles, categories, versions and remote specs.
---

```yaml title="rapidoc.config.yaml"
apis:
  - id: shipments
    spec: ./specs/shipments.yaml
    category: Core
  - id: billing
    spec: https://api.acme.com/billing/openapi.json
    title: Billing
    description: Invoices and payments.
    category: Finance
```

| Key | Meaning |
| :--- | :--- |
| `id` | **Required.** Lowercase letters, digits and dashes. The reference page is `/apis/<id>`. Tabs (`api: <id>`) and embedded operations (`spec="<id>"`) refer to it. |
| `spec` | An OpenAPI 3.0, 3.1 or Swagger 2.0 file, relative to the config, or a URL. YAML or JSON. Required unless the API has `versions`. |
| `versions` | One spec per version, instead of `spec`. See [API versions](/docs/api-reference/versions/). |
| `title` | Default: `info.title` of the spec. |
| `description` | Default: `info.description` of the spec. Shown on the catalog card. |
| `category` | The group on the [catalog page](/docs/api-reference/catalog/). Default `General`. |
| `splitByTag` | `auto`, `true` or `false`: whether each tag's page has [only its part of the spec](/docs/api-reference/reference-pages/#large-specs). Default `auto`: for spec files over 1 MB. |
| `prerender` | `auto`, `true` or `false`: whether each page has [its content in its HTML](/docs/api-reference/reference-pages/#search-engines-and-ai-tools), for search engines and AI tools. Default `auto`: up to 1.5 MB of operations per page. |
| `rapidoc` | [RapiDoc attributes](/docs/api-reference/rapidoc-attributes/#for-one-api) for this API only, over those of the portal. |

## What each API gets

- A reference page at `/apis/<id>`, with one page per tag below it: `/apis/<id>/<tag>`. See [Reference pages](/docs/api-reference/reference-pages/).
- A card in the catalog at `/catalog`.
- Its spec published at `/specs/<id>.<ext>`, so readers and tools can download it.
- Its operations in the site search.

## Versions

To publish several versions of one API, list a spec per version under `versions:`. The first is the default, at `/apis/<id>`; the others are at `/apis/<id>/<version>`, with a version picker on the reference page:

```yaml title="rapidoc.config.yaml"
apis:
  - id: payments
    versions:
      - ./specs/payments-v3.yaml
      - ./specs/payments-v2.yaml
```

See [API versions](/docs/api-reference/versions/).

## Local or remote specs

Local specs are read at build time. Relative `$ref`s to other files resolve, and the spec is published with the site. A spec that can't be read or parsed stops the build with an error that names the API and the file. In `rapidoc dev` that API's page shows the error and the rest of the portal keeps working.

A remote spec (a URL) is loaded by the reader's browser from where it is hosted. The build fetches it once, to list the API's tag pages and draw its sidebar, and does not publish it. So:

- The URL must answer when you build. If it doesn't, the build stops and names the API and the URL.
- The sidebar shows the spec as it was at build time. Rebuild after the spec changes.

- Set `title` and `description` yourself; without them the catalog shows the id.
- Its operations are not in the site search.
- `rapidoc validate` and `rapidoc mock` skip it.
- [Access rules](/docs/access/access-rules/) can't protect it. Protect it where it is hosted.

## Changing an id

The id is in every URL of the API. To keep old links working after you rename one, add a [redirect](/docs/configuration/docs-search-redirects/#redirects).

The id is also used wherever the portal points at the API, so change it there too. In a project made by `npm create rapidoc`, the starter API `core` (labelled "Core API") appears in:

- `navigation:` in `rapidoc.config.yaml`: the tab's `api: core` and its `label`;
- `header:` in `rapidoc.config.yaml`: the `/apis/core` link and its label;
- `docs/index.markdoc`: the home page's **API reference** button (`link: /apis/core`);
- `docs/guides/overview.markdoc`: the embedded operation (`spec="core"`).
