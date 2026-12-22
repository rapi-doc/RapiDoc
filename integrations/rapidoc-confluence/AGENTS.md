# AGENTS.md — `integrations/rapidoc-confluence` (RapiDoc for Confluence)

An Atlassian Forge app, at the spike stage: three Confluence macros over specs attached to a page: `rapidoc-operation` shows one operation with `<rapi-doc-mini>`, `rapidoc-reference` the whole API with `<rapi-doc>`, `rapiflow-workflow` the workflows of an Arazzo spec with `<rapi-flow>`. Not an npm workspace and not published to npm; the root `lint`, `format` and `test:*` scripts, Changesets and the release workflow do not cover it.

## Layout

- `manifest.yml`: the macros, the two Custom UI resources they share (told apart by the context's `moduleKey`) and the scopes. The app id belongs to the RapiDoc Developer Space.
- `static/viewer/`: what a page shows. `static/config/`: the form that picks the file and what to show of it. Both have a `MACROS` table, one entry per macro. `static/shared/spec.js`: reading attachments.
- `scripts/build.mjs`: bundles both into `build/` (ignored by git), with `rapidoc-min.js` and `rapidoc-flow-min.js` of `packages/rapidoc/dist/`; the viewer imports the one its macro needs.
- `marketplace/`: the text (`listing.md`) and images of the Marketplace listing. `logo.png` is `brand/rapidoc-leaves.svg` at 144 x 144, the size Atlassian asks for.

## Commands (from this folder)

| Command | Purpose |
| :--- | :--- |
| `npm run build` | Build the resources; run `npm run build:rapidoc` in the root first |
| `npm test` | Build, then test both in headless Chrome with a stub for the Forge bridge |
| `forge lint` | Check the manifest, after every change to it |

`forge deploy` and `forge install` change a live site: only when the user asks.

The user documentation is `sites/rapidoc/docs/integrations/confluence.mdx`: a change to a macro or its form updates it. The privacy policy is `confluence-privacy.mdx` beside it: a change to what the app reads, stores or sends updates that too. The app's words follow `brand/README.md` ("OpenAPI spec", "Arazzo spec").

## Rules

1. **No egress**: no `permissions.external`, remotes or fetches outside Confluence. That is what makes the app eligible for "Runs on Atlassian".
2. **Read Confluence as the user** (`requestConfluence` in the browser), so page permissions apply to specs. Only the form writes: its upload button attaches a file to the page being edited, never to another one. A new scope makes every site's admin approve the app again.
3. **`loadSpec` takes the parsed spec**: it treats a string as a URL, and the content security policy blocks blob URLs.
4. **Custom UI, not UI Kit**: RapiDoc is a web component.
5. **The frame's height**: Confluence measures the content again only when the page's own elements change, not RapiDoc's shadow DOM. The viewer sets a `<body>` attribute on every size change for that; anything else drawn in a shadow DOM needs the same.
6. **Links go through the bridge** (`router.open`, in `openLink` of the viewer): the frame can't open tabs, and a plain link does nothing. One that starts with a slash is resolved first (`siteLink`), as `//example.com` leaves the site.
7. **A workflow's sources are attachments of its page**, matched by the file name their URL ends in (`readWorkflows`). `loadArazzo` fetches a source it isn't given, so every source URL is reduced to its file name first.
8. **A step's details open in a Forge `Modal`** with the same viewer resource; the operation arrives in the context's `extension.modal`, not in the macro's config.
9. **`npm audit` stays clean**: Atlassian refuses apps with known high-severity flaws in their packages, even ones not bundled. `overrides` in `package.json` holds `prosemirror-view`, which `@forge/bridge` brings, at a fixed version; drop it once the bridge does.
10. **Colors are Confluence's**: `static/viewer/index.html` sets RapiDoc's base colors from Confluence's design tokens (`--ds-surface`, `--ds-text`, …), so a macro has no box around it in either color mode. Only the accent is a RapiDoc theme's (`cobalt`).
