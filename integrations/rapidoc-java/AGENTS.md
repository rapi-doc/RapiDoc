# AGENTS.md — `integrations/rapidoc-java` (`com.rapidocui` on Maven Central)

## 1. Scope & Identity

RapiDoc for Java: `com.rapidocui:rapidoc` is a port of the contract of `@rapidoc/embed`, checked with the shared fixtures, and `com.rapidocui:rapidoc-spring-boot-starter` serves the reference, the OAuth return page and the bundle from a Spring MVC or WebFlux app.

- **Artifacts**: `rapidoc` (package `com.rapidocui.rapidoc`, no dependencies, the bundle inside) and `rapidoc-spring-boot-starter` (package `com.rapidocui.rapidoc.spring`). The starter is named `<project>-spring-boot-starter`, as Spring Boot asks of third-party starters; `spring-boot-*` names are reserved for Spring's own.
- **Targets** Java 17 and Spring Boot 4.0 or later. Built and tested against the Spring Boot in the parent POM (`spring-boot.version`); CI also tests the oldest 4.0.
- **Not an npm workspace.** It lives under `integrations/`, with its own toolchain (Maven, JUnit) and its own version in the POMs. Changesets and the npm release workflow do not see it; `npm run lint`, `format` and the `test:*` scripts do not cover it. `.github/workflows/publish-java.yml` runs its tests on changes, and uploads to the Central Portal when run by hand with "publish" ticked.
- **Meant to be able to move to a repository of its own.** The only links to the monorepo are the two defaults noted below.

| File | Role |
| :--- | :--- |
| `rapidoc/src/main/java/com/rapidocui/rapidoc/RapiDocContract.java` | The contract in Java: a port of `packages/rapidoc-embed/src/core.js`, same function for function. No Spring type |
| `rapidoc/.../RapiDocJson.java` | The JSON parser and writer the contract needs (`JSON.stringify`'s output); no JSON library |
| `rapidoc/.../RapiDocResponder.java` | A request in, status + headers + body out: routes, caching (`ETag`, `304`, `no-cache`, `nosniff`), mount and `publicUiPath`. Like `createResponder` in JavaScript |
| `rapidoc/.../RapiDocBundle.java` | Reads the three files of one rapidoc release from `META-INF/rapidoc/` |
| `rapidoc/src/main/resources/META-INF/rapidoc/` | `rapidoc-min.js`, its license file, `integration.json`. Not in git; the build fails without them |
| `rapidoc-spring-boot-starter/.../RapiDocAutoConfiguration.java` | Binds `rapidoc.*`, applies `RapiDocCustomizer` beans, builds the responder and one router function for the web stack in use |
| `rapidoc-spring-boot-starter/.../RapiDocWebMvc.java`, `RapiDocWebFlux.java` | The router functions: copy the request's values into the responder and its response out |
| `RAPIDOC_VERSION` | The rapidoc release a published jar carries |
| `scripts/sync-assets.sh` | Fills `META-INF/rapidoc/` from `packages/rapidoc/dist` (default), another folder, or npm (`--npm`, the version in `RAPIDOC_VERSION`) |
| `examples/spring-boot/` | A small API with springdoc and Spring Security; its tests check the starter in a real app. Not published |

---

## 2. Boundaries and Invariants

- **One name for each option, an empty string is an absent option.** `ui-path` is the path within the app; the router functions put the mount (context path, servlet path, WebFlux base path, a forwarded prefix Spring has applied) in front before rendering. The mount is the request's full path minus its path within the application.
- **The conformance runner compares as the contract says**: the page byte for byte, except the inline spec, which is compared as parsed JSON.
- **`CONTRACT_VERSION` is the contract's version**, the same number as in `core.js`. It is not the package's version and not the `contract` field of `integration.json`.
- **`RapiDocContract.java` and `core.js` change together.** Any change to the contract's output is made in `@rapidoc/embed` first (new contract version, regenerated fixtures), then ported here until `ConformanceTests` passes. Never adjust a fixture to fit the port.
- **`RapiDocContract` takes the contract's option names** (`uiPath`, `specUrl`, `scriptUrl`) in a `Map`, because the fixtures are read as they are. Spring naming is translated in `RapiDocAutoConfiguration`.
- **JSON is written by the port's own writer**, never Jackson: Spring Boot 4 apps carry Jackson 3, older libraries Jackson 2, and the pages need what `JSON.stringify` writes (non-ASCII as is, `2.0` as `2`).
- **The three asset files come from one rapidoc release**; `integration.json` carries the bundle's SRI hash, which is also the ETag. They sit outside `META-INF/resources`, so nothing serves them without the contract's headers.
- **The starter adds no web stack and no security rule.** `spring-webmvc` and `spring-webflux` are optional dependencies; the app's own stack decides which router function is registered. Routes are router functions (springdoc leaves them out of the document), not controllers.
- **Monorepo defaults**: the tests find the fixtures by walking up to `packages/rapidoc-embed/conformance/fixtures` (override with `RAPIDOC_CONFORMANCE_DIR`), and `sync-assets.sh` reads `packages/rapidoc/dist`. In a repository of its own, the fixtures would be copied in and the assets synced with `--npm`.
- **No HTML outside `RapiDocContract.java`.**
- **Warnings are errors** (`-Xlint:all -Werror`), and public members need Javadoc.

---

## 3. Commands (from this folder)

| Command | Purpose |
| :--- | :--- |
| `scripts/sync-assets.sh --npm` | Download the rapidoc release in `RAPIDOC_VERSION` (or, without `--npm`, copy the local build) |
| `./mvnw verify` | Conformance fixtures, responder tests, auto-configuration tests, MVC and WebFlux on real servers, and the example app |
| `./mvnw verify -pl rapidoc,rapidoc-spring-boot-starter -Dspring-boot.version=4.0.11` | The same against another Spring Boot (the example needs the springdoc in the parent POM, which follows the newest Boot) |
| `./mvnw -pl examples/spring-boot -am spring-boot:run` | Run the example at http://localhost:4408/docs |

**Releasing**: the steps are in `README.md`, "Releasing (for maintainers)".
