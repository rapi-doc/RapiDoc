import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { loadSpecFile } from "../src/node.js";

/*
 * Specs that come from a URL or are spread over files: what is loaded, and what is refused or reported.
 */

const specWith = (ref) => ({
  openapi: "3.0.0",
  info: { title: "T", version: "1" },
  paths: {
    "/a": {
      get: {
        responses: {
          200: { description: "ok", content: { "application/json": { schema: { $ref: ref } } } },
        },
      },
    },
  },
});
const schemaOf = (spec) => spec.paths["/a"].get.responses[200].content["application/json"].schema;

const requests = [];
const files = {}; // what the server has, by path
let server;
let base;
let dir;

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapipdf-loading-"));
  server = http.createServer((req, res) => {
    requests.push(req.url);
    if (!(req.url in files)) return res.writeHead(404).end();
    res.end(files[req.url]);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("a spec from a URL", () => {
  it("has the files its relative $refs point to, each relative to the one it is in", async () => {
    files["/api/spec.json"] = JSON.stringify(specWith("./schemas/pet.yaml#/Pet"));
    files["/api/schemas/pet.yaml"] =
      'Pet: { type: object, properties: { owner: { $ref: "../owner.json#/Owner" } } }';
    files["/api/owner.json"] = JSON.stringify({ Owner: { type: "string", title: "The owner" } });
    const schema = schemaOf(await loadSpecFile(`${base}/api/spec.json`));
    assert.equal(schema.properties.owner.title, "The owner");
  });

  it("can't reach a local file, however many folders up its $ref goes", async (t) => {
    const cwd = process.cwd();
    t.after(() => process.chdir(cwd));
    fs.mkdirSync(path.join(dir, "work"), { recursive: true });
    fs.writeFileSync(path.join(dir, "secret.yaml"), "Pet: { type: string, title: Secret }");
    process.chdir(path.join(dir, "work"));
    for (let up = 0; up < 7; up++) {
      files["/api/evil.json"] = JSON.stringify(specWith(`${"../".repeat(up)}secret.yaml#/Pet`));
      await assert.rejects(loadSpecFile(`${base}/api/evil.json`), /secret\.yaml: the server/);
    }
    const file = `file://${path.join(dir, "secret.yaml")}#/Pet`;
    files["/api/evil.json"] = JSON.stringify(specWith(file));
    await assert.rejects(loadSpecFile(`${base}/api/evil.json`), /could not be loaded/);
    // Nor through a local spec that takes in one from the web
    files["/api/part.json"] = JSON.stringify({ Pet: { $ref: "../../../secret.yaml#/Pet" } });
    const local = path.join(dir, "work/local.json");
    fs.writeFileSync(local, JSON.stringify(specWith(`${base}/api/part.json#/Pet`)));
    await assert.rejects(loadSpecFile(local), /secret\.yaml: the server answered 404/);
  });

  it("may be spread over more than twenty files", async () => {
    const spec = specWith("part0.json#/P");
    for (let i = 0; i < 30; i++) {
      files[`/many/part${i}.json`] = JSON.stringify({ P: { type: "string", title: `Part ${i}` } });
      spec.paths[`/p${i}`] = specWith(`part${i}.json#/P`).paths["/a"];
    }
    files["/many/spec.json"] = JSON.stringify(spec);
    const loaded = await loadSpecFile(`${base}/many/spec.json`);
    const last = loaded.paths["/p29"].get.responses[200].content["application/json"].schema;
    assert.equal(last.title, "Part 29");
  });

  it("says why it can't be loaded", async () => {
    await assert.rejects(loadSpecFile(`${base}/nope.json`), /nope\.json: the server answered 404/);
    await assert.rejects(loadSpecFile("http://127.0.0.1:1/a.json"), /127\.0\.0\.1:1\/a\.json: /);
    files["/page"] = "<!doctype html><p>Sign in</p>";
    await assert.rejects(loadSpecFile(`${base}/page`), /page: it is not JSON or YAML/);
    files["/bad.yaml"] = "openapi: 3.0.0\ninfo:\n  title: a: b\n";
    // the reader's message: what is wrong, "(line:column)" and the lines around it
    await assert.rejects(loadSpecFile(`${base}/bad.yaml`), /bad\.yaml: .*\(3:\d+\)/s);
  });
});

describe("a $ref to a file", () => {
  it("that can't be loaded is an error with the name of every such file", async () => {
    const spec = specWith("./gone.yaml#/Pet");
    spec.paths["/b"] = specWith("./lost.yaml#/Pet").paths["/a"];
    const file = path.join(dir, "holes.json");
    fs.writeFileSync(file, JSON.stringify(spec));
    await assert.rejects(loadSpecFile(file), (err) => {
      assert.match(err.message, /gone\.yaml: file not found/);
      assert.match(err.message, /lost\.yaml: file not found/);
      return true;
    });
  });

  it("that is there but lacks the part asked for is an error too; a schema inside itself is not", async () => {
    fs.writeFileSync(
      path.join(dir, "tree.yaml"),
      'Tree: { type: object, properties: { child: { $ref: "./tree.yaml#/Tree" } } }',
    );
    const file = path.join(dir, "part.json");
    fs.writeFileSync(file, JSON.stringify(specWith("./tree.yaml#/Bush")));
    await assert.rejects(loadSpecFile(file), /lead nowhere: \.\/tree\.yaml#\/Bush/);
    fs.writeFileSync(file, JSON.stringify(specWith("./tree.yaml#/Tree")));
    assert.equal(schemaOf(await loadSpecFile(file)).type, "object");
  });

  it("needs to know where the spec is; a URL does not", async () => {
    await assert.rejects(loadSpecFile(specWith("./pet.yaml#/Pet")), /\.\/pet\.yaml.*path or URL/);
    files["/pet.json"] = JSON.stringify({ Pet: { type: "string", title: "By URL" } });
    assert.equal(schemaOf(await loadSpecFile(specWith(`${base}/pet.json#/Pet`))).title, "By URL");
  });

  it("inside an example or an extension is only text", async () => {
    const spec = specWith("#/components/schemas/Pet");
    spec["x-vendor"] = { $ref: "./vendor.yaml" };
    spec.components = {
      schemas: { Pet: { type: "object", example: { $ref: "./not-a-file.yaml" } } },
    };
    await loadSpecFile(spec);
  });
});

it("keeps a version written as a number in YAML as it is written", async () => {
  const spec = await loadSpecFile(
    "openapi: 3.0.0\ninfo:\n  title: T\n  version: 1.10\npaths: {}\n",
  );
  assert.equal(spec.info.version, "1.10");
});
