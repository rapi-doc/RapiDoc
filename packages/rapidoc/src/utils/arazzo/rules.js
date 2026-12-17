/**
 * Rules the Arazzo specification states in its text, which its JSON Schema does not enforce and
 * parse.js's structural checks do not cover. A problem with `runs: true` is a mistake in the
 * document that the runner does not trip over, so a caller that runs workflows need not stop.
 */
import { resolveComponentRef } from "./components.js";
import { stepSourceType } from "./expressions.js";

// `{$sourceDescriptions.<name>.url}#<json pointer>`
// (the specification's own tests also write `$sourceDescriptions.<name>#<json pointer>`)
const SOURCE_POINTER =
  /^(\{\$sourceDescriptions\.[A-Za-z0-9_-]+\.url\}|\$sourceDescriptions\.[A-Za-z0-9_-]+(\.url)?)#\/.+/;

/** What is left of a JSONPath query outside its brackets and quotes. */
const outsideBrackets = (query) => {
  let depth = 0;
  let quote = "";
  let out = "";
  for (let i = 0; i < query.length; i++) {
    const ch = query[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = "";
    } else if (ch === "'" || ch === '"') quote = ch;
    else if (ch === "[") depth++;
    else if (ch === "]") depth--;
    else if (!depth) out += ch;
  }
  return out;
};
const ASYNC_ONLY = ["action", "correlationId"];

/**
 * @param {object} doc a parsed Arazzo document
 * @returns {{ level: 'error', path: string, message: string, runs?: boolean }[]}
 */
export function ruleProblems(doc) {
  const problems = [];
  const add = (path, message, runs) =>
    problems.push({ level: "error", path, message, ...(runs && { runs: true }) });
  const sources = (Array.isArray(doc?.sourceDescriptions) ? doc.sourceDescriptions : []).filter(
    (s) => s?.name && (s.type || "openapi") !== "arazzo",
  );

  /** A parameter list: every reference resolves, and none repeats a name and location. */
  function parameters(list, path, forAction) {
    if (!Array.isArray(list)) return;
    const seen = new Map();
    list.forEach((raw, i) => {
      if (!raw || typeof raw !== "object") return;
      const param = resolveComponentRef(doc, raw, "parameters");
      if (!param) {
        add(`${path}[${i}].reference`, `unresolved reference ${raw.reference}`);
        return;
      }
      if (forAction && param.in !== undefined)
        add(
          `${path}[${i}].in`,
          'a parameter of an action takes no "in": it is an input of the workflow the action goes to',
          true,
        );
      if (typeof param.name !== "string") return;
      const key = `${param.in ?? ""} ${param.name}`;
      if (seen.has(key))
        add(
          `${path}[${i}]`,
          `repeats ${path.split(".").pop()}[${seen.get(key)}]: a parameter is unique by name and in`,
          true,
        );
      else seen.set(key, i);
    });
  }

  /** A jsonpath criterion's condition is a query; a comparison goes in a filter. */
  function criteria(list, path) {
    if (!Array.isArray(list)) return;
    list.forEach((c, i) => {
      const type = c?.type && typeof c.type === "object" ? c.type.type : c?.type;
      if (type !== "jsonpath" || typeof c.condition !== "string") return;
      const query = c.condition.trim();
      if (!query.startsWith("$") || /[=!<>&|]|\s/.test(outsideBrackets(query)))
        add(
          `${path}[${i}].condition`,
          "a jsonpath condition is a JSONPath query; write a comparison as a filter ($[?@.status == 'ok'])",
        );
    });
  }

  function actions(list, kind, path) {
    if (!Array.isArray(list)) return;
    list.forEach((raw, i) => {
      const action = resolveComponentRef(doc, raw, kind);
      if (!action) return;
      parameters(action.parameters, `${path}[${i}].parameters`, true);
      criteria(action.criteria, `${path}[${i}].criteria`);
    });
  }

  (Array.isArray(doc?.workflows) ? doc.workflows : []).forEach((w, wi) => {
    if (!w || typeof w !== "object") return;
    const wp = `workflows[${wi}]`;
    const steps = (Array.isArray(w.steps) ? w.steps : []).filter((s) => s && typeof s === "object");
    const stepIds = new Set(steps.map((s) => s.stepId).filter(Boolean));
    parameters(w.parameters, `${wp}.parameters`);
    actions(w.successActions, "successActions", `${wp}.successActions`);
    actions(w.failureActions, "failureActions", `${wp}.failureActions`);

    (Array.isArray(w.steps) ? w.steps : []).forEach((s, si) => {
      if (!s || typeof s !== "object") return;
      const sp = `${wp}.steps[${si}]`;
      parameters(s.parameters, `${sp}.parameters`);
      actions(s.onSuccess, "successActions", `${sp}.onSuccess`);
      actions(s.onFailure, "failureActions", `${sp}.onFailure`);
      criteria(s.successCriteria, `${sp}.successCriteria`);

      if (s.workflowId && s.requestBody !== undefined)
        add(
          `${sp}.requestBody`,
          "a step that calls a workflow takes no requestBody: pass its inputs as parameters",
          true,
        );
      // A step of this workflow by its id; one of another workflow is an expression (expressions.js)
      (Array.isArray(s.dependsOn) ? s.dependsOn : []).forEach((id, di) => {
        if (typeof id === "string" && !id.startsWith("$") && !stepIds.has(id))
          add(`${sp}.dependsOn[${di}]`, `no step "${id}"`, true);
      });

      if (typeof s.operationPath === "string" && !SOURCE_POINTER.test(s.operationPath))
        add(
          `${sp}.operationPath`,
          "must be {$sourceDescriptions.<name>.url}#/paths/<path>/<method>, the path's slashes written ~1",
        );
      if (typeof s.channelPath === "string" && !SOURCE_POINTER.test(s.channelPath))
        add(`${sp}.channelPath`, "must be {$sourceDescriptions.<name>.url}#/channels/<channel>");
      if (typeof s.operationId === "string" && !s.operationId.startsWith("$") && sources.length > 1)
        add(
          `${sp}.operationId`,
          `with more than one source description, write it as $sourceDescriptions.<name>.${s.operationId}`,
          true,
        );

      const type = stepSourceType(doc, s);
      if (type === "openapi" || s.workflowId) {
        for (const field of ASYNC_ONLY) {
          if (s[field] !== undefined)
            add(
              `${sp}.${field}`,
              `"${field}" is for a step of an AsyncAPI source${s.workflowId ? "" : "; this step's source is OpenAPI"}`,
              true,
            );
        }
      } else if (type === "asyncapi" && s.operationId && s.action === undefined) {
        add(sp, 'a step of an AsyncAPI source needs an "action": send or receive', true);
      }
    });
  });
  return problems;
}
