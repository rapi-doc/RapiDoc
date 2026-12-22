// Generates the pictures of the RapiFlow feature page (pages/rapi-flow.astro) into
// public/assets/images/rapi-flow/. The page has no live <rapi-flow>, so a release can't break it.
//
//   node sites/rapidoc/scripts/rapi-flow-illustrations.mjs
//
// All of them show the coffee order of public/specs/coffee-order.arazzo.yaml:
// - Drawn here: coffee-run.svg (the page's first picture, a whole run) and outcomes.svg with its narrow
//   version, outcomes-narrow.svg (what can follow a call), and ci-scene.svg with ci-pipeline.svg for a
//   phone (a CI job that runs the workflow, with the failure recorded in public/specs/coffee-report/),
//   and agent-scene.svg (an AI agent calling the workflow as one MCP tool). When the sample changes,
//   change these too.
// - RapiFlow's own diagram, with its animation (renderArazzoWorkflow of @rapidoc/prerender, which must be
//   built: npm run build:prerender): path-*.svg and the still coffee-order-light.svg.
//
// workflow-run.svg is not on the page: the home page's RapiFlow thumbnail is cut from it (home-thumbs.mjs).
//
// Every file is self-contained (CSS inside, no scripts), loops in an <img>, and is still with
// prefers-reduced-motion.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getFlowCss, getThemeTokensCss, renderArazzoWorkflow } from "@rapidoc/prerender";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  BOX_R,
  C,
  METHOD,
  chips,
  dataLine,
  edge,
  elbow,
  esc,
  step,
  svg,
  timeline,
  valueChip,
  faceMatrix,
  iso,
  isoBox,
  isoTag,
  packet,
  pts,
  round2,
  travel,
} from "./illustration-kit.mjs";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "../public");
const OUT = join(PUBLIC, "assets/images/rapi-flow");
const spec = (name) => readFileSync(join(PUBLIC, "specs", name), "utf8");
const css = getThemeTokensCss() + getFlowCss();
// The page's navy, as its cards have
const NAVY =
  "svg[data-theme][data-theme-preset]{--background:#0b1120;--foreground:#e2e8f0;--card:#121b2e;--border:rgba(255,255,255,.12)}";

mkdirSync(OUT, { recursive: true });
const write = (file, content) => {
  writeFileSync(join(OUT, file), content);
  console.log(`wrote ${file}`);
};

// The blog post's paper, as .article has in rapi-flow.astro: the labels on lines are filled with it
const PAPER =
  "svg[data-theme][data-theme-preset]{--background:#eef2f7;--card:#fff;--muted:#e3e9f1;--border:#cbd5e1}";

/** The coffee order as RapiFlow draws it, in the page's colors or the light blog post's. */
function diagram(options = {}, light = false) {
  const { svg: drawn } = renderArazzoWorkflow(spec("coffee-order.arazzo.yaml"), {
    workflowId: "orderCoffee",
    sources: { coffee: spec("coffee-shop.yaml") },
    view: "minimal",
    showSources: false,
    ...options,
  });
  const [theme, preset, colors] = light ? ["light", "cobalt", PAPER] : ["dark", "amber", NAVY];
  return drawn.replace(
    /^<svg ([^>]*)>/,
    `<svg data-theme="${theme}" data-theme-preset="${preset}" $1><style><![CDATA[${css}${colors}]]></style>`,
  );
}

write("coffee-order-light.svg", diagram({}, true));
write("path-happy.svg", diagram({ animate: "happy" }));
write("path-go-back.svg", diagram({ animate: "placeOrder:409,201" }));
write("path-recover.svg", diagram({ animate: "pay:503,200" }));
write("path-give-up.svg", diagram({ animate: "pay:503" }));
write("coffee-run.svg", coffeeRun());
write("ci-scene.svg", ciScene());
write("agent-scene.svg", agentScene());
write("ci-pipeline.svg", ciPipeline());
write("outcomes.svg", outcomes());
write("outcomes-narrow.svg", outcomes(true));
write("workflow-run.svg", heroRun());

