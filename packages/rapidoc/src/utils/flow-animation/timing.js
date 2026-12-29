/**
 * How long each move of an animation path plays, at speed 1, in ms: shared by the playback engine
 * of `<rapi-flow>` (components/flow-animator.js) and the animated SVG (keyframes.js), so both play
 * at the same pace. Starting values, tuned by eye.
 */
/** A step box: long enough to read the chip's RUN before its result */
export const STEP_MS = 1000;
const LINE_MS_PER_100PX = 400;
const MIN_LINE_MS = 250;
/** The first box shows START as the path sets off */
const START_MS = 600;
/** The end is held, END on the box it stopped at, before a loop or the next variant clears it */
const END_MS = 2000;
/** The pause before each variant of a tour, with the boxes cleared and its caption shown */
const VARIANT_MS = 700;
/** Retries after the first that ran out, and their lines, play this many times faster */
export const FAST = 6;

/** A line's duration from its length in px. */
const lineMs = (length) => Math.max(MIN_LINE_MS, (length / 100) * LINE_MS_PER_100PX);

/**
 * How long a segment plays at speed 1, before `fast` (see FAST) is applied.
 * @param {object} seg a segment of segmentsOf(path)
 * @param {number} [lineLength] for a line segment: its length in px
 */
export function segmentMs(seg, lineLength = 0) {
  if (seg.kind === "step") return STEP_MS;
  if (seg.kind === "line") return lineMs(lineLength);
  if (seg.kind === "start") return START_MS;
  return seg.kind === "variant" ? VARIANT_MS : END_MS;
}

/**
 * Where the dot rests while an end segment plays (in `<rapi-flow>` and the animated SVG it
 * becomes END or GOTO there): on the step a loop went back to; on the outputs when the path
 * passed and the diagram has them; else on the last step that ran, fading out when it failed.
 * @returns {{ box: string, fades: boolean }} `box` is a step id or "outputs" ("" when no step ran)
 */
export function endRest(seg, segments, hasOutputs = true) {
  // A goto back to a step it has run in this state: the dot has just travelled there
  if (seg.loopsBackTo) return { box: seg.loopsBackTo, fades: false };
  if (seg.outcome === "passed" && hasOutputs) return { box: "outputs", fades: false };
  let box = "";
  for (let i = segments.indexOf(seg); i >= 0 && !box; i--)
    if (segments[i].kind === "step") box = segments[i].stepId;
  return { box, fades: seg.outcome === "failed" };
}

/**
 * The segments one pass plays: each variant's moves in turn, led by a `start` segment (START on
 * the first box) and the line from that box into the first step, a tour's variants each led by a
 * `variant` segment before it; `fast` marks a retry after the first, and the line into it.
 */
export function segmentsOf(path) {
  const variants = path?.variants || [];
  return variants.flatMap(({ label, caption, moves }, index) => {
    const lead =
      variants.length > 1
        ? [{ kind: "variant", index, count: variants.length, label, caption }]
        : [];
    return lead.concat(
      { kind: "start", variant: index },
      // The dot sets off from the first box: its line into the first step
      { kind: "line", from: "inputs", line: "seq", to: moves[0]?.stepId, variant: index },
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
