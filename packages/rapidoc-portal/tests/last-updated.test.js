import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { lastUpdatedDates } from "../src/engine/last-updated.js";
import { syncDocs } from "../src/engine/sync-docs.js";

describe("When a guide last changed (docs.lastUpdated)", () => {
  let dir;
  let repo;
  const docs = () => path.join(repo, "portal", "docs");
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(docs(), file)), { recursive: true });
    fs.writeFileSync(path.join(docs(), file), text);
  };
  const git = (cwd, args, date) =>
    execFileSync(
      "git",
      [
        "-c",
        "user.name=t",
        "-c",
        "user.email=t@example.com",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      {
        cwd,
        stdio: "pipe",
        env: { ...process.env, ...(date && { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }) },
      },
    );
  const commit = (date) => {
    git(repo, ["add", "-A"]);
    git(repo, ["commit", "-qm", "x"], date);
  };

  before(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-dates-"));
    repo = path.join(dir, "repo");
    fs.mkdirSync(repo);
    git(repo, ["init", "-q"]);
    write("a.md", "# A\n\nThe first page of the guides.\n");
    write("sub/ü b.md", "# B\n\nThe second page of the guides.\n");
    commit("2026-01-01T10:00:00Z");
    write("a.md", "# A\n\nThe first page of the guides, changed.\n");
    commit("2026-02-01T10:00:00Z");
    fs.renameSync(path.join(docs(), "a.md"), path.join(docs(), "renamed.md"));
    commit("2026-03-01T10:00:00Z");
    write("new.md", "not committed");
  });
  after(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("is the last commit that changed the file; a rename alone does not count", () => {
    assert.deepEqual(Object.fromEntries(lastUpdatedDates(docs())), {
      "renamed.md": "2026-02-01T10:00:00.000Z",
      "sub/ü b.md": "2026-01-01T10:00:00.000Z",
    });
  });

  it("does not take the date of another file that had the name before", () => {
    write("old.md", "# Old\n\nAbout something else entirely.\n");
    write("b.md", "# B\n\nA page that goes away.\n");
    commit("2026-04-01T10:00:00Z");
    fs.rmSync(path.join(docs(), "b.md"));
    commit("2026-05-01T10:00:00Z");
    fs.renameSync(path.join(docs(), "old.md"), path.join(docs(), "b.md"));
    commit("2026-06-01T10:00:00Z");
    assert.equal(lastUpdatedDates(docs()).get("b.md"), "2026-04-01T10:00:00.000Z");
  });

  it("counts a change that a branch made under the name before the rename", () => {
    const branch = git(repo, ["branch", "--show-current"]).toString().trim();
    write("before.md", "# Before\n\nOne page.\n\nWith two paragraphs.\n");
    commit("2026-07-01T10:00:00Z");
    git(repo, ["branch", "work"]);
    fs.renameSync(path.join(docs(), "before.md"), path.join(docs(), "after.md"));
    commit("2026-07-02T10:00:00Z");
    git(repo, ["checkout", "-q", "work"]);
    write("before.md", "# Before\n\nOne page.\n\nWith two paragraphs, changed.\n");
    commit("2026-07-03T10:00:00Z");
    git(repo, ["checkout", "-q", branch]);
    git(repo, ["merge", "-q", "--no-edit", "work"], "2026-07-04T10:00:00Z");
    assert.equal(lastUpdatedDates(docs()).get("after.md"), "2026-07-03T10:00:00.000Z");
  });

  it("has no dates, and says why, in a shallow clone and outside Git", () => {
    const shallow = path.join(dir, "shallow");
    git(dir, ["clone", "-q", "--depth", "1", pathToFileURL(repo).href, shallow]);
    const lines = [];
    assert.equal(lastUpdatedDates(path.join(shallow, "portal/docs"), (l) => lines.push(l)).size, 0);
    const plain = path.join(dir, "plain");
    fs.mkdirSync(plain);
    assert.equal(lastUpdatedDates(plain, (l) => lines.push(l)).size, 0);
    assert.match(lines[0], /shallow Git clone.*fetch-depth: 0/);
    assert.match(lines[1], /not in a Git repository/);
  });

  it("goes into the page, unless the page sets a date or false itself", () => {
    const src = path.join(dir, "src");
    const out = path.join(dir, "out");
    fs.mkdirSync(src);
    fs.writeFileSync(path.join(src, "a.md"), "---\ntitle: A\n---\nx\n");
    fs.writeFileSync(path.join(src, "b.md"), "---\ntitle: B\nlastUpdated: false\n---\nx\n");
    const date = "2026-02-01T10:00:00.000Z";
    syncDocs(src, out, {
      lastUpdated: new Map([
        ["a.md", date],
        ["b.md", date],
      ]),
    });
    const read = (name) => fs.readFileSync(path.join(out, "docs", name), "utf8");
    assert.match(read("a.md"), /^lastUpdated: 2026-02-01T10:00:00\.000Z$/m);
    assert.match(read("b.md"), /^lastUpdated: false$/m);
    assert.doesNotMatch(read("b.md"), /2026/);
  });
});
