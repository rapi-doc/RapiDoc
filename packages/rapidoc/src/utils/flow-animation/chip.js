/**
 * The chips the animation shows at the top right of a box. On a step: a spinning RUN while it
 * runs, then ✓ 200, ✕ 503 or ↻ 503 (a retry follows), with the attempt when it is not the first
 * (×2). On the first box: START, which `<rapi-flow>` makes its play control, with the
 * speed (1×) and, once it plays, pause beside it. Where a path stops, the dot becomes END
 * (or GOTO before a goto into another workflow): a chip centred on the top edge of the box it stopped at.
 * Shared by the playback engine of `<rapi-flow>` (components/flow-animator.js) and the animated
 * SVG (keyframes.js), so both show the same chips. Their colours are CSS: `.rf-anim-chip` with
 * `rf-chip-idle`, `rf-chip-running`, `rf-chip-passed`, `rf-chip-failed` or `rf-chip-retry`.
 */

const MARKS = { passed: "✓", failed: "✕", retry: "↻" };
const CHAR_W = 7; // 11px bold
const H = 20;

/**
 * What the chip of a step move says while it runs and once it has run.
 * @param {object} seg a step segment of segmentsOf(path)
 * @param {object[]} segments all of them, to see whether a retry follows
 * @returns {{ running: string, state: 'passed'|'failed'|'retry', text: string }}
 */
export function chipOf(seg, segments) {
  const times = seg.attempt > 1 ? ` ×${seg.attempt}` : "";
  const next = segments.slice(segments.indexOf(seg) + 1).find((s) => s.kind !== "line");
  // A retry follows: of this step, or of the step its retry action names
  const retried = seg.outcome === "failed" && next?.kind === "step" && next.retry > 0;
  const state = seg.outcome === "passed" ? "passed" : retried ? "retry" : "failed";
  const status = seg.status ? ` ${seg.status}` : "";
  return { running: `RUN${times}`, state, text: `${MARKS[state]}${status}${times}` };
}

/** The gap between two chips in one box. */
export const CHIP_GAP = 6;

/** A chip's width, from its text. */
export const chipWidth = (text, spin = false) => text.length * CHAR_W + 16 + (spin ? 14 : 0);

/**
 * What START says on the first box: before the path starts, as it starts, and once it is on its
 * way. As a control it keeps one width, so the speed beside it stays where it is.
 * @param {'idle'|'running'|'done'} phase
 * @param {boolean} [control] it is the play control of `<rapi-flow>`
 * @returns {{ state: string, text: string }}
 */
export function startChip(phase, control = false) {
  if (phase === "done") return { state: "passed", text: "START" };
  // As a control its letters turn green in turn while the path sets off, on the idle look
  return { state: phase === "running" && !control ? "running" : "idle", text: "START" };
}

/**
 * The chip the dot becomes where a path stops. END, `passed` or `failed`, where the workflow
 * ends; END in the retry color on the step a goto went back to, where the path stops because
 * the workflow would go round again (the goto is the step before's, and its line shows it);
 * → GOTO on the last step before a goto into another workflow.
 * @param {object} move the path's end move
 */
export function endChip(move) {
  if (move.loopsBackTo || move.outcome === "loop") return { state: "retry", text: "END" };
  if (move.workflow) return { state: "retry", text: "→ GOTO" };
  return { state: move.outcome === "failed" ? "failed" : "passed", text: "END" };
}

/**
 * The chip's markup, at the top right inside a box.
 * @param {{ x: number, y: number, w: number }} box the box, in the svg's units
 * @param {string} state `idle`, `running`, `passed`, `failed` or `retry`
 * @param {string} text
 * @param {object} [options]
 * @param {number} [options.shift=0] how far left of the corner, for a chip beside another
 * @param {{ x: number, y: number }} [options.at] its centre, in place of the box's corner (END)
 * @param {number} [options.chars] its width, as for this many characters, with the text centred:
 *   a chip whose text changes keeps its size
 * @param {boolean} [options.spin] the spinner; by default only a running chip has it
 * @param {string} [options.cls] more classes on the chip
 * @param {string} [options.attrs] more attributes on the chip (already escaped)
 */
