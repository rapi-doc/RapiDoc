import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { NAMESPACE } from "./ctrf.js";

/*
 * report.html: one page that shows a run with no server and no network. It holds the CTRF report,
 * every Arazzo document of the run with its OpenAPI sources (as `flow run` read them, external
 * $refs inlined) and RapiDoc's `<rapi-flow>` bundle (rapidoc/flow), with that bundle's license
 * notices. The page lists the run's workflows in a column beside the viewer (above it on a narrow
 * screen), the only picker: the chosen one is drawn by `<rapi-flow>` with `allow-try="false"`
 * and `workflow-picker="none"`, always expanded, which shows the report's run of it (report-url's
 * showReport()). A pick with the viewer's top out of sight scrolls it into view.
 *
 * `<rapi-flow>` loads documents with fetch: `arazzo-url` is the file's path as the report names
 * it, and the page answers the addresses that path and each source's `url` resolve to, as the
 * element resolves them (against the page, then against the Arazzo file), from what it holds, and
 * passes the rest on. So each source is the spec the run used, even when the portal config mapped
 * it to another file, and the element shows the file's own path.
 */

const escapeHtml = (text) =>
  String(text ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** JSON inside a script element: `<` written as <, so no `</script>` or `<!--` can end it. */
const scriptJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * Text inside a script element: a `</script` would end it, and a `<!--` would start a state in
 * which a later `<script` keeps the element open past its end tag. Both escapes read the same in
 * JavaScript; the license text, which is only read by people, shows the backslash.
 */
const scriptText = (text) =>
  String(text)
    .replace(/<\/(script)/gi, "<\\/$1")
    .replace(/<!--/g, "<\\!--");

/** The `<rapi-flow>` bundle and its license notices, from the installed `rapidoc` package. */
export function readFlowBundle() {
  const file = fileURLToPath(import.meta.resolve("rapidoc/flow"));
  const license = `${file}.LICENSE.txt`;
  return {
    code: fs.readFileSync(file, "utf8"),
    license: fs.existsSync(license) ? fs.readFileSync(license, "utf8") : "",
  };
}

const LABEL = { passed: "Passed", failed: "Failed", skipped: "Skipped", other: "Could not run" };

const duration = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`);

/** Counts by CTRF status as words: "2 passed, 1 could not run". */
const totalsText = (counts) =>
  ["passed", "failed", "other", "skipped"]
    .map((status) => counts[status] && `${counts[status]} ${LABEL[status].toLowerCase()}`)
    .filter(Boolean)
    .join(", ");

/**
 * An Arazzo document as the page holds it: its text, its OpenAPI sources' texts by `url` (`names`
 * gives each source's name in the run, where `specs` has it) and its loaded Arazzo sources, the
 * same way, by `url`.
 */
function documentOf(arazzo, names, arazzoSources, specs) {
  const sources = {};
  const imports = {};
  for (const description of arazzo.sourceDescriptions || []) {
    if (!description?.url) continue;
    const url = String(description.url);
    const loaded = arazzoSources?.[description.name];
    if (description.type === "arazzo") {
      if (loaded)
        imports[url] = documentOf(loaded.arazzo, loaded.sourceNames, loaded.arazzoSources, specs);
    } else if (specs.has(names[description.name])) {
      sources[url] = JSON.stringify(specs.get(names[description.name]));
    }
  }
  return { text: JSON.stringify(arazzo), sources, imports };
}

/**
 * @param {object} ctrf the report, as ctrf.js wrote it
 * @param {Array<{ file: string, arazzo?: object, sources?: Array<{ name: string, spec: object }>, arazzoSources?: object }>} targets
 *   the loaded Arazzo files of the run
 * @param {{ code: string, license: string }} bundle readFlowBundle()
 * @returns {string} the page
 */
export function toHtml(ctrf, targets, bundle) {
  const results = ctrf.results;
  const extra = results.extra?.[NAMESPACE] || {};

  // The documents the page holds: each Arazzo file by its path, its OpenAPI sources by their
  // `url`, and the Arazzo files it calls (`imports`, by their `url`), each with theirs
  const documents = [];
  for (const target of targets) {
    if (!target.arazzo) continue;
    const specs = new Map((target.sources || []).map((s) => [s.name, s.spec]));
    const ownNames = Object.fromEntries(
      (target.arazzo.sourceDescriptions || []).map((s) => [s?.name, s?.name]),
    );
    documents.push({
      path: target.file,
      ...documentOf(target.arazzo, ownNames, target.arazzoSources, specs),
    });
  }
  const shown = new Set(targets.filter((t) => t.arazzo).map((t) => t.file));

  // The overview: the workflows by Arazzo file, failed and unrunnable ones first in each (and the
  // files with any first), then the rest, in the order they ran
  const rank = { failed: 0, other: 1, passed: 2, skipped: 3 };
  const byRank = (list) =>
    list
      .map((test, index) => ({ test, index }))
      .sort((a, b) => rank[a.test.status] - rank[b.test.status] || a.index - b.index)
      .map(({ test }) => test);
  const groups = new Map();
  for (const test of results.tests) {
    if (!groups.has(test.filePath)) groups.set(test.filePath, []);
    groups.get(test.filePath).push(test);
  }
  const files = [...groups.entries()]
    .map(([file, list], index) => ({ file, tests: byRank(list), index }))
    .sort((a, b) => rank[a.tests[0].status] - rank[b.tests[0].status] || a.index - b.index);
  const fileCount = new Set([
    ...groups.keys(),
    ...(results.errors || []).map((e) => e.extra?.[NAMESPACE]?.file).filter(Boolean),
  ]).size;
  // With one file the viewer's card names it; with several each group has a heading
  const grouped = files.length > 1;
  const card = (test) => {
    const canShow = shown.has(test.filePath);
    const attrs = canShow
      ? ` data-url="${escapeHtml(test.filePath)}" data-workflow="${escapeHtml(test.name)}"`
      : "";
    const steps = (test.steps || []).filter((s) => !s.name.includes(" › ")).length;
    return `<li><button type="button" class="workflow ${test.status}"${attrs}${canShow ? "" : " disabled"}>
  <span class="status">${LABEL[test.status] || test.status}</span>
  <span class="name">${escapeHtml(test.name)}</span>
  <span class="meta">${steps} step${steps === 1 ? "" : "s"} · ${duration(test.duration || 0)}</span>
  ${test.message ? `<span class="message">${escapeHtml(test.message)}</span>` : ""}
</button></li>`;
  };
  const groupTotals = (list) => {
    const counts = {};
    for (const test of list) counts[test.status] = (counts[test.status] || 0) + 1;
    return totalsText(counts);
  };
  const rows = files
    .map(({ file, tests }, i) => {
      const list = `    <ul class="workflows">\n${tests.map(card).join("\n")}\n    </ul>`;
      if (!grouped) return list;
      return `    <section class="file-group" aria-labelledby="file-${i}">
    <h2 class="file-heading" id="file-${i}"><code>${escapeHtml(file)}</code> <span>${escapeHtml(groupTotals(tests))}</span></h2>
${list}
    </section>`;
    })
    .join("\n");
  const errors = (results.errors || [])
    .map((e) => `<li class="load-error">${escapeHtml(e.message)}</li>`)
    .join("\n");

  const summary = results.summary;
  const result = extra.result || (summary.failed ? "failed" : "passed");
  const when = new Date(summary.start).toISOString().replace("T", " ").slice(0, 19);
  // The run's totals as run.js counted them: a file that could not load is one of `errors`, and
  // no CTRF test, so summary alone would say "3 passed" under a "Could not run" badge. A report
  // from before extra.totals has only the summary.
  const totals = totalsText(
    extra.totals ? { ...extra.totals, other: extra.totals.errors } : { ...summary },
  );
  const servers = Object.entries(extra.servers || {})
    .map(([name, url]) => `<code>${escapeHtml(name)}</code> ${escapeHtml(url)}`)
    .join(" · ");
  const mocked = (extra.mocked || []).length
    ? ` <span class="muted">(${extra.mocked.map(escapeHtml).join(", ")} mocked)</span>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="${escapeHtml(`${results.tool.name} ${results.tool.version || ""}`.trim())}">
<title>RapiFlow report: ${escapeHtml(LABEL[result === "error" ? "other" : result] || result)}</title>
<style>
  :root { color-scheme: dark; --bg: #1e2128; --card: #272b33; --fg: #e6e8ec; --muted: #9aa1ad; --line: #3a3f4a; --green: #68cc97; --red: #f87171; --amber: #f59e0b; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 14px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { max-width: 1440px; margin: 0 auto; padding: 1rem 1.25rem 0.75rem; }
  /* The workflows beside the viewer on wide screens, above it on narrow ones */
  .layout { max-width: 1440px; margin: 0 auto; padding: 0 1.25rem 1.25rem; display: grid; gap: 1rem; }
  @media (min-width: 960px) {
    .layout { grid-template-columns: minmax(240px, 300px) minmax(0, 1fr); align-items: start; }
    .layout > nav { position: sticky; top: 0.75rem; max-height: calc(100vh - 1.5rem); overflow-y: auto; }
    ul.workflows { grid-template-columns: 1fr; }
  }
  h1 { font-size: 1.25rem; margin: 0 0 0.25rem; display: flex; gap: 0.75rem; align-items: center; }
  /* "Flow" in the amber gradient of the RapiDoc sites' product names */
  h1 .accent { background: linear-gradient(135deg, #f8bd55 0%, #f6a821 50%, #e0950f 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
  .badge { font-size: 0.75rem; font-weight: 600; text-transform: uppercase; padding: 0.1rem 0.5rem; border-radius: 4px; color: var(--bg); background: var(--muted); }
  .badge.passed { background: var(--green); }
  .badge.failed { background: var(--red); }
  /* could not run: the workflow never got to test the API, a warning rather than a failure */
  .badge.error, .badge.other { background: var(--amber); }
  .muted, .run-meta { color: var(--muted); }
  .run-meta { margin: 0.25rem 0; }
  code { font-family: ui-monospace, Menlo, monospace; font-size: 0.85em; }
  ul.workflows { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 0.5rem; }
  .workflow { width: 100%; text-align: left; display: grid; gap: 0.1rem; padding: 0.5rem 0.75rem; border: 1px solid var(--line); border-radius: 4px; background: var(--card); color: inherit; font: inherit; cursor: pointer; }
  .workflow[aria-current="true"] { border-color: var(--amber); }
  .workflow:disabled { cursor: default; opacity: 0.7; }
  .workflow .status { font-size: 0.7rem; font-weight: 600; text-transform: uppercase; color: var(--muted); }
  .workflow.passed .status { color: var(--green); }
  .workflow.failed .status { color: var(--red); }
  .workflow.other .status, .workflow.other .message { color: var(--amber); }
  .workflow .name { font-weight: 600; }
  /* With several Arazzo files: a heading per file over its cards */
  nav > * + * { margin-top: 1rem; }
  .file-heading { margin: 0 0 0.375rem; font-size: 0.8rem; font-weight: 400; color: var(--muted); display: flex; flex-wrap: wrap; gap: 0.25rem 0.5rem; align-items: baseline; }
  .file-heading code { color: var(--fg); overflow-wrap: anywhere; }
  .workflow .meta { font-size: 0.8rem; color: var(--muted); overflow-wrap: anywhere; }
  .workflow .message { font-size: 0.8rem; color: var(--red); overflow-wrap: anywhere; }
  .load-error { grid-column: 1 / -1; color: var(--red); padding: 0.5rem 0.75rem; border: 1px solid var(--red); border-radius: 6px; }
  rapi-flow { border-radius: 8px; scroll-margin-top: 12px; }
</style>
</head>
<body>
<header>
  <h1><span class="badge ${escapeHtml(result)}">${escapeHtml(LABEL[result === "error" ? "other" : result] || result)}</span> <span>Rapi<span class="accent">Flow</span> report</span></h1>
  <p class="run-meta">${escapeHtml(totals || "no workflows")}${fileCount > 1 ? ` · ${fileCount} Arazzo files` : ""} · ${escapeHtml(when)} UTC · ${duration(summary.stop - summary.start)} · ${escapeHtml(`${results.tool.name} ${results.tool.version || ""}`.trim())}</p>
  ${servers ? `<p class="run-meta">Servers: ${servers}${mocked}</p>` : ""}
</header>
<div class="layout">
  <nav aria-label="Workflows">
${errors ? `    <ul class="workflows">\n${errors}\n    </ul>` : ""}
${rows}
  </nav>
  <main>
    <rapi-flow allow-try="false" workflow-picker="none" show-view-toggle="false"></rapi-flow>
  </main>
</div>
<script type="application/json" id="rapiflow-report">${scriptJson(ctrf)}</script>
<script type="application/json" id="rapiflow-documents">${scriptJson(documents)}</script>
<script type="text/plain" id="rapidoc-flow-licenses">${scriptText(bundle.license)}</script>
<script type="module">
${scriptText(bundle.code)}
</script>
<script type="module">
  const read = (id) => JSON.parse(document.getElementById(id).textContent);
  // By the address <rapi-flow> asks for each at: the path against the page, a source against its file
  const documents = {};
  const hold = (d, arazzo) => {
    documents[arazzo] = d.text;
    for (const [url, text] of Object.entries(d.sources)) documents[new URL(url, arazzo).href] = text;
    for (const [url, called] of Object.entries(d.imports || {})) hold(called, new URL(url, arazzo).href);
  };
  for (const d of read("rapiflow-documents")) hold(d, new URL(d.path, document.baseURI).href);
  const fetchNext = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input?.url;
    return url in documents
      ? Promise.resolve(new Response(documents[url], { headers: { "content-type": "application/json" } }))
      : fetchNext(input, init);
  };
  await customElements.whenDefined("rapi-flow");
  const flow = document.querySelector("rapi-flow");
  flow.showReport(read("rapiflow-report"), "report.json");
  const buttons = [...document.querySelectorAll(".workflow[data-url]")];
  const mark = (url, workflowId) => {
    for (const b of buttons)
      b.setAttribute("aria-current", String(b.dataset.url === url && b.dataset.workflow === workflowId));
  };
  const show = (button) => {
    mark(button.dataset.url, button.dataset.workflow);
    flow.workflowId = button.dataset.workflow;
    if (flow.arazzoUrl !== button.dataset.url) flow.arazzoUrl = button.dataset.url;
  };
  // A card picked with the viewer's top out of sight (scrolled past, or below the cards on a
  // narrow screen) brings it into view, so the change is seen; focus stays on the card
  const reveal = () => {
    const top = flow.getBoundingClientRect().top;
    if (top >= 0 && top < window.innerHeight * 0.5) return;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    flow.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  };
  for (const b of buttons)
    b.addEventListener("click", () => {
      show(b);
      reveal();
    });
  if (buttons[0]) show(buttons[0]);
</script>
</body>
</html>
`;
}
