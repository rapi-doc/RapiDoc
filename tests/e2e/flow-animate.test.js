import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser } from "../helpers/test-harness.js";

// <rapi-flow animate>: the animation plays the walker's path on the diagram, on its own layer.
// Fixtures: tests/fixtures/flow/animate.arazzo.yaml (list → read, which retries on 503 → check),
// page tests/fixtures/html/flow-animate.html (attributes from the query string).

/**
 * Runs in the page: the steps marked running, in order (with the attempt from the chip's RUN), and
 * every chip the steps showed, until the animation ends or `ms` passes, then the boxes' final
 * marks. START, the speed, pause and END have their own test: they, and the first box, are left out.
 */
async function record(ms) {
  const flow = document.getElementById("flow");
  const root = flow.shadowRoot;
  const seen = [];
  const chips = new Set();
  const t0 = performance.now();
  await new Promise((done) => {
    const tick = () => {
      const run = root.querySelector(".rf-step.rf-anim-running");
      const times = root
        .querySelector(".rf-anim-chips .rf-chip-running text")
        ?.textContent.match(/×\d+/);
      if (run) {
        const s = run.dataset.stepId + (times ? ` ${times[0]}` : "");
        if (seen.at(-1) !== s) seen.push(s);
      }
      for (const chip of root.querySelectorAll(".rf-anim-chips .rf-anim-chip"))
        chips.add(`${chip.classList[1].slice(8)} ${chip.textContent}`);
      if (flow.animator.state === "ended" || performance.now() - t0 > ms) done();
      else requestAnimationFrame(tick);
    };
    tick();
  });
  const marked = (cls) =>
    [...root.querySelectorAll(`.${cls}:not(.rf-inputs)`)].map((n) => n.dataset.stepId || "outputs");
  return {
    seen,
    chips: [...chips],
    state: flow.animator.state,
    passed: marked("rf-anim-passed"),
    failed: marked("rf-anim-failed"),
  };
}

