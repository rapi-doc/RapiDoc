import { defineConfig } from "vite";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import bannerPlugin from "vite-plugin-banner";
import minifyHTML from "@lit-labs/rollup-plugin-minify-html-literals";
import { visualizer } from "rollup-plugin-visualizer";
import { transform } from "esbuild";
import pkg from "./package.json" with { type: "json" };
import { thirdPartyLicenses, LICENSE_FILE_SUFFIX } from "../../scripts/third-party-licenses.js";
import { rapidocMetadata } from "../../scripts/rapidoc-metadata.js";

// The version the banner and the license notices name: package.json's, with build metadata when
// RAPIDOC_BUILD_LABEL is set ("master.256e7bb" gives 15.3.0+master.256e7bb). Only the dist branch's
// workflow sets it, so its builds can't be taken for a release; integration.json keeps the plain
// version, which integrations compare.
const label = process.env.RAPIDOC_BUILD_LABEL?.trim();
const version = label ? `${pkg.version}+${label}` : pkg.version;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig(({ mode }) => {
  const isDev = mode === "development" || process.env.NODE_ENV === "development";

  return {
    plugins: [
      ...(!isDev
        ? [
            minifyHTML({
              include: ["src/**/*.{js,ts}"],
            }),
          ]
        : []),
      bannerPlugin((fileName) =>
        fileName.endsWith(".js")
          ? `/*!
 * @license
 * ${pkg.name} v${version}
 * (c) ${new Date().getFullYear()} ${pkg.author}
 * SPDX-License-Identifier: ${pkg.license}${
   // A language pack is RapiDoc's own text only: it has no such file
   fileName.startsWith("lang/")
     ? ""
     : `\n * Bundled third-party code and its licenses: ${fileName}${LICENSE_FILE_SUFFIX}`
 }
 */`
          : null,
      ),
      // <bundle>.LICENSE.txt: notices of the npm packages bundled in, which minification strips.
      thirdPartyLicenses({ owner: `${pkg.name} ${version}` }),
      // Schema, custom elements manifest, types, oauth-receiver.html and integration.json (after the bundle is written).
      rapidocMetadata(),
      ...(!isDev
        ? [
            {
              name: "minifyEs",
              async generateBundle(options, bundle) {
                for (const fileName of Object.keys(bundle)) {
                  const chunk = bundle[fileName];
                  if (chunk.type === "chunk") {
                    const result = await transform(chunk.code, {
                      minify: true,
                      drop: ["console", "debugger"],
                      format: "esm",
                    });
                    chunk.code = result.code;
                  }
                }
              },
            },
          ]
        : []),
      ...(process.env.ANALYZE === "true"
        ? [
            visualizer({
              filename: resolve(__dirname, "dist/stats.html"),
              title: "RapiDoc Bundle Analysis",
              open: true,
              gzipSize: true,
              brotliSize: true,
              template: "treemap",
            }),
          ]
        : []),
    ],
    resolve: {
      alias: {
        "~": resolve(__dirname, "./src"),
        "~/rapidoc": resolve(__dirname, "./src/rapidoc.ts"),
        // @scalar/openapi-parser imports `yaml`; it gets our js-yaml reader, so the bundle has one YAML library
        yaml: resolve(__dirname, "./src/utils/yaml-shim.js"),
      },
    },
    build: {
      sourcemap: isDev,
      minify: !isDev,
      lib: {
        entry: resolve(__dirname, "src/index.js"),
        formats: ["es"],
        fileName: () => "rapidoc-min.js",
      },
      // The language packs (src/lang/): dist/lang/de.js, ... Fixed names, as pages, servers and
      // integrations copy or serve them by name
      rolldownOptions: { output: { chunkFileNames: "lang/[name].js" } },
      outDir: resolve(__dirname, "dist"),
      emptyOutDir: true,
    },
  };
});
