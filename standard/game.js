{
const $ = id => document.getElementById(id), T = THREE;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#ffffff', '#ffd62e', '#3ec6ff', '#ff7a2e'], MAX = 10;

/* ---------- renderer ---------- */
const stage = $('stage');
let renderer;
try { renderer = new T.WebGLRenderer({ antialias: true }); }
catch (e) { $('load').textContent = 'This game draws in 3D, and this browser has WebGL turned off. Turn on hardware acceleration and reload.'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
stage.prepend(renderer.domElement);
const cv = renderer.domElement, scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 400);
scene.background = new T.Color('#ffc4dc'); scene.fog = new T.Fog('#ffc4dc', 60, 150);
scene.add(new T.HemisphereLight('#ffffff', '#ff9dc4', 0.72));
const sun = new T.DirectionalLight('#fff4d8', 0.62); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
scene.add(sun, sun.target);

function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const mat = (color, shininess = 70, more = {}) => new T.MeshPhongMaterial({ color, shininess, specular: shininess > 20 ? '#777777' : '#111111', ...more });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stripes = (a, b) => tex(128, 128, g => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; for (const o of [-128, 0, 128]) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 58, 0); g.lineTo(o + 186, 128); g.lineTo(o + 128, 128); g.fill(); } });
const waffle = tex(128, 128, g => { g.fillStyle = '#e9ad5c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c98738'; g.fillRect(0, 0, 128, 12); g.fillRect(0, 0, 12, 128); g.fillStyle = '#f8cb86'; g.fillRect(12, 12, 116, 6); g.fillRect(12, 12, 6, 116); }, 1.4, 1.4);
const swirl = (a, b, n = 6) => tex(256, 256, g => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.translate(128, 128);
  for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(0, 0); for (let r = 0; r <= 180; r += 6) { const q = i * 2 * PI / n + r * 0.009; g.lineTo(r * Math.cos(q), r * Math.sin(q)); } for (let r = 180; r >= 0; r -= 6) { const q = (i + 0.5) * 2 * PI / n + r * 0.009; g.lineTo(r * Math.cos(q), r * Math.sin(q)); } g.fill(); } });
const M = {
  green: mat('#ffffff', 12, { map: tex(128, 128, g => { g.fillStyle = '#4fcf6b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#43c060'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? '#ffffff18' : '#00440018'; g.fillRect(rnd() * 128, rnd() * 128, 2, 2); } }, 0.5, 0.5) }),
  rail: mat('#ffffff', 110, { map: stripes('#ffffff', '#e81c3c') }),
  side: mat('#ffffff', 20, { map: waffle }),
  choc: mat('#7a3d1c', 16), wafer: mat('#ffffff', 12, { map: waffle }), bread: mat('#b8692e', 15), icing: mat('#ffffff', 60),
  sugar: mat('#ffffff', 10, { map: tex(128, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { g.fillStyle = i % 3 ? '#dbe6f5' : '#ffd9e8'; g.fillRect(rnd() * 128, rnd() * 128, 3, 3); } }) }),
  fudge: mat('#5a2710', 40, { specular: '#140a06' }), pole: mat('#ffffff', 80), dark: new T.MeshBasicMaterial({ color: '#2a0a18' }),
  mint: mat('#ffffff', 16, { map: swirl('#ffffff', '#e81c3c') }), cookie: mat('#c98338', 12), chip: mat('#4a2110', 60), cherry: mat('#d8102e', 140),
  red: mat('#e81c3c', 110)
};
const GUM = ['#ff3d7f', '#8a4be0', '#ff9a1f', '#22b8d8', '#f5cf1b', '#38b54a'].map(c => mat(c, 60, { transparent: true, opacity: 0.94 }));

/* ground: pink frosting with sprinkles */
const ground = new T.Mesh(new T.CircleGeometry(170, 48), mat('#ffffff', 14, { map: tex(512, 512, g => {
  g.fillStyle = '#ff9fc6'; g.fillRect(0, 0, 512, 512);
  const c = ['#fff', '#ffe04a', '#4bc9ee', '#8be36f', '#e83a7a', '#a26bea'];
  for (let i = 0; i < 120; i++) { g.save(); g.translate(20 + rnd() * 472, 20 + rnd() * 472); g.rotate(rnd() * 6); g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = '#d9608f55'; g.beginPath(); g.moveTo(-8, 3); g.lineTo(10, 3); g.stroke(); g.strokeStyle = c[i % 6]; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); g.restore(); }
}, 30, 30) }));
const FLOOR = -2.2; ground.rotation.x = -PI / 2; ground.position.y = FLOOR; ground.receiveShadow = true; scene.add(ground);

