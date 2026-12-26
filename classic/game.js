{
const $ = id => document.getElementById(id), cv = $('screen'), g = cv.getContext('2d');
const BALLS = ['#ffffff', '#fff200', '#00e020', '#e00018'], PADS = ['#e8102a', '#ffd800', '#ff8a10'], LIMIT = 10;
const ROUNDS = { front: ['Front nine', 0, 9], back: ['Back nine', 9, 18], all: ['All 18', 0, 18] }, holesOf = k => HOLES.map((_, i) => i).slice(ROUNDS[k][1], ROUNDS[k][2]); let pick = 'front';   // the round chosen in the menu
let hole = HOLES[0];                       // the one on screen: always HOLES[S.hole]
const S = { st: 'menu', n: 1, hole: 0, list: holesOf('front'), book: [[], [], [], []], cur: 0, strokes: [0, 0, 0, 0], total: [0, 0, 0, 0], aim: -Math.PI / 2, pull: 0, t: 0, tee: 0, onTee: true, wait: 0, still: 0, roll: 0 };
const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, show: true, scale: 1 }; let from = { x: 0, y: 0 }, swingFrom = 0, trip = null, splashAt = [0, 0];
let panel; const best = HOLES.map((_, i) => { try { return +localStorage.getItem('sugarlinks-classic-' + (i + 1)) || null; } catch (e) { return null; } });

/* sound */
let ac = null, sound = true;
const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } };
function tone(f, to, d, len, vol, type = 'triangle') { if (!ac || !sound) return; const t = ac.currentTime + d, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); }
const hear = (k, v) => k === 'save' ? tone(170, 70, 0, 0.12, 0.3, 'square') : k === 'candy' ? tone(880, 420, 0, 0.07, Math.min(0.25, v / 700)) : tone(520, 200, 0, 0.06, Math.min(0.25, v / 900));

/* flow */
const two = n => String(n).padStart(2, '0');
function hud() {
  $('cards').innerHTML = [0, 1, 2, 3].map(i => `<li class="${i >= S.n ? 'off' : ''} ${i === S.cur && S.st !== 'menu' ? 'up' : ''}"><b>${Online.on && i < 2 ? Online.name(i) : 'Player ' + (i + 1)}<i style="background-color:${BALLS[i]}"></i></b><span aria-label="${S.strokes[i]} strokes, ${S.total[i]} total">${two(S.strokes[i])} / ${two(S.total[i])}</span></li>`).join('');
  const wait = Online.on && !Online.mine(); $('tip').hidden = S.st !== 'aim' || !wait && S.strokes[S.cur] > 1;
  $('tip').textContent = wait ? (!Online.here ? 'Waiting for your friend. The link is under Menu.' : 'Your friend is putting.') : S.onTee ? 'Point at a candy tee to move the ball. Point to aim, hold to pull back, let go to putt.' : 'Point to aim, hold to pull back, let go to putt.';
}
function onTee(i) { S.tee = i; S.onTee = true; Object.assign(ball, { x: hole.tees[i][0], y: hole.tees[i][1], z: 0, vx: 0, vy: 0, show: true, scale: 1 }); }
function turn() { S.st = 'aim'; S.pull = 0; onTee(1); S.aim = hole.aim; hud(); if (Online.here) shout(S.cur === Online.seat ? 'Your turn' : 'Friend’s turn'); }
function goTo(i) { S.hole = i; hole = HOLES[i]; S.cur = 0; S.strokes = [0, 0, 0, 0]; cv.setAttribute('aria-label', `Hole ${i + 1}, ${hole.name}: a miniature golf green seen from above`); }
function begin(n, list) { S.n = n; S.list = list; S.total = [0, 0, 0, 0]; S.book = [[], [], [], []]; goTo(list[0]); close(); turn(); shout('Hole ' + (S.hole + 1)); }
let say = 0; function shout(s) { $('shout').textContent = s; $('shout').className = 'on'; clearTimeout(say); say = setTimeout(() => $('shout').className = '', 1700); }
function holed(score, msg) { S.book[S.cur][S.hole] = score; shout(msg); S.st = 'done'; S.wait = 1.8; hud(); }
function next() {
  if (S.cur < S.n - 1) { S.cur++; return turn(); }
  const low = Online.on ? S.strokes[Online.seat] : Math.min(...S.strokes.slice(0, S.n)), i = S.hole; if (!best[i] || low < best[i]) { best[i] = low; try { localStorage.setItem('sugarlinks-classic-' + (i + 1), low); } catch (e) {} }
  score(true);
}

