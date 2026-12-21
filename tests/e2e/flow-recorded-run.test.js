import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser } from "../helpers/test-harness.js";

// <rapi-flow> showing a recorded run of `rapidoc flow run` (report-url): the diagram's marks, the
// log, Run live, the result marks in the dropdown, and the side list (workflow-picker="sidebar").
// Fixtures: tests/fixtures/flow/ (an Arazzo file, its API, a CTRF report.json), page
// tests/fixtures/html/flow-viewer.html.

/** What the run panel and the workflow pickers show. */
function readFlow() {
  const flow = document.getElementById("flow");
  const root = flow.shadowRoot;
  const t = (el) => el?.textContent.replace(/\s+/g, " ").trim() ?? "";
  const shown = (el) => !!el && el.checkVisibility();
  return {
    workflowId: flow.graph?.workflowId,
    runTitle: t(root.querySelector(".run-head h3, .run-head h4, .run-head")),
    steps: Object.fromEntries(
      [...root.querySelectorAll(".rf-step")].map((g) => [
        g.dataset.stepId,
        [...g.classList].filter((c) => /^rf-(passed|failed|skipped)$/.test(c)).join(" ") +
          (g.querySelector(".rf-criteria") ? ` ${t(g.querySelector(".rf-criteria"))}` : ""),
      ]),
    ),
    log: [...root.querySelectorAll(".run-trace summary")].map((s) => t(s)),
    open: [...root.querySelectorAll(".run-trace details")].map((d) => d.open),
    logToggle: t(root.querySelector('[part~="run-log-toggle"]')),
    options: [...root.querySelectorAll('[part~="workflow-select"] option')].map((o) => t(o)),
    selectShown: shown(root.querySelector('[part~="workflow-select"]')),
    list: [...root.querySelectorAll('[part~="workflow-list"] button')].map((b) => ({
      text: t(b),
      current: b.getAttribute("aria-current") === "true",
    })),
    listShown: shown(root.querySelector('[part~="workflow-list"]')),
    inputsForm: !!root.querySelector('[part~="run-inputs"]'),
    runTarget: t(root.querySelector('[part~="run-target"]')),
    listHeading: t(root.querySelector(".flow-list-heading")),
    runLivePrimary: !!root.querySelector('[part~="run-live"].btn-primary'),
    runError: t(root.querySelector(".run-error")),
    checkFailed: [...root.querySelectorAll(".run-trace code")].map((c) => t(c)),
  };
}