/** A whole run of the coffee order: a payment that is retried, the values passed on, the log. */
function coffeeRun() {
  const t = timeline(13);
  const END = 92;
  const W = 760;
  const H = 552;
  const rest = [
    [0, 0],
    [END + 2, 100],
  ];
  const idle = (from) => [[0, from], rest[1]];

  const S1 = { x: 40, y: 160, idx: 1, id: "pickDrink", method: "GET", path: "/drinks" };
  const S2 = { x: 446, y: 160, w: 264, idx: 2, id: "placeOrder", method: "POST", path: "/orders" };
  const S3 = {
    x: 446,
    y: 306,
    w: 264,
    idx: 3,
    id: "pay",
    method: "POST",
    path: "/orders/{orderId}/payment",
  };
  const S4 = { x: 40, y: 306, idx: 4, id: "checkOrder", method: "GET", path: "/orders/{orderId}" };

  const lit = (a, b) => t.ramp(a, b, END, END + 3);
  const lines = [
    [elbow([110, 128], [110, 158]), 5, 8],
    [elbow([290, 186], [444, 186]), 17, 23],
    [elbow([600, 238], [600, 304]), 33, 38],
    [elbow([446, 332], [292, 332]), 65, 71],
    [elbow([165, 384], [165, 424]), 80, 85],
  ].map(([d, a, b]) => edge(t, d, { a, b, lit: lit(a, b) }));
  const soldOut = elbow([500, 238], [500, 268], [165, 268], [165, 240]);
  const retry = elbow([710, 328], [734, 328], [734, 364], [712, 364]);

  const log = [
    [17, "GET", "/drinks", "200", C.green, "84 ms"],
    [33, "POST", "/orders", "201", C.green, "61 ms"],
    [47, "POST", "/orders/ord_42/payment", "503", C.red, "retry in 1 s"],
    [65, "POST", "/orders/ord_42/payment", "200", C.green, "attempt 2"],
    [80, "GET", "/orders/ord_42", "200", C.green, "38 ms"],
  ]
    .map(([at, m, p, code, color, note], i) => {
      const y = 447 + i * 16;
      const mono = (x, fill, text, more = "") =>
        `<text x="${x}" y="${y}" font-size="11" class="mono" fill="${fill}"${more}>${esc(text)}</text>`;
      return `<g class="${t.show([[at, END]])}">${mono(328, METHOD[m], m)}${mono(364, C.muted, p)}${mono(610, color, code, ' font-weight="700" text-anchor="end"')}${mono(706, C.muted, note, ' text-anchor="end"')}</g>`;
    })
    .join("\n");

  const output = (y, name, from, value) => `
<text x="56" y="${y}" font-size="12.5" fill="${C.text}" class="mono">${name}</text>
<text x="274" y="${y}" font-size="12.5" font-weight="700" fill="${C.amber}" text-anchor="end" class="mono ${t.show([[85, END]])}">${value}</text>
<text x="116" y="${y}" font-size="10.5" fill="${C.muted}" class="mono">← ${from}</text>`;

  const body = `
<text x="40" y="46" font-size="19" font-weight="700" fill="${C.text}" class="mono">orderCoffee</text>
<text x="40" y="67" font-size="12.5" fill="${C.muted}">Order a coffee · coffee-order.arazzo.yaml</text>
<g class="fb ${t.press(3)}">
  <rect x="548" y="28" width="172" height="38" rx="${BOX_R}" fill="${C.amber}"/>
  <path d="M573 40 L585 47 L573 54 Z" fill="#1a1204"/>
  <text x="595" y="52" font-size="14" font-weight="700" fill="#1a1204">Run workflow</text>
</g>
<rect x="40" y="82" width="680" height="2" rx="1" fill="rgba(148,163,184,0.12)"/>
<rect x="40" y="82" width="680" height="2" rx="1" fill="${C.amber}" class="fl ${t.grow(3, 85, END, END + 3)}"/>

<rect x="40" y="96" width="188" height="32" rx="16" fill="${C.node}" stroke="${C.nodeStroke}"/>
<rect x="40" y="96" width="188" height="32" rx="16" fill="none" stroke="${C.amber}" class="${t.show([[3, 6]])} rm0"/>
<text x="56" y="116" font-size="10.5" font-weight="700" fill="${C.muted}" letter-spacing=".08em">INPUTS</text>
<text x="112" y="116.5" font-size="12" fill="${C.text}" class="mono">size: <tspan fill="${C.amber}">medium</tspan></text>

<path d="${soldOut}" fill="none" stroke="${C.red}" stroke-opacity=".55" stroke-width="1.6" marker-end="url(#ahRed)"/>
<rect x="272" y="257" width="120" height="22" rx="4" fill="#0a1020" stroke="${C.red}" stroke-opacity=".7"/>
<text x="332" y="272" font-size="11" fill="${C.red}" text-anchor="middle" class="mono">soldOut · 409</text>

<path d="${retry}" fill="none" stroke="${C.amber}" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="4 4" marker-end="url(#ahAmber)"/>
<path d="${retry}" pathLength="100" class="${t.comet(48, 55)} rm0" fill="none" stroke="#fff4dc" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="16 200"/>
<text x="720" y="403" font-size="11" fill="${C.amber}" text-anchor="end" class="mono">retry 3× @ 1s</text>

${lines.join("\n")}
${valueChip(t, 368, 186, "flat-white", [[19, END]], C.amber)}
${valueChip(t, 600, 270, "ord_42", [[35, END]], C.amber)}
${valueChip(t, 370, 332, "ord_42", [[67, END]], C.amber)}

${step(t, { ...S1, running: [[8, 17]], done: [[17, END]] })}
${chips(t, S1.x + 236, S1.y + 14, { idle: idle(7), running: [[8, 17]], done: [[[17, END]], "200"] })}
${step(t, { ...S2, running: [[23, 33]], done: [[33, END]] })}
${chips(t, S2.x + 250, S2.y + 14, { idle: idle(22), running: [[23, 33]], done: [[[33, END]], "201"] })}
${step(t, {
  ...S3,
  running: [
    [38, 47],
    [56, 65],
  ],
  done: [[65, END]],
})}
${chips(t, S3.x + 250, S3.y + 14, {
  idle: idle(37),
  running: [
    [38, 47],
    [56, 65],
  ],
  fail: [[[[47, 55]], "503"]],
  done: [[[65, END]], "200"],
})}
${step(t, { ...S4, running: [[71, 80]], done: [[80, END]] })}
${chips(t, S4.x + 236, S4.y + 14, { idle: idle(70), running: [[71, 80]], done: [[[80, END]], "200"] })}

<rect x="40" y="426" width="250" height="98" rx="${BOX_R}" fill="${C.node}" stroke="${C.nodeStroke}"/>
<rect x="40" y="426" width="250" height="98" rx="${BOX_R}" fill="none" stroke="${C.amber}" stroke-width="1.6" class="${t.show([[85, END]])}"/>
<text x="56" y="449" font-size="10.5" font-weight="700" fill="${C.muted}" letter-spacing=".08em">OUTPUTS</text>
${output(476, "orderId", "placeOrder", "ord_42")}
${output(502, "status", "checkOrder", "paid")}

<rect x="312" y="426" width="408" height="98" rx="${BOX_R}" fill="#070b16" stroke="rgba(255,255,255,0.08)"/>
${log}
`;
  return svg(
    W,
    H,
    "A coffee order, run by RapiFlow",
    "The orderCoffee workflow runs step by step: pickDrink finds a drink, placeOrder orders it, pay fails once with 503 and is retried, checkOrder reads the order back, and the outputs fill in. A red line shows the way back to pickDrink when the drink is sold out.",
    t,
    body,
    "",
    { crop: [9, 9, W - 18, H - 18] },
  );
}

