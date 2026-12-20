// The pictures of the pages a reader can try in the browser, with nothing to install: the home page's
// "Try It in Your Browser" cards (pages/index.astro) and the preview images (og:image) of the sandbox,
// the RapiFlow site and the RapiMock site.
//
//   npm run dev:rapidoc-site                              # rapidocui.com on port 4329
//   node sites/rapidoc/scripts/capture-try-it.mjs        # in another terminal
//
// Two captures of the real pages, at twice the pixels for sharp screens, into
// public/assets/images/try/: the Spec Sandbox after Try on "List users" (answered by the in-browser
// mock), and the Arazzo example after a run of orderOrReserve against the mock. The other two cards
// reuse the RapiMock page's Mock UI capture (capture-mock-ui.mjs) and the RapiDoc Portal page's
// Rapid Parcels picture.
//
// Then three 1200x630 preview images: a product's name and one line on the left, its capture on the
// right, faded towards the edges as the RapiDoc page's hero screenshot is (.rd-screenshot-container).
//
// Chrome is found as the perf tests find it, or set CHROME_PATH.

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = process.argv[2] || "http://localhost:4329";
const IMAGES = join(HERE, "../public/assets/images");
const OUT = join(IMAGES, "try");
const BRAND = join(HERE, "../../../brand");
const VIEWPORT = { width: 1360, height: 820 };

const chrome =
  process.env.CHROME_PATH ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => existsSync(p));
if (!chrome) throw new Error("No Chrome found: set CHROME_PATH");

/** The dev server's toolbar (Astro's) is not part of the page */
const hideDevToolbar = (page) =>
  page.addStyleTag({ content: "astro-dev-toolbar { display: none !important; }" });

