import { css } from "lit";

/**
 * Styles for the workflow diagram drawn by utils/arazzo/svg.js. Shared by <rapi-flow> and by
 * build-time pages (@rapidoc/prerender `getFlowCss()`), so selectors are plain classes, not :host.
 */
export default css`
  /* Private: the step color, and the color of each kind of action line with the text that sits on
     it. A kind class (rf-success, rf-failure, rf-retry) sets them on lines, arrowheads, line
     labels and END pills alike */
  .rf-svg {
    --rf-step: color-mix(in srgb, var(--primary) 65%, var(--foreground));
    display: block;
    max-width: 100%;
    height: auto;
    font-family: var(--font-sans);
    font-size: var(--font-size-description);
    overflow: visible;
  }
  /* A box's own rect is .rf-box: its rules name it, so they never reach a pill inside the box.
     Where two of them can match one box, the one meant to win has more classes, never only a
     later place in the sheet: a box, then hover or linked, then a run's result or the selected
     step, then <rapi-flow>'s animation (in its own styles) */
  .rf-box {
    fill: var(--card);
    stroke: var(--border);
    stroke-width: 1.25;
  }
  .rf-io > .rf-box {
    fill: var(--muted);
  }
  .rf-title {
    fill: var(--rf-step);
    font-weight: 600;
    font-size: var(--font-size-regular);
  }
  .rf-sub {
    fill: var(--muted-foreground);
  }
  .rf-io-title,
  .rf-criteria {
    fill: var(--muted-foreground);
    font-size: var(--font-size-xs);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .rf-criteria {
    text-transform: none;
    letter-spacing: normal;
  }
  .rf-path,
  .rf-method,
  .rf-unresolved {
    font-family: var(--font-mono);
    font-size: var(--font-size-small);
  }
  .rf-path {
    fill: var(--foreground);
  }
  .rf-method {
    font-weight: 700;
    fill: var(--method-default);
  }
  .rf-method-get { fill: var(--method-get); }
  .rf-method-post { fill: var(--method-post); }
  .rf-method-put { fill: var(--method-put); }
  .rf-method-delete { fill: var(--method-delete); }
  .rf-method-patch { fill: var(--method-patch); }
  .rf-method-head { fill: var(--method-head); }
  .rf-method-options { fill: var(--method-options); }
  .rf-method-trace { fill: var(--method-trace); }
  .rf-method-query { fill: var(--method-query); }
  .rf-unresolved {
    fill: var(--muted-foreground);
    font-style: italic;
  }
  .rf-jump,
  .rf-clickable {
    cursor: pointer;
    outline: none;
  }
  .rf-jump:hover .rf-step-name,
  .rf-jump:focus-visible .rf-step-name {
    text-decoration: underline;
  }
  /* A step box under the pointer or focus, or linked by hover (<rapi-flow>: a step with its rows in
     the outputs box): a grey border, so it is not mistaken for the selected step */
  .rf-clickable:hover > .rf-box,
  .rf-clickable:focus-visible > .rf-box,
  .rf-step.rf-linked > .rf-box {
    stroke: var(--muted-foreground);
    stroke-width: 2;
  }
  /* The selected step, and a running one (<rapi-flow>: its request is in flight, dashed and
     moving): the accent border, also under the pointer */
  .rf-svg .rf-step.rf-selected > .rf-box,
  .rf-svg .rf-step.rf-running > .rf-box {
    stroke: var(--primary);
    stroke-width: 2;
  }
  /* After a run (<rapi-flow>, live or from a report): the step's last attempt passed or failed, or
     the run never reached it. Not on the selected step, which keeps the accent */
  .rf-svg .rf-step.rf-passed:not(.rf-selected) > .rf-box {
    stroke: var(--green);
    stroke-width: 2;
  }
  .rf-svg .rf-step.rf-failed:not(.rf-selected) > .rf-box {
    stroke: var(--destructive);
    stroke-width: 2;
  }
  .rf-step.rf-skipped {
    opacity: 0.5;
  }
  .rf-step.rf-running > .rf-box {
    stroke-dasharray: 6 4;
    animation: rf-march 1s linear infinite;
  }
  @keyframes rf-march {
    to {
      stroke-dashoffset: -20;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rf-step.rf-running > .rf-box {
      animation: none;
    }
  }
  /* Next step: green, as success; the lines of actions are green, red or orange too, so the
     colors explain themselves and the diagram needs no legend */
  .rf-seq {
    fill: none;
    stroke: var(--green);
    stroke-width: 1.5;
  }
  .rf-head-seq {
    fill: var(--green);
  }
  .rf-sep {
    fill: none;
    stroke: var(--border);
    stroke-width: 1;
  }
  .rf-row {
    font-size: var(--font-size-small);
  }
  .rf-in-name,
  .rf-out-name,
  .rf-bind-name,
  .rf-bind-val,
  .rf-act-when,
  .rf-act-then {
    fill: var(--foreground);
  }
  .rf-bind-name,
  .rf-bind-val,
  .rf-src-type,
  .rf-src-url,
  .rf-kw,
  .rf-in-type,
  .rf-in-default {
    font-family: var(--font-mono);
  }
  .rf-in-type,
  .rf-in-default,
  .rf-src-type,
  .rf-src-url,
  .rf-out-from,
  .rf-act-name,
  .rf-more,
  .rf-tag,
  .rf-sec-title {
    fill: var(--muted-foreground);
  }
  .rf-kw {
    font-weight: 600;
  }
  /* Step names are the step color wherever they appear (box titles, value lines, outputs), and
     so is the "←" before a value from a step */
  /* --primary mixed toward the text color keeps the hue and reads at 4.5:1 on light cards */
  .rf-step-name,
  .rf-kw-step,
  .rf-from-arrow,
  .rf-row.rf-linked .rf-out-name {
    fill: var(--rf-step);
  }
  .rf-io .rf-sep {
    stroke: var(--muted-foreground);
    stroke-opacity: 0.35;
  }
  .rf-out-from {
    font-family: var(--font-mono);
  }
  .rf-kw-input {
    fill: var(--blue);
  }
  .rf-kw-value,
  .rf-kw-expression {
    fill: var(--muted-foreground);
  }
  .rf-req {
    fill: var(--destructive);
    font-size: var(--font-size-xs);
    font-weight: 600;
  }
  .rf-more,
  .rf-tag,
  .rf-sec-title {
    font-size: var(--font-size-xs);
  }
  .rf-tag.rf-inherited {
    fill: color-mix(in srgb, var(--purple) 65%, var(--foreground));
    font-weight: 600;
  }
  /* An x-operation step calls an endpoint outside the API sources: dashed box, "external" tag */
  .rf-tag.rf-external {
    font-weight: 600;
  }
  .rf-step-external > .rf-box {
    stroke-dasharray: 5 3;
  }
  .rf-sec-title {
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .rf-check-type {
    fill: var(--muted-foreground);
  }
  .rf-check-type,
  .rf-check {
    font-family: var(--font-mono);
  }
  .rf-check {
    fill: var(--foreground);
  }
  /* An action's colour: lines, arrowheads and the borders of its labels. Label text mixes in 40% of
     --foreground, which reads at 4.5:1 or more on every theme, dark or light (lighter on dark,
     darker on light), where white or dark text on a filled pill did not. */
  .rf-success {
    --rf-kind: var(--green);
  }
  .rf-failure {
    --rf-kind: var(--destructive);
  }
  .rf-retry {
    --rf-kind: var(--orange);
  }
  .rf-goto {
    fill: none;
    stroke: var(--rf-kind);
    stroke-width: 1.5;
  }
  .rf-goto.rf-retry {
    stroke-dasharray: 5 4;
  }
  .rf-head,
  .rf-act-arrow,
  .rf-line-start {
    fill: var(--rf-kind);
  }
  /* The dot where an action line leaves its box: ringed in the card color so it stands off the
     box's border */
  .rf-line-start {
    stroke: var(--card);
    stroke-width: 1.5;
  }
  /* An action line's name, on the line: outlined like a badge, over the canvas colour so the line
     stops at it */
  .rf-goto-label rect {
    fill: var(--background);
    stroke: var(--rf-kind);
    stroke-width: 1;
  }
  .rf-goto-label text {
    fill: color-mix(in srgb, var(--rf-kind) 60%, var(--foreground));
    font-size: var(--font-size-xs);
    font-weight: 600;
  }
  /* An end action in a step box: an outlined END pill, red on failure and green on success, as the
     goto lines */
  .rf-end-pill {
    fill: var(--card);
    stroke: var(--rf-kind);
    stroke-width: 1;
  }
  .rf-end {
    fill: color-mix(in srgb, var(--rf-kind) 60%, var(--foreground));
    font-size: var(--font-size-xs);
    font-weight: 700;
    letter-spacing: 0.04em;
  }
  /* The default end of a step with no failure action: the same pill with a dashed border */
  .rf-end-pill.rf-default {
    stroke-dasharray: 3 2;
  }
  .rf-sec-note {
    fill: var(--muted-foreground);
    font-size: var(--font-size-xs);
    text-transform: none;
    letter-spacing: 0;
  }
`;