/** The floor, server and moving parts that the isometric scenes share. */
function isoStage(t, P = 460) {
  // P: the slab's side
  const S = { x: 90, y: 90, w: 92, d: 92, h: 150 };
  // Colors of a tag, by what it says
  const tagOf = {
    [C.amber]: { color: C.amber, border: "rgba(246,168,33,0.55)", fill: "#1a1408" },
    [C.green]: { color: C.green, border: "rgba(52,211,153,0.55)", fill: "#0b1f1a" },
    [C.red]: { color: C.red, border: "rgba(248,113,113,0.6)", fill: "#24121a" },
  };
  const flat = (points) => pts(...points.map(([x, y]) => [x, y, 0]));
  const route = (points, segs, color = C.amber) => `
<polyline points="${flat(points)}" fill="none" stroke="rgba(148,163,184,0.32)" stroke-width="1.4" stroke-dasharray="4 5"/>
${segs.length ? `<polyline points="${flat(points)}" fill="none" stroke="${color}" stroke-opacity=".8" stroke-width="1.7" stroke-dasharray="4 5" class="${t.show(segs)} rm0"/>` : ""}`;
  const send = (points, [a, b], color) =>
    `<g class="${travel(
      t,
      points.map(([x, y]) => iso(x, y, 4)),
      a,
      b,
    )} rm0" style="opacity:0">${packet(color)}</g>`;
  const box = (b) =>
    isoBox(b.x, b.y, 0, b.w, b.d, b.h, { top: "#1b2640", left: "#131c31", right: "#0d1527" });
  const above = (b, up) => {
    const [x, y] = iso(b.x + b.w / 2, b.y + b.d / 2, b.h);
    return [x, y - up];
  };

  const slab = `
<g opacity=".5"><polygon points="${pts([0, 0, 0], [P, 0, 0], [P, P, 0], [0, P, 0])}" fill="${C.amber}" opacity=".10" filter="url(#soft)"/></g>
<polygon points="${pts([0, P, 0], [P, P, 0], [P, P, -16], [0, P, -16])}" fill="#0a1120" stroke="rgba(255,255,255,0.07)"/>
<polygon points="${pts([P, 0, 0], [P, P, 0], [P, P, -16], [P, 0, -16])}" fill="#080e1b" stroke="rgba(255,255,255,0.07)"/>
<polygon points="${pts([0, 0, 0], [P, 0, 0], [P, P, 0], [0, P, 0])}" fill="#0f1729" stroke="rgba(255,255,255,0.10)"/>
${Array.from({ length: 9 }, (_, i) => ((i + 1) * P) / 10)
  .map(
    (g) =>
      `<polyline points="${pts([g, 6, 0], [g, P - 6, 0])}" stroke="rgba(148,163,184,0.06)"/><polyline points="${pts([6, g, 0], [P - 6, g, 0])}" stroke="rgba(148,163,184,0.06)"/>`,
  )
  .join("")}`;

  // The server: a rack of three units, `lights(i)` on each, with the workflow file over it
  const beside = iso(S.x + S.w, S.y + S.d, S.h);
  const tower = (lights, name, nameAt = [beside[0] + 108, beside[1] + 18]) => `
${isoBox(S.x, S.y, 0, S.w, S.d, S.h, { top: "#1b2640", left: "#121b30", right: "#0c1426", stroke: "rgba(255,255,255,0.10)" })}
${[0, 1, 2]
  .map(
    (i) => `<g transform="${faceMatrix("left", S.x + 10, S.y + S.d, 54 + i * 50)}">
<rect width="${S.w - 20}" height="38" rx="3" fill="#0b1324" stroke="rgba(255,255,255,0.08)"/>
${[0, 1, 2, 3].map((k) => `<rect x="8" y="${7 + k * 7}" width="34" height="3" rx="1.5" fill="rgba(148,163,184,0.22)"/>`).join("")}
${lights(i)}
</g>`,
  )
  .join("\n")}
<g transform="${faceMatrix("right", S.x + S.w, S.y + S.d - 10, S.h - 14)}">
${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<rect x="${k * 9}" y="0" width="4" height="${S.h - 30}" rx="2" fill="rgba(0,0,0,0.25)"/>`).join("")}
</g>
<g transform="${faceMatrix("top", S.x, S.y, S.h)}"><rect x="10" y="10" width="${S.w - 20}" height="${S.d - 20}" rx="4" fill="none" stroke="rgba(246,168,33,0.35)"/></g>
<g class="float">
${isoBox(S.x + 18, S.y + 22, S.h + 34, 54, 46, 4, { top: "#e8edf5", left: "#aab4c4", right: "#8f9aab", stroke: "rgba(0,0,0,0.15)" })}
<g transform="${faceMatrix("top", S.x + 18, S.y + 22, S.h + 38)}">
${[0, 1, 2]
  .map(
    (k) =>
      `<rect x="${8 + k * 13}" y="${8 + k * 11}" width="14" height="8" rx="2" fill="${k === 0 ? C.amber : "#7c8799"}"/>${k < 2 ? `<path d="M${15 + k * 13} ${16 + k * 11} v7 h6" fill="none" stroke="#7c8799" stroke-width="1.5"/>` : ""}`,
  )
  .join("")}
</g>
</g>
${isoTag(iso(S.x + S.w / 2 + 10, S.y + S.d / 2 + 10, S.h + 92), "coffee-order.arazzo.yaml", { color: C.text })}
${isoTag(nameAt, name, tagOf[C.amber])}`;

  // A label with how it went at its end: green with a check, or red with a cross
  const result = ([x, y], text, w, ok = true) => {
    const { color, fill, border } = tagOf[ok ? C.green : C.red];
    const mark = ok
      ? `M${round2(x + w / 2 - 22)} ${round2(y)} l3.5 3.5 l6.5 -7.5`
      : `M${round2(x + w / 2 - 21)} ${round2(y - 4)} l8 8 m0 -8 l-8 8`;
    return `
<rect x="${round2(x - w / 2)}" y="${round2(y - 13)}" width="${w}" height="26" rx="6" fill="${fill}" stroke="${border}"/>
<text x="${round2(x - w / 2 + 12)}" y="${round2(y + 4.5)}" font-size="12" fill="${color}" class="mono">${text}</text>
<path d="${mark}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  // The operations an API has served, over it: a new one comes in at the bottom and pushes the others up
  const operations = (b, calls, end) => {
    const ROW = 30;
    const [x, y] = above(b, 55);
    return calls
      .map(({ name, sent, ok }, i) => {
        const left = calls.length - 1 - i;
        const shift = (rows) => `transform:translateY(${rows * ROW}px)`;
        const push = t.add([
          [0, shift(left)],
          ...calls.slice(i + 1).flatMap((next, k) => [
            [next.sent[1] - 1.5, `${shift(left - k)};animation-timing-function:ease-out`],
            [next.sent[1] + 0.5, shift(left - k - 1)],
          ]),
          [100, shift(0)],
        ]);
        return `<g class="${push}"><g class="${t.show([[sent[1] + 0.8, end]], 1)}">${result([x, y - left * ROW], name, 122, ok)}</g></g>`;
      })
      .join("\n");
  };
  return { S, slab, flat, route, send, tagOf, box, above, tower, result, operations };
}

