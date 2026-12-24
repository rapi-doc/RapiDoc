---
"rapipdf": minor
---

The PDF lists every operation, and more about each:

- Operations with an empty list of tags, and OpenAPI 3.2's `query` and additional methods, are no longer left out. An operation is listed under each of its tags, also when the spec doesn't declare them.
- Webhooks have a section of their own at the end.
- Each response lists its headers, above its body.
- An operation with servers of its own, or on a path that has them, lists them. The variables of a server's URL are printed with their default and allowed values.
- Deprecated operations and parameters are marked.
- The fields of a form show their limits, default and allowed values, and a file in a Swagger 2.0 form its type. A form with objects or alternatives in it is printed as a schema. A content type such as `application/vnd.platform+json` is no longer taken for a form.
- Parameters show their default, and an example that is `0`, `false`, a list or an object.
- `version: 1.0` in YAML is printed as it is written, and empty or numeric values where text belongs no longer stop the PDF.
- A schema that would take more than 1,000 lines is printed as deep as fits, with `{…}` for the rest. Large specs need much less time and memory.
- The labels in the `<template>` of `<rapi-pdf>` also work when the script comes before the element, and the `labels` property is kept when the element is moved.
- The package has the license notices of the embedded Roboto and Roboto Mono fonts.
