/*
 * --coverage: which operations of each API the run called. Counted from the steps that got a
 * response, against every operation of the source's OpenAPI document (webhooks aside). Like Redocly
 * Respect's --coverage, it says what the workflows exercise, not whether it works.
 */

const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

/**
 * @param {{ name: string, spec: object }[]} sources the OpenAPI documents of the files run
 * @param {object[]} workflows the run model's workflows
 * @returns {Record<string, { operations: number, called: number, percent: number,
 *   calls: { method: string, path: string, operationId?: string, statuses: number[] }[],
 *   notCalled: { method: string, path: string, operationId?: string }[] }>} by source name
 */
export function coverageOf(sources, workflows) {
  const statuses = new Map();
  for (const workflow of workflows) {
    for (const step of workflow.steps || []) {
      const op = step.operation;
      if (!op?.source || !op.path || step.status === null || step.status === undefined) continue;
      const key = `${op.source} ${op.method.toLowerCase()} ${op.path}`;
      if (!statuses.has(key)) statuses.set(key, new Set());
      statuses.get(key).add(step.status);
    }
  }
  const out = {};
  for (const { name, spec } of sources) {
    if (out[name]) continue;
    const calls = [];
    const notCalled = [];
    for (const [path, item] of Object.entries(spec?.paths || {})) {
      for (const method of METHODS) {
        const op = item?.[method];
        if (!op || typeof op !== "object") continue;
        const entry = {
          method: method.toUpperCase(),
          path,
          ...(op.operationId && { operationId: op.operationId }),
        };
        const seen = statuses.get(`${name} ${method} ${path}`);
        if (seen) calls.push({ ...entry, statuses: [...seen].sort((a, b) => a - b) });
        else notCalled.push(entry);
      }
    }
    const operations = calls.length + notCalled.length;
    out[name] = {
      operations,
      called: calls.length,
      percent: operations ? Math.round((calls.length / operations) * 100) : 0,
      calls,
      notCalled,
    };
  }
  return out;
}