/* ---------- mesh builders ---------- */
const V = (x, y, z = 0) => new T.Vector3(x, z, -y);           // course -> world
const add = (g, geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(geo, m); o.position.copy(V(x, y, z)); o.castShadow = shadow; o.receiveShadow = true; g.add(o); return o; };
function geom(pos, uv, idx) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (idx) g.setIndex(idx); g.computeVertexNormals(); return g;
}
function sheet(poly, h, lift, depth) {
  let tri = T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(p[0], p[1])), []).map(t => t.map(i => poly[i]));
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let k = 0; k < depth; k++) tri = tri.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; });
  const pos = [], uv = [], nor = [], q = 0.02;
  for (const t of tri) for (const [x, y] of t) {
    pos.push(x, h(x, y) + lift, -y); uv.push(x, y);
    const n = new T.Vector3(-(h(x + q, y) - h(x - q, y)) / (2 * q), 1, (h(x, y + q) - h(x, y - q)) / (2 * q)).normalize(); nor.push(n.x, n.y, n.z);
  }
  const g = geom(pos, uv); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
}
// Sweep a cross-section [out, up] round an outline.
function sweep(poly, h, section, us, skirt) {
  const pts = [];
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.45)); for (let j = 0; j < n; j++) pts.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); });
  const N = pts.length, pos = [], uv = [], idx = [], nm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  let total = 0; const at = []; for (let i = 0; i <= N; i++) { at.push(total); const a = pts[i % N], b = pts[(i + 1) % N]; total += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const reps = Math.max(1, Math.round(at[N] * us)) / at[N];
  for (let i = 0; i <= N; i++) {
    const p = pts[i % N], n1 = nm(pts[(i + N - 1) % N], p), n2 = nm(p, pts[(i + 1) % N]);
    let nx = n1[0] + n2[0], ny = n1[1] + n2[1]; const l = Math.hypot(nx, ny), k = 1 / Math.max(0.5, l / 2); nx = nx / l * k; ny = ny / l * k;
    section.forEach(([o, u], j) => { pos.push(p[0] + nx * o, skirt && j === section.length - 1 ? FLOOR : h(p[0], p[1]) + u, -(p[1] + ny * o)); uv.push(at[i] * reps, skirt ? pos[pos.length - 2] * 0.7 : j / (section.length - 1) * 0.8); });
  }
  const S = section.length;
  for (let i = 0; i < N; i++) for (let j = 0; j < S - 1; j++) { const a = i * S + j, b = a + S; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  return geom(pos, uv, idx);
}
const RAIL = [[0, -0.1], [0, 0.24], [0.05, 0.36], [0.15, 0.43], [0.25, 0.43], [0.35, 0.36], [0.4, 0.24], [0.4, -0.15]];
const shape = p => new T.Shape(p.map(q => new T.Vector2(q[0], q[1])));
function slab(p, height, z, m, g, bevel = 0.08) {
  const o = add(g, new T.ExtrudeGeometry(shape(p), { depth: height - bevel, bevelEnabled: true, bevelSize: 0, bevelThickness: bevel, bevelOffset: 0, bevelSegments: 3, curveSegments: 4 }), m);
  o.rotation.x = -PI / 2; o.position.y = z; return o;
}
const DOME = [[0, 1.25], [0.3, 1.22], [0.55, 1.08], [0.72, 0.85], [0.86, 0.4], [1, 0.12], [1, 0]].reverse();
const drop = (g, x, y, z, r, m) => { const o = add(g, new T.LatheGeometry(DOME.map(p => new T.Vector2(p[0], p[1])), 28), m, x, y, z); o.scale.setScalar(r); return o; };
function lolly(g, x, y, s, a, b) {
  const o = new T.Group(); o.position.copy(V(x, y, FLOOR)); add(o, new T.CylinderGeometry(0.09, 0.09, 3.4, 10), M.pole, 0, 0, 1.7);
  const d = add(o, new T.CylinderGeometry(1.15, 1.15, 0.36, 36), [mat(b, 90), mat('#fff', 90, { map: swirl(a, b) }), mat('#fff', 90, { map: swirl(a, b) })], 0, 0, 4.2); d.rotation.x = PI / 2; o.scale.setScalar(s); g.add(o); return o;
}
function cane(g, x, y, s) {
  const c = new T.CurvePath(); c.add(new T.LineCurve3(new T.Vector3(0, 0, 0), new T.Vector3(0, 2.6, 0)));
  c.add(new T.CubicBezierCurve3(new T.Vector3(0, 2.6, 0), new T.Vector3(0, 4, 0), new T.Vector3(1.5, 4, 0), new T.Vector3(1.5, 2.7, 0)));
  const m = M.rail.clone(); m.map = stripes('#ffffff', '#e81c3c'); m.map.repeat.set(7, 1);
  const o = add(g, new T.TubeGeometry(c, 40, 0.2, 12), m, x, y, FLOOR); o.scale.setScalar(s); o.rotation.y = rnd() * 6; return o;
}

/* ---------- build a hole ---------- */
let world = null, hole = HOLES[0], anim = [], tall = [], flag = null, gumMesh = new Map(), scene0 = { c: [0, 0] };
function build(i) {
  if (world) { scene.remove(world); world.traverse(o => o.geometry && o.geometry.dispose()); }
  hole = HOLES[i]; world = new T.Group(); scene.add(world); anim = []; tall = []; gumMesh = new Map(); seed = 11 + i * 97;
  const hilly = hole.h !== flat;
  for (const f of hole.floors) {
    add(world, sheet(f, hole.h, 0, hilly ? 5 : 0), M.green, 0, 0, 0, false);
    add(world, sweep(f, hole.h, RAIL, 0.75), M.rail);
    add(world, sweep(f, hole.h, [[0.38, 0], [0.38, -2]], 0.7, true), M.side);
  }
  const all = hole.floors.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  scene0 = { c: [cx, cy], pts: all.flatMap(p => { const h = hole.h(...p); return [V(p[0], p[1], h - 0.6), V(p[0], p[1], h + 0.6)]; }) };
  if (hole.mill) scene0.pts.push(V(0, 9, 5.4));
  sun.position.copy(V(cx - 13, cy + 7, 24)); sun.target.position.copy(V(cx, cy));
  if (!hole.mill) for (const b of hole.blocks) { slab(b, 0.62, 0, M.choc, world); const c = b.reduce((s, p) => [s[0] + p[0] / b.length, s[1] + p[1] / b.length], [0, 0]); add(world, new T.SphereGeometry(0.22, 16, 12), M.cherry, c[0], c[1], 0.78); }
  for (const p of hole.sugar) add(world, sheet(p, hole.h, 0.015, 0), M.sugar, 0, 0, 0, false);
  for (const p of hole.fudge) add(world, sheet(p, hole.h, 0.012, 0), M.fudge, 0, 0, 0, false);
  if (hole.bridge) { const [a, b, c, d] = hole.bridge; add(world, sheet(rect(a, b - 0.2, c, d + 0.2), flat, 0.03, 0), M.wafer, 0, 0, 0, false);
    for (const y of [b, d]) for (const s of [-1, 1]) add(world, new T.BoxGeometry(2, 0.08, 0.14), M.choc, s * 2, y, 0.02); }
  hole.gums.forEach((g, j) => { gumMesh.set(g, drop(world, g[0], g[1], 0, g[2], GUM[j % 6])); });
  if (hole.mill) windmill();
  if (hole.spin) {
    const g = new T.Group(); g.position.copy(V(0, 9)); world.add(g); const len = 2 * hole.spin.len + 0.4;
    for (const r of [0, PI / 2]) { const m = M.rail.clone(); m.map = stripes('#ffffff', '#e81c3c'); m.map.repeat.set(1, 5); const b = add(g, new T.CylinderGeometry(0.2, 0.2, len, 14), m, 0, 0, 0.24); b.rotation.set(PI / 2, 0, r, 'ZXY'); b.rotation.set(0, r, PI / 2, 'YXZ'); }
    add(g, new T.CylinderGeometry(0.8, 0.8, 0.5, 36), [M.red, M.mint, M.mint], 0, 0, 0.35); anim.push(t => { g.rotation.y = t * hole.spin.w; });
  }
  if (hole.cookie) {
    const g = new T.Group(); world.add(g); const o = add(g, new T.CylinderGeometry(0.62, 0.62, 0.3, 28), M.cookie, 0, 0, 0.62); o.rotation.x = PI / 2;
    for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.14 + 0.05 * k; add(g, new T.SphereGeometry(0.075, 8, 6), M.chip, r * Math.cos(a), -0.15, 0.62 + r * Math.sin(a)); add(g, new T.SphereGeometry(0.075, 8, 6), M.chip, r * Math.cos(a), 0.15, 0.62 + r * Math.sin(a)); }
    anim.push(t => { const x = 1.9 * Math.sin(t * 1.3); g.position.copy(V(x, 5.4)); o.rotation.y = 0; g.rotation.z = 0; });
  }
  if (hole.cherries) hole.movers(0).forEach((_, k) => { const o = add(world, new T.SphereGeometry(0.5, 24, 18), M.cherry); const s = add(o, new T.CylinderGeometry(0.03, 0.03, 0.6, 6), M.side, 0, 0, 0.7); s.rotation.z = 0.3;
    anim.push(t => { const m = hole.movers(t)[k]; o.position.copy(V(m.ax, m.ay, hole.h(m.ax, m.ay) + 0.45)); }); });
  for (const p of hole.pipes) {
    const m = mat('#ffffff', 90, { map: stripes('#ffffff', p.c), side: T.DoubleSide }); m.map.repeat.set(5, 1);
    const c = new T.CatmullRomCurve3([V(p.x, p.y - 0.05, 0.34), V(p.x, p.y + 0.8, 0.5), V((p.x + p.ox) / 2, 9.5, 0.75), V(p.ox, p.oy - 1, -0.4), V(p.ox, p.oy - 0.1, -0.62)]);
    add(world, new T.TubeGeometry(c, 40, 0.42, 20), m);
    for (const [x, y, z] of [[p.x, p.y - 0.05, 0.36], [p.ox, p.oy - 0.1, -0.62]]) { add(world, new T.TorusGeometry(0.43, 0.09, 12, 28), mat(p.c, 90), x, y, z); add(world, new T.CircleGeometry(0.4, 24), new T.MeshBasicMaterial({ color: '#2a0a18', side: T.DoubleSide }), x, y + (z > 0 ? 0.1 : -0.1), z, false); }
  }
  // cup and flag
  const [u, w] = hole.cup, z = hole.h(u, w), rim = add(world, new T.RingGeometry(CUP, CUP + 0.08, 36), M.icing, u, w, z + 0.02, false); rim.rotation.x = -PI / 2;
  const pit = add(world, new T.CircleGeometry(CUP, 36), M.dark, u, w, z + 0.018, false); pit.rotation.x = -PI / 2;
  flag = new T.Group(); flag.position.copy(V(u, w, z)); world.add(flag); add(flag, new T.CylinderGeometry(0.035, 0.035, 2.3, 8), M.pole, 0, 0, 1.15);
  const pen = new T.PlaneGeometry(1, 0.6, 8, 1), num = tex(200, 120, g => { g.fillStyle = '#ffd62e'; g.fillRect(0, 0, 200, 120); g.fillStyle = '#b3104f'; g.font = '84px "Titan One",sans-serif'; g.textAlign = 'center'; g.fillText(i + 1, 100, 90); });
  add(flag, pen, new T.MeshPhongMaterial({ map: num, side: T.DoubleSide }), 0.5, 0, 1.98);
  anim.push(t => { const p = pen.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(t * 4 - p.getX(k) * 5) * 0.07 * (p.getX(k) + 0.5)); p.needsUpdate = true; });
  // tee mat
  const tee = add(world, new T.CircleGeometry(0.5, 32), mat('#ff86b4', 10), hole.tee[0], hole.tee[1], hole.h(...hole.tee) + 0.012, false); tee.rotation.x = -PI / 2;
  // scenery
  const near = (x, y) => Math.min(...hole.segs.map(s => { const dx = s[2] - s[0], dy = s[3] - s[1], L = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / L)); return Math.hypot(x - s[0] - dx * k, y - s[1] - dy * k); }));
  const put = []; let tries = 0;
  while (put.length < 60 && tries++ < 900) {
    const a = rnd() * 2 * PI, r = 4 + rnd() * 26, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), k = put.length % 6, s = 0.7 + rnd() * 0.9, need = k === 1 || k === 3 ? 3 : 2.1;
    if (hole.floors.some(f => inside(f, x, y)) || near(x, y) < need || put.some(p => Math.hypot(p[0] - x, p[1] - y) < 2.6)) continue;
    put.push([x, y]); let o;
    if (k === 1) o = lolly(world, x, y, s, ...[['#ffffff', '#ff3d7f'], ['#fff27a', '#ff8a1f'], ['#e4fbff', '#22b8d8'], ['#f2e2ff', '#8a4be0']][put.length % 4]);
    else if (k === 3) o = cane(world, x, y, s);
    else if (k === 5) { o = add(world, new T.TorusGeometry(0.8, 0.34, 16, 32), mat(['#ff9a1f', '#8be36f', '#ffe04a', '#ff3d5f'][put.length % 4], 120), x, y, FLOOR + 0.34 * s); o.rotation.x = -PI / 2; o.scale.setScalar(s); }
    else { o = drop(world, x, y, FLOOR, s * (k ? 0.9 : 1.6), GUM[Math.floor(rnd() * 6)]); }
    tall.push([o, x - cx, y - cy, k === 1 || k === 3 ? 4.5 * s : 1.6]);
  }
  want.az = null; frame(); if (!ready || calm) Object.assign(view, want, { c: want.c.clone() }); placeCam(1);
}
function windmill() {
  const g = new T.Group(); g.position.copy(V(0, 9)); world.add(g);
  const box = (w, h, d, m, x, z) => add(g, new T.BoxGeometry(w, h, d), m, x, 0, z);
  box(1.6, 1.3, 2, M.bread, -1.6, 0.65); box(1.6, 1.3, 2, M.bread, 1.6, 0.65); box(4.8, 0.22, 2.1, M.icing, 0, 1.38);
  const body = add(g, new T.CylinderGeometry(1.05, 1.5, 2.6, 8), M.bread, 0, 0, 2.7); body.rotation.y = PI / 8;
  add(g, new T.CylinderGeometry(1.22, 1.22, 0.18, 24), M.icing, 0, 0, 4.02); add(g, new T.ConeGeometry(1.35, 1.3, 24), M.red, 0, 0, 4.7); drop(g, 0, 0, 5.2, 0.26, GUM[4]);
  for (const s of [-1, 1]) drop(g, s * 1.6, 0, 1.45, 0.4, GUM[s > 0 ? 3 : 1]);
  const hub = new T.Group(); hub.position.copy(V(0, -1.42, 3)); g.add(hub); const c = add(hub, new T.CylinderGeometry(0.28, 0.28, 0.4, 20), [M.red, M.mint, M.mint]); c.rotation.x = PI / 2;
  for (let i = 0; i < 4; i++) { const b = new T.Group(); b.rotation.z = i * PI / 2; hub.add(b); add(b, new T.BoxGeometry(0.1, 2.7, 0.08), M.choc, 0, 0, -1.4); add(b, new T.BoxGeometry(0.52, 1.8, 0.07), M.wafer, 0, 0, -1.78); }
  anim.push(t => { hub.rotation.z = t * 1.15; });
}

