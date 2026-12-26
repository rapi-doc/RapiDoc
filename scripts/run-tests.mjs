#!/usr/bin/env node
/**
 * Runs a test suite in lanes, so fast tests are not held up by slow ones.
 *
 *   node scripts/run-tests.mjs unit     tests/unit: most files share one process; files that set
 *                                       globals (window, fetch, customElements...) get their own
 *   node scripts/run-tests.mjs portal   the package tests: files in parallel, then the files that build
 *                                       a site, one at a time (BUILD_LANE below)
 *
 * Extra arguments go to every `node --test` call (e.g. `--test-reporter=spec`). Lanes run one after the
 * other; the exit code is non-zero if any lane failed.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Every *.test.js under dir, at any depth (fixtures and dot-folders left out). */
function testFiles(dir) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs, { recursive: true })
    .map((file) => String(file).split(path.sep).join("/"))
    .filter((file) => file.endsWith(".test.js"))
    .filter((file) => !file.split("/").some((part) => part === "fixtures" || part.startsWith(".")))
    .map((file) => `${dir}/${file}`)
    .sort();
}

// The package suites `test:portal` runs.
const PORTAL_DIRS = [
  "rapidoc-portal",
  "rapidoc-cli",
  "rapidoc-server",
  "rapidoc-mock",
  "create-rapidoc",
  "rapidoc-embed",
  "rapidoc-hono",
  "rapidoc-starlight",
  "rapidoc-express",
  "rapidoc-fastify",
  "rapidoc-nestjs",
  "rapidoc-vitepress",
  "rapidoc-docusaurus",
].map((name) => `packages/${name}/tests`);

// Files that build a site (Astro, Starlight, VitePress) or start a dev server. They run one at a time:
// builds are CPU-bound, and engine.test.js checks that nothing changes in the Petstore fixture while
// it builds. engine.test.js comes first: layout.test.js reuses its build (packages/rapidoc-portal/tests/helpers/fixture-build.js).
// A new test file that builds belongs here.
const BUILD_LANE = [
  "packages/rapidoc-portal/tests/engine.test.js",
  "packages/rapidoc-portal/tests/layout.test.js",
  "packages/rapidoc-portal/tests/tag-pages.test.js",
  "packages/rapidoc-portal/tests/split-pages.test.js",
  "packages/rapidoc-portal/tests/prerendered-pages.test.js",
  "packages/rapidoc-portal/tests/access.test.js",
  "packages/rapidoc-portal/tests/area-styles.test.js",
  "packages/rapidoc-portal/tests/base-path.test.js",
  "packages/rapidoc-portal/tests/header-options.test.js",
  "packages/rapidoc-portal/tests/project-pages.test.js",
  "packages/create-rapidoc/tests/scaffold.test.js",
  "packages/rapidoc-starlight/tests/build.test.js",
  "packages/rapidoc-vitepress/tests/vitepress.test.js",
];

// A unit test file that sets or stubs a global gets a process of its own, so it cannot leak into others.
const SETS_GLOBALS =
  /globalThis\.\w+\s*=|\bglobal\.\w+\s*=|defineProperty\(\s*globalThis|\bcustomElements\b|\bwindow\b/;

/** `--test-isolation=none` (Node 23.6+) or its earlier name. */
function noIsolationFlag() {
  const probe = spawnSync(process.execPath, ["--test-isolation=none", "--version"]);
  return probe.status === 0 ? "--test-isolation=none" : "--experimental-test-isolation=none";
}

function runLane(name, nodeArgs, files, extra) {
  if (!files.length) return 0;
  console.log(`\n▶ ${name}: ${files.length} file(s)\n`);
  const result = spawnSync(process.execPath, [...nodeArgs, "--test", ...extra, ...files], {
    cwd: root,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

const [suite, ...extra] = process.argv.slice(2);
const loader = ["--import", "./scripts/test-loader.mjs"];
const lanes = [];

if (suite === "unit") {
  const all = testFiles("tests/unit");
  const ownProcess = all.filter((file) =>
    SETS_GLOBALS.test(fs.readFileSync(path.join(root, file), "utf8")),
  );
  const shared = all.filter((file) => !ownProcess.includes(file));
  lanes.push(["unit (one process)", [...loader, noIsolationFlag()], shared]);
  lanes.push(["unit (a process per file: sets globals)", loader, ownProcess]);
} else if (suite === "portal") {
  const all = PORTAL_DIRS.flatMap(testFiles);
  for (const file of BUILD_LANE) {
    if (!all.includes(file)) throw new Error(`BUILD_LANE names ${file}, which is not a test file`);
  }
  lanes.push(["portal (parallel)", [], all.filter((file) => !BUILD_LANE.includes(file))]);
  lanes.push(["portal (builds, one at a time)", ["--test-concurrency=1"], BUILD_LANE]);
} else {
  console.error("Usage: node scripts/run-tests.mjs <unit|portal> [node --test options]");
  process.exit(2);
}

let failed = false;
for (const [name, nodeArgs, files] of lanes) {
  if (runLane(name, nodeArgs, files, extra) !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
