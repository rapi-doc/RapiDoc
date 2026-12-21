/**
 * Arazzo support shared by <rapi-flow> and the build-time renderer (@rapidoc/prerender).
 */
import { parseDocument, validateArazzo } from "./parse.js";
import { indexOperations } from "./operations.js";
import { buildFlowGraph } from "./graph.js";
import { renderFlowDiagram } from "./svg.js";

export { parseDocument, validateArazzo, resolveComponentRef } from "./parse.js";
export { collectRefs } from "./refs.js";
export { indexOperations, indexResolvedSpec, resolveOperation } from "./operations.js";
export { buildFlowGraph } from "./graph.js";
export {
  renderFlowDiagram,
  renderFlowSvg,
  escapeXml,
  actionLabel,
  actionSentence,
  describeAction,
} from "./svg.js";

/**
 * One call from documents to SVG.
 *
 * @param {string|object} arazzo Arazzo text or object
 * @param {object} [options]
 * @param {string} [options.workflowId] defaults to the first workflow
 * @param {Record<string, string|object>} [options.sources] OpenAPI documents (text or object) by
 *   source description name; operations are looked up in them
 * @param {'expanded'|'compact'|'minimal'} [options.view] defaults to expanded
 * @param {string} [options.idPrefix]
 * @param {boolean} [options.interactive]
 * @param {string} [options.animate] animates the SVG with CSS keyframes (`happy`, `tour`, a
 *   scenario; `report` with `options.run`): see renderFlowDiagram. Each step's default status
 *   comes from the responses its operation documents in `sources`.
 * @param {number} [options.animateSpeed]
 * @param {object} [options.run] for `animate: "report"`: the recorded run of the workflow (a run
 *   of readRunReport)
 * @returns {{ svg: string, legend: string[], graph: object|null, problems: object[],
 *   workflowIds: string[] }} `legend` names the kinds of lines drawn (see renderFlowDiagram)
 */
export function renderArazzoWorkflow(arazzo, options = {}) {
  const doc = parseDocument(arazzo);
  const problems = validateArazzo(doc);
  const sources = new Map();
  const openapis = new Map();
  for (const [name, openapi] of Object.entries(options.sources || {})) {
    const parsed = parseDocument(openapi);
    openapis.set(name, parsed);
    sources.set(name, indexOperations(parsed));
  }
  const graph = buildFlowGraph(doc, options.workflowId, { sources });
  const animateOptions = {
    responses: (step) => {
      const op = step.operation;
      return Object.keys(
        openapis.get(op?.source)?.paths?.[op?.path]?.[op?.method]?.responses || {},
      );
    },
    graphOf: (id) =>
      (doc.workflows || []).some((w) => w?.workflowId === id)
        ? buildFlowGraph(doc, id, { sources })
        : null,
    run: options.run,
  };
  const { svg, legend } = renderFlowDiagram(graph, { ...options, animateOptions });
  return {
    svg,
    legend,
    graph,
    problems,
    workflowIds: (doc.workflows || []).map((w) => w?.workflowId).filter(Boolean),
  };
}
