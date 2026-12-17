import path from "node:path";
import { coerceInput } from "@rapidoc/mcp";
import { UsageError } from "../lib/errors.js";
import { closest } from "../lib/suggest.js";

/*
 * The command line of `rapidoc flow run` and its environment variables: each option can also come from
 * RAPIDOC_FLOW_<NAME> (an option given wins). Lists in a variable are comma-separated; --input and
 * RAPIDOC_FLOW_INPUT also take a JSON object, for nested values.
 */

const COMMAND = "flow";

/** The response checks (checks.js) and the levels --severity gives them. */
export const RESPONSE_CHECKS = [
  "STATUS_CODE_CHECK",
  "CONTENT_TYPE_CHECK",
  "RESPONSE_HEADER_CHECK",
  "SCHEMA_CHECK",
];
export const SEVERITIES = ["error", "warn", "off"];

/** The value of an option, else its environment variable, else undefined. */
function fromEnv(values, name, env) {
  if (values[name] !== undefined) return values[name];
  const variable = `RAPIDOC_FLOW_${name.toUpperCase().replace(/-/g, "_")}`;
  const raw = env[variable];
  return raw === undefined || raw === "" ? undefined : raw;
}

/** A repeatable option as a list: the option's values, else the variable split on commas. */
function list(values, name, env) {
  const value = fromEnv(values, name, env);
  if (value === undefined) return [];
  if (Array.isArray(value)) return value;
  return splitList(value);
}

/** `a=1,b=2` → ["a=1", "b=2"]; a JSON object stays whole. */
function splitList(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) return [trimmed];
  return trimmed
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** The longest a timer waits (2^31 - 1 ms, about 24 days): a longer one fires at once. */
const MAX_TIMEOUT = 2_147_483_647;

function positiveInt(values, name, env, fallback, max = Number.MAX_SAFE_INTEGER) {
  const value = fromEnv(values, name, env);
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0)
    throw new UsageError(`--${name} needs a whole number above 0, got "${value}"`, {
      command: COMMAND,
    });
  if (number > max)
    throw new UsageError(`--${name} can be ${max} at most, got "${value}"`, { command: COMMAND });
  return number;
}

/** A switch: the option, else its variable as true / 1 / yes (anything else is off). */
function flag(values, name, env) {
  const value = fromEnv(values, name, env);
  if (typeof value === "boolean") return value;
  return value !== undefined && /^(1|true|yes)$/i.test(String(value).trim());
}

/**
 * --severity '{"SCHEMA_CHECK":"warn"}': the level of each response check (error, warn, off), or
 * `SCHEMA_CHECK=warn,STATUS_CODE_CHECK=off`. Names and levels are checked.
 */
export function parseSeverity(text) {
  if (text === undefined) return {};
  const raw = String(text).trim();
  let entries;
  if (raw.startsWith("{")) {
    let object;
    try {
      object = JSON.parse(raw);
    } catch (err) {
      throw new UsageError(`--severity: not valid JSON: ${err.message}`, { command: COMMAND });
    }
    if (!object || typeof object !== "object" || Array.isArray(object))
      throw new UsageError("--severity: JSON must be an object of check names", {
        command: COMMAND,
      });
    entries = Object.entries(object);
  } else {
    entries = splitList(raw).map((part) => {
      const at = part.indexOf("=");
      return at > 0 ? [part.slice(0, at).trim(), part.slice(at + 1).trim()] : [part, ""];
    });
  }
  const severity = {};
  for (const [check, level] of entries) {
    const name = String(check).toUpperCase();
    if (!RESPONSE_CHECKS.includes(name)) {
      const suggestion = closest(name, RESPONSE_CHECKS);
      throw new UsageError(
        `--severity: no check ${check}; the checks are ${RESPONSE_CHECKS.join(", ")}.${suggestion ? ` Did you mean ${suggestion}?` : ""}`,
        { command: COMMAND },
      );
    }
    const value = String(level).toLowerCase();
    if (!SEVERITIES.includes(value))
      throw new UsageError(`--severity: ${name} must be ${SEVERITIES.join(", ")}, got "${level}"`, {
        command: COMMAND,
      });
    severity[name] = value;
  }
  return severity;
}

/**
 * Inputs from `--input key=value` (repeatable) or `--input '{"key": …}'`. Values from `key=value` stay
 * strings here; coerceInputs turns them into each workflow's input types.
 * @returns {{ values: Record<string, unknown>, typed: Set<string> }} typed: keys that came from JSON
 */
export function parseInputs(entries) {
  const values = {};
  const typed = new Set();
  for (const entry of entries) {
    const text = String(entry).trim();
    if (text.startsWith("{")) {
      let object;
      try {
        object = JSON.parse(text);
      } catch (err) {
        throw new UsageError(`--input: not valid JSON: ${err.message}`, { command: COMMAND });
      }
      if (!object || typeof object !== "object" || Array.isArray(object))
        throw new UsageError("--input: JSON must be an object of inputs", { command: COMMAND });
      for (const [key, value] of Object.entries(object)) {
        values[key] = value;
        typed.add(key);
      }
      continue;
    }
    const at = text.indexOf("=");
    if (at <= 0)
      throw new UsageError(`--input takes key=value or a JSON object, got "${text}"`, {
        command: COMMAND,
      });
    const key = text.slice(0, at).trim();
    values[key] = text.slice(at + 1);
    typed.delete(key);
  }
  return { values, typed };
}

