// Holes 3 to 9: painted grounds, and the sprites that move over them. Uses the tools in art.js.
const PALE = ['#7d858c', '#d3dade', '#ffffff'], ORANGE = ['#8a3000', '#f07a14', '#ffc070'], LEMON = ['#8a7400', '#f0dc1c', '#fffbb0'], LIME = ['#0c6a10', '#26d32c', '#b8ffb0'], RED = ['#7a0018', '#e81838', '#ff9aa8'], PINK = ['#a04868', '#f2a0bc', '#ffe2ec'], SOUR = ['#5a8a48', '#b4e0a0', '#eaffdc'], RUM = ['#8a5c00', '#e8c84a', '#fff4b4'];
const donut = (g, x, y, r, pal, sx = 1, sy = 0.93) => { g.save(); g.translate(x, y); g.scale(sx, sy);
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(-r * 0.05, r * 0.1, r * 1.04, 0, 7); g.closePath(); g.moveTo(r * 0.22, 0); g.arc(0, 0, r * 0.22, 0, Math.PI * 2); g.fill('evenodd');
  const s = g.createRadialGradient(r * 0.1, -r * 0.15, r * 0.2, 0, 0, r); s.addColorStop(0, pal[0]); s.addColorStop(0.3, pal[1]); s.addColorStop(0.58, pal[2]); s.addColorStop(0.82, pal[1]); s.addColorStop(1, pal[0]);
  g.fillStyle = s; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.closePath(); g.moveTo(r * 0.26, 0); g.arc(0, 0, r * 0.26, 0, Math.PI * 2); g.fill('evenodd');
  if (r > 11) { g.lineWidth = r * 0.07; g.strokeStyle = pal[0]; g.globalAlpha = 0.35; for (let i = 0; i < 9; i++) { const a = i * 0.7; g.beginPath(); g.arc(r * 0.62 * Math.cos(a), r * 0.62 * Math.sin(a), r * 0.13, a, a + 4); g.stroke(); } }
  g.restore(); };
const sprite = (w, h, draw, s = 26) => { const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.translate(w / 2, h / 2); g.lineJoin = g.lineCap = 'round'; draw(g); dither(g, w, h, s); return c; };
const put = (g, c, x, y, a = 0, sx = 1, sy = 1) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(sx, sy); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore(); };
const T = {   // shared ground textures, made on first use
  sand: () => sheet((x, y) => { const q = Math.sin(y * 0.95 + fbm(x / 26, y / 20) * 16); return lit([226, 178, 96], 0.82 + q * 0.1 + hash(x, y) * 0.16); }),
  sea: () => sheet((x, y) => { const q = fbm(x / 22, y / 22) * 3, r = Math.max(0, 1 - Math.abs(noise(x / 21 + q, y / 21 + q) - 0.5) * 9); return mix(lit([44, 84, 172], 0.8 + fbm(x / 14, y / 14) * 0.45 + hash(x, y) * 0.1), [120, 210, 240], r * 0.75); }) };
const tex = n => (typeof T[n] === 'function' ? T[n] = T[n]() : T[n]);
const paint = (g, p, t) => { g.save(); g.clip(p); g.drawImage(tex(t), 0, 0); g.restore(); };
const oval = (cx, cy, rx, ry, a0 = 0, a1 = 6.283, n = 30) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

