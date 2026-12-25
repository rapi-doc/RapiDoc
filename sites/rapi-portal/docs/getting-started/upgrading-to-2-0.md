---
title: Upgrading from 1.x to 2.0
description: What to change when moving a RapiDoc Portal from 1.x to 2.0, which comes with RapiDoc 16.
tableOfContents: false
---

2.0 comes with [RapiDoc 16](https://rapidocui.com/docs/rapidoc/migration/v15-to-v16/), which removes the sorting attributes and a few extra spellings. The rest of the configuration, the Markdoc tags and the commands are unchanged, so most portals only need the new versions:

```bash
npm install @rapidoc/cli@2 @rapidoc/portal@2
```

and `@rapidoc/server@2` or `@rapidoc/mock@2` if your project has them.

## In `rapidoc.config.yaml`

These attributes in a `rapidoc:` block stop the build, with an error that says what to use instead:

| 1.x | 2.0 |
| :--- | :--- |
| `sort-tags: true` | List `tags` in the spec in the order you want |
| `sort-endpoints-by: path` or `summary` | The order of `paths` in the spec |
| `sort-endpoints-by: method` | `filter-operations: "GET /** POST /** /**"` |
| `sort-schemas: true` | The order of `components.schemas` in the spec |
| `show-badges-in-nav-bar: false` | `.nav-badge-dot { display: none; }` in [your own CSS](/docs/configuration/theme/#your-own-css) |

To put some tags first without changing the spec, use `filter-operations: "tag:Orders tag:Users /**"`. It applies to the pages, the sidebar and the search.

## In your specs

| 1.x | 2.0 |
| :--- | :--- |
| `x-taggroups` | `x-tagGroups` or `x-tag-groups` |
| `x-tagExpanded`, `x-expanded` or `expanded` on a tag or group | `x-tag-expanded` |
| `displayName` on a tag group | `x-displayName`, or the group's `name` |
| `x-additionalPropertiesName` | An `example` on the schema |

The old spellings are ignored, without an error.

## If you call the packages from code

`@rapidoc/prerender` no longer has the options `sortTags`, `sortSchemas`, `sortEndpointsBy` and `showBadgesInNavBar`; passing one is an error.
