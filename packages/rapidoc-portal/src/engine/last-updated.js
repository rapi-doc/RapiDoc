/**
 * When each guide last changed (`docs.lastUpdated` in the config), from the project's Git history.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function git(cwd, ...args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1024 ** 3 });
  return result.status === 0 ? result.stdout : null;
}

/**
 * The date of the last commit that changed each file of docs/. A commit that only renames a file does not
 * count. A file that is not committed has no date.
 *
 * Without the full history there are no dates, and a warning: in the shallow clone that CI services make by
 * default, every file seems to be from the newest commit.
 *
 * @param {string} docsDir - Absolute path
 * @param {(line: string) => void} [warn]
 * @returns {Map<string, string>} path in docs/ (with /) → ISO date
 */
export function lastUpdatedDates(docsDir, warn = () => {}) {
  const dates = new Map();
  if (!fs.existsSync(docsDir)) return dates;
  const shallow = git(docsDir, "rev-parse", "--is-shallow-repository")?.trim();
  if (shallow !== "false") {
    warn(
      shallow === "true"
        ? 'docs.lastUpdated: no dates, because this is a shallow Git clone. Fetch the full history (GitHub Actions: "fetch-depth: 0" for actions/checkout).'
        : "docs.lastUpdated: no dates, because the docs folder is not in a Git repository.",
    );
    return dates;
  }
  const log = git(
    docsDir,
    "log",
    "--no-show-signature",
    "-z",
    "-M",
    "--relative",
    "--name-status",
    "--format=%x01%ct",
    ".",
  );
  const fields = (log || "").split("\0");
  // Newest first. What a file was called before a rename → its name now, or null for a name that another file
  // had before this one was renamed to it
  const renamed = new Map();
  const nameNow = (name) => (renamed.has(name) ? renamed.get(name) : name);
  const setDate = (name, date) => {
    if (name !== null && !dates.has(name)) dates.set(name, date);
  };
  const exists = (name) => fs.existsSync(path.join(docsDir, name));
  let date;
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i].replace(/^\n+/, "");
    if (field.startsWith("\x01")) {
      date = new Date(Number(field.slice(1)) * 1000).toISOString();
    } else if (/^[RC]\d+$/.test(field)) {
      const [from, to] = [fields[++i], fields[++i]];
      const now = nameNow(to);
      if (field !== "R100") setDate(now, date);
      if (field.startsWith("R")) {
        // A branch changed the file under its old name after this rename, and was merged
        const later = exists(from) ? undefined : dates.get(from);
        if (later && now !== null && !(dates.get(now) > later)) dates.set(now, later);
        renamed.set(to, null).set(from, now);
      }
    } else if (/^[A-Z]$/.test(field)) {
      const name = fields[++i];
      // The older changes of a deleted file are not those of another file that had its name
      if (field === "D" && !renamed.has(name) && !exists(name)) renamed.set(name, null);
      setDate(nameNow(name), date);
    }
  }
  return new Map([...dates].filter(([name]) => exists(name)));
}
