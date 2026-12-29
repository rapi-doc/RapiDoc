/**
 * The playback engine of `<rapi-flow>`'s animation: plays an animation path (utils/flow-animation)
 * on the rendered diagram. A dot travels the diagram's lines, step boxes take the animation's own
 * classes (`rf-anim-running`, `rf-anim-passed`, `rf-anim-failed`) and a status chip (chip.js),
 * never the run-state classes of a live run or a report. The first box has START, which is the
 * play control (`.rf-anim-start-btn`), with the speed (`.rf-anim-speed-btn`) and, once it has
 * started, pause (`.rf-anim-pause-btn`) beside it: the element handles their clicks. Where a path
 * stops, the dot becomes END (`.rf-anim-end`). While it plays, the svg has `rf-anim-on`,
 * which dims the lines, and each line the dot has travelled has `rf-anim-lit`; while it is paused,
 * `rf-anim-paused`, which fades the dot and the chips. The caption names the variant playing (its
 * short label, the whole caption as its tooltip, a tour's position apart). It knows the
 * diagram's markup, nothing about workflows.
 *
 * One requestAnimationFrame loop drives it. Every position is read from the rendered diagram at the
 * frame it is drawn, so a redraw (a selected step, the other view, the shrink-to-fit scale) needs
 * nothing special: the dot and the box classes are put back on the new diagram.
 */

import { FAST, segmentMs, segmentsOf } from "../utils/flow-animation/timing.js";
import { effectsOf, lineKey } from "../utils/flow-animation/effects.js";
import { chipMarkup, controlsMarkup, startChip } from "../utils/flow-animation/chip.js";

// The speed segment's width, in characters: "1.5×"
const SPEED_CHARS = 4;
// The label and caption left of the first box: from the diagram's edge to a gap before the box,
// if at least INFO_MIN wide, and as far below the box as no line runs
const INFO_LEFT = 8;
const INFO_GAP = 12;
const INFO_MIN = 90;
const INFO_BELOW = 30;

const SVG_NS = "http://www.w3.org/2000/svg";

// How long the playing step must be out of sight before the edge pointer shows
const POINTER_DELAY = 500;

const ANIM_CLASSES = ["rf-anim-running", "rf-anim-passed", "rf-anim-failed"];

export class FlowAnimator {
  /**
   * @param {HTMLElement & { renderRoot: ShadowRoot }} host the `<rapi-flow>` element
   * @param {object} hooks
   * @param {(box: Element) => void} hooks.reveal the edge pointer was clicked: scroll to the box
   * @param {() => void} [hooks.onVisible] the element came on screen
   * @param {(move: object) => void} [hooks.onStep] a step's box is entered (a `step` move, with
   *   `variant`, the index of its variant)
   * @param {(variant: { index: number, count: number, label: string, caption: string }) => void}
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
    /** The variant playing (`{ index, count, label, caption }`), for the caption and the pointer */
    this.variant = null;
    this.loop = 1;
    this.speed = 1;
    /** START is the play control, with the speed and pause beside it (animate-controls) */
    this.controls = true;
    /** Where the diagram says it is simulated: "side" (with the caption), or "under" the first box */
    this.info = "side";
    /** START on the first box: idle (not set off), running, done */
    this.startPhase = "idle";
    /** How far START has filled with green, 0 to 1, while its segment plays */
    this.startFill = 0;
    /** END or GOTO: `{ box, chip }` once a path has stopped, until the boxes clear */
    this.end = null;
    /** What an end adds to the caption, until the boxes clear */
    this.note = "";
    /** Why playback is held although playing: "offscreen", "hidden" */
    this.held = new Set();
    this.marks = new Map();
    /** Each step's chip: `{ state, text }`, by step id */
    this.chips = new Map();
    /** The lines travelled so far in this pass or variant, by key: they are lit */
    this.lit = [];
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

  /** Holds playback for a reason (off-screen, tab hidden), or lets it go on. */
  hold(reason, on) {
    if (on) this.held.add(reason);
    else this.held.delete(reason);
    // The pointer is updated only while playing: a stale one would point the wrong way
    if (on) this.pointer(null);
    if (!on) this.schedule();
  }

  /** Puts the dot and the box classes back on a redrawn diagram. Call after each render. */
  sync() {
    // Without a path there is nothing to show; with one, START shows before it plays too
    if (!this.playable) return;
    // A new svg gets the marks in attach(); the same one may have lost them to the redraw
    const svg = this.svg;
    this.attach();
    if (svg === this.svg) this.applyMarks();
    if (this.state === "idle") return;
    // The caption's elements may be new too (the workflow picker moved)
    this.caption();
    if (this.state !== "playing" || this.held.size) this.drawCurrent();
  }