describe("E2E: <rapi-flow> animation", () => {
  let serverInstance;
  let browser;
  let page;
  let baseUrl;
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

  async function open(query, { width = 1200, height = 900 } = {}) {
    await page.setViewportSize({ width, height });
    await page.goto(`${baseUrl}/flow-animate.html?${query}`, { waitUntil: "load" });
    await page.waitForFunction(
      () => document.getElementById("flow")?.shadowRoot?.querySelector("svg.rf-svg"),
      null,
      { timeout: 10000 },
    );
  }

  it("plays the default path and marks every box passed", async () => {
    await open("animate=happy&speed=10");
    const r = await page.evaluate(record, 8000);
    assert.deepEqual(r.seen, ["list", "read", "check"]);
    assert.equal(r.state, "ended");
    assert.deepEqual(r.passed.sort(), ["check", "list", "outputs", "read"]);
    assert.ok(
      await page.evaluate(() =>
        document.getElementById("flow").shadowRoot.querySelector(".rf-anim-dot"),
      ),
      "the dot is drawn in the diagram",
    );
  });

  it("plays a scenario: a retry that recovers shows the attempt", async () => {
    await open("animate=read:503,200&speed=10");
    const r = await page.evaluate(record, 8000);
    assert.deepEqual(r.seen, ["list", "read", "read ×2", "check"]);
    assert.deepEqual(r.failed, []);
    // The chip: RUN, then the result, with the attempt after the first
    for (const chip of ["running RUN", "retry ↻ 503", "running RUN ×2", "passed ✓ 200 ×2"])
      assert.ok(r.chips.includes(chip), chip);
  });

  it("dims the lines while it plays, and keeps the path it took lit at the end", async () => {
    await open("animate=happy&speed=10&start=manual");
    const before = await page.evaluate(() =>
      document
        .getElementById("flow")
        .shadowRoot.querySelector("svg.rf-svg")
        .classList.contains("rf-anim-on"),
    );
    await page.evaluate(() => document.getElementById("flow").playAnimation());
    await page.evaluate(record, 8000);
    const r = await page.evaluate(() => {
      const svg = document.getElementById("flow").shadowRoot.querySelector("svg.rf-svg");
      const opacity = (sel) =>
        [...svg.querySelectorAll(sel)].map((p) => getComputedStyle(p).opacity);
      return {
        on: svg.classList.contains("rf-anim-on"),
        lit: [...svg.querySelectorAll(".rf-anim-lit")].map((p) => p.dataset.line),
        litOpacity: opacity(".rf-anim-lit"),
        dimOpacity: opacity(":is(.rf-seq, .rf-goto):not(.rf-anim-lit)"),
      };
    });
    assert.equal(before, false, "full colour until it starts");
    assert.equal(r.on, true);
    assert.deepEqual(r.lit, ["inputs:seq", "list:seq", "read:seq", "check:seq"]);
    assert.ok(r.litOpacity.every((o) => o === "1"));
    assert.ok(r.dimOpacity.length && r.dimOpacity.every((o) => o === "0.35"));
  });

  it("plays in the minimal view, with its chips", async () => {
    await open("animate=read:503,200&speed=10&view=minimal&picker=true");
    const r = await page.evaluate(record, 8000);
    assert.deepEqual(r.seen, ["list", "read", "read ×2", "check"]);
    const svg = await page.evaluate(() => {
      const root = document.getElementById("flow").shadowRoot;
      const s = root.querySelector("svg.rf-svg");
      const box = s.querySelector('[data-step-id="read"] rect').getBBox();
      const chip = s.querySelector(".rf-anim-chip rect").getBBox();
      return {
        cls: s.getAttribute("class"),
        rows: s.querySelectorAll(".rf-step .rf-row").length,
        inside: chip.x > box.x && chip.x + chip.width < box.x + box.width,
        // Three icons, named for screen readers and in a tooltip
        picker: [...root.querySelectorAll('[part~="view-picker"] button')].map(
          (b) => `${b.getAttribute("aria-label")}|${b.title}|${b.querySelectorAll("svg").length}`,
        ),
        ...(() => {
          const rect = (sel) => root.querySelector(sel).getBoundingClientRect();
          const diagram = rect('[part~="diagram"]');
          const picker = rect('[part~="view-picker"]');
          const inputs = rect(".rf-inputs rect");
          const label = rect('[part~="animation-label-title"]');
          const caption = rect('[part~="animation-label-descr"]');
          return {
            // The picker floats beside the diagram's top right corner and takes no height
            floats:
              Math.abs(picker.top - diagram.top) < 2 &&
              Math.abs(picker.left - (rect("svg.rf-svg").right + 16)) < 2,
            // Simulated and the caption: in the diagram, left of the first box, within its height
            inDiagram: !!root.querySelector('svg.rf-svg [part~="animation-label"]'),
            left: label.right <= inputs.left && caption.right <= inputs.left,
            beside: label.top >= inputs.top - 1 && label.top < inputs.bottom,
            under: caption.top >= label.bottom - 1,
            labelBorder: getComputedStyle(root.querySelector('[part~="animation-label-title"]'))
              .borderTopWidth,
            // A tour's position would be on the label's line; one path has none
            count: root.querySelector('[part~="animation-label-count"]').textContent,
          };
        })(),
      };
    });
    assert.ok(svg.floats, "the view picker is beside the diagram's top right corner");
    assert.ok(svg.inDiagram && svg.left && svg.beside && svg.under, JSON.stringify(svg));
    assert.equal(svg.labelBorder, "0px", "Simulated is plain text, not a pill");
    assert.match(svg.cls, /rf-minimal/);
    assert.equal(svg.rows, 0);
    assert.ok(svg.inside, "the chip sits inside the box");
    assert.deepEqual(svg.picker, [
      "Minimal view|Minimal view|1",
      "Compact view|Compact view|1",
      "Expanded view|Expanded view|1",
    ]);
  });

  it("hides the view picker and the source panel unless asked", async () => {
    const parts = () => {
      const root = document.getElementById("flow").shadowRoot;
      const panel = root.querySelector('[part~="source-panel"]');
      return {
        picker: !!root.querySelector('[part~="view-picker"]'),
        panel: !!panel,
        url: !!panel?.querySelector('[part~="arazzo-url"], [part~="arazzo-url-form"]'),
        sources: !!panel?.querySelector('[part~="openapi-url"]'),
      };
    };
    await open("view=minimal");
    assert.deepEqual(await page.evaluate(parts), {
      picker: false,
      panel: false,
      url: false,
      sources: false,
    });
    // Without an animation the picker is in the same place, and nothing is written in the diagram
    await open("view=minimal&picker=true");
    assert.deepEqual(
      await page.evaluate(() => {
        const root = document.getElementById("flow").shadowRoot;
        const picker = root.querySelector('[part~="view-picker"]').getBoundingClientRect();
        const diagram = root.querySelector('[part~="diagram"]').getBoundingClientRect();
        return {
          floats: Math.abs(picker.top - diagram.top) < 2,
          info: !!root.querySelector('[part~="animation-label"]'),
        };
      }),
      { floats: true, info: false },
    );
    // Where the diagram leaves no room beside it, the picker gets a line of its own above
    assert.ok(
      await page.evaluate(async () => {
        const el = document.getElementById("flow");
        const width = el.shadowRoot.querySelector("svg.rf-svg").getBoundingClientRect().width;
        el.style.display = "block";
        el.style.width = `${width + 20}px`;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const picker = el.shadowRoot.querySelector('[part~="view-picker"]').getBoundingClientRect();
        const svg = el.shadowRoot.querySelector("svg.rf-svg").getBoundingClientRect();
        el.style.width = "";
        return svg.top >= picker.bottom;
      }),
      "the picker is above a diagram that fills the width",
    );
    await open("view=minimal&picker=true&panel=true");
    assert.deepEqual(await page.evaluate(parts), {
      picker: true,
      panel: true,
      url: true,
      sources: true,
    });
    // The box that loads a URL shows without the panel's sources
    await open("view=minimal&url=true");
    assert.deepEqual(await page.evaluate(parts), {
      picker: false,
      panel: true,
      url: true,
      sources: false,
    });
  });

  it("shows one Arazzo spec and one OpenAPI spec as a pair, several APIs as a list", async () => {
    const panel = () => {
      const p = document.getElementById("flow").shadowRoot.querySelector('[part~="source-panel"]');
      return {
        pair: p.classList.contains("flow-doc-pair"),
        rows: [...p.querySelectorAll("dt")].map((dt) => [
          dt.textContent.trim(),
          dt.nextElementSibling.textContent.trim(),
        ]),
        list: !!p.querySelector(".flow-sources"),
        // Each part is one thing in both layouts: a URL's text, or the list
        parts: ["arazzo-url", "openapi-url", "source-list"].map((name) =>
          [...p.querySelectorAll(`[part~="${name}"]`)].map((el) =>
            name === "source-list" ? el.className : el.textContent.trim(),
          ),
        ),
      };
    };
    // The OpenAPI row shows the file actually loaded, taken relative to the Arazzo spec
    await open("view=minimal&panel=true");
    assert.deepEqual(await page.evaluate(panel), {
      pair: true,
      rows: [
        ["Arazzo", "/flow/animate.arazzo.yaml"],
        ["OpenAPI", "/flow/shop.yaml"],
      ],
      list: false,
      parts: [["/flow/animate.arazzo.yaml"], ["/flow/shop.yaml"], []],
    });
    // openapi-url replaces the file's own URL, and the pair says so
    await open("view=minimal&panel=true&openapi=/flow/shop.yaml?copy=1");
    assert.deepEqual((await page.evaluate(panel)).rows[1], ["OpenAPI", "/flow/shop.yaml?copy=1"]);
    // Two OpenAPI sources: the Arazzo URL above the list of API sources
    await open("view=minimal&panel=true");
    await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const api = (path) => ({
        openapi: "3.1.0",
        info: { title: path, version: "1" },
        paths: { [path]: { get: { operationId: path.slice(1), responses: {} } } },
      });
      await flow.loadArazzo(
        {
          arazzo: "1.0.1",
          info: { title: "two", version: "1" },
          sourceDescriptions: [
            { name: "rates", url: "./rates.yaml", type: "openapi" },
            { name: "orders", url: "./orders.yaml", type: "openapi" },
          ],
          workflows: [
            {
              workflowId: "w",
              steps: [
                { stepId: "a", operationId: "$sourceDescriptions.rates.rate" },
                { stepId: "b", operationId: "$sourceDescriptions.orders.order" },
              ],
            },
          ],
        },
        { url: "/flow/two.arazzo.yaml", sources: { rates: api("/rate"), orders: api("/order") } },
      );
      await flow.updateComplete;
    });
    assert.deepEqual(await page.evaluate(panel), {
      pair: false,
      rows: [
        ["rates", "/flow/rates.yaml"],
        ["orders", "/flow/orders.yaml"],
      ],
      list: true,
      parts: [
        ["/flow/two.arazzo.yaml"],
        ["/flow/rates.yaml", "/flow/orders.yaml"],
        ["flow-sources"],
      ],
    });
  });

  it("fails the step once its retries run out", async () => {
    await open("animate=read:503&speed=2");
    const r = await page.evaluate(record, 8000);
    assert.deepEqual(r.seen, ["list", "read", "read ×2", "read ×3", "read ×4"]);
    assert.deepEqual(r.failed, ["read"]);
    assert.ok(!r.passed.includes("outputs"));
  });

  it("tours each branch once with captions, and fires animate-path, animate-step, after-animate", async () => {
    await open("animate=tour&speed=10&start=manual");
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const events = [];
      const captions = new Set();
      const counts = new Set();
      const titles = new Set();
      for (const name of ["animate-path", "animate-step", "after-animate"]) {
        flow.addEventListener(name, (e) => events.push([name, e.detail]));
      }
      const caption = flow.shadowRoot.querySelector('[part~="animation-label-descr"]');
      flow.playAnimation();
      while (flow.animator.state !== "ended") {
        if (caption.textContent) captions.add(caption.textContent);
        const count = flow.shadowRoot.querySelector('[part~="animation-label-count"]').textContent;
        if (count) counts.add(count);
        if (caption.title) titles.add(caption.title);
        await new Promise((res) => requestAnimationFrame(res));
      }
      return { events, captions: [...captions], counts: [...counts], titles: [...titles] };
    });
    const variants = r.events.filter(([n]) => n === "animate-path").map(([, d]) => d);
    assert.deepEqual(variants, [
      { index: 0, count: 3, label: "Happy path", caption: "Default path" },
      {
        index: 1,
        count: 3,
        label: "Retry · recovers",
        caption: "read: status 503 → retry 3×, then succeeds",
      },
      {
        index: 2,
        count: 3,
        label: "Retry · gives up",
        caption: "read: status 503 → retry 3×, until retries run out",
      },
    ]);
    // The short label, the position apart; the whole caption as the tooltip
    assert.deepEqual(r.captions, ["Happy path", "Retry · recovers", "Retry · gives up"]);
    assert.deepEqual(r.counts, ["1/3", "2/3", "3/3"]);

    assert.deepEqual(r.titles, [
      "Default path",
      "read: status 503 → retry 3×, then succeeds",
      "read: status 503 → retry 3×, until retries run out",
    ]);
    const steps = r.events
      .filter(([n]) => n === "animate-step")
      .map(([, d]) => `${d.path} ${d.stepId}#${d.attempt} ${d.outcome}`);
    assert.deepEqual(steps, [
      "0 list#1 passed",
      "0 read#1 passed",
      "0 check#1 passed",
      "1 list#1 passed",
      "1 read#1 failed",
      "1 read#2 passed",
      "1 check#1 passed",
      "2 list#1 passed",
      "2 read#1 failed",
      "2 read#2 failed",
      "2 read#3 failed",
      "2 read#4 failed",
    ]);
    assert.equal(r.events.filter(([n]) => n === "animate-step")[0][1].workflowId, "order");
    assert.deepEqual(r.events.at(-1), ["after-animate", { loops: 1 }]);
  });

  it("plays animate-loop times, then fires after-animate with the count", async () => {
    await open("animate=happy&speed=20&loop=2&start=manual");
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      let passes = 0;
      flow.addEventListener("animate-step", (e) => e.detail.stepId === "list" && passes++);
      const ended = new Promise((res) =>
        flow.addEventListener("after-animate", (e) => res(e.detail), { once: true }),
      );
      flow.playAnimation();
      return { detail: await ended, passes, state: flow.animator.state };
    });
    assert.deepEqual(r, { detail: { loops: 2 }, passes: 2, state: "ended" });
  });

  it("plays the new path when animate changes while it plays", async () => {
    await open("animate=happy&speed=1&loop=infinite");
    await page.waitForTimeout(300);
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const before = flow.animator.path.variants[0].label;
      flow.setAttribute("animate", "read:503");
      await flow.updateComplete;
      await new Promise((res) => setTimeout(res, 100));
      return { before, after: flow.animator.path.variants[0].label, state: flow.animator.state };
    });
    assert.deepEqual(r, { before: "Happy path", after: "Scenario", state: "playing" });
  });

  it("stops watching when it is removed from the page, and goes on when it is put back", async () => {
    await open("animate=happy&speed=1&loop=infinite");
    await page.waitForTimeout(300);
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const parent = flow.parentNode;
      const next = flow.nextSibling;
      flow.remove();
      const removed = { observer: flow.animator.observer, frame: flow.animator.frame };
      await wait(200);
      parent.insertBefore(flow, next);
      await wait(600);
      const root = flow.shadowRoot;
      return {
        removed,
        state: flow.animator.state,
        frame: flow.animator.frame > 0,
        dot: !!root.querySelector("svg.rf-svg .rf-anim-dot"),
      };
    });
    assert.deepEqual(r, {
      removed: { observer: null, frame: 0 },
      state: "playing",
      frame: true,
      dot: true,
    });
  });

  it("waits for play() with animate-start=manual, and pause() holds it", async () => {
    await open("animate=happy&speed=2&start=manual");
    await page.waitForTimeout(400);
    const idle = await page.evaluate(() => {
      const root = document.getElementById("flow").shadowRoot;
      return root.querySelectorAll(".rf-anim-running, .rf-anim-passed").length;
    });
    assert.equal(idle, 0, "nothing plays before play()");
    const held = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      flow.playAnimation();
      await new Promise((r) => setTimeout(r, 300));
      flow.pauseAnimation();
      const at = flow.animator.index;
      await new Promise((r) => setTimeout(r, 800));
      return { state: flow.animator.state, same: flow.animator.index === at };
    });
    assert.deepEqual(held, { state: "paused", same: true });
  });

  it("has START, the speed and pause on the first box as its controls, and only a START label with animate-controls=false", async () => {
    await open("animate=happy&start=manual");
    const controls = () =>
      page.evaluate(() => {
        const root = document.getElementById("flow").shadowRoot;
        return {
          // The workflow has no inputs: the first box is drawn for START
          firstBox: root.querySelector(".rf-io.rf-inputs .rf-io-title")?.textContent,
          start: [...root.querySelectorAll(".rf-anim-start .rf-anim-chip")].map(
            (g) => `${g.textContent}|${g.getAttribute("role")}|${g.getAttribute("aria-label")}`,
          ),
          buttons: root.querySelectorAll('[part~="animation-label"] button').length,
        };
      });
    assert.deepEqual(await controls(), {
      firstBox: "No inputs",
      // One pill, its segments left to right
      start: ["1×|button|Speed 1×, change", "START|button|Play animation from the start"],
      buttons: 0,
    });
    // Pause shows once it plays, left of the others, which stay where they are
    const playing = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const root = flow.shadowRoot;
      // To a tenth: the speed's left edge is the pill's round end until pause comes
      const xOf = (sel) => Math.round(root.querySelector(`${sel} path`).getBBox().x * 10) / 10;
      const before = [xOf(".rf-anim-start-btn"), xOf(".rf-anim-speed-btn")];
      flow.playAnimation();
      const pause = root.querySelector(".rf-anim-pause-btn");
      return {
        pause: `${pause.dataset.icon}|${pause.getAttribute("aria-label")}`,
        leftmost: xOf(".rf-anim-pause-btn") < xOf(".rf-anim-speed-btn"),
        unmoved: before[0] === xOf(".rf-anim-start-btn") && before[1] === xOf(".rf-anim-speed-btn"),
      };
    });
    assert.deepEqual(playing, { pause: "pause|Pause animation", leftmost: true, unmoved: true });
    await open("animate=happy&start=manual&controls=false");
    assert.deepEqual(await controls(), {
      firstBox: "No inputs",
      start: ["START|null|null"],
      buttons: 0,
    });
    const label = await page.evaluate(
      () =>
        document.getElementById("flow").shadowRoot.querySelector('[part~="animation-label-title"]')
          ?.textContent,
    );
    // What a screen reader says: the tooltip's point is in its text too
    assert.equal(label, "Simulated: no requests are sent");
  });

  it("starts from START, ticks it, and turns the dot into END where the path stops", async () => {
    await open("animate=happy&speed=4&start=manual");
    const passed = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const root = flow.shadowRoot;
      const start = () => root.querySelector(".rf-anim-start-btn");
      const seen = [`${start().classList[1]} ${start().textContent}`];
      // How many of its letters are green, and how wide its green fill is, as the path sets off
      const lit = [];
      const filled = [];
      start().dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      await new Promise((done) => {
        const tick = () => {
          const s = `${start().classList[1]} ${start().textContent}`;
          if (seen.at(-1) !== s) seen.push(s);
          const n = start().querySelectorAll("tspan.rf-on").length;
          if (n && lit.at(-1) !== n) lit.push(n);
          const w = Number(start().querySelector(".rf-anim-seg-fill").getAttribute("width"));
          if (w && filled.at(-1) !== w) filled.push(w);
          if (flow.animator.state === "ended") done();
          else requestAnimationFrame(tick);
        };
        tick();
      });
      const end = root.querySelector(".rf-anim-end");
      const outputs = root.querySelector(".rf-io.rf-outputs > rect").getBBox();
      const at = end.querySelector("rect").getBBox();
      return {
        seen,
        litInTurn: lit.length > 0 && lit.every((n, i) => !i || n > lit[i - 1]),
        fillsFromTheLeft: filled.length > 0 && filled.every((w, i) => !i || w > filled[i - 1]),
        firstBox: root.querySelector(".rf-io.rf-inputs").classList.contains("rf-anim-passed"),
        end: `${end.classList[1]} ${end.textContent}`,
        // Centred on the top edge of the outputs box, where the dot rested; the dot is hidden
        onTopEdge:
          Math.round(at.x + at.width / 2) === Math.round(outputs.x + outputs.width / 2) &&
          Math.round(at.y + at.height / 2) === Math.round(outputs.y),
        dot: root.querySelector(".rf-anim-dot").style.display,
      };
    });
    assert.deepEqual(passed, {
      // It fills with green from the left, its letters with it, then the whole of it is green
      seen: ["rf-chip-idle START", "rf-chip-passed START"],
      litInTurn: true,
      fillsFromTheLeft: true,
      firstBox: true,
      end: "rf-chip-passed END",
      onTopEdge: true,
      dot: "none",
    });
    // A failure ends on the step that failed: END on its top edge, its result still in the corner
    await open("animate=read:500&speed=4");
    await page.waitForFunction(() => document.getElementById("flow").animator.state === "ended");
    const failed = await page.evaluate(() => {
      const root = document.getElementById("flow").shadowRoot;
      const box = root.querySelector('.rf-step[data-step-id="read"] > rect').getBBox();
      const end = root.querySelector(".rf-anim-end");
      const at = end.querySelector("rect").getBBox();
      const result = root.querySelector(".rf-anim-chips .rf-chip-failed");
      const r = result.querySelector("rect").getBBox();
      const seen = {
        end: `${end.classList[1]} ${end.textContent}`,
        onTopEdge:
          Math.round(at.x + at.width / 2) === Math.round(box.x + box.width / 2) &&
          Math.round(at.y + at.height / 2) === Math.round(box.y),
        result: result.textContent,
        resultInCorner: Math.round(r.x + r.width) === Math.round(box.x + box.width - 10),
      };
      // START again plays from the top: the boxes clear and END goes
      root
        .querySelector(".rf-anim-start-btn")
        .dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      return {
        ...seen,
        replayed: document.getElementById("flow").animator.state,
        endGone: !root.querySelector(".rf-anim-end"),
      };
    });
    assert.deepEqual(failed, {
      end: "rf-chip-failed END",
      onTopEdge: true,
      result: "✕ 500",
      resultInCorner: true,
      replayed: "playing",
      endGone: true,
    });
  });

  it("cycles the speed with its chip, keeping the dot where it is", async () => {
    await open("animate=happy&speed=1&loop=infinite");
    await page.waitForTimeout(300);
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const chip = () => flow.shadowRoot.querySelector('[part~="animation-speed"]');
      const seen = [];
      for (let i = 0; i < 3; i++) {
        flow.pauseAnimation();
        const at = [flow.animator.index, flow.animator.elapsed];
        chip().dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
        await flow.updateComplete;
        seen.push({
          text: chip().textContent.trim(),
          speed: flow.animator.speed,
          same: flow.animator.index === at[0] && flow.animator.elapsed === at[1],
        });
        flow.playAnimation();
      }
      return seen;
    });
    assert.deepEqual(r, [
      { text: "1.5×", speed: 1.5, same: true },
      { text: "0.5×", speed: 0.5, same: true },
      { text: "1×", speed: 1, same: true },
    ]);
  });

  it("says only Simulated, under the first box, when the workflow has one path", async () => {
    await open("animate=tour&speed=10&loop=infinite");
    const state = () => {
      const root = document.getElementById("flow").shadowRoot;
      const box = root.querySelector(".rf-inputs rect").getBoundingClientRect();
      const label = root.querySelector('[part~="animation-label-title"]').getBoundingClientRect();
      return {
        label: root.querySelector('[part~="animation-label-title"]').firstChild.textContent,
        caption: !!root.querySelector('[part~="animation-label-descr"]'),
        start: !!root.querySelector(".rf-anim-start-btn"),
        boxX: root.querySelector(".rf-inputs rect").getBBox().x,
        // Left-aligned at the diagram's edge, or under the box at its right
        beside: label.right <= box.left && label.top >= box.top - 1,
        under: label.top >= box.bottom && Math.abs(label.right - box.right) < 3,
      };
    };
    const before = await page.evaluate(state);
    assert.ok(before.caption && before.start && before.beside && !before.under);
    await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      await flow.loadArazzo({
        arazzo: "1.0.1",
        info: { title: "line", version: "1" },
        sourceDescriptions: [{ name: "api", url: "./api.yaml", type: "openapi" }],
        workflows: [
          {
            workflowId: "line",
            inputs: { type: "object", properties: { id: { type: "string" } } },
            steps: [
              { stepId: "a", operationPath: "{$sourceDescriptions.api.url}#/paths/~1a/get" },
              { stepId: "b", operationPath: "{$sourceDescriptions.api.url}#/paths/~1b/get" },
            ],
          },
        ],
      });
      await flow.updateComplete;
      await flow.updateComplete;
    });
    const after = await page.evaluate(state);
    // START stays; the caption and the room kept beside the box go
    assert.deepEqual(
      { ...after, boxX: 0 },
      { label: "Simulated", caption: false, start: true, boxX: 0, beside: false, under: true },
    );
    assert.ok(after.boxX < before.boxX, "no gutter is kept for the label");
  });

  it("does nothing without animate", async () => {
    await open("speed=10&loop=infinite");
    const r = await page.evaluate(() => {
      const root = document.getElementById("flow").shadowRoot;
      return {
        layer: !!root.querySelector('[part~="animation-label"]'),
        marks: root.querySelectorAll(".rf-anim-running, .rf-anim-passed").length,
      };
    });
    assert.deepEqual(r, { layer: false, marks: 0 });
  });

  it("stops for a real run, and doesn't resume by itself", async () => {
    await open("animate=happy&speed=0.5&loop=infinite");
    await page.waitForTimeout(300);
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const root = flow.shadowRoot;
      root.querySelector('[part~="run-button"]').click();
      await new Promise((res) => setTimeout(res, 600));
      return {
        state: flow.animator.state,
        marks: root.querySelectorAll(".rf-anim-running, .rf-anim-passed, .rf-anim-failed").length,
        dot: root.querySelector(".rf-anim-dot")?.style.display !== "none",
        chips: root.querySelectorAll(".rf-anim-chips .rf-anim-chip").length,
        dimmed: !!root.querySelector(".rf-anim-on, .rf-anim-lit"),
        // START is back as it was before it played: it is how the animation is played again
        start: root.querySelector(".rf-anim-start-btn")?.textContent,
        startIdle: root.querySelector(".rf-anim-start-btn")?.classList.contains("rf-chip-idle"),
      };
    });
    assert.deepEqual(r, {
      state: "idle",
      marks: 0,
      dot: false,
      chips: 0,
      dimmed: false,
      start: "START",
      startIdle: true,
    });
    // Nor when the element leaves the screen and comes back (animate-start is "visible")
    const back = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      flow.style.marginTop = "3000px";
      await wait(300);
      const held = [...flow.animator.held];
      flow.style.marginTop = "";
      await wait(400);
      const state = flow.animator.state;
      // Play starts it again
      flow.playAnimation();
      await wait(100);
      return { held, state, played: flow.animator.state };
    });
    assert.deepEqual(back, { held: ["offscreen"], state: "idle", played: "playing" });
  });

  it("pauses when a step is selected, the pause chip resumes it, and it carries on when the view switches", async () => {
    await open("animate=happy&speed=1&loop=infinite");
    await page.waitForTimeout(300);
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const a = flow.animator;
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      flow.shadowRoot
        .querySelector('.rf-step[data-step-id="check"]')
        .dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      await flow.updateComplete;
      const at = a.index;
      await wait(800);
      const svg0 = flow.shadowRoot.querySelector("svg.rf-svg");
      const paused = a.state === "paused" && a.index === at;
      const fadedAndNeutral = {
        faded: svg0.classList.contains("rf-anim-paused"),
        dot: getComputedStyle(svg0.querySelector(".rf-anim-dot")).fillOpacity,
        chips: getComputedStyle(svg0.querySelector(".rf-anim-chips")).opacity,
        selected: getComputedStyle(svg0.querySelector('[data-step-id="check"] > rect')).stroke,
        text: getComputedStyle(flow).color,
      };
      // The pause chip now offers to go on: it clears the selection and plays
      const resume = flow.shadowRoot.querySelector('[part~="animation-pause"]');
      const resumeLabel = `${resume.dataset.icon}|${resume.getAttribute("aria-label")}`;
      resume.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      await flow.updateComplete;
      await wait(800);
      const resumed = a.state === "playing" && a.index !== at && !flow.selectedStepId;
      const svg = flow.shadowRoot.querySelector("svg.rf-svg");
      flow.view = "compact";
      await flow.updateComplete;
      const before = a.index;
      await wait(1000);
      const newSvg = flow.shadowRoot.querySelector("svg.rf-svg");
      return {
        paused,
        fadedAndNeutral,
        resumeLabel,
        resumed,
        redrawn: newSvg !== svg,
        dotInNewDiagram: !!newSvg.querySelector(".rf-anim-dot"),
        advanced: a.index !== before,
      };
    });
    const { fadedAndNeutral, resumeLabel, ...rest } = r;
    assert.equal(resumeLabel, "play|Resume animation");
    assert.equal(fadedAndNeutral.faded, true);
    assert.equal(fadedAndNeutral.dot, "0.4");
    assert.equal(fadedAndNeutral.chips, "0.4");
    // The selected box is outlined in the text color, not the running step's accent
    assert.equal(fadedAndNeutral.selected, fadedAndNeutral.text);
    assert.deepEqual(rest, {
      paused: true,
      resumed: true,
      redrawn: true,
      dotInNewDiagram: true,
      advanced: true,
    });
  });

  it("pauses and resumes with the pause chip, and a click on a box that selects nothing does neither", async () => {
    await open("animate=happy&speed=1&loop=infinite");
    await page.waitForTimeout(300);
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const click = (sel) =>
        flow.shadowRoot
          .querySelector(sel)
          .dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      const states = [];
      for (const sel of [".rf-outputs > rect", ".rf-anim-pause-btn", ".rf-anim-pause-btn"]) {
        click(sel);
        states.push(flow.animator.state);
      }
      return { states, selected: flow.selectedStepId };
    });
    assert.deepEqual(r, { states: ["playing", "paused", "playing"], selected: "" });
  });

  it("leaves a recorded run's marks alone", async () => {
    await open("arazzo=shop.arazzo.yaml&report=report.json&workflow=browse&animate=happy&speed=10");
    await page.waitForFunction(
      () => document.getElementById("flow").shadowRoot.querySelector(".rf-passed, .rf-failed"),
      null,
      { timeout: 10000 },
    );
    const runMarks = () =>
      page.evaluate(() =>
        [...document.getElementById("flow").shadowRoot.querySelectorAll(".rf-step")].map(
          (g) =>
            `${g.dataset.stepId}:${[...g.classList].filter((c) => /^rf-(passed|failed|skipped)$/.test(c))}`,
        ),
      );
    const before = await runMarks();
    const r = await page.evaluate(record, 8000);
    assert.equal(r.state, "ended");
    assert.deepEqual(await runMarks(), before);
  });

  it("replays a recorded run with animate=report, and says so when there is none", async () => {
    await open("arazzo=shop.arazzo.yaml&report=report.json&workflow=browse&animate=report&speed=2");
    await page.waitForFunction(
      () => document.getElementById("flow").shadowRoot.querySelector(".rf-passed, .rf-failed"),
      null,
      { timeout: 10000 },
    );
    const r = await page.evaluate(record, 8000);
    assert.deepEqual(r.seen, ["list", "read", "read ×2"]);
    assert.equal(r.state, "ended");
    const none = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      flow.workflowId = "audit";
      await flow.updateComplete;
      await flow.updateComplete;
      const root = flow.shadowRoot;
      return {
        note: root.querySelector('[part~="animation-label-descr"]')?.textContent,
        controls: root.querySelectorAll('[part~="animation-play"]').length,
        state: flow.animator.state,
      };
    });
    assert.deepEqual(none, { note: "No recorded run to play", controls: 0, state: "idle" });
  });

  it("moves no dot under reduced motion, but still marks the boxes", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    try {
      await open("animate=happy&speed=2");
      const r = await page.evaluate(async () => {
        const root = document.getElementById("flow").shadowRoot;
        let dotShown = false;
        let marked = false;
        const t0 = performance.now();
        while (performance.now() - t0 < 1500) {
          const dot = root.querySelector(".rf-anim-dot");
          if (dot && dot.style.display !== "none") dotShown = true;
          if (root.querySelector(".rf-anim-running, .rf-anim-passed")) marked = true;
          await new Promise((res) => requestAnimationFrame(res));
        }
        return { dotShown, marked };
      });
      assert.deepEqual(r, { dotShown: false, marked: true });
    } finally {
      await page.emulateMedia({ reducedMotion: "no-preference" });
    }
  });

  it("points to the playing step when it is out of sight, without scrolling", async () => {
    await open("animate=read:503&speed=0.5&loop=infinite", { height: 300 });
    const r = await page.evaluate(async () => {
      const root = document.getElementById("flow").shadowRoot;
      const pointer = root.querySelector('[part~="animation-pointer"]');
      const t0 = performance.now();
      while (performance.now() - t0 < 8000 && pointer.hidden) {
        await new Promise((res) => setTimeout(res, 50));
      }
      return { shown: !pointer.hidden, text: pointer.textContent, scrollY: window.scrollY };
    });
    assert.equal(r.shown, true);
    assert.match(r.text, /^↓ read · Scenario$/);
    assert.equal(r.scrollY, 0, "the page did not scroll");
    // Clicking it scrolls once to the step
    await page.evaluate(() =>
      document
        .getElementById("flow")
        .shadowRoot.querySelector('[part~="animation-pointer"]')
        .click(),
    );
    await page.waitForFunction(() => window.scrollY > 0, null, { timeout: 3000 });
  });

  it("carries the tour's caption on the edge pointer", async () => {
    await open("animate=tour&speed=0.5&loop=infinite", { height: 420 });
    const text = await page.evaluate(async () => {
      const pointer = document
        .getElementById("flow")
        .shadowRoot.querySelector('[part~="animation-pointer"]');
      const t0 = performance.now();
      while (performance.now() - t0 < 8000 && pointer.hidden) {
        await new Promise((res) => setTimeout(res, 50));
      }
      return pointer.hidden ? "" : pointer.textContent;
    });
    assert.match(text, /^↓ \S+ · (Happy path|Retry · recovers|Retry · gives up)$/);
  });

  it("pauses while off-screen", async () => {
    await open("animate=happy&speed=1&loop=infinite&above=3000", { height: 600 });
    const r = await page.evaluate(async () => {
      const a = document.getElementById("flow").animator;
      await new Promise((res) => setTimeout(res, 800));
      return { held: [...a.held], index: a.index };
    });
    assert.deepEqual(r.held, ["offscreen"]);
    assert.equal(r.index, 0);
  });

  it("takes removing animate and animate-loop as their defaults", async () => {
    await open("animate=happy&speed=10&loop=infinite");
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const frame = () => new Promise((res) => requestAnimationFrame(() => res()));
      // Lit sets a property to null when its attribute is removed
      flow.removeAttribute("animate-loop");
      await flow.updateComplete;
      await frame();
      const loop = flow.animator.loop;
      flow.removeAttribute("animate");
      await flow.updateComplete;
      await frame();
      return {
        loop,
        control: Boolean(flow.shadowRoot.querySelector('[part~="animation-label"]')),
        pointer: Boolean(flow.shadowRoot.querySelector('[part~="animation-pointer"]')),
      };
    });
    assert.equal(r.loop, 1);
    assert.equal(r.control, false);
    assert.equal(r.pointer, false);
  });

  it("raised no page errors", () => {
    assert.deepEqual(pageErrors, []);
  });
});
