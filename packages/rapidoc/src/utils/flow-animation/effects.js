/**
 * What each segment of an animation does, said once: the playback engine of `<rapi-flow>`
 * (components/flow-animator.js) applies it to the diagram as it plays, and the animated SVG
 * (keyframes.js) writes it out as keyframes. Neither decides for itself what a box, a chip, START
 * or END shows, so the two cannot drift apart.
 */
import { chipOf, endChip } from "./chip.js";
import { endNote, endRest } from "./timing.js";

/** A line's key, as the diagram's `data-line` has it: `<from>:seq` or `<from>:<n>`. */
export const lineKey = (seg) => `${seg.from}:${seg.line}`;

/**
 * @typedef {object} Effect what changes at one moment; every field is optional
 * @property {boolean} [clear] the boxes, chips and lit lines are cleared (a tour's next variant)
 * @property {{ index: number, count: number, label: string, caption: string }} [variant] the
 *   variant that starts, for the caption
 * @property {[string, string]} [mark] a box and its state: a step id, `inputs` or `outputs`, and
 *   `running`, `passed` or `failed`
 * @property {{ key: string, state: string, text: string }} [chip] the chip of a step's box
 * @property {'running'|'done'} [start] START's phase, on the first box (see startChip)
 * @property {string} [lit] a line the dot has travelled, by its key
 * @property {{ box: string, chip: { state: string, text: string } }} [end] the dot becomes END
 *   (or GOTO) on the top edge of this box
 * @property {string} [note] what an end adds to the caption
 */

/**
 * What a segment does when it begins and when it finishes, and where the dot is while it plays.
 * @param {object} seg a segment of segmentsOf(path)
 * @param {object[]} segments all of them
 * @param {boolean} [hasOutputs] the diagram has an outputs box
 * @returns {{ begin: Effect, finish: Effect, dot: null | { box: string, edge: 'top'|'bottom', hidden?: boolean } | { line: string } }}
 *   `dot`: at the middle of a box's top or bottom edge (`hidden`: placed there but not shown),
 *   along a line, or nowhere
 */
export function effectsOf(seg, segments, hasOutputs = true) {
  if (seg.kind === "variant") {
    const { index, count, label, caption } = seg;
    return {
      dot: null,
      begin: { clear: true, variant: { index, count, label, caption } },
      finish: {},
    };
  }
  if (seg.kind === "start") {
    // The dot waits at the bottom of the first box, where its line into the first step leaves
    return {
      dot: { box: "inputs", edge: "bottom" },
      begin: { mark: ["inputs", "running"], start: "running" },
      finish: { mark: ["inputs", "passed"], start: "done" },
    };
  }
  if (seg.kind === "step") {
    // RUN while it runs, then the result
    const { running, state, text } = chipOf(seg, segments);
    const key = seg.stepId;
    return {
      dot: { box: key, edge: "top" },
      begin: { mark: [key, "running"], chip: { key, state: "running", text: running } },
      finish: { mark: [key, seg.outcome], chip: { key, state, text } },
    };
  }
  if (seg.kind === "line") {
    return { dot: { line: lineKey(seg) }, begin: {}, finish: { lit: lineKey(seg) } };
  }
  // An end: the dot becomes END where it stopped, and the outputs light up when the path got there
  const { box } = endRest(seg, segments, hasOutputs);
  return {
    dot: box ? { box, edge: "top", hidden: true } : null,
    begin: {
      mark: box === "outputs" ? ["outputs", "passed"] : undefined,
      end: box ? { box, chip: endChip(seg) } : undefined,
      note: endNote(seg),
    },
    finish: {},
  };
}
