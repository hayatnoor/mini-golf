// Everything on screen is painted here by code, once, then dithered like an old 8-bit Shockwave movie.
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), s = v => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.15 + noise(x * 8.7, y * 8.7) * 0.08;
const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const path = (p, close = true) => { const q = new Path2D(); p.forEach((a, i) => i ? q.lineTo(a[0], a[1]) : q.moveTo(a[0], a[1])); if (close) q.closePath(); return q; };
function sheet(fn) { const c = canvas(), g = c.getContext('2d'), d = g.createImageData(W, H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const [r, a, b, o = 255] = fn(x, y); d.data[i] = r; d.data[i + 1] = a; d.data[i + 2] = b; d.data[i + 3] = o; } g.putImageData(d, 0, 0); return c; }
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), lit = (c, k) => c.map(v => v * k);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dither(g, w, h, s = 30) { const d = g.getImageData(0, 0, w, h), p = d.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const t = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16; for (let k = 0; k < 3; k++) p[i + k] = Math.floor(p[i + k] / s + t) * s; if (p[i + 3] < 255) p[i + 3] = p[i + 3] > 110 ? 255 : p[i + 3] > 45 && (x + y) % 2 ? 150 : 0; } g.putImageData(d, 0, 0); }
const ICE = 'rgba(255,255,255,';