/* Rails follow the outline of the grass by themselves: a red top, with a shaded face hanging below it. */
function outward(p) { let area = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; }); const s = area > 0 ? 1 : -1; return p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [s * (b[1] - a[1]) / l, -s * (b[0] - a[0]) / l]; }); }
function railLines(q) {
  const p = q.p, n = outward(p), N = p.length, skip = i => [...(q.open || []), ...(q.bare || [])].includes((i + N) % N), out = [];
  const at = i => { const a = n[(i - 1 + N) % N], b = n[i % N], A = skip(i - 1) ? b : a, B = skip(i) ? a : b, x = A[0] + B[0], y = A[1] + B[1], l = Math.hypot(x, y) || 1, k = 1 / Math.max(0.55, l / 2), ux = x / l, uy = y / l; return [p[i % N][0] + ux * 3 * k, p[i % N][1] + uy * 3 * k - 6 * Math.max(0, -uy)]; };
  const start = [...p.keys()].find(i => !skip(i) && skip(i - 1)); if (start == null) { return [[...p.map((_, i) => at(i)), at(0), at(1)]]; }
  for (let k = 0, line = null; k <= N; k++) { const i = start + k; if (k < N && !skip(i)) { line = line || [at(i)]; line.push(at(i + 1)); } else if (line) { out.push(line); line = null; } }
  return out;
}
function railing(g, line) {
  g.lineJoin = 'miter'; g.miterLimit = 4; g.lineCap = 'butt'; g.lineWidth = 6;
  for (let d = 7; d > 0; d--) for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], up = Math.abs(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), right = (b[1] - a[1]) * (b[0] - a[0]) < 0; g.strokeStyle = up < 0.25 ? '#6e1c12' : right ? '#cf7a62' : '#6a1a10'; g.beginPath(); g.moveTo(a[0], a[1] + d); g.lineTo(b[0], b[1] + d); g.stroke(); }
  g.strokeStyle = '#b93a28'; g.stroke(path(line, false)); g.save(); g.translate(-1, -1.6); g.lineWidth = 1; g.strokeStyle = '#dd6a50'; g.stroke(path(line, false)); g.restore();
}
function lawn(g, h, greens = h.greens, cliff = 0) {
  for (const q of greens) {
    const p = path(q.p); g.save(); g.shadowColor = 'rgba(0,16,0,.85)'; g.shadowBlur = 9; g.shadowOffsetX = -3; g.shadowOffsetY = 5 + cliff; g.fillStyle = '#0a3a14'; g.fill(p); g.restore();
    for (let d = cliff; d > 0; d -= 1) { g.save(); g.translate(0, d); g.fillStyle = d > cliff - 2 ? '#04240c' : '#0c4c1a'; g.fill(p); g.restore(); }
    const shade = (x, y) => { const [a, b] = h.slope(x, y, 0); return 1 - 0.0034 * b + 0.0028 * a; };
    g.save(); g.clip(p); g.drawImage(sheet((x, y) => lit([36, 140, 44], (0.8 + hash(x, y) * 0.34 + (noise(x / 3, y / 2) - 0.5) * 0.12) * shade(x, y))), 0, 0);
    g.filter = 'blur(3px)'; g.lineWidth = 9; g.strokeStyle = 'rgba(0,30,0,.55)'; for (const l of railLines(q)) { g.save(); g.translate(2, 9); g.stroke(path(l, false)); g.restore(); } g.restore();
  }
  for (const q of greens) for (const l of railLines(q)) railing(g, l);
  for (const w of h.walls || []) { g.save(); g.filter = 'blur(2px)'; g.lineWidth = 8; g.strokeStyle = 'rgba(0,30,0,.6)'; g.translate(2, 7); g.stroke(path(w, false)); g.restore(); railing(g, w.map(([x, y]) => [x, y - 2])); }
}
function walkway(g, h, left, right, deep, label) {   // bricks behind the tees, square to them, with the maker's sign
  const [m, a, n] = [h.tees[1], h.along, h.out], at = (u, v) => [m[0] + a[0] * u + n[0] * v, m[1] + a[1] * u + n[1] * v], ang = Math.atan2(a[1], a[0]);
  g.save(); g.clip(path([at(-left, 3), at(right, 3), at(right, deep), at(-left, deep)])); g.drawImage(bricks(ang), 0, 0); g.restore(); g.lineWidth = 2; g.strokeStyle = '#2a0c0a'; g.stroke(path([at(-left, 3), at(right, 3)], false));
  const s = at(6, 27); pathSign(g, s[0], s[1], ang, label);
}
function bag(g, x, y, w, h, a, c, label, pal) {   // a packet of sweets
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-w / 2 - 2, -h / 2 + 4, w, h); const s = g.createLinearGradient(-w / 2, 0, w / 2, 0); s.addColorStop(0, c[0]); s.addColorStop(0.5, c[1]); s.addColorStop(1, c[0]); g.fillStyle = s; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = -w / 2; i < w / 2; i += 3) { g.fillRect(i, -h / 2, 1.5, 3); g.fillRect(i, h / 2 - 3, 1.5, 3); } for (let i = 0; i < 4; i++) donut(g, (i - 1.5) * w * 0.23, h * 0.27, Math.min(w, h) * 0.13, pal[i % pal.length]);
  g.textAlign = 'center'; word(g, 'SUGAR LINKS', 0, -h * 0.06, `900 italic ${w * 0.17}px "Arial Black",Arial,sans-serif`, '#fff', '#14286c', 4, w * 0.84); g.fillStyle = '#ffee30'; g.font = `900 ${w * 0.1}px "Arial Black",Arial,sans-serif`; g.fillText(label, 0, h * 0.09, w * 0.8); g.restore();
}
const start = i => { seed = 40 + i * 7; const h = HOLES[i], c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); hedge(g, 15000); return [h, c, g]; };
const finish = (g, h, c) => { h.cups.forEach(q => cup(g, q)); dither(g, W, H); return c; };
const beach = (g, sand, sea) => { if (sand) { g.save(); g.shadowColor = '#020'; g.shadowBlur = 6; g.fillStyle = '#c89a50'; g.fill(rough(sand, 12)); g.restore(); paint(g, rough(sand, 12), 'sand'); } if (sea) { const p = rough(sea, 12); g.save(); g.filter = 'blur(3px)'; g.lineWidth = 8; g.strokeStyle = 'rgba(100,200,230,.7)'; g.stroke(p); g.restore(); paint(g, p, 'sea'); } };

