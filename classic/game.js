{
const $ = id => document.getElementById(id), cv = $('screen'), g = cv.getContext('2d');
const BALLS = ['#ffffff', '#fff200', '#00e020', '#e00018'], PADS = ['#e8102a', '#ffd800', '#ff8a10'], PAR = 3, LIMIT = 10;
const S = { st: 'menu', n: 1, cur: 0, strokes: [0, 0, 0, 0], total: [0, 0, 0, 0], done: [], aim: -Math.PI / 2, pull: 0, t: 0, tee: 0, onTee: true, wait: 0, still: 0, roll: 0 };
const ball = { x: 0, y: 0, vx: 0, vy: 0, show: true, scale: 1 }; let from = { x: 0, y: 0 }, swingFrom = 0;
let course, panel, keeper, best = null; try { best = +localStorage.getItem('sugarlinks-classic-1') || null; } catch (e) {}

/* sound */
let ac = null, sound = true;
const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } };
function tone(f, to, d, len, vol, type = 'triangle') { if (!ac || !sound) return; const t = ac.currentTime + d, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); }
const hear = (k, v) => k === 'save' ? (tone(170, 70, 0, 0.12, 0.3, 'square')) : tone(520, 200, 0, 0.06, Math.min(0.25, v / 900));

/* flow */
const two = n => String(n).padStart(2, '0');
function hud() {
  $('cards').innerHTML = [0, 1, 2, 3].map(i => `<li class="${i >= S.n ? 'off' : ''} ${i === S.cur && S.st !== 'menu' ? 'up' : ''}"><b>Player ${i + 1}<i style="background-color:${BALLS[i]}"></i></b><span aria-label="${S.strokes[i]} strokes, ${S.total[i]} total">${two(S.strokes[i])} / ${two(S.total[i])}</span></li>`).join('');
  $('tip').hidden = S.st !== 'aim' || S.strokes[S.cur] > 1; $('tip').textContent = S.onTee ? 'Point at a candy tee to move the ball. Point to aim, hold to pull back, let go to putt.' : 'Point to aim, hold to pull back, let go to putt.';
}
function onTee(i) { S.tee = i; S.onTee = true; Object.assign(ball, { x: TEES[i][0], y: TEES[i][1], vx: 0, vy: 0, show: true, scale: 1 }); }
function turn() { S.st = 'aim'; S.pull = 0; onTee(1); S.aim = -1.72; hud(); }
function begin(n, keep) { S.n = n; S.cur = 0; S.strokes = [0, 0, 0, 0]; if (!keep) S.total = [0, 0, 0, 0]; close(); turn(); }
let say = 0; function shout(s) { $('shout').textContent = s; $('shout').className = 'on'; clearTimeout(say); say = setTimeout(() => $('shout').className = '', 1700); }
function holed(score, msg) { S.total[S.cur] += 0; shout(msg); S.st = 'done'; S.wait = 1.8; hud(); }
function next() {
  if (S.cur < S.n - 1) { S.cur++; return turn(); }
  const low = Math.min(...S.strokes.slice(0, S.n)); if (!best || low < best) { best = low; try { localStorage.setItem('sugarlinks-classic-1', low); } catch (e) {} }
  score(true);
}

