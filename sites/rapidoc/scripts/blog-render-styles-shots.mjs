// The pictures of blog/rendering-openapi-the-rapidoc-way.md: Swagger UI and Redoc on the Petstore spec, then
// RapiDoc's render styles and its two ways to try a request on the same spec. After `npm run build:rapidoc`:
//
//   node sites/rapidoc/scripts/blog-render-styles-shots.mjs          -> public/assets/images/blog/render-styles-*.webp
//   node sites/rapidoc/scripts/blog-render-styles-shots.mjs focused  only the pictures whose name has "focused"
//
// It serves the bundle, the spec and Swagger UI (from node_modules) itself; Redoc comes from its CDN: 2.5.0, the three
// panels the post is about (the "latest" build there is a newer design).
// Requests are answered by RapiDoc's own mock (mock-server="true"). Uses the installed Google Chrome.

import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const dir = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = dir("../public/assets/images/blog/");
const ROOTS = {
  "/dist/": dir("../../../packages/rapidoc/dist/"),
  "/specs/": dir("../public/specs/"),
  "/swagger/": dir("../../../node_modules/swagger-ui-dist/"),
};
const TYPES = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".yaml": "text/yaml",
  ".json": "application/json",
  ".png": "image/png",
};
const SPEC = "/specs/petstore.yaml";

const PAGES = {
  "/swagger-ui": `<link rel="stylesheet" href="/swagger/swagger-ui.css"><div id="ui"></div>
    <script src="/swagger/swagger-ui-bundle.js"></script>
    <script>SwaggerUIBundle({ url: "${SPEC}", dom_id: "#ui" })</script>`,
  "/redoc": `<redoc spec-url="${SPEC}"></redoc>
    <script src="https://cdn.redoc.ly/redoc/v2.5.0/bundles/redoc.standalone.js"></script>`,
  "/rapidoc": `<rapi-doc spec-url="${SPEC}" show-header="false" mock-server="true"></rapi-doc>
    <script type="module" src="/dist/rapidoc-min.js"></script>`,
};

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  if (PAGES[pathname]) {
    response.setHeader("content-type", "text/html");
    response.end(
      `<!doctype html><meta charset="utf-8"><style>body { margin: 0 }</style>${PAGES[pathname]}`,
    );
    return;
  }
  const root = Object.keys(ROOTS).find((prefix) => pathname.startsWith(prefix));
  const file = root && join(ROOTS[root], normalize(pathname.slice(root.length)));
  if (!file || !file.startsWith(ROOTS[root]) || !existsSync(file)) {
    response.statusCode = 404;
    response.end();
    return;
  }
  response.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, resolve));
const BASE = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({ channel: "chrome" });

async function open(path, ready, { width = 900, height = 900, colorScheme = "light" } = {}) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme,
  });
  page.setDefaultTimeout(20_000);
  await page.goto(`${BASE}${path}`);
  await page.locator(ready).first().waitFor();
  return page;
}

/** RapiDoc on the Petstore spec with these attributes, once the spec is drawn. */
async function openRapidoc(attributes, size) {
  const colorScheme = attributes["color-scheme"] ?? "light";
  attributes = { "color-scheme": colorScheme, ...attributes };
  const page = await open("/rapidoc", "rapi-doc", { ...size, colorScheme });
  await page.evaluate((attrs) => {
    const el = document.querySelector("rapi-doc");
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  }, attributes);
  await page.getByText("Add a new pet to the store").first().waitFor();
  await page.waitForTimeout(800);
  return page;
}

/** The first match that is inside the viewport: read and tag styles draw many operations at once. */
async function onScreen(page, locator) {
  const { height } = page.viewportSize();
  for (const match of await locator.all()) {
    const box = await match.boundingBox();
    if (box && box.y > 0 && box.y + box.height < height) return match;
  }
  throw new Error(`Nothing on screen for ${locator}`);
}

const write = async (name, image) => {
  const { size } = await sharp(image).webp({ quality: 86 }).toFile(`${OUT}${name}`);
  console.log(`blog/${name}  ${(size / 1024).toFixed(1)} KB`);
};

/** Two pictures to compare, side by side on a grey panel, each under its title (as in the FastAPI post). */
async function onPanel(name, pictures) {
  const figure = ({ title, image }) =>
    `<figure><figcaption>${title}</figcaption><img src="data:image/png;base64,${image.toString("base64")}"></figure>`;
  const page = await browser.newPage({
    viewport: { width: 1240, height: 400 },
    deviceScaleFactor: 1.6,
  });
  await page.setContent(`<!doctype html><style>
    body { margin: 0; padding: 20px 20px 0; display: flex; gap: 20px; align-items: flex-start; background: #e8ebef; font: 600 17px system-ui, sans-serif; color: #1f2937 }
    figure { margin: 0; flex: 1; min-width: 0 } figcaption { margin: 0 0 10px }
    img { display: block; width: 100%; border-radius: 6px 6px 0 0 }
  </style>${pictures.map(figure).join("")}`);
  await write(name, await page.screenshot({ fullPage: true }));
}

