// Hole 1: layout and ball physics, in the pixels of a 624 x 350 screen (y runs down). No drawing here.
const W = 624, H = 350, R = 5, MAX_V = 540;
const GREEN = [[99, 173], [193, 173], [193, 101], [271, 37], [482, 37], [561, 104], [590, 268], [505, 308], [466, 232], [472, 218], [461, 190], [472, 172],
  [456, 157], [458, 139], [435, 125], [393, 100], [359, 98], [330, 109], [308, 119], [287, 132], [287, 157], [282, 183], [282, 204], [292, 220], [296, 235], [311, 243], [235, 309], [99, 309]];
const CUP = { x: 128, y: 196, r: 8 }, TEES = [[533, 279], [547, 273], [562, 267]];
const TUNNEL = { x: 364, y: 101, ox: 275, oy: 214, time: 0.8 };   // in at the summit, out by the cup
const STAR = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9, r = [33, 23, 30, 25, 34, 22][i % 6]; return [214 + r * Math.cos(a), 206 + r * Math.sin(a)]; });
const EDGES = GREEN.map((a, i) => [...a, ...GREEN[(i + 1) % GREEN.length]]);
const brickY = x => 240 + (624 - x) * 0.46;                       // edge of the brick path behind the tees
const ease = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
// Downhill pull in px/s2: a ramp up to the ice on the right, and one down from it on the left.
function slope(x, y) {
  const on = (a, b) => Math.sin(Math.PI * Math.max(0, Math.min(1, (y - a) / (b - a))));
  return x > 430 ? 150 * on(118, 232) : x < 300 ? 110 * on(112, 172) : 0;
}
const iceEdge = x => 112 + 7 * Math.sin(x / 17) + (x > 380 ? (x - 380) * -0.02 : 0);
function inPoly(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
const onIce = (x, y) => y < iceEdge(x) || inPoly(STAR, x, y);
// The goalie slides between the posts, pausing at each end.
function goalie(t) {
  const u = t / 2.1 % 2, k = u < 1 ? u : 2 - u;
  const x = 414 + 68 * ease(0.12, 0.88, k);
  const q = (t + 0.01) / 2.1 % 2, x2 = 414 + 68 * ease(0.12, 0.88, q < 1 ? q : 2 - q);
  return { x, y: 82, v: (x2 - x) / 0.01, dir: u < 1 ? 1 : -1 };
}
function bounce(b, ax, ay, bx, by, rad, e, vx) {
  const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy)));
  let nx = b.x - ax - dx * k, ny = b.y - ay - dy * k; const d = Math.hypot(nx, ny), min = rad + R;
  if (d >= min || !d) return 0;
  nx /= d; ny /= d; b.x += nx * (min - d); b.y += ny * (min - d);
  const vn = (b.vx - vx) * nx + b.vy * ny; if (vn >= 0) return 0;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return -vn;
}
// One small step. Returns 'cup', 'tunnel' or null; hear(kind, speed) is told about knocks.
function step(b, t, dt, hear) {
  const pull = slope(b.x, b.y), f = onIce(b.x, b.y) ? 32 : 105; let v = Math.hypot(b.vx, b.vy);
  if (v <= f * dt && pull < f) b.vx = b.vy = 0;
  else { b.vy += pull * dt; v = Math.hypot(b.vx, b.vy); const k = v ? Math.max(0, v - f * dt) / v : 0; b.vx *= k; b.vy *= k; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  let i; for (const e of EDGES) if ((i = bounce(b, ...e, 0, 0.74, 0)) > 12 && hear) hear('rail', i);
  const g = goalie(t); if ((i = bounce(b, g.x - 13, g.y, g.x + 13, g.y, 5, 0.7, g.v)) > 5 && hear) hear('save', i);
  v = Math.hypot(b.vx, b.vy);
  if (Math.hypot(b.x - TUNNEL.x, b.y - TUNNEL.y) < 13 && b.vy > 0) return 'tunnel';
  const cx = CUP.x - b.x, cy = CUP.y - b.y, d = Math.hypot(cx, cy);
  if (d < CUP.r) { if (v < 250 * (1 - 0.5 * d / CUP.r)) return 'cup'; b.vx += cx * 90 * dt; b.vy += cy * 90 * dt; }
  return null;
}
function leaveTunnel(b) { const a = Math.atan2(CUP.y - TUNNEL.oy, CUP.x - TUNNEL.ox); Object.assign(b, { x: TUNNEL.ox, y: TUNNEL.oy, vx: 200 * Math.cos(a), vy: 200 * Math.sin(a) }); }
const speed = p => 50 + (MAX_V - 50) * p;
