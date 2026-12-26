import * as L from './logic.js';

// Small helpers: build elements without innerHTML, and keep data on this device only.
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && !k.includes('-') ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null && x !== false)); return e; };
const app = document.getElementById('app');
const load = (key, fallback) => { try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { return fallback; } };
const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } };
const field = (label, input) => el('label', {}, label, input);
const KEY = 'ungli-taal'; let s = load(KEY, { best: {} }), ctx, raf = 0, keys = () => {};
// Tabla sounds made from scratch: ringing right hand, sliding left hand.
const audio = () => { ctx ??= new AudioContext(); ctx.resume(); return ctx; };
function tone(f, at, len, v, to = f, type = 'sine') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len * 0.6); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + len); }
function strike(bol, at = ctx.currentTime, v = 1) {
  const h = L.HAND[bol]; if (h !== 'right') bol === 'Ka' ? tone(170, at, 0.06, 0.25 * v, 120, 'triangle') : tone(82, at, 0.42, 0.6 * v, 112);
  if (h !== 'left') { const dry = bol === 'Ti' || bol === 'Tu', ring = ['Dhin', 'Tin', 'Dhi'].includes(bol); for (const [m, a, l] of [[1, 0.26, ring ? 0.7 : 0.35], [2.01, 0.13, 0.25], [3.02, 0.06, 0.12]]) tone(294 * m, at, dry ? 0.08 : l, a * v); }
}
const halt = () => { cancelAnimationFrame(raf); removeEventListener('keydown', keys); };
function home() {
  halt(); app.replaceChildren(el('h1', {}, 'Ungli Taal'), el('p', {}, 'Tabla is spoken before it is played. Pick a taal, say it aloud, then play it with your fingers.'),
    el('div', { className: 'taals' }, L.TAALS.map((t) => { const b = s.best[t.id]; return el('button', { onclick: () => play(t) }, el('b', {}, t.name), t.about, b != null ? el('small', {}, ` Best: ${b}%`) : null); })), el('p', {}, 'X is sam, the first and strongest beat. 0 is khali, the empty wave.'));
}
function play(t) {
  let speed = 0.7, mode = null, notes = [], t0 = 0, extra = 0, flash = -1, next = 0; halt();
  const ring = el('canvas', { id: 'ring', role: 'img', 'aria-label': t.bols.join(' ') }), status = el('p', { className: 'status', role: 'status' }, 'Listen first, and say it along.'), g = ring.getContext('2d');
  const pads = Object.fromEntries(Object.entries(L.PADS).map(([id, p]) => [id, el('button', { onpointerdown: (e) => { e.preventDefault(); tap(id); } }, p.label, el('small', {}, p.says), el('small', {}, p.key === ' ' ? 'Space' : p.key.toUpperCase()))]));
  const listen = el('button', { onclick: () => begin('listen') }, 'Listen'), go = el('button', { onclick: () => begin('play') }, 'Play'), rate = L.SPEEDS.map((v, i) => el('button', { className: 'plain', 'aria-pressed': String(v === speed), onclick: () => { speed = v; rate.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); } }, ['Slow', 'Normal', 'Fast'][i]));
  const busy = (b) => { for (const x of [listen, go, ...rate]) x.disabled = b; };
  function begin(m) { audio(); halt(); mode = m; notes = L.chart(t, speed, m === 'listen' ? 2 : L.ROUNDS); extra = 0; next = 0; const gap = 60 / (t.bpm * speed); t0 = ctx.currentTime + gap * 4 + 0.1; for (let i = 0; i < 4; i++) tone(900, t0 - gap * (4 - i), 0.05, 0.15); busy(true); status.textContent = 'Four clicks, then go.'; keys = (e) => { if (e.repeat) return; const id = Object.keys(L.PADS).find((k) => L.PADS[k].key === e.key.toLowerCase()); if (id) { e.preventDefault(); tap(id); } }; addEventListener('keydown', keys); document.activeElement?.blur(); raf = requestAnimationFrame(frame); }
  function tap(id) { audio(); const p = pads[id]; p.classList.add('on'); setTimeout(() => p.classList.remove('on'), 110); if (mode !== 'play') return strike({ left: 'Ge', both: 'Dha', right: 'Na' }[id]); const now = ctx.currentTime - t0; if (now < -0.3) return; const r = L.judge(notes, id, now); strike(r.note && r.result !== 'wrong' ? r.note.bol : { left: 'Ge', both: 'Dha', right: 'Na' }[id]); if (r.result === 'extra') extra++; status.textContent = { perfect: 'Wah!', good: r.off > 0 ? 'Good, a little late' : 'Good, a little early', wrong: `That was ${r.note?.bol}: ${r.note ? L.PADS[r.note.pad].label.toLowerCase() : ''}`, extra: 'Between the beats' }[r.result]; }
  function frame() {
    const now = ctx.currentTime - t0, gap = notes[1].t, at = Math.floor(now / gap);
    // The guide plays softly under you for the first round, then you are alone.
    while (next < notes.length && notes[next].t < now + 0.12) { const n = notes[next++]; if (mode === 'listen' || n.i < t.bols.length) strike(n.bol, Math.max(ctx.currentTime, t0 + n.t), mode === 'listen' ? 1 : 0.25); else if (n.i % t.bols.length === 0) tone(1200, Math.max(ctx.currentTime, t0 + n.t), 0.04, 0.08); }
    flash = now >= 0 && at < notes.length ? at % t.bols.length : -1; paint(); if (mode === 'listen' && flash >= 0) status.textContent = t.bols[flash]; if (mode === 'play') L.sweep(notes, now);
    if (now > notes.at(-1).t + gap) return done(); raf = requestAnimationFrame(frame);
  }
  function done() { halt(); const m = mode; mode = null; flash = -1; paint(); busy(false); if (m === 'listen') { status.textContent = 'Your turn. Press Play.'; return; } const r = L.grade(notes, extra); if (r.score > (s.best[t.id] ?? -1)) { s = { ...s, best: { ...s.best, [t.id]: r.score } }; save(KEY, s); } status.textContent = `${r.score}%. ${r.passed && speed < 1.3 ? 'Shabash! Try it faster.' : r.passed ? 'Ustad level!' : r.tip}`; }
  function paint() {
    const w = ring.width = ring.clientWidth * devicePixelRatio, h = ring.height = ring.clientHeight * devicePixelRatio, k = devicePixelRatio, r = Math.min(w, h) / 2 - 36 * k, n = t.bols.length; let q = 0; g.textAlign = 'center'; g.textBaseline = 'middle';
    t.parts.forEach((len, p) => { for (let i = 0; i < len; i++, q++) { const a = (q / n) * Math.PI * 2 - Math.PI / 2, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, on = q === flash, R = (n > 10 ? 25 : 31) * k; g.fillStyle = on ? '#fff' : { both: '#e3a72f', left: '#c2553f', right: '#5fa8a0' }[L.HAND[t.bols[q]]]; g.beginPath(); g.arc(x, y, on ? R * 1.18 : R, 0, 7); g.fill(); g.fillStyle = '#241019'; g.font = `600 ${(n > 10 ? 16 : 20) * k}px Mukta`; g.fillText(t.bols[q], x, y + k); if (!i) { g.fillStyle = '#f8e6cf'; g.font = `400 ${20 * k}px Mukta`; g.fillText(t.marks[p], w / 2 + Math.cos(a) * (r - 46 * k), h / 2 + Math.sin(a) * (r - 46 * k)); } } });
    g.fillStyle = '#e3a72f'; g.font = `400 ${30 * k}px "Yatra One"`; g.fillText(flash >= 0 ? t.bols[flash] : t.name, w / 2, h / 2);
  }
  app.replaceChildren(el('div', { className: 'row' }, el('button', { className: 'plain', onclick: home }, 'All taals')), ring, status, el('div', { className: 'pads' }, pads.left, pads.both, pads.right), el('div', { className: 'row' }, listen, go, ...rate)); paint(); document.fonts?.ready.then(() => mode || paint());
}
home();
