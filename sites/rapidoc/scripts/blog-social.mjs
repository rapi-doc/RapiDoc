// The sharing image (og:image, 1200x630) of each blog post: the RapiDoc lockup, the title and the author.
//
//   node sites/rapidoc/scripts/blog-social.mjs          -> public/assets/images/blog/<slug>-social.png
//   node sites/rapidoc/scripts/blog-social.mjs <slug>   only that post
//
// Run it for a new post, or when a title changes, and commit the image. Rendered in headless Chrome
// (CHROME_PATH, or the usual places), as home-social.mjs does.

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { readPosts } from "./blog-posts.mjs";

const OUT = fileURLToPath(new URL("../public/assets/images/blog/", import.meta.url));
const lockup = readFileSync(
  new URL("../../../brand/rapidoc-lockup-dark.svg", import.meta.url),
  "utf8",
);
const W = 1200;
const H = 630;

const posts = readPosts({ drafts: true }).filter(
  (post) => !process.argv[2] || post.slug === process.argv[2],
);
if (!posts.length) throw new Error(`No post ${process.argv[2] ?? "in blog/"}`);

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const html = (post) => `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;800&family=JetBrains+Mono:wght@500&display=block" rel="stylesheet">
<style>
  body { margin: 0; box-sizing: border-box; width: ${W}px; height: ${H}px; padding: 72px; overflow: hidden; font-family: Inter, sans-serif;
    display: flex; flex-direction: column; justify-content: space-between;
    background: radial-gradient(ellipse 60% 80% at 90% 10%, rgba(246,168,33,0.16), transparent 70%), #060913; color: #f1f5f9; }
  .logo svg { display: block; height: 52px; width: auto; }
  h1 { margin: 0; font-size: ${post.title.length > 60 ? 58 : 70}px; line-height: 1.12; font-weight: 800; letter-spacing: -0.02em; text-wrap: balance; }
  .foot { display: flex; justify-content: space-between; font-size: 24px; font-weight: 500; color: #94a3b8; }
  .url { font-family: 'JetBrains Mono', monospace; color: #f8bd55; }
</style></head><body>
<div class="logo">${lockup}</div>
<h1>${escape(post.title)}</h1>
<div class="foot"><span>${escape(post.author)}</span><span class="url">rapidocui.com/blog</span></div>
</body></html>`;

const chrome =
  process.env.CHROME_PATH ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => existsSync(p));
if (!chrome) throw new Error("No Chrome found: set CHROME_PATH");

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: chrome });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  for (const post of posts) {
    await page.setContent(html(post), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const file = `${post.slug}-social.png`;
    const info = await sharp(await page.screenshot())
      .png({ palette: true, quality: 90, effort: 10 })
      .toFile(`${OUT}${file}`);
    console.log(`blog/${file}  ${(info.size / 1024).toFixed(1)} KB`);
  }
} finally {
  await browser.close();
}
