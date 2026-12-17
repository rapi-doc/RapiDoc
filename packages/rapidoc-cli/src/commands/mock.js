import fs from "node:fs";
import path from "node:path";
import { loadMock, loadPortal } from "../lib/engines.js";
import { ProblemError, UsageError } from "../lib/errors.js";
import { readMockConfig } from "../lib/mock-config.js";
import { icon, info, warn } from "../lib/output.js";
import { startOnFreePort } from "../lib/ports.js";

// The portal's config file names (CONFIG_CANDIDATES in @rapidoc/portal), checked without loading the portal engine.
export const hasPortalConfig = (dir) =>
  fs.readdirSync(dir).some((name) => /^rapidoc\.config\.(ya?ml|json|m?js|ts)$/.test(name));

/** An http(s) address given in place of a spec file. */
export const isUrl = (target) => /^https?:\/\//i.test(target);

/** A segment of an address's path as text (`orders%20api.yaml` -> `orders api.yaml`). */
const decoded = (segment) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "api";

/**
 * Mock ids for spec files: the file name without its extension (`specs/orders-api.yaml` → `orders-api`). Files that
 * would share an id get their parent folders in front until they differ (`billing-v2/openapi.yaml` →
 * `billing-v2-openapi`); the same input always gives the same ids. An http(s) address is named the same way, from
 * its path, with its host as the outermost folder (`https://example.com/v2/openapi.yaml` → `openapi`, then
 * `v2-openapi`); its `fullPath` is the address.
 */
export function mockApisFromFiles(files) {
  const fullPaths = [
    ...new Set(files.map((file) => (isUrl(file) ? new URL(file).href : path.resolve(file)))),
  ];
  const segments = fullPaths.map((fullPath) => {
    const url = isUrl(fullPath) && new URL(fullPath);
    const parts = url
      ? [url.hostname, ...url.pathname.split("/").filter(Boolean).map(decoded)]
      : fullPath.split(path.sep).filter(Boolean);
    parts[parts.length - 1] = parts.at(-1).replace(/\.(ya?ml|json)$/i, "");
    return parts;
  });
  const idOf = (parts, depth) => slug(parts.slice(-depth).join("-"));
  const ids = segments.map((parts) => idOf(parts, 1));
  const groups = new Map();
  ids.forEach((id, i) => groups.set(id, [...(groups.get(id) || []), i]));
  for (const indices of groups.values()) {
    if (indices.length < 2) continue;
    const longest = Math.max(...indices.map((i) => segments[i].length));
    let depth = 2;
    while (
      depth < longest &&
      new Set(indices.map((i) => idOf(segments[i], depth))).size < indices.length
    )
      depth++;
    for (const i of indices) ids[i] = idOf(segments[i], depth);
  }
  const used = new Set();
  return fullPaths.map((fullPath, i) => {
    let id = ids[i];
    for (let n = 2; used.has(id); n++) id = `${ids[i]}-${n}`;
    used.add(id);
    return { id, fullPath };
  });
}

/** The HAR file of --har, parsed; one that can't be read is a problem in the input. */
function readHar(file) {
  const location = path.resolve(file);
  if (!fs.existsSync(location)) throw new ProblemError(`--har ${file}: file not found`);
  try {
    return JSON.parse(fs.readFileSync(location, "utf8"));
  } catch (err) {
    throw new ProblemError(`--har ${file}: not JSON: ${err.message}`);
  }
}

/** The local specs in a portal's apis:, every version: the default under /<id>, the others under /<id>/<version>. */
async function apisFromPortal(folder) {
  const portal = await loadPortal("mock");
  let config;
  try {
    ({ config } = await portal.loadConfig(folder));
  } catch (err) {
    throw new ProblemError(err.message);
  }
  const apis = [];
  for (const api of config.apis || []) {
    // The other versions go first: the mock server tries the APIs in order, and /<id>/* would also take
    // /<id>/<version>/... requests.
    for (const version of [...api.versions.slice(1), api.versions[0]]) {
      const id = version.isDefault ? api.id : `${api.id}/${version.version}`;
      if (version.isRemote) info(`${icon("⏭️ ")}${id}: ${version.spec} (remote, not mocked)`);
      else apis.push({ id, title: api.title, fullPath: version.fullPath });
    }
  }
  if (!apis.length) throw new ProblemError(`${folder} has no local specs under apis: to mock.`);
  return apis;
}