const SHOTS = {
  /** Where it started: the accordion of Swagger UI and the three panels of Redoc, on one operation. */
  async "swagger-redoc"() {
    const size = { width: 1100, height: 900 };
    const [swagger, redoc] = await Promise.all([
      open("/swagger-ui", ".opblock", size),
      open("/redoc", ".api-content h1", { width: 1280, height: 1047 }),
    ]);
    const operation = swagger.locator("#operations-pet-addPet");
    await operation.locator(".opblock-summary-control").click();
    await swagger.waitForTimeout(600);
    await swagger
      .locator("#operations-tag-pet")
      .evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 12));

    const heading = redoc.getByRole("heading", { name: "Add a new pet to the store" }).first();
    await heading.waitFor();
    await heading.evaluate((el) =>
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 30),
    );
    await redoc.waitForTimeout(800);
    await onPanel("render-styles-swagger-redoc.webp", [
      { title: "Swagger UI", image: await swagger.screenshot() },
      { title: "Redoc 2", image: await redoc.screenshot() },
    ]);
  },

  /** view: the list of operations, one open with its schema, request beside response. */
  async view() {
    const page = await openRapidoc({ "render-style": "view" }, { width: 1200, height: 860 });
    const path = page.getByText("/pet", { exact: true }).nth(1); // POST /pet
    await path.click();
    await page.waitForTimeout(600);
    const top = (await path.boundingBox()).y;
    await page.mouse.move(600, 500);
    await page.mouse.wheel(0, top - 190);
    await page.waitForTimeout(400);
    await (await onScreen(page, page.getByText("SCHEMA", { exact: true }))).click();
    await page.waitForTimeout(500);
    await write("render-styles-view.webp", await page.screenshot());
  },

  /** read: the sidebar and one long page. */
  async read() {
    const page = await openRapidoc({ "render-style": "read" }, { width: 1280, height: 860 });
    await page.getByText("Add a new pet to the store").first().click();
    await page.waitForTimeout(1200);
    await write("render-styles-read.webp", await page.screenshot());
  },

  /** The Try console in the operation, after TRY. */
  async "try-inline"() {
    const page = await openRapidoc({ "render-style": "read" }, { width: 1280, height: 900 });
    await page.getByText("Finds Pets by status").first().click();
    await page.waitForTimeout(1200);
    await (await onScreen(page, page.getByRole("button", { name: /^TRY/ }))).click();
    await page.waitForTimeout(1500);
    await write("render-styles-try-inline.webp", await page.screenshot());
  },

  /** The request dialog, after sending. */
  async "try-dialog"() {
    const attributes = { "render-style": "read", "try-style": "dialog" };
    const page = await openRapidoc(attributes, { width: 1280, height: 860 });
    await page.getByText("Add a new pet to the store").first().click();
    await page.waitForTimeout(1200);
    await (await onScreen(page, page.getByRole("button", { name: /^TRY/ }))).click();
    await page.waitForTimeout(800);
    await page.locator(".td-send").click();
    await page.waitForTimeout(1500);
    await write("render-styles-try-dialog.webp", await page.screenshot());
  },

  /** focused: one operation at a time, in dark. */
  async focused() {
    const attributes = { "render-style": "focused", "color-scheme": "dark" };
    const page = await openRapidoc(attributes, { width: 1280, height: 800 });
    await page.getByText("Place an order for a pet").first().click();
    await page.waitForTimeout(800);
    await write("render-styles-focused.webp", await page.screenshot());
  },

  /** tag: a tag's description, the list of its operations, then the operations. */
  async tag() {
    const attributes = { "render-style": "tag", "show-tag-operations": "list" };
    const page = await openRapidoc(attributes, { width: 1280, height: 860 });
    await page.getByText("store", { exact: true }).first().click();
    await page.waitForTimeout(1000);
    await write("render-styles-tag.webp", await page.screenshot());
  },
};

try {
  const only = process.argv[2];
  const names = Object.keys(SHOTS).filter((name) => !only || name.includes(only));
  const results = await Promise.allSettled(names.map((name) => SHOTS[name]()));
  for (const { reason } of results) {
    if (!reason) continue;
    console.error(reason.message);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
