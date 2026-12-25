---
"rapidoc": major
---

The sorting attributes are removed: `sort-tags`, `sort-endpoints-by` and `sort-schemas`. Tags, operations and schemas have the order of the spec, as they did without them, and `filter-operations` can give operations and tags another order (`filter-operations="tag:orders /**"`). `show-badges-in-nav-bar` is removed too: hide the dots with `rapi-doc::part(nav-badge-dot) { display: none; }`. Spec extensions have one spelling: `x-tagGroups` or `x-tag-groups` (not `x-taggroups`), `x-tag-expanded` (not `x-tagExpanded`, `x-expanded` or `expanded`), and `name` or `x-displayName` on a tag group (not `displayName`); `x-additionalPropertiesName` is no longer read. See the [v15 to v16 guide](https://rapidocui.com/docs/rapidoc/migration/v15-to-v16/).