function paintChew() {
  const [h, c, g] = start(2);
  beach(g, [[92, -10], [300, -8], [420, 0], [560, 22], [616, 60], [616, 104], [560, 150], [470, 150], [420, 200], [396, 300], [330, 340], [240, 360], [120, 360], [80, 240], [78, 100]], [[110, 30], [230, 16], [360, 8], [398, 20], [420, 120], [406, 160], [376, 180], [388, 290], [300, 312], [200, 330], [130, 312], [92, 240], [84, 130]]);
  lawn(g, h);
  g.save(); g.filter = 'blur(3px)'; g.lineWidth = 16; g.strokeStyle = 'rgba(0,30,0,.6)'; g.stroke(path([[172, 198], [346, 102]], false)); g.restore(); g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#3c5a30'; g.stroke(path([[172, 196], [350, 97]], false));
  [['#d01040', 184, 176], ['#e05010', 222, 154], ['#d0b810', 260, 133], ['#3cc41c', 298, 112], ['#d8d078', 336, 91]].forEach(([k, x, y]) => { g.save(); g.translate(x, y); g.rotate(-0.5); for (const [o, s] of [[4, '#0006'], [2, '#0003']]) { g.fillStyle = s; g.beginPath(); g.ellipse(o, o, 21, 17, 0, 0, 7); g.fill(); } g.fillStyle = k; g.beginPath(); g.ellipse(4, 3, 21, 17, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(4, 3, 21, 17, 0, 0, 7); g.fill(); const s = g.createRadialGradient(-6, -7, 2, 0, 0, 22); s.addColorStop(0, '#ffffffd0'); s.addColorStop(0.35, k); s.addColorStop(1, k); g.fillStyle = s; g.beginPath(); g.ellipse(0, 0, 20.5, 16.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 0, 13, 10, 0, 2.6, 5.4); g.stroke(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 1, 4.5, 3.6, 0, 0, 7); g.fill(); g.restore(); });
  walkway(g, h, 140, 90, 70, 'GUMMIES'); parSign(g, 446, 268, 0, '3'); return finish(g, h, c);
}
function paintBreak() {
  const [h, c, g] = start(3);
  beach(g, [[170, 180], [215, 214], [262, 214], [300, 150], [300, 60], [500, 14], [500, -8], [110, -8]], [[104, -10], [470, -10], [440, 14], [282, 20], [282, 190], [220, 196], [192, 180], [150, 100], [100, 70]]);
  // eight ball afloat under the tube
  g.save(); g.translate(236, 133); const e = g.createRadialGradient(-10, -14, 3, 0, 0, 40); e.addColorStop(0, '#777'); e.addColorStop(0.3, '#1a1a1a'); e.addColorStop(1, '#000'); g.fillStyle = e; g.beginPath(); g.arc(0, 0, 39, 0, 7); g.fill(); g.fillStyle = '#ddd'; g.beginPath(); g.ellipse(15, 10, 16, 15, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = '900 20px Arial'; g.textAlign = 'center'; g.fillText('8', 15, 17); g.restore();
  lawn(g, h, h.greens.filter(q => !q.table));
  // pool table
  const box = (x, y, w, hh, s) => { g.fillStyle = s; g.fillRect(x, y, w, hh); };
  g.save(); g.shadowColor = '#000c'; g.shadowBlur = 10; g.shadowOffsetY = 5; box(281, 11, 325, 186, '#7a1c10'); g.restore(); box(281, 181, 325, 17, '#b8553c'); box(281, 11, 325, 170, '#8a2214'); box(281, 11, 325, 2, '#c0503a'); box(290, 20, 307, 152, '#0c7a1c'); box(290, 20, 307, 13, '#3fc24a'); box(290, 20, 9, 152, '#35b440'); box(587, 20, 10, 152, '#35b440'); box(290, 162, 307, 10, '#1f9a30');
  g.save(); g.beginPath(); g.rect(299, 33, 288, 129); g.clip(); g.drawImage(sheet((x, y) => lit([34, 140, 44], 0.82 + hash(x, y) * 0.3)), 0, 0); g.filter = 'blur(3px)'; g.strokeStyle = 'rgba(0,30,0,.6)'; g.lineWidth = 6; g.strokeRect(299, 33, 288, 135); g.restore();
  for (let i = 0; i < 9; i++) for (const y of [16, 177]) box(334 + i * 27, y, 2, 2, '#ffe9c8'); for (const y of [62, 97, 130]) for (const x of [285, 600]) box(x, y, 2, 2, '#ffe9c8'); for (const x of [371, 515]) box(x, 96, 2, 2, '#e8ffe8');
  for (const [x, y] of [[281, 11], [579, 11], [281, 157], [579, 157]]) { box(x, y, 27, 25, '#f0a010'); box(x, y, 27, 3, '#ffd050'); box(x, y + 25, 27, 4, '#a86800'); } for (const [x, y] of [[428, 11], [428, 166]]) { box(x, y, 30, 16, '#f0a010'); box(x, y + (y > 99 ? 16 : 0), 30, 3, '#ffd050'); }
  g.fillStyle = '#000'; for (const [x, y] of [[297, 25], [442, 24], [590, 25], [297, 166], [442, 168], [590, 166]]) { g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.fill(); }
  for (const x of [380, 527]) { g.fillStyle = '#2f8a3a'; g.beginPath(); g.arc(x, 199, 10, Math.PI, 0); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(x, 199, 7.5, Math.PI, 0); g.fill(); }
  for (const [x, y, r] of h.candies) donut(g, x, y, r, RUM);
  walkway(g, h, 80, 118, 60, 'BUTTERSCOTCH'); parSign(g, 227, 274, 0, '4'); return finish(g, h, c);
}
function paintGrove() {
  const [h, c, g] = start(4);
  beach(g, [[80, 90], [170, 74], [190, 120], [200, 230], [240, 300], [200, 330], [70, 340]]); beach(g, [[480, 40], [540, -8], [640, -8], [640, 250], [570, 260], [560, 170]]);
  lawn(g, h);
  for (const [x, y] of [[118, 230], [107, 242]]) donut(g, x, y, 14, y > 235 ? ORANGE : LIME);
  bag(g, 118, 296, 74, 28, -0.52, ['#c01818', '#38b828'], 'GUMMIES', [RED, LEMON, LIME]); bag(g, 126, 320, 82, 28, -0.62, ['#c02878', '#ff78b8'], 'GUMMIES', [PINK, RED]); bag(g, 565, 32, 64, 60, 0.1, ['#b01870', '#ff70c0'], 'GUMMIES', [PINK, RED]); bag(g, 584, 84, 76, 28, 0.42, ['#a01868', '#ff80c4'], 'GUMMIES', [RED, PINK]); bag(g, 590, 284, 56, 66, -0.5, ['#d8b800', '#fff050'], 'GUMMIES', [LIME, RED, ORANGE]); bag(g, 532, 322, 88, 34, -0.22, ['#c01818', '#38b828'], 'GUMMIES', [LEMON, RED]);
  donut(g, 592, 60, 14, PINK); donut(g, 576, 322, 14, RED); donut(g, 554, 334, 13, PINK);
  walkway(g, h, 36, 40, 130, 'GUMMIES'); g.fillStyle = '#000'; for (const [x, y] of GUMBALLS) { g.beginPath(); g.ellipse(x, y, 3.6, 3, 0, 0, 7); g.fill(); }
  parSign(g, 188, 320, 0, '5'); return finish(g, h, c);
}
function paintRibbon() {
  const [h, c, g] = start(5);
  beach(g, [[190, 180], [186, 90], [240, 34], [320, 16], [396, 22], [420, 60], [500, 120], [500, 220], [440, 258], [350, 262], [320, 236], [240, 200]], [[232, 120], [262, 66], [320, 44], [400, 50], [440, 110], [490, 150], [478, 200], [420, 224], [350, 224], [330, 190], [250, 140]]);
  lawn(g, h, [{ p: [[308, 72], [370, 72], [430, 140], [430, 179], [364, 179], [308, 106]], open: [1, 4] }], 9); lawn(g, h, h.greens, 11);
  walkway(g, h, 170, 190, 200, 'FRUIT RIBBON'); parSign(g, 148, 155, 0, '6'); return finish(g, h, c);
}
const ribbon = () => {   // the twist of gummy that carries the ball across: drawn over it
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }), band = (p, a, b, k) => { const s = g.createLinearGradient(...k); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; const q = new Path2D(p); g.fill(q); g.lineWidth = 1.2; g.strokeStyle = '#5a120c'; g.stroke(q); };
  g.save(); g.filter = 'blur(3px)'; g.fillStyle = 'rgba(0,20,0,.5)'; g.fill(new Path2D('M300 182 L320 204 Q372 170 390 126 L452 104 L430 84 Z')); g.restore();
  band('M374 118 Q392 88 425 71 L453 97 Q420 102 388 124 Z', '#e07058', '#a83424', [380, 80, 450, 110]);
  const s = g.createLinearGradient(332, 90, 384, 130); s.addColorStop(0, '#e2745c'); s.addColorStop(1, '#6e1a12'); g.strokeStyle = '#5a120c'; g.lineWidth = 15; g.beginPath(); g.ellipse(358, 111, 20, 17, -0.5, 0, 7); g.stroke(); g.strokeStyle = s; g.lineWidth = 12.5; g.beginPath(); g.ellipse(358, 111, 20, 17, -0.5, 0, 7); g.stroke();
  band('M295 167 Q334 156 352 124 Q364 104 380 106 Q392 112 380 134 Q360 176 316 195 Z', '#b23c2a', '#ea8468', [300, 190, 376, 116]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,190,170,.6)'; g.stroke(new Path2D('M304 176 Q346 160 370 116')); dither(g, W, H); return c;
};
function paintMint() {
  const [h, c, g] = start(6);
  beach(g, [[86, 90], [130, 10], [240, -8], [640, -8], [640, 320], [540, 320], [300, 310], [240, 290], [86, 150]], [[90, 60], [130, 40], [210, 14], [190, 100], [118, 170], [90, 180]]);
  const pool = [[226, 118], [500, 100], [510, 178], [390, 180], [262, 206], [336, 272], [320, 280], [226, 280]]; paint(g, path(pool), 'sea');
  lawn(g, h);
  g.save(); g.filter = 'blur(4px)'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,14,30,.75)'; g.clip(path([[240, 118], [264, 114], [475, 114], [496, 122], [498, 160], [392, 160], [340, 124], [250, 200], [326, 274], [240, 274]])); g.stroke(path([[238, 280], [238, 116], [500, 112]], false)); g.restore();
  for (const [x, y] of [[253, 146], [263, 139], [462, 141], [472, 140], [470, 149], [266, 256], [278, 259]]) donut(g, x, y, 8, PALE);
  g.save(); g.globalAlpha = 0.6; g.translate(507, 222); g.rotate(-0.04); g.textAlign = 'center'; g.fillStyle = '#d8f4d8'; g.font = '900 italic 34px "Arial Black",Arial,sans-serif'; g.fillText('SUGAR', 0, 0, 146); g.fillRect(-56, 6, 112, 18); g.fillStyle = '#2a8a3c'; g.font = '900 13px "Arial Black",Arial,sans-serif'; g.fillText('WINTERMINT', 0, 20, 100); g.restore();
  for (const [x, y, r] of [[120, -4, 26], [155, -8, 18], [586, 6, 28], [616, 14, 26], [84, 268, 34], [530, 340, 28], [586, 326, 40]]) donut(g, x, y, r, PALE);
  bag(g, 462, 312, 104, 66, 0.12, ['#0c6a3c', '#28b070'], 'WINTERMINT', [PALE]);
  walkway(g, h, 100, 78, 80, 'WINTERMINT'); parSign(g, 342, 311, 0, '7'); return finish(g, h, c);
}
function paintSour() {
  const [h, c, g] = start(7);
  beach(g, oval(372, 162, 292, 188), oval(372, 160, 266, 166));
  lawn(g, h);
  g.fillStyle = '#000'; for (const [x, y] of [[508, 183], [532, 249]]) { g.beginPath(); g.ellipse(x, y + 1, 12, 9.5, 0, Math.PI, 0); g.fill(); }
  for (const [x, y, r, k] of [[116, 316, 16, SOUR], [100, 298, 21, PINK], [86, 330, 19, ORANGE], [256, 344, 22, PINK]]) donut(g, x, y, r, k);
  bag(g, 164, 316, 64, 104, -0.28, ['#a8c818', '#f4f060'], 'SOURS', [PINK, SOUR, ORANGE]);
  walkway(g, h, 95, 190, 160, 'SOURS'); parSign(g, 396, 326, 0, '8'); return finish(g, h, c);
}
const ROCKS = [[[391, 70], [402, 42], [428, 28], [456, 30], [470, 18], [492, 14], [520, 26], [540, 30], [560, 44], [562, 72], [569, 84], [566, 106], [552, 112], [540, 112], [528, 136], [512, 160], [500, 172], [470, 168], [462, 152], [484, 150], [500, 128], [520, 104], [534, 74], [530, 50], [508, 40], [486, 52], [462, 46], [440, 58], [420, 70], [410, 92], [412, 120], [396, 116]], [[404, 150], [420, 130], [440, 122], [448, 140], [444, 160], [424, 178]], [[381, 246], [390, 224], [412, 214], [432, 220], [436, 236], [434, 256], [404, 262]]];
function rock(g, p) {
  const t = sheet((x, y) => { const e = fbm(x / 7, y / 7) - fbm(x / 7 - 0.4, y / 7 + 0.4), f = Math.floor(noise(x / 15, y / 15) * 5) / 5, k = Math.abs(noise(x / 13 + 9, y / 13) - 0.5) < 0.025 ? 0.45 : 1; return lit([206, 156, 88], (0.62 + f * 0.7 + e * 1.1) * k); });
  g.save(); g.shadowColor = '#000b'; g.shadowBlur = 8; g.shadowOffsetX = -4; g.shadowOffsetY = 6; g.fillStyle = '#5a3a14'; g.fill(path(p)); g.restore(); g.save(); g.clip(path(p)); g.drawImage(t, 0, 0); g.restore(); g.lineWidth = 1.2; g.strokeStyle = '#4a2c0c'; g.stroke(path(p));
}
function paintRaft() {
  const [h, c, g] = start(8);
  beach(g, [[130, 250], [150, 110], [190, 20], [290, 4], [420, 10], [420, 240], [330, 270], [250, 300], [200, 300]], [[366, 20], [430, -10], [650, -10], [650, 380], [470, 360], [360, 300], [310, 260], [306, 190], [330, 140], [352, 80]]);
  lawn(g, h, h.greens, 5);
  // falls and pool inside the rocks
  paint(g, path([[410, 70], [450, 40], [540, 30], [540, 80], [510, 130], [470, 170], [440, 180], [396, 170], [400, 110]]), 'sea'); g.save(); g.globalAlpha = 0.45; g.fillStyle = '#2aa8f0'; g.fill(path([[420, 70], [450, 46], [530, 40], [530, 76], [498, 126], [466, 160], [450, 124], [414, 124]])); g.restore();
  g.save(); g.filter = 'blur(4px)'; g.fillStyle = 'rgba(190,245,250,.8)'; for (const [x, y, a, b] of [[388, 162, 14, 26], [452, 176, 13, 14], [396, 178, 20, 9]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); } g.restore();
  for (const p of ROCKS) rock(g, p);
  g.fillStyle = '#000'; for (const [x, y] of [[549, 109], [495, 168], [427, 249]]) { g.beginPath(); g.ellipse(x, y, 9, 6.5, 0, 0, 7); g.fill(); }
  walkway(g, h, 80, 200, 160, 'RAFT RIVER'); parSign(g, 276, 298, 0.42, '9'); return finish(g, h, c);
}
const chute = () => sprite(80, 80, g => {   // forked trough: centre is at (380, 82)
  const top = 'M-29 -14 L0 -14 L20 -34 L32 -20 L16 -2 L30 14 L18 28 L-2 14 L-29 14 Z'; g.fillStyle = '#5c160e'; g.save(); g.translate(0, 5); g.fill(new Path2D(top)); g.restore(); g.fillStyle = '#c85a48'; g.fill(new Path2D(top)); g.fillStyle = '#8a2a1e'; g.fill(new Path2D('M-29 -8 L2 -8 L21 -27 L26 -21 L9 -3 L9 2 L25 15 L19 21 L1 8 L-29 8 Z')); g.lineWidth = 1; g.strokeStyle = '#f0a090'; g.stroke(new Path2D(top));
  for (const [x, y] of [[26, -21], [25, 21]]) { g.fillStyle = '#111'; g.beginPath(); g.ellipse(x, y, 9, 9, 0, 0, 7); g.fill(); g.strokeStyle = '#555'; for (const r of [7, 5, 3]) { g.beginPath(); g.ellipse(x, y, r, r, 0, 2, 5); g.stroke(); } }
});
const lips = o => sprite(120, 90, g => {   // o: 0 shut, 1 wide open; centre is at (545, 106)
  g.translate(0, -24); const b = 14 + 46 * o, red = g.createLinearGradient(0, -14, 0, b + 6); red.addColorStop(0, '#ff6a5a'); red.addColorStop(0.5, '#d81c20'); red.addColorStop(1, '#ff5a4e'); g.fillStyle = 'rgba(0,20,0,.5)'; g.beginPath(); g.ellipse(-3, 20 + 28 * o, 50, 14 + 14 * o, 0, 0, 7); g.fill();
  const mouth = new Path2D(`M-54 4 Q-34 -20 -10 -14 Q0 -9 10 -14 Q34 -20 54 4 Q${46 - o * 2} ${b + 8} 0 ${b + 10} Q${-46 + o * 2} ${b + 8} -54 4 Z`); g.fillStyle = red; g.fill(mouth); g.strokeStyle = '#6a0408'; g.lineWidth = 1.5; g.stroke(mouth);
  if (o < 0.1) { g.lineWidth = 2; g.beginPath(); g.moveTo(-50, 4); g.quadraticCurveTo(-20, 12, 0, 8); g.quadraticCurveTo(20, 12, 50, 4); g.stroke(); return; }
  const hole = new Path2D(`M-46 5 Q0 -4 46 5 Q${40} ${b - 4} 0 ${b - 2} Q-40 ${b - 4} -46 5 Z`); g.fillStyle = '#100204'; g.fill(hole); g.save(); g.clip(hole); g.strokeStyle = '#9aa'; g.lineWidth = 0.8; for (let i = -5; i <= 5; i++) { const w = 9.4, x = i * w - w / 2; g.fillStyle = '#fbfbf4'; for (const [y, hh] of [[-4 + Math.abs(i) * 0.4, 13], [b - 12 - Math.abs(i) * 1.6, 13]]) { g.beginPath(); g.rect(x, y, w, hh); g.fill(); g.stroke(); } } g.restore(); g.fillStyle = 'rgba(255,230,225,.55)'; g.beginPath(); g.ellipse(-24, -9, 11, 2, -0.2, 0, 7); g.fill();
});
let bank = {}; const keep = (k, f) => bank[k] || (bank[k] = f());
/* What moves on each hole. ball() draws the golf ball, so each hole can put things over or under it. */
const SCENE = {
  0(g, t, ball, b) { const q = HOLES[0].goalie(t), k = t / 0.42 % 4 | 0, man = keep('goalie', () => [0, 1, 2].map(paintGoalie)), behind = b.y < q.y; if (behind) ball(); g.drawImage(man[[0, 1, 2, 1][k]], Math.round(q.x) - 36, Math.round(q.y) - 54 + (k & 1)); if (!behind) ball(); },
  2(g, t, ball) {
    ball(); put(g, keep('wrap', () => sprite(230, 60, g => { g.fillStyle = 'rgba(0,10,0,.5)'; g.fillRect(-104, -12, 206, 36); const s = g.createLinearGradient(0, -20, 0, 20); s.addColorStop(0, '#fff27a'); s.addColorStop(0.4, '#f8e000'); s.addColorStop(1, '#c8a000'); const z = [[-104, -20]]; for (let i = 0; i < 7; i++) z.push([i % 2 ? -104 : -97, -17 + i * 6]); g.fillStyle = s; g.fill(path([[104, -20], [97, -10], [104, 0], [97, 10], [104, 20], ...z.reverse()])); for (const [x, k, w] of [[-66, '#e02020', 26], [-34, '#18a030', 24], [62, '#e02020', 30], [84, '#18a030', 14], [-88, '#c8c0a0', 6]]) { g.fillStyle = k; g.beginPath(); g.ellipse(x, 0, w / 2, 19, 0.3, 0, 7); g.fill(); } g.textAlign = 'center'; word(g, 'SUGAR LINKS', 8, 1, '900 italic 17px "Arial Black",Arial,sans-serif', '#fff', '#14286c', 5, 92); word(g, 'GUMMIES', 8, 14, '900 12px "Arial Black",Arial,sans-serif', '#fff', '#14286c', 4, 62); })), 503, 63, wrapperTilt(t));
    const o = Math.round(mouthOpen(t) * 4) / 4; g.drawImage(keep('lips' + o, () => lips(o)), 485, 61);
  },
  3(g, t, ball) { for (const [x, y] of cueBalls(t)) disc(g, x, y, 5.5, '#1838c8'); ball(); put(g, keep('tube', () => sprite(140, 66, g => { g.fillStyle = 'rgba(0,10,20,.45)'; g.fillRect(-56, 0, 116, 26); const s = g.createLinearGradient(0, -22, 0, 22); s.addColorStop(0, '#fff8b0'); s.addColorStop(0.3, '#f4c020'); s.addColorStop(0.75, '#e08a10'); s.addColorStop(1, '#8a5200'); g.fillStyle = s; g.fillRect(-54, -21, 110, 42); g.beginPath(); g.ellipse(56, 0, 7, 21, 0, 0, 7); g.fill(); g.fillStyle = '#c8ccd0'; g.fillRect(-60, -22, 9, 44); g.fillRect(52, -21, 5, 42); g.fillStyle = '#e8ecee'; g.beginPath(); g.ellipse(-58, 0, 9, 22, 0, 0, 7); g.fill(); g.fillStyle = '#2a1204'; g.beginPath(); g.ellipse(-58, 0, 6.5, 18, 0, 0, 7); g.fill(); g.textAlign = 'center'; word(g, 'SUGAR LINKS', 4, 1, '900 italic 17px "Arial Black",Arial,sans-serif', '#fff', '#14286c', 5, 88); g.fillStyle = '#fff'; g.fillRect(-34, 5, 78, 11); g.fillStyle = '#e01838'; g.font = '900 9px "Arial Black",Arial,sans-serif'; g.fillText('BUTTERSCOTCH', 5, 13.8, 74); })), 241, 119, tubeTilt(t)); },
  4(g, t, ball) { ball(); GUMBALLS.forEach(([x, y, k, p], i) => { const o = gumSize(t, p); if (o < 0.04) return; put(g, keep('gum' + i, () => sprite(84, 76, g => { g.fillStyle = 'rgba(0,20,0,.7)'; g.beginPath(); g.ellipse(-12, 26, 28, 9, 0, 0, 7); g.fill(); const s = g.createRadialGradient(9, -14, 2, 0, -4, 32); s.addColorStop(0, '#fff'); s.addColorStop(0.16, '#ffffffc0'); s.addColorStop(0.3, k); s.addColorStop(0.75, k); s.addColorStop(1, '#00000090'); g.fillStyle = k; g.beginPath(); g.arc(0, -4, 30, 0, 7); g.fill(); g.fillStyle = s; g.beginPath(); g.arc(0, -4, 30, 0, 7); g.fill(); })), x, y, 0, o, o); }); },
  5(g, t, ball) { const q = ribbonRings(t), spin = [t * 3, t * 2.2], one = i => { const [x, y, z] = q[i], c = Math.cos(spin[i]); g.fillStyle = `rgba(0,40,0,${0.55 - z / 60})`; g.beginPath(); g.ellipse(x, y + 8, 21 * Math.max(0.45, Math.abs(c)), 7, 0, 0, 7); g.fill(); put(g, keep('ring' + i, () => sprite(48, 46, g => donut(g, 0, 0, 19, i ? ORANGE : RED))), x, y - z, 0.3 * Math.sin(spin[i]), Math.max(0.4, Math.abs(c)), 0.75 + 0.25 * Math.abs(Math.sin(spin[i]))); }; const low = i => q[i][2] < 9; [0, 1].forEach(i => low(i) && one(i)); ball(); [0, 1].forEach(i => low(i) || one(i)); g.drawImage(keep('ribbon', ribbon), 0, 0); },
  6(g, t, ball) { const [x, y, z] = bigMint(t), up = z >= 9, sq = 0.45 + 0.55 * Math.abs(Math.cos(t * 1.8)), draw = () => { g.fillStyle = `rgba(0,40,0,${0.6 - z / 80})`; g.beginPath(); g.ellipse(x - 5 - z * 0.4, y + 10, 26 * sq, 15, 0, 0, 7); g.fill(); put(g, keep('mint', () => sprite(76, 74, g => donut(g, 0, 0, 31, PALE))), x, y - z * 0.7, 0, sq, 1); }; if (!up) draw(); ball(); if (up) draw(); },
  7(g, t, ball) {
    const o = whirlOpen(t), u = t / 4.6 % 1; if (o > 0.03) for (const [x, y] of WHIRLS) { for (let i = 6; i > 0; i--) { g.fillStyle = i % 2 ? '#0c7a12' : '#0a9a18'; g.strokeStyle = '#03420a'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y + (6 - i) * 0.6, i * 5.2 * o, i * 2.9 * o, 0, 0, 7); g.fill(); g.stroke(); } g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y + 4, 7 * o, 3.6 * o, 0, 0, 7); g.fill(); }
    ball(); const pal = [PINK, SOUR, ORANGE, LEMON], mini = keep('mini', () => pal.map(p => sprite(22, 22, g => donut(g, 0, 0, 8, p)))), a = (u - 0.14) * 4.6;   // sours erupt as the whirlpools open
    if (a > 0 && a < 1.3) WHIRLS.forEach(([x, y], w) => { for (let i = 0; i < 6; i++) { const d = i * 0.07, s = a - d; if (s > 0) put(g, mini[(i + w) % 4], x + (((i * 37 + w * 11) % 7) - 3) * 14 * s, y - 210 * s + 190 * s * s, s * 5); } });
  },
  8(g, t, ball, b, riding) {
    const pal = [ORANGE, LIME, LEMON, RED], tube = keep('rafts', () => pal.map(p => sprite(40, 38, g => donut(g, 0, 0, 16, p)))), all = rafts(t);
    for (const q of all) { const [x, y] = river(q.s); g.save(); g.globalAlpha = Math.max(0, Math.min(1, (RIVER_LEN - q.s) / 60, q.s / 20)); put(g, tube[q.id % 4], x, y, q.s / 60); g.restore(); if (riding) continue; } ball();
    g.drawImage(keep('rockfront', () => { const c = canvas(), k = c.getContext('2d', { willReadFrequently: true }); k.save(); k.clip(path([[381, 246], [390, 224], [412, 214], [432, 220], [436, 236], [434, 256], [404, 262]])); k.drawImage(course(8), 0, 0); k.restore(); return c; }), 0, 0); put(g, keep('chute', chute), 381, 82);
    const w = 0.35 + 0.65 * Math.abs(Math.cos(t * 1.1)); put(g, keep('roll', () => sprite(40, 104, g => { g.fillStyle = 'rgba(0,10,30,.5)'; g.fillRect(-17, -40, 30, 92); const s = g.createLinearGradient(-15, 0, 15, 0); s.addColorStop(0, '#8a0818'); s.addColorStop(0.35, '#ff5060'); s.addColorStop(1, '#8a0818'); g.fillStyle = s; g.fillRect(-14, -46, 28, 92); g.fillStyle = '#f08a20'; g.fillRect(-14, -34, 28, 5); g.fillRect(-14, 28, 28, 5); g.fillStyle = '#333'; g.beginPath(); g.ellipse(0, 46, 14, 6, 0, 0, 7); g.fill(); g.rotate(Math.PI / 2); g.textAlign = 'center'; word(g, 'SUGAR LINKS', -2, 6, '900 italic 14px "Arial Black",Arial,sans-serif', '#fff', '#14286c', 4, 62); })), 484, 84, -0.22, w, 1);
  }
};
function disc(g, x, y, r, c) { g.fillStyle = 'rgba(0,20,0,.5)'; g.beginPath(); g.arc(x - 1.6, y + 1.8, r, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, r + 0.4, 0, 7); g.fill(); const s = g.createRadialGradient(x + 1.2, y - 1.6, 0.4, x, y, r); s.addColorStop(0, '#fff'); s.addColorStop(0.45, c); s.addColorStop(1, c === '#ffffff' ? '#a8aca8' : c); g.fillStyle = s; g.beginPath(); g.arc(x, y, r - 0.5, 0, 7); g.fill(); }
const COURSES = [paintWintermint, paintCherry, paintChew, paintBreak, paintGrove, paintRibbon, paintMint, paintSour, paintRaft], painted = [];
const course = i => { if (!painted[i]) { if (i < 2) seed = 5 + i; painted[i] = COURSES[i](); } return painted[i]; };