/** CI as a place: a pull request, the server that runs the workflow against an API, the reports. */
function ciScene() {
  const t = timeline(14);
  const END = 95;
  const { S, slab, flat, route, send, box, above, tower, result, operations } = isoStage(t);
  const PR = { x: 22, y: 330, w: 84, d: 5, h: 104 };
  const API = { x: 332, y: 26, w: 84, d: 80, h: 56 };
  // In percent of the loop: the pull request comes in and starts the job, two calls, the reports, the
  // failed check; then the pull request goes
  const ARRIVE = [1, 8];
  const START = [11, 18];
  const calls = [
    { name: "pickDrink", sent: [22, 28], ok: true },
    { name: "placeOrder", sent: [34, 40], ok: false },
  ];
  const FAILED = 41;
  const WRITE = [46, 50, 57]; // down the one line, then out to the four files
  const ANSWER = [63, 70];
  const LEAVE = [84, 88];

  const toCi = [
    [63, PR.y],
    [63, 136],
    [S.x, 136],
  ];
  const toApi = [
    [S.x + S.w, 100],
    [API.x, 100],
  ];
  // The reports, in a row along the floor's grid. One line leaves the server, straight to the first
  // file, and the others branch off it
  const FORK = 268;
  const ROW = 352;
  const sheets = [
    { name: "HTML", color: C.amber, cx: 175 },
    { name: "CTRF", color: C.cyan, cx: 257 },
    { name: "JUnit", color: C.violet, cx: 339 },
    { name: "HAR", color: C.green, cx: 421 },
  ];
  const fork = [sheets[0].cx, FORK];
  const trunk = [[fork[0], S.y + S.d], fork];
  const drop = ({ cx }) => [
    [cx, FORK],
    [cx, ROW - 24],
  ];

  // The CI server's lights turn amber while it works, then red
  const lights = (i) => {
    const cx = S.w - 34;
    return `<circle cx="${cx}" cy="19" r="3.6" fill="${C.green}" opacity=".7"/>
<circle cx="${cx}" cy="19" r="3.6" fill="${C.amber}" class="${t.show([[START[1] + i, FAILED - 1]], 0.4)} rm0"/>
<circle cx="${cx}" cy="19" r="3.6" fill="${C.red}" class="${t.show([[FAILED + i * 0.6, END]], 0.4)}"/>`;
  };

  // The pull request, an upright page of code: it slides in, turns red with a cross when its check fails, and goes
  // Along the line its packet takes to the server; `back` is how far down that line, in floor units
  const slide = (back) => {
    const [from, to] = [iso(0, back), iso(0, 0)];
    return `transform:translate(${round2(from[0] - to[0])}px,${round2(from[1] - to[1])}px)`;
  };
  const arrive = t.add([
    [0, slide(190)],
    [ARRIVE[0], `${slide(190)};animation-timing-function:cubic-bezier(.2,.7,.3,1)`],
    [ARRIVE[1], slide(0)],
    [100, slide(0)],
  ]);
  // The page's outline, with a folded corner, drawn a few times from back to front for its thickness
  const FOLD = 18;
  const outline = `M4 0 H${PR.w - FOLD} L${PR.w} ${FOLD} V${PR.h - 4} Q${PR.w} ${PR.h} ${PR.w - 4} ${PR.h} H4 Q0 ${PR.h} 0 ${PR.h - 4} V4 Q0 0 4 0 Z`;
  const onPage = (y, more) =>
    `<g transform="${faceMatrix("left", PR.x, PR.y + y, PR.h)}">${more}</g>`;
  // Lines of code: how far in, how long, and whether the change adds (+) or removes (-) them
  const code = [
    [0, 34],
    [8, 40],
    [8, 26, "-"],
    [8, 44, "+"],
    [8, 32, "+"],
    [0, 20],
  ];
  const page = ({ fill, side, stroke, fold }, more) => `
${Array.from({ length: PR.d }, (_, y) => onPage(y, `<path d="${outline}" fill="${side}"/>`)).join("")}
${onPage(PR.d, `<path d="${outline}" fill="${fill}" stroke="${stroke}" stroke-width="1.3"/><path d="M${PR.w - FOLD} 0 V${FOLD - 3} Q${PR.w - FOLD} ${FOLD} ${PR.w - FOLD + 3} ${FOLD} H${PR.w} Z" fill="${fold}" stroke="${stroke}"/>${more}`)}`;
  const branch = (color) =>
    `<g fill="none" stroke="${color}" stroke-width="1.8"><circle cx="13" cy="10" r="2.8"/><circle cx="13" cy="25" r="2.8"/><circle cx="26" cy="25" r="2.8"/><path d="M13 13 V22 M26 22 V15.5 Q26 10 21 10 H18"/></g>`;
  const codeLines = code
    .map(([indent, length, change], i) => {
      const y = 38 + i * 10.5;
      const color = { "+": C.green, "-": C.red }[change];
      return `${color ? `<rect x="3" y="${y - 3.5}" width="${PR.w - 6}" height="10" fill="${color}" fill-opacity=".16"/><text x="6" y="${y + 4.5}" font-size="9" font-weight="700" fill="${color}" class="mono">${change}</text>` : ""}<rect x="${16 + indent}" y="${y}" width="${length}" height="3.2" rx="1.6" fill="${color || "rgba(148,163,184,0.5)"}"/>`;
    })
    .join("");
  const pull = `<g class="${arrive}"><g class="${t.ramp(ARRIVE[0], ARRIVE[0] + 3, ...LEAVE)}">
${page({ fill: "#0e1830", side: "#26344f", stroke: "rgba(148,163,184,0.55)", fold: "#26344f" }, branch(C.amber) + codeLines)}
<g class="${t.show([[ANSWER[1] + 0.5, 100]])}">
${page({ fill: "#4a1620", side: "#7a2530", stroke: C.red, fold: "#7a2530" }, `${branch(C.red)}<path d="M26 48 l32 32 m0 -32 l-32 32" fill="none" stroke="${C.red}" stroke-width="7" stroke-linecap="round"/>`)}
</g>
${isoTag(above(PR, 40), "Pull request", { mono: false })}
<g class="${t.show([[ANSWER[1] + 0.5, 100]])}">${result(above(PR, 73), "check failed", 134, false)}</g>
</g></g>`;

  const api = `${box(API)}
<g transform="${faceMatrix("left", API.x, API.y + API.d, API.h)}">
<rect x="6" y="6" width="${API.w - 12}" height="${API.h - 12}" rx="4" fill="#0b1324" stroke="rgba(255,255,255,0.12)"/>
<text x="${API.w / 2}" y="${API.h / 2 + 6}" font-size="17" font-weight="700" fill="${C.cyan}" text-anchor="middle" class="mono">{ }</text>
</g>
${isoTag(above(API, 22), "Your API", { mono: false })}
${operations(API, calls, END)}`;

  const paper = ({ name, color, cx }) => {
    const [w, d] = [56, 44];
    const [x, y] = [cx - w / 2, ROW - d / 2];
    return `<polygon points="${pts([x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0])}" fill="rgba(148,163,184,0.05)" stroke="rgba(148,163,184,0.28)" stroke-dasharray="3 4"/>
<g class="${t.show([[WRITE[2], END]])}">
${isoBox(x, y, 6, w, d, 4, { top: "#e8edf5", left: "#aab4c4", right: "#8f9aab", stroke: "rgba(0,0,0,0.15)" })}
<g transform="${faceMatrix("top", x, y, 10)}"><rect x="6" y="6" width="24" height="6" rx="2" fill="${color}"/>${[0, 1, 2].map((k) => `<rect x="6" y="${18 + k * 7}" width="${42 - k * 9}" height="3" rx="1.5" fill="#7c8799"/>`).join("")}</g>
</g>
${isoTag(iso(cx, ROW + 63), name, { color: C.text, mono: false })}`;
  };
  // Each stretch of the lines once: down to the fork, along the row, then a drop to each file
  const reportLines = [trunk, [fork, [sheets.at(-1).cx, FORK]], ...sheets.map(drop)];

  const [besideX, besideY] = iso(S.x + S.w, S.y + S.d, S.h);
  const body = `
${slab}
${route(toCi, [START])}
<polyline points="${flat(toCi)}" fill="none" stroke="${C.red}" stroke-width="1.8" class="${t.show([[ANSWER[0], LEAVE[0]]])}"/>
${route(
  toApi,
  calls.map((c) => c.sent),
)}
${reportLines.map((line, i) => route(line, [[WRITE[i ? 1 : 0], WRITE[2] + 2]])).join("")}
${tower(lights, "RapiFlow CI", [besideX + 70, besideY + 18])}
${pull}
${api}
${sheets.map(paper).join("\n")}
${send(toCi, START, C.amber)}
${calls.map((c) => send(toApi, c.sent, C.amber)).join("\n")}
${send(trunk, WRITE.slice(0, 2), C.amber)}
${sheets.map((s) => send([fork, ...drop(s)], WRITE.slice(1), C.amber)).join("\n")}
${send([...toCi].reverse(), ANSWER, C.red)}
`;
  return svg(
    760,
    600,
    "A RapiFlow check in CI",
    "A pull request starts a CI server, which runs coffee-order.arazzo.yaml against an API. The operation pickDrink passes and placeOrder fails. The server writes HTML, CTRF, JUnit and HAR reports, and the pull request turns red: its check failed.",
    t,
    body,
    `.float{animation:float 4s ease-in-out infinite}@keyframes float{50%{transform:translateY(-6px)}}`,
    { framed: false, crop: [40, 74, 680, 494] },
  );
}

