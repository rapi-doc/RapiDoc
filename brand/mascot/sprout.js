// Sprout, the RapiDoc mascot, drawn in code. Every drawing depends only on the pose it gets, so a video can render
// its frames in any order. The feet are at (0, 0); it is about 300 units tall.
//   MASCOTS.sprout.draw(g, { t, fly, lean, happy, sad, wave, squash, look, spec })
//   t seconds; fly, happy, sad, wave 0..1 (they blend); lean -1..1, the way it is moving; squash -1 (stretched)..1;
//   look [x, y], -1..1; spec 0..1, 1 when it carries an OpenAPI spec (between the two, the spec grows into its hand)
(() => {
  const TAU = Math.PI * 2, RAD = Math.PI / 180, INK = "#2a1a12";
  const lerp = (a, b, f) => a + (b - a) * f, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  // brand/README.md, "Colours"
  const LEAVES = [["#adc165", "#99aa52"], ["#ffc73b", "#efb025"], ["#ff791a", "#d9600a"]];
  const REST = { t: 0, fly: 0, lean: 0, happy: 0, sad: 0, wave: 0, squash: 0, look: [0, 0], spec: 0 };

  // ---- The logo's leaf: 411 from the stem's end to the tip, two arcs of radius 202. bend curls it towards the tip.
  function leafPath(bend = 0) {
    const N = 26, left = [], right = [], ds = 350 / N;
    let x = 0, y = -61 / 411;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, w = Math.max(0, Math.sqrt(202 ** 2 - (175 * u) ** 2) - 100.9) / 411, a = bend * (i / N);
      left.push([x - Math.cos(a) * w, y - Math.sin(a) * w]);
      right.push([x + Math.cos(a) * w, y + Math.sin(a) * w]);
      x += (Math.sin(a) * ds) / 411; y -= (Math.cos(a) * ds) / 411;
    }
    const p = new Path2D();
    [...left, ...right.reverse()].forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)));
    p.closePath();
    return p;
  }
  function ribPath(bend = 0, from = 0, to = 0.79) {
    const p = new Path2D(), N = 20;
    let x = 0, y = -61 / 411;
    if (from === 0) { p.moveTo(0, 0); p.lineTo(x, y); }
    for (let i = 0, open = from === 0; i <= N; i++) {
      const at = 61 / 411 + (i / N) * (350 / 411), a = bend * (i / N);
      if (at >= from && at <= to) { if (open) p.lineTo(x, y); else p.moveTo(x, y); open = true; }
      x += (Math.sin(a) * 350) / N / 411; y -= (Math.cos(a) * 350) / N / 411;
    }
    return p;
  }
  // m is the leaf's own matrix: where its width and its length point, and how long they are
  function leaf(g, m, color, bend = 0) {
    g.save(); g.transform(...m);
    g.fillStyle = LEAVES[color][0]; g.fill(leafPath(bend));
    g.strokeStyle = LEAVES[color][1]; g.lineWidth = 15 / 411; g.lineCap = "round"; g.stroke(ribPath(bend));
    g.restore();
  }
  // The darker part of a leaf where the next one lies over it
  function shade(g, m, bend, m2, bend2, color) {
    g.save(); g.transform(...m); g.clip(leafPath(bend)); g.transform(...new DOMMatrix(m).inverse().toFloat64Array().filter((_, i) => [0, 1, 4, 5, 12, 13].includes(i)));
    g.transform(...m2); g.rotate(-0.17); g.fillStyle = LEAVES[color][1]; g.fill(leafPath(bend2));
    g.restore();
    g.save(); g.transform(...m); g.strokeStyle = LEAVES[color][1]; g.lineWidth = 15 / 411; g.lineCap = "round"; g.stroke(ribPath(bend)); g.restore();
  }
  const turned = (a, L, x = 0, y = 0) => [Math.cos(a) * L, Math.sin(a) * L, -Math.sin(a) * L, Math.cos(a) * L, x, y];
  function fan(g, x, y, L, angles, bends = [0, 0, 0]) {
    const m = angles.map((a) => turned(a, L, x, y));
    for (let i = 0; i < 3; i++) { leaf(g, m[i], i, bends[i]); if (i < 2) shade(g, m[i], bends[i], m[i + 1], bends[i + 1], i); }
  }

  // ---- Faces
  const blink = (t, off = 0) => { const p = (t + off) % 3.3; return p < 0.16 ? Math.abs(p - 0.08) / 0.08 : 1; };
  function eye(g, x, y, r, p, side = 1, off = 0) {
    g.save(); g.translate(x + p.look[0] * r * 0.4, y + p.look[1] * r * 0.4);
    if (p.happy > 0.5) {
      g.strokeStyle = INK; g.lineWidth = r * 0.42; g.lineCap = "round";
      g.beginPath(); g.arc(0, r * 0.35, r * 0.85, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    } else {
      g.save(); g.scale(1, Math.max(0.1, blink(p.t, off)));
      g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, r * 0.88, r * 1.12, 0, 0, TAU); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(r * 0.28, -r * 0.42, r * 0.33, 0, TAU); g.arc(-r * 0.3, r * 0.42, r * 0.15, 0, TAU); g.fill();
      g.restore();
      if (p.sad > 0.05) {
        g.globalAlpha *= p.sad; g.strokeStyle = INK; g.lineWidth = r * 0.3; g.lineCap = "round";
        g.beginPath(); g.moveTo(-side * r * 0.9, -r * 2); g.lineTo(side * r * 0.8, -r * 1.55); g.stroke();
      }
    }
    g.restore();
  }
  function mouth(g, x, y, w, p) {
    g.save(); g.translate(x, y); g.strokeStyle = INK; g.fillStyle = "#8c2f1d"; g.lineWidth = w * 0.22; g.lineCap = g.lineJoin = "round";
    const open = Math.max(p.happy, p.wave * 0.7, p.fly * 0.55), curve = lerp(w * 0.5, -w * 0.4, p.sad);
    const lips = new Path2D(); lips.moveTo(-w / 2, p.sad * w * 0.2);
    if (open > 0.3 && p.sad < 0.3) {
      lips.quadraticCurveTo(0, w * 0.12, w / 2, 0); lips.bezierCurveTo(w * 0.45, w * open * 1.05, -w * 0.45, w * open * 1.05, -w / 2, 0); lips.closePath(); g.fill(lips);
      g.save(); g.clip(lips); oval(g, 0, w * open * 0.85, w * 0.32, w * 0.3, "#ff8f7a"); g.restore(); g.lineWidth = w * 0.14;
    } else lips.quadraticCurveTo(0, curve, w / 2, p.sad * w * 0.2);
    g.stroke(lips); g.restore();
  }
  const oval = (g, x, y, rx, ry, color, a = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
  const limb = (g, a, c, b, width, color) => { g.strokeStyle = color; g.lineWidth = width; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...c, ...b); g.stroke(); };
  const hop = (p, off = 0) => -Math.abs(Math.sin(p.t * 6.5 + off)) * 34 * p.happy;
  const stretch = (g, p) => g.scale(1 + p.squash * 0.16, 1 - p.squash * 0.16);

  // ---- Sprout: the logo's three leaves are rooted in a band around its head and sweep back over it
  const SKIN = "#fbe6c2", EDGE = "#dcb077", BAND = "#5a3420";
  const smooth = (x, a, b) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
  // The band's middle line, from the back of the head (0) to the front (1)
  const BAND_LINE = [[-80, -99], [-26, -158], [74, -141]];
  const onBand = (f) => {
    const [a, c, b] = BAND_LINE, q = (i) => (1 - f) ** 2 * a[i] + 2 * f * (1 - f) * c[i] + f * f * b[i], d = (i) => 2 * (1 - f) * (c[i] - a[i]) + 2 * f * (b[i] - c[i]);
    return [q(0), q(1), Math.atan2(d(1), d(0))];
  };
  // The OpenAPI spec it carries, 96 by 122, around its middle
  function specSheet(g, t, wind) {
    const w = 48, h = 61, fold = 22, wave = Math.sin(t * 11) * 5 * wind;
    const sheet = new Path2D(`M${-w + 7} ${-h}H${w - fold}L${w} ${-h + fold}V${h - 7}Q${w} ${h} ${w - 7} ${h}Q0 ${h + wave} ${-w + 7} ${h}Q${-w} ${h} ${-w} ${h - 7}V${-h + 7}Q${-w} ${-h} ${-w + 7} ${-h}Z`);
    g.lineJoin = g.lineCap = "round";
    g.fillStyle = "#fff"; g.fill(sheet); g.strokeStyle = "#3b2013"; g.lineWidth = 3.5; g.stroke(sheet);
    const corner = new Path2D(`M${w - fold} ${-h}V${-h + fold}H${w}Z`); g.fillStyle = "#ffd9b8"; g.fill(corner); g.stroke(corner);
    g.fillStyle = "#1a1a1a"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "700 19px Inter, -apple-system, 'Helvetica Neue', sans-serif"; g.fillText("OpenAPI", 0, -24);
    [["#34a853", 38], ["#ff791a", 28], ["#3b82f6", 34]].forEach(([color, len], i) => {
      const y = 0 + i * 18;
      g.fillStyle = color; g.beginPath(); g.roundRect(-37, y - 5, 22, 10, 4); g.fill();
      g.fillStyle = "#c9ced8"; g.beginPath(); g.roundRect(-9, y - 3, len, 6, 3); g.fill();
    });
  }
  function sprout(g, pose) {
    const p = { ...REST, ...pose }, { t, fly, sad, happy, wave } = p, speed = Math.abs(p.lean) * fly;
    const breath = Math.sin(t * 2.4) * 2 * (1 - fly), rush = lerp(0.35, 1, speed) * fly;
    const turn = 1 - 2 * smooth(-p.lean * fly, 0.02, 0.2) || 0.01;
    g.save(); g.scale(turn, 1); // it turns round to travel left
    g.translate(0, hop(p) + Math.sin(t * 9) * 4 * fly); stretch(g, p);
    g.translate(0, -90); g.rotate(rush * 0.42 + Math.sin(t * 1.5) * 0.015); g.translate(0, 90);

    // Scarf tails, behind everything
    for (const k of [1, 0]) {
      const wind = Math.max(fly, happy * 0.4), f = Math.sin(t * (3 + wind * 10) - k * 0.9), len = lerp(50, 104, wind) - k * 16;
      const tip = [-62 - len * lerp(0.85, 1, wind), lerp(-24 - k * 14, -62 + k * 26, wind) + f * lerp(2, 11, wind)], mid = [-62 - len * 0.5, lerp(-46, -66 + k * 12, wind) - f * lerp(1, 10, wind)];
      g.fillStyle = k ? "#c4540a" : "#e8690f"; g.beginPath(); g.moveTo(-54, -64); g.quadraticCurveTo(mid[0], mid[1] - 10, tip[0], tip[1] - 11); g.lineTo(tip[0] + 9, tip[1] + 1); g.lineTo(tip[0] + 3, tip[1] + 12); g.quadraticCurveTo(mid[0], mid[1] + 14, -50, -42); g.closePath(); g.fill();
    }
    for (const s of [-1, 1]) {
      const kick = -rush * 34 + fly * Math.sin(t * 8 + s * 1.4) * 6, foot = [s * 27 + 4 + kick, -8 + fly * 6];
      limb(g, [s * 26, -34], [s * 27, -18], foot, 17, EDGE); limb(g, [s * 26, -34], [s * 27, -18], foot, 13, SKIN);
      oval(g, foot[0] + 5, foot[1] + 1, 21, 11, "#e8690f", rush * 0.7); oval(g, foot[0] + 5, foot[1] - 1, 20, 9.5, "#ff791a", rush * 0.7);
    }
    // Where the spec is, by mood; the hand holds its lower corner
    const hold = [0, 1, 2].map((i) => {
      const calm = [118, -67 + breath, 0.1 + Math.sin(t * 1.7) * 0.02], air = [138, -104 + Math.sin(t * 9) * 4, 0.12 - rush * 0.42 + Math.sin(t * 11) * 0.05], high = [126, -128, 0.16 + Math.sin(t * 13) * 0.07], low = [114, -73, 0.3], hello = [130, -116, 0.1 + Math.sin(t * 9) * 0.24];
      return lerp(lerp(lerp(lerp(calm[i], low[i], sad), hello[i], wave), air[i], fly), high[i], happy * (1 - fly));
    });
    const grip = [hold[0] - Math.cos(hold[2]) * 34 - Math.sin(hold[2]) * 44, hold[1] - Math.sin(hold[2]) * 34 + Math.cos(hold[2]) * 44];
    const arm = (s) => {
      const up = s > 0 ? Math.max(happy, wave) : happy, flap = s > 0 && wave > happy ? Math.sin(t * 13) * 13 * wave : Math.sin(t * 13 + s) * 5 * happy;
      const rest = [s * (88 - sad * 12), -26 + sad * 6 + breath], air = s > 0 ? [112, -78 + Math.sin(t * 9) * 4] : [-88, -28 + Math.sin(t * 9) * 4], high = [s * 116 + flap, -112];
      const free = [0, 1].map((i) => lerp(lerp(rest[i], air[i], fly), high[i], up)), hand = s > 0 ? free.map((v, i) => lerp(v, grip[i], p.spec)) : free;
      for (const [grow, color] of [[2.5, EDGE], [0, SKIN]]) { limb(g, [s * 58, -58], [s * (86 + up * 16), lerp(-56, -58, up)], hand, 18 + grow * 2, color); oval(g, ...hand, 12 + grow, 12 + grow, color); }
    };
    if (happy < 0.3) arm(-1); // raised, it is drawn over the leaves, below
    arm(1);

    const body = new Path2D(`M2 ${-184 + breath}C54 ${-184 + breath} 80 -140 82 -98C84 -44 50 -18 0 -18C-50 -18 -86 -44 -84 -98C-82 -142 -48 ${-184 + breath} 2 ${-184 + breath}Z`);
    const skin = g.createRadialGradient(14, -122, 8, 0, -95, 108);
    skin.addColorStop(0, "#fffaf0"); skin.addColorStop(0.6, "#fff0d6"); skin.addColorStop(1, "#f3d3a0");
    const paint = () => { g.fillStyle = skin; g.fill(body); g.strokeStyle = EDGE; g.lineWidth = 3; g.stroke(body); };
    paint();

    const below = new Path2D(); below.moveTo(-140, -20); below.lineTo(-140, BAND_LINE[0][1]);
    for (let i = 0; i <= 20; i++) { const [x, y] = onBand(i / 20); below.lineTo(x, y + breath); }
    below.lineTo(140, -141); below.lineTo(140, -20); below.lineTo(-140, -20); below.closePath();
    // The leaves, at the logo's own angles (left, up-left, up), drawn over the head; the band covers their roots
    const L = 204 * (1 + happy * 0.04), flutter = lerp(1.6, 13, fly);
    const angles = [-90, -45, 0].map((a, i) => (a + 8 + Math.sin(t * flutter - i * 0.7) * lerp(1.6, 5, fly) - rush * [14, 32, 56][i] + happy * [7, 3, 4][i] + Math.sin(t * 13 + i) * 3 * happy - sad * [20, 28, 26][i]) * RAD);
    const bends = [0, 1, 2].map((i) => Math.sin(t * flutter - 0.8 - i * 0.7) * lerp(0.05, 0.16, fly) - rush * 0.28 - sad * [0.5, 0.75, 0.95][i] + happy * 0.1);
    // What the leaves leave bare is a green cap, like the one a seedling's leaves grow from
    const above = new Path2D("M-140 -240H140V-20H-140Z"); above.addPath(below);
    g.save(); g.clip(above, "evenodd"); g.fillStyle = "#99aa52"; g.fill(body); g.strokeStyle = "#7d8d3c"; g.lineWidth = 3; g.stroke(body); g.restore();
    fan(g, 6, -106 + breath, L, angles, bends);

    // The face again, below the band
    if (happy >= 0.3) arm(-1);
    const face = new Path2D(below); face.rect(-140, -20.5, 280, 40);
    g.save(); g.clip(face); paint(); g.restore();
    const strip = new Path2D();
    for (let i = 0; i <= 24; i++) { const [x, y] = onBand(i / 24); if (i) strip.lineTo(x, y + breath); else strip.moveTo(x, y + breath); }
    g.lineCap = "round"; g.lineJoin = "round";
    g.save(); g.clip(below); g.clip(body); g.translate(0, 5); g.strokeStyle = "rgba(160,96,40,.28)"; g.lineWidth = 29; g.stroke(strip); g.restore();
    // It wraps round the head, so it ends just past the outline
    const wrap = new Path2D(); wrap.addPath(body, new DOMMatrix().translate(0, -100).scale(1.06, 1.06).translate(0, 100));
    g.save(); g.clip(wrap); g.lineCap = "square";
    g.strokeStyle = "#3b2013"; g.lineWidth = 30; g.stroke(strip); g.strokeStyle = BAND; g.lineWidth = 25; g.stroke(strip); g.restore();
    // The logo's brackets are the band's pattern
    [0.36, 0.48, 0.7, 0.82].forEach((f, i) => {
      const [x, y, a] = onBand(f), s = i % 2 ? 1 : -1;
      g.save(); g.translate(x, y + breath); g.rotate(a); g.strokeStyle = i % 2 ? "#ff791a" : "#ffc73b"; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-3 * s, -6.5); g.lineTo(3 * s, 0); g.lineTo(-3 * s, 6.5); g.stroke(); g.restore();
    });
    const [kx, ky] = onBand(0.13);
    oval(g, kx, ky + breath, 18, 18, "#3b2013"); oval(g, kx, ky + breath, 15.5, 15.5, "#ffc73b"); oval(g, kx, ky + breath, 9, 9, "#ff791a"); oval(g, kx - 2.5, ky - 3 + breath, 2.8, 2.8, "#ffe3a3");

    const fx = 17 + p.look[0] * 5, fy = p.look[1] * 3 + breath * 0.6;
    for (const s of [-1, 1]) { oval(g, s * 45 + fx - 3, -76 + fy, s > 0 ? 10 : 13, 8, "rgba(255,121,26,.36)"); eye(g, s * 26 + fx, -98 + fy, s > 0 ? 12.5 : 13.5, { ...p, sad: 0 }, s); }
    if (sad > 0.05) { g.save(); g.globalAlpha *= sad; for (const s of [-1, 1]) limb(g, [s * 36 + fx, -114 + fy], [s * 28 + fx, -118 + fy], [s * 18 + fx, -121 + fy], 4, INK); g.restore(); }
    mouth(g, fx + 1, -80 + fy, 23, p);

    // Scarf
    g.save(); g.clip(body);
    g.fillStyle = "#d9600a"; g.fill(new Path2D("M-96 -76C-50 -42 50 -42 96 -76L96 -44C50 -16 -50 -16 -96 -44Z"));
    g.fillStyle = "#ff791a"; g.fill(new Path2D("M-96 -76C-50 -42 50 -42 96 -76L96 -53C50 -24 -50 -24 -96 -53Z")); g.restore();
    oval(g, -62, -53, 13, 12, "#d9600a"); oval(g, -63, -55, 11, 10, "#ff8f3f");
    if (p.spec > 0.01) {
      g.save(); g.translate(hold[0], hold[1]); g.rotate(hold[2]); g.scale(p.spec * Math.sign(turn), p.spec); // its text stays readable when Sprout turns round
      specSheet(g, t, Math.max(fly, happy * 0.4)); g.restore();
      // The thumb and fingers over the sheet
      g.save(); g.globalAlpha *= clamp(p.spec * 2 - 1); oval(g, ...grip, 14.5, 14.5, EDGE); oval(g, ...grip, 12, 12, SKIN); g.restore();
    }
    g.restore();
  }

  // ---- A short story to try it in: from step to step of a workflow, one call fails and is tried again
  const LENGTH = 14;
  const soft = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const during = (t, a, b, f = 0.25) => soft(t, a, a + f) * (1 - soft(t, b - f, b));
  const STEPS = [
    { x: 400, y: 690, name: "pickDrink", call: "GET /drinks", ok: 2.3 },
    { x: 960, y: 790, name: "placeOrder", call: "POST /orders", ok: 4.9 },
    { x: 1520, y: 690, name: "pay", call: "POST /payment", fail: 7.2, again: 8.9, ok: 9.7 },
  ];
  const FLIGHTS = [[0, 1.6, [-260, 260], [400, 690], 60], [3, 4.4, [400, 690], [960, 790], 250], [5.5, 6.9, [960, 790], [1520, 690], 250], [12.1, 13.8, [1520, 690], [2250, 120], 40]];
  function storyPose(t) {
    let at = FLIGHTS[0][2], fly = 0, lean = 0, squash = 0;
    for (const [a, b, from, to, arc] of FLIGHTS) {
      if (t < a) { squash += soft(t, a - 0.28, a - 0.08) * (1 - soft(t, a - 0.08, a)); break; }
      const place = (q) => { const f = soft(q, a, b); return [lerp(from[0], to[0], f), lerp(from[1], to[1], f) - Math.sin(f * Math.PI) * arc]; };
      at = place(t); lean = clamp((place(t + 0.03)[0] - place(t - 0.03)[0]) / 40, -1, 1);
      const first = a === 0, last = b > 13;
      fly = (first ? 1 : soft(t, a, a + 0.3)) * (last ? 1 : 1 - soft(t, b - 0.28, b));
      const f = soft(t, a, b + 0.1);
      squash = t > b && !last ? Math.sin(Math.min(1, (t - b) / 0.42) * TAU) * (1 - Math.min(1, (t - b) / 0.42)) * 1.3 : -0.35 * Math.sin(f * Math.PI);
    }
    const sad = during(t, 7.3, 9.6, 0.3);
    return { at, pose: { t, fly, lean, squash, sad, wave: during(t, 1.75, 2.85), happy: Math.max(during(t, 4.85, 5.35, 0.12), during(t, 9.7, 11.8)), look: [0.5 * (during(t, 2.7, 3.1) + during(t, 5.2, 5.6)), 0.6 * sad] } };
  }
  function story(g, t, dark = true, spec = 0) {
    const W = 1920, H = 1080; t = ((t % LENGTH) + LENGTH) % LENGTH;
    const back = g.createRadialGradient(W / 2, 470, 0, W / 2, 470, W * 0.62);
    back.addColorStop(0, dark ? "#17203a" : "#ffffff"); back.addColorStop(1, dark ? "#080d1a" : "#eef1f6");
    g.fillStyle = back; g.fillRect(0, 0, W, H);
    g.lineCap = "round"; g.lineWidth = 8;
    STEPS.slice(1).forEach((s, i) => {
      const f = STEPS[i], [a, b] = FLIGHTS[i + 1], A = [f.x + 190, f.y + 65], B = [s.x - 190, s.y + 65], done = soft(t, a, b);
      const line = new Path2D(`M${A}C${A[0] + 90} ${A[1]} ${B[0] - 90} ${B[1]} ${B}`);
      g.strokeStyle = dark ? "#2b3754" : "#d3dae6"; g.stroke(line);
      if (done > 0) { g.save(); g.setLineDash([done * 260, 999]); g.strokeStyle = "#ff791a"; g.stroke(line); g.restore(); }
    });
    for (const s of STEPS) {
      const ok = t >= s.ok, bad = s.fail && t >= s.fail && t < s.again, wait = s.again && t >= s.again && !ok;
      const color = ok ? "#34d399" : bad ? "#f87171" : wait ? "#f5a524" : dark ? "#3a486b" : "#c6cfde";
      const shake = bad ? Math.sin((t - s.fail) * 50) * 9 * Math.max(0, 1 - (t - s.fail) * 2.5) : 0;
      g.save(); g.translate(s.x + shake, s.y); g.beginPath(); g.roundRect(-190, 0, 380, 130, 22);
      g.fillStyle = dark ? "#121a2e" : "#fff"; g.fill(); g.lineWidth = 5; g.strokeStyle = color; g.stroke();
      g.textBaseline = "middle"; g.fillStyle = dark ? "#e8edf6" : "#1a1a1a"; g.font = "600 34px Inter, -apple-system, 'Helvetica Neue', sans-serif"; g.fillText(s.name, -160, 46);
      g.fillStyle = dark ? "#94a3b8" : "#5b6577"; g.font = "24px 'JetBrains Mono', 'SF Mono', Menlo, monospace"; g.fillText(s.call, -160, 90);
      if (ok || bad || wait) { g.fillStyle = color; g.textAlign = "right"; g.font = "600 28px 'JetBrains Mono', 'SF Mono', Menlo, monospace"; g.fillText(ok ? "200" : bad ? "503" : "retry", 162, 46); g.textAlign = "left"; }
      g.restore();
    }
    const { at, pose } = storyPose(t), under = STEPS.find((s) => Math.abs(s.x - at[0]) < 150);
    if (under) { const h = clamp((under.y - at[1]) / 180); g.save(); g.globalAlpha = 0.3 * (1 - h); oval(g, at[0], under.y + 2, 95 * (1 - h * 0.4), 9, "#000"); g.restore(); }
    // Streaks behind it while it is fast
    if (pose.fly > 0.5) for (let k = 0; k < 3; k++) {
      const v = Math.abs(pose.lean), y = at[1] - 70 - k * 62, x = at[0] - 170 - ((k * 37) % 50);
      g.save(); g.globalAlpha = 0.55 * v * (pose.fly - 0.5) * 2; g.strokeStyle = LEAVES[k][0]; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 130 * v, y + 12); g.stroke(); g.restore();
    }
    g.save(); g.translate(...at); g.scale(1.2, 1.2); MASCOTS.sprout.draw(g, { ...pose, spec }); g.restore();
  }

  window.MASCOTS = { sprout: { draw: sprout } };
  window.MASCOT_STORY = { draw: story, length: LENGTH };
})();
