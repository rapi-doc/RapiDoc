// Takes the README's pictures from examples/bookstore.py. From this folder:
//   .venv/bin/python -m uvicorn examples.bookstore:app --port 4404
//   node scripts/screenshots.mjs
// Uses playwright-core from the monorepo and the installed Google Chrome. Writes docs/*.png.
import { readFileSync } from "node:fs";
import { chromium } from "../../../node_modules/playwright-core/index.mjs";

const base = process.env.BOOKSTORE_URL || "http://localhost:4404";
const out = new URL("../docs/", import.meta.url).pathname;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const shot = (name) => page.screenshot({ path: `${out}${name}` });

// Swagger UI, as FastAPI serves it at /docs
await page.goto(`${base}/docs`);
await page.waitForSelector(".opblock");
await page.waitForTimeout(500);
await shot("swagger-ui.png");

// RapiDoc on the same app, with the options a FastAPI app would pass
await page.goto(`${base}/reference`);
await page.getByText("Place an order", { exact: true }).first().waitFor();
await page.evaluate(() => {
  const el = document.querySelector("rapi-doc");
  el.setAttribute("render-style", "focused");
  el.setAttribute("show-header", "false");
  el.setAttribute("try-style", "dialog");
});
await page.waitForTimeout(500);
await page.getByText("Place an order", { exact: true }).first().click();
await page.getByText("SCHEMA", { exact: true }).first().click();
await page.waitForTimeout(800);
await shot("rapidoc.png");

// The request dialog, after sending
await page.getByRole("button", { name: /try/i }).first().click();
await page.getByRole("button", { name: "Send", exact: true }).click();
await page.waitForTimeout(1200);
await shot("rapidoc-try.png");

// Both side by side, for the top of the README
const [left, right] = ["swagger-ui.png", "rapidoc.png"].map((f) =>
  `data:image/png;base64,${readFileSync(`${out}${f}`).toString("base64")}`,
);
const compare = await browser.newPage({ viewport: { width: 1280, height: 470 }, deviceScaleFactor: 2 });
await compare.setContent(`<!doctype html><style>
  body { margin: 0; padding: 16px; display: flex; gap: 16px; background: #fff;
         font: 600 15px system-ui, sans-serif; color: #333 }
  figure { margin: 0; flex: 1 } img { width: 100%; border: 1px solid #ddd; border-radius: 6px }
  figcaption { margin-bottom: 8px }
</style>
<figure><figcaption>Swagger UI (FastAPI's default)</figcaption><img src="${left}"></figure>
<figure><figcaption>RapiDoc: setup_rapidoc(app)</figcaption><img src="${right}"></figure>`);
await compare.screenshot({ path: `${out}swagger-vs-rapidoc.png`, fullPage: true });

await browser.close();