/** An agent's one request to a workflow tool: the server makes the workflow's calls, in order. */
function agentScene() {
  const t = timeline(12);
  const END = 95;
  const { S, slab, flat, route, send, box, above, tagOf, tower, result, operations } = isoStage(
    t,
    450,
  );
  const AGENT = { x: 95, y: 366, w: 82, d: 60, h: 46 };
  const API = { x: 362, y: 96, w: 84, d: 80, h: 56 };
  // In percent of the loop: the agent's request, the server's four, and the answer to the agent
  const ASK = [4, 12];
  const ANSWER = [72, 80];
  const calls = ["pickDrink", "placeOrder", "pay", "checkOrder"].map((name, i) => ({
    name,
    sent: [16 + i * 14, 23 + i * 14],
  }));

  const toServer = [
    [136, AGENT.y],
    [136, S.y + S.d],
  ];
  const toApi = [
    [S.x + S.w, 136],
    [API.x, 136],
  ];

  const lights = (i) => {
    const cx = S.w - 34;
    return `<circle cx="${cx}" cy="19" r="3.6" fill="${C.green}" opacity=".7"/>
<circle cx="${cx}" cy="19" r="3.6" fill="${C.amber}" class="${t.show([[ASK[1] + i, ANSWER[0] + i]], 0.4)} rm0"/>`;
  };

  const served = operations(API, calls, END);

  const agent = `${box(AGENT)}
<g transform="${faceMatrix("left", AGENT.x, AGENT.y + AGENT.d, AGENT.h)}">
<rect x="6" y="6" width="${AGENT.w - 12}" height="${AGENT.h - 12}" rx="6" fill="#0b1324" stroke="rgba(255,255,255,0.12)"/>
<circle cx="${AGENT.w / 2 - 11}" cy="${AGENT.h / 2}" r="4" fill="${C.cyan}"/><circle cx="${AGENT.w / 2 + 11}" cy="${AGENT.h / 2}" r="4" fill="${C.cyan}"/>
</g>
${isoTag(above(AGENT, 22), "AI agent", { mono: false })}
${isoTag(above(AGENT, 55), "order_coffee", { ...tagOf[C.amber], cls: `${t.show([[ASK[0], ANSWER[1] - 2]])} rm0` })}
<g class="${t.show([[ANSWER[1] + 0.5, END]])}">${result(above(AGENT, 55), "coffee ordered", 148)}</g>`;

  const api = `${box(API)}
<g transform="${faceMatrix("left", API.x, API.y + API.d, API.h)}">
<rect x="6" y="6" width="${API.w - 12}" height="${API.h - 12}" rx="4" fill="#0b1324" stroke="rgba(255,255,255,0.12)"/>
<text x="${API.w / 2}" y="${API.h / 2 + 6}" font-size="17" font-weight="700" fill="${C.cyan}" text-anchor="middle" class="mono">{ }</text>
</g>
${isoTag(above(API, 22), "Your API", { mono: false })}
${served}`;

  const [footX, footY] = iso(S.x + S.w, S.y + S.d);
  const body = `
${slab}
${route(toServer, [ASK])}
<polyline points="${flat(toServer)}" fill="none" stroke="${C.green}" stroke-width="1.8" class="${t.show([[ANSWER[0], END]])}"/>
${route(
  toApi,
  calls.map((c) => c.sent),
)}
${tower(lights, "MCP server", [footX, footY + 24])}
${agent}
${api}
${send(toServer, ASK, C.amber)}
${calls.map((c) => send(toApi, c.sent, C.amber)).join("\n")}
${send([...toServer].reverse(), ANSWER, C.green)}
`;
  return svg(
    760,
    600,
    "A workflow as one tool for an AI agent",
    "An AI agent sends one request, order_coffee, to an MCP server that has coffee-order.arazzo.yaml. The server calls the API four times, and each operation lights up over the API in turn: pickDrink, placeOrder, pay, checkOrder. Then the agent gets one answer: the coffee is ordered.",
    t,
    body,
    `.float{animation:float 4s ease-in-out infinite}@keyframes float{50%{transform:translateY(-6px)}}`,
    { framed: false, crop: [58, 74, 644, 480] },
  );
}

