/**
 * How long each move of an animation path plays, at speed 1, in ms: shared by the playback engine
 * of `<rapi-flow>` (components/flow-animator.js) and the animated SVG (keyframes.js), so both play
 * at the same pace. Starting values, tuned by eye.
 */
/** A step box: long enough to read the chip's RUN before its result */
export const STEP_MS = 1000;
export const LINE_MS_PER_100PX = 400;
export const MIN_LINE_MS = 250;
export const END_MS = 1200;
/** The pause before each variant of a tour, with the boxes cleared and its caption shown */
export const VARIANT_MS = 700;
/** Retries after the first that ran out, and their lines, play this many times faster */
export const FAST = 6;

/** A line's duration from its length in px. */
export const lineMs = (length) => Math.max(MIN_LINE_MS, (length / 100) * LINE_MS_PER_100PX);

/**
 * The segments one pass plays: each variant's moves in turn, a tour's variants each led by a
 * `variant` segment; `fast` marks a retry after the first, and the line into it.
 */
export function segmentsOf(path) {
  const variants = path?.variants || [];
  return variants.flatMap(({ label, caption, moves }, index) => {
    const lead =
      variants.length > 1
        ? [{ kind: "variant", index, count: variants.length, label, caption }]
        : [];
    return lead.concat(
      moves.map((m, i) => {
        const next = moves[i + 1];
        const fast = m.kind === "step" ? m.retry > 1 : m.kind === "line" && next?.retry > 1;
        return { ...m, fast, variant: index };
      }),
    );
  });
}

/** The caption an end move adds: where a loop goes back to, or the workflow a goto goes on in. */
export function endNote(move) {
  if (move.loopsBackTo) return `Loops back to ${move.loopsBackTo}`;
  if (move.workflow) return `Goes on in workflow ${move.workflow}`;
  return "";
}