/* ---------- camera ---------- */
const view = { az: 0.6, el: 0.85, d: 40, c: new T.Vector3() }, want = { az: null, el: 0.85, d: 40, c: new T.Vector3() };
let turn = 0, topView = false, ready = false;
const setCam = v => { cam.position.set(v.c.x + v.d * Math.sin(v.az) * Math.cos(v.el), v.c.y + v.d * Math.sin(v.el), v.c.z + v.d * Math.cos(v.az) * Math.cos(v.el)); cam.lookAt(v.c); cam.updateMatrixWorld(); };
function fit(az, el) {
  const v = { az, el, d: 40, c: V(scene0.c[0], scene0.c[1]) }, tan = Math.tan(cam.fov * PI / 360), q = new T.Vector3();
  for (let k = 0; k < 9; k++) {
    setCam(v); let a = 9, b = -9, c = 9, d = -9;
    for (const p of scene0.pts) { q.copy(p).project(cam); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); }
    const r = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    v.c.addScaledVector(r, (a + b) / 2 * v.d * tan * cam.aspect).addScaledVector(u, (c + d) / 2 * v.d * tan); v.d *= Math.max((b - a) / 1.82, (d - c) / 1.5);
  }
  return v;
}
function frame() {
  const el = topView ? 1.5 : 0.87;
  const best = [0.12, 0.5, 0.8, 1.05].map(a => fit(a, el)).sort((a, b) => a.d * (1 + a.az * 0.08) - b.d * (1 + b.az * 0.08))[0];
  Object.assign(want, turn ? fit(best.az + turn * PI / 4, el) : best);
}
function placeCam(k) {
  for (const n of ['az', 'el', 'd']) view[n] += (want[n] - view[n]) * k; view.c.lerp(want.c, k); setCam(view);
  const s = Math.sin(view.az), c = -Math.cos(view.az);  // hide tall scenery standing between the camera and the green
  for (const [o, x, y, h] of tall) { const f = x * s + y * c; o.visible = h < 2 || f < 1; }
}
new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (world) { frame(); Object.assign(view, want, { c: want.c.clone() }); placeCam(1); } }).observe(stage);

