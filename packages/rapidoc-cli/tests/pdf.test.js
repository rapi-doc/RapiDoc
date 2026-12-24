import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(here, "../src/index.js");
const SPEC = path.join(here, "fixtures/bundle/split/openapi.yaml");

const run = (args, options = {}) =>
  spawnSync("node", [CLI_PATH, ...args], { encoding: "utf8", ...options });

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-pdf-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const isPdf = (file) => fs.readFileSync(file).subarray(0, 5).toString() === "%PDF-";
const pageCount = (file) =>
  (
    fs
      .readFileSync(file)
      .toString("latin1")
      .match(/\/Type \/Page\b/g) ?? []
  ).length;

test("rapidoc pdf", async (t) => {
  await t.test("writes <spec name>.pdf in the current folder", (t) => {
    const dir = tempDir(t);
    const result = run(["pdf", SPEC], { cwd: dir });
    assert.equal(result.status, 0, result.stderr);
    assert.ok(isPdf(path.join(dir, "openapi.pdf")));
    assert.match(result.stdout, /openapi\.pdf/);
    assert.match(result.stdout, /\d+ page\(s\)/);
  });

  await t.test("-o names the file and creates its folder; --quiet prints nothing", (t) => {
    const dir = tempDir(t);
    const output = path.join(dir, "out/reference.pdf");
    const result = run(["pdf", SPEC, "-o", output, "--quiet"]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(isPdf(output));
    assert.equal(result.stdout, "");
  });

  await t.test("-o never overwrites what the PDF is made from", (t) => {
    const dir = tempDir(t);
    const spec = path.join(dir, "api.json");
    const text = JSON.stringify({
      openapi: "3.1.0",
      info: { title: "A", version: "1" },
      paths: {},
    });
    fs.writeFileSync(spec, text);
    fs.symlinkSync(spec, path.join(dir, "link.json"));
    const labels = path.join(dir, "labels.json");
    fs.writeFileSync(labels, "{}");
    for (const args of [["api.json"], ["link.json"], ["labels.json", "--labels", labels]]) {
      const result = run(["pdf", "api.json", "-o", ...args], { cwd: dir });
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /would overwrite \S+, which it is made from/);
    }
    assert.equal(fs.readFileSync(spec, "utf8"), text);
    assert.equal(fs.readFileSync(labels, "utf8"), "{}");
  });

  await t.test("the section flags change what is in the PDF", (t) => {
    const dir = tempDir(t);
    const whole = path.join(dir, "whole.pdf");
    const bare = path.join(dir, "bare.pdf");
    assert.equal(run(["pdf", SPEC, "-o", whole, "--examples", "--api-list"]).status, 0);
    const result = run([
      "pdf",
      SPEC,
      "-o",
      bare,
      "--no-info",
      "--no-toc",
      "--no-security",
      "--schema-style",
      "table",
      "--title",
      "Orders",
      "--footer",
      "Acme",
    ]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(pageCount(bare) < pageCount(whole), `${pageCount(bare)} vs ${pageCount(whole)}`);
  });

  await t.test("--theme, --logo and --primary-color set the look", (t) => {
    const dir = tempDir(t);
    const logo = path.join(dir, "logo.svg");
    fs.writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"/>');
    const output = path.join(dir, "modern.pdf");
    const look = ["--theme", "modern", "--primary-color", "#0f4c81"];
    const result = run(["pdf", SPEC, "-o", output, "--logo", logo, ...look]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    assert.ok(isPdf(output));

    fs.writeFileSync(
      logo,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><desc>${"x".repeat(2 ** 20)}</desc></svg>`,
    );
    const large = run(["pdf", SPEC, "-o", output, "--logo", logo]);
    assert.equal(large.status, 0, large.stderr);
    assert.match(large.stderr, /logo is 1\.0 MB/);

    const missing = run(["pdf", SPEC, "-o", output, "--logo", "no-such-logo.png"]);
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /Logo file not found/);
    const color = run(["pdf", SPEC, "-o", output, "--theme", "classic", "--primary-color", "navy"]);
    assert.equal(color.status, 1);
    assert.match(color.stderr, /#rrggbb/);
    assert.equal(run(["pdf", SPEC, "--theme", "dark"], { cwd: dir }).status, 2);
  });

  await t.test("--toc-style lists operations by path or summary", (t) => {
    const dir = tempDir(t);
    const [byPath, bySummary] = ["path", "summary"].map((style) => {
      const output = path.join(dir, `${style}.pdf`);
      const result = run(["pdf", SPEC, "-o", output, "--toc-style", style]);
      assert.equal(result.status, 0, result.stderr);
      return fs.readFileSync(output);
    });
    assert.notEqual(byPath.length, bySummary.length);
    assert.equal(run(["pdf", SPEC, "--toc-style", "description"], { cwd: dir }).status, 2);
  });

  await t.test("with a rapipdf before version 4: says to update it", (t) => {
    const dir = tempDir(t);
    // Imported as <module>/node
    fs.writeFileSync(path.join(dir, "package.json"), '{ "type": "module" }');
    fs.writeFileSync(path.join(dir, "node"), "export const generatePdf = () => Buffer.from('');");
    const env = { ...process.env, RAPIDOC_PDF_MODULE: dir };
    const result = run(["pdf", SPEC], { cwd: dir, env });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /newer rapipdf/);
  });

  await t.test("--title and --schema-style object, of earlier versions, still work", (t) => {
    const dir = tempDir(t);
    const sizeWith = (...args) => {
      const output = path.join(dir, "out.pdf");
      const result = run(["pdf", SPEC, "-o", output, ...args]);
      assert.equal(result.status, 0, result.stderr);
      return fs.readFileSync(output).length;
    };
    assert.equal(sizeWith("--title", "Orders"), sizeWith("--cover-title", "Orders"));
    assert.equal(sizeWith("--schema-style", "object"), sizeWith("--schema-style", "tree"));
    assert.notEqual(sizeWith("--schema-style", "table"), sizeWith("--schema-style", "tree"));
  });

  await t.test("--language translates the labels", (t) => {
    const dir = tempDir(t);
    const sizeIn = (language) => {
      const output = path.join(dir, `${language}.pdf`);
      const result = run(["pdf", SPEC, "-o", output, "--language", language]);
      assert.equal(result.status, 0, result.stderr);
      return fs.readFileSync(output).length;
    };
    assert.notEqual(sizeIn("en"), sizeIn("de"));
    assert.equal(run(["pdf", SPEC, "--language", "xx"], { cwd: dir }).status, 2);
  });

  await t.test("--labels takes a JSON file of labels", (t) => {
    const dir = tempDir(t);
    const labels = path.join(dir, "labels.json");
    fs.writeFileSync(labels, JSON.stringify({ request: "ANFRAGE", response: "ANTWORT" }));
    const output = path.join(dir, "de.pdf");
    const result = run(["pdf", SPEC, "-o", output, "--labels", labels]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(isPdf(output));

    fs.writeFileSync(labels, "{ not json");
    const bad = run(["pdf", SPEC, "-o", output, "--labels", labels]);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /not valid JSON/);
  });

  await t.test(
    "problems: no spec, a missing file, a file that is not a spec, a bad choice",
    (t) => {
      const dir = tempDir(t);
      const none = run(["pdf"]);
      assert.equal(none.status, 2);
      assert.match(none.stderr, /needs a spec/);

      const missing = run(["pdf", "no-such-spec.yaml"], { cwd: dir });
      assert.equal(missing.status, 1);
      assert.match(missing.stderr, /File not found/);

      const notSpec = path.join(dir, "package.json");
      fs.writeFileSync(notSpec, '{ "name": "not-a-spec" }');
      const wrong = run(["pdf", notSpec], { cwd: dir });
      assert.equal(wrong.status, 1);
      assert.match(wrong.stderr, /Not an OpenAPI or Swagger document/);
      assert.ok(!fs.existsSync(path.join(dir, "package.pdf")), "nothing is written");

      const style = run(["pdf", SPEC, "--schema-style", "fancy"], { cwd: dir });
      assert.equal(style.status, 2);

      const font = run(["pdf", SPEC, "--font", "no-such-font.ttf"], { cwd: dir });
      assert.equal(font.status, 1);
      assert.match(font.stderr, /Font file not found/);
    },
  );

  await t.test("without rapipdf: says what to install", () => {
    const result = run(["pdf", SPEC], {
      env: { ...process.env, RAPIDOC_PDF_MODULE: "rapipdf-not-installed" },
    });
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes("npm install -D rapipdf"), result.stderr);
  });
});
