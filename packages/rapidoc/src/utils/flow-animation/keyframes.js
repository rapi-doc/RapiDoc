/**
 * An animation path as CSS keyframes in a diagram's SVG: what renderFlowDiagram's `animate` option
 * adds, so a diagram animates on its own (in an <img>, a README) with no script. It plays what the
 * playback engine of `<rapi-flow>` plays, at the same pace (timing.js), looping: a dot travels the
 * lines, a ring on each box shows it running, passed or failed, a status chip (chip.js) shows
 * RUN and then the result, START on the first box, the dot becomes END where the path stops, lines are
 * dimmed until the dot has travelled them, and a line under the
 * diagram shows a tour's captions. With prefers-reduced-motion, nothing moves and the diagram
 * shows as it is.
 *
 * Positions come from the diagram's geometry, which renderFlowDiagram passes in: every line is
 * made of straight segments, so its length is known without a browser.
 */
import { FAST, segmentMs, segmentsOf } from "./timing.js";
import { effectsOf } from "./effects.js";
import { CHIP_CSS, chipMarkup, startChip } from "./chip.js";

const CAPTION_H = 30;
const COLORS = { running: "var(--primary)", passed: "var(--green)", failed: "var(--destructive)" };

const fmt = (n) => String(Math.round(n * 100) / 100);
const esc = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

/** CSS as the text of a `<style>` in an SVG: a step id in a selector may hold `&` or `<`. */
const cssText = (css) => css.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function lengthOf(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++)
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}

/**
 * @param {object} path from buildAnimationPath
 * @param {object} geo the diagram's geometry: `boxes` (`{ x, y, w, h }` by step id, `inputs`,
 *   `outputs`), `seq` (the next-step arrow below each box, as points, by box key), `lines` (each
 *   step's goto and retry lines, as points, in drawing order, by step id), `height`
 * @param {object} [options]
 * @param {string} [options.idPrefix] makes the keyframe names unique in a page
 * @param {number} [options.speed] 2 plays twice as fast
 * @returns {{ markup: string, extraHeight: number }} the layer to put last in the svg (its style
 *   included), and how much taller the svg must be for the captions
 */
