import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createTestServer, launchTestBrowser } from "../helpers/test-harness.js";

// <rapi-flow animate>: the animation plays the walker's path on the diagram, on its own layer.
// Fixtures: tests/fixtures/flow/animate.arazzo.yaml (list → read, which retries on 503 → check),
// page tests/fixtures/html/flow-animate.html (attributes from the query string).

/**
 * Runs in the page: the steps marked running, in order (with the retry badge), until the
 * animation ends or `ms` passes, then the boxes' final marks.
 */
async function record(ms) {
  const flow = document.getElementById("flow");
  const root = flow.shadowRoot;
  const seen = [];
  const t0 = performance.now();
  await new Promise((done) => {
    const tick = () => {
      const run = root.querySelector(".rf-anim-running");
      const badge = root.querySelector(".rf-anim-badge")?.textContent || "";
      if (run) {
        const s = run.dataset.stepId + (badge ? ` ${badge}` : "");
        if (seen.at(-1) !== s) seen.push(s);
      }
      if (flow.animator.state === "ended" || performance.now() - t0 > ms) done();
      else requestAnimationFrame(tick);
    };
    tick();
  });
  const marked = (cls) =>
    [...root.querySelectorAll(`.${cls}`)].map((n) => n.dataset.stepId || "outputs");
  return {
    seen,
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
  });

  it("fails the step once its retries run out", async () => {
    await open("animate=read:503&speed=2");
    const r = await page.evaluate(record, 8000);
    assert.deepEqual(r.seen, ["list", "read", "read ×2", "read ×3", "read ×4"]);
    assert.deepEqual(r.failed, ["read"]);
    assert.ok(!r.passed.includes("outputs"));
  });

  it("tours each branch once with captions, and fires animate-variant, animate-step, animate-end", async () => {
    await open("animate=tour&speed=10&start=manual");
    const r = await page.evaluate(async () => {
      const flow = document.getElementById("flow");
      const events = [];
      const captions = new Set();
      for (const name of ["animate-variant", "animate-step", "animate-end"]) {
        flow.addEventListener(name, (e) => events.push([name, e.detail]));
      }
      const caption = flow.shadowRoot.querySelector('[part~="animation-caption"]');
      flow.play();
      while (flow.animator.state !== "ended") {
        if (caption.textContent) captions.add(caption.textContent);
        await new Promise((res) => requestAnimationFrame(res));
      }
      return { events, captions: [...captions] };
    });
    const variants = r.events.filter(([n]) => n === "animate-variant").map(([, d]) => d);
    assert.deepEqual(variants, [
      { index: 0, count: 3, caption: "Default path" },
      { index: 1, count: 3, caption: "read: status 503 → retry 3×, then succeeds" },
      { index: 2, count: 3, caption: "read: status 503 → retry 3×, until retries run out" },
    ]);
    assert.deepEqual(r.captions, [
      "1/3 Default path",
      "2/3 read: status 503 → retry 3×, then succeeds",
      "3/3 read: status 503 → retry 3×, until retries run out",
    ]);
    const steps = r.events
      .filter(([n]) => n === "animate-step")
      .map(([, d]) => `${d.variant} ${d.stepId}#${d.attempt} ${d.outcome}`);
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
    assert.deepEqual(r.events.at(-1), ["animate-end", { loops: 1 }]);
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
      flow.play();
      await new Promise((r) => setTimeout(r, 300));
      flow.pause();
      const at = flow.animator.index;
      await new Promise((r) => setTimeout(r, 800));
      return { state: flow.animator.state, same: flow.animator.index === at };
    });
    assert.deepEqual(held, { state: "paused", same: true });
  });

  it("shows the control, and none with animate-controls=false", async () => {
    await open("animate=happy&start=manual");
    const labels = () =>
      page.evaluate(() =>
        [
          ...document
            .getElementById("flow")
            .shadowRoot.querySelectorAll('[part~="animation"] button:not([hidden])'),
        ].map((b) => b.getAttribute("aria-label")),
      );
    assert.deepEqual(await labels(), ["Play animation", "Replay"]);
    await open("animate=happy&start=manual&controls=false");
    assert.deepEqual(await labels(), []);
    const label = await page.evaluate(
      () =>
        document.getElementById("flow").shadowRoot.querySelector('[part~="animation-label"]')
          ?.textContent,
    );
    assert.equal(label, "Simulated");
  });

  it("does nothing without animate", async () => {
    await open("speed=10&loop=infinite");
    const r = await page.evaluate(() => {
      const root = document.getElementById("flow").shadowRoot;
      return {
        layer: !!root.querySelector('[part~="animation"]'),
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
        dot: !!root.querySelector(".rf-anim-dot"),
      };
    });
    assert.deepEqual(r, { state: "idle", marks: 0, dot: false });
  });

  it("holds while a step is selected, and carries on when the view switches", async () => {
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
      const heldWhileSelected = a.index === at;
      flow.selectedStepId = "";
      await flow.updateComplete;
      await wait(800);
      const resumed = a.index !== at;
      const svg = flow.shadowRoot.querySelector("svg.rf-svg");
      flow.view = "compact";
      await flow.updateComplete;
      const before = a.index;
      await wait(1000);
      const newSvg = flow.shadowRoot.querySelector("svg.rf-svg");
      return {
        heldWhileSelected,
        resumed,
        redrawn: newSvg !== svg,
        dotInNewDiagram: !!newSvg.querySelector(".rf-anim-dot"),
        advanced: a.index !== before,
      };
    });
    assert.deepEqual(r, {
      heldWhileSelected: true,
      resumed: true,
      redrawn: true,
      dotInNewDiagram: true,
      advanced: true,
    });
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
        note: root.querySelector('[part~="animation-caption"]')?.textContent,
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
    await open("animate=read:503&speed=0.5&loop=infinite", { height: 420 });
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
    assert.match(r.text, /^↓ read$/);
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
    assert.match(text, /^↓ \S+ · \d+\/\d+ \S/);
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

  it("raised no page errors", () => {
    assert.deepEqual(pageErrors, []);
  });
});
