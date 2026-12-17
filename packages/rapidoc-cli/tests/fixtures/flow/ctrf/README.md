`ctrf.schema.json` is the JSON Schema of CTRF (Common Test Report Format) 0.3.0, from
https://raw.githubusercontent.com/ctrf-io/ctrf/v0.3.0/schema/ctrf.schema.json. `tests/flow.test.js`
validates the `report.json` of `rapidoc flow run` against it. It is the file as published, unchanged. When `CTRF_SPEC_VERSION` in
`src/flow/ctrf.js` moves to a newer spec, replace this copy with that version's schema.

MIT License

Copyright (c) 2024 Matthew Poulton-White

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
associated documentation files (the "Software"), to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial
portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