export function animationLayer(path, geo, options = {}) {
  const prefix = `${options.idPrefix || "rf"}-anim`;
  const speed = options.speed > 0 ? options.speed : 1;
  const segments = segmentsOf(path);
  if (!segments.length) return { markup: "", extraHeight: 0 };

  const lineOf = (seg) =>
    seg.line === "seq" ? geo.seq[seg.from] : (geo.lines[seg.from] || [])[seg.line];
  /** The middle of a box's top or bottom edge. */
  const edgeOf = (key, edge) => {
    const b = geo.boxes[key];
    return b ? [b.x + b.w / 2, b.y + (edge === "bottom" ? b.h : 0)] : null;
  };
  const topOf = (key) => edgeOf(key, "top");

  // ---- The timeline: when each segment starts, in ms ----
  let t = 0;
  for (const seg of segments) {
    const base = segmentMs(seg, seg.kind === "line" ? lengthOf(lineOf(seg) || []) : 0);
    seg.start = t;
    seg.duration = base / speed / (seg.fast ? FAST : 1);
    t += seg.duration;
  }
  const total = t;
  const pct = (ms) => `${fmt((ms / total) * 100)}%`;

  // ---- The dot: where it is, and whether it shows, at each moment ----
  const dot = [];
  let last = [0, 0];
  const at = (ms, p, opacity) => {
    if (p) last = p;
    dot.push({ ms, p: last, opacity: p ? opacity : 0 });
  };
  // ---- Each box's state over time, and the chips, lit lines and captions ----
  const states = {};
  const chips = [];
  const lit = {};
  const captions = [];
  // The chip showing in each place (a step's box, START, END), until another takes it or a clear
  const showing = new Map();
  const show = (slot, ms, chip) => {
    const old = showing.get(slot);
    if (old) old.to = ms;
    showing.delete(slot);
    if (!chip) return;
    chips.push(chip);
    showing.set(slot, Object.assign(chip, { from: ms, to: total }));
  };
  const litNow = [];
  /** Writes an effect of effects.js into the timeline, at `ms`. */
  const apply = (effect, ms) => {
    if (effect.clear) {
      // Boxes, chips and lines are cleared when a variant starts, and when the pass ends
      for (const changes of Object.values(states)) changes.push({ ms, state: "" });
      for (const slot of showing.keys()) show(slot, ms, null);
      for (const window of litNow.splice(0)) window.to = ms;
    }
    if (effect.variant) {
      const { index, count, caption } = effect.variant;
      captions.push({
        text: `${index + 1}/${count} ${caption}`,
        from: ms,
        variant: effect.variant,
      });
    }
    if (effect.mark) {
      const [key, state] = effect.mark;
      (states[key] ||= [{ ms: 0, state: "" }]).push({ ms, state });
    }
    if (effect.chip) show(effect.chip.key, ms, { ...effect.chip });
    // START on the first box as the path sets off, then green for as long as the path shows
    if (effect.start) {
      show("start", ms, { key: "inputs", ...startChip(effect.start), spin: false });
    }
    if (effect.lit) {
      const window = { from: ms, to: total };
      (lit[effect.lit] ||= []).push(window);
      litNow.push(window);
    }
    // The dot becomes END (or GOTO) where it stopped, on the top edge of the box
    if (effect.end && topOf(effect.end.box)) {
      const { box, chip } = effect.end;
      show("end", ms, { key: box, ...chip, at: topOf(box), cls: "rf-anim-end" });
    }
    if (effect.note) {
      const variant = captions.findLast((c) => c.variant)?.variant;
      const text = variant
        ? `${variant.index + 1}/${variant.count} ${variant.caption} · ${effect.note}`
        : effect.note;
      captions.push({ text, from: ms });
    }
  };
  const hasOutputs = Boolean(geo.boxes.outputs);
  for (const seg of segments) {
    const end = seg.start + seg.duration;
    // What the segment does is said once, for this and the playback engine (effects.js)
    const fx = effectsOf(seg, segments, hasOutputs);
    apply(fx.begin, seg.start);
    const points = fx.dot?.line ? lineOf(seg) : null;
    if (points) {
      const length = lengthOf(points) || 1;
      let walked = 0;
      points.forEach((p, i) => {
        if (i) walked += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]);
        at(seg.start + (walked / length) * seg.duration, p, 1);
      });
    } else {
      // On a box's edge (hidden at an end, where END takes its place), or nowhere
      const p = fx.dot?.box ? edgeOf(fx.dot.box, fx.dot.edge) : null;
      at(seg.start, p, fx.dot?.hidden ? 0 : 1);
      at(end, p, fx.dot?.hidden ? 0 : 1);
    }
    apply(fx.finish, end);
    // A caption shows until the next one, or the end of its variant (or of the pass)
    if (seg.kind === "end") {
      if (!segments.some((s) => s.kind === "variant" && s.index === seg.variant + 1))
        captions.push({ text: "", from: end });
    }
  }
  // A loop starts on clean boxes
  apply({ clear: true }, total);

  // ---- The markup ----
  const styles = [];
  const parts = [];
  const animation = (name, timing) => `animation:${name} ${fmt(total / 1000)}s ${timing} infinite`;
  let n = 0;

  // Rings over the boxes, one per box that changes
  for (const [key, changes] of Object.entries(states)) {
    const b = geo.boxes[key];
    if (!b) continue;
    const name = `${prefix}-${n++}`;
    const frames = changes.map(
      ({ ms, state }) =>
        `${pct(ms)}{opacity:${state ? 1 : 0};stroke:${COLORS[state] || COLORS.running}}`,
    );
    styles.push(`@keyframes ${name}{${frames.join("")}}`);
    parts.push(
      `<rect class="rf-anim-ring" x="${fmt(b.x - 2)}" y="${fmt(b.y - 2)}" width="${fmt(b.w + 4)}" height="${fmt(b.h + 4)}" rx="10" fill="none" stroke-width="2.5" opacity="0" style="${animation(name, "step-end")}"/>`,
    );
  }
  // Status chips, at the top right inside the box, each shown for its stretch of time
  for (const chip of chips) {
    const b = geo.boxes[chip.key];
    if (!b || chip.to <= chip.from) continue;
    const name = `${prefix}-${n++}`;
    styles.push(
      `@keyframes ${name}{0%{opacity:0}${pct(chip.from)}{opacity:1}${pct(chip.to)}{opacity:0}}`,
    );
    parts.push(
      `<g opacity="0" style="${animation(name, "step-end")}">${chipMarkup(b, chip.state, chip.text, { spin: chip.spin, cls: chip.cls, at: chip.at && { x: chip.at[0], y: chip.at[1] } })}</g>`,
    );
  }
  // Lines: dimmed while it plays, each lit once the dot has travelled it. They are the diagram's
  // own paths (data-line), outside this layer, so the rules are scoped to this svg and kept out
  // of reduced motion, where the diagram shows as it is
  const svgSel = `svg:has(>g.${prefix}-layer)`;
  const lineRules = [`${svgSel} :is(.rf-seq,.rf-goto){opacity:.35}`];
  for (const [key, windows] of Object.entries(lit)) {
    const name = `${prefix}-${n++}`;
    const frames = windows.flatMap((w) => [
      `${pct(w.from)}{opacity:1;stroke-width:2.25px}`,
      `${pct(w.to)}{opacity:.35;stroke-width:1.5px}`,
    ]);
    styles.push(`@keyframes ${name}{0%{opacity:.35}${frames.join("")}}`);
    lineRules.push(
      `${svgSel} path[data-line="${key.replace(/["\\]/g, "\\$&")}"]{${animation(name, "step-end")}}`,
    );
  }
  // Captions, under the diagram: each shows until the next
  const shown = captions.filter((c, i) => c.text && !(captions[i + 1]?.from === c.from));
  const extraHeight = shown.length ? CAPTION_H : 0;
  for (const c of shown) {
    const next = captions.find((x) => x.from > c.from);
    const name = `${prefix}-${n++}`;
    styles.push(
      `@keyframes ${name}{0%{opacity:0}${pct(c.from)}{opacity:1}${next ? `${pct(next.from)}{opacity:0}` : ""}}`,
    );
    parts.push(
      `<text class="rf-anim-caption" x="${fmt(geo.boxes.inputs?.x ?? 16)}" y="${fmt(geo.height + 16)}" opacity="0" style="${animation(name, "step-end")}">${esc(c.text)}</text>`,
    );
  }
  // The dot, last, over everything
  const name = `${prefix}-dot`;
  // A second frame at the same moment is a jump (to the next box): nudged after the first, so the
  // keyframes keep both
  let previous = -1;
  const frames = dot.map(({ ms, p, opacity }) => {
    const at = Math.max(Math.round((ms / total) * 10000) / 100, previous + 0.01);
    previous = at;
    return `${fmt(at)}%{transform:translate(${fmt(p[0])}px,${fmt(p[1])}px);opacity:${opacity}}`;
  });
  styles.push(`@keyframes ${name}{${frames.join("")}}`);
  parts.push(
    `<circle class="rf-anim-dot" r="6" opacity="0" style="${animation(name, "linear")}"/>`,
  );

  const css = [
    ".rf-anim-dot{fill:var(--primary)}",
    CHIP_CSS,
    ".rf-anim-caption{fill:var(--muted-foreground);font-size:13px}",
    "@media (prefers-reduced-motion:reduce){.rf-anim *{animation:none!important}}",
    `@media (prefers-reduced-motion:no-preference){${lineRules.join("")}}`,
    ...styles,
  ].join("");
  return {
    markup: `<g class="rf-anim ${prefix}-layer" aria-hidden="true"><style>${cssText(css)}</style>${parts.join("")}</g>`,
    extraHeight,
  };
}
