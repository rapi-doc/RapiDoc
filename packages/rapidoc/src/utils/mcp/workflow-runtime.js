/**
 * RapiDoc MCP workflow runtime: runs the compiled Arazzo workflows of a manifest (see
 * workflows.js) on top of runtime.js: runtime expressions, success criteria (simple, regex and
 * jsonpath), success and failure actions (end, goto, retry), steps that call another workflow,
 * `x-security` credentials, `x-operation` URLs and outputs. Kept apart from runtime.js so dist/rapidoc-min.js,
 * which exports operation tools only, carries no Arazzo code; dist/rapidoc-flow-min.js and
 * @rapidoc/mcp include it.
 *
 * This file is copied verbatim into exported MCP server projects that have workflows as
 * `workflow-runtime.js`, so it imports only `./runtime.js`.
 */
import { createMcpRuntime } from "./runtime.js";

function serialize(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/**
 * An MCP error result. `failure` says the same as data, for a caller in the same process that
 * words it its own way (`rapidoc flow run`, <rapi-flow>, a workflow that called this one): it is
 * not enumerable, so it never goes out with the MCP result.
 * @param {string} text
 * @param {{ kind: "not-found" | "depth" | "missing-inputs" | "stopped" | "step-limit" | "step",
 *   stepId?: string, reason?: string, missingInputs?: string[], halted?: boolean }} [failure]
 */
function errorResult(text, failure) {
  const result = { isError: true, content: [{ type: "text", text }] };
  if (failure) Object.defineProperty(result, "failure", { value: failure, enumerable: false });
  return result;
}

// ---- Arazzo runtime expressions ----

/** RFC 6901 JSON pointer lookup; "" is the whole value. */
function pointer(value, path) {
  if (!path) return value;
  let node = value;
  for (const raw of path.split("/").slice(1)) {
    const key = raw.replace(/~1/g, "/").replace(/~0/g, "~");
    if (node === null || typeof node !== "object") return undefined;
    node = node[key];
  }
  return node;
}

function walk(value, keys) {
  let node = value;
  for (const key of keys) {
    if (node === null || typeof node !== "object") return undefined;
    node = node[key];
  }
  return node;
}

/**
 * One Arazzo runtime expression against the step context: `$inputs.x`, `$steps.id.outputs.x`,
 * `$workflows.id.outputs.x`, `$outputs.x` (a workflow step's called workflow), `$statusCode`, `$response.body` (`#/pointer`), `$response.header.Name`, `$request.body`,
 * `$request.header.Name`, `$url`, `$method`.
 */
export function evaluateExpression(expr, ctx) {
  const m = String(expr).match(/^\$([A-Za-z]+)((?:\.[^.#\s]+)*)(?:#(.*))?$/);
  if (!m) return undefined;
  const [, root, dotted, ptr] = m;
  const keys = dotted ? dotted.slice(1).split(".") : [];
  switch (root) {
    case "inputs":
      return walk(ctx.inputs || {}, keys);
    case "steps":
      return walk(ctx.steps || {}, keys);
    // The workflows run so far ($workflows.<id>.outputs.x), and in a step that calls a workflow,
    // that workflow's outputs ($outputs.x)
    case "workflows":
      return walk(ctx.workflows || {}, keys);
    case "outputs":
      return walk(ctx.outputs || {}, keys);
    case "statusCode":
      return ctx.response?.status;
    case "url":
      return ctx.request?.url;
    case "method":
      return ctx.request?.method;
    case "response":
    case "request": {
      const msg = ctx[root];
      if (!msg) return undefined;
      const [part, ...rest] = keys;
      if (part === "body") return walk(pointer(msg.body, ptr || ""), rest);
      if (part === "header" || part === "headers") {
        const name = rest.join(".").toLowerCase();
        const headers = msg.headers || {};
        const hit = Object.keys(headers).find((h) => h.toLowerCase() === name);
        return hit === undefined ? undefined : headers[hit];
      }
      if (part === "query" || part === "path") return walk(msg[part] || {}, rest);
      return undefined;
    }
    default:
      return undefined;
  }
}

const WHOLE_EXPRESSION = /^\$[A-Za-z][^\s{}]*$/;

/** A parameter or payload value with its expressions filled in; `{$expr}` inside text is interpolated. */
export function resolveValue(value, ctx) {
  if (typeof value === "string") {
    if (WHOLE_EXPRESSION.test(value)) return evaluateExpression(value, ctx);
    return value.replace(/\{(\$[^{}]+)\}/g, (_, expr) => {
      const v = evaluateExpression(expr, ctx);
      return v === undefined || v === null ? "" : serialize(v);
    });
  }
  if (Array.isArray(value)) return value.map((v) => resolveValue(v, ctx));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = resolveValue(v, ctx);
    return out;
  }
  return value;
}

// ---- Simple conditions: `$statusCode == 200 && $response.body#/status != 'placed'` ----

function tokenize(condition) {
  const tokens = [];
  const re =
    /\s*(?:(&&|\|\||==|!=|<=|>=|<|>|!|\(|\))|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?)|(\$[^\s()&|=!<>]+)|(true|false|null))/y;
  let last = 0;
  for (;;) {
    re.lastIndex = last;
    const m = re.exec(condition);
    if (!m) break;
    last = re.lastIndex;
    if (m[1]) tokens.push({ op: m[1] });
    else if (m[2]) tokens.push({ value: m[2].slice(1, -1).replace(/\\(.)/g, "$1") });
    else if (m[3]) tokens.push({ value: Number(m[3]) });
    else if (m[4]) tokens.push({ expr: m[4] });
    else if (m[5]) tokens.push({ value: m[5] === "true" ? true : m[5] === "false" ? false : null });
  }
  if (condition.slice(last).trim()) throw new Error(`Cannot parse condition "${condition}"`);
  return tokens;
}

/** `==` in a simple condition: null and a missing value are the same; numbers and strings compare as text. */
function looseEquals(a, b) {
  if (a === b) return true;
  const missing = (v) => v === null || v === undefined;
  if (missing(a) || missing(b)) return missing(a) && missing(b);
  if (typeof a === "object" || typeof b === "object")
    return JSON.stringify(a) === JSON.stringify(b);
  return String(a) === String(b);
}

/** Evaluates a simple Arazzo condition. Throws when it cannot be parsed. */
export function evaluateCondition(condition, ctx) {
  const tokens = tokenize(condition);
  let i = 0;
  const peek = () => tokens[i];
  const takeOp = (...ops) => (peek()?.op && ops.includes(peek().op) ? tokens[i++].op : null);
  const unary = () => {
    if (takeOp("!")) return !unary();
    if (takeOp("(")) {
      const v = or();
      if (!takeOp(")")) throw new Error(`Missing ) in "${condition}"`);
      return v;
    }
    const t = tokens[i++];
    if (!t || t.op) throw new Error(`Unexpected ${t ? t.op : "end"} in "${condition}"`);
    return t.expr !== undefined ? evaluateExpression(t.expr, ctx) : t.value;
  };
  const cmp = () => {
    const left = unary();
    const op = takeOp("==", "!=", "<=", ">=", "<", ">");
    if (!op) return left;
    const right = unary();
    if (op === "==") return looseEquals(left, right);
    if (op === "!=") return !looseEquals(left, right);
    const [a, b] = [Number(left), Number(right)];
    if (op === "<") return a < b;
    if (op === ">") return a > b;
    if (op === "<=") return a <= b;
    return a >= b;
  };
  const and = () => {
    let v = cmp();
    while (takeOp("&&")) v = cmp() && v;
    return v;
  };
  const or = () => {
    let v = and();
    while (takeOp("||")) v = and() || v;
    return v;
  };
  const result = or();
  if (i < tokens.length) throw new Error(`Unexpected ${tokens[i].op ?? "token"} in "${condition}"`);
  return Boolean(result);
}

// ---- JSONPath (RFC 9535), for jsonpath criteria: `$.items[?@.price < 10]` ----

const NOTHING = Symbol("nothing");

function children(node) {
  if (Array.isArray(node)) return node;
  if (node && typeof node === "object") return Object.values(node);
  return [];
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => k in b && deepEqual(a[k], b[k]));
}

function lessThan(a, b) {
  return (typeof a === "number" && typeof b === "number") ||
    (typeof a === "string" && typeof b === "string")
    ? a < b
    : false;
}

function compareValues(a, op, b) {
  const eq = a === NOTHING || b === NOTHING ? a === b : deepEqual(a, b);
  if (op === "==") return eq;
  if (op === "!=") return !eq;
  if (op === "<") return lessThan(a, b);
  if (op === ">") return lessThan(b, a);
  if (op === "<=") return eq || lessThan(a, b);
  return eq || lessThan(b, a);
}

function regexTest(value, pattern, whole) {
  if (typeof value !== "string" || typeof pattern !== "string") return false;
  try {
    return new RegExp(whole ? `^(?:${pattern})$` : pattern, "u").test(value);
  } catch {
    return false;
  }
}

/** The RFC 9535 functions: name → [implementation, kind of each argument]. */
const JSONPATH_FUNCTIONS = {
  length: [
    (v) =>
      typeof v === "string"
        ? [...v].length
        : Array.isArray(v)
          ? v.length
          : v && typeof v === "object"
            ? Object.keys(v).length
            : NOTHING,
    ["value"],
  ],
  count: [(nodes) => nodes.length, ["nodes"]],
  value: [(nodes) => (nodes.length === 1 ? nodes[0] : NOTHING), ["nodes"]],
  match: [(v, re) => regexTest(v, re, true), ["value", "value"]],
  search: [(v, re) => regexTest(v, re, false), ["value", "value"]],
};

/** Compiles a JSONPath query to a function of the root value that returns the selected nodes. */
function compileJsonPath(src) {
  let i = 0;
  const fail = (what) => {
    throw new Error(`Cannot parse JSONPath "${src}": ${what} at ${i}`);
  };
  const ws = () => {
    while (/\s/.test(src[i] || "")) i++;
  };
  const eat = (text) => (src.startsWith(text, i) ? ((i += text.length), true) : false);
  const expect = (text) => eat(text) || fail(`expected ${text}`);
  const match = (re) => {
    re.lastIndex = i;
    const m = re.exec(src);
    if (m) i = re.lastIndex;
    return m?.[0];
  };
  const name = () => match(/[A-Za-z_\u0080-￿][\w\u0080-￿]*/y) ?? fail("expected a member name");
  const string = () => {
    const quote = src[i++];
    let out = "";
    while (i < src.length && src[i] !== quote) {
      if (src[i] !== "\\") {
        out += src[i++];
        continue;
      }
      const c = src[i + 1];
      i += 2;
      if (c === "u") {
        out += String.fromCharCode(parseInt(src.slice(i, i + 4), 16));
        i += 4;
      } else out += { b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" }[c] ?? c;
    }
    expect(quote);
    return out;
  };
  const integer = () => {
    const text = match(/-?\d+/y);
    return text === undefined ? undefined : Number(text);
  };

  const member = (key) => (node, out) => {
    if (node && typeof node === "object" && !Array.isArray(node) && Object.hasOwn(node, key))
      out.push(node[key]);
  };
  const wildcard = (node, out) => out.push(...children(node));
  const index = (n) => (node, out) => {
    if (!Array.isArray(node)) return;
    const at = n < 0 ? node.length + n : n;
    if (at >= 0 && at < node.length) out.push(node[at]);
  };
  const slice = (start, end, step) => (node, out) => {
    if (!Array.isArray(node) || step === 0) return;
    const len = node.length;
    const norm = (v) => (v < 0 ? len + v : v);
    if (step > 0) {
      const lo = Math.min(Math.max(norm(start ?? 0), 0), len);
      const hi = Math.min(Math.max(norm(end ?? len), 0), len);
      for (let k = lo; k < hi; k += step) out.push(node[k]);
    } else {
      const hi = Math.min(Math.max(norm(start ?? len - 1), -1), len - 1);
      const lo = Math.min(Math.max(norm(end ?? -len - 1), -1), len - 1);
      for (let k = hi; k > lo; k += step) out.push(node[k]);
    }
  };

  const bracket = () => {
    expect("[");
    const selectors = [];
    do {
      ws();
      const c = src[i];
      if (c === "'" || c === '"') selectors.push(member(string()));
      else if (eat("*")) selectors.push(wildcard);
      else if (eat("?")) {
        const test = logicalOr();
        selectors.push((node, out, root) => {
          for (const child of children(node)) if (test(child, root)) out.push(child);
        });
      } else {
        const start = integer();
        ws();
        if (src[i] !== ":") {
          if (start === undefined) fail("expected a selector");
          selectors.push(index(start));
        } else {
          i++;
          ws();
          const end = integer();
          ws();
          let step = 1;
          if (eat(":")) {
            ws();
            step = integer() ?? 1;
          }
          selectors.push(slice(start, end, step));
        }
      }
      ws();
    } while (eat(","));
    expect("]");
    return selectors;
  };

  const segments = () => {
    const list = [];
    for (;;) {
      const save = i;
      ws();
      if (eat("..")) {
        const selectors = src[i] === "[" ? bracket() : eat("*") ? [wildcard] : [member(name())];
        list.push({ descendants: true, selectors });
      } else if (src[i] === "[") list.push({ selectors: bracket() });
      else if (eat(".")) list.push({ selectors: [eat("*") ? wildcard : member(name())] });
      else {
        i = save;
        return list;
      }
    }
  };

  const apply = (list, nodes, root) => {
    for (const seg of list) {
      const next = [];
      const visit = (node) => {
        for (const select of seg.selectors) select(node, next, root);
        if (seg.descendants) for (const child of children(node)) visit(child);
      };
      for (const node of nodes) visit(node);
      nodes = next;
    }
    return nodes;
  };

  // Operands of a filter: { kind: "nodes" | "value" | "logical", get(current, root) }
  const operand = () => {
    ws();
    const c = src[i];
    if (c === "@" || c === "$") {
      i++;
      const list = segments();
      return { kind: "nodes", get: (cur, root) => apply(list, [c === "@" ? cur : root], root) };
    }
    if (c === "'" || c === '"') {
      const v = string();
      return { kind: "value", get: () => v };
    }
    const literal = match(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?|true\b|false\b|null\b/y);
    if (literal !== undefined) {
      const v = JSON.parse(literal);
      return { kind: "value", get: () => v };
    }
    const fn = match(/[a-z][a-z0-9_]*(?=\()/y);
    if (!fn || !JSONPATH_FUNCTIONS[fn]) fail(fn ? `unknown function ${fn}()` : "expected a value");
    const [impl, params] = JSONPATH_FUNCTIONS[fn];
    expect("(");
    const args = [];
    do args.push(operand());
    while ((ws(), eat(",")));
    expect(")");
    if (args.length !== params.length) fail(`${fn}() takes ${params.length} arguments`);
    return {
      kind: fn === "match" || fn === "search" ? "logical" : "value",
      get: (cur, root) =>
        impl(
          ...args.map((a, k) => (params[k] === "nodes" ? a.get(cur, root) : single(a, cur, root))),
        ),
    };
  };
  const single = (o, cur, root) => {
    const v = o.get(cur, root);
    if (o.kind !== "nodes") return v;
    return v.length === 1 ? v[0] : NOTHING;
  };
  const basic = () => {
    ws();
    if (eat("!")) {
      const inner = basic();
      return (cur, root) => !inner(cur, root);
    }
    if (eat("(")) {
      const inner = logicalOr();
      ws();
      expect(")");
      return inner;
    }
    const left = operand();
    ws();
    const op = ["==", "!=", "<=", ">=", "<", ">"].find((o) => src.startsWith(o, i));
    if (!op) {
      if (left.kind === "nodes") return (cur, root) => left.get(cur, root).length > 0;
      if (left.kind === "logical") return (cur, root) => left.get(cur, root) === true;
      fail("expected a comparison");
    }
    i += op.length;
    const right = operand();
    return (cur, root) => compareValues(single(left, cur, root), op, single(right, cur, root));
  };
  const chain = (next, token, both) => () => {
    let test = next();
    for (;;) {
      ws();
      if (!eat(token)) return test;
      const [a, b] = [test, next()];
      test = (cur, root) => both(a(cur, root), () => b(cur, root));
    }
  };
  const logicalAnd = chain(basic, "&&", (a, b) => a && b());
  const logicalOr = chain(logicalAnd, "||", (a, b) => a || b());

  ws();
  expect("$");
  const list = segments();
  ws();
  if (i < src.length) fail("unexpected text");
  return (root) => apply(list, [root], root);
}

const compiledPaths = new Map();

/** The nodes a JSONPath query selects in a value. Throws when the query can't be parsed. */
export function queryJsonPath(query, value) {
  let run = compiledPaths.get(query);
  if (!run) {
    run = compileJsonPath(query);
    compiledPaths.set(query, run);
  }
  return run(value);
}

const COMPARISONS = ["==", "!=", "<=", ">=", "<", ">"];

/** A value found in a response, short enough for one line: `'placed'`, `42`, `nothing`. */
function describeValue(value) {
  if (value === undefined) return "nothing";
  const text = typeof value === "string" ? `'${value}'` : JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 79)}…` : text;
}

/**
 * What a step found where a success criterion failed, for "expected <condition>, got <found>":
 * the value of the one expression a simple comparison checks (`$response.body#/status ==
 * 'approved'` → `'placed'`), or the response's status (`HTTP 503`) for `$statusCode`, a condition
 * that is not one comparison, and regex and jsonpath criteria. Empty without a response.
 */
export function describeFound(criterion, ctx) {
  const status = ctx.response ? `HTTP ${ctx.response.status}` : "";
  if ((criterion.type || "simple") !== "simple") return status;
  let tokens;
  try {
    tokens = tokenize(criterion.condition);
  } catch {
    return status;
  }
  if (tokens.length !== 3 || !COMPARISONS.includes(tokens[1].op)) return status;
  const exprs = [tokens[0], tokens[2]].filter((t) => t.expr !== undefined);
  if (exprs.length !== 1 || exprs[0].expr === "$statusCode") return status;
  try {
    return describeValue(evaluateExpression(exprs[0].expr, ctx));
  } catch {
    return status;
  }
}

/**
 * The path parameters the runtime found no value for, traced to the step: "path parameter petId
 * has no value: the step sets it from $inputs.petId, which was not given".
 */
function missingParameters(names, step, ctx) {
  return names
    .map((name) => {
      const p = (step.parameters || []).find((x) => x.name === name && x.in !== "query");
      const head = `path parameter ${name} has no value`;
      if (!p) return `${head}: the step does not set it`;
      if (typeof p.value !== "string" || !p.value.startsWith("$")) return head;
      const input = /^\$inputs\.([^.#\s]+)$/.exec(p.value);
      if (input && ctx.inputs?.[input[1]] === undefined)
        return `${head}: the step sets it from ${p.value}, which was not given`;
      const output = /^\$steps\.([^.]+)\.outputs\./.exec(p.value);
      if (output)
        return `${head}: the step sets it from ${p.value}, which step ${output[1]} did not give`;
      return `${head}: the step sets it from ${p.value}, which has no value`;
    })
    .join("; ");
}

/**
 * The workflows a step reads with `$workflows.<id>` that have not run: their values would be sent
 * empty. `rapidoc flow run` runs a workflow's dependsOn first; an MCP agent or <rapi-flow> runs one
 * workflow at a time.
 */
const workflowRefsCache = new WeakMap();
function workflowsNotRun(step, workflowsCtx) {
  let ids = workflowRefsCache.get(step);
  if (!ids) {
    const text = JSON.stringify([
      step.parameters,
      step.requestBody,
      step.operation?.url,
      step.security,
    ]);
    ids = [...new Set([...text.matchAll(/\$workflows\.([A-Za-z0-9_-]+)/g)].map((m) => m[1]))];
    workflowRefsCache.set(step, ids);
  }
  return ids.filter((id) => !workflowsCtx[id]);
}

/** A failed criterion as a sentence: "expected <condition>, got <found>", or the criterion alone. */
export function describeFailure(failedCriterion, got) {
  return got ? `expected ${failedCriterion}, got ${got}` : failedCriterion;
}

/**
 * One success criterion: `simple` (a condition), `regex` (the condition is a regular expression
 * the context's value must match) or `jsonpath` (the condition is a JSONPath query that must
 * select something in the context's value). Throws when the condition can't be parsed.
 */
export function evaluateCriterion(criterion, ctx) {
  const type = criterion.type || "simple";
  if (type === "simple") return evaluateCondition(criterion.condition, ctx);
  const value = evaluateExpression(criterion.context, ctx);
  if (type === "regex") {
    if (value === undefined || value === null) return false;
    return new RegExp(criterion.condition).test(serialize(value));
  }
  if (value === undefined) return false;
  if (queryJsonPath(criterion.condition, value).length) return true;
  // `$[?count(@.pets) > 0]` against a response body (Arazzo's own example) tests the body
  // itself, which RFC 9535 would only do for an array: try the value as an array's one item too
  return (
    /^\s*\$\s*\[\s*\?/.test(criterion.condition) &&
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    queryJsonPath(criterion.condition, [value]).length > 0
  );
}

/** Sets the value at a JSON pointer inside a payload (an Arazzo request body replacement). */
function replaceAt(payload, target, value) {
  const keys = String(target)
    .split("/")
    .slice(1)
    .map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (!keys.length) return value;
  const root = Array.isArray(payload) ? [...payload] : { ...payload };
  let node = root;
  for (const [i, key] of keys.entries()) {
    if (i === keys.length - 1) {
      node[key] = value;
      break;
    }
    const next = node[key];
    node[key] = Array.isArray(next) ? [...next] : { ...next };
    node = node[key];
  }
  return root;
}

const MAX_STEP_RUNS = 1000;

/** A copy a hook can't change the run through; bodies are JSON or text. */
function copy(value) {
  if (value === undefined) return value;
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value));
  }
}

function hookError(name, err) {
  return `${name} failed: ${err?.message ?? String(err)}`;
}

function evaluateAll(criteria, ctx) {
  return (criteria || []).every((c) => {
    try {
      return evaluateCriterion(c, ctx);
    } catch {
      return false;
    }
  });
}

/** How deep workflows may call workflows: a workflow that calls itself stops here. */
const MAX_WORKFLOW_DEPTH = 16;

/** What an authenticate hook returns, as the runtime's credentials take it. */
function credentialOf(result) {
  if (result === undefined || result === null || result === false) return null;
  if (typeof result === "string") return result;
  if (typeof result !== "object") return null;
  if (result.apiKey !== undefined) return String(result.apiKey);
  if (result.username !== undefined || result.password !== undefined)
    return { username: result.username ?? "", password: result.password ?? "" };
  if (result.token !== undefined) return String(result.token);
  if (result.accessToken !== undefined) return String(result.accessToken);
  return null;
}

/**
 * The scheme ids an operation's security asks for: those of its first alternative that isn't
 * empty (an empty one is anonymous access).
 */
function schemeIdsOf(operation) {
  const alternative = (operation.security || []).find((alt) => alt && Object.keys(alt).length);
  return alternative ? Object.keys(alternative) : [];
}

/**
 * Runs a workflow tool. Pass as createMcpRuntime's `runWorkflow` option, or use
 * createMcpWorkflowRuntime().
 *
 * @param {object} runtime from createMcpRuntime()
 * @param {object} tool a manifest tool with `workflow`
 * @param {object} args the workflow inputs
 * @param {object} [hooks]
 * @param {Function} [hooks.onStepStart] gets `{ workflowId, stepId, attempt }` before each request
 * @param {Function} [hooks.onStep] gets `{ workflowId, stepId, attempt, outcome, request,
 *   response, outputs, failedCriterion, action, checks }` after each step run; a step that calls a
 *   workflow has `workflow` (its id) and no request or response
 * @param {(ms: number) => Promise<void>} [hooks.sleep] waits between retries (default setTimeout)
 * @param {Function} [hooks.requestHeaders] gets `{ workflowId, stepId, attempt, operation }` and
 *   returns extra headers for that request (a mock's `Prefer: code=503`, say), or nothing
 * @param {number} [hooks.maxStepRuns=1000] how many steps a run may take, retries and gotos
 *   included, before it stops; a goto back to an earlier step can otherwise loop for ever (a mock
 *   that always answers the same, say). The error names the last jump back.
 * @param {AbortSignal} [hooks.signal] stops the run before its next step (or during a retry's
 *   wait); the request in flight finishes first
 * @param {Function} [hooks.beforeRequest] gets `{ workflowId, stepId, attempt, operation, inputs,
 *   request }` before each request, retries included, with the credentials applied; may change
 *   `request` (`url`, `headers`, `body` as sent, a string) in place, for instance to sign it, and
 *   may be async. Returning false stops the workflow: the step fails as "stopped by beforeRequest".
 * @param {Function} [hooks.afterResponse] gets `{ workflowId, stepId, attempt, operation, inputs,
 *   request, response, outcome, failedCriterion, outputs, checks }` after each response, its
 *   success criteria and its checks; may be async. It sees copies, so it can't change the response
 *   or the outcome.
 * @param {Function} [hooks.authenticate] gets `{ schemeId, scheme, source, workflowId, reason }`
 *   the first time a step needs a security scheme's credentials (`reason: "start"`), and again
 *   when a request using them gets HTTP 401 (`reason: "unauthorized"`), after which the request is
 *   sent once more; returns `{ token }`, `{ apiKey }` or `{ username, password }`, or nothing to
 *   use the runtime's own credentials. Not called for a step with `x-security`, whose credentials
 *   the workflow sets itself.
 * @param {Map} [hooks.authCache] keeps what authenticate returned, by scheme id: pass the same Map
 *   to every workflow of a run so it asks once per run
 * @param {Function} [hooks.checkResponse] gets `{ workflowId, stepId, attempt, operation, request,
 *   response }` (copies) after the success criteria, and returns checks `{ check, passed,
 *   severity, message }`: one with `severity: "error"` that didn't pass fails the step. The
 *   response checks of `rapidoc flow run` (status code, content type, headers, schema).
 * @param {Record<string, object>} [hooks.workflows] the workflows run so far, `{ inputs, outputs }`
 *   by id, which `$workflows.<id>` reads; each workflow that finishes adds itself. Share one object
 *   across the workflows of a document.
 *
 * A hook that throws fails its step and stops the workflow, with the hook's error as the reason.
 * Steps of a workflow called by a step have `calledFrom: { workflowId, stepId }` in their events.
 * @returns {Promise<object>} the MCP result: the workflow's outputs as `structuredContent`, or an
 *   error result naming the step, the failed criterion and the response
 */
export async function runWorkflow(runtime, tool, args, hooks = {}) {
  const workflow = runtime.manifest.workflows?.[tool.workflow];
  if (!workflow)
    return errorResult(`Workflow "${tool.workflow}" is not in the manifest`, { kind: "not-found" });
  const depth = hooks.depth || 0;
  if (depth > MAX_WORKFLOW_DEPTH) {
    return errorResult(
      `Workflow ${workflow.workflowId} is called ${MAX_WORKFLOW_DEPTH} workflows deep: a workflow that calls itself?`,
      { kind: "depth" },
    );
  }
  const sleep = hooks.sleep || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const maxRuns = hooks.maxStepRuns || MAX_STEP_RUNS;
  const { signal } = hooks;
  const stopped =
    signal && new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
  const workflowsCtx = hooks.workflows || {};
  const authCache = hooks.authCache || new Map();
  // A caller (an AI agent, say) may leave out inputs that have a default: fill those in, as a
  // form would
  const inputs = {};
  for (const [name, schema] of Object.entries(workflow.inputs?.properties || {})) {
    if (schema && schema.default !== undefined) inputs[name] = schema.default;
  }
  for (const [name, value] of Object.entries(args || {})) {
    if (value !== undefined) inputs[name] = value;
  }
  const required = (workflow.inputs?.required || []).filter((name) => inputs[name] === undefined);
  if (required.length)
    return errorResult(`missing input${required.length > 1 ? "s" : ""} ${required.join(", ")}`, {
      kind: "missing-inputs",
      missingInputs: required,
    });

  const steps = workflow.steps;
  const indexOf = (stepId) => steps.findIndex((s) => s.stepId === stepId);
  const stepsCtx = {};
  const attempts = new Map();
  let index = 0;
  let runs = 0;
  // The last goto to the same or an earlier step, to say where a run that never ends went round
  let jumpBack = null;

  /** Credentials from the authenticate hook for an operation, asked for once per scheme. */
  const authenticate = async (operation, reason, only) => {
    const credentials = {};
    for (const schemeId of only || schemeIdsOf(operation)) {
      if (reason === "start" && authCache.has(schemeId)) {
        const kept = authCache.get(schemeId);
        if (kept !== null) credentials[schemeId] = kept;
        continue;
      }
      const scheme = runtime.manifest.sources?.[operation.source]?.securitySchemes?.[schemeId];
      const result = await hooks.authenticate({
        schemeId,
        scheme: copy(scheme),
        source: operation.source,
        workflowId: workflow.workflowId,
        reason,
      });
      const credential = credentialOf(result);
      authCache.set(schemeId, credential);
      if (credential !== null) credentials[schemeId] = credential;
    }
    return credentials;
  };

  while (index >= 0 && index < steps.length) {
    if (signal?.aborted) {
      return errorResult(
        `Workflow ${workflow.workflowId} was stopped before step ${steps[index].stepId}`,
        { kind: "stopped", stepId: steps[index].stepId, halted: true },
      );
    }
    if (++runs > maxRuns) {
      const loop = jumpBack
        ? `: it kept going back from ${jumpBack.from} to ${jumpBack.to}${jumpBack.name ? ` (${jumpBack.name})` : ""}`
        : "";
      return errorResult(`Workflow ${workflow.workflowId} stopped after ${maxRuns} steps${loop}`, {
        kind: "step-limit",
        halted: true,
      });
    }
    const step = steps[index];
    const goto = (action) => {
      const to = indexOf(action.stepId);
      if (to <= index) jumpBack = { from: step.stepId, to: action.stepId, name: action.name };
      return to;
    };
    const attempt = (attempts.get(step.stepId) || 0) + 1;
    attempts.set(step.stepId, attempt);
    const ctx = { inputs, steps: stepsCtx, workflows: workflowsCtx };
    const stepArgs = {};
    for (const p of step.parameters || []) stepArgs[p.name] = resolveValue(p.value, ctx);
    if (step.requestBody) {
      let payload = resolveValue(step.requestBody.payload, ctx);
      for (const r of step.requestBody.replacements || []) {
        payload = replaceAt(payload, r.target, resolveValue(r.value, ctx));
      }
      stepArgs.body = payload;
    }
    const event = {
      workflowId: workflow.workflowId,
      stepId: step.stepId,
      attempt,
      ...(hooks.calledFrom && { calledFrom: hooks.calledFrom }),
    };
    hooks.onStepStart?.(event);
    // Set when a hook stops the workflow at this step: the step fails, and no action runs
    let halt = "";
    let failedCriterion = "";
    // What the step found, when a success criterion failed: "HTTP 503", "'placed'"
    let got = "";
    // What failed the step: "request" (not sent, or no response), "criteria", "check" (a
    // checkResponse check), "hook" (one stopped the workflow), "workflow" (the one it called) or
    // "reference" (a $workflows value of a workflow that has not run)
    let failedBy = "";
    let stepCtx;
    let checks = [];

    const notRun = workflowsNotRun(step, workflowsCtx);
    if (notRun.length) {
      halt = `workflow ${notRun.join(", ")} has not run, and this step reads $workflows.${notRun[0]}: run it first`;
      failedCriterion = halt;
      failedBy = "reference";
      stepCtx = { ...ctx };
    } else if (step.workflow) {
      // A step that calls another workflow: its parameters are that workflow's inputs
      const called = await runWorkflow(runtime, { workflow: step.workflow }, stepArgs, {
        ...hooks,
        workflows: workflowsCtx,
        authCache,
        depth: depth + 1,
        calledFrom: { workflowId: workflow.workflowId, stepId: step.stepId },
      });
      stepCtx = { ...ctx, outputs: called.isError ? undefined : called.structuredContent };
      if (called.isError) {
        const failed = called.failure || {};
        failedCriterion =
          failed.kind === "step"
            ? `called workflow ${step.workflow} failed at step ${failed.stepId}: ${failed.reason}`
            : `called workflow ${step.workflow} could not run: ${called.content[0].text.split("\n")[0]}`;
        failedBy = "workflow";
        // A hook, the step limit or the run's signal stopped it: that stops this workflow too,
        // without its failure actions (a retry would only call it again)
        if (failed.halted) halt = failedCriterion;
      }
    } else {
      const headers = hooks.requestHeaders?.({ ...event, operation: step.operation });
      const extra = headers ? { headers } : {};
      // x-operation: the URL with its expressions filled in (an earlier step's output, say)
      if (step.operation.url) {
        const url = resolveValue(step.operation.url, ctx);
        extra.url = url === undefined || url === null ? "" : serialize(url);
      }
      // x-security: the step's credentials, their values filled in for this request
      if (step.security?.length) {
        extra.security = step.security.map((e) => ({
          scheme: e.scheme,
          values: resolveValue(e.values, ctx),
        }));
      }
      if (hooks.beforeRequest) {
        extra.beforeSend = async (request) => {
          try {
            const go = await hooks.beforeRequest({
              ...event,
              operation: step.operation,
              inputs: copy(inputs),
              request,
            });
            if (go === false) halt = "stopped by beforeRequest";
          } catch (err) {
            halt = hookError("beforeRequest", err);
          }
          return halt ? false : undefined;
        };
      }
      // authenticate: not for a step whose workflow sets its own credentials (x-security)
      const useAuth = hooks.authenticate && step.operation.source && !step.security?.length;
      let sent;
      try {
        if (useAuth) extra.credentials = await authenticate(step.operation, "start");
      } catch (err) {
        halt = hookError("authenticate", err);
      }
      if (!halt) {
        sent = await runtime.execute(step.operation, stepArgs, extra);
        // A 401 with credentials from authenticate: ask again, and send once more
        const renew = useAuth && Object.keys(extra.credentials || {});
        if (!halt && sent.response?.status === 401 && renew?.length) {
          try {
            const fresh = await authenticate(step.operation, "unauthorized", renew);
            extra.credentials = { ...extra.credentials, ...fresh };
            sent = await runtime.execute(step.operation, stepArgs, extra);
          } catch (err) {
            halt = hookError("authenticate", err);
          }
        }
      }
      stepCtx = {
        ...ctx,
        request: sent?.request && {
          url: sent.request.url,
          method: sent.request.method,
          headers: sent.request.headers,
          body: stepArgs.body,
        },
        response: sent?.response && {
          status: sent.response.status,
          headers: sent.headers,
          body: sent.data === undefined ? sent.text : sent.data,
        },
      };
      if (halt) failedBy = "hook";
      else if (sent?.error) failedBy = "request";
      failedCriterion =
        halt ||
        (sent?.missingPathParams
          ? missingParameters(sent.missingPathParams, step, ctx)
          : sent?.error
            ? sent.error.content[0].text
            : "");
      // Without criteria of its own, a step succeeds on a 2xx response
      if (!failedCriterion && !(step.successCriteria || []).length && !sent.response.ok) {
        failedCriterion = "a 2xx status (the step has no success criteria)";
        got = `HTTP ${sent.response.status}`;
        failedBy = "criteria";
      }
    }
    if (!failedCriterion) {
      for (const c of step.successCriteria || []) {
        let ok;
        try {
          ok = evaluateCriterion(c, stepCtx);
        } catch (err) {
          ok = false;
          failedCriterion = err.message;
        }
        if (!ok) {
          if (!failedCriterion) {
            failedCriterion = c.condition;
            got = describeFound(c, stepCtx);
          }
          failedBy = "criteria";
          break;
        }
      }
    }
    if (hooks.checkResponse && stepCtx.response && !halt) {
      try {
        checks =
          (await hooks.checkResponse({
            ...event,
            operation: step.operation,
            request: copy(stepCtx.request),
            response: copy(stepCtx.response),
          })) || [];
      } catch (err) {
        halt = hookError("checkResponse", err);
        failedCriterion = halt;
        failedBy = "hook";
      }
      const blocking = checks.find((c) => !c.passed && c.severity === "error");
      if (blocking && !failedCriterion) {
        failedCriterion = blocking.message || blocking.check;
        failedBy = "check";
      }
    }
    let outcome = failedCriterion ? "failure" : "success";
    let outputs;
    if (outcome === "success") {
      outputs = {};
      for (const [name, expr] of Object.entries(step.outputs || {})) {
        outputs[name] = resolveValue(expr, stepCtx);
      }
    }
    if (hooks.afterResponse && stepCtx.response) {
      try {
        await hooks.afterResponse({
          ...event,
          operation: step.operation,
          inputs: copy(inputs),
          request: copy(stepCtx.request),
          response: copy(stepCtx.response),
          outcome,
          failedCriterion: failedCriterion || undefined,
          outputs: copy(outputs),
          checks: copy(checks),
        });
      } catch (err) {
        halt = hookError("afterResponse", err);
        failedCriterion = halt;
        failedBy = "hook";
        outcome = "failure";
        outputs = undefined;
      }
    }
    if (outcome === "success") stepsCtx[step.stepId] = { outputs };
    const candidates = outcome === "success" ? step.onSuccess : step.onFailure;
    const action = halt
      ? undefined
      : (candidates || []).find((a) => evaluateAll(a.criteria, stepCtx));
    hooks.onStep?.({
      ...event,
      ...(step.workflow && { workflow: step.workflow }),
      outcome,
      request: stepCtx.request,
      response: stepCtx.response,
      outputs,
      failedCriterion: failedCriterion || undefined,
      ...(failedCriterion && { failedBy }),
      ...(got && failedCriterion && !halt && { got }),
      action: action ? { type: action.type, name: action.name, stepId: action.stepId } : null,
      checks,
    });

    const failure = (why, halted = false) =>
      errorResult(
        `Workflow ${workflow.workflowId} failed at step ${step.stepId}: ${why}` +
          (stepCtx.response
            ? `\nHTTP ${stepCtx.response.status}\n${serialize(stepCtx.response.body)}`
            : ""),
        { kind: "step", stepId: step.stepId, reason: why, failedBy, ...(halted && { halted }) },
      );
    if (halt) return failure(halt, true);
    if (outcome === "success") {
      if (!action) index++;
      else if (action.type === "end") break;
      else if (action.type === "goto") index = goto(action);
      else index++;
      continue;
    }
    const why = describeFailure(failedCriterion, got);
    if (!action || action.type === "end") return failure(why);
    if (action.type === "goto") {
      index = goto(action);
      continue;
    }
    // retry
    const target = action.stepId ? indexOf(action.stepId) : index;
    const key = `${step.stepId}:${action.name}`;
    const tried = (attempts.get(key) || 0) + 1;
    attempts.set(key, tried);
    if (tried > (action.retryLimit ?? 1)) {
      return failure(`${why} (after ${action.retryLimit ?? 1} retries)`);
    }
    if (action.retryAfter) {
      const wait = sleep(action.retryAfter * 1000);
      await (stopped ? Promise.race([wait, stopped]) : wait);
    }
    index = target;
  }

  const outputs = {};
  for (const [name, expr] of Object.entries(workflow.outputs || {})) {
    outputs[name] = resolveValue(expr, { inputs, steps: stepsCtx, workflows: workflowsCtx });
  }
  workflowsCtx[workflow.workflowId] = { inputs, outputs };
  return {
    content: [{ type: "text", text: JSON.stringify(outputs, null, 2) }],
    structuredContent: outputs,
  };
}

/** createMcpRuntime() with workflow support plugged in; `options.sleep` waits between retries. */
export function createMcpWorkflowRuntime(manifest, options = {}) {
  return createMcpRuntime(manifest, {
    ...options,
    runWorkflow: (runtime, tool, args, hooks) =>
      runWorkflow(runtime, tool, args, { sleep: options.sleep, ...hooks }),
  });
}