/* yellow placards */
function dialog(title, html) { $('dt').textContent = title; $('db').innerHTML = html; $('dialog').hidden = false; }
function close() { $('dialog').hidden = true; }
const menu = () => { S.st = 'menu'; onTee(1); hud(); dialog('Main menu', `<p>Hole 1, par 3. How many golfers?</p><p class="row">${[1, 2, 3, 4].map(n => `<button id="n${n}" data-n="${n}">${n}</button>`).join('')}</p>${best ? `<p>Best on this hole: ${best}</p>` : ''}`); };
const help = () => dialog('Help', '<p><b>Pick a tee.</b> Before your first putt, point at any of the three candies and the ball moves there.</p><p><b>Aim.</b> Point where you want the ball to go. The putter lines up behind it.</p><p><b>Putt.</b> Hold the mouse button to pull the putter back. The longer you hold, the harder you hit. Let go to swing. On a phone, drag to aim and hold the Putt button. On a keyboard, use the arrow keys and Space.</p><p><b>The hole.</b> Climb the ramp and bank across the ice past the goalie, or find the tunnel at the top of the mountain. Too soft and you roll back to the tee. The ball is picked up after 10 strokes.</p>');
function score(end) {
  const names = v => v === 1 ? 'Hole in one' : v < PAR ? PAR - v + ' under par' : v === PAR ? 'Par' : v - PAR + ' over par', row = [...Array(S.n).keys()];
  dialog(end ? 'Hole complete' : 'Score', `<table><tr><th>Golfer</th><th>Hole 1</th><th>Total</th></tr>${row.map(i => `<tr><td>Player ${i + 1}</td><td>${S.strokes[i]}${end ? ', ' + names(S.strokes[i]).toLowerCase() : ''}</td><td>${S.total[i]}</td></tr>`).join('')}</table>${best ? `<p>Best on this hole: ${best}</p>` : ''}${end ? '<p class="row"><button id="again" data-again="1">Play again</button></p>' : ''}`);
  if (end) { S.st = 'over'; $('again').focus({ preventScroll: true }); }
}
$('db').onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); if (b.dataset.n) begin(+b.dataset.n); if (b.dataset.again) begin(S.n, true); };
$('x').onclick = () => { if (S.st === 'menu') begin(S.n); else if (S.st === 'over') begin(S.n, true); else close(); };
$('mscore').onclick = () => S.st === 'over' ? score(true) : score(false); $('mhelp').onclick = help; $('mmenu').onclick = menu;
$('msound').onclick = () => { wake(); sound = !sound; $('msound').setAttribute('aria-pressed', sound); $('msound').textContent = sound ? 'Sound' : 'Muted'; };

/* input */
const ready = () => S.st === 'aim' && $('dialog').hidden;
function point(e) {
  if (!ready()) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (S.onTee) { const i = TEES.findIndex(p => Math.hypot(p[0] - x, p[1] - y) < 8); if (i >= 0) { if (i !== S.tee) onTee(i); return; } }
  if (Math.hypot(x - ball.x, y - ball.y) > 7) S.aim = Math.atan2(y - ball.y, x - ball.x);
}
const hold = () => { if (ready()) { S.st = 'pull'; S.pull = 0; } };
const letGo = () => { if (S.st !== 'pull') return; if (S.pull < 0.03) { S.st = 'aim'; S.pull = 0; return; } S.st = 'swing'; swingFrom = S.pull; S.wait = 0.09; };
const cancel = () => { if (S.st === 'pull') { S.st = 'aim'; S.pull = 0; } };
cv.addEventListener('pointermove', point);
cv.addEventListener('pointerdown', e => { wake(); point(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (e.pointerType === 'mouse') e.button ? cancel() : hold(); });
cv.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && !e.button) letGo(); }); cv.addEventListener('pointercancel', cancel);
$('putt').addEventListener('pointerdown', e => { wake(); $('putt').setPointerCapture(e.pointerId); hold(); }); $('putt').addEventListener('pointerup', letGo); $('putt').addEventListener('pointercancel', cancel);
for (const el of [cv, $('putt')]) el.addEventListener('contextmenu', e => e.preventDefault());
const keys = {}; addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('dialog').hidden) $('x').click(); else cancel(); }
  if (!$('dialog').hidden) return; if (e.key.startsWith('Arrow')) { keys[e.key] = e.shiftKey ? 0.2 : 1; e.preventDefault(); }
  if (e.key === ' ' && !document.activeElement.closest('nav')) { e.preventDefault(); if (!e.repeat) { wake(); hold(); } }
});
addEventListener('keyup', e => { keys[e.key] = 0; if (e.key === ' ') letGo(); }); addEventListener('blur', () => { cancel(); for (const k in keys) keys[k] = 0; });