export function chipMarkup(box, state, text, options = {}) {
  const spin = (options.spin ?? state === "running") ? 14 : 0;
  const w = chipWidth(options.chars ? "x".repeat(options.chars) : text, spin > 0);
  const { at } = options;
  const x = at ? at.x - w / 2 : box.x + box.w - 10 - w - (options.shift || 0);
  const y = at ? at.y - H / 2 : box.y + 8;
  const centred = options.chars
    ? ` x="${Math.round((x + w / 2) * 100) / 100}" text-anchor="middle"`
    : "";
  const r = (n) => Math.round(n * 100) / 100;
  const escaped = text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  return (
    `<g class="rf-anim-chip rf-chip-${state}${options.cls ? ` ${options.cls}` : ""}"${options.attrs ? ` ${options.attrs}` : ""}>` +
    `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${H}" rx="${H / 2}"/>` +
    (spin ? `<circle class="rf-chip-spin" cx="${r(x + 13)}" cy="${r(y + H / 2)}" r="4.5"/>` : "") +
    `<text${centred || ` x="${r(x + 8 + spin)}"`} y="${r(y + 14)}">${escaped}</text></g>`
  );
}

// The controls of <rapi-flow>: larger than a chip, 12px bold
const SEG_H = 26;
const SEG_CHAR_W = 7.3;

/** How much taller the first box is for the controls, so they clear its rows. */
export const CONTROLS_ROOM = 14;

/** Pause (two bars) or play (a triangle), 10px high and as wide, centred on a point. */
const iconPath = (icon, cx, cy) =>
  icon === "pause"
    ? `M${cx - 5} ${cy - 5}h3.5v10h-3.5ZM${cx + 1.5} ${cy - 5}h3.5v10h-3.5Z`
    : `M${cx - 4} ${cy - 5}L${cx + 5} ${cy}L${cx - 4} ${cy + 5}Z`;

/**
 * The controls of `<rapi-flow>` at the top right inside the first box: one pill of segments, each
 * a button. Every segment is a direct child of the group this goes in, with the classes of a chip
 * (`rf-anim-chip rf-chip-<state>`) and then its own.
 * @param {{ x: number, y: number, w: number }} box the box, in the svg's units
 * @param {{ state: string, text?: string, icon?: string, chars?: number, letters?: boolean,
 *   sweep?: string, cls: string, attrs: string }[]} segments
 *   left to right; `chars` is the segment's width in characters, so one whose text changes keeps
 *   its size, `letters` writes each character as a `tspan` (START's, lit one at a time with
 *   `rf-on`), `icon` draws `pause` or `play` in place of the text, both in one 10px square so the
 *   two are the same size (the segment has `data-icon`), `sweep` is an id unique in the document: the segment gets a `.rf-anim-seg-fill`
 *   rect of no width, clipped to its shape, which the engine widens to fill it (START's, as a path
 *   sets off), and `attrs` is already escaped
 */
export function controlsMarkup(box, segments) {
  const r = (n) => Math.round(n * 100) / 100;
  const widths = segments.map((s) => (s.chars || (s.text || "").length) * SEG_CHAR_W + 22);
  const total = widths.reduce((sum, w) => sum + w, 0);
  const y = box.y + 8;
  const rad = SEG_H / 2;
  let x = box.x + box.w - 10 - total;
  const left = x;
  let markup = "";
  let rules = "";
  segments.forEach((s, i) => {
    const w = widths[i];
    const first = i === 0;
    const last = i === segments.length - 1;
    // Round on the pill's two ends, straight where it meets the next segment
    const d =
      `M${r(x + (first ? rad : 0))} ${r(y)}H${r(x + w - (last ? rad : 0))}` +
      (last ? `a${rad} ${rad} 0 0 1 0 ${SEG_H}` : `v${SEG_H}`) +
      `H${r(x + (first ? rad : 0))}` +
      (first ? `a${rad} ${rad} 0 0 1 0 ${-SEG_H}` : "") +
      "Z";
    markup +=
      `<g class="rf-anim-chip rf-chip-${s.state} ${s.cls}" ${s.attrs}${s.icon ? ` data-icon="${s.icon}"` : ""}><path class="rf-anim-seg" d="${d}"/>` +
      (s.sweep
        ? `<clipPath id="${s.sweep}"><path d="${d}"/></clipPath>` +
          `<rect class="rf-anim-seg-fill" clip-path="url(#${s.sweep})" x="${r(x)}" y="${r(y)}" width="0" height="${SEG_H}" data-full="${r(w)}"/>`
        : "") +
      (s.icon
        ? `<path class="rf-anim-icon" d="${iconPath(s.icon, r(x + w / 2), y + SEG_H / 2)}"/></g>`
        : `<text x="${r(x + w / 2)}" y="${r(y + 17.5)}" text-anchor="middle">${s.letters ? [...s.text].map((c) => `<tspan>${c}</tspan>`).join("") : s.text}</text></g>`);
    if (!first) rules += `M${r(x)} ${r(y)}v${SEG_H}`;
    x += w;
  });
  return (
    markup +
    `<path class="rf-anim-seg-line" d="${rules}M${r(left + rad)} ${r(y)}H${r(x - rad)}a${rad} ${rad} 0 0 1 0 ${SEG_H}H${r(left + rad)}a${rad} ${rad} 0 0 1 0 ${-SEG_H}Z"/>`
  );
}