/* ---------- ball, putter, aim ---------- */
const ball = { x: 0, y: 0, vx: 0, vy: 0 }, ballMat = mat('#ffffff', 130);
const skin = c => tex(64, 32, g => { g.fillStyle = c; g.fillRect(0, 0, 64, 32); g.fillStyle = c === '#ffffff' ? '#ff5c98' : '#ffffff'; g.fillRect(0, 13, 64, 6); });
const skins = COLORS.map(skin), ballMesh = new T.Mesh(new T.SphereGeometry(R, 24, 18), ballMat); ballMesh.castShadow = true; scene.add(ballMesh);
const putter = new T.Group(), arm = new T.Group(); putter.add(arm); scene.add(putter);
{ const m = M.rail.clone(); m.map = stripes('#ffffff', '#e81c3c'); m.map.repeat.set(1, 5); arm.position.y = 2.6;
  const s = add(arm, new T.CylinderGeometry(0.05, 0.05, 2.6, 10), m, 0, 0, -1.3); s.rotation.x = 0.0; add(arm, new T.BoxGeometry(0.62, 0.2, 0.18), mat('#35bdc6', 120), 0.1, 0, -2.5); add(arm, new T.CylinderGeometry(0.075, 0.07, 0.7, 10), M.choc, 0, 0, -0.3); }