describe("E2E: <rapi-flow> recorded runs", () => {
  let serverInstance;
  let browser;
  let page;
  let baseUrl;
  // Errors the page raised in any test; the last test checks there were none
  const pageErrors = [];

  before(async () => {
    serverInstance = await createTestServer();
    baseUrl = serverInstance.baseUrl;
    browser = await launchTestBrowser();
    page = await browser.newPage();
    page.on("pageerror", (err) => pageErrors.push(err.message));
  });

  after(async () => {
    if (page) await page.close();
    if (browser) await browser.close();
    if (serverInstance?.server) serverInstance.server.close();
  });

  async function open(query = "", width = 1200) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${baseUrl}/flow-viewer.html${query}`, { waitUntil: "load" });
    await page.waitForFunction(
      () => document.getElementById("flow")?.shadowRoot?.querySelector(".run-trace summary"),
      null,
      { timeout: 10000 },
    );
  }

  const click = (selector) =>
    page.evaluate(
      (s) => document.getElementById("flow").shadowRoot.querySelector(s).click(),
      selector,
    );
  const settle = () => page.evaluate(() => document.getElementById("flow").updateComplete);

  it("shows the recorded run: step results, attempts, and each request with its time", async () => {
    await open();
    const flow = await page.evaluate(readFlow);
    assert.equal(flow.workflowId, "browse");
    assert.match(flow.runTitle, /Recorded run/);
    assert.equal(flow.inputsForm, false, "no inputs form for a recorded run");
    assert.equal(flow.runLivePrimary, true, "RUN LIVE is the panel's main action");
    assert.equal(flow.steps.list, "rf-passed");
    assert.match(flow.steps.read, /^rf-passed .*2 attempts/);
    assert.deepEqual(flow.log, [
      "1. list GET http://127.0.0.1:9/shop/items HTTP 200 120 ms ✓",
      "2. read GET http://127.0.0.1:9/shop/items/7 HTTP 503 1.5 s ✗",
      "3. read GET http://127.0.0.1:9/shop/items/7 HTTP 200 80 ms ✓",
    ]);
    // the failed attempt is open, the others closed
    assert.deepEqual(flow.open, [false, true, false]);
  });

  it("opens and closes every entry with one button, and one entry with its own", async () => {
    await open();
    assert.equal((await page.evaluate(readFlow)).logToggle, "Expand all");
    await click('[part~="run-log-toggle"]');
    await settle();
    let flow = await page.evaluate(readFlow);
    assert.deepEqual(flow.open, [true, true, true]);
    assert.equal(flow.logToggle, "Collapse all");
    await click(".run-trace li:nth-child(2) summary");
    await settle();
    flow = await page.evaluate(readFlow);
    assert.deepEqual(flow.open, [true, false, true]);
    assert.equal(flow.logToggle, "Expand all");
    await click('[part~="run-log-toggle"]');
    await settle();
    await click('[part~="run-log-toggle"]');
    await settle();
    assert.deepEqual((await page.evaluate(readFlow)).open, [false, false, false]);
  });

  it("sets the recording aside for a live run and brings it back", async () => {
    await open();
    await click('[part~="run-live"]');
    await settle();
    let flow = await page.evaluate(readFlow);
    assert.match(flow.runTitle, /Live run/);
    assert.equal(flow.inputsForm, true);
    // where the run will go: here the spec's own server
    assert.equal(flow.runTarget, "Sends requests to http://127.0.0.1:9/shop");
    assert.deepEqual(flow.log, []);
    assert.equal(flow.steps.read, "", "no marks without a run");
    await click('[part~="run-recorded"]');
    await settle();
    flow = await page.evaluate(readFlow);
    assert.match(flow.runTitle, /Recorded run/);
    assert.equal(flow.log.length, 3);
  });

  it("clears the recorded log when the report goes: report-url removed, or a file it can't read", async () => {
    const reportProblem = () =>
      page.evaluate(
        () =>
          document
            .getElementById("flow")
            .shadowRoot.querySelector('.run-problem[role="alert"]')
            ?.textContent.trim() || "",
      );
    await open();
    await page.evaluate(() => document.getElementById("flow").removeAttribute("report-url"));
    await settle();
    let flow = await page.evaluate(readFlow);
    assert.match(flow.runTitle, /^Run$/);
    assert.deepEqual(flow.log, [], "the recorded log is not left as a live run's");
    assert.equal(flow.steps.read, "", "no marks without a run");
    assert.equal(flow.inputsForm, true);
    assert.deepEqual(flow.options, ["1. browse", "2. checkout", "3. audit"]);

    await open();
    const read = await page.evaluate(() =>
      document.getElementById("flow").showReport("not json", "notes.txt"),
    );
    await settle();
    assert.equal(read, false);
    flow = await page.evaluate(readFlow);
    assert.deepEqual(flow.log, []);
    assert.equal(flow.steps.read, "");
    assert.equal(flow.inputsForm, true);
    assert.match(await reportProblem(), /^Could not read notes\.txt: not JSON/);

    // a report-url that can't be fetched, after one that could
    await open();
    await page.evaluate(() =>
      document.getElementById("flow").setAttribute("report-url", "/flow/missing.json"),
    );
    await page.waitForFunction(
      () => document.getElementById("flow").shadowRoot.querySelector('.run-problem[role="alert"]'),
      null,
      { timeout: 10000 },
    );
    flow = await page.evaluate(readFlow);
    assert.deepEqual(flow.log, []);
    assert.match(await reportProblem(), /^Could not load \/flow\/missing\.json/);
  });

  it("shows a run from a HAR file, and says so for a HAR that is not flow run's", async () => {
    await open();
    const entry = (stepId, attempt, result, status) => ({
      pageref: "shop.arazzo.yaml#browse",
      time: 40,
      request: { method: "GET", url: `http://127.0.0.1:9/shop/${stepId}`, headers: [] },
      response: { status, headers: [], content: { mimeType: "application/json", text: "{}" } },
      _workflowId: "browse",
      _stepId: stepId,
      _attempt: attempt,
      _result: result,
      _checks: [],
    });
    const shown = await page.evaluate(
      (entries) =>
        document
          .getElementById("flow")
          .showReport({ log: { creator: { name: "@rapidoc/cli" }, entries } }, "run.har"),
      [
        // sent again after a 401: one attempt
        entry("list", 1, "failed", 401),
        entry("list", 1, "passed", 200),
        entry("read", 1, "passed", 200),
      ],
    );
    await settle();
    assert.equal(shown, true);
    let flow = await page.evaluate(readFlow);
    assert.match(flow.runTitle, /Recorded run/);
    assert.deepEqual(flow.log, [
      "1. list GET http://127.0.0.1:9/shop/list HTTP 200 40 ms ✓",
      "2. read GET http://127.0.0.1:9/shop/read HTTP 200 40 ms ✓",
    ]);
    assert.equal(flow.steps.list, "rf-passed");
    // the HAR has a run of browse only
    assert.deepEqual(flow.options, ["1. ✓ browse", "2. ○ checkout", "3. ○ audit"]);

    const browserHar = {
      log: {
        entries: [{ request: { method: "GET", url: "http://x/" }, response: { status: 200 } }],
      },
    };
    assert.equal(
      await page.evaluate(
        (har) => document.getElementById("flow").showReport(har, "page.har"),
        browserHar,
      ),
      false,
    );
    await settle();
    flow = await page.evaluate(readFlow);
    assert.deepEqual(flow.log, []);
    const problem = await page.evaluate(() =>
      document
        .getElementById("flow")
        .shadowRoot.querySelector('.run-problem[role="alert"]')
        .textContent.trim(),
    );
    assert.match(
      problem,
      /^Could not read page\.har: this HAR was not written by rapidoc flow run/,
    );
  });

  it("keeps a live run's result when a report arrives meanwhile, until Show recorded run", async () => {
    await open();
    await click('[part~="run-live"]');
    await settle();
    // A live run in progress (its requests have nowhere to go here, so the state is set by hand),
    // a report read while it runs, then the run's end
    await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const report = await (await fetch("/flow/report.json")).json();
      flow.runState = "running";
      flow.showReport(report, "report.json");
      await flow.updateComplete;
      flow.runState = "done";
      await flow.updateComplete;
    });
    let flow = await page.evaluate(readFlow);
    assert.match(flow.runTitle, /Live run/, "the live run stays in the panel");
    assert.deepEqual(flow.log, []);
    await click('[part~="run-recorded"]');
    await settle();
    flow = await page.evaluate(readFlow);
    assert.match(flow.runTitle, /Recorded run/);
    assert.equal(flow.log.length, 3);
  });

  it("marks each workflow's result in the dropdown", async () => {
    await open();
    const flow = await page.evaluate(readFlow);
    // a workflow the report has no run of is marked too, hollow: not run, rather than no mark
    assert.deepEqual(flow.options, ["1. ✓ browse", "2. ✗ checkout", "3. ○ audit"]);
    assert.equal(flow.selectShown, true);
    // the marks are glyphs: each option says its result in words to a screen reader
    const spoken = await page.evaluate(() =>
      [
        ...document
          .getElementById("flow")
          .shadowRoot.querySelectorAll('[part~="workflow-select"] option'),
      ].map((o) => o.getAttribute("aria-label")),
    );
    assert.deepEqual(spoken, [
      "1. browse, Passed",
      "2. checkout, Failed",
      "3. audit, Not in the report",
    ]);
    assert.deepEqual(flow.list, [], "no side list by default");
    // labelled Workflow: the label names the dropdown for screen readers
    const label = await page.evaluate(
      () =>
        document
          .getElementById("flow")
          .shadowRoot.querySelector('[part~="workflow-select"]')
          .labels[0]?.querySelector(".flow-picker-label").textContent,
    );
    assert.equal(label, "Workflow");
  });

  it('lists the workflows beside the diagram with workflow-picker="sidebar"', async () => {
    await open("?list=sidebar");
    let flow = await page.evaluate(readFlow);
    assert.equal(flow.listShown, true);
    assert.equal(flow.selectShown, false, "the list replaces the dropdown");
    assert.equal(flow.listHeading, "Workflows 3");
    assert.deepEqual(flow.list, [
      { text: "✓ 1. List the items and read the first browse", current: true },
      { text: "✗ 2. Read an item that is gone checkout", current: false },
      { text: "○ 3. Not in the report audit", current: false },
    ]);
    // what the report holds of the list, so the unmarked rest doesn't read as failed
    const tally = await page.evaluate(() =>
      [...document.getElementById("flow").shadowRoot.querySelectorAll('[part~="report-tally"]')]
        .filter((t) => t.offsetParent)
        .map((t) =>
          [...t.querySelectorAll(".flow-tally-label, .flow-tally-name, .flow-tally-time, li")].map(
            (c) =>
              c.tagName === "TIME"
                ? c.getAttribute("datetime")
                : c.textContent.replace(/\s+/g, " ").trim(),
          ),
        ),
    );
    assert.deepEqual(tally, [
      [
        "Workflow run report",
        "report.json",
        // when the run started, shown under the file name
        "2025-12-16T15:46:40.000Z",
        "✓1 passed",
        "✗1 failed",
        "○1 not in the report",
      ],
    ]);
    const notRun = () =>
      page.evaluate(
        () =>
          document
            .getElementById("flow")
            .shadowRoot.querySelector('[part~="not-run"]')
            ?.textContent.replace(/\s+/g, " ")
            .trim() || "",
      );
    assert.equal(await notRun(), "", "a workflow with a run has no note");
    await click('[part~="workflow-list"] li:nth-child(3) button');
    await settle();
    assert.match(
      await notRun(),
      /^Not in the report report\.json, .+, has no run of this workflow\.$/,
    );
    const changed = page.evaluate(
      () =>
        new Promise((resolve) =>
          document
            .getElementById("flow")
            .addEventListener("workflow-change", (e) => resolve(e.detail), { once: true }),
        ),
    );
    await click('[part~="workflow-list"] li:nth-child(2) button');
    assert.deepEqual(await changed, { workflowId: "checkout" });
    await settle();
    flow = await page.evaluate(readFlow);
    assert.equal(flow.workflowId, "checkout");
    assert.equal(flow.list[1].current, true);
    // the step after the failed one was not reached
    assert.equal(flow.steps.read, "rf-failed");
    assert.equal(flow.steps.pay, "rf-skipped");
    assert.deepEqual(flow.log, ["1. read GET http://127.0.0.1:9/shop/items/404 HTTP 404 90 ms ✗"]);
    // the step's entry says why; the run's error, the same words, isn't repeated under the log
    assert.deepEqual(flow.checkFailed, [
      "expected a 2xx status (the step has no success criteria), got HTTP 404",
    ]);
    assert.equal(flow.runError, "");
  });

  it("marks a workflow that could not run apart from a failed one: an orange ⚠", async () => {
    await open("?list=sidebar");
    const marks = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const report = await (await fetch("/flow/report.json")).json();
      report.results.tests.push({
        name: "audit",
        status: "other",
        rawStatus: "error",
        duration: 0,
        filePath: "shop.arazzo.yaml",
        message: "missing input since: pass --input since=…",
        steps: [],
      });
      flow.showReport(report, "report.json");
      await flow.updateComplete;
      const root = flow.shadowRoot;
      const mark = (n) =>
        root.querySelector(`[part~="workflow-list"] li:nth-child(${n}) .flow-list-result`);
      return {
        failed: [
          mark(2).textContent,
          mark(2).getAttribute("aria-label"),
          getComputedStyle(mark(2)).color,
        ],
        error: [
          mark(3).textContent,
          mark(3).getAttribute("aria-label"),
          getComputedStyle(mark(3)).color,
        ],
        orange: getComputedStyle(root.querySelector(".flow-list"))
          .getPropertyValue("--orange")
          .trim(),
        tally: [...root.querySelectorAll(".flow-list .flow-tally li")].map((li) =>
          li.textContent.replace(/\s+/g, " ").trim(),
        ),
      };
    });
    assert.deepEqual(marks.failed.slice(0, 2), ["✗", "Failed"]);
    assert.deepEqual(marks.error.slice(0, 2), ["⚠\uFE0E", "Could not run"]);
    assert.notEqual(marks.error[2], marks.failed[2], "not the failed color");
    assert.ok(marks.orange, "the theme's --orange");
    assert.deepEqual(marks.tally, ["✓1 passed", "✗1 failed", "⚠\uFE0E1 could not run"]);
  });

  it("falls back to the dropdown where the element is narrow", async () => {
    await open("?list=sidebar", 600);
    const flow = await page.evaluate(readFlow);
    assert.equal(flow.listShown, false);
    assert.equal(flow.selectShown, true);
  });

  it("shows no picker with workflow-picker=none, only the workflow's id", async () => {
    await open("?list=none");
    const flow = await page.evaluate(readFlow);
    assert.equal(flow.selectShown, false);
    assert.equal(flow.listShown, false);
    const id = await page.evaluate(() =>
      document.getElementById("flow").shadowRoot.querySelector(".flow-id")?.textContent.trim(),
    );
    assert.equal(id, "browse");
  });

  it('hides the title and description with show-info="false", and the header with no picker either', async () => {
    await open();
    const read = () =>
      page.evaluate(async () => {
        const flow = document.getElementById("flow");
        await flow.updateComplete;
        const root = flow.shadowRoot;
        return {
          header: Boolean(root.querySelector('[part~="workflow-header"]')),
          picker: Boolean(root.querySelector('[part~="workflow-picker"]')),
          title: Boolean(root.querySelector('[part~="workflow-title"]')),
          description: Boolean(root.querySelector('[part~="workflow-description"]')),
          id: Boolean(root.querySelector(".flow-id")),
          diagram: Boolean(root.querySelector('[part~="diagram"] svg')),
        };
      });
    const shown = await read();
    assert.equal(shown.title, true);
    await page.evaluate(() => document.getElementById("flow").setAttribute("show-info", "false"));
    assert.deepEqual(await read(), {
      header: true,
      picker: true,
      title: false,
      description: false,
      id: false,
      diagram: true,
    });
    await page.evaluate(() =>
      document.getElementById("flow").setAttribute("workflow-picker", "none"),
    );
    assert.deepEqual(await read(), {
      header: false,
      picker: false,
      title: false,
      description: false,
      id: false,
      diagram: true,
    });
  });

  it("raises no page errors, also when workflows switch with entries just opened", async () => {
    await open("?list=sidebar");
    // Open an entry and switch workflow at once: its toggle event comes after the log changed
    await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const root = flow.shadowRoot;
      for (const next of [1, 0, 1, 0]) {
        const rows = root.querySelectorAll(".run-trace summary");
        rows[rows.length - 1]?.click();
        root.querySelectorAll('[part~="workflow-list"] button')[next].click();
        await flow.updateComplete;
      }
      await new Promise((done) => setTimeout(done, 200));
    });
    assert.deepEqual(pageErrors, []);
  });
});