/* yellow placards */
function dialog(title, html) { $('dt').textContent = title; $('db').innerHTML = html; $('dialog').hidden = false; }
function close() { $('dialog').hidden = true; }
// Paint the hole pictures one at a time, so the menu opens at once.
function thumbs(i) { const c = document.querySelectorAll('.pic canvas')[i]; if (!c || S.st !== 'menu') return; c.getContext('2d').drawImage(course(i), 92, 0, 532, 298, 0, 0, 312, 175); setTimeout(thumbs, 15, i + 1); }
const menu = () => {
  if (Online.on) return Online.show(); S.st = 'menu'; onTee(1); hud();
  dialog('Main menu', `<p id="who">How many golfers?</p><p class="row" role="group" aria-labelledby="who">${[1, 2, 3, 4].map(n => `<button id="n${n}" data-n="${n}" aria-pressed="${n === S.n}">${n}</button>`).join('')}</p><p id="which">Which holes?</p><p class="row" role="group" aria-labelledby="which">${Object.keys(ROUNDS).map(k => `<button id="r${k}" data-round="${k}" aria-pressed="${k === pick}">${ROUNDS[k][0]}</button>`).join('')}</p><p class="row"><button id="all" data-play="1">Play</button><button id="online" data-online="1">Play a friend online</button></p><p>Or practice one hole:</p><div class="holes">${HOLES.map((h, i) => `<button class="pic" id="h${i + 1}" data-list="${i}"><canvas width="312" height="175"></canvas><b>Hole ${i + 1}</b><span>${h.name}${best[i] ? ', best ' + best[i] : ''}</span></button>`).join('')}</div>`);
  thumbs(0);
};
const TIPS = ['Climb the ramp and bank across the ice past the goalie, or find the tunnel at the top of the mountain.', 'Bank left off the candies. The humped bridge is the short way, but a soft putt rolls back off it.', 'Putt into the mouth while it is open. The wrapper sways, so your timing decides where the ball comes out.', 'Shoot into the tube to reach the pool table. The two right-hand corner pockets drop to the round green, the others to the green with the candies.', 'Slip past each gumball while it is small.', 'Pass the bouncing ring and hit the end of the ribbon to cross the water. Anywhere else is a splash.', 'Let the banked corners turn the ball, and go under the giant mint while it is in the air.', 'Follow the spiral, or shoot through the black arches. Whirlpools swallow the ball and throw it out in any direction.', 'Hit the chute, or drop the ball onto a passing raft.',
  'Bank off the top wall and round the icy mints. The strip under the mints runs downhill to the cup.', 'Putt into either intake while the furnace is cold. When the flames are lit, they blow the ball back. The ice below is slippery.', 'A firm putt up the ramp sends the ball flying. Fielders catch what comes near them and throw it home, and so does the pitcher if you go straight over the mound.', 'Roll into a see-saw tube when its near end lines up with the ball. The bowl gathers the ball toward the cup.', 'Roll through the candy tube at the top, or stop at the end of the long pier and catch the ferry.', 'Each pond is a step up from the last, and its rim is slippery. Hit too softly and the ball rolls back down.', 'Jump the river with a firm putt, or land on floating fruit and ride it. There are two cups. Swirls knock the ball away as they grow.', 'Climb the lane, bank left and run down between the walls. The heads bounce the ball.', 'Go under each candy arch while it is up, and cross the bridge while the planks are out.'];
