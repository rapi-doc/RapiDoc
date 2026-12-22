// The setup snippets the site's own pages show (pages/*.astro), from one place, so every page loads RapiDoc
// the same way and points at the same sample spec. They match RapiDoc's quickstart
// (docs/rapidoc/get-started/quickstart.mdx), which keeps its own copy; change that with these.
// Example and test pages keep the specs they demonstrate.

/** The browser bundle of `<rapi-doc>` and `<rapi-doc-mini>`, from unpkg; the quickstart explains pinning a version */
export const RAPIDOC_SCRIPT_URL = "https://unpkg.com/rapidoc/dist/rapidoc-min.js";

/** The sample spec: OpenAPI 3.1, Try against petstore3.swagger.io, served with CORS open */
export const SAMPLE_SPEC_URL = "https://rapidocui.com/specs/petstore.yaml";

export const RAPIDOC_SCRIPT_TAG = `<script type="module" src="${RAPIDOC_SCRIPT_URL}"></script>`;

/** The shortest working setup: the script tag and the element */
export const RAPIDOC_SNIPPET = `${RAPIDOC_SCRIPT_TAG}

<rapi-doc spec-url="${SAMPLE_SPEC_URL}"></rapi-doc>`;

/** The RapiDoc quickstart's HTML file */
export const RAPIDOC_PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    ${RAPIDOC_SCRIPT_TAG}
    <style>
      body { margin: 0; }
      rapi-doc { height: 100vh; }
    </style>
  </head>
  <body>
    <rapi-doc spec-url="${SAMPLE_SPEC_URL}"></rapi-doc>
  </body>
</html>`;