const dots = Array.from({ length: 9 }, (_, i) => { const o = new T.Mesh(new T.SphereGeometry(0.12 - i * 0.006, 10, 8), new T.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#ffd62e' })); scene.add(o); return o; });
const bits = Array.from({ length: 70 }, (_, i) => { const o = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.22, 6), new T.MeshBasicMaterial({ color: ['#fff', '#ffe04a', '#22b8d8', '#8a4be0', '#ff3d7f'][i % 5] })); o.visible = false; o.v = new T.Vector3(); o.life = 0; scene.add(o); return o; });
function burst(x, y, z, n, color) { bits.slice(0, calm ? 0 : n).forEach((b, i) => { b.visible = true; b.life = 1.3; b.material.color.set(color || ['#ffffff', '#ffe04a', '#22b8d8', '#8a4be0', '#ff3d7f'][i % 5]); b.position.copy(V(x, y, z)); const a = Math.random() * 2 * PI, s = 0.6 + Math.random() * 2.4; b.v.set(s * Math.cos(a), 4 + Math.random() * 4, s * Math.sin(a)); }); }

/* ---------- sound ---------- */
let ac = null, sound = true, music = true, beat = 0, nextAt = 0;
function wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } }
function note(f, at, len, vol, type = 'square', to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0008, at + len); o.connect(g).connect(ac.destination); o.start(at); o.stop(at + len + 0.02); }
function sfx(k, v = 1) {
  if (!ac || !sound) return; const t = ac.currentTime;
  if (k === 'putt') { note(900, t, 0.07, 0.25, 'triangle', 300); note(190, t, 0.09, 0.3, 'sine', 90); }
  if (k === 'wall') note(420, t, 0.07, Math.min(0.25, v * 0.05), 'triangle', 180);
  if (k === 'gum') note(300, t, 0.2, 0.16, 'sine', 900);
  if (k === 'cup') [0, 0.07, 0.13].forEach((d, i) => note(520 - i * 90, t + d, 0.08, 0.22, 'triangle', 240));
  if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => note(f, t + 0.25 + i * 0.1, 0.24, 0.07));
  if (k === 'splash') { note(420, t, 0.35, 0.25, 'sine', 70); note(240, t + 0.12, 0.3, 0.2, 'sine', 50); }
  if (k === 'pipe') note(200, t, 0.55, 0.12, 'sine', 1100);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12), TUNE = [72, 0, 76, 79, 0, 76, 72, 0, 74, 0, 77, 81, 79, 0, 77, 0, 76, 0, 79, 84, 0, 79, 76, 0, 74, 76, 77, 74, 72, 0, 67, 0], BASS = [48, 53, 48, 55, 48, 52, 55, 48];
setInterval(() => { if (!ac || !music || G0.st === 'title' || document.hidden || ac.state !== 'running') { nextAt = 0; return; }
  if (!nextAt) nextAt = ac.currentTime + 0.05;
  while (nextAt < ac.currentTime + 0.25) { const s = beat % 32, n = beat % 128 >= 64 && beat % 128 < 96 ? TUNE[s] && TUNE[s] - 5 : TUNE[s]; if (n) note(N(n), nextAt, 0.17, 0.022); const b = BASS[(beat >> 2) % 8]; if (s % 4 === 0) note(N(b), nextAt, 0.2, 0.07, 'triangle'); if (s % 4 === 2) { note(N(b + 16), nextAt, 0.09, 0.022, 'triangle'); note(N(b + 19), nextAt, 0.09, 0.022, 'triangle'); } beat++; nextAt += 0.145; } }, 90);

