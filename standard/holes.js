// Course data and ball physics. No drawing here.
// Course space: x = right, y = away from the tee. Heights come from hole.h(x,y).
const PI = Math.PI, R = 0.18, CUP = 0.36, FRICTION = 1.6, G = 9;

// A corner may carry a radius: [x, y, r] becomes a rounded corner.
function rounded(pts) {
  const out = [], n = pts.length;
  pts.forEach((p, i) => {
    if (!p[2]) return out.push([p[0], p[1]]);
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ua = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2;
    const d = r / Math.tan(half), m = [ua[0] + ub[0], ua[1] + ub[1]], ml = Math.hypot(...m), k = r / Math.sin(half);
    const c = [p[0] + m[0] / ml * k, p[1] + m[1] / ml * k];
    const a0 = Math.atan2(p[1] + ua[1] * d - c[1], p[0] + ua[0] * d - c[0]);
    let da = Math.atan2(p[1] + ub[1] * d - c[1], p[0] + ub[0] * d - c[0]) - a0;
    while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    for (let j = 0; j <= 8; j++) out.push([c[0] + r * Math.cos(a0 + da * j / 8), c[1] + r * Math.sin(a0 + da * j / 8)]);
  });
  let area = 0;
  out.forEach((p, i) => { const q = out[(i + 1) % out.length]; area += p[0] * q[1] - q[0] * p[1]; });
  return area < 0 ? out.reverse() : out;
}
const rect = (x0, y0, x1, y1, r = 0) => rounded([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
const arc = (cx, cy, r, a0, a1, n = 36) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const bump = (d, w) => Math.abs(d) < w ? 0.5 * (1 + Math.cos(PI * d / w)) : 0;
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const flat = () => 0;

/* floors: outlines, each ringed by a rail   blocks: solid shapes   gums: [x,y,r] springy bumpers
   sugar / fudge: slow and wet patches       movers(t): moving bars {ax,ay,bx,by,r,vel(x,y)}      pipes: straws */
const HOLES = [
  { name: 'Wafer gate', par: 2, tee: [0, 1.5], cup: [0, 13], floors: [rect(-2.2, 0, 2.2, 15, 1)],
    blocks: [rect(-2.2, 6.6, -0.8, 7.6), rect(0.8, 6.6, 2.2, 7.6)] },
  { name: 'Licorice bend', par: 2, tee: [0, 1.5], cup: [7.6, 11.2],
    floors: [rounded([[-2, 0, 0.8], [2, 0, 0.8], [2, 9, 0.5], [9.6, 9, 0.8], [9.6, 13, 0.8], [1.5, 13], [-2, 9.5]])],
    sugar: [rect(4, 11.9, 6.6, 13, 0.4)] },
  { name: 'Gumdrop alley', par: 3, tee: [0, 1.5], cup: [0, 14.2], floors: [rect(-4, 0, 4, 16, 2)],
    gums: [[0, 5.6, 0.7], [-2.2, 7.6, 0.6], [2.2, 7.6, 0.6], [0, 9.8, 0.7], [-2.3, 12, 0.6], [2.3, 12, 0.6]] },
  { name: 'Gingerbread windmill', par: 3, tee: [0, 1.5], cup: [0.9, 15.4], floors: [rect(-2.4, 0, 2.4, 17, 1)],
    blocks: [rect(-2.4, 8, -0.8, 10), rect(0.8, 8, 2.4, 10)], mill: { y: 8, w: 1.15 },
    movers(t) {
      const out = [];
      for (let i = 0; i < 4; i++) {
        let a = (t * 1.15 + i * PI / 2) % (2 * PI); if (a > PI) a -= 2 * PI;
        if (Math.abs(a) < 0.42) { const x = 2.7 * Math.sin(a), v = 2.7 * 1.15 * Math.cos(a); out.push({ ax: x - 0.12, ay: 7.72, bx: x + 0.12, by: 7.72, r: 0.14, vel: () => [v, 0] }); }
      }
      return out;
    } },
  { name: 'Taffy hills', par: 3, tee: [0, 1.5], cup: [1, 17], floors: [rect(-2.2, 0, 2.2, 19, 1)],
    h: (x, y) => 0.8 * bump(y - 6, 2.2) + 1.2 * bump(y - 11.4, 2.4) },
  { name: 'Fudge river', par: 4, tee: [-1.5, 1.5], cup: [1.5, 16], floors: [rect(-3, 0, 3, 18, 1.2)],
    fudge: [rect(-3, 7, -1, 11), rect(1, 7, 3, 11)], bridge: [-1, 7, 1, 11], gums: [[1.05, 13.8, 0.55]] },
  { name: 'Peppermint carousel', par: 3, tee: [0, 1.2], cup: [0, 17],
    floors: [rounded([[-1.8, 0, 0.7], [1.8, 0, 0.7], ...arc(0, 9, 4.3, -PI / 2 + 0.432, PI / 2 - 0.432), [1.8, 18.6, 0.7], [-1.8, 18.6, 0.7], ...arc(0, 9, 4.3, PI / 2 + 0.432, 1.5 * PI - 0.432)])],
    spin: { x: 0, y: 9, len: 3.1, w: 0.85 },
    movers(t) {
      return [0, PI / 2].map(o => { const a = t * 0.85 + o, c = 3.1 * Math.cos(a), s = 3.1 * Math.sin(a);
        return { ax: -c, ay: 9 - s, bx: c, by: 9 + s, r: 0.2, vel: (x, y) => [-(y - 9) * 0.85, x * 0.85] }; });
    } },
  { name: 'Soda straws', par: 3, tee: [0, 1.5], cup: [0, 16], floors: [rect(-4, 0, 4, 8, 1), rect(-4, 11, 4, 18, 1)],
    h: (x, y) => y > 9.5 ? -1 : 0, sugar: [rect(-3.6, 13.4, -1.4, 15.4, 0.6), rect(1.4, 13.4, 3.6, 15.4, 0.6)],
    pipes: [{ x: -2.7, y: 7.45, ox: -2.7, oy: 11.6, c: '#35a7ff' }, { x: 0, y: 7.45, ox: 0, oy: 11.6, c: '#ff4f8b' }, { x: 2.7, y: 7.45, ox: 2.7, oy: 11.6, c: '#ffc21f' }],
    cookie: { y: 5.4 },
    movers(t) { const x = 1.9 * Math.sin(t * 1.3), v = 1.9 * 1.3 * Math.cos(t * 1.3); return [{ ax: x - 0.35, ay: 5.4, bx: x + 0.35, by: 5.4, r: 0.3, vel: () => [v, 0] }]; } },
  { name: 'Sundae summit', par: 4, tee: [0, 1.2], cup: [0, 10],
    floors: [rounded([[-1.8, 0, 0.7], [1.8, 0, 0.7], ...arc(0, 10, 5.6, -PI / 2 + 0.327, 1.5 * PI - 0.327, 60)])],
    // a hill with a shallow crater, so a ball that makes the top settles toward the cup
    h: (x, y) => { const r = Math.hypot(x, y - 10); return 1.2 * (1 - smooth(1.5, 4.6, r)) - 0.3 * (1 - smooth(0, 1.5, r)); }, cherries: 2,
    movers(t) {
      return [0, 1].map(i => { const a = t * 0.75 + i * PI, x = 2.9 * Math.cos(a), y = 10 + 2.9 * Math.sin(a);
        return { ax: x, ay: y, bx: x, by: y, r: 0.5, vel: () => [-2.9 * 0.75 * Math.sin(a), 2.9 * 0.75 * Math.cos(a)] }; });
    } },
];
for (const h of HOLES) {
  h.h = h.h || flat;
  for (const k of ['blocks', 'gums', 'sugar', 'fudge', 'pipes']) h[k] = h[k] || [];
  h.segs = [...h.floors, ...h.blocks].flatMap(p => p.map((a, i) => [...a, ...p[(i + 1) % p.length]]));
}
function inside(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
// Push ball b out of a capsule and bounce it. Returns impact speed.
function hit(b, ax, ay, bx, by, rad, e, vel, kick) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const k = L ? Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / L)) : 0;
  let nx = b.x - ax - dx * k, ny = b.y - ay - dy * k; const d = Math.hypot(nx, ny), min = rad + R;
  if (d >= min || d === 0) return 0;
  nx /= d; ny /= d; b.x += nx * (min - d); b.y += ny * (min - d);
  const v = vel ? vel(b.x, b.y) : [0, 0], vn = (b.vx - v[0]) * nx + (b.vy - v[1]) * ny;
  if (vn >= 0) return 0;
  let j = -(1 + e) * vn; if (kick && -vn > 0.6) j += kick;
  b.vx += j * nx; b.vy += j * ny; return -vn;
}
// Advance the ball by dt. Reports 'cup', 'fudge', a pipe object, or null; on(kind, speed) hears bounces.
function step(b, hole, t, dt, on) {
  const e = 0.01, h = hole.h;
  const gx = (h(b.x + e, b.y) - h(b.x - e, b.y)) / (2 * e) * G, gy = (h(b.x, b.y + e) - h(b.x, b.y - e)) / (2 * e) * G;
  const f = FRICTION * (hole.sugar.some(p => inside(p, b.x, b.y)) ? 4.5 : 1);
  const sp = Math.hypot(b.vx, b.vy);
  if (sp <= f * dt && Math.hypot(gx, gy) < f) b.vx = b.vy = 0;
  else {
    b.vx -= gx * dt; b.vy -= gy * dt;
    const s = Math.hypot(b.vx, b.vy), k = s ? Math.max(0, s - f * dt) / s : 0; b.vx *= k; b.vy *= k;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  let i;
  for (const s of hole.segs) if ((i = hit(b, s[0], s[1], s[2], s[3], 0, 0.76)) > 0.3 && on) on('wall', i);
  for (const g of hole.gums) if ((i = hit(b, g[0], g[1], g[0], g[1], g[2], 0.8, null, 1.6)) > 0.3 && on) on('gum', i, g);
  if (hole.movers) for (const m of hole.movers(t)) if ((i = hit(b, m.ax, m.ay, m.bx, m.by, m.r, 0.6, m.vel)) > 0.3 && on) on('wall', i);
  const v = Math.hypot(b.vx, b.vy); if (v > 16) { b.vx *= 16 / v; b.vy *= 16 / v; }
  const cx = hole.cup[0] - b.x, cy = hole.cup[1] - b.y, d = Math.hypot(cx, cy);
  if (d < CUP) {
    if (v < 7 * (1 - 0.55 * d / CUP)) return 'cup';
    b.vx += cx / CUP * 22 * dt; b.vy += cy / CUP * 22 * dt;
  }
  for (const p of hole.fudge) if (inside(p, b.x, b.y)) return 'fudge';
  for (const p of hole.pipes) if (Math.hypot(p.x - b.x, p.y - b.y) < 0.42 && b.vy > 0) return p;
  return null;
}
const putSpeed = p => 0.8 + 12.2 * Math.pow(p, 1.25);