/* simulation */
function tick(dt) {
  S.t += dt; const s = S.st;
  if (s === 'aim') S.aim += ((keys.ArrowRight || 0) + (keys.ArrowDown || 0) - (keys.ArrowLeft || 0) - (keys.ArrowUp || 0)) * dt * 1.1;
  if (s === 'pull') S.pull = Math.min(1, S.pull + dt / 1.05);
  if (s === 'roll') {
    const r = step(ball, S.t, dt, hear); S.roll += dt;
    if (r === 'cup') { S.st = 'sink'; S.wait = 0.3; tone(600, 260, 0, 0.09, 0.25); tone(440, 180, 0.09, 0.1, 0.25); tone(330, 130, 0.17, 0.12, 0.2); }
    else if (r === 'tunnel') { S.st = 'tunnel'; S.wait = TUNNEL.time; ball.show = false; tone(500, 120, 0, 0.7, 0.14, 'sine'); }
    else { S.still = Math.hypot(ball.vx, ball.vy) < 1.5 ? S.still + dt : 0;
      if (S.still > 0.25 || S.roll > 18) { ball.vx = ball.vy = 0; if (S.strokes[S.cur] >= LIMIT) holed(LIMIT, 'Picked up at 10'); else { S.st = 'aim'; S.pull = 0; if (ball.y > brickY(ball.x) - 16 && ball.x > 480) { onTee(S.tee); shout('Back to the tee'); } else S.aim = Math.atan2(CUP.y - ball.y, CUP.x - ball.x); hud(); } } }
  } else if (s === 'aim' || s === 'pull') { const o = { ...ball }; if (!S.onTee && bounce(o, goalie(S.t).x - 13, 82, goalie(S.t).x + 13, 82, 5, 0.7, goalie(S.t).v)) { Object.assign(ball, o); step(ball, S.t, dt); } else if (!S.onTee && Math.hypot(ball.vx, ball.vy) > 0) step(ball, S.t, dt); }
  if (S.wait > 0 && (S.wait -= dt) <= 0) {
    if (s === 'swing') { const v = speed(swingFrom); from = { x: ball.x, y: ball.y }; ball.vx = v * Math.cos(S.aim); ball.vy = v * Math.sin(S.aim); S.onTee = false; S.strokes[S.cur]++; S.total[S.cur]++; S.st = 'roll'; S.still = S.roll = 0; tone(1100, 260, 0, 0.06, 0.3); hud(); }
    else if (s === 'tunnel') { leaveTunnel(ball); ball.show = true; S.st = 'roll'; S.still = 0; tone(300, 500, 0, 0.08, 0.15); }
    else if (s === 'sink') { ball.show = false; const n = S.strokes[S.cur]; [523, 659, 784, 1047].slice(0, n <= PAR ? 4 : 2).forEach((f, i) => tone(f, f, 0.1 + i * 0.11, 0.22, 0.07, 'square')); holed(n, n === 1 ? 'Hole in one!' : ({ 2: 'Birdie!', 3: 'Par', 4: 'Bogey', 5: 'Double bogey' })[n] || n + ' strokes'); }
    else if (s === 'done') next();
  }
}