/** `--server name=url` (repeatable) → { name: url }. */
export function parseServers(entries) {
  const servers = {};
  for (const entry of entries) {
    const text = String(entry).trim();
    const at = text.indexOf("=");
    const name = at > 0 ? text.slice(0, at).trim() : "";
    const url = at > 0 ? text.slice(at + 1).trim() : "";
    if (!name || !/^https?:\/\//i.test(url))
      throw new UsageError(
        `--server takes <source>=<http(s) URL>, the name of a source description and where its API is, got "${text}"`,
        { command: COMMAND },
      );
    servers[name] = url;
  }
  return servers;
}

/**
 * A workflow's inputs: the given values that it declares, converted to the types of its inputs
 * schema (a key=value value is a string: "3" for an integer input becomes 3), as <rapi-flow>'s
 * form converts them (@rapidoc/mcp's coerceInput).
 */
export function coerceInputs(schema, inputs) {
  const properties = schema?.properties || {};
  const result = {};
  for (const [name, raw] of Object.entries(inputs.values)) {
    if (!(name in properties)) continue;
    if (inputs.typed.has(name) || typeof raw !== "string") {
      result[name] = raw;
      continue;
    }
    result[name] = coerceInput(properties[name]?.type, raw);
  }
  return result;
}

/**
 * Where each output file goes: --output-dir puts report.json, junit.xml, run.har and report.html in
 * one folder; --json-output, --junit-output, --har-output and --html-output give one file a path of
 * its own (and win).
 * @returns {{ json?: string, junit?: string, har?: string, html?: string }}
 */
function outputPaths(values, env) {
  const dir = fromEnv(values, "output-dir", env);
  const pick = (option, name) =>
    fromEnv(values, option, env) || (dir ? path.join(dir, name) : undefined);
  return {
    json: pick("json-output", "report.json"),
    junit: pick("junit-output", "junit.xml"),
    har: pick("har-output", "run.har"),
    html: pick("html-output", "report.html"),
  };
}

/** Everything `flow run` needs from its options and the environment, checked. */
export function readRunOptions(values, env = process.env) {
  // An option given wins over the other one's variable: -w with RAPIDOC_FLOW_SKIP set runs -w
  const given = (name) => values[name] !== undefined && [values[name]].flat().length > 0;
  const workflows = given("skip") && !given("workflow") ? [] : list(values, "workflow", env);
  const skip = given("workflow") && !given("skip") ? [] : list(values, "skip", env);
  if (workflows.length && skip.length)
    throw new UsageError("--workflow and --skip can't be used together", { command: COMMAND });
  return {
    workflows,
    skip,
    inputs: parseInputs(list(values, "input", env)),
    servers: parseServers(list(values, "server", env)),
    maxSteps: positiveInt(values, "max-steps", env, 2000),
    requestTimeout: positiveInt(values, "request-timeout", env, 40_000, MAX_TIMEOUT),
    runTimeout: positiveInt(values, "run-timeout", env, 3_600_000, MAX_TIMEOUT),
    outputs: outputPaths(values, env),
    hooks: fromEnv(values, "hooks", env),
    severity: parseSeverity(fromEnv(values, "severity", env)),
    allowAdditionalProperties: flag(values, "allow-additional-properties", env),
    fillRequests: flag(values, "fill-requests", env),
    coverage: flag(values, "coverage", env),
    mock: flag(values, "mock", env),
    fromReport: fromEnv(values, "from-report", env),
    tls: {
      clientCert: fromEnv(values, "client-cert", env),
      clientKey: fromEnv(values, "client-key", env),
      caCert: fromEnv(values, "ca-cert", env),
    },
    verbose: flag(values, "verbose", env),
    // On unless --no-secrets-masking, or the variable says false / 0 / no
    maskSecrets:
      values["secrets-masking"] !== false &&
      !/^(0|false|no)$/i.test(String(env.RAPIDOC_FLOW_SECRETS_MASKING ?? "").trim()),
  };
}

/**
 * Credentials for `@rapidoc/mcp`'s credentialsFromEnv, which reads MCP_AUTH_<SCHEME>: the same
 * variables under RAPIDOC_FLOW_AUTH_<SCHEME>, and only those (an MCP server's variables in the same
 * environment are not picked up by a test run).
 */
export function credentialEnv(env = process.env) {
  const mapped = {};
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith("RAPIDOC_FLOW_AUTH_"))
      mapped[`MCP_AUTH_${key.slice("RAPIDOC_FLOW_AUTH_".length)}`] = value;
  }
  return mapped;
}
