import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPortal, loadConfig, resolveConfig } from "../src/index.js";
import { buildStarlightSidebar, createStarlightOptions } from "../src/engine/starlight-options.js";
import { renderThemeCss } from "../src/engine/theme-css.js";
import {
  createPortalWorkspace,
  removePortalWorkspace,
  resolveDependencyRoot,
  WORKSPACE_DIRNAME,
} from "../src/engine/temp-workspace.js";
import { fixtureBuildDir, markFixtureBuildDone } from "./helpers/fixture-build.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEMO_PORTAL_DIR =
  process.env.RAPIDOC_DEMO_PORTAL_DIR ?? path.resolve(__dirname, "fixtures/petstore");

/** Relative paths of every entry under dir, skipping .git and never following symlinks. */
function listTree(dir, base = dir) {
  const entries = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git") continue;
    const fullPath = path.join(dir, entry.name);
    entries.push(path.relative(base, fullPath));
    if (entry.isDirectory()) entries.push(...listTree(fullPath, base));
  }
  return entries.sort();
}

describe("RapiDoc Portal build engine", () => {
  it("should build one Starlight sidebar group per documentation tab", () => {
    const config = resolveConfig(
      {
        site: { title: "Acme" },
        navigation: [
          {
            label: "Guides",
            items: [
              "intro",
              { label: "Space", items: [{ slug: "shipping", label: "Shipping" }] },
              { label: "API", api: "orders" },
            ],
          },
          { label: "Orders", api: "orders" },
          { label: "Help", autogenerate: "support" },
        ],
        apis: [{ id: "orders", spec: "https://example.com/orders.yaml", title: "Orders API" }],
      },
      "/tmp",
    );
    assert.deepEqual(buildStarlightSidebar(config.tabs), [
      {
        label: "Guides",
        items: [
          { slug: "docs/intro" },
          { label: "Space", items: [{ slug: "docs/shipping", label: "Shipping" }] },
          { label: "API", link: "/apis/orders" },
        ],
      },
      { label: "Help", items: [{ autogenerate: { directory: "docs/support" } }] },
    ]);
    assert.deepEqual(
      buildStarlightSidebar([]),
      [{ label: "Documentation", items: [{ autogenerate: { directory: "docs" } }] }],
      "no tabs: every doc",
    );
  });

  it("should keep sidebar icons in the portal config and out of Starlight (its schema is strict)", () => {
    const config = resolveConfig(
      {
        site: { title: "Acme" },
        navigation: [
          {
            label: "Guides",
            items: [
              {
                label: "Start",
                icon: "rocket",
                items: [{ slug: "intro", icon: "book-open" }, "setup"],
              },
              { label: "Help", icon: "lifebuoy", autogenerate: "support" },
            ],
          },
        ],
      },
      "/tmp",
    );
    const [start, help] = config.tabs[0].sidebar;
    assert.equal(start.icon, "rocket");
    assert.equal(start.items[0].icon, "book-open");
    assert.equal(start.items[1].icon, undefined);
    assert.equal(help.icon, "lifebuoy");
    assert.deepEqual(buildStarlightSidebar(config.tabs)[0].items, [
      { label: "Start", items: [{ slug: "docs/intro" }, { slug: "docs/setup" }] },
      { label: "Help", items: [{ autogenerate: { directory: "docs/support" } }] },
    ]);
  });

  it("should create Starlight options and theme CSS from the portal config", async () => {
    const { config } = await loadConfig(DEMO_PORTAL_DIR);
    const options = createStarlightOptions(config);
    const themeCss = renderThemeCss(config);

    assert.equal(options.title, "Petstore");
    assert.ok(options.sidebar.length > 0);
    assert.ok(
      path.isAbsolute(options.components.Header),
      "component overrides should be absolute paths",
    );
    assert.ok(
      path.isAbsolute(options.routeMiddleware[0]),
      "route middleware should be an absolute path",
    );
    assert.deepEqual(options.tableOfContents, { minHeadingLevel: 2, maxHeadingLevel: 3 });
    assert.ok(themeCss.includes("--sl-color-accent: #22a06b"));
    assert.ok(themeCss.includes(".rapidoc-fullscreen-portal"));
    assert.ok(
      !themeCss.includes("__PORTAL_PRIMARY_COLOR__"),
      "all theme tokens should be replaced",
    );
  });

  it('draws code in the code frame, and a terminal window only for frame="terminal"', async () => {
    const { config } = await loadConfig(DEMO_PORTAL_DIR);
    const { expressiveCode } = createStarlightOptions(config);
    assert.equal(expressiveCode.defaultProps.frame, "code");
    assert.equal(expressiveCode.styleOverrides.frames.terminalTitlebarDotsOpacity, "1");
    // The window dots in red, yellow and green, the title after them
    const themeCss = renderThemeCss(config);
    assert.match(
      themeCss,
      /\.frame\.is-terminal \.header::before \{[^}]*#ff5f57[^}]*#febc2e[^}]*#28c840/,
    );
    assert.match(themeCss, /\.frame\.is-terminal \.header \{[^}]*justify-content: flex-start/);
  });

  it("should create and remove the temp workspace for the Petstore fixture", async () => {
    const workspace = await createPortalWorkspace(DEMO_PORTAL_DIR);
    try {
      assert.equal(path.dirname(workspace.root), path.join(DEMO_PORTAL_DIR, WORKSPACE_DIRNAME));
      assert.match(
        path.basename(workspace.root),
        new RegExp(`^build-${process.pid}-\\d+$`),
        "one folder per run, named after the process",
      );
      for (const file of [
        "package.json",
        "markdoc.config.mjs",
        "src/content.config.ts",
        "src/content/i18n/en.json",
        "public/assets/rapidoc-min.js",
        "public/assets/rapidoc-min.js.LICENSE.txt",
        "public/assets/lang/de.js",
        "public/search-index.json",
        "public/specs/petstore.yaml",
        "public/workflows/order-a-pet.arazzo.yaml",
        "public/assets/rapidoc-flow-min.js",
        "public/assets/rapidoc-flow-min.js.LICENSE.txt",
      ]) {
        assert.ok(fs.existsSync(path.join(workspace.root, file)), `${file} should exist`);
      }
      assert.ok(
        fs.lstatSync(path.join(workspace.root, "node_modules")).isSymbolicLink(),
        "node_modules should be a symlink",
      );

      // Verify docs were copied and normalized
      const docFiles = fs.readdirSync(workspace.docsContentDir);
      assert.ok(docFiles.length > 5, "Should contain documentation files");
      assert.ok(!docFiles.includes(".DS_Store"), "Should skip .DS_Store files");

      const gettingStartedContent = fs.readFileSync(
        path.join(workspace.docsContentDir, "getting-started.md"),
        "utf8",
      );
      assert.ok(gettingStartedContent.startsWith("---"), "Should have frontmatter injected");
      assert.ok(
        gettingStartedContent.includes('title: "Welcome to the Petstore Developer Portal"'),
        "Should extract first heading as title",
      );

      // Markdoc docs, without MDX imports
      const guidesDir = path.join(workspace.docsContentDir, "guides");
      const markdocDoc = fs.readFileSync(path.join(guidesDir, "book-a-checkup.mdoc"), "utf8");
      assert.ok(markdocDoc.startsWith("---\ntitle:"), "Markdoc docs get a title too");
      assert.ok(!markdocDoc.includes("import {"), "Markdoc docs get no component imports");
    } finally {
      removePortalWorkspace(workspace);
    }
    assert.ok(!fs.existsSync(workspace.root), "workspace should be deleted");
    assert.ok(
      fs.existsSync(path.join(resolveDependencyRoot(), "astro", "package.json")),
      "symlinked node_modules must survive removal",
    );
  });

  it("should give every run its own workspace and remove only the folders of dead runs", async () => {
    const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-ws-test-"));
    try {
      fs.writeFileSync(path.join(projectDir, "rapidoc.config.yaml"), "site: { title: Acme }\n");
      const parentDir = path.join(projectDir, WORKSPACE_DIRNAME);
      fs.mkdirSync(path.join(parentDir, "dev-999999999-1"), { recursive: true }); // a run that no longer exists
      fs.writeFileSync(path.join(parentDir, "package.json"), "{}"); // the layout before per-run folders

      const dev = await createPortalWorkspace(projectDir, { kind: "dev" });
      assert.deepEqual(
        fs.readdirSync(parentDir),
        [path.basename(dev.root)],
        "leftovers of dead runs are removed",
      );
      const build = await createPortalWorkspace(projectDir, { kind: "build" });
      assert.ok(fs.existsSync(dev.root), "a new run leaves a live run's workspace alone");
      assert.notEqual(build.root, dev.root);

      removePortalWorkspace(build);
      assert.ok(fs.existsSync(dev.root) && !fs.existsSync(build.root));
      removePortalWorkspace(dev);
      assert.ok(
        !fs.existsSync(parentDir),
        `${WORKSPACE_DIRNAME}/ goes once the last run is removed`,
      );
    } finally {
      fs.rmSync(projectDir, { recursive: true, force: true });
    }
  });

  it("should refuse an output folder that is, holds or is inside a source of the portal", async () => {
    const { outDirProblem } = await import("../src/engine/build-portal.js");
    const projectDir = path.resolve("/work/portal");
    const workspace = {
      projectDir,
      configPath: path.join(projectDir, "rapidoc.config.yaml"),
      config: {
        docs: { fullPath: path.join(projectDir, "docs") },
        theme: { css: [path.join(projectDir, "styles", "portal.css")] },
        apis: [
          {
            id: "orders",
            versions: [
              { fullPath: path.join(projectDir, "specs", "orders.yaml") },
              { isRemote: true, fullPath: null },
            ],
          },
        ],
        workflows: [{ id: "ship", fullPath: path.join(projectDir, "workflows", "ship.yaml") }],
      },
    };
    const problem = (dir) => outDirProblem(path.resolve(projectDir, dir), workspace);
    for (const ok of ["dist", "build/site", "../site", "out"]) assert.equal(problem(ok), null, ok);
    assert.match(problem("."), /is the portal's folder/);
    assert.match(problem(".."), /holds the portal's folder/);
    assert.match(problem("public"), /is the public folder/);
    assert.match(problem("docs"), /is the docs folder/);
    assert.match(problem("docs/built"), /is inside the docs folder/);
    assert.match(problem("pages"), /is the pages folder/);
    assert.match(problem("specs"), /holds the spec of the API "orders"/);
    assert.match(problem("workflows"), /holds the workflow file "ship"/);
    assert.match(problem("styles"), /holds a stylesheet/);
    assert.match(problem(".rapidoc-temp/x"), /is inside the build's own workspace/);
    assert.match(problem("node_modules"), /is node_modules/);

    // The build stops before it writes anything, and removes its workspace
    const before = fs.readdirSync(path.join(DEMO_PORTAL_DIR, "public")).sort();
    await assert.rejects(
      buildPortal(DEMO_PORTAL_DIR, { outDir: "public" }),
      /output folder "public" is the public folder/,
    );
    assert.deepEqual(fs.readdirSync(path.join(DEMO_PORTAL_DIR, "public")).sort(), before);
  });

  it("should build the Petstore fixture into static HTML and leave no files behind", async () => {
    // layout.test.js reuses this build when both run in one test run (helpers/fixture-build.js)
    const { dir: outDir, shared } = fixtureBuildDir();
    const projectBefore = listTree(DEMO_PORTAL_DIR);
    try {
      const result = await buildPortal(DEMO_PORTAL_DIR, { outDir });

      assert.equal(result.success, true);
      assert.equal(result.apisCount, 5);
      assert.equal(result.outDir, outDir);
      assert.ok(
        fs.existsSync(path.join(outDir, "catalog/index.html")),
        "Catalog index.html should exist",
      );
      assert.ok(
        fs.existsSync(path.join(outDir, "apis/petstore/index.html")),
        "API reference index.html should exist",
      );
      assert.ok(
        fs.existsSync(path.join(outDir, "docs/getting-started/index.html")),
        "Starlight Docs index.html should exist",
      );
      assert.ok(fs.existsSync(path.join(outDir, "search-index.json")), "Search index should exist");
      const searchIndex = JSON.parse(
        fs.readFileSync(path.join(outDir, "search-index.json"), "utf8"),
      );
      assert.equal(searchIndex.version, 1);
      assert.ok(searchIndex.records.length > 0, "the search index has records");
      assert.ok(
        fs.existsSync(path.join(outDir, "logo.svg")),
        "the project's public/ folder is copied",
      );
      // One OAuth return page for the whole portal, which every RapiDoc element uses
      assert.match(
        fs.readFileSync(path.join(outDir, "oauth-receiver.html"), "utf8"),
        /<oauth-receiver>/,
      );

      // Markdoc guides render with Starlight components
      const read = (page) => fs.readFileSync(path.join(outDir, page, "index.html"), "utf8");

      // docs/index.mdoc is the home page; the header tabs mark the current section
      const home = read("");
      assert.ok(home.includes("Petstore Developer Portal"), "docs/index.* renders at /");
      assert.ok(!home.includes("sl-sidebar-pane"), "the splash home page has no sidebar");
      assert.match(
        home,
        /class="portal-hero"[^>]*data-layout="stacked"/,
        "hero.layout reaches the hero",
      );
      const activeTab = (html) =>
        html.match(
          /<a[^>]*class="portal-tab[^"]*"[^>]*aria-current="page"[^>]*>[\s\S]*?<span>([^<]+)<\/span>/,
        )?.[1];
      assert.equal(activeTab(read("docs/store/find-a-pet")), "Documentation");
      assert.equal(activeTab(read("apis/petstore")), "Petstore API");

      // Docs pages link their neighbours in the portal's own pagination bar: a quiet previous button
      // and a card for the next page
      const paginatedPage = read("docs/store/find-a-pet");
      assert.match(
        paginatedPage,
        /<nav class="portal-pagination[^"]*"[^>]*aria-label="Previous and next pages"/,
      );
      assert.match(
        paginatedPage,
        /<a href="\/docs\/guides\/order-a-pet\/?" rel="prev" class="portal-pagination-link is-prev[^"]*" aria-label="Previous: Order a Pet"/,
      );
      assert.match(
        paginatedPage,
        /<a href="\/docs\/store\/pet-statuses\/?" rel="next" class="portal-pagination-link is-next is-card[^"]*"[^>]*><span class="sr-only[^"]*"[^>]*>Next<\/span><span class="portal-pagination-title[^"]*"[^>]*>Pet Statuses<\/span>/,
      );
      assert.ok(!paginatedPage.includes('class="pagination-links'));

      // Without `rapidoc.show-method-in-nav-bar`, the API sidebar shows each method as colored text
      const petstore = read("apis/petstore");
      assert.match(
        petstore,
        /<span class="nav-method as-colored-text (get|post|put|patch|delete)">/,
      );
      assert.ok(!petstore.includes('class="nav-method as-colored-block'));
      assert.equal(
        activeTab(read("apis/appointments")),
        "API Catalog",
        "an API without a tab belongs to the catalog tab",
      );

      // A versioned API: the default version at /apis/appointments, the others under /apis/appointments/<version>, a picker
      const appointments = read("apis/appointments");
      assert.ok(appointments.includes('spec-url="/specs/appointments.yaml"'));
      assert.match(
        appointments,
        /<select id="portal-api-version-select">/,
        "the overview has no active tag",
      );
      assert.deepEqual(
        [
          ...appointments
            .match(/<select id="portal-api-version-select">.*?<\/select>/s)[0]
            .matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g),
        ].map((m) => [m[1], m[2]]),
        [
          ["/apis/appointments", "2.0.0"],
          ["/apis/appointments/v1", "1.0.0"],
        ],
        "one option per version, labelled with info.version",
      );
      assert.ok(
        !appointments.includes('class="portal-api-version-note"'),
        "no note on the default version",
      );
      const appointmentsV1 = read("apis/appointments/v1/text-reminders");
      assert.ok(appointmentsV1.includes('spec-url="/specs/appointments/v1.yaml"'));
      assert.ok(
        appointmentsV1.includes('href="/apis/appointments/v1/bookings"'),
        "sidebar links stay in the version",
      );
      assert.match(
        appointmentsV1,
        /portal-api-version-note[\s\S]*You.re viewing 1\.0\.0[\s\S]*href="\/apis\/appointments"/,
      );
      assert.equal(activeTab(appointmentsV1), "API Catalog");
      assert.match(
        read("apis/appointments/v2/bookings"),
        /location\.replace\(redirectTo \+ location\.hash\)/,
      );
      assert.ok(
        read("apis/appointments/v2/bookings").includes('"/apis/appointments/bookings"'),
        "the pinned default version redirects",
      );
      for (const spec of ["appointments.yaml", "appointments/v2.yaml", "appointments/v1.yaml"]) {
        assert.ok(fs.existsSync(path.join(outDir, "specs", spec)), `specs/${spec} is published`);
      }
      assert.ok(read("catalog").includes("2 versions"));
      assert.ok(read("apis").includes("/catalog"), "/apis redirects to the catalog");
      assert.equal(activeTab(home), undefined);

      // The documentation tab's sidebar, with an autogenerated group
      const findAPet = read("docs/store/find-a-pet");
      assert.ok(findAPet.includes("Pet Shop"));
      assert.ok(
        findAPet.includes('href="/docs/support/faq/"'),
        "autogenerate: support lists the folder",
      );
      // A top-level group's `icon` is in its label, whether the group stays open or can be closed
      const label = (text) =>
        findAPet
          .match(/<(p|summary) class="portal-sidebar-label[^]*?<\/\1>/g)
          .find((html) => html.includes(`>${text}</span>`));
      assert.match(label("Clinic"), /^<p [^]*<svg[^>]*portal-sidebar-icon/);
      assert.match(label("Support"), /^<summary [^]*<svg[^>]*portal-sidebar-icon/);
      assert.ok(!label("Pet Shop").includes("portal-sidebar-icon"), "no icon, none drawn");
      const fulfillment = read("docs/guides/book-a-checkup");
      assert.ok(
        fulfillment.includes('class="portal-callout" role="note" data-type="info"'),
        "{% callout %} renders as a portal callout",
      );
      assert.ok(!fulfillment.includes('<aside class="starlight-aside'), "no Starlight asides");
      assert.ok(
        read("docs/store/pet-statuses").includes('data-type="tip"'),
        "a :::tip block in MDX renders as a portal callout",
      );
      const auth = read("docs/authentication");
      assert.ok(
        auth.includes('data-type="lock"') && auth.includes("Keep live keys secret"),
        "Zudoku's :::lock{title} in Markdown too",
      );
      assert.ok(fulfillment.includes("<starlight-tabs"), "{% tabs %} renders as Starlight tabs");
      assert.ok(fulfillment.includes("sl-steps"), "{% steps %} renders as Starlight steps");
      assert.ok(!fulfillment.includes("{%"), "no unrendered Markdoc tags");
      assert.ok(read("docs/guides/care-plans").includes("Gold Plan"));

      // {% api-operation %}: a <rapi-doc-mini> showing one operation, and the bundle only where it is used
      const orderAPet = read("docs/guides/order-a-pet");
      assert.equal(orderAPet.match(/<rapi-doc-mini/g)?.length, 2);
      assert.ok(orderAPet.includes('spec-url="/specs/petstore.yaml"'));
      assert.ok(
        orderAPet.includes('oauth-receiver="/oauth-receiver.html"'),
        "embeds return to the one OAuth page",
      );
      assert.ok(
        read("apis/petstore").includes('oauth-receiver="/oauth-receiver.html"'),
        "API pages too",
      );
      // rapidoc: of the portal, and an API's own over it
      assert.match(read("apis/petstore"), /<rapi-doc[^>]* schema-style="tree"/);
      assert.match(read("apis/billing"), /<rapi-doc[^>]* schema-style="table"/);
      assert.match(read("apis/billing"), /<rapi-doc[^>]* scale="lg"/);
      // rapidoc.language: the page, its sidebar and its pre-rendered content; other APIs stay in English
      assert.match(read("apis/billing"), /<rapi-doc[^>]* language="de"/);
      assert.ok(read("apis/billing").includes("Überblick"), "the sidebar is in German");
      assert.ok(read("apis/billing").includes("Antwort"), "and the content");
      assert.ok(!read("apis/petstore").includes("Überblick"));
      assert.ok(orderAPet.includes('filter-operations="POST /store/order"'));
      assert.equal(
        orderAPet.match(/paths-expanded="false"/g)?.length,
        1,
        "collapsed=true shows only the operation's header",
      );
      assert.ok(orderAPet.includes("/assets/rapidoc-min.js"), "pages with an embed load RapiDoc");
      assert.ok(fulfillment.includes('spec-url="/specs/clinic.json"'), "an embed of another API");
      assert.ok(
        !read("docs/authentication").includes("/assets/rapidoc-min.js"),
        "pages without an embed do not load RapiDoc",
      );

      // {% card-grid %}: three columns by default, `columns` sets another count
      assert.match(
        read("docs/guides/care-plans"),
        /<div class="portal-card-grid[^"]*" style="--portal-grid-columns: 3"/,
      );
      assert.match(
        read("."),
        /<div class="portal-card-grid[^"]*" style="--portal-grid-columns: 2"/,
        "columns=2 on the home page",
      );

      // No site.url: no canonical links and no sitemap on a made-up domain
      assert.ok(!orderAPet.includes('rel="canonical"'), "no canonical link without site.url");
      assert.ok(!read("catalog").includes("developer.portal"));
      assert.deepEqual(
        fs.readdirSync(outDir).filter((name) => name.startsWith("sitemap")),
        [],
        "no sitemap without site.url",
      );

      // {% workflow %}: a <rapi-flow> with the build-time SVG inside as fallback content
      assert.ok(orderAPet.includes("portal-workflow not-content"), "the workflow figure");
      assert.ok(orderAPet.includes('data-document="order-a-pet"'));
      assert.match(
        orderAPet,
        /<rapi-flow[^>]* arazzo-url="\/workflows\/order-a-pet\.arazzo\.yaml"[^>]* workflow-id="orderPet"/,
        "the runner, for that workflow",
      );
      assert.match(orderAPet, /<rapi-flow[^>]* color-scheme="auto"/, "follows the portal theme");
      assert.match(
        orderAPet,
        /<rapi-flow[^>]* view="minimal"[^>]* show-info="false"[^>]* show-view-picker="true"[^>]* animate="tour"/,
        "the tag's view, show-info, show-view-picker and animate are passed on",
      );
      assert.ok(orderAPet.includes('data-step-id="findPet"'), "the fallback is inline SVG");
      assert.ok(
        orderAPet.indexOf('data-step-id="findPet"') > orderAPet.indexOf("<rapi-flow"),
        "the fallback is inside <rapi-flow>",
      );
      assert.ok(orderAPet.includes("/pet/findByStatus"), "steps show their path");
      assert.equal(
        orderAPet.match(/<script type="module" src="\/assets\/rapidoc-flow-min\.js">/g)?.length,
        1,
        "the page loads the <rapi-flow> bundle",
      );
      assert.ok(
        !fulfillment.includes("rapidoc-flow-min.js"),
        "pages without a workflow do not load it",
      );
      assert.ok(fs.existsSync(path.join(outDir, "workflows", "order-a-pet.arazzo.yaml")));
      assert.ok(fs.existsSync(path.join(outDir, "assets", "rapidoc-flow-min.js")));

      // MCP manifests for rapidoc serve's /mcp: one per API, one per workflow file
      const petstoreMcp = JSON.parse(
        fs.readFileSync(path.join(outDir, "mcp/petstore.json"), "utf8"),
      );
      assert.equal(petstoreMcp.manifestVersion, 1);
      assert.ok(
        petstoreMcp.tools.every((tool) => tool.name.startsWith("petstore_")),
        "tool names carry the API id",
      );
      assert.equal(result.mcp.apis.petstore.tools, petstoreMcp.tools.length);
      const orderMcp = JSON.parse(
        fs.readFileSync(path.join(outDir, "mcp/workflows/order-a-pet.json"), "utf8"),
      );
      assert.deepEqual(
        orderMcp.tools.map((tool) => tool.name),
        ["order_pet"],
      );
      assert.ok(orderMcp.tools[0].workflow, "a workflow tool");
      assert.deepEqual(orderMcp.apis, { petstore: "petstore" });
      assert.deepEqual(result.mcp.workflows["order-a-pet"].apis, ["petstore"]);

      // Pages do not name the tooling they are built with
      assert.ok(
        fs.readdirSync(path.join(outDir, "_rapidoc/assets")).length > 0,
        "build assets are under /_rapidoc/assets/",
      );
      for (const page of ["", "docs/store/find-a-pet", "catalog", "apis/petstore"]) {
        const html = read(page);
        assert.ok(!/<meta[^>]*name="generator"/.test(html), `no generator meta tag on /${page}`);
        assert.ok(!html.includes("/_astro/"), `no /_astro/ paths on /${page}`);
      }

      assert.deepEqual(
        listTree(DEMO_PORTAL_DIR),
        projectBefore,
        "build must not add or remove files in the project",
      );
      if (shared) markFixtureBuildDone(outDir);
    } finally {
      if (!shared) fs.rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("should show a notice for an api-operation embed of an unknown API, and need site.url for canonical links and the sitemap", async (t) => {
    // Not the OS temp folder: Astro only compiles .astro files that share a parent folder with the root.
    const tmpRoot = fileURLToPath(new URL("./.test-tmp/", import.meta.url));
    fs.mkdirSync(tmpRoot, { recursive: true });
    const projectDir = fs.mkdtempSync(path.join(tmpRoot, "embed-"));
    const outDir = path.join(projectDir, "dist");
    try {
      fs.mkdirSync(path.join(projectDir, "docs"));
      fs.mkdirSync(path.join(projectDir, "specs"));
      fs.writeFileSync(
        path.join(projectDir, "specs/pets.yaml"),
        "openapi: 3.1.0\ninfo: { title: Pets, version: 1.0.0 }\npaths:\n  /pets:\n    get: { operationId: listPets, responses: { '200': { description: OK } } }\n",
      );
      fs.writeFileSync(
        path.join(projectDir, "rapidoc.config.yaml"),
        "site: { title: Acme }\napis:\n  - { id: pets, spec: ./specs/pets.yaml }\n",
      );
      fs.writeFileSync(
        path.join(projectDir, "docs/guide.mdoc"),
        '# Guide\n\n{% api-operation api-id="orders" path="/orders" method="post" /%}\n\n{% api-operation api-id="pets" operation-id="feedPet" /%}\n\n{% partial file="_partials/key.mdoc" /%}\n',
      );
      // Partials: in the pages that include them, home page too, and no pages themselves
      fs.mkdirSync(path.join(projectDir, "docs/_partials"));
      fs.writeFileSync(
        path.join(projectDir, "docs/_partials/key.mdoc"),
        '{% callout type="tip" title="Keys" %}\nSHARED-KEY-NOTE\n{% /callout %}\n',
      );
      fs.writeFileSync(path.join(projectDir, "docs/_partials/more.mdx"), "SHARED-MDX-NOTE\n");
      fs.writeFileSync(path.join(projectDir, "docs/_draft.md"), "# Draft\n");
      fs.writeFileSync(
        path.join(projectDir, "docs/index.mdoc"),
        '# Home\n\n{% partial file="_partials/key.mdoc" /%}\n',
      );
      fs.writeFileSync(
        path.join(projectDir, "docs/mdx.mdx"),
        "# MDX\n\nimport More from './_partials/more.mdx';\n\n<More />\n",
      );

      const log = t.mock.method(console, "log", () => {});
      await buildPortal(projectDir, { outDir });
      const notes = log.mock.calls
        .map((call) => String(call.arguments[0]))
        .filter((line) => line.includes("no site.url"));
      log.mock.restore();
      assert.equal(notes.length, 1, "one note that canonical links and the sitemap need site.url");
      const guide = fs.readFileSync(path.join(outDir, "docs/guide/index.html"), "utf8");
      assert.ok(guide.includes("API operation not found"), "an unknown API id shows a notice");
      assert.match(guide, /has no operation with[^]*?>feedPet</, "so does an unknown operation id");

      const read = (file) => fs.readFileSync(path.join(outDir, file), "utf8");
      assert.ok(guide.includes("SHARED-KEY-NOTE") && guide.includes("portal-callout"));
      assert.ok(read("index.html").includes("SHARED-KEY-NOTE"), "a partial in the home page");
      assert.ok(read("docs/mdx/index.html").includes("SHARED-MDX-NOTE"), "an imported .mdx");
      assert.ok(
        read("docs/guide.md").includes("SHARED-KEY-NOTE"),
        "a partial in the Markdown copy",
      );
      const index = read("search-index.json");
      assert.ok(index.includes("SHARED-KEY-NOTE"), "a partial's text is found in search");
      for (const name of ["_partials", "_draft"]) {
        assert.ok(!index.includes(`/docs/${name}`), `${name} is not in search`);
        assert.ok(!read("llms.txt").includes(name), `${name} is not in llms.txt`);
        assert.ok(!fs.existsSync(path.join(outDir, "docs", name)), `${name} has no page`);
      }

      // With site.url: canonical links and a sitemap on that address, and no note
      fs.writeFileSync(
        path.join(projectDir, "rapidoc.config.yaml"),
        "site: { title: Acme, url: 'https://dev.acme.test' }\napis:\n  - { id: pets, spec: ./specs/pets.yaml }\n",
      );
      const quiet = t.mock.method(console, "log", () => {});
      await buildPortal(projectDir, { outDir });
      const noted = quiet.mock.calls.some((call) => String(call.arguments[0]).includes("site.url"));
      quiet.mock.restore();
      assert.ok(!noted, "no note with site.url");
      assert.ok(
        fs
          .readFileSync(path.join(outDir, "docs/guide/index.html"), "utf8")
          .includes('<link rel="canonical" href="https://dev.acme.test/docs/guide/"'),
      );
      assert.ok(fs.existsSync(path.join(outDir, "sitemap-index.xml")));
      assert.ok(
        fs
          .readFileSync(path.join(outDir, "sitemap-0.xml"), "utf8")
          .includes("https://dev.acme.test/docs/guide/"),
      );
      assert.ok(
        !guide.includes("/assets/rapidoc-min.js"),
        "pages without a working embed do not load RapiDoc",
      );
    } finally {
      fs.rmSync(projectDir, { recursive: true, force: true });
    }
  });

  it("stops on a broken link, or builds with a warning (docs.brokenLinks)", async (t) => {
    const projectDir = path.join(__dirname, `.links-project-${process.pid}`);
    t.after(() => fs.rmSync(projectDir, { recursive: true, force: true }));
    fs.mkdirSync(path.join(projectDir, "docs"), { recursive: true });
    fs.writeFileSync(
      path.join(projectDir, "docs/intro.md"),
      "---\ntitle: Intro\nlastUpdated: 2026-02-01\n---\n\n[Gone](/docs/gone/), [Part](#part)\n\n## Part\n",
    );
    const configure = (docs) =>
      fs.writeFileSync(
        path.join(projectDir, "rapidoc.config.yaml"),
        `site: { title: Links, noindex: true }\nnavigation: [{ label: Docs, items: [intro] }]\n${docs}`,
      );
    const outDir = path.join(projectDir, "dist");

    configure("");
    await assert.rejects(buildPortal(projectDir), (err) => {
      assert.match(
        err.message,
        /^1 broken link:\n {2}docs\/intro\.md: \/docs\/gone\/ \(no such page\)/,
      );
      assert.match(err.message, /docs\.brokenLinks/);
      return true;
    });
    assert.equal(fs.existsSync(outDir), false, "no output left to deploy");

    configure("docs: { brokenLinks: warn }\n");
    const warn = t.mock.method(console, "warn", () => {});
    await buildPortal(projectDir);
    assert.ok(warn.mock.calls.some(({ arguments: [line] }) => /1 broken link:/.test(line)));
    const html = fs.readFileSync(path.join(outDir, "docs/intro/index.html"), "utf8");
    assert.match(html, /<time datetime="2026-02-01T00:00:00\.000Z"/);
  });
});
