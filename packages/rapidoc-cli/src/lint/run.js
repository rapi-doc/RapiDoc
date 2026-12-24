import { tryLoadMock } from "../lib/engines.js";
import { bundleSpec, locate, position, SpecSyntaxError } from "../validate/bundle.js";
import { checkSpec } from "../validate/check.js";
import { hasLintRule } from "./overlap.js";
import { RULES } from "./rules/index.js";
import { summarize } from "./summary.js";
import { traverse } from "./traverse.js";

/*
 * Lints one spec: validate's strict check first (an invalid spec is not linted further, so one CI step
 * covers both), then every rule whose severity isn't off, over one traversal. Each finding comes back
 * as a problem of validate's shape, with the file, line and column it traces back to.
 */

/** @import { Severity } from "./types.js" */

/**
 * @param {string} location  file path or URL
 * @param {{ remote?: boolean, severities: Record<string, Severity>, mockConfig?: { config: object, apiId: string, apiIds: string[] }, summary?: boolean }} options
 *   `mockConfig`: the parsed mock.config.yaml, with this spec's API id as the mock names it and every id;
 *   `summary`: also return the result by category (summary.js)
 * @returns {Promise<{ location, problems, skipped: string[], linted: boolean, notRun?: string[], configWarnings?: string[], summary?: object }>}
 *   `notRun`: rules that were on and could not run, because @rapidoc/mock isn't installed;
 *   `configWarnings`: entries of mock.config.yaml that no longer fit this spec
 */
export async function lintSpec(location, { remote = false, severities, mockConfig, summary }) {
  let bundle;
  try {
    bundle = await bundleSpec(location, { remote });
  } catch (err) {
    if (!(err instanceof SpecSyntaxError)) throw err;
    const checked = await checkSpec(location, { remote }); // reports the syntax error
    return { ...checked, linted: false };
  }
  const checked = await checkSpec(location, { remote, bundle });
  if (!checked.problems.every(hasLintRule)) return { ...checked, linted: false };

  const wanted = RULES.filter((rule) => severities[rule.name] !== "off");
  // Rules that read schemas the way the mock does run only where the mock is installed
  const mock = wanted.some((rule) => rule.needs === "mock") ? await tryLoadMock() : null;
  const active = wanted.filter((rule) => !rule.needs || mock);
  const notRun = wanted.filter((rule) => rule.needs && !mock).map((rule) => rule.name);
  // The stateful mock's rules read the user's corrections, so lint doesn't report what those settle
  let section;
  const configWarnings = [];
  const stateful = active.some((rule) => rule.name.startsWith("stateful-"));
  if (mock?.configFor && mockConfig && stateful && typeof bundle.value.swagger !== "string") {
    const picked = mock.configFor(mockConfig.config, mockConfig.apiId, mockConfig.apiIds);
    section = picked.section;
    configWarnings.push(...picked.warnings, ...mock.statefulReport(bundle.value, section).warnings);
  }
  const tally = summary ? new Map() : undefined;
  const found = traverse(bundle.value, active, { mock, mockConfig: section }, tally);
  const problems = found.map((finding) => {
    const at = locate(bundle, finding.pointer);
    const { line, column } = position(bundle.files.get(at.location), at.pointer);
    return {
      severity: severities[finding.rule] === "error" ? "error" : "warning",
      rule: finding.rule,
      message: finding.message,
      location: at.location,
      pointer: at.pointer,
      line,
      column,
    };
  });
  // In file order, so the output reads top to bottom.
  problems.sort(
    (a, b) => a.location.localeCompare(b.location) || a.line - b.line || a.column - b.column,
  );
  return {
    location,
    problems,
    skipped: bundle.skipped,
    linted: true,
    notRun,
    configWarnings,
    ...(summary ? { summary: summarize(active, problems, tally) } : {}),
  };
}
