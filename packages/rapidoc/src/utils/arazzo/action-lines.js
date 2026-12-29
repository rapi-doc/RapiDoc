/**
 * A step's actions, in the terms the diagram and the animation share: an action in words, and
 * which of a step's lines an action draws. It imports nothing, so the diagram (svg.js) and the
 * animation path (flow-animation/walker.js, report.js) can both use it without importing each
 * other.
 */

/** Shortens one condition for a step box: "$statusCode == 503" reads "status 503". */
function shortCondition(condition) {
  const m = condition.match(/^\$statusCode\s*==\s*(\d+)$/);
  return m ? `status ${m[1]}` : condition;
}

/**
 * An action in words, for a step box.
 * `{ when: "status 503", does: "retry 3×, 1s apart", name: "retryOnServiceUnavailable",
 * tag: "Inherited" }`; `name` is the action's own name ("" when the file gives none), `tag` is
 * "Inherited" for an action the step inherits and "" for the step's own. An action without criteria applies whenever the
 * step's checks fail (or pass); `checks` is how many the step has, for the wording. After other
 * actions (`index` > 0 in its outcome's list) it reads "otherwise".
 */
export function describeAction(a, checks = 0, index = 0) {
  const criteria = a.criteria || [];
  let when;
  if (criteria.length) when = criteria.map((c) => shortCondition(c.condition)).join(" and ");
  else if (index > 0) when = "otherwise";
  else if (a.outcome === "failure") {
    when = checks > 1 ? "checks fail" : checks ? "check fails" : "request fails";
  } else when = checks > 1 ? "checks pass" : checks ? "check passes" : "request succeeds";
  let does;
  if (a.type === "end") does = "stop the workflow";
  else if (a.type === "goto") does = a.stepId ? `goto ${a.stepId}` : `run workflow ${a.workflowId}`;
  else {
    does = "retry";
    if (a.retryLimit) does += ` ${a.retryLimit}×`;
    if (a.retryAfter) does += `, ${a.retryAfter}s apart`;
    if (a.stepId) does += ` from ${a.stepId}`;
  }
  return { when, does, name: a.name || "", tag: a.inherited ? "Inherited" : "" };
}

/**
 * The actions of a step that draw a line, in the order svg.js draws them (success, then failure;
 * shadowed ones left out): `.rf-goto[data-from-step]` paths come in this order.
 */
export function lineIndexOf(step, stepIds, action) {
  const draws = (a) =>
    a.type === "goto"
      ? a.stepId && stepIds.has(a.stepId)
      : a.type === "retry"
        ? !a.stepId || stepIds.has(a.stepId)
        : false;
  const lines = ["success", "failure"].flatMap((o) =>
    step.actions.filter((a) => a.outcome === o && !a.shadowed && draws(a)),
  );
  return lines.indexOf(action);
}
