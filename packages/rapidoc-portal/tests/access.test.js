import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPortal, ConfigError, resolveConfig } from "../src/index.js";
import { compilePattern, createZoneMatcher, normalizeAccess } from "../src/access/rules.js";
import {
  AccessRuleError,
  ApiPageAccessError,
  splitOutput,
  urlOfFile,
} from "../src/access/split-output.js";
import { contrast } from "../src/engine/accent-colors.js";
import { createStarlightOptions } from "../src/engine/starlight-options.js";
import { findChromeExecutable, launchTestBrowser } from "../../../tests/helpers/test-harness.js";

const DEMO_PORTAL_DIR =
  process.env.RAPIDOC_DEMO_PORTAL_DIR ??
  fileURLToPath(new URL("./fixtures/petstore", import.meta.url));
// Projects that are built must share a parent folder with this package (Astro compiles .astro files only
// there), so the copy goes into tests/.test-tmp/ (git-ignored), not the OS temp folder.
const TEST_TMP = fileURLToPath(new URL("./.test-tmp/", import.meta.url));

const AUTH = { issuer: "https://idp.example.com", clientId: "portal-web" };

function problemsOf(raw) {
  try {
    resolveConfig(raw, "/tmp");
  } catch (err) {
    assert.ok(err instanceof ConfigError, err.message);
    return err.problems;
  }
  assert.fail("config should be rejected");
}

function writeTree(dir, files) {
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
}

describe("access rules", () => {
  it("matches * within one segment and ** across any number, ignoring a trailing slash", () => {
    const docs = compilePattern("/docs/internal/**");
    assert.ok(docs.test("/docs/internal"));
    assert.ok(docs.test("/docs/internal/a/b"));
    assert.ok(!docs.test("/docs/internal-x"));
    const one = compilePattern("/apis/*/v1");
    assert.ok(one.test("/apis/billing/v1"));
    assert.ok(!one.test("/apis/billing/x/v1"));
    assert.ok(compilePattern("/docs/a/").test("/docs/a"));
    assert.ok(compilePattern("/**").test(""), "/** covers the home page");
    assert.ok(
      compilePattern("/a.b").test("/a.b") && !compilePattern("/a.b").test("/axb"),
      "dots are literal",
    );
  });

  it("gives every path the zone of the first matching rule, else the default", () => {
    const access = normalizeAccess({
      default: "signed-in",
      rules: [
        { path: "/docs/partners/faq", allow: "public" },
        { path: "/docs/partners/**", allow: { groups: ["partners"] } },
        { path: "/docs/unused/**", allow: "public" },
      ],
    });
    const { zoneOf, matched } = createZoneMatcher(access);
    assert.equal(zoneOf("/docs/partners/faq/"), "public");
    assert.match(zoneOf("/docs/partners/pricing"), /^m-[0-9a-f]{10}$/);
    assert.equal(zoneOf("/docs/other"), "signed-in");
    assert.equal(zoneOf("/docs/partners/faq#section"), "public", "query and hash are ignored");
    assert.deepEqual([...matched].sort(), [0, 1]);
    assert.equal(access.enabled, true);
    assert.equal(normalizeAccess({}).enabled, false, "everything public: nothing to protect");
  });

  it("gives equal allows one zone, whatever the order of groups", () => {
    const access = normalizeAccess({
      rules: [
        { path: "/a", allow: { groups: ["x", "y"] } },
        { path: "/b", allow: { groups: ["y", "x", "x"] } },
      ],
    });
    assert.equal(access.rules[0].zone, access.rules[1].zone);
    assert.equal(Object.keys(access.zones).length, 2);
  });
});

