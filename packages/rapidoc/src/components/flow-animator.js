/**
 * The playback engine of `<rapi-flow>`'s animation: plays an animation path (utils/flow-animation)
 * on the rendered diagram. A dot travels the diagram's lines and step boxes take the animation's
 * own classes (`rf-anim-running`, `rf-anim-passed`, `rf-anim-failed`), never the run-state classes
 * of a live run or a report. It knows the diagram's markup, nothing about workflows.
 *
 * One requestAnimationFrame loop drives it. Every position is read from the rendered diagram at the
 * frame it is drawn, so a redraw (a selected step, the other view, the shrink-to-fit scale) needs
 * nothing special: the dot and the box classes are put back on the new diagram.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

// Timing at speed 1, in ms: starting values, tuned by eye
const STEP_MS = 700;
const LINE_MS_PER_100PX = 400;
const MIN_LINE_MS = 250;
const END_MS = 1200;
// The pause before each variant of a tour, with the boxes cleared and its caption shown
const VARIANT_MS = 700;
// Retries after the first that ran out, and their lines, play this many times faster
const FAST = 6;
// How long the playing step must be out of sight before the edge pointer shows
const POINTER_DELAY = 500;

const ANIM_CLASSES = ["rf-anim-running", "rf-anim-passed", "rf-anim-failed"];

/**
 * The segments one pass plays: each variant's moves in turn, a tour's variants each led by a
 * `variant` segment.
 */
function segmentsOf(path) {
  const variants = path?.variants || [];
  return variants.flatMap(({ caption, moves }, index) => {
    const lead =
      variants.length > 1 ? [{ kind: "variant", index, count: variants.length, caption }] : [];
    return lead.concat(
      moves.map((m, i) => {
        // A retry after the first, and the line into it, are played fast
        const next = moves[i + 1];
        const fast = m.kind === "step" ? m.retry > 1 : m.kind === "line" && next?.retry > 1;
        return { ...m, fast, variant: index };
      }),
    );
  });
}

export class FlowAnimator {
  /**
   * @param {HTMLElement & { renderRoot: ShadowRoot }} host the `<rapi-flow>` element
   * @param {object} hooks
   * @param {() => void} hooks.onChange the state changed (to redraw the controls)
   * @param {(box: Element) => void} hooks.reveal the edge pointer was clicked: scroll to the box
   * @param {() => void} [hooks.onVisible] the element came on screen
   * @param {(move: object) => void} [hooks.onStep] a step's box is entered (a `step` move, with
   *   `variant`, the index of its variant)
   * @param {(variant: { index: number, count: number, caption: string }) => void}
   *   [hooks.onVariant] a variant of a tour starts
   * @param {(loops: number) => void} [hooks.onEnd] the last loop finished
   */
  constructor(host, hooks) {
    this.host = host;
    this.hooks = hooks;
    /** idle (not started), playing, paused, ended */
    this.state = "idle";
    this.path = null;
    this.segments = [];
    this.loop = 1;
    this.speed = 1;
    /** Why playback is held although playing: "offscreen", "hidden", "selection" */
    this.held = new Set();
    this.marks = new Map();
    this.frame = 0;
    this.svg = null;
    this.outOfSightSince = 0;
    this.visibilityChange = () => this.hold("hidden", document.hidden);
  }

