// Makes the static images of the RapiPdf feature page (pages/rapipdf.astro) into
// public/assets/images/rapipdf/, from real PDFs of the Petstore spec made with rapipdf/node:
//
//   rapipdf-stack.webp         the hero: a tilted wall of pages of rapipdf-sample.yaml around its cover
//   rapipdf-schema-object.webp  an operation with its request body printed as an indented tree (schema-style="tree")
//   rapipdf-schema-table.webp   the same operation with its request body as a table (schema-style="table")
//   rapipdf-theme-*.webp        the cover and an operation page of rapipdf-sample.yaml in each theme, tilted like the hero,
//                               all with the same logo (rapipdf-sample-logo.svg) and footer; modern in blue and red,
//                               the others in teal and orange (the page names them: themes in rapipdf.astro)
//
//   sample-*.jpg                a cover, contents and operation page of rapipdf-sample.yaml, in the modern theme
//
// All keep the pages' own colors, to be read.
//
//   npm run build:rapipdf                                  # rapipdf/node (dist/node.js)
//   node sites/rapidoc/scripts/rapipdf-images.mjs
//
// Pages are rendered by macOS's PDFKit (pdf-pages.swift, run with `swift`), so this runs on a Mac.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generatePdf } from "rapipdf/node";
import sharp from "sharp";

const HERE = dirname(fileURLToPath(import.meta.url));
const SPEC = join(HERE, "../public/specs/petstore.yaml");
const OUT = join(HERE, "../public/assets/images/rapipdf");
const WORK = mkdtempSync(join(tmpdir(), "rapipdf-images-"));

// The PDFs, and the pages each image needs (1 is the cover, 3 the contents, 5 the first operation)
const SAMPLE = join(HERE, "rapipdf-sample.yaml");
const BRAND = {
  logo: join(HERE, "rapipdf-sample-logo.svg"),
  primaryColor: "#0f766e",
  alternateColor: "#b45309",
  footer: "Acme Inc. · Partner edition",
};
// The logo's three shades of teal, in blue
const blueLogo = join(WORK, "logo-blue.svg");
writeFileSync(
  blueLogo,
  readFileSync(BRAND.logo, "utf8")
    .replace("#0f766e", "#1d6fa5")
    .replace("#14b8a6", "#4ba3d9")
    .replace("#115e59", "#154e75"),
);
const BLUE_BRAND = {
  ...BRAND,
  logo: blueLogo,
  primaryColor: "#1f6f9f",
  alternateColor: "#d92f3a",
};
const THEMES = ["plain", "classic", "modern"];
const pdfs = {
  sample: [{ theme: "modern" }, [1, 3, 5, 6, 8, 10, 11, 12], SAMPLE],
  ...Object.fromEntries(
    THEMES.map((theme) => {
      const brand = theme === "modern" ? BLUE_BRAND : BRAND;
      return [`theme-${theme}`, [{ ...brand, theme }, [1, 5], SAMPLE]];
    }),
  ),
  tree: [{ theme: "modern", schemaStyle: "tree" }, [5]],
  table: [{ theme: "modern", schemaStyle: "table" }, [5]],
};

const page = {};
for (const [name, [options, pages, spec = SPEC]] of Object.entries(pdfs)) {
  const file = join(WORK, `${name}.pdf`);
  writeFileSync(file, await generatePdf(spec, options));
  execFileSync("swift", [
    join(HERE, "pdf-pages.swift"),
    file,
    join(WORK, name),
    "2",
    ...pages.map(String),
  ]);
  for (const n of pages) page[`${name}-${n}`] = join(WORK, `${name}-${n}.png`);
}

const clear = { r: 0, g: 0, b: 0, alpha: 0 };

/**
 * Pages laid out in columns and tilted, the last one in front; each is [column, row, file], in
 * pages from the middle of the picture. `w` is the width of a page.
 */
async function wall(width, height, pages, file, { w = 520, background = "#111a2e" } = {}) {
  const h = Math.round(w * Math.SQRT2);
  const [gap, angle] = [44, -12];
  const size = 2600; // the upright wall, large enough to fill the picture once it is turned
  const shadow = await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.5 } },
  })
    .extend({ top: 60, bottom: 60, left: 60, right: 60, background: clear })
    .png()
    .toBuffer()
    .then((flat) => sharp(flat).blur(20).png().toBuffer());
  const layers = [];
  for (const [column, row, page] of pages) {
    const left = Math.round((size - w) / 2 + column * (w + gap));
    const top = Math.round((size - h) / 2 + row * (h + gap));
    const input = await sharp(page).resize(w, h, { fit: "fill" }).png().toBuffer();
    layers.push({ input: shadow, left: left - 60 + 14, top: top - 60 + 22 }, { input, left, top });
  }
  const upright = await sharp({
    create: { width: size, height: size, channels: 4, background: clear },
  })
    .composite(layers)
    .png()
    .toBuffer();
  const turned = await sharp(upright).rotate(angle, { background: clear }).png().toBuffer();
  const meta = await sharp(turned).metadata();
  const input = await sharp(turned)
    .extract({
      left: Math.round((meta.width - width) / 2),
      top: Math.round((meta.height - height) / 2),
      width,
      height,
    })
    .png()
    .toBuffer();
  await sharp({ create: { width, height, channels: 4, background } })
    .composite([{ input }])
    .webp({ quality: 86, effort: 6 })
    .toFile(join(OUT, file));
  console.log(file);
}

// The cover in the middle, whole; around it the pages with the most methods and response codes
await wall(
  1720,
  1080,
  [
    [0, 0, page["sample-1"]],
    [0, -1, page["sample-12"]],
    [0, 1, page["sample-8"]],
    [-1, -0.55, page["sample-6"]],
    [-1, 0.45, page["sample-12"]],
    [1, -0.45, page["sample-5"]],
    [1, 0.55, page["sample-10"]],
    [-2, 0, page["sample-11"]],
    [2, 0, page["sample-3"]],
  ],
  "rapipdf-stack.webp",
);

// Each theme: only its cover and an operation page, side by side on no background, so the themes are told apart
for (const theme of THEMES) {
  await wall(
    1390,
    960,
    [
      [-0.5, -0.075, page[`theme-${theme}-1`]],
      [0.5, 0.075, page[`theme-${theme}-5`]],
    ],
    `rapipdf-theme-${theme}.webp`,
    { w: 560, background: clear },
  );
}

// The first operation down to the end of its first request body, the same crop in both styles
// (the tree is shorter: white below it in place of the next body)
for (const [name, file, height] of [
  ["object", page["tree-5"], 762],
  ["table", page["table-5"], 870],
]) {
  await sharp(file)
    .extract({ left: 40, top: 330, width: 1110, height })
    .extend({ bottom: 870 - height, background: "#fff" })
    .webp({ quality: 86, effort: 6 })
    .toFile(join(OUT, `rapipdf-schema-${name}.webp`));
  console.log(`rapipdf-schema-${name}.webp`);
}

for (const [name, n] of [
  ["cover", 1],
  ["contents", 3],
  ["operation", 5],
]) {
  await sharp(page[`sample-${n}`])
    .resize(744, 1052, { fit: "fill" })
    .jpeg({ quality: 88 })
    .toFile(join(OUT, `sample-${name}.jpg`));
  console.log(`sample-${name}.jpg`);
}

rmSync(WORK, { recursive: true, force: true });
