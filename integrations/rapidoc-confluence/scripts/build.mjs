// Builds the two Custom UI resources of manifest.yml into build/ (or `outDir`, for the tests).
import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.resolve(import.meta.dirname, "..");
const rapidocDist = path.resolve(root, "../../packages/rapidoc/dist");

export async function buildApp(outDir = path.join(root, "build"), alias = {}) {
  await rm(outDir, { recursive: true, force: true });
  for (const name of ["viewer", "config"]) {
    await mkdir(path.join(outDir, name), { recursive: true });
    await cp(path.join(root, "static", name, "index.html"), path.join(outDir, name, "index.html"));
    await build({
      entryPoints: [path.join(root, "static", name, "main.js")],
      outfile: path.join(outDir, name, "main.js"),
      bundle: true,
      minify: true,
      format: "esm",
      target: "es2022",
      external: ["./rapidoc-min.js", "./rapidoc-flow-min.js"],
      alias,
    });
  }
  // The macros' icon in the editor
  await cp(path.join(root, "../../brand/rapidoc-leaves.svg"), path.join(outDir, "viewer/icon.svg"));
  // The license notices of the packages in RapiDoc's bundle go wherever the bundle goes
  for (const bundle of ["rapidoc-min.js", "rapidoc-flow-min.js"]) {
    for (const file of [bundle, `${bundle}.LICENSE.txt`]) {
      await cp(path.join(rapidocDist, file), path.join(outDir, "viewer", file));
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildApp();
