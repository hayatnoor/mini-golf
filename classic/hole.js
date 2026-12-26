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

// Back nine
const furnaceFire = t => { const u = t / 2.8 % 1; return ease(0.52, 0.58, u) * (1 - ease(0.94, 1, u)); };
const POSTS = [[182, 107], [344, 71], [533, 100], [312, 130], [412, 133], [493, 181], [217, 193]], PITCHER = [354, 186];
const seesaws = t => [0, 0.5].map((lag, i) => { const u = (t - lag) / 3 % 1, k = u < 0 ? u + 1 : u; return { x: i ? 485 : 252, y: 47, a: 0.21 * (1 - 2 * (ease(0.4, 0.5, k) - ease(0.9, 1, k))) }; });
const rollY = t => { const u = t / 2.6 % 1; return 38 + 21 * (ease(0.4, 0.55, u) - ease(0.85, 1, u)); };
const FERRY = 6, ferry = t => { const k = ease(0.08, 0.44, t / FERRY % 1) - ease(0.56, 0.92, t / FERRY % 1); return [212 + 210 * k, 122 + 3 * k, k]; };   // out to the long pier and back
const SWIRLS = [[362, 49, 0], [476, 243, 0.9], [427, 282, 1.7]], swirl = (t, p) => { const u = (t + p) / 2.7 % 1; return ease(0, 0.14, u) * (1 - ease(0.42, 0.56, u)); };
const CREAM = [[60, -30], [66, 60], [96, 130], [150, 168], [225, 206], [290, 212], [345, 188], [400, 166], [455, 166], [500, 166], [545, 158], [592, 142], [660, 128]];
const CREAM_AT = CREAM.reduce((o, p, i) => (o.push(i ? o[i - 1] + Math.hypot(p[0] - CREAM[i - 1][0], p[1] - CREAM[i - 1][1]) : 0), o), []), HOP = CREAM_AT[8];
function cream(s) { let i = 1; while (i < CREAM.length - 1 && CREAM_AT[i] < s) i++; const k = (s - CREAM_AT[i - 1]) / (CREAM_AT[i] - CREAM_AT[i - 1]), a = CREAM[i - 1], b = CREAM[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
const fruits = t => { const L = CREAM_AT[CREAM.length - 1]; return [0, 1, 2].map(i => ({ s: (t * 78 + i * L / 3) % L, id: i })); };
const FACES = [[158, 40, 23], [306, 60, 25], [517, 52, 32], [592, 150, 23], [246, 188, 27]];
const gateUp = t => { const u = t / 3.4 % 1; return ease(0, 0.08, u) * (1 - ease(0.74, 0.82, u)); };       // candy arches: 1 is open
const planks = t => { const u = t / 5 % 1; return ease(0.02, 0.1, u) * (1 - ease(0.72, 0.8, u)); };        // sliding bridge: 1 is across
// A ball off a ramp sails d pixels over anything but the outer rails.
function fly(h, b, d, time, slow = 0.5, height = 34) {
  const v = Math.hypot(b.vx, b.vy), ux = b.vx / v, uy = b.vy / v, x0 = b.x, y0 = b.y; let k = 4;
  while (k < d && !h.edges.slice(0, h.rim).some(e => crosses(e, x0 + ux * (k - 4), y0 + uy * (k - 4), x0 + ux * (k + 8), y0 + uy * (k + 8)))) k += 4;
  const t0 = b.t; k = Math.max(0, k - 4);
  return { time, land: [x0 + ux * k, y0 + uy * k], ride: t => { const u = Math.max(0, Math.min(1, (t - t0) / time)); return [x0 + ux * k * u, y0 + uy * k * u, height * 4 * u * (1 - u)]; }, exit: () => ({ x: x0 + ux * k, y: y0 + uy * k, vx: ux * v * slow, vy: uy * v * slow }) };
}
// The end of a tube the ball is rolling into, if any: tube is {x, y, a} and half its length
function through(b, q, half, wide, time) {
  const c = Math.cos(q.a), s = Math.sin(q.a);
  for (const e of [-1, 1]) if (b.vx * e < 0 && Math.abs(b.x - q.x - e * half * c) < 7 && Math.abs(b.y - q.y - e * half * s) < wide) { const v = Math.max(170, 0.9 * Math.hypot(b.vx, b.vy)); return { time, exit: () => go(q.x - e * (half + 9) * c, q.y - e * (half + 9) * s, q.a + (e > 0 ? Math.PI : 0), v) }; }
  return null;
}

/* greens: outlines of grass. Each edge i runs from p[i] to p[i+1]; `open` edges have no wall, `bare` ones have a wall but no painted rail
   walls: extra rails across the grass      island: a walled-off patch      cups, tees, aim: where to finish, start, and first point
   slope(x,y,t): downhill pull in px/s2     ice(x,y): slippery there?       candies: [x,y,r] solid bumpers
   movers(t): [x,y,r,vx,vy] solid just now  gate(b,t): a trip {time, exit(t), ride(t)?} if the ball has entered something
   deck(x,y,t): somewhere off the grass that will hold the ball just now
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
  { name: 'Glacier bend', par: 3, cups: [{ x: 234, y: 288 }], tees: [[392, 275], [407, 275], [423, 275]], aim: -1.2,
    greens: [{ p: [[338, 290], [402, 160], [430, 146], [449, 108], [438, 78], [404, 70], [368, 50], [318, 46], [276, 60], [270, 92], [284, 118], [281, 172], [263, 216], [263, 312], [152, 312], [143, 286], [124, 278], [122, 217], [122, 126], [162, 45], [240, 42], [252, 20], [552, 20], [562, 44], [602, 52], [602, 126], [466, 290]], bare: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 19, 20, 22, 23, 26] }],
    slope: (x, y) => [0, x < 268 ? 45 * hump(125, 219, y) : x > 330 ? 65 * hump(150, 262, y) : 0],
    candies: [[522, 92, 16]] },
  { name: 'Frost furnace', par: 4, cups: [{ x: 361, y: 143 }], tees: [[519, 296], [533, 296], [549, 296]], aim: -1.55,
    greens: [{ p: [[488, 311], [488, 92], [580, 92], [580, 311]], bare: [1, 3] },
      { p: [[97, 331], [97, 176], [116, 174], [121, 158], [152, 136], [143, 86], [170, 82], [186, 112], [212, 86], [234, 98], [208, 140], [206, 152], [268, 156], [304, 160], [338, 178], [336, 150], [322, 138], [334, 122], [446, 122], [446, 274], [371, 274], [318, 331]], bare: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] }],
    slope: (x, y) => [0, x > 480 ? 110 * hump(150, 255, y) : x < 240 ? 90 * hump(80, 170, y) : x > 325 ? 55 * hump(172, 226, y) : 0],
    ice: (x, y) => x < 480 && x < 340 - (y - 178) * 0.84 + 14 * Math.sin((y - 178) / 48.7) && !(x > 318 && y < 176),
    movers: t => furnaceFire(t) > 0.3 ? [[520, 100, 10, 0, 60, 'save'], [549, 100, 10, 0, 60, 'save']] : [],
    gate(b) { if (b.x > 480 && b.vy < 0 && b.y < 107) for (const x of [520, 549]) if (Math.abs(b.x - x) < 11) { const v = 120 - 0.15 * b.vy; return { time: 1.5, exit: () => x < 530 ? go(160, 100, 1.45, v) : go(214, 104, 1.95, v) }; } } },
  { name: 'Strawberry stadium', par: 4, cups: [{ x: 544, y: 156 }], tees: [[341, 320], [356, 320], [372, 320]], aim: -1.57,
    greens: [{ p: [[337, 334], [98, 160], [124, 98], [190, 50], [268, 20], [350, 8], [432, 16], [512, 44], [584, 94], [612, 160], [373, 334]], bare: [10] }],
    walls: [[[215, 239], [318, 172]], [[392, 172], [497, 242]], [[171, 208], [206, 160]], [[248, 128], [300, 106], [355, 97], [410, 102], [460, 118], [500, 146], [524, 172], [542, 204]]],
    slope: () => [0, 0], candies: POSTS.map(p => [...p, 8]),
    gate(b, t) {
      for (const [x, y, ox, oy, a] of [[278, 273, 150, 150, -0.5], [430, 276, 440, 44, 0.3]]) if (Math.hypot(b.x - x, b.y - y) < 9) return { time: 0.9, exit: () => go(ox, oy, a, 130) };   // dugouts lead to the outfield
      const v = Math.hypot(b.vx, b.vy); if (b.vy > -110 || v < 170 || Math.abs(b.x - 355) > 34 || b.y > 246 || b.y < 232) return null;
      b.t = t; const f = fly(this, b, (0.55 + (v - 170) / 500) * 0.62 * v, 0.55 + (v - 170) / 500), [x1, y1] = f.land, k = (PITCHER[1] - 14 - b.y) / (b.vy || -1), pass = Math.abs(b.x + b.vx * k - PITCHER[0]) < 15;
      const by = pass ? PITCHER : POSTS.find(p => Math.hypot(p[0] - x1, p[1] - y1) < 17); if (!by) return f;
      const home = this.tees[1], x0 = b.x, y0 = b.y, T = pass ? 0.35 : f.time;                      // caught, and thrown back home
      return { time: T + 1.1, out: true, ride: u => { const a = (u - t) / T, c = Math.max(0, Math.min(1, (u - t - T - 0.35) / 0.7)); return a < 1 ? [x0 + (by[0] - x0) * a, y0 + (by[1] - y0) * a, 22 * a + (pass ? 0 : 90 * a * (1 - a))] : [by[0] + (home[0] - by[0]) * c, by[1] + (home[1] - by[1]) * c, 22 * (1 - c) + 80 * c * (1 - c)]; }, exit: () => ({ x: home[0], y: home[1], vx: 0, vy: 0 }) };
    } },
  { name: 'Sorbet see-saws', par: 3, cups: [{ x: 380, y: 215 }], tees: [[143, 292], [158, 292], [173, 292]], aim: -1.57,
    greens: [{ p: [[112, 306], [112, 92], [152, 28], [573, 28], [610, 80], [610, 270], [566, 305], ...Array.from({ length: 25 }, (_, i) => { const a = 1.62 + i * 4.6 / 24; return [381 + 95 * Math.cos(a), 213 + 92 * Math.sin(a)]; }), [478, 220], [512, 220], [512, 100], [208, 100], [208, 306]], bare: [36] }],
    bars: [230, 274, 463, 507].map(x => [x, 20, x, 106, 2]),   // two rock ridges, crossed only through the tubes
    slope(x, y) { const dx = 380 - x, dy = 215 - y, d = Math.hypot(dx, dy) || 1; if (d < 90) { const f = 70 * hump(36, 74, d); return [f * dx / d, f * dy / d]; } return [0, x < 210 ? 70 * hump(110, 270, y) : x > 512 ? 40 * hump(85, 215, y) : 0]; },
    gate(b, t) { if (b.y > 100) return null; for (const q of seesaws(t)) { const r = through(b, q, 56, 16, 0.45); if (r) return r; } } },
  { name: 'Ferry crossing', par: 3, cups: [{ x: 144, y: 270 }], tees: [[536, 291], [551, 291], [567, 291]], aim: -1.75,
    greens: [{ p: [[607, 306], [607, 70], [549, 13], [360, 13], [360, 72], [400, 84], [440, 84], [480, 78], [508, 96], [514, 140], [508, 190], [500, 226], [462, 244], [400, 256], [352, 276], [336, 292], [452, 292], [452, 306]], open: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], bare: [15, 16, 17] },
      { p: [[111, 176], [111, 62], [160, 13], [308, 13], [308, 72], [280, 80], [240, 84], [190, 76], [178, 100], [180, 150], [207, 176], [276, 151], [288, 164], [256, 232], [206, 284], [140, 318], [92, 258], [148, 206]], open: [3, 4, 5, 6, 7, 8, 9] },
      { p: [[504, 212], [438, 128], [416, 143], [482, 236]], open: [1, 3], bare: [0, 2], wood: true }],
    slope: (x, y) => [0, x < 290 ? 55 * hump(196, 246, y) : 0],
    gate(b, t) {
      const r = b.y < 84 && through(b, { x: 343, y: rollY(t), a: 0 }, 74, 17, 0.5); if (r) return r;
      if (b.x > 415 && b.x < 444 && b.y < 146 && b.y > 124 && ferry(t)[2] > 0.85) { const n = Math.ceil(t / FERRY) * FERRY; return { time: n - t, ride: u => { const [x, y] = ferry(Math.min(u, n)); return [x, y]; }, exit: () => go(184, 166, 1.85, 125) }; }   // all aboard
    } },
  { name: 'Three ponds', par: 3, cups: [{ x: 549, y: 86 }], tees: [[174, 312], [189, 312], [205, 312]], aim: -1.0,
    greens: [{ p: [[138, 326], [138, 302], [114, 286], [100, 258], [99, 222], [112, 202], [160, 190], [212, 160], [212, 132], [238, 102], [288, 76], [354, 65], [364, 48], [388, 30], [430, 17], [500, 12], [560, 22], [600, 52], [612, 96], [592, 138], [544, 162], [478, 170], [468, 196], [430, 222], [372, 234], [326, 237], [318, 264], [288, 290], [250, 304], [242, 302], [242, 326]], bare: [5, 6, 30] }],
    candies: [[421, 32, 26], [469, 28, 21], [512, 34, 26]],
    slope(x, y) { for (const [a, b, l] of [[251, 196, 58], [435, 112, 58]]) { const s = (x - a) * 0.61 - (y - b) * 0.79, w = (x - a) * 0.79 + (y - b) * 0.61; if (Math.abs(s) < 15 && Math.abs(w) < l) { const f = 100 * Math.cos(s / 15 * 1.57); return [0.61 * f, -0.79 * f]; } } return [0, 0]; },   // a step down into each pond
    ice: (x, y) => { const a = (x - 251) * 0.61 - (y - 196) * 0.79, b = (x - 435) * 0.61 - (y - 112) * 0.79; return a < -15 && y < 298 && Math.hypot((x - 196) / 96, (y - 238) / 60) > 1 || b > 15 && Math.hypot((x - 482) / 88, (y - 88) / 50) > 1; } },
  { name: 'Cream river', par: 4, cups: [{ x: 550, y: 268 }, { x: 295, y: 42 }], tees: [[136, 277], [150, 283], [164, 289]], aim: -1.1,
    greens: [{ p: [[142, 134], [160, 47], [235, 17], [488, 17], [611, 78], [611, 106], [562, 118], [578, 150], [580, 190], [611, 172], [611, 268], [552, 322], [316, 322], [266, 276], [266, 236], [300, 241], [340, 224], [390, 198], [432, 192], [480, 202], [504, 208], [511, 180], [505, 150], [490, 128], [440, 140], [385, 142], [330, 160], [265, 180], [200, 163]], open: [5, 8, 14, 15, 16, 17, 18, 19, 23, 24, 25, 26, 27, 28] },
      { p: [[112, 286], [136, 182], [229, 216], [178, 314]], open: [1], bare: [3] }],
    candies: [[214, 108, 17], [218, 82, 18], [245, 62, 17], [268, 71, 16], [305, 73, 17], [238, 88, 16]],
    slope(x, y) { const s = (x - 182) * 0.34 - (y - 199) * 0.94; return x < 232 && y > 180 && s < 0 ? [-0.34 * 90 * hump(-64, 0, s), 0.94 * 90 * hump(-64, 0, s)] : [0, 0]; },
    movers: t => SWIRLS.map(([x, y, p]) => [x, y, 15 + 15 * swirl(t, p), 0, 0, 'candy']),
    gate(b, t) {
      if (Math.hypot(b.x - 389, b.y - 221) < 8) return { time: 0.9, exit: () => go(505, 296, -0.15, 95) };             // burrow
      if (b.x < 235 && b.y > 178 && (b.x - 182) * 0.34 - (b.y - 199) * 0.94 > -7) { const v = Math.hypot(b.vx, b.vy); if (v > 150 && b.vy < 0) { b.t = t; return fly(this, b, v * 0.6 * (0.45 + v / 1400), 0.45 + v / 1400, 0.42, 24); } }
      if (!inGreen(this, b.x, b.y)) for (const q of fruits(t)) { const [x, y] = cream(q.s); if (q.s < HOP && Math.hypot(b.x - x, b.y - y) < 19) return { time: (HOP - q.s) / 78, ride: u => cream(Math.min(HOP, q.s + (u - t) * 78)), exit: () => go(452, 205, 1.1, 110) }; }
    } },
  { name: 'Sour faces', par: 3, cups: [{ x: 233, y: 70 }], tees: [[496, 299], [510, 299], [526, 299]], aim: -1.6,
    greens: [{ p: [[442, 314], [454, 164], [396, 164], [384, 284], [110, 284], [118, 124], [142, 50], [254, 50], [238, 124], [234, 214], [274, 214], [300, 76], [614, 76], [590, 314]], bare: [13] }],
    candies: FACES,
    slope: (x, y) => [0, x > 446 ? 105 * hump(166, 286, y) : x < 238 ? -55 * hump(124, 222, y) : y > 160 ? -45 * hump(163, 222, y) : 0] },
  { name: 'Candy gates', par: 4, cups: [{ x: 311, y: 274 }], tees: [[541, 291], [556, 291], [572, 291]], aim: -1.57,
    greens: [{ p: [[519, 306], [519, 98], [421, 98], [421, 28], [573, 28], [600, 52], [600, 306]], open: [2], bare: [6] },
      { p: [[362, 28], [362, 98], [172, 98], [190, 104], [250, 122], [325, 124], [342, 148], [342, 185], [322, 205], [285, 212], [245, 220], [178, 226], [172, 238], [240, 246], [338, 240], [338, 306], [128, 306], [94, 268], [94, 194], [145, 194], [190, 186], [222, 171], [225, 152], [200, 141], [150, 136], [118, 122], [118, 45], [145, 28]], open: [0], bare: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 18, 19, 20, 21, 22, 23, 24] }],
    slope: (x, y) => x > 345 || y < 98 ? [0, 0] : y < 164 ? [62 * hump(98, 164, y), 34 * hump(98, 164, y)] : y < 242 ? [-62 * hump(164, 242, y), 26 * hump(164, 242, y)] : [55 * hump(242, 306, y), 0],   // the zigzag runs gently downhill
    deck: (x, y, t) => x > 358 && x < 425 && y > 43 && y < 77 && planks(t) > 0.85,
    movers(t) {
      const shut = gateUp(t) < 0.5, row = (x0, y0, x1, y1, ks) => ks.map(k => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 5, 0, 0, 'candy']), sides = [0.02, 0.1, 0.19, 0.81, 0.9, 0.98], mid = shut ? [0.33, 0.5, 0.67] : [];
      return [...row(520, 118, 600, 118, [...sides, ...mid]), ...row(203, 28, 203, 98, [...sides, ...mid]), ...row(224, 170, 244, 222, shut ? [0.02, 0.2, 0.4, 0.6, 0.8, 0.98] : [0.02, 0.98])];
    } },
];
for (const h of HOLES) {
  h.candies = h.candies || []; h.greens = h.greens || [{ p: h.green }];
  h.edges = [...h.greens, { p: h.island || [] }].flatMap(q => q.p.map((a, i) => (q.open || []).includes(i) ? null : [...a, ...q.p[(i + 1) % q.p.length], 0]).filter(Boolean));
  h.rim = h.edges.length;                                      // the outer rails come first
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
  return inGreen(h, b.x, b.y) || h.deck && h.deck(b.x, b.y, t) ? null : 'splash';
}
const speed = p => 50 + (MAX_V - 50) * p;
