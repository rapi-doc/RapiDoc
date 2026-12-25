# Petstore (test fixture)

A complete RapiDoc portal project: a pet store that also runs a clinic. The tests of `@rapidoc/portal` and `@rapidoc/cli` load and build this folder (`RAPIDOC_DEMO_PORTAL_DIR` overrides its location). It is not published anywhere.

`specs/petstore.yaml` is the Swagger Petstore sample (Apache License 2.0, as its `info.license` says) with a longer description. The rest is written for these tests.

## What each part is for

Don't rename or remove these without updating the tests.

| Part | Covers |
| :--- | :--- |
| `specs/petstore.yaml` | The API with a tab of its own, the embeds and the workflow |
| `specs/appointments-v2.yaml`, `appointments-v1.yaml` | An API with versions. v2 is in two files (`common.yaml`) and has an operation without a tag |
| `specs/clinic.json` | A JSON spec: nested tags, `oneOf` with a discriminator, file upload and download |
| `specs/shelters.yaml` | OpenAPI 3.0: `x-tagGroups`, callbacks, two ways to sign in on one operation |
| `specs/billing.yaml` | Schemas without examples, a deprecated operation |
| `workflows/order-a-pet.arazzo.yaml` | The `workflow` tag, at the end of `docs/guides/order-a-pet.markdoc` |
| `docs/guides/*.markdoc` | Every Markdoc tag |
| `docs/getting-started.md` | A page without frontmatter: its title is the first heading |
| `docs/authentication.md`, `docs/store/pet-statuses.mdx` | `:::` callouts in Markdown and in MDX |
| `docs/errors.md` | `sidebar_label` and `sidebar_icon`; braces and a comment in Markdown |
| `docs/clinic.mdx`, `docs/clinic/` | A page and a folder with the same name; `<Stepper>` |
| `docs/staff/` | The pages `access.test.js` protects |
| `docs/support/` | A sidebar group made with `autogenerate` |

It stays a static portal without `auth`: `access.test.js` adds sign-in to a copy.

## Build it

From the root of the repository:

```bash
node packages/rapidoc-cli/src/index.js build packages/rapidoc-portal/tests/fixtures/petstore
```
