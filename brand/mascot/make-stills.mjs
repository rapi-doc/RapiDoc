// Draws stills/ from sprout.js, in headless Chrome: node brand/mascot/make-stills.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const W = 840, H = 760;
const MOODS = {
  idle: { t: 0.6 },
  wave: { t: 0.6, wave: 1 },
  travel: { t: 0.6, fly: 1, lean: 0.9 },
  sad: { t: 0.6, sad: 1, look: [0, 0.5] },
  celebrate: { t: 0.6, happy: 1 },
};
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
mkdirSync(here("stills"), { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ path: here("sprout.js") });
  for (const [mood, pose] of Object.entries(MOODS))
    for (const spec of [0, 1]) {
      const name = `sprout-${mood}${spec ? "-spec" : ""}.png`;
      const { png, cut } = await page.evaluate(([pose, w, h]) => {
        const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = canvas.getContext("2d");
        g.setTransform(2, 0, 0, 2, w / 2, h - 50);
        MASCOTS.sprout.draw(g, pose);
        const { data } = g.getImageData(0, 0, w, h);
        let cut = false;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x === 0 || y === 0 || x === w - 1 || y === h - 1) && data[(y * w + x) * 4 + 3]) cut = true;
        return { png: canvas.toDataURL("image/png").split(",")[1], cut };
      }, [{ ...pose, spec }, W, H]);
      if (cut) throw new Error(`${name}: Sprout reaches the edge of the picture`);
      writeFileSync(here(`stills/${name}`), Buffer.from(png, "base64"));
    }
} finally {
  await browser.close();
}
