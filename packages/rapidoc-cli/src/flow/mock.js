import path from "node:path";
import { loadMock } from "../lib/engines.js";
import { readMockConfig } from "../lib/mock-config.js";

/*
 * `flow run --mock`: @rapidoc/mock, started in this process on a free port, answers every source
 * description that has no --server, from its OpenAPI document, so Arazzo files run as contract tests
 * before a server exists. It runs stateful (a create is read back by the next step), with the
 * corrections of a mock.config.yaml beside a spec or in the current folder, as `rapidoc mock
 * --stateful` reads them. A step's `x-mock-server-status-code` asks the mock for that status with
 * `Prefer: code=`, as the run panel of <rapi-flow> does: codes used in turn per attempt, or at random
 * with `random:`.
 */

const isUrl = (text) => /^https?:\/\//i.test(text);

const slug = (text) =>
  String(text)
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "api";

/**
 * Starts the mock for the sources of `targets` that `servers` doesn't place.
 * @param {import("./load.js").FlowTarget[]} targets
 * @param {Record<string, string>} servers --server, by source name
 * @param {{ warning?: (text: string) => void }} [reporter]
 * @returns {Promise<{ urlOf: (location: string) => string | undefined, mocked: string[],
 *   close: () => Promise<void> }>} `urlOf`: the base URL of a spec the mock serves; `mocked`: the
 *   source names it serves
 */
export async function startFlowMock(targets, servers, reporter = {}) {
  const byLocation = new Map();
  const names = new Set();
  for (const target of targets) {
    for (const source of target.sources || []) {
      if (servers[source.name] || byLocation.has(source.location)) continue;
      // the source's own name, made unique when two files give the same name to different specs
      const base = slug(source.name);
      let id = base;
      for (let n = 2; [...byLocation.values()].some((api) => api.id === id); n++)
        id = `${base}-${n}`;
      byLocation.set(source.location, { id, fullPath: source.location });
      names.add(source.name);
    }
  }
  if (!byLocation.size) {
    reporter.warning?.("--mock: every source has a --server, so nothing is mocked");
    return { urlOf: () => undefined, mocked: [], close: async () => {} };
  }
  const apis = [...byLocation.values()];
  const mockConfig = await readMockConfig({
    dirs: [
      ...apis.filter((api) => !isUrl(api.fullPath)).map((api) => path.dirname(api.fullPath)),
      process.cwd(),
    ],
  });
  const { startMockServer } = await loadMock();
  const server = await startMockServer({
    apis,
    port: 0,
    stateful: {
      config: mockConfig?.config,
      configFile: mockConfig && path.relative(process.cwd(), mockConfig.file),
    },
    log: () => {},
    warn: (line) => reporter.warning?.(`mock: ${line}`),
  });
  for (const { id, error } of server.skipped)
    reporter.warning?.(`mock: ${id} is not served: ${error.split("\n")[0]}`);
  return {
    urlOf: (location) => {
      const api = byLocation.get(location);
      return api && `${server.url}/${api.id}`;
    },
    mocked: [...names],
    close: server.close,
  };
}

/** A step's `x-mock-server-status-code` for one attempt (1-based), or "" for none. */
export function mockStatusCode(value, attempt) {
  const text = Array.isArray(value) ? value.join(",") : String(value ?? "").trim();
  const prefixed = /^(cycle|random|first)\s*:\s*(.*)$/i.exec(text);
  const strategy = prefixed ? prefixed[1].toLowerCase() : "cycle";
  const codes = (prefixed ? prefixed[2] : text)
    .split(",")
    .map((code) => code.trim())
    .filter(Boolean);
  if (!codes.length) return "";
  if (strategy === "random") return codes[Math.floor(Math.random() * codes.length)];
  if (strategy === "first") return codes[0];
  return codes[(attempt - 1) % codes.length];
}