/** A pull request starts a CI job; the job runs the workflow, writes its reports and reports back. */
function ciPipeline() {
  const t = timeline(13);
  const END = 95;
  const W = 460;
  const H = 588;
  const X = 34;
  const BOX_W = 360;
  const RIGHT = X + BOX_W;
  const mono = (x, y, fill, text, more = "") =>
    `<text x="${x}" y="${y}" font-size="12.5" class="mono" fill="${fill}"${more}>${esc(text)}</text>`;
  const label = (x, y, text) =>
    `<text x="${x}" y="${y}" font-size="10.5" font-weight="700" fill="${C.muted}" letter-spacing=".08em">${text}</text>`;
  const chip = (y, w, color, text, cls) =>
    `<g class="${cls}"><rect x="${RIGHT - 14 - w}" y="${y}" width="${w}" height="22" rx="11" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-opacity=".55"/><text x="${RIGHT - 14 - w / 2}" y="${y + 15}" font-size="11" font-weight="700" fill="${color}" text-anchor="middle">${text}</text></g>`;
  const box = (y, h, segs, color) =>
    `<rect x="${X}" y="${y}" width="${BOX_W}" height="${h}" rx="${BOX_R}" fill="${C.node}" stroke="${C.nodeStroke}"/>
<rect x="${X}" y="${y}" width="${BOX_W}" height="${h}" rx="${BOX_R}" fill="none" stroke="${color}" stroke-width="1.6" class="${t.show(segs)}"/>`;

  // The job's log, line by line: when it appears, and its parts
  const line = (at, ...parts) => `<g class="${t.show([[at, END]])}">${parts.join("")}</g>`;
  const x0 = X + 16;
  const log = [
    line(
      12,
      mono(x0, 212, C.dim, "$"),
      mono(x0 + 16, 212, C.text, "rapidoc flow run --output-dir reports"),
    ),
    line(
      22,
      mono(x0, 240, C.green, "ok", ' font-weight="700"'),
      mono(x0 + 42, 240, C.text, "pickDrink"),
      mono(x0 + 132, 240, C.muted, "GET /drinks"),
      mono(RIGHT - 16, 240, C.green, "200", ' text-anchor="end"'),
    ),
    line(
      34,
      mono(x0, 264, C.red, "FAIL", ' font-weight="700"'),
      mono(x0 + 42, 264, C.text, "placeOrder"),
      mono(x0 + 132, 264, C.muted, "POST /orders"),
      mono(RIGHT - 16, 264, C.red, "201", ' text-anchor="end"'),
      mono(x0 + 42, 286, C.red, 'field "size" isn\'t in the spec'),
    ),
    line(43, mono(x0, 314, C.text, "1 workflow failed")),
  ].join("\n");

  const files = [
    ["report.html", "the run, to open", C.amber],
    ["report.json", "CTRF", C.cyan],
    ["junit.xml", "JUnit", C.violet],
    ["run.har", "HAR", C.green],
  ]
    .map(([name, kind, color], i) => {
      const w = 172;
      const x = X + (i % 2) * (w + 16);
      const y = 408 + Math.floor(i / 2) * 72;
      return `<g class="${t.show([[56 + i * 3, END]])}"><rect x="${x}" y="${y}" width="${w}" height="58" rx="${BOX_R}" fill="${C.node}" stroke="${color}" stroke-opacity=".5"/>
<path d="M${x + 14} ${y + 17} h11 l6 6 v18 h-17 z M${x + 25} ${y + 17} v6 h6" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="1.4" stroke-linejoin="round"/>
${mono(x + 42, y + 26, C.text, name)}
<text x="${x + 42}" y="${y + 43}" font-size="11.5" fill="${C.muted}">${kind}</text></g>`;
    })
    .join("\n");

  const start = elbow([214, 102], [214, 146]);
  const out = elbow([214, 334], [214, 378]);
  const back = elbow([RIGHT, 260], [428, 260], [428, 68], [RIGHT + 2, 68]);
  const lit = (a, b) => t.ramp(a, b, END, END + 3);

  const body = `
${edge(t, start, { a: 4, b: 9, lit: lit(4, 9) })}
${edge(t, out, { a: 49, b: 55, lit: lit(49, 55) })}
${edge(t, back, { a: 70, b: 77, lit: lit(70, 77), color: C.red, marker: "ahRed" })}

${box(34, 68, [[77, END]], C.red)}
<g fill="none" stroke="${C.amber}" stroke-width="1.8"><circle cx="58" cy="57" r="4"/><circle cx="58" cy="81" r="4"/><circle cx="76" cy="81" r="4"/><path d="M58 61 V77 M76 77 V64 Q76 57 69 57 H67"/></g>
<text x="96" y="63" font-size="14.5" font-weight="700" fill="${C.text}">Pull request</text>
<text x="96" y="83" font-size="12.5" fill="${C.muted}">Add a size to orders</text>
${chip(57, 82, C.amber, "Checking", `${t.show([[2, 76]])} rm0`)}
${chip(57, 100, C.red, "Check failed", t.show([[78, END]]))}

${box(148, 186, [[43, END]], C.red)}
<rect x="${X}" y="148" width="${BOX_W}" height="186" rx="${BOX_R}" fill="none" stroke="${C.amber}" stroke-width="1.6" class="${t.show([[9, 42]])} rm0"/>
${label(x0, 173, "CI JOB")}
<text x="${x0 + 56}" y="173.5" font-size="13" font-weight="600" fill="${C.text}">API workflows</text>
${chip(158, 78, C.amber, "Running", `${t.show([[9, 42]])} rm0`)}
${chip(158, 62, C.red, "Failed", t.show([[44, END]]))}
<path d="M${X} 188 H${RIGHT}" stroke="rgba(148,163,184,0.16)"/>
${log}

${label(X, 398, "REPORTS")}
${files}
`;
  return svg(
    W,
    H,
    "A RapiFlow check in CI",
    'A pull request starts a CI job, which runs the coffee order workflow. pickDrink passes; placeOrder fails, because the response has a field "size" that isn\'t in the spec. The job writes an HTML page, a CTRF report, a JUnit file and a HAR file, and the pull request shows a failed check.',
    t,
    body,
    "",
    { crop: [9, 9, W - 18, H - 18] },
  );
}

