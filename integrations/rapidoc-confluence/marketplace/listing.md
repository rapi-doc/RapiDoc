# Marketplace listing: RapiDoc for Confluence

The text of the listing, within Atlassian's limits (characters in brackets). The name, the tagline, GitHub issues for support and a free app were decided on 2026-12-22; the rest is a draft.

## App name (32 of 60)

RapiDoc for Confluence (OpenAPI)

## Tagline (105 of 130)

Official RapiDoc macros: OpenAPI (Swagger) API docs and Arazzo workflow diagrams on your Confluence pages

## Summary (157 of 250)

Made by the RapiDoc project. Attach an OpenAPI or Swagger spec to a page, then show one endpoint, the whole API or a workflow. Your specs stay in Confluence.

## More details (818 of 1000)

RapiDoc is a free, open-source tool for API documentation. This is its official app for Confluence, made by the same project.

Upload an OpenAPI, Swagger or Arazzo spec from the macro's form, and it is attached to the page. Then choose what to show:
- API operation: one endpoint, expanded or collapsed
- API reference: every endpoint, as a list or with navigation
- API workflow: an Arazzo workflow as an animated diagram

Upload a new version of the spec and every macro on the page shows it.

Readers can try operations with mock responses made in the browser, so no API server or sign-in is needed. The macros do not send requests to real APIs.

Your specs stay in Confluence. The app has no server of its own, sends nothing outside Atlassian and follows each page's permissions. It works with light and dark mode.

## Highlight 1: title (38 of 50)

Show One Endpoint Where You Explain It

## Highlight 1: summary (164 of 220)

Put a single API operation in the middle of a design doc or runbook, with its parameters, request, responses and schemas. Keep it collapsed until a reader needs it.

## Highlight 1: screenshot caption (93 of 220)

The RapiDoc API operation macro: one operation of an OpenAPI spec, open on a Confluence page.

## Highlight 2: title (31 of 50)

Publish the Whole API Reference

## Highlight 2: summary (189 of 220)

Turn an OpenAPI or Swagger file into an API reference on a Confluence page: a list readers open in place, or one operation at a time with navigation. Readers can try it with mock responses.

## Highlight 2: screenshot caption (92 of 220)

The RapiDoc API reference macro: every operation of an API, grouped by tag, with one opened.

## Highlight 3: title (30 of 50)

Draw API Workflows as Diagrams

## Highlight 3: summary (157 of 220)

Show how API calls fit together. RapiFlow draws the workflows of an Arazzo spec, with retries and failure paths, and a click on a step opens its API details.

## Highlight 3: screenshot caption (130 of 220)

The RapiFlow workflow macro: an Arazzo workflow as a diagram, with the steps, the values they pass on and what happens on failure.

## Release summary (67 of 80)

First release: API operation, API reference and API workflow macros

## Links and settings

| Field | Value |
| :--- | :--- |
| Price | Free |
| Documentation | https://rapidocui.com/docs/integrations/confluence/ |
| Privacy policy | https://rapidocui.com/docs/integrations/confluence-privacy/ |
| Support and issue tracker | https://github.com/rapi-doc/RapiDoc/issues |
| Source | https://github.com/rapi-doc/RapiDoc |
| Terms | To decide: Atlassian's standard end-user agreement, or our own |
| Security contact | https://github.com/rapi-doc/RapiDoc/security/advisories/new for reports from users. Atlassian also requires an email address with an account on ecosystem.atlassian.net: to decide |

## Why the app needs its permissions

| Permission | Reason |
| :--- | :--- |
| `read:attachment:confluence` | Lists the specs attached to a page and reads the chosen one, as the person viewing the page |
| `write:confluence-file` | Attaches the spec a person picks with the form's upload button, as that person |

## Images

| Image | Size | State |
| :--- | :--- | :--- |
| Logo | 144 x 144 | `logo.png` |
| Banner | 1120 x 548 | `banner.png` |
| Highlight screenshots (3) | 1840 x 900 | `highlight-1-operation.png`, `highlight-2-reference.png`, `highlight-3-workflow.png` |
| Highlight screenshots, cropped (3) | 580 x 330 | the same names, ending in `-cropped.png` |

The screenshots are of the "Petstore API" page on the demo site, in light mode, with `petstore.yaml` and `petstore.arazzo.yaml` of `sites/rapidoc/public/specs/`.