const help = () => dialog('Help', `<p><b>Pick a tee.</b> Before your first putt, point at any of the three candies and the ball moves there.</p><p><b>Aim.</b> Point where you want the ball to go. The putter lines up behind it.</p><p><b>Putt.</b> Hold the mouse button to pull the putter back. The longer you hold, the harder you hit. Let go to swing. On a phone, drag to aim and hold the Putt button. On a keyboard, use the arrow keys and Space.</p>${TIPS.map((t, i) => `<p><b>Hole ${i + 1}.</b> ${t}</p>`).join('')}<p>A putt too soft for the ramp rolls back to the tee. The ball is picked up after 10 strokes, and a splash costs one.</p>`);
function score(end) {
  const row = [...Array(S.n).keys()], more = S.list.indexOf(S.hole) < S.list.length - 1, under = v => v < hole.par ? hole.par - v + ' under' : v === hole.par ? 'par' : v - hole.par + ' over';
  const cell = (p, i) => i === S.hole && !S.book[p][i] ? S.strokes[p] || '' : S.book[p][i] || '';
  let note = ''; if (end) { if (S.n === 1) note = S.strokes[0] === 1 ? 'Hole in one!' : `Hole ${S.hole + 1}: ${S.strokes[0]} strokes, ${under(S.strokes[0])}.`; else if (!more) { const m = Math.min(...S.total.slice(0, S.n)), w = row.filter(p => S.total[p] === m).map(p => p + 1); note = w.length > 1 ? `${Online.on ? 'You' : `Players ${w.join(' and ')}`} tie on ${m}.` : Online.on && w[0] - 1 === Online.seat ? `You win with ${m}.` : `${Online.name(w[0] - 1)} wins with ${m}.`; } }
  const nine = S.list.length > 2, who = p => Online.on ? Online.name(p) : nine ? 'P' + (p + 1) : 'Player ' + (p + 1);
  const sum = (l, f) => l.reduce((t, i) => t + (f(i) || 0), 0), split = S.list.length > 9;       // 18 holes: two tables of nine, out and in
  const table = (l, last) => `<table class="${nine ? 'nine' : ''}"><tr><th>${nine ? 'Hole' : 'Golfer'}</th>${l.map(i => `<th>${nine ? '' : 'Hole '}${i + 1}</th>`).join('')}${split ? `<th>${last ? 'In' : 'Out'}</th>` : ''}${last ? '<th>Total</th>' : ''}</tr>` + [['Par', i => HOLES[i].par, sum(S.list, i => HOLES[i].par)], ...row.map(p => [who(p), i => cell(p, i), S.total[p]])].map(([n, f, t]) => `<tr><td>${n}</td>${l.map(i => `<td>${f(i)}</td>`).join('')}${split ? `<td>${sum(l, f) || ''}</td>` : ''}${last ? `<td>${t}</td>` : ''}</tr>`).join('') + '</table>';
  dialog(end ? (more ? 'Hole ' + (S.hole + 1) + ' complete' : 'Round complete') : 'Score', `${split ? table(S.list.slice(0, 9)) + table(S.list.slice(9), true) : table(S.list, true)}${note ? `<p>${note}</p>` : ''}${end ? `<p class="row"><button id="again" data-go="${more ? 'next' : 'again'}">${more ? 'Next hole' : 'Play again'}</button>${more ? '' : `<button id="pickhole" data-go="menu">${Online.on ? 'Online options' : 'Pick a hole'}</button>`}</p>` : ''}`);
  if (end) { S.st = 'over'; $('again').focus({ preventScroll: true }); }
}
function onward(go) {
  if (go === 'menu') return menu(); if (!Online.free()) return Online.here || Online.show(); if (go === 'again') { begin(S.n, S.list); return Online.commit(); }
  goTo(S.list[S.list.indexOf(S.hole) + 1]); close(); turn(); shout('Hole ' + (S.hole + 1)); Online.commit();
}
$('db').onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); if (b.dataset.n) { S.n = +b.dataset.n; document.querySelectorAll('[data-n]').forEach(x => x.setAttribute('aria-pressed', x === b)); hud(); } if (b.dataset.round) { pick = b.dataset.round; document.querySelectorAll('[data-round]').forEach(x => x.setAttribute('aria-pressed', x === b)); } if (b.dataset.play) begin(S.n, holesOf(pick)); if (b.dataset.online) return Online.show(); if (b.dataset.list) begin(S.n, b.dataset.list.split(',').map(Number)); if (b.dataset.go) onward(b.dataset.go); };
$('x').onclick = () => { if (S.st === 'menu') begin(S.n, holesOf(pick)); else if (S.st === 'over') { if ($('again')) $('again').click(); else score(true); } else close(); };
$('mscore').onclick = () => S.st === 'over' ? score(true) : score(false); $('mhelp').onclick = help; $('mmenu').onclick = menu;
$('msound').onclick = () => { wake(); sound = !sound; $('msound').setAttribute('aria-pressed', sound); $('msound').textContent = sound ? 'Sound' : 'Muted'; };