describe("auth and access in rapidoc.config.yaml", () => {
  it("fills in auth defaults and publishes specs at /specs/<api id><ext>", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-access-config-"));
    try {
      writeTree(dir, {
        "specs/orders-v2.yaml":
          "openapi: 3.1.0\ninfo: { title: Orders, version: 1.0.0 }\npaths: {}\n",
      });
      const config = resolveConfig(
        {
          site: { title: "Acme" },
          apis: [
            { id: "orders", spec: "./specs/orders-v2.yaml" },
            { id: "remote", spec: "https://example.com/openapi.json" },
          ],
          auth: AUTH,
        },
        dir,
      );
      assert.deepEqual(config.auth, {
        provider: "oidc",
        issuer: AUTH.issuer,
        clientId: AUTH.clientId,
        scopes: ["openid", "profile", "email"],
        claims: { groups: "groups" },
        session: { maxAge: "8h" },
        logout: "local",
        label: "Sign in",
        audience: null,
        tryIt: false,
        picture: true,
      });
      assert.equal(config.apis[0].specUrl, "/specs/orders.yaml");
      assert.equal(config.apis[1].specUrl, "https://example.com/openapi.json");
      assert.equal(config.access.enabled, false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects protection without sign-in, reserved paths and malformed rules", () => {
    assert.deepEqual(problemsOf({ site: { title: "A" }, access: { default: "signed-in" } }), [
      'access.default: needs "auth"; who is signed in is only known when sign-in is configured',
    ]);
    assert.deepEqual(
      problemsOf({
        site: { title: "A" },
        auth: AUTH,
        access: {
          rules: [
            { path: "/_rapidoc/assets/**", allow: "signed-in" },
            { path: "/_rapidoc", allow: "public" },
          ],
        },
        redirects: [{ from: "/_rapidoc/old", to: "/" }],
      }),
      [
        "access.rules[0].path: /_rapidoc/ holds no page content and is always public",
        "access.rules[1].path: /_rapidoc/ holds no page content and is always public",
        "redirects[0].from: /_rapidoc/ is reserved for the portal",
      ],
    );
    assert.deepEqual(
      problemsOf({
        site: { title: "A" },
        auth: AUTH,
        access: { rules: [{ path: "/a", allow: {} }] },
      }),
      ["access.rules[0].allow: needs groups or emails"],
    );
    assert.deepEqual(
      problemsOf({ site: { title: "A" }, auth: { ...AUTH, session: { maxAge: "8 hours" } } }),
      ["auth.session.maxAge: use a number and a unit: 30m, 8h, 7d"],
    );
    assert.ok(
      problemsOf({ site: { title: "A" }, auth: { ...AUTH, clientSecret: "x" } })[0].includes(
        'unknown key "clientSecret"',
      ),
      "no secrets in the config",
    );
  });

  it("merges one Pagefind bundle per protected zone into Starlight search", () => {
    const config = resolveConfig(
      {
        site: { title: "A" },
        auth: AUTH,
        access: { default: "signed-in", rules: [{ path: "/docs/a/**", allow: { groups: ["g"] } }] },
      },
      "/tmp",
    );
    const zones = Object.keys(config.access.zones);
    assert.deepEqual(
      createStarlightOptions(config).pagefind.mergeIndex.map((m) => m.bundlePath),
      zones.map((zone) => `/_rapidoc/search/${zone}/pagefind/`),
    );
    assert.equal(
      createStarlightOptions(resolveConfig({ site: { title: "A" } }, "/tmp")).pagefind,
      true,
    );
  });
});

describe("splitting a build for rapidoc serve", () => {
  const page = (body) => `<html><body><main data-pagefind-body>${body}</main></body></html>`;

  /** <tmp>/project/specs/billing.json and the build output <tmp>/project/dist/ with these files. */
  function fakeBuild(files) {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-split-"));
    writeTree(project, {
      "specs/billing.json":
        '{"openapi":"3.1.0","info":{"title":"Billing","version":"1"},"paths":{}}',
    });
    const dir = path.join(project, "dist");
    writeTree(dir, files);
    return dir;
  }

  function configFor(dir, access, extra = {}) {
    return resolveConfig(
      {
        site: { title: "Acme", url: "https://dev.acme.test", logo: { src: "/logo.svg" } },
        apis: [
          { id: "billing", spec: "./specs/billing.json" },
          { id: "partner", spec: "https://partner.example.com/openapi.json" },
        ],
        auth: AUTH,
        access,
        search: false,
        ...extra,
      },
      path.dirname(dir),
    );
  }

  it("maps built files to URLs", () => {
    assert.equal(urlOfFile("index.html"), "/");
    assert.equal(urlOfFile("docs/a/index.html"), "/docs/a/");
    assert.equal(urlOfFile("specs/x.json"), "/specs/x.json");
  });

  it("moves protected files out of the public folder and records their zones", async () => {
    const dir = fakeBuild({
      "index.html": page(`Home <rapi-doc-mini spec-url="/specs/billing.json"></rapi-doc-mini>`),
      "logo.svg": "<svg/>",
      "docs/billing/index.html": page("Billing secrets"),
      "apis/billing/index.html": page("Billing API"),
      "specs/billing.json": "{}",
      "_rapidoc/assets/app.js": "x",
      "sitemap-0.xml":
        "<urlset><url><loc>https://dev.acme.test/</loc></url><url><loc>https://dev.acme.test/docs/billing/</loc></url><url><loc>https://dev.acme.test/_rapidoc/access-denied/</loc></url></urlset>",
      "search-index.json": JSON.stringify({
        version: 1,
        records: [{ url: "/" }, { url: "/docs/billing#a" }],
      }),
    });
    try {
      const config = configFor(dir, {
        default: "signed-in",
        rules: [
          { path: "/", allow: "public" },
          { path: "/docs/billing/**", allow: { groups: ["billing-team"] } },
          { path: "/apis/billing/**", allow: { groups: ["billing-team"] } },
          { path: "/apis/partner/**", allow: "signed-in" },
          { path: "/sitemap-*.xml", allow: "public" },
        ],
      });
      // /apis/partner has no built page in this fake build, so that rule would match nothing.
      writeTree(dir, { "apis/partner/index.html": page("Partner API") });
      const result = await splitOutput(dir, config);

      assert.deepEqual(fs.readdirSync(dir).sort(), ["protected", "public", "rapidoc-server.json"]);
      const billingZone = config.access.rules[1].zone;
      const manifest = JSON.parse(fs.readFileSync(path.join(dir, "rapidoc-server.json"), "utf8"));
      assert.deepEqual(manifest.files, {
        "apis/billing/index.html": billingZone,
        "apis/partner/index.html": "signed-in",
        "docs/billing/index.html": billingZone,
        "specs/billing.json": billingZone,
      });
      assert.deepEqual(manifest.access.groups, ["billing-team"]);
      assert.equal(manifest.auth.issuer, AUTH.issuer);
      assert.ok(
        fs.existsSync(path.join(dir, "public/logo.svg")),
        "the logo stays public even with default signed-in",
      );
      assert.ok(fs.existsSync(path.join(dir, "public/_rapidoc/assets/app.js")));

      const sitemap = fs.readFileSync(path.join(dir, "public/sitemap-0.xml"), "utf8");
      assert.ok(sitemap.includes("https://dev.acme.test/</loc>"));
      assert.ok(!sitemap.includes("/docs/billing/") && !sitemap.includes("/_rapidoc/"));

      const publicIndex = JSON.parse(
        fs.readFileSync(path.join(dir, "public/search-index.json"), "utf8"),
      );
      assert.deepEqual(publicIndex.records, [{ url: "/" }]);
      const zoneIndex = JSON.parse(
        fs.readFileSync(
          path.join(dir, `protected/_rapidoc/search/${billingZone}/search-index.json`),
          "utf8",
        ),
      );
      assert.deepEqual(zoneIndex.records, [{ url: "/docs/billing#a" }]);

      assert.equal(result.protectedPages, 3);
      assert.deepEqual(result.warnings, [
        'API "partner" is protected but its spec is a URL (https://partner.example.com/openapi.json); the browser fetches it from there, so protect it there.',
        '/ is public but embeds an operation of the protected API "billing"; readers without access see an error there.',
      ]);
    } finally {
      fs.rmSync(path.dirname(dir), { recursive: true, force: true });
    }
  });

  it("fails on a rule that matches nothing, so a typo cannot leave content public", async () => {
    const dir = fakeBuild({ "docs/partners/index.html": page("Partners") });
    try {
      const config = configFor(dir, { rules: [{ path: "/docs/partner/**", allow: "signed-in" }] });
      await assert.rejects(splitOutput(dir, config), (err) => {
        assert.ok(err instanceof AccessRuleError);
        assert.match(err.message, /access\.rules\[0\]\.path: \/docs\/partner\/\*\*/);
        return true;
      });
    } finally {
      fs.rmSync(path.dirname(dir), { recursive: true, force: true });
    }
  });

  it("fails when a protected API has tag pages that more readers may open, unless a rule is for them", async () => {
    const apiPage = '<html><rapi-doc spec-url="/specs/billing.yaml"></rapi-doc></html>';
    const split = async (access) => {
      const dir = fakeBuild({
        "apis/billing/index.html": apiPage,
        "apis/billing/refunds/index.html": apiPage,
        "specs/billing.yaml": "openapi: 3.1.0",
      });
      try {
        return (await splitOutput(dir, configFor(dir, access))).warnings.join("\n");
      } finally {
        fs.rmSync(path.dirname(dir), { recursive: true, force: true });
      }
    };
    const api = { path: "/apis/billing", allow: { groups: ["finance"] } };
    const refused = [
      { rules: [api] },
      { default: "signed-in", rules: [api] },
      { rules: [api, { path: "/**", allow: "public" }] }, // the same as a default
    ];
    for (const access of refused) {
      await assert.rejects(split(access), (err) => {
        assert.ok(err instanceof ApiPageAccessError, err.message);
        assert.match(err.message, /\/apis\/billing\/refunds.*use path: \/apis\/billing\/\*\*/);
        return true;
      });
    }
    const all = { ...api, path: "/apis/billing/**" };
    assert.doesNotMatch(await split({ rules: [all] }), /refunds/);
    const open = { path: "/apis/billing/refunds", allow: "public" };
    assert.match(await split({ rules: [open, all] }), /refunds\/? is public by a rule of its own/);
  });
});

describe("building a portal with sign-in", () => {
  let projectDir;
  let outDir;
  let result;

  before(async () => {
    projectDir = path.join(TEST_TMP, `demo-auth-${process.pid}`);
    fs.rmSync(projectDir, { recursive: true, force: true });
    fs.cpSync(DEMO_PORTAL_DIR, projectDir, {
      recursive: true,
      filter: (src) => !/[\\/](dist|node_modules|\.git|\.rapidoc-temp)$/.test(src),
    });
    fs.appendFileSync(
      path.join(projectDir, "rapidoc.config.yaml"),
      [
        "auth:",
        "  issuer: https://idp.example.com",
        "  clientId: portal-web",
        "  tryIt: true",
        "access:",
        "  rules:",
        "    - path: /docs/staff/**",
        "      allow:",
        "        groups: [staff]",
        "    - path: /apis/appointments/**",
        "      allow: signed-in",
        "",
      ].join("\n"),
    );
    outDir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-portal-auth-build-"));
    result = await buildPortal(projectDir, { outDir });
  });

  after(() => {
    fs.rmSync(projectDir, { recursive: true, force: true });
    fs.rmSync(outDir, { recursive: true, force: true });
    try {
      fs.rmdirSync(TEST_TMP);
    } catch {
      // another test run still uses it
    }
  });

  it("splits the output into public and protected folders with a server manifest", () => {
    assert.deepEqual(fs.readdirSync(outDir).sort(), [
      "mcp",
      "protected",
      "public",
      "rapidoc-server.json",
    ]);
    assert.equal(
      result.access.protectedPages,
      17,
      "3 staff docs + every version of the appointments API: v2 (5 pages, one for the operations without a tag, and 5 redirects from /apis/appointments/v2) and v1 (4)",
    );
    assert.ok(fs.existsSync(path.join(outDir, "protected/docs/staff/refunds/index.html")));
    assert.ok(
      fs.existsSync(path.join(outDir, "protected/apis/appointments/v1/index.html")),
      "a rule on /apis/<id>/** covers every version",
    );
    for (const spec of ["appointments.yaml", "appointments/v2.yaml", "appointments/v1.yaml"]) {
      assert.ok(
        fs.existsSync(path.join(outDir, "protected/specs", spec)),
        `the spec ${spec} follows its version's pages`,
      );
    }
    assert.ok(fs.existsSync(path.join(outDir, "protected/apis/appointments/general/index.html")));
    assert.ok(fs.existsSync(path.join(outDir, "public/specs/petstore.yaml")));
    assert.ok(fs.existsSync(path.join(outDir, "public/_rapidoc/access-denied/index.html")));
    assert.ok(fs.existsSync(path.join(outDir, "public/_rapidoc/sign-in-error/index.html")));
    assert.ok(
      fs.existsSync(path.join(outDir, "public/oauth-receiver.html")),
      "RapiDoc's OAuth return page stays public",
    );
    assert.ok(
      fs.readdirSync(path.join(outDir, "public/_rapidoc/assets")).length > 0,
      "build assets stay public",
    );
    assert.ok(!fs.existsSync(path.join(outDir, "protected/_rapidoc/assets")));
    assert.ok(
      fs.existsSync(
        path.join(outDir, "protected/_rapidoc/search/_empty/pagefind/pagefind-entry.json"),
      ),
    );
  });

  it("records the MCP manifests with each API's zone in the server manifest", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(outDir, "rapidoc-server.json"), "utf8"));
    assert.equal(manifest.mcp.apis.petstore.zone, "public");
    assert.equal(manifest.mcp.apis.petstore.file, "mcp/petstore.json");
    assert.equal(manifest.mcp.apis.appointments.zone, "signed-in", "the default version's zone");
    assert.ok(manifest.mcp.apis.appointments.tools > 0);
    assert.deepEqual(manifest.mcp.workflows["order-a-pet"].apis, ["petstore"]);
    assert.equal(manifest.mcp.workflows["order-a-pet"].file, "mcp/workflows/order-a-pet.json");
    for (const entry of [
      ...Object.values(manifest.mcp.apis),
      ...Object.values(manifest.mcp.workflows),
    ]) {
      assert.ok(
        fs.existsSync(path.join(outDir, entry.file)),
        `${entry.file} is written next to the site`,
      );
    }
    assert.equal(
      result.mcp.apis.appointments.zone,
      undefined,
      "zones live in the server manifest only",
    );
  });

  it("leaves no protected text anywhere in the public folder", () => {
    const secret = "chewed the invoice"; // docs/staff/refunds.md
    const leaks = fs
      .readdirSync(path.join(outDir, "public"), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name))
      .filter((file) => fs.readFileSync(file, "utf8").includes(secret));
    assert.deepEqual(leaks, []);
    assert.ok(
      fs
        .readFileSync(path.join(outDir, "protected/docs/staff/refunds/index.html"), "utf8")
        .includes(secret),
    );
  });

  it("protects a page as Markdown with the page, and lists only public pages and APIs for LLMs", () => {
    assert.ok(
      fs.existsSync(path.join(outDir, "protected/docs/staff/refunds.md")),
      "protected .md next to the protected page",
    );
    assert.ok(!fs.existsSync(path.join(outDir, "public/docs/staff/refunds.md")));
    assert.ok(fs.existsSync(path.join(outDir, "public/docs/getting-started.md")));
    const llms = fs.readFileSync(path.join(outDir, "public/llms.txt"), "utf8");
    assert.ok(!llms.includes("/docs/staff/"), "no protected pages in llms.txt");
    assert.ok(!llms.includes("/specs/appointments"), "no protected API in llms.txt");
    assert.ok(llms.includes("/docs/getting-started.md"));
    assert.ok(fs.existsSync(path.join(outDir, "public/llms-full.txt")));

    // The assistants can't sign in, so protected pages don't offer them.
    const isProtected = fs.readFileSync(
      path.join(outDir, "protected/docs/staff/refunds/index.html"),
      "utf8",
    );
    const isPublic = fs.readFileSync(
      path.join(outDir, "public/docs/getting-started/index.html"),
      "utf8",
    );
    assert.ok(isPublic.includes("Open in Claude"));
    assert.ok(
      !isProtected.includes("Open in Claude") && isProtected.includes("data-portal-copy-page"),
    );
  });

  /** Serves the build's public files, as `rapidoc serve` does for a signed-out reader. */
  async function servePublic() {
    const server = http.createServer((req, res) => {
      const { pathname } = new URL(req.url, "http://localhost");
      const file = path.join(
        outDir,
        "public",
        pathname.endsWith("/") ? `${pathname}index.html` : pathname,
      );
      if (!fs.existsSync(file)) return res.writeHead(404).end();
      const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
      res.writeHead(200, { "content-type": types[path.extname(file)] || "text/plain" });
      fs.createReadStream(file).pipe(res);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    return server;
  }

  it("gives Run workflow the reader's token, fetched for the run and again after a 401", async (t) => {
    if (!findChromeExecutable()) return t.skip("no Chrome");
    const server = await servePublic();
    const browser = await launchTestBrowser();
    try {
      const page = await browser.newPage();
      let tokens = 0;
      const sent = [];
      const json = (route, body, status = 200) =>
        route.fulfill({
          status,
          headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
          contentType: "application/json",
          body: JSON.stringify(body),
        });
      await page.route("**/_rapidoc/auth/me", (route) =>
        json(route, { user: { email: "vet@example.com" } }),
      );
      await page.route("**/_rapidoc/auth/token", (route) =>
        json(route, { access_token: `token-${++tokens}` }),
      );
      await page.route("**/_rapidoc/access/check", (route) => json(route, { locked: [] }));
      // The API refuses the first token, as when it has expired since the page loaded
      await page.route("https://petstore3.swagger.io/**", (route) => {
        const authorization = route.request().headers().authorization;
        if (route.request().method() !== "OPTIONS") sent.push(authorization);
        if (authorization === "Bearer token-1") return json(route, {}, 401);
        return json(route, route.request().method() === "GET" ? [{ id: 7 }] : { id: 1 });
      });
      await page.goto(`http://127.0.0.1:${server.address().port}/docs/guides/order-a-pet/`);
      await page.waitForSelector(".portal-workflow-sign-in");
      assert.match(await page.textContent(".portal-workflow-sign-in"), /vet@example\.com/);
      const result = await page.evaluate(async () => {
        await customElements.whenDefined("rapi-flow");
        const el = document.querySelector("rapi-flow");
        const done = new Promise((resolve) =>
          el.addEventListener("after-workflow", (e) => resolve(e.detail.result), { once: true }),
        );
        const button = () =>
          [...el.shadowRoot.querySelectorAll("button")].find((b) =>
            /run workflow/i.test(b.textContent),
          );
        while (!button() || button().disabled) await new Promise((r) => setTimeout(r, 50));
        button().click();
        return done;
      });
      assert.ok(!result.isError, JSON.stringify(result));
      // Placing an order asks for no sign-in in the spec, so it gets no token
      assert.deepEqual(sent, ["Bearer token-1", "Bearer token-2", undefined]);
    } finally {
      await browser.close();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("shows the provider's picture, and readable initials without one or with auth.picture: false", async (t) => {
    if (!findChromeExecutable()) return t.skip("no Chrome");
    const server = await servePublic();
    const browser = await launchTestBrowser();
    const PIXEL = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    try {
      const avatarOf = async (user, { colorScheme = "dark", pictures = true } = {}) => {
        const page = await browser.newPage({ colorScheme });
        const asked = [];
        await page.route(/^https:\/\//, (route) => {
          const url = route.request().url();
          asked.push(url);
          return url.endsWith("/photo.png")
            ? route.fulfill({ contentType: "image/png", body: PIXEL })
            : route.fulfill({ status: 404, body: "" });
        });
        const json = (body) => ({ contentType: "application/json", body: JSON.stringify(body) });
        await page.route("**/_rapidoc/auth/me", (route) => route.fulfill(json({ user })));
        await page.route("**/_rapidoc/access/check", (route) =>
          route.fulfill(json({ locked: [] })),
        );
        const home = `http://127.0.0.1:${server.address().port}/`;
        // What a build with auth.picture: false has: the menu without data-picture
        if (!pictures) {
          await page.route(home, async (route) => {
            const response = await route.fetch();
            const html = await response.text();
            assert.match(html, / data-picture(?=[ >=])/);
            await route.fulfill({
              response,
              body: html.replace(/ data-picture(="")?(?=[ >])/, ""),
            });
          });
        }
        await page.goto(home, { waitUntil: "networkidle" });
        const shown = await page.evaluate(() => {
          const trigger = document.querySelector(".portal-user-trigger");
          const { color, backgroundColor } = getComputedStyle(trigger);
          return {
            text: trigger.querySelector(".portal-user-avatar").textContent,
            photo: trigger.querySelector("img")?.src || "",
            colors: [color, backgroundColor],
          };
        });
        await page.close();
        return { ...shown, asked };
      };
      const picture = "https://img.example.com/photo.png";
      const [name, email, photo, broken, off, light] = await Promise.all([
        avatarOf({ name: "Jane van Doe", email: "jane@example.com" }),
        avatarOf({ name: "owner@example.com", email: "owner@example.com" }),
        avatarOf({ name: "Jane Doe", picture }),
        avatarOf({ name: "Jane Doe", picture: "https://img.example.com/gone.png" }),
        avatarOf({ name: "Jane Doe", picture }, { pictures: false }),
        avatarOf({ name: "Jane Doe" }, { colorScheme: "light" }),
      ]);
      assert.equal(name.text, "JD");
      assert.equal(email.text, "O");
      assert.equal(photo.photo, picture);
      assert.deepEqual(
        [broken.text, broken.photo],
        ["JD", ""],
        "a broken picture keeps the initials",
      );
      assert.deepEqual([off.text, off.photo], ["JD", ""], "auth.picture: false");
      assert.ok(!off.asked.includes(picture), "the picture is not even requested");
      for (const { colors } of [name, light]) {
        const [fg, bg] = colors.map((c) => c.match(/\d+/g).slice(0, 3).map(Number));
        assert.ok(contrast(fg, bg) >= 4.5, colors.join(" on "));
      }
    } finally {
      await browser.close();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("adds the sign-in slot to the header", () => {
    const home = fs.readFileSync(path.join(outDir, "public/index.html"), "utf8");
    assert.ok(home.includes('class="portal-user"'));
    assert.ok(home.includes("/_rapidoc/auth/me"));
  });
});

describe("Try-it with the sign-in token (auth.tryIt)", () => {
  it("accepts audience and tryIt, and rejects oauth-receiver under rapidoc:", () => {
    const config = resolveConfig(
      { site: { title: "A" }, auth: { ...AUTH, audience: "https://api.example.com", tryIt: true } },
      "/tmp",
    );
    assert.equal(config.auth.audience, "https://api.example.com");
    assert.equal(config.auth.tryIt, true);
    assert.equal(config.auth.picture, true, "on by default");
    assert.equal(
      resolveConfig({ site: { title: "A" }, auth: { ...AUTH, picture: false } }, "/tmp").auth
        .picture,
      false,
    );
    assert.deepEqual(problemsOf({ site: { title: "A" }, auth: { ...AUTH, tryIt: "yes" } }), [
      "auth.tryIt: Invalid input: expected boolean, received string",
    ]);
    assert.deepEqual(
      problemsOf({ site: { title: "A" }, rapidoc: { "oauth-receiver": "/x.html" } }),
      ["rapidoc.oauth-receiver: set by the portal"],
    );
  });
});
