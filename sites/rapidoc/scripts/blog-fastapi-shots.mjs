// The pictures of blog/fastapi-docs-with-rapidoc.md: Swagger UI and RapiDoc on one FastAPI app, both light,
// in the same state. From integrations/rapidoc-python, with the published package installed:
//
//   python -m uvicorn examples.bookstore:app --port 4404
//   node ../../sites/rapidoc/scripts/blog-fastapi-shots.mjs   -> public/assets/images/blog/fastapi-*.webp
//
// Uses the installed Google Chrome.

import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const BASE = process.env.BOOKSTORE_URL || "http://localhost:4404";
const OUT = fileURLToPath(new URL("../public/assets/images/blog/", import.meta.url));
const VIEW = { "render-style": "view", "color-scheme": "light" }; // the options in the post

const browser = await chromium.launch({ channel: "chrome" });

async function open(path, ready, { width = 900, height = 900 } = {}) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: "light",
  });
  page.setDefaultTimeout(10_000);
  await page.goto(`${BASE}${path}`);
  await page.locator(ready).first().waitFor();
  return page;
}

async function openRapidoc(attributes, size) {
  const page = await open("/reference", "rapi-doc", size);
  await page.getByText("Place an order", { exact: true }).first().waitFor();
  await page.evaluate((attrs) => {
    const el = document.querySelector("rapi-doc");
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  }, attributes);
  await page.waitForTimeout(700);
  return page;
}

const write = async (name, image) => {
  const { size } = await sharp(image).webp({ quality: 86 }).toFile(`${OUT}${name}`);
  console.log(`blog/${name}  ${(size / 1024).toFixed(1)} KB`);
};

/**
 * Two light pictures to compare, side by side on a grey panel, each under its title. They run to the
 * panel's bottom edge, which the post fades out (#fade-light). A single picture gets no panel.
 */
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

async function lists() {
  const [swagger, rapidoc] = await Promise.all([open("/docs", ".opblock"), openRapidoc(VIEW)]);
  await onPanel("fastapi-list.webp", [
    { title: "Swagger UI", image: await swagger.screenshot() },
    { title: "RapiDoc", image: await rapidoc.screenshot() },
  ]);
}

const clip = { x: 0, y: 0, width: 900, height: 980 };

async function schemas() {
  const [swagger, rapidoc] = await Promise.all([
    open("/docs", ".opblock", { height: 980 }),
    openRapidoc(VIEW, { height: 980 }),
  ]);
  const operation = swagger.locator("#operations-Orders-place_order_orders_post");
  await operation.locator(".opblock-summary-control").click();
  await operation.getByText("Schema", { exact: true }).first().click();
  await swagger.waitForTimeout(500);
  await operation.evaluate((el) =>
    window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 12),
  );

  await openOperation(rapidoc);
  await rapidoc.getByText("SCHEMA", { exact: true }).first().click();
  await rapidoc.waitForTimeout(500);
  await onPanel("fastapi-schema.webp", [
    { title: "Swagger UI", image: await swagger.screenshot({ clip }) },
    { title: "RapiDoc", image: await rapidoc.screenshot({ clip }) },
  ]);
}

async function openOperation(page) {
  const path = page.getByText("/orders", { exact: true }).first();
  await path.click();
  await page.waitForTimeout(500);
  // Scrolled so the operation is at the top, below the header
  const top = (await path.boundingBox()).y;
  await page.mouse.move(400, 500);
  await page.mouse.wheel(0, top - 75);
  await page.waitForTimeout(500);
}

async function tryInline() {
  const page = await openRapidoc(VIEW, { width: 1100, height: 880 });
  await openOperation(page);
  await page.getByRole("button", { name: "TRY", exact: true }).first().click();
  await page.waitForTimeout(1000);
  await write("fastapi-try.webp", await page.screenshot());
}

async function focusedDark() {
  const attributes = { "render-style": "focused", "color-scheme": "dark" };
  const page = await openRapidoc(attributes, { width: 1100, height: 780 });
  await page.getByText("Place an order", { exact: true }).first().click();
  await page.waitForTimeout(500);
  await page.getByText("SCHEMA", { exact: true }).first().click();
  await page.waitForTimeout(500);
  await write("fastapi-focused-dark.webp", await page.screenshot());
}

try {
  await Promise.all([lists(), schemas(), tryInline(), focusedDark()]);
} finally {
  await browser.close();
}
