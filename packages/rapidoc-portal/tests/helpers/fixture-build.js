/**
 * One build of the Petstore fixture, shared by the test files of a `node --test` run.
 *
 * engine.test.js builds the Petstore fixture and checks the build itself (its result, and that nothing is left in
 * the project). It builds into `fixtureBuildDir()` and calls `markFixtureBuildDone()` once its checks pass.
 * layout.test.js only needs the output: `sharedFixtureBuild()` gives it that folder when the run already
 * has it, and it builds its own otherwise (when it runs alone, or engine.test.js failed).
 *
 * The folder is keyed by the test runner's process id (each file runs in a child of it), so two runs never
 * share a build, and a later run never sees a stale one. Folders of runs that have ended are removed.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PREFIX = "rapidoc-fixture-build-";
const DONE = ".fixture-build-done";

/** Set by node --test in the process of each test file. */
const underTestRunner = Boolean(process.env.NODE_TEST_CONTEXT);

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM";
  }
}

function removeFoldersOfEndedRuns() {
  for (const name of fs.readdirSync(os.tmpdir())) {
    const pid = Number(name.slice(PREFIX.length));
    if (name.startsWith(PREFIX) && Number.isInteger(pid) && !isAlive(pid)) {
      fs.rmSync(path.join(os.tmpdir(), name), { recursive: true, force: true });
    }
  }
}

/**
 * The folder to build the Petstore fixture into: empty, and shared with the run's other files when under the test
 * runner, else a new temporary folder. `shared` says which; a test removes the folder only when it is not.
 */
export function fixtureBuildDir() {
  if (!underTestRunner) {
    return { dir: fs.mkdtempSync(path.join(os.tmpdir(), "rapidoc-portal-build-")), shared: false };
  }
  removeFoldersOfEndedRuns();
  const dir = path.join(os.tmpdir(), `${PREFIX}${process.ppid}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  return { dir, shared: true };
}

/** Marks the shared build as complete and checked, for the run's other files to use. */
export function markFixtureBuildDone(dir) {
  fs.writeFileSync(path.join(dir, DONE), "");
}

/** The folder of this run's checked the Petstore fixture build, or null when there is none. */
export function sharedFixtureBuild() {
  if (!underTestRunner) return null;
  const dir = path.join(os.tmpdir(), `${PREFIX}${process.ppid}`);
  return fs.existsSync(path.join(dir, DONE)) ? dir : null;
}