  // ---- internals ----

  setState(state) {
    if (this.state === state) return;
    this.state = state;
    this.applyMarks();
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

  /** Clears the boxes' marks, chips and lit lines, and the caption, for a new pass or variant. */
  clearMarks() {
    this.marks.clear();
    this.chips.clear();
    this.lit = [];
    this.startPhase = "idle";
    this.end = null;
    this.note = "";
    // One variant (not a tour): its label shows all along
    const only = this.path?.variants.length === 1 ? this.path.variants[0] : null;
    this.variant = only && { index: 0, count: 1, label: only.label, caption: only.caption };
    this.caption();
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

  /** The diagram's svg, with the animation's dot in it. */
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
    svg.append(this.dot);
    this.applyMarks();
  }

  clearLayer() {
    this.svg
      ?.querySelectorAll(
        ".rf-anim-dot, .rf-anim-chips, .rf-anim-start, .rf-anim-end-at, .rf-anim-info",
      )
      .forEach((n) => n.remove());
    this.svg?.classList.remove("rf-anim-on", "rf-anim-paused");
    this.svg?.querySelectorAll(".rf-anim-lit").forEach((n) => n.classList.remove("rf-anim-lit"));
    this.host.renderRoot
      ?.querySelectorAll(".rf-anim-running, .rf-anim-passed, .rf-anim-failed")
      .forEach((n) => n.classList.remove(...ANIM_CLASSES));
    this.svg = null;
    this.chips.clear();
    this.lit = [];
    this.startPhase = "idle";
    this.end = null;
    this.note = "";
    this.variant = null;
    this.caption();
    this.pointer(null);
  }

  box(stepId) {
    if (!this.svg) return null;
    return stepId === "outputs" || stepId === "inputs"
      ? this.svg.querySelector(`.rf-io.rf-${stepId}`)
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
      const io = ["inputs", "outputs"].find((key) => n.classList.contains(`rf-${key}`));
      const id = n.getAttribute("data-step-id") || io || "";
      const mark = this.marks.get(id);
      for (const c of ANIM_CLASSES) n.classList.toggle(c, c === `rf-anim-${mark}`);
    });
    // Lines are dimmed once it has started, and lit as the dot travels them
    this.svg.classList.toggle("rf-anim-on", this.state !== "idle");
    this.svg.classList.toggle("rf-anim-paused", this.state === "paused");
    const lit = new Set(this.lit.map((key) => this.lineOf(key)));
    this.svg.querySelectorAll(".rf-seq, .rf-goto").forEach((p) => {
      p.classList.toggle("rf-anim-lit", lit.has(p));
    });
    // The chips, in one group under the dot
    this.svg.querySelector(".rf-anim-chips")?.remove();
    const group = document.createElementNS(SVG_NS, "g");
    group.setAttribute("class", "rf-anim-chips");
    group.setAttribute("aria-hidden", "true");
    let markup = "";
    const corner = (stepId) => {
      const r = this.boxRect(stepId);
      return r && { x: r.x, y: r.y, w: r.width };
    };
    for (const [stepId, { state, text }] of this.chips) {
      const box = corner(stepId);
      if (box) markup += chipMarkup(box, state, text);
    }
    group.innerHTML = markup;
    if (this.dot) this.dot.before(group);
    else this.svg.append(group);
    this.drawStart(corner("inputs"));
    this.drawEnd(this.end && corner(this.end.box));
  }

  /**
   * END (or GOTO), which the dot becomes where a path stops: centred on the top edge of the box, where the
   * dot rested. Drawn once per end, so it appears once (it pops in).
   */
  drawEnd(box) {
    let group = this.svg.querySelector(".rf-anim-end-at");
    if (!box) return group?.remove();
    const { state, text } = this.end.chip;
    const key = JSON.stringify([box, state, text]);
    if (group?.dataset.key === key) return;
    if (!group) {
      group = document.createElementNS(SVG_NS, "g");
      group.setAttribute("class", "rf-anim-end-at");
      group.setAttribute("aria-hidden", "true");
      this.svg.append(group);
    }
    group.dataset.key = key;
    group.innerHTML = chipMarkup(box, state, text, {
      at: { x: box.x + box.w / 2, y: box.y },
      cls: "rf-anim-end",
    });
  }

  /**
   * What is playing, left of the first box, where only goto and retry lines between steps run:
   * the Simulated label over the caption, as HTML in the svg so it wraps and scales with it.
   * Made once per svg; `caption()` fills it. With `info` "under" (the element sets it for a
   * workflow with one path, where there is nothing to tell apart) only the label is written,
   * under the box at its right, in the gap before the first step: no room is kept beside the box.
   */
  drawInfo() {
    const old = this.svg.querySelector(".rf-anim-info");
    const r = this.boxRect("inputs");
    const side = this.info === "side";
    // Beside the box when the gutter has room, else (and for one path) under its right half
    const at =
      r &&
      (side && r.x >= INFO_MIN + INFO_LEFT + INFO_GAP
        ? { x: INFO_LEFT, y: r.y, w: r.x - INFO_LEFT - INFO_GAP, h: r.height + INFO_BELOW }
        : { x: r.x + r.width / 2 + 8, y: r.y + r.height + 5, w: r.width / 2 - 8, h: 22, under: 1 });
    const key = JSON.stringify(at);
    if (!at) return old?.remove();
    if (old?.dataset.key === key) return;
    old?.remove();
    const info = document.createElementNS(SVG_NS, "foreignObject");
    info.setAttribute("class", "rf-anim-info");
    info.dataset.key = key;
    info.setAttribute("x", at.x);
    info.setAttribute("y", at.y);
    info.setAttribute("width", at.w);
    info.setAttribute("height", at.h);
    const caption = at.under
      ? ""
      : `<span class="flow-anim-caption" part="animation-label-descr" aria-live="off"><span class="flow-anim-text"></span></span>`;
    info.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" class="flow-anim${at.under ? " flow-anim-under" : ""}" part="animation-label"><span class="flow-anim-head"><span class="flow-anim-label" part="animation-label-title" title="Simulated from the workflow's rules: no requests are sent">Simulated<span class="flow-sr">: no requests are sent</span></span>${at.under ? "" : `<span class="flow-anim-count" part="animation-label-count"></span>`}</span>${caption}</div>`;
    this.svg.append(info);
    this.caption();
  }

  /**
   * START on the first box, and with `controls` the speed beside it and, once it has started,
   * pause: the segments of one pill, buttons the element listens to. From the left: pause, speed,
   * START, so pause comes and goes without moving the others. Their group is redrawn only when it changes, and a focused
   * one keeps the focus.
   */
  drawStart(box) {
    this.drawInfo();
    let group = this.svg.querySelector(".rf-anim-start");
    if (!box) return group?.remove();
    const start = startChip(this.startPhase, this.controls);
    const speed = `${this.speed}×`;
    // Pause shows once there is something to pause or go on with
    const pausable = this.state === "playing" || this.state === "paused";
    const key = JSON.stringify([box, start, this.controls, speed, this.state]);
    if (group?.dataset.key === key) return;
    const button = (part, label) =>
      `part="animation-${part}" role="button" tabindex="0" aria-label="${label}"`;
    const markup = this.controls
      ? controlsMarkup(box, [
          ...(pausable
            ? [
                {
                  state: "idle",
                  icon: this.state === "playing" ? "pause" : "play",
                  chars: 2,
                  name: "pause",
                  cls: "rf-anim-btn rf-anim-pause-btn",
                  attrs: button(
                    "pause",
                    this.state === "playing" ? "Pause animation" : "Resume animation",
                  ),
                },
              ]
            : []),
          {
            state: "idle",
            text: speed,
            // A speed of the page's own (animate-speed="1.25") is longer
            chars: Math.max(SPEED_CHARS, speed.length),
            name: "speed",
            cls: "rf-anim-btn rf-anim-speed-btn",
            attrs: button("speed", `Speed ${speed}, change`),
          },
          {
            state: start.state,
            text: start.text,
            letters: true,
            sweep: `${this.host.idPrefix || "rf"}-start-fill`,
            name: "start",
            cls: "rf-anim-btn rf-anim-start-btn",
            attrs: button("play", "Play animation from the start"),
          },
        ])
      : chipMarkup(box, start.state, start.text, { spin: false });
    // The focused control, by its name: pause comes and goes, so not by its place
    const active = this.host.renderRoot.activeElement;
    const focused = active?.parentNode === group ? active.dataset.control : "";
    if (!group) {
      group = document.createElementNS(SVG_NS, "g");
      group.setAttribute("class", "rf-anim-start");
      if (this.dot) this.dot.before(group);
      else this.svg.append(group);
    }
    group.dataset.key = key;
    group.innerHTML = markup;
    this.fillStart(this.startPhase === "running" ? this.startFill : 0);
    if (focused)
      (group.querySelector(`[data-control="${focused}"]`) || group.firstElementChild)?.focus();
  }

  /**
   * Fills START with green from the left, `t` of the way (0 to 1), and turns its letters green as
   * the fill reaches them: by how far the start segment has played, so it follows the speed and
   * holds while paused.
   */
  fillStart(t) {
    this.startFill = t;
    // With reduced motion it does not sweep: empty, then full
    if (this.reduced) t = t < 1 ? 0 : 1;
    const fill = this.svg?.querySelector(".rf-anim-start-btn .rf-anim-seg-fill");
    fill?.setAttribute("width", String(Math.round(t * fill.dataset.full * 100) / 100));
    const letters = this.svg?.querySelectorAll(".rf-anim-start-btn tspan") || [];
    const lit = Math.ceil(t * letters.length);
    letters.forEach((letter, i) => letter.classList.toggle("rf-on", i < lit));
  }

  /** A line by its key: the next-step arrow below a box, or a step's n-th action line. */
  lineOf(key) {
    if (!this.svg) return null;
    return this.svg.querySelector(`path[data-line="${CSS.escape(key)}"]`);
  }

  get reduced() {
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }

  begin(seg) {
    seg.started = true;
    const line = seg.kind === "line" ? this.lineOf(lineKey(seg)) : null;
    seg.duration = segmentMs(seg, line?.getTotalLength());
    // What the segment does is said once, for this engine and the animated SVG (effects.js)
    seg.fx = effectsOf(seg, this.segments, Boolean(this.box("outputs")));
    this.apply(seg.fx.begin);
    if (seg.kind === "step") this.hooks.onStep?.(seg);
  }

  finish(seg) {
    this.apply(seg.fx.finish);
  }

  /** Applies an effect of effects.js to the diagram. */
  apply(effect) {
    if (effect.clear) this.clearMarks();
    if (effect.variant) {
      // Kept for the edge pointer too: the caption is off-screen exactly when the pointer shows
      this.variant = effect.variant;
      this.hooks.onVariant?.({ ...this.variant });
    }
    if (effect.start) {
      this.startPhase = effect.start;
      if (effect.start === "running") this.startFill = 0;
    }
    if (effect.mark) this.marks.set(...effect.mark);
    if (effect.chip) this.chips.set(effect.chip.key, effect.chip);
    if (effect.lit) this.lit.push(effect.lit);
    if (effect.end) this.end = effect.end;
    if (effect.note) this.note = effect.note;
    this.caption();
    this.applyMarks();
  }

  /** Draws the segment being played where it is now (after a redraw while paused). */
  drawCurrent() {
    const seg = this.segments[this.index];
    if (seg?.started) this.draw(seg, Math.min(1, this.elapsed / seg.duration));
  }

  draw(seg, t) {
    if (seg.kind === "start") this.fillStart(t);
    if (!this.dot) return;
    const { dot } = seg.fx;
    let point = null;
    if (dot?.line) {
      const path = this.lineOf(dot.line);
      if (path) point = path.getPointAtLength(t * path.getTotalLength());
    } else if (dot && !dot.hidden) {
      // The middle of the box's top or bottom edge
      const r = this.boxRect(dot.box);
      if (r) point = { x: r.x + r.width / 2, y: r.y + (dot.edge === "bottom" ? r.height : 0) };
    }
    const show = point && !this.reduced;
    this.dot.style.display = show ? "" : "none";
    if (show) {
      this.dot.setAttribute("cx", String(point.x));
      this.dot.setAttribute("cy", String(point.y));
    }
  }

  /** The step the reader should be able to see: the one playing, or the one the dot goes to. */
  focusStep() {
    const seg = this.segments[this.index];
    if (!seg || seg.kind === "variant" || seg.kind === "start") return "";
    if (seg.kind === "step") return seg.stepId;
    if (seg.kind === "line") return seg.to;
    return this.end?.box || "";
  }

  /**
   * The caption: the variant's label, its whole caption (and an end's note) as the tooltip, and a
   * tour's position ("2/5") beside the Simulated label.
   */
  caption() {
    const { variant, note } = this;
    const root = this.host.renderRoot;
    const el = root?.querySelector(".flow-anim-caption");
    if (!el) return;
    // An end's note is shown for two seconds only, so it is in the tooltip and not in the text,
    // which would grow and shrink with it
    el.querySelector(".flow-anim-text").textContent = variant?.label || "";
    // A tour's position is beside the label, over the caption
    root.querySelector(".flow-anim-count").textContent =
      variant?.count > 1 ? `${variant.index + 1}/${variant.count}` : "";
    el.title = [variant?.caption, note].filter(Boolean).join(" · ");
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
    el.textContent = `${arrow} ${name}${this.variant ? ` · ${this.variant.label}` : ""}`;
    el.title = el.textContent;
    el.setAttribute("aria-label", `Show the playing step: ${name}`);
    el.onclick = () => this.hooks.reveal(box);
    el.hidden = false;
  }
}
