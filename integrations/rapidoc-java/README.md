# RapiDoc for Spring Boot

Serves a [RapiDoc](https://rapidocui.com) API reference from a Spring Boot app: an interactive page for your OpenAPI document, with a console to try requests.

```xml
<dependency>
  <groupId>com.rapidocui</groupId>
  <artifactId>rapidoc-spring-boot-starter</artifactId>
  <version>0.3.0</version>
</dependency>
```

With [springdoc-openapi](https://springdoc.org) in the app, that is all: open `/docs`. The page reads the document springdoc serves at `/v3/api-docs` (or at `springdoc.api-docs.path`), and nothing is loaded from another site, because the jar carries the RapiDoc bundle. Only springdoc's document is needed, so `springdoc-openapi-starter-webmvc-api` (or `-webflux-api`) is enough; its Swagger UI starter can stay out.

With another source of the document, point the page at it: `rapidoc.spec-url=/openapi.json`.

Spring Boot 4.0 or later, Java 17 or later, Spring MVC or WebFlux.

## Options

```yaml
rapidoc:
  ui-path: /reference
  title: Pets API
  attributes:
    render-style: focused
    allow-try: false
```

| Property | Default | |
| :--- | :--- | :--- |
| `rapidoc.enabled` | `true` | `false` registers no routes |
| `rapidoc.ui-path` | `/docs` | Path of the reference page within the app. The context path, the servlet path, the WebFlux base path and a forwarded prefix go in front of it |
| `rapidoc.spec-url` | `springdoc.api-docs.path`, else `/v3/api-docs` | URL of your OpenAPI document, which the browser fetches when the page opens. A path starting with `/` is a path of the app |
| `rapidoc.title` | `API Reference`, or `{spring.application.name} - API Reference` | Page title |
| `rapidoc.assets` | `bundled` | `bundled`: the app serves `rapidoc-min.js`. `cdn`: the browser loads the same version from jsDelivr, checked against its SRI hash |
| `rapidoc.script-url`, `rapidoc.integrity` | | A URL of your own for `rapidoc-min.js`, and its SRI hash. Wins over `assets` |
| `rapidoc.attributes.*` | | [Attributes of `<rapi-doc>`](https://rapidocui.com/docs/rapidoc/reference/) by name, in kebab-case. They win over the starter's own |
| `rapidoc.head` | | HTML added to the end of `<head>`, as given |
| `rapidoc.css` | | CSS added in a `<style>` element, as given |
| `rapidoc.lang` | `en` | Language of the page |
| `rapidoc.nonce-attribute` | | Name of the request attribute that holds the request's Content-Security-Policy nonce, which is then set on every `<script>` and `<style>` |
| `rapidoc.public-ui-path` | | `ui-path` as the browser sees it. Only needed behind a proxy that strips a prefix without telling the app |

These are the options of every RapiDoc integration, in Spring's naming. An empty string counts as a property that is not set.

The starter serves the pack of a `language` in the options (`rapidoc.attributes.language=de`), so the page is in [German or another language](https://rapidocui.com/docs/rapidoc/customizing/language/); since 0.3.0.

Write attribute names in kebab-case in properties and YAML: Spring Boot lowercases map keys, so `renderStyle` would arrive as `renderstyle`. In code, camelCase works too.

### From code

A `RapiDocCustomizer` bean changes the options after they are bound, for example to write the OpenAPI document into the page so the browser makes no request for it, or to give an attribute a typed value:

```java
@Bean
RapiDocCustomizer rapiDoc() {
    return (options) -> {
        options.setSpec(Files.readString(Path.of("openapi.json"))); // JSON text, a Map/List tree or a Jackson JsonNode
        options.getAttributes().put("schemaExpandLevel", 2);
    };
}
```

With both `spec` and `spec-url`, the spec is shown and `spec-url` is the download link.

## Notes

- **Spring Security**: the reference is a page of your app, so a filter chain that requires sign-in covers it too. To open it, permit its paths and the document it reads:

  ```java
  http.authorizeHttpRequests((requests) -> requests
      .requestMatchers("/docs", "/docs/**", "/v3/api-docs/**").permitAll()
      .anyRequest().authenticated());
  ```

- **Only in development**: set `rapidoc.enabled: false` in the profile you run in production.
- **Behind a proxy** that sets `X-Forwarded-Prefix`, let Spring apply it and the page's URLs follow: `server.request.header.forwarded.strategy=framework` with `server.request.header.forwarded.use-prefix=true` on Spring Boot 4.2 (`server.forward-headers-strategy=framework` on 4.0 and 4.1).
- OAuth sign-in returns to `{ui-path}/oauth-receiver.html`, which the app serves on its own origin, also with `assets: cdn`.
- The routes answer `GET` and `HEAD`. They are router functions, so springdoc leaves them out of the OpenAPI document. The bundle is sent with `cache-control: no-cache` and an `ETag`, so browsers pick up a new RapiDoc build on the first visit after a deploy and get a `304` otherwise. A bean named `rapiDocRouterFunction` replaces the starter's routes.
- The jar ships one RapiDoc release (the version in `RAPIDOC_VERSION`); `rapidoc-min.js.LICENSE.txt`, served next to the bundle, lists the libraries inside it.

## Other Java frameworks

`com.rapidocui:rapidoc`, which the starter depends on, has no dependencies: `RapiDocContract` is the [RapiDoc integration contract](https://github.com/rapi-doc/RapiDoc/tree/master/packages/rapidoc-embed/conformance) in Java and `RapiDocResponder` turns a request into status, headers and body, so an integration for another framework (Quarkus, Micronaut, Javalin) is a small adapter.

## Upgrading to 0.3.0

0.3.0 ships rapidoc 16.3.0 in place of 16.0.0. The starter's own properties are unchanged. No attribute is removed, so nothing needs to change.

New since 16.0.0:

- RapiDoc in other languages: `rapidoc.attributes.language=de` shows its own texts in German. Also Arabic (`ar`), Spanish (`es`), French (`fr`), Japanese (`ja`), Portuguese (`pt`), Russian (`ru`) and Chinese (`zh`). The app serves the language's file. `rapidoc.attributes.labels={"overview": "Start"}` replaces single texts.
- `show-tag-list` and `show-tag-operations` take `list`, `count`, `chips` and `false` (`rapidoc.attributes.show-tag-list=chips`); `show-tag-list` also takes `auto`.
- Parameter lists and `schema-style="table"` have a new look, and long code samples and response examples are cut with "Show more" under them.

Fixes worth knowing: the `example` of a request or response body is shown as it is in the document, where a JSON object was replaced by generated values; `fill-request-fields-with-example="false"` leaves every field of a form body empty; and with `render-style="focused"`, text typed in a request body no longer stays when the reader goes to another operation. The [changelog of rapidoc](https://github.com/rapi-doc/RapiDoc/blob/master/packages/rapidoc/CHANGELOG.md) has the rest.

## Upgrading to 0.2.0

0.2.0 ships rapidoc 16.0.0 in place of 15.2.1. The starter's own properties are unchanged. rapidoc 16 removed some attributes, so check what you pass to `<rapi-doc>`: `sort-tags`, `sort-endpoints-by` and `sort-schemas` are gone, and tags, operations and schemas have the order of the OpenAPI document. To put some first, use `filter-operations` (`rapidoc.attributes.filter-operations=tag:orders /**`). `show-badges-in-nav-bar` is gone too: hide the dots with the CSS `rapi-doc::part(nav-badge-dot) { display: none; }`. In the document, write `x-taggroups` as `x-tagGroups`, and `x-tagExpanded` or `x-expanded` as `x-tag-expanded`. The [v15 to v16 migration guide](https://rapidocui.com/docs/rapidoc/migration/v15-to-v16/) has the details.

New since 15.2.1: `render-style="tag"` (`rapidoc.attributes.render-style=tag`) shows one tag at a time with all its operations on one page, so large APIs open sooner than with `read`; `generate-missing-tags` skips a version or `api` at the start of a path; and operations marked `x-internal` or `x-hidden` are left out of the page, not only of the sidebar.

## Upgrading to 0.1.1

0.1.1 ships rapidoc 15.2.1 in place of 15.2.0. Nothing changes in the options. The bundle has two fixes: an optional field written as `anyOf` (or `oneOf`) of a schema and `null`, as many generators write a nullable value, shows as that type marked nullable (`string┃null`) instead of an ANY OF block, and generated examples use the `examples` a field declares next to `anyOf`/`oneOf`, for optional fields and for unions such as an integer-or-string id.

## Releasing (for maintainers)

Releases go to Maven Central from GitHub Actions, through the Central Portal.

1. **Set the version** in the `<version>` of all four `pom.xml` files (the parent's and the three `<parent>` blocks). Central refuses a version that already exists, and a release cannot be removed.
2. **Choose the bundle.** To ship a newer RapiDoc, put its npm version in `RAPIDOC_VERSION`. The jar carries exactly that release.
3. **Check locally** (optional; the workflow runs the same steps):

   ```bash
   scripts/sync-assets.sh --npm
   ./mvnw verify
   ```

4. **Merge to `master`.** The "Java package" workflow runs the tests on Java 17 and 25, against the oldest and newest Spring Boot 4.
5. **Publish.** On GitHub, open Actions, choose **Java package**, click **Run workflow**, tick **Publish the version in the POM to Maven Central**, and run it on `master`. It tests, signs and uploads the two artifacts. The upload waits in the [Central Portal](https://central.sonatype.com) under Deployments: check it there and press **Publish**.
6. **Verify.** Add `com.rapidocui:rapidoc-spring-boot-starter:<version>` to a new project.

The workflow needs, in a GitHub environment named `maven-central`: the secrets `MAVEN_CENTRAL_USERNAME` and `MAVEN_CENTRAL_PASSWORD` (a Central Portal user token) and `MAVEN_GPG_PRIVATE_KEY` and `MAVEN_GPG_PASSPHRASE` (the release signing key, whose public half is on a keyserver). The `com.rapidocui` namespace must be verified in the Central Portal first.

Which number to raise: a fix or a newer bundle is a patch (0.1.1); a new option is a minor (0.2.0). While the version is 0.x, a change that breaks existing code is also a minor, and is called out in the release notes.

MIT.
