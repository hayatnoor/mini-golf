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
/* green: outline of the grass      island: a walled-off patch inside it     brick(x): edge of the path behind the tees
   slope(x,y): downhill pull in px/s2   ice(x,y): slippery there?   candies: [x,y,r] solid bumpers   goalie(t), tunnel: optional */
const HOLES = [
  { name: 'Wintermint', par: 3, cup: { x: 128, y: 196 }, tees: [[533, 279], [547, 273], [562, 267]], aim: -1.72,
    green: [[99, 173], [193, 173], [193, 101], [271, 37], [482, 37], [561, 104], [590, 268], [505, 308], [466, 232], [472, 218], [461, 190], [472, 172],
      [456, 157], [458, 139], [435, 125], [393, 100], [359, 98], [330, 109], [308, 119], [287, 132], [287, 157], [282, 183], [282, 204], [292, 220], [296, 235], [311, 243], [235, 309], [99, 309]],
    brick: x => 240 + (624 - x) * 0.46, side: 480,
    slope: (x, y) => [0, x > 430 ? 150 * hump(118, 232, y) : x < 300 ? 110 * hump(112, 172, y) : 0],   // up to the ice, then down from it
    ice: (x, y) => y < iceEdge(x) || inPoly(STAR, x, y),
    tunnel: { x: 364, y: 101, ox: 275, oy: 214, time: 0.8 },   // in at the summit, out by the cup
    goalie(t) {                                                // slides between the posts, pausing at each end
      const at = t => { const u = t / 2.1 % 2; return 414 + 68 * ease(0.12, 0.88, u < 1 ? u : 2 - u); }, x = at(t);
      return { x, y: 82, v: (at(t + 0.01) - x) / 0.01 };
    } },
  { name: 'Wild cherry', par: 3, cup: { x: 448, y: 280 }, tees: [[542, 281], [555, 275], [570, 269]], aim: -1.75,
    green: [[592, 283], [587, 180], [590, 98], [545, 88], [484, 57], [367, 86], [278, 50], [262, 60], [230, 62], [205, 70], [170, 74], [140, 84], [116, 186], [118, 222], [140, 238],
      [154, 262], [153, 296], [165, 322], [183, 320], [205, 330], [235, 320], [262, 302], [312, 276], [322, 268], [337, 265], [354, 271], [366, 288], [385, 291], [400, 305], [403, 321],
      [482, 292], [454, 228], [468, 164], [406, 181], [402, 151], [495, 124], [513, 311]],
    island: [[248, 107], [342, 157], [349, 198], [216, 236]],
    candies: [[167, 157], [183, 157], [193, 162], [159, 174], [177, 175], [354, 108], [370, 108], [380, 111], [347, 124], [365, 125]].map(c => [...c, 7]),
    brick: x => 254 + (624 - x) * 0.36, side: 505,
    slope(x, y) {
      if (x > 495) return [0, 150 * hump(130, 236, y)];        // ramp up from the tee
      const s = (x - 376) * 0.28 + (y - 169) * 0.96;           // hump-backed bridge over the channel
      if (x < 340 || x > 412 || Math.abs(s) > 34) return [0, 0];
      const f = 135 * Math.sin(Math.PI * s / 34); return [0.28 * f, 0.96 * f];
    } },
];
for (const h of HOLES) { h.candies = h.candies || []; h.edges = [h.green, h.island || []].flatMap(p => p.map((a, i) => [...a, ...p[(i + 1) % p.length]])); }
const inGreen = (h, x, y) => inPoly(h.green, x, y) && !(h.island && inPoly(h.island, x, y));
const atTee = (h, b) => b.x > h.side && b.y > h.brick(b.x) - 16;
function bounce(b, ax, ay, bx, by, rad, e, vx) {
  const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy)));
  let nx = b.x - ax - dx * k, ny = b.y - ay - dy * k; const d = Math.hypot(nx, ny), min = rad + R;
  if (d >= min || !d) return 0;
  nx /= d; ny /= d; b.x += nx * (min - d); b.y += ny * (min - d);
  const vn = (b.vx - vx) * nx + b.vy * ny; if (vn >= 0) return 0;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return -vn;
}
// One small step. Returns 'cup', 'tunnel' or null; hear(kind, speed) is told about knocks.
function step(h, b, t, dt, hear) {
  const [px, py] = h.slope(b.x, b.y), f = h.ice && h.ice(b.x, b.y) ? 32 : 105; let v = Math.hypot(b.vx, b.vy);
  if (v <= f * dt && Math.hypot(px, py) < f) b.vx = b.vy = 0;
  else { b.vx += px * dt; b.vy += py * dt; v = Math.hypot(b.vx, b.vy); const k = v ? Math.max(0, v - f * dt) / v : 0; b.vx *= k; b.vy *= k; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  let i; for (const e of h.edges) if ((i = bounce(b, ...e, 0, 0.74, 0)) > 12 && hear) hear('rail', i);
  for (const c of h.candies) if ((i = bounce(b, c[0], c[1], c[0] + 0.01, c[1], c[2], 0.8, 0)) > 12 && hear) hear('candy', i);
  const g = h.goalie && h.goalie(t); if (g && (i = bounce(b, g.x - 13, g.y, g.x + 13, g.y, 5, 0.7, g.v)) > 5 && hear) hear('save', i);
  v = Math.hypot(b.vx, b.vy);
  if (h.tunnel && Math.hypot(b.x - h.tunnel.x, b.y - h.tunnel.y) < 13 && b.vy > 0) return 'tunnel';
  const cx = h.cup.x - b.x, cy = h.cup.y - b.y, d = Math.hypot(cx, cy);
  if (d < CUP_R) { if (v < 250 * (1 - 0.5 * d / CUP_R)) return 'cup'; b.vx += cx * 90 * dt; b.vy += cy * 90 * dt; }
  return null;
}
function leaveTunnel(h, b) { const q = h.tunnel, a = Math.atan2(h.cup.y - q.oy, h.cup.x - q.ox); Object.assign(b, { x: q.ox, y: q.oy, vx: 200 * Math.cos(a), vy: 200 * Math.sin(a) }); }
const speed = p => 50 + (MAX_V - 50) * p;