/** What can follow a call: pay goes on, is tried again, or stops the workflow. Narrow: one column. */
function outcomes(narrow = false) {
  const t = timeline(15);
  // The payment is busy, then passes; then another order's payment fails for good
  const RETRY = [16, 30];
  const NEXT = [44, 62];
  const FAIL = [78, 95];
  const running = [
    [3, 12],
    [32, 40],
    [66, 74],
  ];
  const [W, H] = narrow ? [380, 520] : [760, 330];
  const S = {
    x: narrow ? 30 : 40,
    w: 264,
    y: narrow ? 34 : 126,
    idx: 3,
    id: "pay",
    method: "POST",
    path: "/orders/{orderId}/payment",
  };
  const box = narrow ? { x: 84, w: 266 } : { x: 470, w: 250 };
  const rows = narrow ? [172, 280, 402] : [34, 133, 232];
  const colors = [C.green, C.amber, C.red];
  const segs = [NEXT, RETRY, FAIL];
  const text = [
    ["next", "checkOrder", "200: the order is paid"],
    ["retry", "after 1s, up to 3×", "503: the terminal is busy"],
    ["fail", "the workflow stops", "anything else"],
  ];
  const lead = ([a, b]) => [a - 4, b];
  const line = (i) => {
    const y = rows[i] + 32;
    return narrow
      ? elbow([56, S.y + 78], [56, y], [box.x - 2, y])
      : elbow([S.x + 264, 165], [380, 165], [380, y], [box.x - 2, y]);
  };
  const back = narrow
    ? elbow([box.x + 220, rows[1]], [box.x + 220, 260], [365, 260], [365, 73], [S.x + 266, 73])
    : elbow([595, rows[1] + 64], [595, 215], [165, 215], [165, S.y + 80]);

  const row = (i) => {
    const [kind, label, when] = text[i];
    const [y, color, x] = [rows[i], colors[i], box.x];
    const w = kind.length * 7 + 14;
    return `
<rect x="${x}" y="${y}" width="${box.w}" height="64" rx="${BOX_R}" fill="${C.node}" stroke="${C.nodeStroke}"/>
<rect x="${x}" y="${y}" width="${box.w}" height="64" rx="${BOX_R}" fill="${color}" fill-opacity=".07" stroke="${color}" stroke-width="1.6" class="${t.show([segs[i]])} rm0"/>
<rect x="${x + 14}" y="${y + 12}" width="${w}" height="20" rx="5" fill="${color}" fill-opacity=".16"/>
<text x="${x + 21}" y="${y + 26}" font-size="11" font-weight="700" fill="${color}" class="mono">${kind}</text>
<text x="${x + w + 24}" y="${y + 26.5}" font-size="13" fill="${C.text}" class="mono">${label}</text>
<text x="${x + 14}" y="${y + 50}" font-size="12" fill="${C.muted}">${when}</text>`;
  };

  const chip = [S.x + 250, S.y + 14];
  const body = `
${[0, 1, 2]
  .map((i) =>
    edge(t, line(i), {
      a: segs[i][0] - 4,
      b: segs[i][0],
      lit: t.show([lead(segs[i])]),
      color: colors[i],
      marker: ["ahGreen", "ahAmber", "ahRed"][i],
    }),
  )
  .join("\n")}
<path d="${back}" fill="none" stroke="${C.amber}" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="4 4" marker-end="url(#ahAmber)"/>
<path d="${back}" pathLength="100" class="${t.comet(23, 31)} rm0" fill="none" stroke="#fff4dc" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="16 200"/>
${step(t, { ...S, running })}
${chips(t, ...chip, {
  running,
  fail: [
    [[[12, 30]], "503"],
    [[[74, 95]], "402"],
  ],
  done: [[[40, 62]], "200"],
}).replace(/<g class="(k\d+)">(?=(?:(?!<g class)[\s\S])*$)/, '<g class="$1 rm0">')}
${[0, 1, 2].map(row).join("")}
`;
  return svg(
    W,
    H,
    "What can follow a call",
    "The step pay goes on to checkOrder on 200, is tried again after a second, up to three times, on 503, and stops the workflow on anything else.",
    t,
    body,
    "",
    { crop: [9, 9, W - 18, H - 18] },
  );
}