/* ---------- game state ---------- */
const G0 = { st: 'title', n: 1, cur: 0, hole: 0, strokes: 0, scores: [[]], aim: PI / 2, p: 0, t: 0, last: [0, 0], still: 0, roll: 0, wait: 0, pipe: null };
const sum = a => a.reduce((s, v) => s + (v || 0), 0), parTo = k => sum(HOLES.slice(0, k).map(h => h.par));
const rel = d => d === 0 ? 'even par' : d > 0 ? d + ' over par' : -d + ' under par';
let best = null; try { best = +localStorage.getItem('sugarlinks-best') || null; } catch (e) {}
let shots = 0, toastT = 0;
const toast = (s, ms = 1500) => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); };
const touch = matchMedia('(pointer: coarse)').matches;
function hud() {
  const on = G0.st !== 'title'; $('sign').hidden = $('who').hidden = !on;
  $('hn').textContent = hole.name; $('hp').textContent = `Hole ${G0.hole + 1}, par ${hole.par}`;
  $('wd').style.background = COLORS[G0.cur]; $('wn').textContent = Online.name(G0.cur);
  $('ns').textContent = G0.strokes; $('nt').textContent = sum(G0.scores[G0.cur] || []) + G0.strokes;
  const wait = Online.on && !Online.mine(); $('tip').hidden = !(on && (shots < 2 || wait) && G0.st === 'aim'); $('online').hidden = !Online.on;
  $('tt').textContent = wait ? (Online.here ? 'Your friend is putting.' : 'Waiting for your friend. The link is under Online.') : touch ? 'Drag on the course to aim. Hold Putt, let go to swing.' : 'Point to aim. Hold the mouse button to build power, let go to putt.';
}
function place(x, y) { Object.assign(ball, { x, y, vx: 0, vy: 0 }); G0.last = [x, y]; ballMesh.visible = true; ballMesh.scale.setScalar(1); }
function tee() { G0.strokes = 0; place(...hole.tee); G0.aim = PI / 2; G0.st = 'aim'; ballMat.map = skins[G0.cur]; ballMat.needsUpdate = true; hud(); toast(Online.on ? (G0.cur === Online.seat ? 'Your turn' : 'Friend’s turn') : G0.n > 1 ? 'Player ' + (G0.cur + 1) : hole.name, 1200); }
function start(n) { Object.assign(G0, { n, cur: 0, hole: 0, scores: Array.from({ length: n }, () => []) }); $('title').classList.remove('on'); turn = 0; build(0); tee(); }
function toTitle() { G0.st = 'title'; $('card').classList.remove('on'); $('title').classList.add('on'); build(8); ballMesh.visible = false; showBest(); hud(); }
const showBest = () => { $('best').textContent = best ? `Best round: ${best} (${rel(best - parTo(9))})` : 'Nine holes, par ' + parTo(9); };
function finish(score, msg) {
  G0.scores[G0.cur][G0.hole] = score; G0.strokes = 0; G0.st = 'done'; toast(msg, 1700);
  G0.wait = 1.9;
}
function after() {
  if (G0.cur < G0.n - 1) { G0.cur++; return tee(); }
  if (G0.hole === 8) { const m = Online.on ? sum(G0.scores[Online.seat]) : Math.min(...G0.scores.map(sum)); if (!best || m < best) { best = m; try { localStorage.setItem('sugarlinks-best', m); } catch (e) {} } sfx('win'); burst(...hole.cup, 2, 70); }
  card(true);
}
let peek = false;
function card(next) {
  peek = !next; const end = next && G0.hole === 8, tot = G0.scores.map(sum), k = G0.scores[0].filter(v => v).length;
  $('ch').textContent = end ? 'Round complete' : 'Scorecard';
  if (end && G0.n > 1) { const m = Math.min(...tot), w = tot.map((v, i) => v === m ? i + 1 : 0).filter(Boolean); $('cs').textContent = w.length > 1 ? `${Online.on ? 'You' : `Players ${w.join(' and ')}`} tie on ${m}.` : `${Online.on && w[0] - 1 === Online.seat ? 'You win' : Online.name(w[0] - 1) + ' wins'} with ${m}, ${rel(m - parTo(9))}.`; }
  else if (G0.n === 1) $('cs').textContent = k ? `${tot[0]} strokes, ${rel(tot[0] - parTo(k))} after ${k} ${k > 1 ? 'holes' : 'hole'}.` : 'No holes finished yet.';
  else $('cs').textContent = next ? 'Next up: ' + HOLES[G0.hole + 1].name : 'Lowest total wins.';
  $('ct').innerHTML = `<table><thead><tr><th>Hole</th>${HOLES.map((_, i) => `<th>${i + 1}</th>`).join('')}<th>Sum</th></tr></thead><tbody><tr><th>Par</th>${HOLES.map(h => `<td>${h.par}</td>`).join('')}<td>${parTo(9)}</td></tr>${G0.scores.map((s, p) => `<tr><th aria-label="${Online.name(p)}"><i class="dot" style="background-color:${COLORS[p]}"></i> ${Online.on ? Online.name(p) : 'P' + (p + 1)}</th>${HOLES.map((h, i) => `<td class="${s[i] && s[i] < h.par ? 'u' : i === G0.hole ? 'now' : ''}">${s[i] || ''}</td>`).join('')}<td>${tot[p]}</td></tr>`).join('')}</tbody></table>`;
  $('next').textContent = peek ? 'Back to the green' : end ? 'Play again' : 'Next hole'; if (next) G0.st = end ? 'end' : 'card'; $('card').classList.add('on'); $('next').focus({ preventScroll: true });
}
$('next').onclick = () => { if (!peek && !Online.free()) return Online.here || Online.show(); $('card').classList.remove('on'); $('next').blur(); if (peek) { peek = false; return; } if (G0.hole === 8) { if (!Online.on) return toTitle(); start(2); return Online.commit(); } G0.hole++; G0.cur = 0; turn = 0; build(G0.hole); tee(); Online.commit(); };
$('online').onclick = $('friend').onclick = () => Online.show();
const open = () => $('card').classList.contains('on');

/* ---------- input ---------- */
let chargeT = 0, swing = 0;
const charge = () => { if (G0.st === 'aim' && !open() && Online.mine()) { G0.st = 'charge'; chargeT = 0; G0.p = 0; hud(); } };
const release = () => { if (G0.st === 'charge') { if (G0.p < 0.02 || !Online.mine()) { G0.st = 'aim'; return hud(); } G0.st = 'swing'; swing = 0; } };
const cancel = () => { if (G0.st === 'charge') { G0.st = 'aim'; G0.p = 0; hud(); } };
const ray = new T.Raycaster();
function aimAt(e) {
  if (G0.st !== 'aim' || !Online.mine()) return; const r = cv.getBoundingClientRect(), z = hole.h(ball.x, ball.y) + R, o = new T.Vector3();
  ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam);
  if (ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -z), o) && Math.hypot(o.x - ball.x, -o.z - ball.y) > 0.3) G0.aim = Math.atan2(-o.z - ball.y, o.x - ball.x);
}
cv.addEventListener('pointermove', aimAt);
cv.addEventListener('pointerdown', e => { wake(); aimAt(e); cv.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') { if (e.button === 0) charge(); else cancel(); } });
cv.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) release(); });
cv.addEventListener('pointercancel', cancel);
for (const el of [cv, $('putt')]) el.addEventListener('contextmenu', e => e.preventDefault());
$('putt').addEventListener('pointerdown', e => { wake(); $('putt').setPointerCapture(e.pointerId); charge(); });
$('putt').addEventListener('pointerup', release); $('putt').addEventListener('pointercancel', cancel);
const keys = {};
addEventListener('keydown', e => {
  if (G0.st === 'title' || open() || Online.open) return; if (e.key === 'Escape') return cancel();
  if (e.key === ' ' && !(document.activeElement && document.activeElement.closest('.set'))) { e.preventDefault(); if (!e.repeat) { wake(); charge(); } }
  if (e.key.startsWith('Arrow')) { keys[e.key] = e.shiftKey ? 0.25 : 1; e.preventDefault(); }
});
addEventListener('keyup', e => { keys[e.key] = 0; if (e.key === ' ') release(); });
addEventListener('blur', () => { cancel(); for (const k in keys) keys[k] = 0; });
$('turn').onclick = () => { turn = (turn + 1) % 8; frame(); if (turn === 0) want.az += 0; };
$('top').onclick = () => { topView = !topView; $('top').setAttribute('aria-pressed', topView); frame(); };
$('cards').onclick = () => { if (G0.st !== 'title' && !open()) { cancel(); card(false); } };
$('snd').onclick = () => { wake(); sound = !sound; $('snd').setAttribute('aria-pressed', sound); };
$('mus').onclick = () => { wake(); music = !music; $('mus').setAttribute('aria-pressed', music); };
let players = 1;
const drawPick = () => { $('pick').innerHTML = [1, 2, 3, 4].map(n => `<button id="p${n}" aria-pressed="${n === players}" data-n="${n}">${n}</button>`).join(''); };
$('pick').onclick = e => { const n = +e.target.dataset.n; if (n) { players = n; drawPick(); $('p' + n).focus(); } };
$('play').onclick = () => { wake(); $('play').blur(); start(players); };