async function saveWebp(png, file) {
  // Screens are mostly text: a high quality and full-resolution colour keep its edges clean
  const info = await sharp(png).webp({ quality: 92, smartSubsample: true, effort: 6 }).toFile(file);
  console.log(`${file}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
}

/** The Spec Sandbox, scrolled to "List users", after Try: the mock's answer under the request. */
async function captureSandbox(page) {
  await page.goto(`${SITE}/sandbox/`, { waitUntil: "networkidle" });
  await hideDevToolbar(page);
  await page.waitForFunction(() => {
    const doc = document.querySelector("rapi-doc");
    return doc && !doc.loading && doc.shadowRoot?.querySelector("api-request");
  });
  await page.evaluate(async () => {
    const doc = document.querySelector("rapi-doc");
    await doc.scrollToPath("get-/users");
    const request = doc.shadowRoot.querySelector('api-request[method="get"][path="/users"]');
    request.shadowRoot.querySelector('button[part~="btn-try"]').click();
  });
  await page.waitForFunction(() => {
    const doc = document.querySelector("rapi-doc");
    const request = doc.shadowRoot.querySelector('api-request[method="get"][path="/users"]');
    return request?.shadowRoot?.querySelector(".response-message");
  });
  await page.waitForTimeout(600);
  return page.screenshot();
}

/**
 * The Arazzo example after a run of orderOrReserve against the mock: the workflow's diagram at the
 * top of the left pane, its nodes marked with the path the run took (passed or skipped), and the
 * reference on the right at the operation of the run's last step.
 */
async function captureFlowRun(page) {
  await page.goto(`${SITE}/examples/arazzo/?workflow=orderOrReserve`, { waitUntil: "networkidle" });
  await hideDevToolbar(page);
  await page.waitForFunction(
    () => document.querySelector("rapi-flow")?.shadowRoot?.querySelector('[part~="run-button"]'),
  );
  await page.evaluate(() => {
    const flow = document.querySelector("rapi-flow");
    flow.shadowRoot.querySelector('[part~="run-button"]').click();
  });
  // The run ends when the button can be pressed again
  await page.waitForFunction(() => {
    const button = document.querySelector("rapi-flow").shadowRoot.querySelector('[part~="run-button"]');
    return button && !button.disabled && document.querySelector("rapi-flow").shadowRoot.textContent.includes("HTTP 200");
  });
  await page.evaluate(async () => {
    const root = document.querySelector("rapi-flow").shadowRoot;
    // The workflow's title and summary, then its diagram
    const diagram = root.querySelector('[part~="diagram"]');
    const pane = document.querySelector(".flow-pane");
    pane.scrollTop += diagram.getBoundingClientRect().top - 130;
    await document.querySelector("rapi-doc").scrollToPath("post-/pet/{petId}");
  });
  await page.waitForTimeout(600);
  return page.screenshot();
}

/** A 1200x630 preview image: the lockup or name and a line on the left, the capture faded on the right. */
function socialHtml({ lockup, name, line, url, shot, left = 0, top = 0 }) {
  const image = `data:image/png;base64,${shot.toString("base64")}`;
  return `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=JetBrains+Mono:wght@500&display=block" rel="stylesheet">
<style>
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; font-family: Inter, sans-serif;
    background: radial-gradient(ellipse 55% 70% at 80% 40%, rgba(246,168,33,0.10), transparent 70%), #060913; color: #f1f5f9; }
  .copy { position: absolute; left: 64px; top: 0; bottom: 0; width: 440px; display: flex; flex-direction: column; justify-content: center; }
  .logo svg { display: block; height: 44px; width: auto; }
  .name { font-size: 40px; font-weight: 800; letter-spacing: -0.02em; }
  h1 { margin: 26px 0 0; font-size: 46px; line-height: 1.1; font-weight: 800; letter-spacing: -0.02em; }
  .url { margin-top: 28px; font: 500 19px 'JetBrains Mono', monospace; color: #94a3b8; }
  /* The capture, faded towards the right and the bottom like the RapiDoc page's hero screenshot */
  .shot { position: absolute; left: 560px; top: 72px; right: 0; bottom: 0; overflow: hidden;
    border-top: 1px solid rgba(148,163,184,0.35); border-left: 1px solid rgba(148,163,184,0.35); border-radius: 14px 0 0 0;
    -webkit-mask-image: linear-gradient(to right, #000 0%, #000 60%, rgba(0,0,0,0.6) 82%, transparent 98%),
      linear-gradient(to bottom, #000 0%, #000 55%, rgba(0,0,0,0.5) 78%, transparent 98%);
    -webkit-mask-composite: source-in; mask-composite: intersect; }
  /* At the capture's own size (it has twice the pixels), from the part given by left and top */
  .shot img { display: block; width: 1360px; height: auto; margin: -${top}px 0 0 -${left}px; }
</style></head><body>
<div class="copy">
  ${lockup ? `<div class="logo">${lockup}</div>` : `<div class="name">${name}</div>`}
  <h1>${line}</h1>
  <div class="url">${url}</div>
</div>
<div class="shot"><img src="${image}" alt=""></div>
</body></html>`;
}

async function saveSocial(browser, card, file) {
  // Twice the pixels (2400x1260), as sharp as the capture; sites show it at 1200x630
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  try {
    await page.setContent(socialHtml(card), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot();
    // No palette: it bands the background's glow and blurs small text
    const info = await sharp(png).png({ compressionLevel: 9 }).toFile(file);
    console.log(`${file}  ${(info.size / 1024).toFixed(0)} KB`);
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch({ executablePath: chrome });
try {
  mkdirSync(OUT, { recursive: true });
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  const sandbox = await captureSandbox(page);
  await saveWebp(sandbox, join(OUT, "sandbox.webp"));
  const flowRun = await captureFlowRun(page);
  await saveWebp(flowRun, join(OUT, "flow-run.webp"));
  await page.close();

  const shot = async (png) => sharp(png).resize({ width: 2720 }).png().toBuffer();
  const mockUi = readFileSync(join(IMAGES, "rapi-mock/mock-ui-dashboard.png"));
  await saveSocial(
    browser,
    {
      lockup: readFileSync(join(BRAND, "rapidoc-lockup-dark.svg"), "utf8"),
      line: "Try any OpenAPI spec in your browser.",
      url: "rapidocui.com/sandbox",
      shot: await shot(sandbox),
      left: 320, // past the navigation: the request, Try and the mock's answer
    },
    join(OUT, "sandbox-social.png"),
  );
  await saveSocial(
    browser,
    {
      lockup: readFileSync(join(BRAND, "rapi-flow-lockup-dark.svg"), "utf8"),
      line: "Draw, run and test Arazzo workflows.",
      url: "flow.rapidocui.com",
      shot: await shot(flowRun),
    },
    join(HERE, "../../rapi-flow/public/social.png"),
  );
  await saveSocial(
    browser,
    {
      name: "RapiMock",
      line: "A mock server that validates and remembers.",
      url: "mock.rapidocui.com",
      shot: await shot(mockUi),
    },
    join(HERE, "../../rapi-mock/public/social.png"),
  );
} finally {
  await browser.close();
}