/* input */
const ready = () => S.st === 'aim' && $('dialog').hidden && Online.mine();
function point(e) {
  if (!ready()) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (S.onTee) { const i = hole.tees.findIndex(p => Math.hypot(p[0] - x, p[1] - y) < 8); if (i >= 0) { if (i !== S.tee) onTee(i); return; } }
  if (Math.hypot(x - ball.x, y - ball.y) > 7) S.aim = Math.atan2(y - ball.y, x - ball.x);
}
const hold = () => { if (ready()) { S.st = 'pull'; S.pull = 0; } };
const letGo = () => { if (S.st !== 'pull') return; if (S.pull < 0.03 || !Online.mine()) { S.st = 'aim'; S.pull = 0; return; } S.st = 'swing'; swingFrom = S.pull; S.wait = 0.09; };
const cancel = () => { if (S.st === 'pull') { S.st = 'aim'; S.pull = 0; } };
cv.addEventListener('pointermove', point);
cv.addEventListener('pointerdown', e => { wake(); point(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (e.pointerType === 'mouse') e.button ? cancel() : hold(); });
cv.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && !e.button) letGo(); }); cv.addEventListener('pointercancel', cancel);
$('putt').addEventListener('pointerdown', e => { wake(); $('putt').setPointerCapture(e.pointerId); hold(); }); $('putt').addEventListener('pointerup', letGo); $('putt').addEventListener('pointercancel', cancel);
for (const el of [cv, $('putt')]) el.addEventListener('contextmenu', e => e.preventDefault());
const keys = {}; addEventListener('keydown', e => {
  if (Online.open) return;
  if (e.key === 'Escape') { if (!$('dialog').hidden) $('x').click(); else cancel(); }
  if (!$('dialog').hidden) return; if (e.key.startsWith('Arrow')) { keys[e.key] = e.shiftKey ? 0.2 : 1; e.preventDefault(); }
  if (e.key === ' ' && !document.activeElement.closest('nav')) { e.preventDefault(); if (!e.repeat) { wake(); hold(); } }
});
addEventListener('keyup', e => { keys[e.key] = 0; if (e.key === ' ') letGo(); }); addEventListener('blur', () => { cancel(); for (const k in keys) keys[k] = 0; });

/* simulation */
function tick(dt) {
  S.t += dt; const s = S.st, own = Online.mine();
  if (s === 'aim' && own) S.aim += ((keys.ArrowRight || 0) + (keys.ArrowDown || 0) - (keys.ArrowLeft || 0) - (keys.ArrowUp || 0)) * dt * 1.1;
  if (s === 'pull') S.pull = Math.min(1, S.pull + dt / 1.05);
  if (s === 'roll' || (s === 'aim' || s === 'pull') && own && !S.onTee && (hole.movers || hole.slope(ball.x, ball.y, S.t).some(v => v) || ball.vx || ball.vy)) {   // moving things can nudge a ball at rest
    const r = step(hole, ball, S.t, dt, hear); if (s === 'roll') S.roll += dt;
    if (r === 'cup') { S.st = 'sink'; S.wait = 0.3; tone(600, 260, 0, 0.09, 0.25); tone(440, 180, 0.09, 0.1, 0.25); tone(330, 130, 0.17, 0.12, 0.2); }
    else if (r === 'splash') { if (s === 'roll') { S.strokes[S.cur]++; S.total[S.cur]++; } S.st = 'splash'; S.wait = 1.2; splashAt = [ball.x, ball.y]; ball.show = false; tone(420, 70, 0, 0.35, 0.25, 'sine'); tone(240, 50, 0.12, 0.3, 0.2, 'sine'); shout('Splash!'); hud(); }
    else if (r) { S.st = 'trip'; S.wait = r.time; trip = r; ball.show = !!r.ride; r.ride ? tone(300, 900, 0, 0.3, 0.12, 'sine') : tone(500, 120, 0, 0.5, 0.14, 'sine'); }
    else if (s === 'roll') { S.still = Math.hypot(ball.vx, ball.vy) < 1.5 ? S.still + dt : 0;
      if (S.still > 0.25 || S.roll > 18) { ball.vx = ball.vy = 0; if (S.strokes[S.cur] >= LIMIT) holed(LIMIT, 'Picked up at 10'); else { S.st = 'aim'; S.pull = 0; if (atTee(hole, ball)) { onTee(S.tee); shout('Back to the tee'); } else { const c = hole.cups.reduce((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) < Math.hypot(b.x - ball.x, b.y - ball.y) ? a : b); S.aim = Math.atan2(c.y - ball.y, c.x - ball.x); } hud(); } } }
  }
  if (s === 'trip' && trip.ride) [ball.x, ball.y, ball.z = 0] = trip.ride(S.t);
  if (S.wait > 0 && (S.wait -= dt) <= 0) {
    if (s === 'swing') { Online.struck({ a: S.aim, p: swingFrom, x: ball.x, y: ball.y, t: S.t, tee: S.tee, on: S.onTee }); const v = speed(swingFrom); from = { x: ball.x, y: ball.y, tee: S.onTee }; ball.vx = v * Math.cos(S.aim); ball.vy = v * Math.sin(S.aim); S.onTee = false; S.strokes[S.cur]++; S.total[S.cur]++; S.st = 'roll'; S.still = S.roll = 0; tone(1100, 260, 0, 0.06, 0.3); hud(); }
    else if (s === 'trip') { Object.assign(ball, { z: 0 }, trip.exit(S.t)); ball.show = true; if (trip.out) shout('Caught!'); S.st = 'roll'; S.still = 0; if (trip.time > 0.2) tone(300, 500, 0, 0.08, 0.15); }
    else if (s === 'splash') { if (S.strokes[S.cur] >= LIMIT) holed(LIMIT, 'Picked up at 10'); else { S.pull = 0; S.st = 'aim'; if (from.tee) onTee(S.tee); else Object.assign(ball, { x: from.x, y: from.y, vx: 0, vy: 0, show: true }); hud(); } }
    else if (s === 'sink') { ball.show = false; const n = S.strokes[S.cur]; [523, 659, 784, 1047].slice(0, n <= hole.par ? 4 : 2).forEach((f, i) => tone(f, f, 0.1 + i * 0.11, 0.22, 0.07, 'square')); holed(n, n === 1 ? 'Hole in one!' : ({ 2: 'Birdie!', 3: 'Par', 4: 'Bogey', 5: 'Double bogey' })[n] || n + ' strokes'); }
    else if (s === 'done') next();
  }
}