/* ---------- loop ---------- */
const bounce = (k, v, g) => { sfx(k, v); if (g) { const m = gumMesh.get(g); m.pop = 1; } };
function sunk() {
  G0.st = 'sink'; G0.wait = 0.45; sfx('cup');
}
function update(dt) {
  G0.t += dt; const s = G0.st, own = Online.mine();
  if (s === 'charge' && own) { chargeT += dt; const q = chargeT / 1.15 % 2; G0.p = q < 1 ? q : 2 - q; }
  if (s === 'aim' && own) { const l = (keys.ArrowLeft || 0) + (keys.ArrowUp || 0) - (keys.ArrowRight || 0) - (keys.ArrowDown || 0); G0.aim += l * dt * 1.1; }
  if (s === 'swing') { swing += dt; if (swing > 0.13) { Online.struck({ a: G0.aim, p: G0.p, x: ball.x, y: ball.y, t: G0.t }); const v = putSpeed(G0.p); G0.last = [ball.x, ball.y]; ball.vx = v * Math.cos(G0.aim); ball.vy = v * Math.sin(G0.aim); G0.strokes++; shots++; G0.st = 'roll'; G0.still = G0.roll = 0; sfx('putt'); hud(); } }
  if (s === 'roll' || s === 'swing' && (own || G0.st === 'roll') || (s === 'aim' || s === 'charge') && own) {
    const r = step(ball, hole, G0.t, dt, bounce);
    if (r === 'cup') { if (!G0.strokes) G0.strokes = 1; sunk(); }
    else if (r === 'fudge') { sfx('splash'); burst(ball.x, ball.y, 0.1, 26, '#6b3418'); ballMesh.visible = false; if (s === 'roll') G0.strokes++; G0.st = 'splash'; G0.wait = 1.1; toast('Splash! One stroke penalty', 1300); hud(); }
    else if (r) { sfx('pipe'); G0.pipe = r; G0.pv = Math.max(3.2, Math.hypot(ball.vx, ball.vy) * 0.6); G0.st = 'pipe'; G0.wait = 0.65; ballMesh.visible = false; }
    else if (s === 'roll') {
      G0.roll += dt; G0.still = Math.hypot(ball.vx, ball.vy) < 0.04 ? G0.still + dt : 0;
      if (G0.still > 0.2 || G0.roll > 16) { if (G0.strokes >= MAX) finish(MAX, 'Picked up at ' + MAX); else { G0.st = 'aim'; G0.aim = Math.atan2(hole.cup[1] - ball.y, hole.cup[0] - ball.x); hud(); } }
    }
  }
  if (G0.wait > 0 && (G0.wait -= dt) <= 0) {
    if (s === 'sink') { const k = G0.strokes, d = k - hole.par; ballMesh.visible = false; burst(...hole.cup, hole.h(...hole.cup) + 0.3, d <= 0 ? 70 : 24); sfx('win'); finish(Math.min(k, MAX), k === 1 ? 'Hole in one!' : ({ '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' })[d] || k + ' strokes'); }
    else if (s === 'splash') { if (G0.strokes >= MAX) finish(MAX, 'Picked up at ' + MAX); else { place(...G0.last); G0.st = 'aim'; hud(); } }
    else if (s === 'pipe') { const p = G0.pipe; Object.assign(ball, { x: p.ox, y: p.oy + 0.1, vx: 0.0, vy: G0.pv }); ballMesh.visible = true; G0.st = 'roll'; G0.still = 0; }
    else if (s === 'done') after();
  }
}
let prev = 0, acc = 0, px = 0, py = 0; const STEP = 1 / 240, axis = new T.Vector3(), quat = new T.Quaternion();
function draw(now) {
  requestAnimationFrame(draw); const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
  if (Online.on || !(peek && open())) { acc += dt; while (acc >= STEP) { update(STEP); acc -= STEP; } }
  Online.frame();
  const s = G0.st, z = hole.h(ball.x, ball.y), dx = ball.x - px, dy = ball.y - py, d = Math.hypot(dx, dy); px = ball.x; py = ball.y;
  if (d > 1e-5 && d < 1) { axis.set(-dy / -d * -1, 0, -dx / d); quat.setFromAxisAngle(axis, d / R); ballMesh.quaternion.premultiply(quat); }
  ballMesh.position.copy(V(ball.x, ball.y, z + R));
  if (s === 'sink') { const k = 1 - G0.wait / 0.45; ballMesh.position.lerpVectors(V(ball.x, ball.y, z + R), V(...hole.cup, z - 0.45), k); }
  const away = Math.hypot(ball.x - hole.cup[0], ball.y - hole.cup[1]); flag.position.y += (hole.h(...hole.cup) + (['roll', 'sink', 'done'].includes(s) && away < 2.2 ? 1.1 : 0) - flag.position.y) * Math.min(1, dt * 9);
  const aiming = s === 'aim' || s === 'charge', ca = Math.cos(G0.aim), sa = Math.sin(G0.aim);
  putter.visible = aiming || s === 'swing' || (s === 'roll' && G0.roll < 0.35);
  if (putter.visible) { const o = s === 'roll' ? G0.last : [ball.x, ball.y]; putter.position.copy(V(o[0] - ca * 0.34, o[1] - sa * 0.34, hole.h(...o) + 0.02)); putter.rotation.y = G0.aim - PI / 2;
    const back = 0.12 + G0.p * 0.75; arm.rotation.x = s === 'charge' ? -back : s === 'swing' ? -back * (1 - swing / 0.13) : s === 'roll' ? Math.min(0.5, G0.roll * 3) : -0.05; }
  dots.forEach((o, i) => { o.visible = aiming; const r = 0.5 + i * 0.36, x = ball.x + ca * r, y = ball.y + sa * r; o.visible = aiming && hole.floors.some(f => inside(f, x, y)); o.position.copy(V(x, y, hole.h(x, y) + 0.1)); });
  $('fill').style.clipPath = `inset(0 ${100 - (['charge', 'swing', 'roll'].includes(s) ? G0.p : 0) * 100}% 0 0)`;
  for (const [g, m] of gumMesh) { m.pop = Math.max(0, (m.pop || 0) - dt * 4); m.scale.set(g[2] * (1 + m.pop * 0.18), g[2] * (1 - m.pop * 0.2), g[2] * (1 + m.pop * 0.18)); }
  for (const b of bits) if (b.life > 0) { b.life -= dt; b.v.y -= 11 * dt; b.position.addScaledVector(b.v, dt); b.rotation.x += dt * 9; b.rotation.z += dt * 6; b.visible = b.life > 0; }
  for (const f of anim) f(G0.t);
  if (s === 'title' && !calm) want.az += dt * 0.08;
  placeCam(1 - Math.exp(-dt * 5)); renderer.render(scene, cam);
}

