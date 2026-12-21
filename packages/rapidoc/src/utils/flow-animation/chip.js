/**
 * The status chip a step shows while the animation plays: a spinning RUN while it runs, then
 * ✓ 200, ✕ 503 or ↻ 503 (a retry follows), with the attempt when it is not the first (×2).
 * Shared by the playback engine of `<rapi-flow>` (components/flow-animator.js) and the animated
 * SVG (keyframes.js), so both show the same chip. Its colours are CSS: `.rf-anim-chip` with
 * `rf-chip-running`, `rf-chip-passed`, `rf-chip-failed` or `rf-chip-retry`.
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

/**
 * The chip's markup, at the top right inside a box.
 * @param {{ x: number, y: number, w: number }} box the step's box, in the svg's units
 * @param {string} state `running`, `passed`, `failed` or `retry`
 * @param {string} text
 */
export function chipMarkup(box, state, text) {
  const spin = state === "running" ? 14 : 0;
  const w = text.length * CHAR_W + 16 + spin;
  const x = box.x + box.w - 10 - w;
  const y = box.y + 8;
  const r = (n) => Math.round(n * 100) / 100;
  const escaped = text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  return (
    `<g class="rf-anim-chip rf-chip-${state}">` +
    `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${H}" rx="${H / 2}"/>` +
    (spin ? `<circle class="rf-chip-spin" cx="${r(x + 13)}" cy="${r(y + H / 2)}" r="4.5"/>` : "") +
    `<text x="${r(x + 8 + spin)}" y="${r(y + 14)}">${escaped}</text></g>`
  );
}

/** The chip's look, for the element's styles and the animated SVG's. */
export const CHIP_CSS =
  ".rf-anim-chip{pointer-events:none}" +
  ".rf-anim-chip rect{fill:color-mix(in srgb,var(--rf-chip) 14%,var(--card));stroke:var(--rf-chip);stroke-opacity:.6}" +
  ".rf-anim-chip text{fill:var(--rf-chip);font-size:11px;font-weight:700;font-family:var(--font-mono);letter-spacing:.02em}" +
  ".rf-chip-running{--rf-chip:var(--primary)}.rf-chip-passed{--rf-chip:var(--green)}" +
  ".rf-chip-failed{--rf-chip:var(--destructive)}.rf-chip-retry{--rf-chip:var(--orange)}" +
  ".rf-chip-spin{fill:none;stroke:var(--rf-chip);stroke-width:2;stroke-dasharray:18 10;stroke-linecap:round;" +
  "transform-box:fill-box;transform-origin:center;animation:rf-chip-spin .9s linear infinite}" +
  "@keyframes rf-chip-spin{to{transform:rotate(360deg)}}" +
  "@media (prefers-reduced-motion:reduce){.rf-chip-spin{animation:none}}";
