# RapiDoc.AspNetCore

Serves a [RapiDoc](https://rapidocui.com) API reference from an ASP.NET Core app: an interactive page for your OpenAPI document, with a console to try requests.

```bash
dotnet add package RapiDoc.AspNetCore
```

```csharp
using RapiDoc.AspNetCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();

var app = builder.Build();

app.MapOpenApi(); // the OpenAPI document, at /openapi/v1.json
app.MapRapiDoc(); // the reference, at /docs

app.Run();
```

Open `/docs`. The page reads the document `MapOpenApi()` serves, and nothing is loaded from another site: the package carries the RapiDoc bundle.

With Swashbuckle or NSwag, point it at their document: `app.MapRapiDoc(options => options.SpecUrl = "/swagger/v1/swagger.json")`.

## Options

```csharp
app.MapRapiDoc("/reference", options =>
{
    options.Title = "Pets API";
    options.Attributes["render-style"] = "focused";
    options.Attributes["allow-try"] = false;
});
```

| Option | Default | |
| :--- | :--- | :--- |
| `UiPath` | `/docs` | URL path the reference page is served at, within the app. Also the first argument of `MapRapiDoc("/reference")` |
| `SpecUrl` | `/openapi/v1.json` | URL of your OpenAPI document, which the browser fetches when the page opens. A path starting with `/` is a path of the app |
| `Spec` | | The OpenAPI document itself: JSON text, a `JsonNode`, or an object that serializes to it. It is written into the page, so the browser makes no request for it. With both, `Spec` is shown and `SpecUrl` is the download link |
| `Title` | the application's name + "API Reference" | Page title |
| `Assets` | `RapiDocAssets.Bundled` | `Bundled`: the app serves `rapidoc-min.js`. `RapiDocAssets.Cdn`: the browser loads the same version from jsDelivr, checked against its SRI hash. `RapiDocAssets.FromUrl(url, integrity)`: a URL of your own |
| `Attributes` | | [Attributes of `<rapi-doc>`](https://rapidocui.com/docs/rapidoc/reference/) by name; `render-style`, `renderStyle` and `RenderStyle` are the same attribute. They win over the package's own, and `null` removes one |
| `Head` | | HTML added to the end of `<head>`, as given |
| `Css` | | CSS added in a `<style>` element, as given |
| `Lang` | `en` | Language of the page |
| `Nonce` | | A function that reads the request's Content-Security-Policy nonce, which is then set on every `<script>` and `<style>` |
| `PublicUiPath` | | `UiPath` as the browser sees it. Only needed behind a proxy that strips a prefix without telling the app |
| `Enabled` | `true` | `false` maps nothing |

These are the options of every RapiDoc integration, in .NET naming. An empty string counts as an option that is not set.

The app serves the pack of a `language` in the options (`options.Attributes["language"] = "de"`), so the page is in [German or another language](https://rapidocui.com/docs/rapidoc/customizing/language/); since 0.5.0.

## Notes

- `MapRapiDoc` returns an endpoint convention builder for all of its endpoints, so `app.MapRapiDoc().RequireAuthorization()` protects the reference, and `app.MapGroup("/internal").MapRapiDoc()` serves it at `/internal/docs`.
- To serve it only in development, call it inside `if (app.Environment.IsDevelopment())`.
- The request's `PathBase` (`UsePathBase`, or a reverse proxy with forwarded headers) and a route group's prefix are part of every URL the page writes.
- OAuth sign-in returns to `{UiPath}/oauth-receiver.html`, which the app serves on its own origin, also with `RapiDocAssets.Cdn`.
- The endpoints answer `GET` and `HEAD` and are left out of the OpenAPI document. The bundle is sent with `cache-control: no-cache` and an `ETag`, so browsers pick up a new RapiDoc build on the first visit after a deploy and get a `304` otherwise.
- The package ships one RapiDoc release (the version in `RAPIDOC_VERSION`); `rapidoc-min.js.LICENSE.txt`, served next to the bundle, lists the libraries inside it.

.NET 8 or later. MIT.

## Upgrading to 0.5.0

0.5.0 ships rapidoc 16.3.0 in place of 16.0.0. The options of `MapRapiDoc` are unchanged. No attribute is removed, so nothing needs to change.

New since 16.0.0:

- RapiDoc in other languages: `options.Attributes["language"] = "de"` shows its own texts in German. Also Arabic (`ar`), Spanish (`es`), French (`fr`), Japanese (`ja`), Portuguese (`pt`), Russian (`ru`) and Chinese (`zh`). The app serves the language's file. The `labels` attribute (`options.Attributes["labels"] = "{\"overview\": \"Start\"}"`) replaces single texts.
- `show-tag-list` and `show-tag-operations` take `list`, `count`, `chips` and `false` (`options.Attributes["show-tag-list"] = "chips"`); `show-tag-list` also takes `auto`.
- Parameter lists and `schema-style="table"` have a new look, and long code samples and response examples are cut with "Show more" under them.

Fixes worth knowing: the `example` of a request or response body is shown as it is in the document, where a JSON object was replaced by generated values; `fill-request-fields-with-example="false"` leaves every field of a form body empty; and with `render-style="focused"`, text typed in a request body no longer stays when the reader goes to another operation. The [changelog of rapidoc](https://github.com/rapi-doc/RapiDoc/blob/master/packages/rapidoc/CHANGELOG.md) has the rest.

## Upgrading to 0.4.0

0.4.0 ships rapidoc 16.0.0 in place of 15.2.1. The options of `MapRapiDoc` are unchanged. rapidoc 16 removed some attributes, so check what you pass to `<rapi-doc>`: `sort-tags`, `sort-endpoints-by` and `sort-schemas` are gone, and tags, operations and schemas have the order of the OpenAPI document. To put some first, use `filter-operations` (`options.Attributes["filter-operations"] = "tag:orders /**";`). `show-badges-in-nav-bar` is gone too: hide the dots with the CSS `rapi-doc::part(nav-badge-dot) { display: none; }`. In the document, write `x-taggroups` as `x-tagGroups`, and `x-tagExpanded` or `x-expanded` as `x-tag-expanded`. The [v15 to v16 migration guide](https://rapidocui.com/docs/rapidoc/migration/v15-to-v16/) has the details.

New since 15.2.1: `render-style="tag"` (`options.Attributes["render-style"] = "tag";`) shows one tag at a time with all its operations on one page, so large APIs open sooner than with `read`; `generate-missing-tags` skips a version or `api` at the start of a path; and operations marked `x-internal` or `x-hidden` are left out of the page, not only of the sidebar.

## Upgrading to 0.3.1

0.3.1 ships rapidoc 15.2.1 in place of 15.2.0. Nothing changes in the options. The bundle has two fixes: an optional field written as `anyOf` (or `oneOf`) of a schema and `null`, as many generators write a nullable value, shows as that type marked nullable (`string┃null`) instead of an ANY OF block, and generated examples use the `examples` a field declares next to `anyOf`/`oneOf`, for optional fields and for unions such as an integer-or-string id.

## Upgrading to 0.3.0

0.3.0 changes no option of `MapRapiDoc`. `RapiDocContract` no longer reads `path`, the name `uiPath` had in contract version 1. An option that is an empty string now counts as not set (`Lang = ""` is `en`; the site root is `UiPath = "/"`). The bundle is sent with `cache-control: no-cache` in place of `max-age=3600`, and every response has `x-content-type-options: nosniff`.

0.3.0 also ships rapidoc 15.2.0. rapidoc 15 removed some attributes, so check what you pass to `<rapi-doc>`: `theme="light"` and `theme="dark"` are gone (use `color-scheme`), `mock-server-status-strategy` is written in front of the codes (`mock-server-status-code="random:200, 500"`), `default-schema-tab="model"` is `schema`, and `mcp="none"` is `false`; the [v14 to v15 migration guide](https://rapidocui.com/docs/rapidoc/migration/v14-to-v15/) lists the rest. rapidoc 15.1.0 adds `try-style` (`options.Attributes["try-style"] = "dialog";` opens a request dialog from each operation's TRY button). The bundle has two fixes since 15.1.0: rapidoc 15.1.1 keeps a schema property named `__proto__`, which was dropped from the schema tree and examples, and rapidoc 15.2.0 resolves relative server URLs (`./api`, path- and operation-level `servers`, `{basePath}/api`) against the address the spec is served at, as OpenAPI defines, instead of the docs page's.

## Upgrading to 0.2.2

0.2.2 ships rapidoc 14.1.0, which adds the `amber` theme (`options.Attributes["theme"] = "amber";`). Nothing else changes in the options or in what the page shows.

## Upgrading to 0.2.1

0.2.1 ships rapidoc 14. Nothing changes in the options or in what the page shows: rapidoc 14 has no attribute changes ([v13 to v14](https://rapidocui.com/docs/rapidoc/migration/v13-to-v14/)).

## Upgrading to 0.2.0

0.2.0 ships rapidoc 13, which changed one set of attributes: `filter-operations` replaces `match-paths`, `match-type` and `remove-endpoints-with-badge-label-as`, and rapidoc 13 ignores those three. If your `Attributes` set any of them, set `filter-operations` instead. Matching is exact, so a v12 `match-paths` prefix becomes a glob: `options.Attributes["filter-operations"] = "/pets/**";`. The [v12 to v13 migration guide](https://rapidocui.com/docs/rapidoc/migration/v12-to-v13/) has the other terms (`tag:`, `badge:`, `deprecated`, `!` to leave out).

## Releasing (for maintainers)

Releases go to nuget.org from GitHub Actions, through a trusted publishing policy. There is no stored API key and nothing to upload by hand.

1. **Set the version.** Raise `<Version>` in `src/RapiDoc.AspNetCore/RapiDoc.AspNetCore.csproj`. nuget.org refuses a version number that already exists.
2. **Choose the bundle.** To ship a newer RapiDoc, put its npm version in `RAPIDOC_VERSION`. The package carries exactly that release of `rapidoc-min.js`. Leave the file alone for a release that only changes the C# code.
3. **Check locally** (optional; the workflow runs the same steps):

   ```bash
   scripts/sync-assets.sh --npm
   dotnet test
   ```

4. **Merge to `master`.** The ".NET package" workflow runs the tests on the oldest and newest supported .NET.
5. **Publish.** On GitHub, open Actions, choose **.NET package**, click **Run workflow**, tick **Publish the version in the project file to nuget.org**, and run it on `master`. It tests, packs, checks that the package contains the bundle, and pushes.
6. **Verify.** `dotnet add package RapiDoc.AspNetCore --version <version>` in a new project, and check https://www.nuget.org/packages/RapiDoc.AspNetCore.

Which number to raise: a fix or a newer bundle is a patch (0.1.1); a new option is a minor (0.2.0). While the version is 0.x, a change that breaks existing code is also a minor, and is called out in the release notes.

The trusted publishing policy on nuget.org is tied to the workflow file `publish-dotnet.yml` and the GitHub environment `nuget`, and the workflow reads the nuget.org user name from the repository secret `NUGET_USER`. Renaming the file or the environment stops publishing until the policy is updated under Trusted Publishing in the nuget.org account.