/** The chip's look, for the element's styles and the animated SVG's. */
export const CHIP_CSS =
  ".rf-anim-chip{pointer-events:none}" +
  ".rf-anim-chip rect{fill:color-mix(in srgb,var(--rf-chip) 14%,var(--card));stroke:var(--rf-chip);stroke-opacity:.6}" +
  ".rf-anim-chip text{fill:var(--rf-chip);font-size:11px;font-weight:700;font-family:var(--font-mono);letter-spacing:.02em}" +
  ".rf-chip-idle{--rf-chip:var(--muted-foreground)}" +
  ".rf-chip-running{--rf-chip:var(--primary)}.rf-chip-passed{--rf-chip:var(--green)}" +
  ".rf-chip-failed{--rf-chip:var(--destructive)}.rf-chip-retry{--rf-chip:var(--orange)}" +
  ".rf-chip-spin{fill:none;stroke:var(--rf-chip);stroke-width:2;stroke-dasharray:18 10;stroke-linecap:round;" +
  "transform-box:fill-box;transform-origin:center;animation:rf-chip-spin .9s linear infinite}" +
  "@keyframes rf-chip-spin{to{transform:rotate(360deg)}}" +
  "@media (prefers-reduced-motion:reduce){.rf-chip-spin{animation:none}}" +
  // END is opaque: it sits on a box's edge, over the arrow into it
  ".rf-anim-end rect{fill:color-mix(in srgb,var(--rf-chip) 22%,var(--card));stroke-opacity:1}" +
  // In <rapi-flow> it pops in where the dot was
  ".rf-anim-end-at .rf-anim-end{transform-box:fill-box;transform-origin:center;animation:rf-end-pop .25s ease-out}" +
  "@keyframes rf-end-pop{from{transform:scale(.3);opacity:0}}" +
  "@media (prefers-reduced-motion:reduce){.rf-anim-end-at .rf-anim-end{animation:none}}" +
  // The controls of <rapi-flow>: pause, the speed and START, the segments of one pill
  ".rf-anim-btn{pointer-events:auto;cursor:pointer;outline:none}" +
  ".rf-anim-btn text{font-size:12px}.rf-anim-icon{fill:var(--rf-chip)}" +
  // START fills with green from the left as a path sets off, its letters turning green with it,
  // and stays filled while the path plays
  ".rf-anim-btn .rf-anim-seg-fill,.rf-anim-start-btn.rf-chip-passed .rf-anim-seg{fill:color-mix(in srgb,var(--green) 32%,var(--card));stroke:none}" +
  ".rf-anim-start-btn.rf-chip-passed:hover .rf-anim-seg{fill:color-mix(in srgb,var(--green) 44%,var(--card))}" +
  ".rf-anim-btn tspan{transition:fill .2s linear}.rf-anim-btn tspan.rf-on{fill:var(--green)}" +
  "@media (prefers-reduced-motion:reduce){.rf-anim-btn tspan{transition:none}}" +
  ".rf-anim-seg{fill:color-mix(in srgb,var(--rf-chip) 14%,var(--card))}" +
  ".rf-anim-btn:hover .rf-anim-seg{fill:color-mix(in srgb,var(--rf-chip) 26%,var(--card))}" +
  ".rf-anim-btn:focus-visible .rf-anim-seg{stroke:var(--ring);stroke-width:2}" +
  ".rf-anim-seg-line{fill:none;stroke:var(--muted-foreground);stroke-opacity:.6;pointer-events:none}";
