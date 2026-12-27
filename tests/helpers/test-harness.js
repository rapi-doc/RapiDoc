import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "../..");

export function findChromeExecutable() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (process.env.PLAYWRIGHT_CHROME_PATH) return process.env.PLAYWRIGHT_CHROME_PATH;

  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  throw new Error("No Chrome/Chromium binary found.");
}

const BUNDLE_CACHE = { "Cache-Control": "max-age=3600" };

/** The newest modification time of any file under dir. */
function newestMtime(dir) {
  let newest = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    const mtime = fs.statSync(path.join(entry.parentPath ?? entry.path, entry.name)).mtimeMs;
    if (mtime > newest) newest = mtime;
  }
  return newest;
}

/**
 * The browser tests run the built bundle, not the source: fail at once, with the fix, when the bundle is
 * missing or older than a file in packages/rapidoc/src. RAPIDOC_ALLOW_STALE_BUNDLE=1 skips the check.
 */
export function assertBundleIsCurrent(bundlePath) {
  if (process.env.RAPIDOC_ALLOW_STALE_BUNDLE === "1") return;
  if (!fs.existsSync(bundlePath)) {
    throw new Error(`${path.relative(rootDir, bundlePath)} is missing: run npm run build:rapidoc`);
  }
  const sourceDir = path.join(rootDir, "packages/rapidoc/src");
  if (newestMtime(sourceDir) > fs.statSync(bundlePath).mtimeMs) {
    throw new Error(
      `${path.relative(rootDir, bundlePath)} is older than packages/rapidoc/src: run npm run build:rapidoc ` +
        "(or set RAPIDOC_ALLOW_STALE_BUNDLE=1 to test the old bundle)",
    );
  }
}

/**
 * Creates and starts a lightweight test HTTP server serving:
 * - /rapidoc-min.js and its language packs, /lang/*.js
 * - /test-harness.html
 * - /specs/*.yaml
 * - Mock REST endpoints
 */
export async function createTestServer() {
  const specsDir = path.join(rootDir, "tests/fixtures/specs");
  const harnessPath = path.join(rootDir, "tests/fixtures/html/test-harness.html");
  const bundlePath = path.join(rootDir, "packages/rapidoc/dist/rapidoc-min.js");
  assertBundleIsCurrent(bundlePath);

  const server = http.createServer((req, res) => {
    // CORS headers for local test harness requests
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "*");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }

    const url = req.url.split("?")[0];

    // Serve rapidoc bundle
    if (url === "/rapidoc-min.js") {
      if (fs.existsSync(bundlePath)) {
        const bundle = fs.readFileSync(bundlePath);
        // Cacheable, so Chrome compiles the bundle once per test file instead of on every page load
        res.writeHead(200, {
          "Content-Type": "application/javascript; charset=utf-8",
          ...BUNDLE_CACHE,
        });
        return res.end(bundle);
      }
      res.writeHead(500);
      return res.end("Bundle not found at " + bundlePath);
    }

    if (/^\/lang\/[a-z]+\.js$/.test(url)) {
      const pack = path.join(path.dirname(bundlePath), url);
      res.writeHead(fs.existsSync(pack) ? 200 : 404, {
        "Content-Type": "application/javascript; charset=utf-8",
      });
      return res.end(fs.existsSync(pack) ? fs.readFileSync(pack) : "");
    }

    // Serve test harness HTML
    if (url === "/" || url === "/test-harness.html") {
      if (fs.existsSync(harnessPath)) {
        const html = fs.readFileSync(harnessPath);
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return res.end(html);
      }
      res.writeHead(404);
      return res.end("Harness not found");
    }

    // Serve other fixture pages (e.g. /page-scroll-harness.html)
    if (/^\/[\w-]+\.html$/.test(url)) {
      const pagePath = path.join(rootDir, "tests/fixtures/html", url.slice(1));
      if (fs.existsSync(pagePath)) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return res.end(fs.readFileSync(pagePath));
      }
    }

    // <rapi-flow>'s bundle, and the Arazzo files, specs and run reports its tests load
    if (url === "/rapidoc-flow-min.js") {
      const flowBundle = path.join(rootDir, "packages/rapidoc/dist/rapidoc-flow-min.js");
      if (!fs.existsSync(flowBundle)) {
        res.writeHead(500);
        return res.end("Bundle not found at " + flowBundle);
      }
      res.writeHead(200, {
        "Content-Type": "application/javascript; charset=utf-8",
        ...BUNDLE_CACHE,
      });
      return res.end(fs.readFileSync(flowBundle));
    }
    if (/^\/flow\/[\w.-]+$/.test(url)) {
      const flowFile = path.join(rootDir, "tests/fixtures/flow", url.slice("/flow/".length));
      if (fs.existsSync(flowFile)) {
        const type = flowFile.endsWith(".json") ? "application/json" : "text/yaml";
        res.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
        return res.end(fs.readFileSync(flowFile));
      }
    }

    // Serve fixture specs
    if (url.startsWith("/specs/")) {
      const specFilename = url.replace("/specs/", "");
      const fullPath = path.join(specsDir, specFilename);
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath);
        res.writeHead(200, { "Content-Type": "text/yaml; charset=utf-8" });
        return res.end(content);
      }
      res.writeHead(404);
      return res.end("Spec file not found: " + specFilename);
    }

    // Mock API endpoints for try-it-out testing
    if (url.startsWith("/api/v1/echo")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ received: "Hello RapiDoc", trace: "trace-abc-123" }));
    }

    if (url.startsWith("/api/v1/calculate")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ result: 20 }));
    }

    if (url.startsWith("/api/v1/files/upload")) {
      res.writeHead(201, {
        "Content-Type": "application/json",
        "X-Upload-Id": "upl-12345",
        "X-RateLimit-Remaining": "99",
      });
      return res.end(
        JSON.stringify({ fileId: "file-001", fileName: "sample.pdf", sizeBytes: 1024 }),
      );
    }

    res.writeHead(404);
    res.end("Not Found");
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  return { server, port, baseUrl };
}