export default {
  name: "mock",
  usage: "mock [dir|spec...] [--har file]",
  summary: "Mock server for a portal's APIs, a folder of specs or spec files, each under /<api id>",
  description:
    "A portal folder mocks the local specs in its apis:. A folder without rapidoc.config.yaml is mocked\nfile by file (orders-api.yaml under /orders-api), as are spec files given by name. A spec can\nalso be an http(s) address (https://example.com/orders-api.yaml under /orders-api), read at start.\n--har plays back the responses a HAR file recorded (a rapidoc flow run's run.har: each source under\n/<source>), before any spec; with --har alone, no specs are looked for.",
  positionals: { name: "dir|spec", max: Infinity },
  options: {
    port: {
      type: "string",
      kind: "port",
      value: "number",
      description: "Port to listen on (default 4010)",
    },
    host: {
      type: "string",
      value: "host",
      default: "localhost",
      description:
        "Address to listen on (0.0.0.0 opens the mock, and its control API, to your network: for a container or a shared test server)",
    },
    issuer: {
      type: "string",
      value: "url",
      description: "OpenID Connect issuer whose tokens are accepted (default $RAPIDOC_MOCK_ISSUER)",
    },
    audience: {
      type: "string",
      value: "id",
      description: "Audience tokens must be issued for (default $RAPIDOC_MOCK_AUDIENCE)",
    },
    seed: {
      type: "string",
      kind: "int",
      value: "number",
      description: "Seed for generated data (default 1)",
    },
    stateful: {
      type: "boolean",
      description:
        "Keep state: creates, updates and deletes change stored records that reads and lists return, seeded from the spec",
    },
    rows: {
      type: "string",
      kind: "int",
      value: "number",
      description: "With --stateful: seed records per resource (default 10)",
    },
    "mock-config": {
      type: "string",
      value: "file",
      description:
        "With --stateful: your corrections to what the mock worked out (default: mock.config.yaml beside the spec or in the folder)",
    },
    har: {
      type: "string",
      value: "file",
      description:
        "Answer requests with the responses recorded in this HAR file (matched by method, path, then order)",
    },
    delay: {
      type: "string",
      kind: "int",
      value: "ms",
      description: "Wait this long before every API response, to see loading states (default 0)",
    },
    "stream-interval": {
      type: "string",
      kind: "int",
      value: "ms",
      description:
        "Gap between the items of a streamed response (OpenAPI 3.2 itemSchema: SSE, JSON Lines) (default 300)",
    },
  },
  examples: [
    "rapidoc mock",
    "rapidoc mock ./specs --port 4011",
    "rapidoc mock orders-api.yaml billing-api.yaml",
    "rapidoc mock orders-api.yaml --stateful",
    "rapidoc mock https://example.com/specs/orders-api.yaml --stateful",
    "rapidoc mock --har flow-results/run.har",
    "rapidoc mock --issuer https://example.us.auth0.com/ --audience https://api.example.com",
  ],

  async run({ values, positionals }) {
    // files and folders resolved, http(s) addresses as given (the mock reads them at start), in the order given
    const targets = positionals.map((target) => (isUrl(target) ? target : path.resolve(target)));
    const har = values.har ? readHar(values.har) : undefined;
    // --har alone plays back the recording; nothing else is looked for
    const harOnly = har && !targets.length;
    if (!targets.length && !harOnly) targets.push(process.cwd());
    for (const target of targets) {
      if (!isUrl(target) && !fs.existsSync(target)) throw new ProblemError(`Not found: ${target}`);
    }
    const isDir = (target) => !isUrl(target) && fs.statSync(target).isDirectory();

    let apis;
    const folder = targets.length === 1 && isDir(targets[0]) ? targets[0] : null;
    if (harOnly) {
      apis = [];
    } else if (folder && hasPortalConfig(folder)) {
      apis = await apisFromPortal(folder);
    } else if (folder) {
      const { findOpenApiSpecs } = await import("create-rapidoc/scaffold");
      const files = findOpenApiSpecs(folder).map((file) => path.join(folder, file));
      if (!files.length)
        throw new ProblemError(
          `${folder} has no rapidoc.config.yaml and no OpenAPI files to mock.`,
        );
      info(
        `\n${icon("📂")}No rapidoc.config.yaml in ${folder}: mocking the ${files.length} OpenAPI file(s) found there.`,
      );
      apis = mockApisFromFiles(files);
    } else {
      const dirs = targets.filter(isDir);
      if (dirs.length) {
        throw new UsageError(
          `Pass one folder, or one or more spec files (not both): ${dirs.join(", ")}`,
          { command: "mock" },
        );
      }
      apis = mockApisFromFiles(targets);
    }

    // The user's corrections for the stateful mode: the file named, else mock.config.yaml (or .yml) in the
    // folder being mocked, beside the first spec, or in the current folder
    let mockConfig;
    if (values.stateful) {
      mockConfig = await readMockConfig({
        file: values["mock-config"],
        dirs: [
          folder,
          ...apis.filter((api) => !isUrl(api.fullPath)).map((api) => path.dirname(api.fullPath)),
          process.cwd(),
        ],
      });
    } else if (values["mock-config"]) {
      warn("--mock-config is used with --stateful only; ignored.");
    }

    const issuer = values.issuer || process.env.RAPIDOC_MOCK_ISSUER || undefined;
    const audience = values.audience || process.env.RAPIDOC_MOCK_AUDIENCE || undefined;
    const { startMockServer, DEFAULT_PORT } = await loadMock();
    let server;
    try {
      server = await startOnFreePort(
        (port) =>
          startMockServer({
            apis,
            port,
            host: values.host,
            issuer,
            audience,
            seed: values.seed,
            stateful: values.stateful
              ? {
                  rows: values.rows,
                  config: mockConfig?.config,
                  configFile: mockConfig && path.relative(process.cwd(), mockConfig.file),
                }
              : false,
            // the Mock UI's Lint section: run when it is first asked for, not at start
            lint: values.stateful
              ? async (api) => {
                  const { lintForMock } = await import("../lint/for-mock.js");
                  return lintForMock(api, {
                    apiIds: apis.map((one) => one.id),
                    mockConfig: mockConfig?.config,
                    folder: folder && hasPortalConfig(folder) ? folder : undefined,
                  });
                }
              : undefined,
            delay: values.delay,
            streamInterval: values["stream-interval"],
            har,
          }),
        values.port ?? DEFAULT_PORT ?? 4010,
        // the address the mock binds for `localhost` (startMockServer)
        { host: values.host === "localhost" ? "127.0.0.1" : values.host },
      );
    } catch (err) {
      if (err.exitCode) throw err; // a busy port without --port, or a cancelled question
      if (har && err.message.startsWith("not a HAR file"))
        throw new ProblemError(`--har ${values.har}: ${err.message}`);
      throw new ProblemError(`Mock server failed: ${err.message}`);
    }

    info(`\n${icon("🧪")}Mock server: ${server.url}`);
    const fileOf = new Map(
      apis.map((api) => [
        api.id,
        isUrl(api.fullPath) ? api.fullPath : path.relative(process.cwd(), api.fullPath),
      ]),
    );
    for (const api of server.apis) {
      info(
        `   • ${server.url}/${api.id}  ${api.title ? `${api.title}, ` : ""}${api.operations} operation(s)  (${fileOf.get(api.id)})`,
      );
    }
    if (server.har) {
      const { entries, sources, notes } = server.har;
      info(
        `   • Recorded: ${entries} response(s) from ${path.relative(process.cwd(), path.resolve(values.har))}`,
      );
      for (const source of sources)
        info(`   • ${server.url}/${source}  recorded responses of ${source}`);
      if (sources.length)
        info(
          `   • Replay:   rapidoc flow run ${sources.map((one) => `--server ${one}=${server.url}/${one}`).join(" ")}`,
        );
      for (const note of notes) warn(note, "   ");
    }
    for (const api of server.apis.filter((one) => one.stateful)) {
      const { resources, confident, needsReview, plainMock } = api.stateful;
      const names = Object.keys(resources);
      const records = Object.values(resources).reduce((sum, count) => sum + count, 0);
      info(
        `   • State:    ${api.id}: ${names.length} resource(s), ${records} record(s). Operations: ${confident} stateful, ${needsReview} needs review, ${plainMock} static`,
      );
    }
    if (mockConfig) {
      info(`   • Config:   ${path.relative(process.cwd(), mockConfig.file)}`);
    }
    if (server.apis.some((one) => one.stateful)) {
      info(`   • Mock UI:  ${server.url}/__mock/ui`);
      info(
        `   • Control:  ${server.url}/__mock  (POST reset, GET state, POST snapshot, POST restore)`,
      );
    }
    for (const api of server.skipped)
      warn(`${api.id}: not served (${api.error.split("\n")[0]})`, "   ");
    if (harOnly) {
      // a recording has no tokens to check and no responses to pick
    } else if (issuer) {
      info(
        `   • Tokens:   verified against ${issuer}${audience ? ` for ${audience}` : ""}; scopes from scope, scp or permissions`,
      );
      if (!audience)
        warn(
          "No audience set (--audience or RAPIDOC_MOCK_AUDIENCE): tokens for any API are accepted.",
          "   ",
        );
    } else {
      info(
        "   • Tokens:   not verified, any bearer token passes (set --issuer or RAPIDOC_MOCK_ISSUER to check them)",
      );
    }
    if (!harOnly)
      info(
        "   • Try:      Prefer: code=404 picks a documented response; Prefer: example=<name> an example\n",
      );

    const stop = async () => {
      await server.close();
      process.exit(0);
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  },
};