function paintCourse() {
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
  const fill = (p, tex) => { g.save(); g.clip(p); g.drawImage(tex, 0, 0); g.restore(); };
  // hedge
  g.fillStyle = '#041203'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 15000; i++) { const x = rnd() * W, y = rnd() * H, k = i / 15000, a = rnd() * 6.3; g.fillStyle = `hsl(${98 + rnd() * 26} ${55 + rnd() * 25}% ${7 + k * 16 + rnd() * rnd() * 28}%)`; g.beginPath(); g.ellipse(x, y, 3.3, 1.5, a, 0, 7); g.fill(); }
  // snow bank with an earthy rim, then water
  const snow = sheet((x, y) => { const e = fbm(x / 5, y / 5) - fbm(x / 5 + 0.3, y / 5 - 0.3); return lit([232, 240, 250], 0.96 + e * 0.75); });
  const rough = (p, amp) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; o.push([x + (noise(x / 9, y / 9) - 0.5) * amp, y + (noise(x / 9 + 40, y / 9) - 0.5) * amp]); } }); return path(o); };
  const bank = [[90, 74], [120, 66], [150, 70], [184, 84], [226, 46], [258, 10], [300, 7], [400, 9], [500, 8], [545, 30], [578, 70], [592, 130], [598, 190], [604, 250], [500, 260], [340, 290], [342, 318], [316, 342], [290, 360], [60, 360]];
  g.save(); g.translate(2, 3); g.fillStyle = '#8a5a22'; g.lineWidth = 9; g.strokeStyle = '#a06a2a'; g.stroke(rough(bank, 16)); g.restore(); fill(rough(bank, 11), snow);
  const water = sheet((x, y) => { const n = Math.abs(noise(x / 17 + fbm(x / 20, y / 20) * 3, y / 15) - 0.5), r = Math.max(0, 1 - n * 13); return mix(mix([8, 128, 214], [30, 170, 236], fbm(x / 30, y / 30)), [120, 226, 250], r * 0.65); });
  const pond = rough([[78, 78], [110, 77], [140, 82], [188, 98], [192, 170], [98, 170], [98, 316], [240, 316], [316, 262], [330, 290], [318, 316], [290, 338], [262, 356], [60, 356]], 7);
  g.save(); g.lineWidth = 5; g.strokeStyle = '#bfe6f6'; g.stroke(pond); g.restore(); fill(pond, water);
  // grass with light and shade on the two ramps
  const shade = (x, y) => (x > 430 ? 1 + 0.26 * ease(236, 170, y) - 0.34 * ease(165, 122, y) : x < 312 ? 1 - 0.3 * Math.sin(Math.PI * ease(178, 108, y)) : 1) * (1 - 0.5 * ease(262, 300, x) * (x < 360 ? 1 : 0));
  const grass = sheet((x, y) => lit([32, 128, 38], (0.8 + hash(x, y) * 0.34 + (noise(x / 3, y / 2) - 0.5) * 0.12) * shade(x, y)));
  fill(path(GREEN), grass);
  // ice, with frozen mints and the course name under the surface
  const ice = sheet((x, y) => { const e = iceEdge(x) - y + (noise(x / 6, y / 6) - 0.5) * 7, k = fbm(x / 24, y / 9); return [...mix([96, 200, 240], [190, 236, 255], k * 0.95), 255 * ease(-3, 5, e)]; });
  fill(path(GREEN), ice);
  g.save(); g.clip(path(GREEN));
  for (const [x, y, r] of [[294, 62, 16], [316, 78, 11], [276, 88, 11], [466, 64, 16], [446, 84, 13], [480, 88, 10]]) for (const [o, s] of [[1.6, 'rgba(20,110,170,.5)'], [0, ICE + '.75)']]) { g.lineWidth = r * 0.62; g.strokeStyle = s; g.beginPath(); g.arc(x + o, y + o, r * 0.69, 0, 7); g.stroke(); }
  g.textAlign = 'center'; for (const [o, s] of [[1.6, 'rgba(10,90,160,.6)'], [0, ICE + '.8)']]) { g.fillStyle = s; g.font = '900 italic 25px "Arial Black",Arial,sans-serif'; g.fillText('SUGAR', 378 + o, 70 + o, 104); g.font = '900 10px "Arial Black",Arial,sans-serif'; g.fillText('WINTERMINT', 380 + o, 84 + o); }
  g.fillStyle = ICE + '.28)'; g.fillRect(262, 38, 224, 7);
  g.restore();
  g.save(); g.shadowColor = '#0a4a10'; g.shadowBlur = 3; g.fillStyle = '#6ad4f8'; g.fill(path(STAR)); g.restore();
  fill(path(STAR), sheet((x, y) => mix([70, 190, 240], [160, 230, 255], fbm(x / 9, y / 7))));
  // rails: lit tops, shaded faces
  const poly = (p, s) => { g.fillStyle = s; g.fill(path(p)); };
  poly([[92, 319], [236, 319], [236, 334], [92, 334]], '#0a6414'); poly([[236, 318], [318, 246], [326, 256], [326, 262], [236, 336]], '#4fc463'); poly([[236, 328], [326, 254], [330, 264], [236, 346]], '#22d6d0');
  poly([[98, 165], [193, 165], [193, 173], [98, 173]], '#5e140c'); poly([[268, 30], [486, 30], [482, 37], [271, 37]], '#4a0e08'); poly([[486, 30], [564, 98], [561, 105], [482, 37]], '#200503'); poly([[191, 97], [269, 30], [271, 37], [193, 102]], '#f0d2e2');
  poly([[92, 314], [237, 314], [237, 320], [92, 320]], '#6a160d'); poly([[237, 314], [320, 243], [322, 247], [237, 320]], '#d8785c');
  const rail = p => { g.lineJoin = 'miter'; g.lineWidth = 6.5; g.strokeStyle = '#b23420'; g.stroke(path(p, false)); g.lineWidth = 1; g.strokeStyle = '#d8593c'; g.save(); g.translate(-1.5, -1.5); g.stroke(path(p, false)); g.restore(); };
  rail([[592, 262], [565, 98], [487, 28], [267, 28], [189, 93], [189, 162], [95, 162], [95, 312], [236, 312], [318, 241]]);
  poly([[433, 128], [440, 128], [504, 296], [488, 296]], '#0b4a10'); rail([[438, 126], [502, 298]]);
  // the ice mountain
  const M = [[359, 98], [393, 100], [435, 125], [458, 139], [456, 157], [472, 172], [461, 190], [472, 218], [465, 232], [469, 252], [452, 284], [424, 292], [390, 304], [350, 300], [328, 288], [318, 272], [317, 250], [296, 235], [292, 220], [282, 204], [282, 183], [287, 157], [287, 132], [308, 119], [330, 109]];
  const facets = [[[[359, 98], [366, 150], [330, 190], [282, 204], [287, 132], [330, 109]], [104, 142, 182]], [[[366, 150], [330, 190], [318, 275], [350, 302], [372, 215]], [74, 110, 152]], [[[359, 98], [393, 100], [412, 190], [414, 240], [372, 215], [366, 150]], [168, 198, 224]], [[[372, 215], [350, 302], [390, 306], [414, 240]], [140, 176, 208]], [[[282, 204], [330, 190], [318, 275], [296, 238]], [112, 150, 190]], [[[393, 100], [480, 140], [480, 235], [452, 290], [390, 306], [414, 240], [412, 190]], [240, 247, 255]]];
  g.save(); g.shadowColor = 'rgba(0,20,0,.75)'; g.shadowBlur = 16; g.shadowOffsetX = -7; g.shadowOffsetY = 2; g.fillStyle = '#5b84aa'; g.fill(path(M)); g.restore();
  const rock = sheet((x, y) => { let c = [190, 214, 236]; const u = x + (fbm(x / 9, y / 9) - 0.5) * 9, v = y + (fbm(x / 9 + 30, y / 9) - 0.5) * 16; for (const [p, k] of facets) if (inPoly(p, u, v)) { c = k; break; } const e = fbm(x / 6, y / 6) - fbm(x / 6 - 0.32, y / 6 + 0.32), r = 1 - Math.min(1, Math.abs(noise(x / 26 + y / 70, y / 50) - 0.5) * 18); return lit(c, 1 + e * 1.15 - r * 0.2); });
  fill(path(M), rock);
  g.fillStyle = '#000'; for (const [x, y, a] of [[365, 103, 0.25], [290, 216, -0.35]]) { g.beginPath(); g.ellipse(x, y, a > 0 ? 8.5 : 6.5, a > 0 ? 6 : 9, a, 0, 7); g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#d6ecfa'; g.stroke(); }
  // brick path behind the tees
  const walk = path([[624, 240], [385, 350], [624, 350]]);
  fill(walk, sheet((x, y) => { const a = -0.43, u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a), row = Math.floor(v / 13), q = u + (row & 1) * 14, i = Math.floor(q / 28), m = q - i * 28 < 1.6 || v - row * 13 < 1.6; return m ? [58, 26, 24] : lit([142, 58, 50], 0.72 + hash(i, row) * 0.4 + (noise(x / 3, y / 3) - 0.5) * 0.3); }));
  g.lineWidth = 2; g.strokeStyle = '#2a0c0a'; g.stroke(path([[624, 240], [385, 350]], false));
  // signs
  g.save(); g.translate(437, 288); g.rotate(-0.36); g.fillStyle = '#c67860'; g.fillRect(-36, 15, 74, 8); g.fillStyle = '#7c1c18'; g.fillRect(-36, -17, 74, 33); g.strokeStyle = '#a8443a'; g.strokeRect(-35.5, -16.5, 73, 32); g.textAlign = 'left';
  const word = (s, x, y, f, a, b, w, k) => { g.font = f; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = b; g.strokeText(s, x, y, k); g.fillStyle = a; g.fillText(s, x, y, k); };
  word('1', -31, 13, '900 33px "Arial Black",Arial,sans-serif', '#ffd800', '#4a0a00', 3); word('Par 3', -7, 6, '900 15px "Arial Black",Arial,sans-serif', '#fff', '#2a0500', 3, 42); g.restore();
  g.save(); g.translate(562, 314); g.rotate(-0.36); g.textAlign = 'center'; word('SUGAR LINKS', 2, 2, '900 italic 19px "Arial Black",Arial,sans-serif', '#fff', '#0b4a9c', 7, 88); g.fillStyle = '#fff'; g.fillRect(-32, 6, 68, 12); g.strokeStyle = '#0b4a9c'; g.lineWidth = 1.5; g.strokeRect(-32, 6, 68, 12); g.fillStyle = '#e01838'; g.font = '900 9px "Arial Black",Arial,sans-serif'; g.fillText('WINTERMINT', 2, 15.5, 62); g.restore();
  // cup
  g.fillStyle = '#000'; g.beginPath(); g.arc(CUP.x, CUP.y, CUP.r + 0.6, 0, 7); g.fill(); g.fillStyle = '#c8cdc8'; g.beginPath(); g.arc(CUP.x, CUP.y - 0.5, CUP.r - 0.6, Math.PI * 1.02, -Math.PI * 0.02); g.quadraticCurveTo(CUP.x, CUP.y - 5, CUP.x - 7, CUP.y - 0.6); g.fill();
  dither(g, W, H); return c;
}
// The turf panel: 138 x 350, drawn over the course's left edge.
function paintPanel() {
  const c = canvas(140, H), g = c.getContext('2d', { willReadFrequently: true });
  const edge = o => { const p = new Path2D(); p.moveTo(-5, -5); p.lineTo(98 + o, -5); p.lineTo(98 + o, 100); p.bezierCurveTo(96 + o, 170, 84 + o, 250, 76 + o, 310); p.bezierCurveTo(72 + o, 338, 62 + o, 346, 48 + o, 352); p.lineTo(-5, 352); return p; };
  const turf = (a, b) => sheet((x, y) => lit(mix(a, b, hash(x, y)), 0.7 + noise(x / 2, y / 2) * 0.6));
  g.fillStyle = '#000'; g.fill(edge(4)); g.fillStyle = '#e8eef0'; g.fill(edge(2)); g.save(); g.clip(edge(-2)); g.drawImage(turf([6, 40, 10], [26, 92, 24]), 0, 0); g.restore();
  const blob = new Path2D('M14 74 C8 40 22 8 62 4 C88 2 92 18 106 18 C124 20 138 18 135 34 C132 52 120 62 112 80 C104 100 92 114 62 114 C34 114 12 104 6 84 Z');
  g.save(); g.translate(2, 3); g.fillStyle = '#020'; g.fill(blob); g.restore(); g.save(); g.clip(blob); g.drawImage(turf([22, 104, 22], [70, 176, 44]), 0, 0); g.restore(); g.strokeStyle = '#063a08'; g.lineWidth = 2; g.stroke(blob);
  // golf ball
  const s = g.createRadialGradient(50, 46, 4, 58, 56, 34); s.addColorStop(0, '#fff'); s.addColorStop(0.6, '#c4c8c4'); s.addColorStop(1, '#5a625c'); g.fillStyle = s; g.beginPath(); g.arc(58, 54, 30, 0, 7); g.fill();
  g.fillStyle = 'rgba(40,50,44,.3)'; for (let y = -28; y < 30; y += 6) for (let x = -28 + (y / 6 & 1) * 3; x < 30; x += 6) if (x * x + y * y < 760) { g.beginPath(); g.arc(58 + x, 54 + y, 1.7, 0, 7); g.fill(); }
  // flag
  g.fillStyle = '#010'; g.beginPath(); g.ellipse(111, 47, 8, 3.5, 0, 0, 7); g.fill(); g.strokeStyle = '#eee'; g.lineWidth = 2; g.beginPath(); g.moveTo(111, 47); g.lineTo(106, 12); g.stroke(); g.fillStyle = '#e8102a'; g.fill(path([[105, 8], [122, 5], [108, 21]])); g.fillStyle = '#ffd800'; g.fillRect(109, 9, 4, 3);
  const word = (t, x, y, a, b, w) => { g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = b; g.strokeText(t, x, y); g.fillStyle = a; g.fillText(t, x, y); };
  g.textAlign = 'center'; g.font = '900 13px "Arial Black",Arial,sans-serif'; [...'SUGAR LINKS'].forEach((ch, i) => { const a = -2.92 + i * 0.212; g.save(); g.translate(58 + 37 * Math.cos(a), 56 + 37 * Math.sin(a)); g.rotate(a + Math.PI / 2); word(ch, 0, 4, `hsl(${22 + i * 3} 100% 55%)`, '#300', 3); g.restore(); });
  g.save(); g.translate(60, 66); g.rotate(-0.36); g.font = '27px "Lobster","Brush Script MT",cursive'; word('Miniature', 0, 0, '#ffe93a', '#1a1a00', 5); g.restore();
  [...'GOLF'].forEach((ch, i) => { const x = 40 + i * 17.5, y = [92, 97, 93, 83][i]; g.fillStyle = '#322'; g.beginPath(); g.arc(x + 1, y + 1.5, 9.5, 0, 7); g.fill(); g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.strokeStyle = '#b9b4ab'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 7.4, 0, 7); g.stroke(); g.save(); g.translate(x, y); g.rotate((i - 1.5) * -0.16); g.font = '900 12px "Arial Black",Arial,sans-serif'; word(ch, 0, 4.4, '#f01020', '#200', 2.5); g.restore(); });
  dither(g, 140, H); return c;
}
// Goalie sprite, three stances: glove low, ready, glove high.
function paintGoalie(k) {
  const c = canvas(72, 66), g = c.getContext('2d', { willReadFrequently: true }); g.translate(36, 6); g.lineJoin = g.lineCap = 'round';
  const box = (x, y, w, h, s, r = 0) => { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(r); g.fillStyle = '#1a1210'; g.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2); g.fillStyle = s; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); };
  const line = (p, w, s) => { g.lineWidth = w; g.strokeStyle = s; g.stroke(path(p, false)); };
  g.fillStyle = 'rgba(10,50,90,.45)'; g.beginPath(); g.ellipse(-6, 53, 24, 4.5, 0, 0, 7); g.fill();
  box(-14, 27, 9.5, 24, '#e9e2cc', 0.1); box(4.5, 27, 9.5, 24, '#e9e2cc', -0.1);                       // leg pads
  for (const y of [31, 37, 43]) { line([[-13, y], [-6, y]], 2, '#c01c20'); line([[6, y], [13, y]], 2, '#c01c20'); }
  box(-9, 22, 18, 9, '#7c1418'); box(-11, 9, 22, 16, '#f2efe4'); g.fillStyle = '#c81c22'; g.fillRect(-11, 17, 22, 4); g.fillStyle = '#157a3a'; g.beginPath(); g.arc(0, 13.5, 3.2, 0, 7); g.fill(); // jersey
  line([[-10, 12], [-19, 20]], 7.5, '#1a1210'); line([[-10, 12], [-19, 20]], 5.5, '#f2efe4'); const gy = [27, 18, 8][k]; line([[10, 12], [20, gy]], 7.5, '#1a1210'); line([[10, 12], [20, gy]], 5.5, '#f2efe4');
  box(-25, 16, 8, 11, '#e9e2cc', 0.2); line([[-21, 12], [-15, 47], [4, 51]], 3.6, '#1a1210'); line([[-21, 12], [-15, 47], [4, 51]], 2.2, '#d9b46a');       // blocker, stick
  g.fillStyle = '#1a1210'; g.beginPath(); g.arc(22, gy, 6.4, 0, 7); g.fill(); g.fillStyle = '#7a4a20'; g.beginPath(); g.arc(22, gy, 5.2, 0, 7); g.fill(); line([[19, gy - 3], [25, gy + 2]], 1, '#2a1608');
  g.fillStyle = '#1a1210'; g.beginPath(); g.ellipse(0, 3.5, 7, 8, 0, 0, 7); g.fill(); g.fillStyle = '#f4f2ea'; g.beginPath(); g.ellipse(0, 3.5, 5.8, 6.8, 0, 0, 7); g.fill(); g.fillStyle = '#c81c22'; g.fillRect(-1.4, -3.2, 2.8, 4); g.fillStyle = '#1a1210'; g.fillRect(-4, 2, 3, 2.2); g.fillRect(1, 2, 3, 2.2); for (const x of [-2.5, 0, 2.5]) g.fillRect(x - 0.4, 6, 0.9, 3);
  dither(g, 72, 66, 26); return c;
}