/** A run of adoptPet, step by step, with a retry and the values passed along */
function heroRun() {
  const t = timeline(11);
  const END = 91;
  const W = 760;
  const H = 600;

  const S1 = {
    x: 40,
    y: 160,
    idx: 1,
    id: "findAvailable",
    method: "GET",
    path: "/pet/findByStatus",
  };
  const S2 = { x: 450, y: 232, idx: 2, id: "placeOrder", method: "POST", path: "/store/order" };
  const S3 = { x: 40, y: 334, idx: 3, id: "getOrder", method: "GET", path: "/store/order/{id}" };

  const e0 = elbow([130, 128], [130, 143], [165, 143], [165, 158]);
  const e1 = elbow([290, 186], [392, 186], [392, 258], [448, 258]);
  const e2 = elbow([545, 310], [545, 360], [292, 360]);
  const e3 = elbow([165, 412], [165, 452], [448, 452]);
  const retry = elbow([700, 254], [732, 254], [732, 292], [702, 292]);
  const d1 = elbow([290, 216], [330, 216], [330, 288], [448, 288]);
  const d2 = elbow([625, 310], [625, 392], [292, 392]);

  const body = `
<!-- header -->
<text x="40" y="44" font-size="19" font-weight="700" fill="${C.text}" class="mono">adoptPet</text>
<text x="40" y="66" font-size="12.5" fill="${C.muted}">Adopt an available pet · petstore.arazzo.yaml</text>
<g class="fb ${t.press(3)}">
  <rect x="548" y="26" width="172" height="38" rx="${BOX_R}" fill="${C.amber}"/>
  <g opacity=".3"><rect x="548" y="26" width="172" height="38" rx="${BOX_R}" fill="#fff" class="${t.show([[2.5, 5]], 1)} rm0"/></g>
  <path d="M573 38 L585 45 L573 52 Z" fill="#1a1204"/>
  <text x="595" y="50" font-size="14" font-weight="700" fill="#1a1204">Run workflow</text>
</g>
<rect x="40" y="80" width="680" height="2" rx="1" fill="rgba(148,163,184,0.12)"/>
<rect x="40" y="80" width="680" height="2" rx="1" fill="${C.amber}" class="fl ${t.grow(3, 80, END, END + 3)}"/>

<!-- inputs -->
<rect x="40" y="94" width="196" height="34" rx="17" fill="${C.node}" stroke="${C.nodeStroke}"/>
<rect x="40" y="94" width="196" height="34" rx="17" fill="none" stroke="${C.amber}" class="${t.show([[3, 7]])} rm0"/>
<text x="58" y="115.5" font-size="10.5" font-weight="700" fill="${C.dim}" letter-spacing=".08em">INPUTS</text>
<text x="112" y="116" font-size="12" fill="${C.text}" class="mono">quantity: <tspan fill="${C.amber}">1</tspan></text>

<!-- edges -->
${edge(t, e0, { a: 5, b: 11, lit: t.ramp(5, 11, END, END + 3) })}
${edge(t, e1, { a: 22, b: 30, lit: t.ramp(22, 30, END, END + 3) })}
${edge(t, e2, { a: 57, b: 64, lit: t.ramp(57, 64, END, END + 3) })}
${edge(t, e3, { a: 73, b: 80, lit: t.ramp(73, 80, END, END + 3) })}

<!-- retry loop on placeOrder -->
<path d="${retry}" fill="none" stroke="rgba(246,168,33,0.28)" stroke-width="1.6" stroke-dasharray="3 4" marker-end="url(#ahAmber)"/>
<path d="${retry}" pathLength="100" class="${t.comet(40, 47)} rm0" fill="none" stroke="#fff4dc" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="16 200"/>
<text x="738" y="330" font-size="10.5" fill="${C.amber}" fill-opacity=".8" text-anchor="end" class="mono">retry · 503 · 2s</text>

<!-- values passed between steps -->
${dataLine(t, d1, [[24, END]])}
${dataLine(t, d2, [[58, END]])}
${valueChip(t, 330, 254, "petId = 1042", [[25, END]])}
${valueChip(t, 470, 392, "orderId = 7", [[59, END]])}

<!-- steps -->
${step(t, { ...S1, running: [[12, 22]], done: [[22, END]] })}
${chips(t, S1.x + 236, S1.y + 14, {
  idle: [
    [0, 11],
    [END + 2, 100],
  ],
  running: [[12, 22]],
  done: [[[22, END]], "200"],
})}
${step(t, {
  ...S2,
  running: [
    [31, 39],
    [48, 57],
  ],
  done: [[57, END]],
})}
${chips(t, S2.x + 236, S2.y + 14, {
  idle: [
    [0, 30],
    [END + 2, 100],
  ],
  running: [
    [31, 39],
    [48, 57],
  ],
  fail: [[[[39, 47]], "503"]],
  done: [[[57, END]], "200"],
})}
${step(t, { ...S3, running: [[65, 73]], done: [[73, END]] })}
${chips(t, S3.x + 236, S3.y + 14, {
  idle: [
    [0, 64],
    [END + 2, 100],
  ],
  running: [[65, 73]],
  done: [[[73, END]], "200"],
})}

<!-- outputs -->
<rect x="450" y="420" width="250" height="64" rx="${BOX_R}" fill="${C.node}" stroke="${C.nodeStroke}"/>
<rect x="450" y="420" width="250" height="64" rx="${BOX_R}" fill="none" stroke="${C.amber}" stroke-width="1.6" class="${t.show([[80, END]])}"/>
<text x="466" y="442" font-size="10.5" font-weight="700" fill="${C.dim}" letter-spacing=".08em">OUTPUTS</text>
<text x="466" y="468" font-size="13" fill="${C.text}" class="mono">orderId</text>
<text x="530" y="468" font-size="11" fill="${C.dim}" class="mono">← getOrder</text>
<text x="684" y="468" font-size="13" fill="${C.dim}" text-anchor="end" class="mono ${t.show([
    [0, 79],
    [END + 2, 100],
  ])} rm0">—</text>
<text x="684" y="468" font-size="15" font-weight="700" fill="${C.amber}" text-anchor="end" class="mono ${t.show([[80, END]])}">7</text>

<!-- run log -->
<rect x="40" y="504" width="680" height="76" rx="${BOX_R}" fill="#070b16" stroke="rgba(255,255,255,0.06)"/>
${[
  [22, "GET ", "/pet/findByStatus?status=available", "200", C.green, "84 ms"],
  [39, "POST", "/store/order", "503", C.red, "retry in 2 s"],
  [57, "POST", "/store/order", "200", C.green, "attempt 2"],
  [73, "GET ", "/store/order/7", "200", C.green, "61 ms"],
]
  .map(
    ([at, m, p, code, col, note], i) =>
      `<g class="${t.show([[at, END]])}"><text x="56" y="${523 + i * 15.5}" font-size="11" class="mono" fill="${C.dim}">›</text><text x="70" y="${523 + i * 15.5}" font-size="11" class="mono" fill="${METHOD[m.trim()]}">${m}</text><text x="108" y="${523 + i * 15.5}" font-size="11" class="mono" fill="${C.muted}">${esc(p)}</text><text x="600" y="${523 + i * 15.5}" font-size="11" font-weight="700" class="mono" fill="${col}" text-anchor="end">${code}</text><text x="704" y="${523 + i * 15.5}" font-size="11" class="mono" fill="${C.dim}" text-anchor="end">${note}</text></g>`,
  )
  .join("\n")}
`;
  return svg(
    W,
    H,
    "A RapiFlow workflow run",
    "The adoptPet workflow runs step by step: findAvailable returns a pet id, placeOrder fails with 503 and retries, getOrder reads the order back, and the outputs fill in.",
    t,
    body,
  );
}