/* drawing */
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
  requestAnimationFrame(frame); acc += Math.min(0.05, (now - prev) / 1000 || 0); prev = now; while (acc > 1 / 240) { tick(1 / 240); acc -= 1 / 240; } Online.frame();
  g.drawImage(course(S.hole), 0, 0);
  hole.tees.forEach(([x, y], i) => { g.lineWidth = 4; g.strokeStyle = '#111'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.stroke(); g.lineWidth = 6.5; g.stroke(); g.lineWidth = 4.6; g.strokeStyle = PADS[i]; g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x, y, 5.6, -2, -0.6); g.stroke(); });
  const drawBall = () => { if (!ball.show) return; const z = S.st === 'sink' ? S.wait / 0.3 : 1; if (z < 1) { ball.x += (ball.cup.x - ball.x) * 0.3; ball.y += (ball.cup.y - ball.y) * 0.3; } if (z > 0.1 && !(ball.z > 0.5)) disc(g, ball.x, ball.y, 5 * (0.45 + 0.55 * z), BALLS[S.cur]); };
  if (SCENE[S.hole]) SCENE[S.hole](g, S.t, drawBall, ball); else drawBall();
  if (ball.show && ball.z > 0.5) { g.fillStyle = 'rgba(0,20,0,.45)'; g.beginPath(); g.ellipse(ball.x, ball.y, 5, 3.6, 0, 0, 7); g.fill(); disc(g, ball.x, ball.y - ball.z, 5 + ball.z / 26, BALLS[S.cur]); }   // in the air, over its shadow
  if (S.st === 'splash') { const k = 1 - S.wait / 1.2; g.lineWidth = 1.5; for (const o of [0, 0.25]) if (k > o) { g.strokeStyle = `rgba(220,250,255,${1 - k})`; g.beginPath(); g.ellipse(splashAt[0], splashAt[1], (k - o) * 34, (k - o) * 20, 0, 0, 7); g.stroke(); } }
  if (['aim', 'pull', 'swing'].includes(S.st) || S.st === 'roll' && S.roll < 0.4) drawPutter();
  $('putt').classList.toggle('down', S.st === 'pull');
}
function fit() { const n = innerWidth < 640, w = $('wrap').clientWidth, h = innerHeight - (n ? 0 : 24); const s = n ? w / 532 : Math.min(w / W, h / H); $('stage').style.setProperty('--s', s); document.body.classList.toggle('narrow', n); }
addEventListener('resize', fit); fit();
function boot(d) {
  panel = paintPanel(); $('panel').getContext('2d').drawImage(panel, 0, 0); $('wait').remove();
  if (d && d.n) { Object.assign(S, d); hole = HOLES[S.hole]; S.st = 'aim'; onTee(1); S.aim = hole.aim; if (d.at) { Object.assign(ball, { x: d.at[0], y: d.at[1] }); S.onTee = false; } hud(); } else if (!Online.start()) menu();
  requestAnimationFrame(frame);
}
/* online rounds: see net.js */
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && num(v, a, b), onCourse = (x, y) => num(x, -20, W + 20) && num(y, -20, H + 20);
Online.init({ id: 'classic', clock: t => t === undefined ? S.t : S.t = t, cur: () => S.cur, settled: () => ['menu', 'aim', 'pull', 'over'].includes(S.st), over: () => S.st === 'over',
  snap: () => ({ st: S.st === 'over' ? 'over' : 'aim', round: Object.keys(ROUNDS).find(k => holesOf(k).join() === S.list.join()) || 'all', hole: S.hole, cur: S.cur, strokes: S.strokes, total: S.total, book: S.book.slice(0, 2).map(b => HOLES.map((_, i) => b[i] || 0)), at: S.onTee ? null : [ball.x, ball.y], tee: S.tee, aim: S.aim }),
  good: g => !!g && ['aim', 'over'].includes(g.st) && Object.keys(ROUNDS).includes(g.round) && holesOf(g.round).includes(g.hole) && int(g.cur, 0, 1) && [g.strokes, g.total].every(a => Array.isArray(a) && a.length === 4 && a.every(v => int(v, 0, 999))) && Array.isArray(g.book) && g.book.length === 2 && g.book.every(b => Array.isArray(b) && b.length === HOLES.length && b.every(v => int(v, 0, 99))) && (g.at === null || Array.isArray(g.at) && onCourse(...g.at)) && int(g.tee, 0, 2) && num(g.aim, -1e4, 1e4),
  apply(g, first) {
    const was = S.st, moved = first || g.hole !== S.hole || g.cur !== S.cur; S.n = 2; S.list = holesOf(g.round); if (first || g.hole !== S.hole) goTo(g.hole);
    Object.assign(S, { cur: g.cur, strokes: g.strokes, total: g.total, book: [...g.book, [], []], st: 'aim', pull: 0, wait: 0, aim: g.aim }); onTee(g.tee); if (g.at) { S.onTee = false; Object.assign(ball, { x: g.at[0], y: g.at[1] }); }
    if (g.st === 'over') return score(true); if (was === 'over' || first) close(); if (moved) shout(was === 'over' || first ? 'Hole ' + (S.hole + 1) : S.cur === Online.seat ? 'Your turn' : 'Friend’s turn');
  },
  aim: () => [S.aim, S.pull, ball.x, ball.y, S.t], okAim: a => num(a[0], -1e4, 1e4) && num(a[1], 0, 1) && onCourse(a[2], a[3]),
  show(a) { S.aim += Math.atan2(Math.sin(a[0] - S.aim), Math.cos(a[0] - S.aim)) * 0.25; S.pull += (a[1] - S.pull) * 0.35; ball.x = a[2]; ball.y = a[3]; },
  okShot: s => num(s.a, -1e4, 1e4) && num(s.p, 0, 1) && onCourse(s.x, s.y) && int(s.tee, 0, 2),
  fire(s) { Object.assign(ball, { x: s.x, y: s.y, vx: 0, vy: 0, show: true }); S.tee = s.tee; S.onTee = !!s.on; S.aim = s.a; swingFrom = s.p; S.st = 'swing'; S.wait = 1e-9; S.t -= 1 / 240; },   // the next tick strikes, on the same clock as theirs
  fresh() { begin(2, holesOf(pick)); }, left() { S.n = 1; S.total = [0, 0, 0, 0]; S.strokes = [0, 0, 0, 0]; S.cur = 0; menu(); }, hud, say: shout });
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => Online.on || ['menu', 'over', 'done', 'sink'].includes(S.st) ? {} : { n: S.n, hole: S.hole, list: S.list, book: S.book, cur: S.cur, strokes: S.strokes, total: S.total, at: S.onTee ? null : S.st === 'aim' ? [ball.x, ball.y] : [from.x, from.y] });
const font = document.fonts ? Promise.race([document.fonts.load('30px Lobster').catch(() => 0), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
font.then(() => hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data));
window.golf = { S, ball, begin };
}
