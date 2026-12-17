# Arazzo schemas

The JSON Schemas of the Arazzo Specification, as the OpenAPI Initiative publishes them
(Apache-2.0), unchanged. `../arazzo-schema.js` validates an Arazzo document against the one of
its version.

| File              | Published at                                           |
| :---------------- | :----------------------------------------------------- |
| `arazzo-1.0.json` | https://spec.openapis.org/arazzo/1.0/schema/2025-10-15 |
| `arazzo-1.1.json` | https://spec.openapis.org/arazzo/1.1/schema/2026-04-15 |

`../arazzo-schema.js` (`asTheTextHasIt`) passes two things these files reject and the
specification's text allows: a criterion `type` object in 1.0 (a schema bug), and a payload
replacement `value` that is not a string in 1.1 (fixed in the specification's development schema;
drop that case once a published iteration has it).

For a newer iteration, replace the file with the published one and update this table. A new minor
version is a new file, listed in `SCHEMA_FILES` of `../arazzo-schema.js`.
