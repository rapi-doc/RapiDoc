---
title: Reference pages
description: What each API's reference page shows, its URLs, and how to link to an operation.
---

Every API in `apis:` gets an interactive reference page, rendered by the [RapiDoc](https://rapidocui.com) web component. See one: [the example Bookstore API](/apis/bookstore/).

## URLs

| URL | Shows |
| :--- | :--- |
| `/apis/<id>` | The API's overview: title, description, servers, authentication, and a list of its tags. |
| `/apis/<id>/<tag>` | One tag: its description and all its operations. Showing one tag at a time keeps big APIs fast. |
| `/apis/<id>/<tag>#<operation>` | One operation. The anchor is the `operationId` in kebab-case: `createOrder` is `#create-order`. |
| `/apis` | Redirects to the [catalog](/docs/api-reference/catalog/). |
| `/specs/<id>.yaml` | The spec itself (or `.json`, the file's own extension). |

Tag slugs are the tag names in kebab-case: the tag `Shipment Management` is `/apis/shipments/shipment-management`. Operations without a tag are at `/apis/<id>/general`. When two tags would have the same slug, the later one gets a number (`C` and `C++` are `c` and `c-2`), and a name with no Latin letters or digits keeps its own: `用户` is `/apis/<id>/用户`.

An API with [versions](/docs/api-reference/versions/) has these URLs for its default version, and the same below `/apis/<id>/<version>` for each other version.

## The page

- **A version picker** at the top of the sidebar, when the API has [several versions](/docs/api-reference/versions/).
- **A sidebar** on the left lists the tags and their operations, with the HTTP method of each. It is static HTML, so it shows at once, before the reference has loaded, and it stays in view while the page scrolls. Its filter box narrows the list as you type.
- **One tag at a time**: previous and next links at the end lead through the API, and moving to another tag does not load a page (except in [large specs](#large-specs)). To show the whole API at once, [change `render-style`](/docs/api-reference/rapidoc-attributes/#one-tag-at-a-time).
- **The reference** shows each operation's parameters, request body, responses and examples, with schemas as an expandable tree or a table.
- **Try** sends a real request to the spec's server from the reader's browser and shows the response.
- **Authentication** lets readers enter an API key, a bearer token, or sign in with OAuth 2 before they try.

The page follows the portal: same header, footer, theme and accent color, and light or dark with the rest of the site.

## Search engines and AI tools

Every API page has its content in its HTML, so search engines, AI crawlers and other tools that run no JavaScript can read it:

- An overview page has the API's description, servers and authentication.
- A tag's page has the tag's description and all its operations: titles, descriptions, parameters, request bodies, responses and schemas.
- Each page has a title and description of its own. For a tag: its name with the API's, and the first paragraph of its description in the spec. Without one, the description lists the tag's operations, so it is worth writing one.

Readers see the content before RapiDoc has loaded. RapiDoc then takes over in place, and adds what needs a script, such as **Try**. This works with every `render-style`.

### Page size

Crawlers read only the start of a very large page (Googlebot the first 2 MB), so the operations of one page take at most 1.5 MB of its HTML. When a tag needs more, its page has the first of these that fits, for all its operations alike:

1. Titles, descriptions and parameters.
2. Titles and descriptions.
3. The titles and descriptions of as many operations as fit.

An API with several hundred operations has a large sidebar, which counts too: the operations get what is left of 1.9 MB.

This is about the HTML only: in a browser, RapiDoc always shows everything. `rapidoc build` names the pages that have less. To give such a page all of its content, split its tag into smaller ones. In our test with GitHub's API (1,128 operations in 34 tags), 28 tags had everything, 5 had titles, descriptions and parameters, and the 219 operations without a tag had titles and descriptions.

To change this for one API, set `prerender`:

```yaml title="rapidoc.config.yaml"
apis:
  - id: orders
    spec: ./specs/orders.yaml
    prerender: false   # auto (default), true or false
```

- `auto`: as described above.
- `true`: everything, whatever the size. For readers and tools that take larger pages, such as an internal crawler; `rapidoc build` names the pages that Googlebot will not read to the end. Only on a page with more than 10 MB of schemas, the ones after that have their first level alone; and a page that would be more than 50 MB has less for every operation, as with `auto`.
- `false`: nothing. Pages are as small as possible, and need JavaScript to show the API. Each page keeps its title and description.

On a [protected API](/docs/access/overview/), the content is in the protected pages only, behind the same rules.

## Large specs

A spec file over 1 MB is split when the portal is built: each tag's page has only the operations of that tag, with the schemas they use, instead of loading the whole spec. In our test with GitHub's API (an 8.6 MB file), a tag showed in about 0.2 seconds instead of 1.2.

What changes with a split:

- Moving to another tag loads that tag's page. The browser fetches it when the reader points at the link, so it opens quickly.
- Each page is larger, and a schema that several tags use is in each of their pages, so the built site is larger too.
- The download button still gives the whole spec.

Set `splitByTag` to split a smaller spec too, or to turn the split off:

```yaml title="rapidoc.config.yaml"
apis:
  - id: billing
    spec: ./specs/billing.yaml
    splitByTag: false   # auto (default), true or false
```

The page loads the whole spec, whatever `splitByTag` says, when:

- the spec is a URL (readers get its latest version), or is in several files;
- `render-style` is not `tag`;
- `show-components` or `mcp` is on, since they need the whole API;
- the tag has more than half of the spec.

With `splitByTag: true`, `rapidoc build` and `rapidoc dev` say why a spec is not split. A spec without tags has one page with all its operations: add tags, or set [`generate-missing-tags`](/docs/api-reference/rapidoc-attributes/#choosing-and-ordering-operations) [for that API](/docs/api-reference/rapidoc-attributes/#for-one-api).

## Linking to an operation

Give every operation an `operationId`. The anchor is then stable:

```markdown
[Create a shipment](/apis/shipments/shipments#create-shipment)
```

Without an `operationId`, the anchor is built from the summary and changes when the summary is edited, so `rapidoc dev` and `rapidoc build` warn about such operations. Every operation can also be linked by its method and path, which only changes with the endpoint: `#get-orders-orderid`.

An operation in two tags is on both tag pages. On the second, its anchor starts with the tag: `/apis/shop/users#users--list-orders`. The short anchor works there too.

## OAuth 2 sign-in for Try

Readers can sign in to your API from the API reference page and call it with **Try**, using their own account. The sign-in runs in the browser, so it works on a plain [static](/docs/deploy/static-hosting/) portal: no `auth` key and no `rapidoc serve`. It covers calls to your API only; the documentation stays public.

### How it works

1. The spec declares an `oauth2` or `openIdConnect` security scheme. RapiDoc shows it in the page's **Authentication** section.
2. The reader presses **Authorize**. RapiDoc opens your provider's sign-in in a popup, using the authorization code flow with PKCE.
3. The provider redirects the popup to `/oauth-receiver.html`, a page every portal build has. It hands the code back to the API page, and RapiDoc exchanges it for an access token at the `tokenUrl`.
4. **Try** sends `Authorization: Bearer <token>` to your API. The token stays in the page's memory and is gone on reload.

### Declare the scheme

Use a standard OpenAPI `oauth2` scheme. For a public client, pre-fill the client ID with `x-client-id` and set `x-pkce-only: true`, which hides the client secret fields, so readers only press **Authorize**:

```yaml title="specs/orders.yaml"
components:
  securitySchemes:
    OAuth:
      type: oauth2
      flows:
        authorizationCode:
          authorizationUrl: https://acme.okta.com/oauth2/default/v1/authorize
          tokenUrl: https://acme.okta.com/oauth2/default/v1/token
          scopes:
            orders:read: Read your orders
            orders:write: Create and change orders
          x-client-id: portal-try
          x-pkce-only: true
          x-default-scopes: [orders:read]
security:
  - OAuth: [orders:read]
```

More extensions, such as `x-authorize-params` and `x-token-params` for an `audience`, are in RapiDoc's [OAuth guide](https://rapidocui.com/docs/rapidoc/authentication/oauth/).

### At your provider

- Register a **single-page application** (a public client: authorization code with PKCE, no client secret). A secret in a static page is readable by anyone.
- Add `<portal URL>/oauth-receiver.html` as a redirect URL: one URL for the whole portal. For local testing, add `http://localhost:4321/oauth-receiver.html` too.
- Allow the portal's origin for CORS on the token endpoint: the browser calls it directly. Most providers do this for single-page-app clients.
- Your API must also allow the portal's origin for CORS, as for any **Try** request.

### Browser sign-in or portal sign-in

| | Browser sign-in (this section) | [Portal sign-in](/docs/access/overview/) with [`tryIt`](/docs/access/try-it/) |
| :--- | :--- | :--- |
| Hosting | Any static host | `rapidoc serve` |
| Provider set in | The spec's security scheme | The portal config (`auth`) |
| Protects the documentation | No | Yes, with `access` rules |
| Readers sign in | Once per API, with **Authorize** | Once for the whole portal; **Try** has their token |

With portal sign-in and `tryIt`, readers don't need to authorize separately.

## Customizing

Change how RapiDoc renders, such as the schema style, the code sample languages or the font size, with the `rapidoc:` key. See [RapiDoc attributes](/docs/api-reference/rapidoc-attributes/).

## Next steps

- [API versions](/docs/api-reference/versions/): publish several versions of one API.
- [API operation](/docs/components/api-operation/): show an operation in a guide.
- [Mock server](/docs/tools/mock-server/): let readers try the API without a backend.