  /** Watches whether the element is on screen and the tab visible. */
  connect() {
    document.addEventListener("visibilitychange", this.visibilityChange);
    if (typeof IntersectionObserver === "undefined") return;
    this.observer = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      this.hold("offscreen", !visible);
      if (visible) this.hooks.onVisible?.();
    });
    this.observer.observe(this.host);
  }

  disconnect() {
    document.removeEventListener("visibilitychange", this.visibilityChange);
    this.observer?.disconnect();
    this.observer = null;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** A new path (null: none). Clears the layer; the caller starts playback. */
  setPath(path) {
    this.stop();
    this.path = path;
    this.segments = segmentsOf(path);
  }

  get playable() {
    return this.segments.length > 0;
  }

  /** Starts, or resumes after a pause. */
  play() {
    if (!this.playable) return;
    if (this.state === "ended" || this.state === "idle") this.reset();
    this.setState("playing");
    this.schedule();
  }

  pause() {
    if (this.state !== "playing") return;
    this.setState("paused");
    this.pointer(null);
  }

  /** Plays from the first move. */
  restart() {
    this.reset();
    this.play();
  }

  /** Stops and clears the animation's layer. */
  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.marks.clear();
    this.index = 0;
    this.elapsed = 0;
    this.loopsDone = 0;
    for (const seg of this.segments) seg.started = false;
    this.clearLayer();
    this.setState("idle");
  }

  /** Holds playback for a reason (off-screen, tab hidden, a step selected), or lets it go on. */
  hold(reason, on) {
    if (on) this.held.add(reason);
    else this.held.delete(reason);
    // The pointer is updated only while playing: a stale one would point the wrong way
    if (on) this.pointer(null);
    if (!on) this.schedule();
  }

  /** Puts the dot and the box classes back on a redrawn diagram. Call after each render. */
  sync() {
    if (this.state === "idle") return;
    this.attach();
    this.applyMarks();
    if (this.state !== "playing" || this.held.size) this.drawCurrent();
  }

  // ---- internals ----

  setState(state) {
    if (this.state === state) return;
    this.state = state;
    this.hooks.onChange();
  }

  reset() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.index = 0;
    this.elapsed = 0;
    this.loopsDone = 0;
    for (const seg of this.segments) seg.started = false;
    this.clearMarks();
  }

  /** Clears the boxes' marks, the badge and the caption, for a new pass or variant. */
  clearMarks() {
    this.marks.clear();
    this.badge = "";
    this.caption("");
    this.applyMarks();
  }

  schedule() {
    if (this.frame || this.state !== "playing" || this.held.size) return;
    this.last = 0;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  tick(now) {
    this.frame = 0;
    if (this.state !== "playing" || this.held.size) return;
    // Real time drives it, so slow frames don't slow it down; a long gap (a frozen page) is cut
    const dt = this.last ? Math.min(now - this.last, 1000) : 0;
    this.last = now;
    this.attach();
    let seg = this.segments[this.index];
    if (!seg.started) this.begin(seg);
    this.elapsed += dt * this.speed * (seg.fast ? FAST : 1);
    const t = Math.min(1, this.elapsed / seg.duration);
    this.draw(seg, t);
    if (t >= 1) {
      this.finish(seg);
      seg.started = false;
      this.elapsed = 0;
      this.index++;
      if (this.index >= this.segments.length) {
        this.loopsDone++;
        if (this.loop !== Infinity && this.loopsDone >= this.loop) {
          this.setState("ended");
          this.pointer(null);
          this.hooks.onEnd?.(this.loopsDone);
          return;
        }
        this.index = 0;
        this.clearMarks();
      }
    }
    this.pointer(this.focusStep(), now);
    this.frame = requestAnimationFrame((t2) => this.tick(t2));
  }

  /** The diagram's svg, with the animation's dot and badge in it. */
  attach() {
    const svg = this.host.renderRoot?.querySelector(".flow-diagram svg.rf-svg");
    if (!svg || svg === this.svg) return;
    this.svg = svg;
    this.dot = document.createElementNS(SVG_NS, "circle");
    this.dot.setAttribute("class", "rf-anim-dot");
    this.dot.setAttribute("part", "animation-dot");
    this.dot.setAttribute("r", "6");
    this.dot.setAttribute("aria-hidden", "true");
    this.dot.style.display = "none";
    this.badgeEl = document.createElementNS(SVG_NS, "text");
    this.badgeEl.setAttribute("class", "rf-anim-badge");
    this.badgeEl.setAttribute("aria-hidden", "true");
    svg.append(this.dot, this.badgeEl);
    this.applyMarks();
  }

  clearLayer() {
    this.svg?.querySelectorAll(".rf-anim-dot, .rf-anim-badge").forEach((n) => n.remove());
    this.host.renderRoot
      ?.querySelectorAll(".rf-anim-running, .rf-anim-passed, .rf-anim-failed")
      .forEach((n) => n.classList.remove(...ANIM_CLASSES));
    this.svg = null;
    this.badge = "";
    this.caption("");
    this.pointer(null);
  }

  box(stepId) {
    if (!this.svg) return null;
    return stepId === "outputs"
      ? this.svg.querySelector(".rf-io.rf-outputs")
      : this.svg.querySelector(`.rf-step[data-step-id="${CSS.escape(stepId)}"]`);
  }

  /** The step's box in the svg's own units: `{ x, y, width, height }`. */
  boxRect(stepId) {
    const rect = this.box(stepId)?.querySelector("rect");
    return rect ? rect.getBBox() : null;
  }

  applyMarks() {
    if (!this.svg) return;
    this.svg.querySelectorAll(".rf-node").forEach((n) => {
      const id =
        n.getAttribute("data-step-id") || (n.classList.contains("rf-outputs") ? "outputs" : "");
      const mark = this.marks.get(id);
      for (const c of ANIM_CLASSES) n.classList.toggle(c, c === `rf-anim-${mark}`);
    });
  }

  mark(stepId, state) {
    this.marks.set(stepId, state);
    this.applyMarks();
  }

  /** The line a move travels: the next-step arrow below the box, or the step's n-th action line. */
  lineOf(seg) {
    if (!this.svg) return null;
    if (seg.line === "seq") {
      const from = this.boxRect(seg.from);
      if (!from) return null;
      const bottom = from.y + from.height;
      return [...this.svg.querySelectorAll(".rf-seq")].find(
        (p) => Math.abs(p.getPointAtLength(0).y - bottom) < 3,
      );
    }
    return this.svg.querySelectorAll(`.rf-goto[data-from-step="${CSS.escape(seg.from)}"]`)[
      seg.line
    ];
  }

  get reduced() {
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }

  begin(seg) {
    seg.started = true;
    if (seg.kind === "variant") {
      seg.duration = VARIANT_MS;
      this.clearMarks();
      this.caption(`${seg.index + 1}/${seg.count} ${seg.caption}`);
      this.hooks.onVariant?.({ index: seg.index, count: seg.count, caption: seg.caption });
    } else if (seg.kind === "step") {
      seg.duration = STEP_MS;
      this.badge = seg.attempt > 1 ? `×${seg.attempt}` : "";
      this.mark(seg.stepId, "running");
      this.hooks.onStep?.(seg);
    } else if (seg.kind === "line") {
      const path = this.lineOf(seg);
      const length = path ? path.getTotalLength() : 0;
      seg.duration = Math.max(MIN_LINE_MS, (length / 100) * LINE_MS_PER_100PX);
    } else {
      seg.duration = END_MS;
      if (seg.outcome === "passed") this.mark("outputs", "passed");
      const note = seg.loopsBackTo
        ? `Loops back to ${seg.loopsBackTo}`
        : seg.workflow
          ? `Goes on in workflow ${seg.workflow}`
          : "";
      if (note) {
        // A tour keeps its variant's caption in front
        const v = this.segments.find((x) => x.kind === "variant" && x.index === seg.variant);
        this.caption(v ? `${v.index + 1}/${v.count} ${v.caption} · ${note}` : note);
      }
    }
  }

  finish(seg) {
    if (seg.kind === "step") this.mark(seg.stepId, seg.outcome);
  }

  /** Draws the segment being played where it is now (after a redraw while paused). */
  drawCurrent() {
    const seg = this.segments[this.index];
    if (seg?.started) this.draw(seg, Math.min(1, this.elapsed / seg.duration));
  }

  draw(seg, t) {
    if (!this.dot) return;
    let point = null;
    let opacity = 1;
    if (seg.kind === "variant") {
      this.drawBadge(null);
    } else if (seg.kind === "step") {
      const r = this.boxRect(seg.stepId);
      if (r) point = { x: r.x + r.width / 2, y: r.y };
      this.drawBadge(r);
    } else if (seg.kind === "line") {
      const path = this.lineOf(seg);
      if (path) point = path.getPointAtLength(t * path.getTotalLength());
      this.drawBadge(null);
    } else {
      const r = this.boxRect(seg.outcome === "passed" ? "outputs" : this.lastStep(seg));
      if (r) point = { x: r.x + r.width / 2, y: r.y };
      if (seg.outcome === "failed") opacity = 1 - t;
    }
    const show = point && !this.reduced;
    this.dot.style.display = show ? "" : "none";
    if (show) {
      this.dot.setAttribute("cx", String(point.x));
      this.dot.setAttribute("cy", String(point.y));
      this.dot.style.opacity = String(opacity);
    }
  }

  drawBadge(rect) {
    const el = this.badgeEl;
    if (!el) return;
    el.textContent = rect ? this.badge : "";
    if (rect && this.badge) {
      // Above the box's top-right corner, clear of the text inside
      el.setAttribute("x", String(rect.x + rect.width));
      el.setAttribute("y", String(rect.y - 5));
    }
  }

  lastStep(seg) {
    const i = this.segments.indexOf(seg);
    for (let j = i; j >= 0; j--)
      if (this.segments[j].kind === "step") return this.segments[j].stepId;
    return "";
  }

  /** The step the reader should be able to see: the one playing, or the one the dot goes to. */
  focusStep() {
    const seg = this.segments[this.index];
    if (!seg || seg.kind === "variant") return "";
    if (seg.kind === "step") return seg.stepId;
    if (seg.kind === "line") return seg.to;
    return seg.outcome === "passed" ? "outputs" : this.lastStep(seg);
  }

  caption(text) {
    const el = this.host.renderRoot?.querySelector(".flow-anim-caption");
    if (el) el.textContent = text;
  }

  /**
   * The edge pointer: shown when the playing step has been out of sight for a moment while part of
   * the diagram is on screen, at the edge of the diagram's visible part, pointing to the step.
   */
  pointer(stepId, now = 0) {
    const el = this.host.renderRoot?.querySelector(".flow-anim-pointer");
    if (!el) return;
    const box = stepId && this.box(stepId);
    const diagram = this.host.renderRoot.querySelector(".flow-diagram");
    let where = "";
    if (box && diagram) {
      const b = box.getBoundingClientRect();
      const d = diagram.getBoundingClientRect();
      const top = Math.max(d.top, 0);
      const bottom = Math.min(d.bottom, window.innerHeight);
      const left = Math.max(d.left, 0);
      const right = Math.min(d.right, window.innerWidth);
      if (bottom > top && right > left) {
        if (b.bottom < top) where = "up";
        else if (b.top > bottom) where = "down";
        else if (b.right < left) where = "left";
        else if (b.left > right) where = "right";
        if (where) {
          el.style.top = `${where === "up" ? top + 8 : where === "down" ? bottom - 40 : (top + bottom) / 2 - 16}px`;
          el.style.left = `${where === "left" ? left + 8 : where === "right" ? right - 8 : (left + right) / 2}px`;
          el.dataset.edge = where;
        }
      }
    }
    if (!where) {
      this.outOfSightSince = 0;
      el.hidden = true;
      return;
    }
    if (!this.outOfSightSince) this.outOfSightSince = now;
    if (now - this.outOfSightSince < POINTER_DELAY) return;
    const arrow = { up: "↑", down: "↓", left: "←", right: "→" }[where];
    const name = stepId === "outputs" ? "outputs" : stepId;
    el.textContent = `${arrow} ${name}`;
    el.setAttribute("aria-label", `Show the playing step: ${name}`);
    el.onclick = () => this.hooks.reveal(box);
    el.hidden = false;
  }
}
