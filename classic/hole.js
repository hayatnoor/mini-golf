// Layouts and ball physics, in the pixels of a 624 x 350 screen (y runs down). No drawing here.
const W = 624, H = 350, R = 5, MAX_V = 540, CUP_R = 8;
const ease = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const hump = (a, b, v) => Math.sin(Math.PI * Math.max(0, Math.min(1, (v - a) / (b - a))));
function inPoly(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
const STAR = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9, r = [33, 23, 30, 25, 34, 22][i % 6]; return [214 + r * Math.cos(a), 206 + r * Math.sin(a)]; });
const iceEdge = x => 112 + 7 * Math.sin(x / 17) + (x > 380 ? (x - 380) * -0.02 : 0);
const toCup = (h, x, y) => Math.atan2(h.cups[0].y - y, h.cups[0].x - x);
const go = (x, y, a, v) => ({ x, y, vx: v * Math.cos(a), vy: v * Math.sin(a) });
const wave = (t, period, a, b) => a + (b - a) * (0.5 - 0.5 * Math.cos(t * 2 * Math.PI / period));
// Moving things shared by the physics here and the drawing in art-front.js
const mouthOpen = t => { const u = t / 3 % 1; return ease(0, 0.08, u) * (1 - ease(0.56, 0.64, u)); };
const wrapperTilt = t => 0.16 * Math.sin(t * 1.1);
const tubeTilt = t => -0.33 + 0.09 * Math.sin(t * 1.4);
const cueBalls = t => [[393, wave(t, 2.4, 45, 150)], [492, wave(t, 2.4, 150, 45)]];
const GUMBALLS = [[379, 180, '#e014e0', 0], [424, 90, '#f09a10', 1.1], [251, 88, '#10d828', 2.2]];
const gumSize = (t, phase) => { const u = (t + phase) / 3.3 % 1; return ease(0, 0.1, u) * (1 - ease(0.55, 0.65, u)); };
const ribbonRings = t => { const a = t * 1.5; return [[277, 170, 20 * Math.abs(Math.sin(t * 1.9))], [556 + 32 * Math.cos(a), 172 + 20 * Math.sin(a), 18 * Math.abs(Math.sin(t * 2.3 + 1))]]; };   // x, y, height off the ground
const bigMint = t => [wave(t, 6.4, 250, 492), 62, 30 * Math.abs(Math.sin(t * 2.6))];
const WHIRLS = [[178, 148], [359, 120], [567, 148]];
const whirlOpen = t => { const u = t / 4.6 % 1; return ease(0.1, 0.18, u) * (1 - ease(0.62, 0.7, u)); };
const RIVER = [[640, 78], [600, 58], [560, 36], [500, 20], [450, 14], [408, 22], [378, 46], [362, 84], [355, 123], [351, 157], [364, 198], [374, 224], [352, 238], [344, 262], [366, 300], [430, 356]];
const RIVER_AT = RIVER.reduce((o, p, i) => (o.push(i ? o[i - 1] + Math.hypot(p[0] - RIVER[i - 1][0], p[1] - RIVER[i - 1][1]) : 0), o), []);
const RAFT_V = 62, RAFT_GAP = 105, DOCK = RIVER_AT[11], RIVER_LEN = RIVER_AT[RIVER.length - 1];
function river(s) { let i = 1; while (i < RIVER.length - 1 && RIVER_AT[i] < s) i++; const k = (s - RIVER_AT[i - 1]) / (RIVER_AT[i] - RIVER_AT[i - 1]), a = RIVER[i - 1], b = RIVER[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
const rafts = t => { const n = Math.floor(RIVER_LEN / RAFT_GAP), L = n * RAFT_GAP; return Array.from({ length: n }, (_, i) => { const q = t * RAFT_V + i * RAFT_GAP; return { s: q % L, id: i }; }); };

/* greens: outlines of grass. Each edge i runs from p[i] to p[i+1]; `open` edges have no wall, `bare` ones have a wall but no painted rail
   walls: extra rails across the grass      island: a walled-off patch      cups, tees, aim: where to finish, start, and first point
   slope(x,y,t): downhill pull in px/s2     ice(x,y): slippery there?       candies: [x,y,r] solid bumpers
   movers(t): [x,y,r,vx,vy] solid just now  gate(b,t): a trip {time, exit(t), ride(t)?} if the ball has entered something
   Grass ends mean water: a ball off every green is a splash. */
const HOLES = [
  { name: 'Wintermint', par: 3, cups: [{ x: 128, y: 196 }], tees: [[533, 279], [547, 273], [562, 267]], aim: -1.72,
    green: [[99, 173], [193, 173], [193, 101], [271, 37], [482, 37], [561, 104], [590, 268], [505, 308], [466, 232], [472, 218], [461, 190], [472, 172],
      [456, 157], [458, 139], [435, 125], [393, 100], [359, 98], [330, 109], [308, 119], [287, 132], [287, 157], [282, 183], [282, 204], [292, 220], [296, 235], [311, 243], [235, 309], [99, 309]],
    slope: (x, y) => [0, x > 430 ? 150 * hump(118, 232, y) : x < 300 ? 110 * hump(112, 172, y) : 0],   // up to the ice, then down from it
    ice: (x, y) => y < iceEdge(x) || inPoly(STAR, x, y),
    gate(b) { if (b.vy > 0 && Math.hypot(b.x - 364, b.y - 101) < 13) return { time: 0.8, exit: () => go(275, 214, toCup(this, 275, 214), 200) }; },   // in at the summit, out by the cup
    goalie(t) {                                                // slides between the posts, pausing at each end
      const at = t => { const u = t / 2.1 % 2; return 414 + 68 * ease(0.12, 0.88, u < 1 ? u : 2 - u); }, x = at(t);
      return { x, y: 82, v: (at(t + 0.01) - x) / 0.01 };
    },
    movers(t) { const q = this.goalie(t); return [-13, -6.5, 0, 6.5, 13].map(d => [q.x + d, q.y, 5, q.v, 0, 'save']); } },
  { name: 'Wild cherry', par: 3, cups: [{ x: 448, y: 280 }], tees: [[542, 281], [555, 275], [570, 269]], aim: -1.75,
    green: [[592, 283], [587, 180], [590, 98], [545, 88], [484, 57], [367, 86], [278, 50], [262, 60], [230, 62], [205, 70], [170, 74], [140, 84], [116, 186], [118, 222], [140, 238],
      [154, 262], [153, 296], [165, 322], [183, 320], [205, 330], [235, 320], [262, 302], [312, 276], [322, 268], [337, 265], [354, 271], [366, 288], [385, 291], [400, 305], [403, 321],
      [482, 292], [454, 228], [468, 164], [406, 181], [402, 151], [495, 124], [513, 311]],
    island: [[248, 107], [342, 157], [349, 198], [216, 236]],
    candies: [[167, 157], [183, 157], [193, 162], [159, 174], [177, 175], [354, 108], [370, 108], [380, 111], [347, 124], [365, 125]].map(c => [...c, 7]),
    brick: x => 254 + (624 - x) * 0.36,
    slope(x, y) {
      if (x > 495) return [0, 150 * hump(130, 236, y)];        // ramp up from the tee
      const s = (x - 376) * 0.28 + (y - 169) * 0.96;           // hump-backed bridge over the channel
      if (x < 340 || x > 412 || Math.abs(s) > 34) return [0, 0];
      const f = 135 * Math.sin(Math.PI * s / 34); return [0.28 * f, 0.96 * f];
    } },
  { name: 'Fruit chew', par: 3, cups: [{ x: 332, y: 243 }], tees: [[534, 297], [550, 297], [566, 297]], aim: -1.6,
    greens: [{ p: [[499, 312], [493, 122], [595, 122], [603, 312]], bare: [1, 3] },
      { p: [[146, 84], [429, 30], [451, 107], [351, 127], [382, 273], [185, 313], [123, 277], [103, 143]], bare: [1] }],
    slope: (x, y) => [0, x > 480 ? 100 * hump(165, 285, y) : 0],
    bars: [[176, 188, 346, 95, 7]],                            // the row of gummies
    gate(b, t) {                                               // swallowed by the mouth, spat out of the wrapper
      if (b.x > 480 && b.y < 132 && b.vy < 0 && mouthOpen(t) > 0.6) { const v = 230 + 0.3 * -b.vy; return { time: 1, exit: t => { const a = Math.PI + wrapperTilt(t); return go(503 + 102 * Math.cos(a), 63 + 102 * Math.sin(a), a, v); } }; }
    } },
  { name: 'Butterscotch break', par: 4, cups: [{ x: 306, y: 293 }, { x: 527, y: 263 }], tees: [[118, 302], [134, 302], [150, 302]], aim: -1.15,
    greens: [{ p: [[98, 121], [184, 99], [204, 173], [183, 188], [182, 318], [86, 318]], bare: [1, 4] },
      { p: [[299, 33], [587, 33], [587, 162], [299, 162]], bare: [0, 1, 2, 3], table: true },
      { p: [[265, 219], [340, 206], [340, 199], [425, 199], [425, 302], [372, 302], [372, 308], [279, 323]], bare: [2] },
      { p: Array.from({ length: 40 }, (_, i) => [530 + 73 * Math.cos(i * Math.PI / 20), 265 + 67 * Math.sin(i * Math.PI / 20)]) }],
    slope: (x, y) => [0, x < 210 ? 110 * hump(165, 255, y) : 0],
    candies: [[359, 233, 17], [398, 241, 13], [381, 248, 10], [364, 266, 15], [396, 274, 19], [344, 273, 6]],
    movers: t => cueBalls(t).map(([x, y], i) => [x, y, 5.5, 0, (cueBalls(t + 0.01)[i][1] - y) / 0.01, 'candy']),
    gate(b, t) {
      if (b.x < 210) return b.vx > 0 && Math.hypot(b.x - 192, b.y - 134) < 17 ? { time: 0.6, exit: (v => t => go(306, 98, tubeTilt(t), v))(190 + 0.4 * b.vx) } : null;
      if (b.y > 170) return null;                              // pockets: the right-hand corners lead to the round green
      for (const [x, y, far] of [[301, 35], [442, 31], [585, 35, 1], [301, 160], [442, 164], [585, 160, 1]]) if (Math.hypot(b.x - x, b.y - y) < 11) return { time: 0.7, exit: () => far ? go(527, 208, Math.PI / 2, 150) : go(380, 207, Math.PI / 2 + 0.25, 150) };
    } },
  { name: 'Gumball grove', par: 4, cups: [{ x: 158, y: 183 }], tees: [[308, 308], [320, 297], [331, 286]], aim: -2.2,
    greens: [{ p: [[272, 14], [433, 14], [612, 165], [447, 322], [326, 222], [322, 227], [371, 268], [292, 343], [103, 171]], bare: [4, 5, 6] }],
    walls: [[[188, 249], [346, 108], [430, 182]], [[326, 223], [447, 324]]],
    slope: (x, y) => x > 535 ? [-85 * hump(535, 640, x), 0] : y < 62 ? [0, 75 * hump(-6, 62, y)] : [0, 0],   // banked ends
    movers: t => GUMBALLS.map(([x, y, , p]) => [x, y, 29 * gumSize(t, p), 0, 0, 'candy']).filter(m => m[2] > 1) },
  { name: 'Fruit ribbon', par: 3, cups: [{ x: 552, y: 266 }], tees: [[169, 243], [181, 254], [192, 265]], aim: -0.55,
    greens: [{ p: [[213, 134], [283, 134], [334, 193], [334, 239], [243, 239], [243, 332], [116, 210], [116, 197], [213, 197]], open: [1], bare: [5, 6] },
      { p: [[393, 14], [494, 14], [612, 108], [612, 300], [497, 300], [497, 117], [447, 117], [393, 55]], open: [6] }],
    slope: () => [0, 0],
    movers: t => ribbonRings(t).filter(q => q[2] < 9).map(([x, y]) => [x, y, 13, 0, 0, 'candy']),   // solid only near the ground
    gate(b) { if (b.x < 340 && b.vx > 0 && Math.hypot(b.x - 308, b.y - 168) < 16) { const v = Math.max(190, Math.hypot(b.vx, b.vy) * 0.85); return { time: 0.7, exit: () => go(450, 86, -0.35, v) }; } } },
  { name: 'Rolling mint', par: 3, cups: [{ x: 339, y: 160 }], tees: [[164, 274], [180, 274], [196, 274]], aim: -1.62,
    greens: [{ p: [[125, 289], [125, 93], [167, 50], [211, 22], [523, 22], [571, 50], [613, 93], [613, 264], [328, 264], [257, 202], [337, 131], [385, 174], [505, 174], [505, 125], [499, 110], [476, 103], [262, 103], [240, 109], [232, 122], [232, 289]], bare: [19] }],
    slope(x, y) {                                              // two banked corners and a ramp up to the cup
      const c = x < 238 && y < 120 ? [240, 112] : x > 500 && y < 120 ? [499, 112] : null;
      if (c) { const dx = c[0] - x, dy = c[1] - y, d = Math.hypot(dx, dy) || 1, w = hump(0.15, 1.42, Math.atan2(Math.abs(dy), Math.abs(dx))); return [85 * w * dx / d, 85 * w * dy / d]; }
      return [y > 165 && y < 264 ? 95 * hump(322, 388, x) : 0, 0];
    },
    movers: t => { const [x, y, z] = bigMint(t); return z < 9 ? [[x, y, 23, (bigMint(t + 0.01)[0] - x) / 0.01, 0, 'candy']] : []; } },
  { name: 'Sour swirl', par: 4, cups: [{ x: 467, y: 137 }], tees: [[495, 286], [508, 278], [521, 269]], aim: 3.0,
    greens: [{ p: [[458, 328], [458, 296], [274, 296], [140, 216], [140, 101], [274, 26], [470, 26], [604, 103], [604, 201], [553, 232], [281, 232], [224, 199], [224, 122], [298, 79], [431, 79], [521, 124], [521, 165], [313, 165], [313, 145],
      [306, 145], [306, 176], [530, 176], [530, 118], [433, 65], [297, 65], [215, 115], [215, 202], [280, 242], [555, 242], [612, 212], [612, 229]], bare: [0, 29, 30], spiral: true }],
    slope(x, y, t) {                                           // whirlpools drag the ball in while they are open
      const o = whirlOpen(t || 0); if (o < 0.5) return [0, 0];
      for (const [a, b] of WHIRLS) { const dx = a - x, dy = (b - y) * 1.6, d = Math.hypot(dx, dy); if (d < 32 && d > 0.5) return [260 * dx / d - 90 * dy / d, 260 * dy / d + 90 * dx / d]; }
      return [0, 0];
    },
    gate(b, t) {
      if (whirlOpen(t) > 0.5) for (const [x, y] of WHIRLS) if (Math.hypot(b.x - x, b.y - y) < 6) { const a = t * 7.3; return { time: 0.8, exit: () => go(x, y, a, 210) }; }
      if (b.vy < 0) for (const [x, y, up] of [[532, 247, 21], [508, 181, 21]]) if (Math.abs(b.x - x) < 9 && b.y > y - 3 && b.y < y + 3) { const q = { ...b }; return { time: 0.12, exit: () => ({ x: q.x, y: y - up, vx: q.vx * 0.9, vy: q.vy * 0.9 }) }; }   // arches go straight through the wall
    } },
  { name: 'Raft river', par: 3, cups: [{ x: 563, y: 283 }], tees: [[149, 267], [163, 275], [177, 282]], aim: -1.1,
    greens: [{ p: [[248, 42], [361, 42], [351, 62], [342, 103], [324, 133], [291, 133], [202, 292], [198, 310], [122, 268], [168, 106]], open: [1, 2, 3], bare: [6, 7] },
      { p: [[563, 72], [604, 107], [604, 316], [466, 316], [400, 266], [420, 258], [436, 248], [436, 205], [448, 192], [470, 182], [478, 172], [512, 172], [530, 140], [545, 112], [563, 106]], open: [7, 8], bare: [4, 5, 6, 9, 10, 11, 12, 13, 14] }],
    slope: (x, y) => [0, x < 330 ? 105 * hump(110, 215, y) : 0],
    gate(b, t) {
      if (b.x > 370 || b.vx <= 0) return null;
      if (Math.hypot(b.x - 348, b.y - 85) < 16) { const top = b.y < 85, v = 170 + 0.2 * b.vx; return { time: 1.1, exit: () => top ? go(550, 119, 2.1, v) : go(495, 180, 0.55, v) }; }   // the chute forks into two pipes
      if (inGreen(this, b.x, b.y)) return null;
      for (const q of rafts(t)) { const [x, y] = river(q.s); if (q.s < DOCK && Math.hypot(b.x - x, b.y - y) < 26) return { time: (DOCK - q.s) / RAFT_V + 0.4, ride: u => river(Math.min(DOCK, q.s + (u - t) * RAFT_V)), exit: () => go(443, 249, 0.12, 190) }; }
    } },
];
for (const h of HOLES) {
  h.candies = h.candies || []; h.greens = h.greens || [{ p: h.green }];
  h.edges = [...h.greens, { p: h.island || [] }].flatMap(q => q.p.map((a, i) => (q.open || []).includes(i) ? null : [...a, ...q.p[(i + 1) % q.p.length], 0]).filter(Boolean));
  for (const w of h.walls || []) w.slice(1).forEach((b, i) => h.edges.push([...w[i], ...b, 3.5]));
  for (const b of h.bars || []) h.edges.push(b);
}
const inGreen = (h, x, y) => h.greens.some(q => inPoly(q.p, x, y)) && !(h.island && inPoly(h.island, x, y));
// The tees sit on a line; back(b) is how far behind it the ball is, and across(b) how far along it.
for (const h of HOLES) { const [a, m, c] = h.tees, L = Math.hypot(c[0] - a[0], c[1] - a[1]); let n = [(c[1] - a[1]) / L, -(c[0] - a[0]) / L]; if (n[0] * Math.cos(h.aim) + n[1] * Math.sin(h.aim) > 0) n = [-n[0], -n[1]]; h.out = n; h.along = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; }
const atTee = (h, b) => { const [, m] = h.tees, dx = b.x - m[0], dy = b.y - m[1]; return dx * h.out[0] + dy * h.out[1] > -10 && Math.abs(dx * h.along[0] + dy * h.along[1]) < 55; };
function bounce(b, ax, ay, bx, by, rad, e, vx = 0, vy = 0) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, k = L ? Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / L)) : 0;
  let nx = b.x - ax - dx * k, ny = b.y - ay - dy * k; const d = Math.hypot(nx, ny), min = rad + R;
  if (d >= min || !d) return 0;
  nx /= d; ny /= d; b.x += nx * (min - d); b.y += ny * (min - d);
  const vn = (b.vx - vx) * nx + (b.vy - vy) * ny; if (vn >= 0) return 0;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return -vn;
}
const side = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
const crosses = (e, x0, y0, x1, y1) => side(...e.slice(0, 4), x0, y0) * side(...e.slice(0, 4), x1, y1) < 0 && side(x0, y0, x1, y1, e[0], e[1]) * side(x0, y0, x1, y1, e[2], e[3]) < 0;
// One small step. Returns 'cup' (with b.cup set), 'splash', a trip from gate(), or null; hear(kind, speed) is told about knocks.
function step(h, b, t, dt, hear) {
  const x0 = b.x, y0 = b.y, [px, py] = h.slope(b.x, b.y, t), f = h.ice && h.ice(b.x, b.y) ? 32 : 105; let v = Math.hypot(b.vx, b.vy);
  if (v <= f * dt && Math.hypot(px, py) < f) b.vx = b.vy = 0;
  else { b.vx += px * dt; b.vy += py * dt; v = Math.hypot(b.vx, b.vy); const k = v ? Math.max(0, v - f * dt) / v : 0; b.vx *= k; b.vy *= k; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  let i; if (h.movers) for (const m of h.movers(t)) if ((i = bounce(b, m[0], m[1], m[0], m[1], m[2], 0.7, m[3], m[4])) > 5 && hear) hear(m[5], i);
  for (const c of h.candies) if ((i = bounce(b, c[0], c[1], c[0], c[1], c[2], 0.8)) > 12 && hear) hear('candy', i);
  for (const e of h.edges) if ((i = bounce(b, ...e, 0.74)) > 12 && hear) hear('rail', i);
  for (const e of h.edges) if (crosses(e, x0, y0, b.x, b.y)) { b.x = x0; b.y = y0; b.vx *= -0.3; b.vy *= -0.3; break; }   // squeezed against a wall: stay put
  v = Math.hypot(b.vx, b.vy);
  const trip = h.gate && h.gate(b, t); if (trip) return trip;
  for (const c of h.cups) { const cx = c.x - b.x, cy = c.y - b.y, d = Math.hypot(cx, cy); if (d < CUP_R) { if (v < 250 * (1 - 0.5 * d / CUP_R)) { b.cup = c; return 'cup'; } b.vx += cx * 90 * dt; b.vy += cy * 90 * dt; } }
  return inGreen(h, b.x, b.y) ? null : 'splash';
}
const speed = p => 50 + (MAX_V - 50) * p;