/**
 * Launches Chromium browser instance
 */
export async function launchTestBrowser() {
  const chromePath = findChromeExecutable();
  return chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
  });
}

/** Uncaught errors in each page, collected from the first loadHarness() on it. */
const pageErrors = new WeakMap();

function errorsOf(page) {
  if (!pageErrors.has(page)) {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message || String(err)));
    pageErrors.set(page, errors);
  }
  return pageErrors.get(page);
}

/**
 * Fails when the page has thrown an uncaught error since the last check (a render exception, say), and
 * forgets the errors it reports. loadHarness() checks after every load; call it after interactions too.
 */
export function assertNoPageErrors(page) {
  const errors = errorsOf(page);
  const found = errors.splice(0);
  if (found.length) throw new Error(`Uncaught error(s) in the page:\n${found.join("\n")}`);
}

/**
 * Waits until <rapi-doc> and every Lit element in its shadow trees have finished rendering, after a load
 * or an attribute change: each element's updateComplete, repeated until no render is pending and no new
 * element has appeared, then two animation frames for layout.
 */
export async function waitForRender(page, selector = "#thedoc") {
  await page.evaluate(async (sel) => {
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const litElements = (root) => {
      const found = [];
      const visit = (node) => {
        for (const el of node.querySelectorAll("*")) {
          if (el.updateComplete) found.push(el);
          if (el.shadowRoot) visit(el.shadowRoot);
        }
      };
      const host = root.querySelector(sel);
      if (host) {
        found.push(host);
        if (host.shadowRoot) visit(host.shadowRoot);
      }
      return found;
    };
    let count = -1;
    for (let round = 0; round < 10; round++) {
      const elements = litElements(document);
      const done = await Promise.all(elements.map((el) => el.updateComplete));
      await frames();
      if (done.every(Boolean) && elements.length === count) return;
      count = elements.length;
    }
  }, selector);
  // Short grace for work the components schedule outside a render (observers, timers)
  await page.waitForTimeout(50);
}

/**
 * Opens test harness with given attributes and waits for RapiDoc to finish loading and rendering
 */
export async function loadHarness(page, baseUrl, params = {}) {
  errorsOf(page);
  const query = new URLSearchParams(params).toString();
  const targetUrl = `${baseUrl}/test-harness.html${query ? "?" + query : ""}`;
  await page.goto(targetUrl, { waitUntil: "domcontentloaded" });

  // Wait for RapiDoc to finish loading and rendering into shadowRoot
  await page.waitForFunction(
    () => {
      const doc = document.getElementById("thedoc");
      if (!doc || !doc.shadowRoot) return false;
      if (doc.loading) return false;
      // Check for rendered content
      const hasNav = !!doc.shadowRoot.querySelector(".nav-bar");
      const hasBody = !!doc.shadowRoot.querySelector(
        ".main-content, .section-tag, .m-endpoint, .main-header",
      );
      return hasNav || hasBody;
    },
    { timeout: 10000 },
  );

  await waitForRender(page);
  assertNoPageErrors(page);
}

/**
 * Unclips Shadow DOM container for full-document flow screenshotting
 */
export async function unclipShadowContainer(page) {
  await page.evaluate(() => {
    const doc = document.querySelector("rapi-doc");
    if (doc) {
      doc.style.height = "auto";
      const main = doc.shadowRoot ? doc.shadowRoot.querySelector(".main-content") : null;
      if (main) {
        main.style.height = "auto";
        main.style.overflow = "visible";
      }
    }
  });
}