/* ---------- boot, keeping the round across a page update ---------- */
function boot(data) {
  drawPick(); $('load').hidden = true; $('menu').hidden = false; const d = data && data.round;
  if (d && d.scores) { players = d.n; Object.assign(G0, { n: d.n, cur: d.cur, hole: d.hole, scores: d.scores }); $('title').classList.remove('on'); build(d.hole); tee(); G0.strokes = d.strokes; if (d.strokes) place(...d.at); if (d.scores[d.cur][d.hole]) after(); hud(); }
  else { toTitle(); Online.start(); }
  ready = true; requestAnimationFrame(draw);
}
/* online rounds: see net.js */
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && num(v, a, b), onCourse = (x, y) => num(x, -60, 60) && num(y, -60, 60);
Online.init({ id: 'standard', clock: t => t === undefined ? G0.t : G0.t = t, cur: () => G0.cur, settled: () => ['title', 'aim', 'charge', 'card', 'end'].includes(G0.st), over: () => G0.st === 'card' || G0.st === 'end',
  snap: () => ({ st: G0.st === 'card' || G0.st === 'end' ? 'over' : 'aim', hole: G0.hole, cur: G0.cur, strokes: G0.strokes, scores: G0.scores.map(b => HOLES.map((_, i) => b[i] || 0)), at: [ball.x, ball.y], aim: G0.aim }),
  good: g => !!g && ['aim', 'over'].includes(g.st) && int(g.hole, 0, 8) && int(g.cur, 0, 1) && int(g.strokes, 0, 99) && Array.isArray(g.scores) && g.scores.length === 2 && g.scores.every(b => Array.isArray(b) && b.length === 9 && b.every(v => int(v, 0, 99))) && Array.isArray(g.at) && onCourse(...g.at) && num(g.aim, -1e4, 1e4),
  apply(g, first) {
    const was = G0.st, over = was === 'card' || was === 'end', moved = first || over || g.cur !== G0.cur, fresh = first || g.hole !== G0.hole; Object.assign(G0, { n: 2, cur: g.cur, hole: g.hole, scores: g.scores, wait: 0, p: 0 }); $('title').classList.remove('on');
    if (fresh) { turn = 0; build(g.hole); } if (g.st === 'over') { G0.strokes = 0; return card(true); }
    if (over || first) { peek = false; $('card').classList.remove('on'); $('next').blur(); } if (moved) tee(); G0.st = 'aim'; G0.strokes = g.strokes; place(...g.at); G0.aim = g.aim;
  },
  aim: () => [G0.aim, G0.st === 'charge' ? G0.p : 0, ball.x, ball.y, G0.t], okAim: a => num(a[0], -1e4, 1e4) && num(a[1], 0, 1) && onCourse(a[2], a[3]),
  show(a) { G0.aim += Math.atan2(Math.sin(a[0] - G0.aim), Math.cos(a[0] - G0.aim)) * 0.25; G0.st = a[1] > 0 ? 'charge' : 'aim'; G0.p += (a[1] - G0.p) * 0.35; ball.x = a[2]; ball.y = a[3]; },
  okShot: s => num(s.a, -1e4, 1e4) && num(s.p, 0, 1) && onCourse(s.x, s.y),
  fire(s) { place(s.x, s.y); G0.aim = s.a; G0.p = s.p; swing = 1; G0.st = 'swing'; G0.t -= STEP; },   // the next tick strikes, on the same clock as theirs
  fresh() { start(2); }, left() { players = 1; drawPick(); G0.n = 1; G0.scores = [[]]; toTitle(); }, hud, say: t => toast(t, 1700) });
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => Online.on || G0.st === 'title' || G0.st === 'end' ? {} : { round: { n: G0.n, cur: G0.cur, hole: G0.hole, scores: G0.scores, strokes: G0.strokes, at: ball.vx || ball.vy || G0.st === 'splash' || G0.st === 'pipe' ? G0.last : [ball.x, ball.y] } });
const fonts = document.fonts ? Promise.race([document.fonts.load('40px "Titan One"').catch(() => 0), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fonts.then(() => hot && hot.ready ? hot.ready(boot) : boot((hot && hot.data) || {}));
window.golf = { state: G0, ball, build, tee, card };
}