/* drawing */
function disc(x, y, r, c) { g.fillStyle = 'rgba(0,20,0,.5)'; g.beginPath(); g.arc(x - 1.6, y + 1.8, r, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, r + 0.4, 0, 7); g.fill(); const s = g.createRadialGradient(x + 1.2, y - 1.6, 0.4, x, y, r); s.addColorStop(0, '#fff'); s.addColorStop(0.45, c); s.addColorStop(1, c === '#ffffff' ? '#a8aca8' : c); g.fillStyle = s; g.beginPath(); g.arc(x, y, r - 0.5, 0, 7); g.fill(); }
function drawPutter() {
  const o = S.st === 'roll' ? from : ball, ca = Math.cos(S.aim), sa = Math.sin(S.aim);
  const d = S.st === 'swing' ? 8.5 + 46 * swingFrom * (S.wait / 0.09) : S.st === 'roll' ? 8.5 - Math.min(13, S.roll * 90) : 8.5 + 46 * S.pull;
  const hx = o.x - ca * d, hy = o.y - sa * d, lx = sa, ly = -ca, ax = hx + lx * 9, ay = hy + ly * 9, bx = ax + lx * 20, by = ay + ly * 22 - 56;
  const seg = (x0, y0, x1, y1, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, at = k => [ax + (bx - ax) * k, ay + (by - ay) * k];
  g.lineCap = 'butt'; seg(hx - lx * 13 - 2, hy - ly * 13 + 3, hx + lx * 13 - 2, hy + ly * 13 + 3, 7, 'rgba(0,20,0,.4)'); seg(hx - lx * 13.5, hy - ly * 13.5, hx + lx * 13.5, hy + ly * 13.5, 8, '#3a330c'); seg(hx - lx * 12.7, hy - ly * 12.7, hx + lx * 12.7, hy + ly * 12.7, 6, '#a89a3c'); seg(hx - lx * 12 + ca * 2, hy - ly * 12 + sa * 2, hx + lx * 12 + ca * 2, hy + ly * 12 + sa * 2, 1.4, '#efe38a');
  g.lineCap = 'round'; seg(ax, ay, ...at(0.5), 5, '#333'); seg(ax, ay, ...at(0.5), 3.4, '#c9cdd0'); seg(ax + 0.8, ay, at(0.5)[0] + 0.8, at(0.5)[1], 1, '#fff'); seg(...at(0.48), bx, by, 8, '#0a0a0a'); seg(...at(0.52), ...at(0.97), 4, '#38322f'); g.fillStyle = '#000'; g.beginPath(); g.arc(bx, by, 4.6, 0, 7); g.fill();
}
let prev = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); acc += Math.min(0.05, (now - prev) / 1000 || 0); prev = now; while (acc > 1 / 240) { tick(1 / 240); acc -= 1 / 240; }
  g.drawImage(course, 0, 0);
  TEES.forEach(([x, y], i) => { g.lineWidth = 4; g.strokeStyle = '#111'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.stroke(); g.lineWidth = 6.5; g.stroke(); g.lineWidth = 4.6; g.strokeStyle = PADS[i]; g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x, y, 5.6, -2, -0.6); g.stroke(); });
  const q = goalie(S.t), k = S.t / 0.42 % 4 | 0, drawBall = () => { if (!ball.show) return; const z = S.st === 'sink' ? S.wait / 0.3 : 1; if (z < 1) { ball.x += (CUP.x - ball.x) * 0.3; ball.y += (CUP.y - ball.y) * 0.3; } if (z > 0.1) disc(ball.x, ball.y, 5 * (0.45 + 0.55 * z), BALLS[S.cur]); };
  const behind = ball.y < q.y; if (behind) drawBall(); g.drawImage(keeper[[0, 1, 2, 1][k]], Math.round(q.x) - 36, Math.round(q.y) - 54 + (k & 1)); if (!behind) drawBall();
  if (['aim', 'pull', 'swing'].includes(S.st) || S.st === 'roll' && S.roll < 0.4) drawPutter();
  $('putt').classList.toggle('down', S.st === 'pull');
}
function fit() { const n = innerWidth < 640, w = $('wrap').clientWidth, h = innerHeight - (n ? 0 : 24); const s = n ? w / 532 : Math.min(w / W, h / H); $('stage').style.setProperty('--s', s); document.body.classList.toggle('narrow', n); }
addEventListener('resize', fit); fit();
function boot(d) {
  course = paintCourse(); panel = paintPanel(); keeper = [0, 1, 2].map(paintGoalie); $('panel').getContext('2d').drawImage(panel, 0, 0); $('wait').remove();
  if (d && d.n) { Object.assign(S, d); S.st = 'aim'; onTee(1); if (d.at) { Object.assign(ball, { x: d.at[0], y: d.at[1] }); S.onTee = false; } hud(); } else menu();
  requestAnimationFrame(frame);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ['menu', 'over', 'done', 'sink'].includes(S.st) ? {} : { n: S.n, cur: S.cur, strokes: S.strokes, total: S.total, at: S.onTee ? null : S.st === 'aim' ? [ball.x, ball.y] : [from.x, from.y] });
const font = document.fonts ? Promise.race([document.fonts.load('30px Lobster').catch(() => 0), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
font.then(() => hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data));
window.golf = { S, ball, begin };
}
