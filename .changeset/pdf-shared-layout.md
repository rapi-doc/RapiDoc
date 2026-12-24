---
"rapipdf": major
---

The default PDF looks different, whatever your options. It now has the same pages as the new themes: a short cover, a page about the API (description, servers, contact and license), then the contents, the security schemes and the operations, so it is usually one page longer. Its colors stay.

- An operation has its summary as the heading and its method and path below, on a rounded shade; a long path continues on more lines there. Response codes have a smaller shade, and those without a body are listed close together.
- The contents list the operations in the text font, with the paths lined up.
- Schemas and parameter tables use the fixed-width font only for names and patterns. Types, limits, defaults and allowed values are in the text font, in one size. Names are a little smaller than before, so that they look as large as the text beside them.
- Required parameters and schema fields have the same orange star after their name, and required form fields, until now not marked, have it too.
- A request or response body has one heading, such as `BODY application/json`, in place of `REQUEST BODY` or `RESPONSE MODEL` under `REQUEST` and `RESPONSE`, with the description under it. Form data has it too.
- Examples are in line with the schema, on the same light shade as paths and response codes. Those from `examples` keep their indentation, which was lost until now.
- A request body that is not JSON, XML or a form (such as `text/plain`) is now printed.
- The contact details are in two columns, and the license's name links to its text.
- The footer has the API's title and version when `footer` is not set, and links take `alternate-color`.
- Labels are written as `Allowed`, `Default` or `Read only` instead of in capitals. The labels `statusCode` and `securitySchemes` are no longer printed, and `index` and `contact` now say "Contents" and "Contact and terms". There are two new labels, `aboutApi` and `required`. Labels you replaced keep working; table headers and the titles of the server and contact blocks are always printed in capitals.
- Lists and tables in descriptions have more space: between list items, and before a table that follows a list. A row of such a table is not divided between two pages.
- The star of required parameters and fields is explained, once, before the first of them (`* Required`).
- A parameter table has no example column when none of its parameters has an example.
- The cover is aligned to the left like the other pages, with the version and server at the bottom.
