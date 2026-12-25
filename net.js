/* Online rounds for two, shared by both games. The host makes a link; whoever opens it is player 2.
   PeerJS's public server only introduces the two browsers. The game then travels straight between them.
   Each side keeps publishing its own state. A putt travels as one stroke, with the clock the obstacles run on,
   and is replayed on the other screen; the putting player's settled round, numbered q, is what counts.
   A game hands in an adapter:
     id, clock(t?), cur(), settled(), over()      which game, its obstacle clock, whose turn, is nothing moving, is a scorecard up
     snap(), good(g), apply(g, first)             the round between putts
     aim(), show(a), okAim(a)                     live aiming: [angle, power, x, y, clock]
     fire(shot), okShot(shot)                     replay a putt
     fresh(), left(), hud(), say(text) */
const Online = (() => {
const $ = id => document.getElementById(id), LIVE = 'https://hayatnoor.github.io/mini-golf/', here = document.currentScript.src;
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
let NET = null, game = null, clockAt = 0;

const loadPeer = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const e = document.createElement('script'); e.src = new URL('peerjs-1.5.5.min.js', here); e.onload = ok; e.onerror = () => { e.remove(); no({ code: 'upstream_error' }); }; document.head.append(e); });
/* the room: the host answers at an address made from the round's code and the guest dials it */
async function join(addr, seat) {
  await loadPeer(); const links = new Map();
  let me = {}, peer = null, fn = null, fail = null, open = null, dead = false, host = false, dial = null, tries = 0, beat = 0, redo = 0, ready = false;
  const room = { note: null, peers: () => [...links.values()].filter(l => l.p).map(l => l.p),
    onPeers(f, bad) { fn = f; fail = bad; setTimeout(tell); return () => { fn = fail = null; }; },
    presence(o) { me = o; for (const c of links.keys()) send(c, { k: 'p', o }); },
    leave() { dead = true; clearInterval(beat); clearTimeout(redo); for (const c of links.keys()) c.close(); links.clear(); if (peer) peer.destroy(); } };
  const tell = () => { if (!dead && fn) fn(); }, send = (c, m) => { try { if (c.open) c.send(m); } catch (e) {} };
  const drop = c => { if (!links.delete(c)) return; try { c.close(); } catch (e) {} tell(); };
  const wire = c => {
    if (links.size > 5) return c.close();
    links.set(c, { at: Date.now(), p: null }); if (me.v) send(c, { k: 'p', o: me });
    c.on('data', m => {
      const l = links.get(c); if (!l || !m || typeof m !== 'object') return; l.at = Date.now();
      if (m.k === 'twin') { if (fail) fail({ code: 'moved' }); return room.leave(); }   // this seat was opened again somewhere else
      if (m.k !== 'p' || !m.o || typeof m.o !== 'object') return;
      for (const [d, o] of [...links]) if (d !== c && o.p && !l.p && o.p.cid === m.o.cid && o.p.seat === m.o.seat) { if (o.p.t !== m.o.t && Date.now() - o.at < 3500) send(d, { k: 'twin' }); links.delete(d); setTimeout(() => d.close(), 300); }
      l.p = m.o; tries = 0; tell();
    });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  };
  const call = () => {   // guest: keep dialing until the host answers
    if (dead || host || links.size || dial || !peer || peer.destroyed || peer.disconnected) return;
    const c = dial = peer.connect(addr, { reliable: true, serialization: 'json' }); if (!c) { dial = null; return; }
    c.at = Date.now(); c.on('open', () => { if (dial === c) dial = null; dead ? c.close() : wire(c); }); c.on('error', () => { if (dial === c) dial = null; });
  };
  const boot = claim => {   // claim: take the round's own address, as the host does
    if (dead) return; host = claim; const p = peer = claim ? new Peer(addr, window.PEER_OPTS || {}) : new Peer(window.PEER_OPTS || {});
    p.on('open', () => { ready = true; if (open) open.ok(room); open = null; if (!claim) call(); });
    p.on('connection', c => { if (claim && !dead) c.on('open', () => wire(c)); else c.close(); });
    p.on('disconnected', () => { if (!dead && !p.destroyed && p === peer) setTimeout(() => { if (!dead && p === peer && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500); });
    p.on('error', e => {
      if (dead || p !== peer) return; const t = e.type;
      if (t === 'peer-unavailable') { if (dial) dial.close(); dial = null; tries = 0; if (seat === 0 && !host) { peer = null; p.destroy(); redo = setTimeout(() => boot(true), 1500); } return; }   // the host's own page: the address is free again
      if (t === 'unavailable-id') { peer = null; for (const c of [...links.keys()]) drop(c); p.destroy(); redo = setTimeout(() => boot(false), 300); return; }   // still held by our last visit, or by another tab
      if (t === 'browser-incompatible') { room.leave(); if (open) open.no({ code: 'none' }); open = null; return; }
      if (!ready && open) { room.leave(); open.no({ code: 'upstream_error' }); open = null; return; }
      if (p.destroyed) { peer = null; redo = setTimeout(() => boot(host), 2500); }
    });
  };
  let last = Date.now();
  beat = setInterval(() => {
    const now = Date.now(), slept = now - last > 5000; last = now;
    for (const [c, l] of [...links]) { if (slept) l.at = now; send(c, { k: 'h' }); if (now - l.at > 9000) drop(c); }
    if (dial && now - dial.at > 12000) { const c = dial; dial = null; c.close(); if (++tries >= 2 && room.note) room.note('Found the round, but one of your networks is blocking the direct connection. Try switching Wi-Fi off or on.'); }
    call();
  }, 2000);
  return new Promise((ok, no) => { open = { ok, no }; boot(seat === 0); });
}

const codeOf = t => (String(t || '').match(/^#game-([a-z2-9]{6})$/) || [])[1] || null;
const rid = n => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(n)), v => a[v % a.length]).join(''); };
const link = n => new URL('./', here).href + '#' + game.id + '-' + n.code, key = seat => 'sugarlinks-net-' + game.id + '-' + seat;
const save = () => { const { code, seat, cid, opp, q, g } = NET; try { localStorage.setItem(key(seat), JSON.stringify({ code, seat, cid, opp, q, g, at: Date.now() })); } catch (e) {} };
const load = seat => { try { const n = JSON.parse(localStorage.getItem(key(seat))); return n && codeOf('#game-' + n.code) && Number.isInteger(n.q) && (n.q === 0 || game.good(n.g)) && Date.now() - n.at < 6048e5 ? n : null; } catch (e) { return null; } };
const saved = code => [0, 1].map(load).filter(n => n && (!code || n.code === code)).sort((a, b) => b.at - a.at)[0];
function address(code) { history.replaceState(null, '', code ? '#game-' + code : location.pathname + location.search); if (parent !== window) parent.postMessage({ sugarlinks: game.id, code }, '*'); }   // the start page puts the code in its own address

const replaying = () => NET.played === NET.q;
const mine = () => !NET || NET.here && game.cur() === NET.seat && !replaying();      // may this player aim and putt?
const free = () => !NET || NET.here && !replaying();                                 // may this player press Next hole?
const name = p => !NET ? 'Player ' + (p + 1) : p === NET.seat ? 'You' : 'Friend';
function publish() { const n = NET; if (!n || !n.room) return; n.sent = Date.now(); n.room.presence({ v: 1, cid: n.cid, seat: n.seat, opp: n.opp, q: n.q, g: n.g, shot: n.shot || null, t: n.t, aim: mine() && game.settled() && !game.over() ? game.aim() : null }); }
function commit() { const n = NET; if (!n) return; n.q++; n.g = JSON.parse(JSON.stringify(game.snap())); n.busy = false; save(); publish(); }
function struck(shot) { const n = NET; if (!n || replaying()) return; n.busy = true; n.shot = { ...shot, q: n.q }; publish(); }

function enter(n) { NET = n; n.t = Date.now(); n.here = n.met = false; n.err = ''; address(n.code); game.fresh(); if (n.g) game.apply(n.g, true); game.hud(); ui(); connect(n); }
function host() { const n = { code: rid(6), seat: 0, cid: rid(10), opp: null, q: 1, g: null }; enter(n); n.g = JSON.parse(JSON.stringify(game.snap())); save(); ui(); }
function enterCode(code) { enter(saved(code) || { code, seat: 1, cid: rid(10), opp: null, q: 0, g: null }); show(); }
function leave() { const n = NET; if (!n) return; NET = null; if (n.stop) n.stop(); if (n.room) n.room.leave(); try { localStorage.removeItem(key(n.seat)); } catch (e) {} address(null); if ($('net').open) $('net').close(); game.left(); }
async function connect(n) {
  const late = setTimeout(() => { if (!n.room) { n.err = 'Still trying to connect…'; ui(); } }, 12000);
  try {
    const room = await join('sugar-links-' + game.id + '-' + n.code, n.seat); if (NET !== n) return room.leave();
    n.room = room; n.err = '';
    const lost = e => { if (NET !== n) return; n.room = null; n.here = false; n.err = e.code === 'moved' ? 'This round is now open in another tab.' : 'This page lost its connection. Reload to try again.'; game.hud(); game.say('Disconnected'); ui(); };
    room.note = t => { if (NET === n && !n.here) { n.err = t; ui(); } }; n.stop = room.onPeers(() => NET === n && meet(), lost); publish(); meet();
  } catch (e) {
    if (NET !== n) return;
    if (e && e.code === 'none') n.err = 'This browser can’t connect to another player. Try Safari or Chrome, up to date.';
    else { n.err = 'Could not connect. Trying again…'; setTimeout(() => NET === n && !n.room && connect(n), 4000); }
    ui();
  } finally { clearTimeout(late); }
}
/* who is on the other end? */
function meet() {
  const n = NET, all = n.room ? n.room.peers().filter(p => p.v === 1 && typeof p.cid === 'string') : [], twin = all.find(p => p.cid === n.cid);
  if (twin && twin.t < n.t) { if (n.seat === 0) Object.assign(n, { seat: 1, opp: null, q: 0, g: null, shot: null }); n.cid = rid(10); publish(); }   // the same link opened twice in one browser: the newer page is the friend
  const them = all.filter(p => p.seat === 1 - n.seat), d = them.find(p => p.cid === n.opp) || them[0], was = n.here;
  n.full = !!(n.seat === 1 && d && d.opp && d.opp !== n.cid); n.here = !!d && !n.full; n.them = n.here ? d : null;
  if (n.full) { n.err = 'This round already has two players.'; game.hud(); return ui(); }
  if (d && n.opp !== d.cid) { n.opp = d.cid; n.err = ''; publish(); }
  if (n.here && !was) { if ($('net').open) $('net').close(); game.hud(); game.say(n.met ? 'Friend is back' : n.seat ? 'You joined' : 'Friend joined'); n.met = true; n.fresh = true; save(); }
  if (!n.here && was) { game.hud(); game.say('Friend left'); }
  if (n.here !== was || !n.here) ui();
}
/* called on every drawn frame, after the game has moved */
function frame() {
  const n = NET; if (!n) return; const still = game.settled(), now = Date.now();
  if (!still && !replaying() && game.cur() === n.seat) n.busy = true;                 // our own ball is moving, putted or nudged
  if (still && n.busy) { commit(); game.hud(); }
  const d = n.them; if (!d) return; const q = Number.isInteger(d.q) ? d.q : 0, s = d.shot;
  if (still && !game.over() && n.q && game.cur() === 1 - n.seat && !replaying() && q <= n.q + 1 && s && s.q === n.q && num(s.t, 0, 1e7) && game.okShot(s)) { n.played = n.q; game.clock(s.t); game.fire(s); return; }
  if (q > n.q && game.good(d.g) && (still || q > n.q + 1)) {                          // take their round once ours has finished rolling
    const first = !n.q; n.q = q; n.g = d.g; n.busy = false; n.shot = null; game.apply(JSON.parse(JSON.stringify(d.g)), first); save(); game.hud(); publish(); return;
  }
  if (still && q === n.q && !game.over() && game.cur() === 1 - n.seat && !replaying() && Array.isArray(d.aim) && d.aim.length === 5 && num(d.aim[4], 0, 1e7) && game.okAim(d.aim)) {
    if (n.seen !== d) { n.seen = d; const off = d.aim[4] - game.clock(); game.clock(Math.abs(off) > 0.4 ? d.aim[4] : Math.max(0, game.clock() + off * 0.1)); }
    game.show(d.aim);
  }
  if (mine() && still && !game.over()) { const a = game.aim(), k = a.slice(0, 4).map(v => v.toFixed(3)).join(); if (now - n.sent > (k !== n.was ? 80 : 1000)) { n.was = k; publish(); } }
}

/* the panel */
function ui() {
  const n = NET, off = /claude|anthropic/.test(location.hostname), old = !n && !off && saved();
  $('nstart').hidden = !!n || off; $('nold').hidden = !old; $('nwait').hidden = !n || n.seat !== 0 || n.here; $('nleave').hidden = !n; $('nlive').hidden = !off;
  $('nurl').value = n ? link(n) : ''; $('nshare').hidden = !navigator.share;
  $('nsay').textContent = off ? 'Online rounds need the live site, because this preview can’t connect to other players.' : !n ? 'Start a round, send the link, and play live. You take turns, and each of you watches the other’s putts. A free service called PeerJS introduces your browsers, then they talk directly.'
    : n.err || (!n.room ? 'Connecting…' : n.here ? 'You are playing a friend. You are player ' + (n.seat + 1) + '.' : n.seat ? 'Waiting for your friend’s page to answer…' : 'Your round is ready. It starts when your friend opens this link.');
}
function show() { ui(); if (!$('net').open) $('net').showModal(); }
function init(adapter) {
  game = adapter; const st = document.createElement('style');
  st.textContent = `#net{width:min(460px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow:auto;box-sizing:border-box;padding:18px 20px 20px;border:3px solid var(--net-line,#000);border-radius:var(--net-round,8px);background:var(--net-bg,#fff);color:var(--net-ink,#111);font:inherit;font-size:17px;line-height:1.4}#net::backdrop{background:rgba(0,0,0,.55)}#net [hidden]{display:none!important}#net h2{margin:0 0 8px;font:inherit;font-weight:700;font-size:24px}#net p{margin:8px 0 14px}#net .nrow{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
#net button,#net a{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;padding:8px 18px;border:2px solid var(--net-line,#000);border-radius:22px;background:#fff;color:#111;font:inherit;font-weight:700;font-size:17px;text-decoration:none;cursor:pointer}#net .ngo{background:var(--net-go,#d00);color:#fff}#net button:focus-visible,#net a:focus-visible,#net input:focus-visible{outline:3px solid #06c;outline-offset:2px}#nurl{box-sizing:border-box;width:100%;min-height:44px;padding:8px 10px;border:2px solid var(--net-line,#000);border-radius:6px;background:#fff;color:#111;font:16px/1.2 ui-monospace,Menlo,Consolas,monospace}`;
  document.head.append(st);
  const d = document.createElement('dialog'); d.id = 'net'; d.setAttribute('aria-labelledby', 'nh');
  d.innerHTML = `<h2 id="nh">Play a friend online</h2><p id="nsay" role="status"></p><div id="nstart" class="nrow"><button id="nhost" class="ngo">Start a round</button><button id="nold">Rejoin last round</button></div><a id="nlive" class="ngo" href="${LIVE}" target="_blank" rel="noopener">Open the live site</a>
<div id="nwait"><input id="nurl" readonly aria-label="Link to this round"><div class="nrow"><button id="ncopy" class="ngo">Copy link</button><button id="nshare">Share</button></div><p>Keep this page open while they join. Your browsers connect directly to each other, so only share the link with someone you trust.</p></div><div class="nrow"><button id="nclose">Close</button><button id="nleave">Leave round</button></div>`;
  document.body.append(d);
  $('nhost').onclick = host; $('nold').onclick = () => { const o = saved(); if (o) enterCode(o.code); }; $('nclose').onclick = () => d.close(); $('nleave').onclick = leave;
  $('ncopy').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText($('nurl').value); } catch (e) { ok = false; $('nurl').select(); } $('ncopy').textContent = ok ? 'Copied' : 'Link selected, copy it'; setTimeout(() => $('ncopy').textContent = 'Copy link', 2000); };
  $('nshare').onclick = () => navigator.share({ title: 'Sugar Links mini golf', text: 'Play mini golf with me', url: $('nurl').value }).catch(() => {});
  addEventListener('hashchange', () => { const c = codeOf(location.hash); if (c && (!NET || NET.code !== c)) location.reload(); });
}
const start = () => { const c = codeOf(location.hash); if (c) enterCode(c); return !!c; };   // opened from a link, or reloaded during a round
return { init, start, show, frame, struck, commit, mine, free, name, get on() { return !!NET; }, get here() { return !!NET && NET.here; }, get seat() { return NET ? NET.seat : 0; }, get open() { return $('net').open; }, get state() { return NET; } };
})();
