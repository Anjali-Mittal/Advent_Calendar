import { useEffect, useRef, useState } from 'react';
import { useCanvasScene } from './useCanvasScene';
import { openRoom } from '../../lib/room';
import { standing } from './figures';

// Cookie Party: a Cooking-Mama style run of quick mini-games. Crack, pour, stir, knead, roll, cut, bake, ice.
// Solo for a score, or two phones at once: same recipe, most points wins.
const TAU = Math.PI * 2;
const LW = 400, LH = 640;
const KITS = [{ n: 'Anjali', kit: '#ff6fa3' }, { n: 'Satwik', kit: '#4f8bff' }];
const SHAPES = ['star', 'heart', 'round', 'tree'];
const ICING = ['#ff7fa8', '#ffffff', '#5bc0ff', '#7ee08a'];
const SPR = ['#ff5d7a', '#ffd34e', '#5bc0ff', '#7ee08a', '#fff'];
const STEPS = [
  { id: 'egg', title: 'Crack the eggs!', hint: 'Drag each egg into the bowl', dur: 999 },
  { id: 'pour', title: 'Flour and sugar!', hint: 'Hold to pour. Let go at the gold line', dur: 999 },
  { id: 'stir', title: 'Stir it up!', hint: 'Circle the spoon. Keep it in the green', dur: 999 },
  { id: 'knead', title: 'Knead the dough!', hint: 'Swipe left, right, left, right', dur: 999 },
  { id: 'roll', title: 'Roll it out!', hint: 'Roll the pin up and down', dur: 999 },
  { id: 'cut', title: 'Cut the cookies!', hint: 'Pick a cutter. Tap the dough. Fit lots!', dur: 999 },
  { id: 'bake', title: 'Bake them!', hint: 'Take them out when golden', dur: 999 },
  { id: 'ice', title: 'Ice and sprinkle!', hint: 'Drag to cover. Pick colours', dur: 999 },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const mix = (a, b, k) => { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
const bakeCol = (b) => (b < 0.5 ? mix('#ead3a0', '#dba350', b / 0.5) : mix('#dba350', '#3f1e0c', clamp((b - 0.5) / 0.5, 0, 1)));

let AC = null;
function tone(freqs, dur = 0.2, gain = 0.05, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.08; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
const sfx = {
  thump: () => tone([170, 100], 0.12, 0.1, 'triangle'), pop: () => tone([520, 780], 0.1, 0.05), no: () => tone([200, 150], 0.18, 0.06, 'square'),
  ding: () => tone([880, 1175], 0.3, 0.06), crack: () => tone([300, 120], 0.08, 0.09, 'square'), swish: (v) => tone([260 + v * 40], 0.06, 0.025, 'triangle'),
  star: (i) => tone([523 * (1 + i * 0.25)], 0.25, 0.06), go: () => tone([660, 880, 1100], 0.2, 0.05), fan: () => tone([523, 659, 784, 1047, 1319], 0.5, 0.06), tick: () => tone([1200], 0.03, 0.02, 'square'),
};

function shapePath(c, shape, r) {
  if (c.beginPath) c.beginPath();
  if (shape === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r * 1.12; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }
  else if (shape === 'heart') { c.moveTo(0, r * 0.95); c.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.95); c.closePath(); }
  else if (shape === 'round') { c.moveTo(r, 0); c.arc(0, 0, r, 0, TAU); c.closePath(); }
  else { const pts = [[0, -1.1], [0.55, -0.35], [0.3, -0.35], [0.85, 0.3], [0.3, 0.3], [1, 0.85], [0.16, 0.85], [0.16, 1.1], [-0.16, 1.1], [-0.16, 0.85], [-1, 0.85], [-0.3, 0.3], [-0.85, 0.3], [-0.3, -0.35], [-0.55, -0.35]]; pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * r, y * r)); c.closePath(); }
}
const newG = (ch = 0) => ({ st: 'play', ch, si: 0, ph: 'intro', pt: 0, scores: [], total: 0, s: {}, cookies: [], fx: [], pops: [], ptr: { x: 200, y: 300, down: false }, chef: { mood: 'happy', t: 0 }, finT: 0, inited: false });

export function CookieDuo() {
  const [ch, setCh] = useState(0);
  const [mode, setMode] = useState('solo');
  const [peerOn, setPeerOn] = useState(false);
  const [hud, setHud] = useState({ st: 'ready', score: 0, theirs: 0, si: 0, theirSi: 0, final: null, myCh: 0 });
  const G = useRef({ st: 'ready', ch: 0 });
  const net = useRef({ id: Math.random().toString(36).slice(2, 8), room: null, online: false });
  const peer = useRef({ ch: 1, score: 0, si: 0, done: false, seen: -99 });
  const inbox = useRef([]);
  const chRef = useRef(0); chRef.current = ch;
  const sync = () => {
    const g = G.current, P = peer.current, on = net.current.online;
    let fin = null; if (g.st === 'end' && (!on || P.done || performance.now() / 1000 - P.seen > 3)) fin = { mine: g.total, theirs: P.score, online: on, oppCh: P.ch, scores: g.scores };
    setHud({ st: g.st, score: g.total || 0, theirs: P.score, si: g.si || 0, theirSi: P.si, final: fin, myCh: g.ch || 0 });
  };
  const begin = () => {
    const online = mode === 'online'; if (online && !peerOn) return;
    G.current = newG(chRef.current); peer.current.score = 0; peer.current.si = 0; peer.current.done = false; sync(); sfx.go();
    if (online) net.current.room?.send({ k: 'go', id: net.current.id });
  };
  const choose = (i) => { setCh(i); G.current.ch = i; sync(); tone([523 + i * 90], 0.15, 0.04); };
  useEffect(() => {
    const nt = net.current; nt.online = mode === 'online';
    if (mode !== 'online') return undefined;
    nt.room = openRoom('cookie-party', (m) => {
      if (!m || m.id === nt.id) return;
      const P = peer.current;
      if (m.k === 'p') { P.ch = m.ch; P.score = m.score; P.si = m.si; P.done = m.done; P.seen = performance.now() / 1000; } else inbox.current.push(m);
    });
    const iv = setInterval(() => setPeerOn(performance.now() / 1000 - peer.current.seen < 3), 500);
    return () => { clearInterval(iv); nt.room?.close(); nt.room = null; nt.online = false; setPeerOn(false); };
  }, [mode]);
  if (import.meta.env.DEV) window.__cd = G;

  const ref = useCanvasScene(({ ctx, w, h }) => {
    const sc = Math.min(w / LW, (h - 92) / LH), ox = (w - LW * sc) / 2, oy = 74 + (h - 92 - LH * sc) / 2;
    const toL = (x, y) => [(x - ox) / sc, (y - oy) / sc];
    const mcv = document.createElement('canvas'); const mctx = mcv.getContext('2d');
    const burst = (g, x, y, n, cols = ['#ffd23f', '#ff6fa3', '#fff', '#5bc0ff'], sp0 = 180) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = 40 + Math.random() * sp0; g.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, age: 0, life: 0.5 + Math.random() * 0.7, s: 3 + Math.random() * 5, col: cols[i % cols.length], rot: Math.random() * TAU, heart: Math.random() < 0.3 }); } };
    const pop = (g, txt2, x, y, col = '#fff') => g.pops.push({ txt: txt2, x, y, age: 0, col });
    const rr = (x, y, bw, bh, r, fill, stroke, lw = 3) => { ctx.beginPath(); ctx.roundRect(x, y, bw, bh, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
    const txt = (s, x, y, size, col = '#fff', stroke = null, weight = 800, align = 'center') => { ctx.font = `${weight} ${size}px system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (stroke) { ctx.lineWidth = size * 0.2; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); } ctx.fillStyle = col; ctx.fillText(s, x, y); };
    const btn = (label, x, y, bw, bh, col, on = true) => { ctx.save(); ctx.globalAlpha = on ? 1 : 0.45; rr(x - bw / 2, y - bh / 2 + 4, bw, bh, bh / 2, 'rgba(0,0,0,.25)'); rr(x - bw / 2, y - bh / 2, bw, bh, bh / 2, col); rr(x - bw / 2 + 8, y - bh / 2 + 4, bw - 16, bh * 0.36, bh * 0.18, 'rgba(255,255,255,.28)'); txt(label, x, y + 1, 20, '#fff', 'rgba(0,0,0,.25)'); ctx.restore(); };

    const background = (t) => {
      const wg = ctx.createLinearGradient(0, 0, 0, h * 0.42); wg.addColorStop(0, '#ffe1c8'); wg.addColorStop(1, '#ffd0b0'); ctx.fillStyle = wg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(224,64,90,.10)'; for (let y = 10; y < h * 0.4; y += 34) for (let x = ((y / 34) % 2) * 17; x < w; x += 34) { ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); }
      const cy = oy + 110 * sc, cg = ctx.createLinearGradient(0, cy, 0, h); cg.addColorStop(0, '#e8b77a'); cg.addColorStop(0.15, '#d9a062'); cg.addColorStop(1, '#b97a40'); ctx.fillStyle = cg; ctx.fillRect(0, cy, w, h - cy);
      ctx.fillStyle = '#f5d09a'; ctx.fillRect(0, cy, w, 8 * sc); ctx.strokeStyle = 'rgba(90,45,15,.12)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(0, cy + 30 * sc + i * 55 * sc); ctx.bezierCurveTo(w * 0.3, cy + 20 * sc + i * 55 * sc, w * 0.6, cy + 46 * sc + i * 55 * sc, w, cy + 30 * sc + i * 55 * sc); ctx.stroke(); }
      ctx.strokeStyle = '#2f7d5b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(w / 2, 40, w, 6); ctx.stroke();
      for (let i = 0; i < 10; i++) { const x = (i + 0.5) * (w / 10), y = 6 + Math.sin((i + 0.5) / 10 * Math.PI) * 17 + 6; const a = 0.6 + 0.4 * Math.sin(t * 2 + i); ctx.fillStyle = `rgba(255,240,170,${0.25 * a})`; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill(); ctx.fillStyle = ['#ffd34e', '#ff6f8f', '#6fd0ff', '#ffb347'][i % 4]; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
    };
    const mat = () => {
      ctx.save(); ctx.fillStyle = 'rgba(70,30,10,.28)'; ctx.beginPath(); ctx.roundRect(12, 128, 376, 512, 30); ctx.fill();
      ctx.beginPath(); ctx.roundRect(8, 120, 384, 508, 30); ctx.clip(); ctx.fillStyle = '#fff6ea'; ctx.fillRect(0, 110, 400, 540);
      ctx.fillStyle = 'rgba(224,64,90,.13)'; for (let x = 8; x < 392; x += 40) ctx.fillRect(x, 110, 20, 540); for (let y = 120; y < 630; y += 40) ctx.fillRect(0, y, 400, 20);
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, 120, 400, 60); ctx.restore();
      ctx.save(); ctx.strokeStyle = '#e0405a'; ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.roundRect(16, 128, 368, 492, 24); ctx.stroke(); ctx.restore();
    };
    const finish = (t) => {
      const vg = ctx.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * 0.35, w / 2, h * 0.5, Math.max(w, h) * 0.75); vg.addColorStop(0, 'rgba(80,20,0,0)'); vg.addColorStop(1, 'rgba(80,20,0,.26)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) { const px = ((i * 97 + t * (6 + (i % 5) * 2)) % (w + 40)) - 20, py = h - (((i * 131) + t * (10 + (i % 4) * 4)) % (h + 40)) + 20; ctx.fillStyle = `rgba(255,248,225,${0.18 + 0.12 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(px, py, 1.6 + (i % 3), 0, TAU); ctx.fill(); }
    };
    // our real characters (same as skating), in chef whites. who: 0 = Anjali, 1 = Satwik.
    const CHEF = [{ main: '#ffffff', shade: '#e3d8c6', legs: '#39405f', pattern: 'buttons', trim: '#e0709a', hat: 'chef', scarf: '#e0709a' }, { main: '#ffffff', shade: '#e3d8c6', legs: '#3a3438', pattern: 'buttons', trim: '#2f56b8', hat: 'chef', scarf: '#2f56b8' }];
    const chef = (x, y, mood, t, who = 0, k = 1, clipY = 100) => {
      ctx.save(); ctx.beginPath(); ctx.rect(x - 200 * k * 0.3 - 20, 2, 400 * k * 0.3 + 40, clipY); ctx.clip();
      standing(ctx, who ? 'him' : 'her', x, y + 390 * 0.3 * k + Math.sin(t * 3 + who) * 1.5, 0.3 * k, t, { happy: mood === 'happy' || mood === 'wow', arms: true, outfit: CHEF[who] });
      ctx.restore();
      if (mood === 'angry') { ctx.save(); ctx.fillStyle = '#ff5d5d'; const pu = 1 + 0.2 * Math.sin(t * 14); ctx.translate(x + 24 * k, y - 20 * k); ctx.scale(pu, pu); ctx.fillRect(-1.5, -6, 3, 12); ctx.fillRect(-6, -1.5, 12, 3); ctx.restore(); }
    };
    const LINES = [['Too slow!', 'Not like that!', 'My cookies!', 'Hmph!', 'Watch the flour!', 'Mine is prettier'], ['I’m winning!', 'Stop copying!', 'That was mine!', 'Hey!', 'Careful, eggs!', 'Nope, mine']];
    const bubble = (x, y, text, flip) => { ctx.font = '800 11px system-ui'; const tw = ctx.measureText(text).width + 14; ctx.save(); ctx.translate(x, y); rr(0, 0, tw, 20, 10, 'rgba(255,255,255,.95)', '#c9985a', 2); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); const tx = flip ? tw - 18 : 10; ctx.moveTo(tx, 19); ctx.lineTo(tx + (flip ? 6 : -4), 28); ctx.lineTo(tx + 8, 19); ctx.fill(); txt(text, tw / 2, 10.5, 11, '#7a3b1e', null, 800); ctx.restore(); return tw; };
    // the partner is the chef solo. Together, both squabble in the corner.
    const chefs = (g, t, big) => {
      const together = net.current.online, mine = g.ch || 0;
      if (!together) { if (big) chef(200, 64, g.chef.mood, t, 1 - mine, 1.5, 150); else chef(44, 58, g.chef.mood, t, 1 - mine, 1, 100); return; }
      const turn = Math.floor(t / 2.4) % 2, ph2 = (t % 2.4) / 2.4; const who = [0, 1];
      if (big) { who.forEach((wk, i) => chef(130 + i * 140, 64, g.chef.mood === 'wow' ? 'wow' : turn === wk ? 'angry' : g.chef.mood, t, wk, 1.4, 150)); return; }
      who.forEach((wk, i) => chef(22 + i * 42, 62, turn === wk ? 'angry' : g.chef.mood === 'sad' ? 'sad' : 'happy', t, wk, 0.7, 100));
      const li = Math.floor(t / 4.8) % 6, line = LINES[turn][li]; ctx.save(); ctx.globalAlpha = ph2 > 0.9 ? 1 - (ph2 - 0.9) * 10 : 1; bubble(turn === 0 ? 6 : 40, 118, line, turn === 1); ctx.restore();
    };
    const bowlBack = (cx, cy, rx, ry) => { ctx.fillStyle = '#245a6e'; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 6, ry + 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#1b4656'; ctx.beginPath(); ctx.ellipse(cx, cy + 3, rx - 4, ry - 2, 0, 0, TAU); ctx.fill(); };
    const bowlFront = (cx, cy, rx, ry, depth) => {
      const g2 = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g2.addColorStop(0, '#8fc3d4'); g2.addColorStop(0.5, '#5fa0b6'); g2.addColorStop(1, '#3b7a92');
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(cx, cy + depth + 8, rx * 0.85, ry * 0.55, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(cx - rx - 6, cy); ctx.bezierCurveTo(cx - rx - 2, cy + depth * 1.15, cx + rx + 2, cy + depth * 1.15, cx + rx + 6, cy); ctx.bezierCurveTo(cx + rx, cy + ry + 6, cx - rx, cy + ry + 6, cx - rx - 6, cy); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - rx + 16, cy + ry + 14); ctx.quadraticCurveTo(cx - rx + 24, cy + depth - 8, cx - rx + 70, cy + depth + 4); ctx.stroke();
      ctx.strokeStyle = '#d7eef5'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 6, ry + 5, 0, 0.02 * Math.PI, 0.98 * Math.PI); ctx.stroke();
    };
    const drawCookie = (c, r, opt = {}) => {
      const s = opt.age != null && opt.age < 1 ? 1 + Math.sin(opt.age * Math.PI) * 0.25 : 1;
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot || 0); ctx.scale(s, s);
      shapePath(ctx, c.shape, r); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.save(); ctx.translate(2, 5); ctx.fill(); ctx.restore();
      shapePath(ctx, c.shape, r); ctx.fillStyle = opt.raw ? '#f3e0b4' : bakeCol(c.bake ?? 0.5); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,45,15,.5)'; ctx.stroke();
      ctx.save(); shapePath(ctx, c.shape, r); ctx.clip(); const hl = ctx.createLinearGradient(-r, -r, r, r); hl.addColorStop(0, 'rgba(255,255,255,.3)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(60,25,5,.22)'); ctx.fillStyle = hl; ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6); ctx.restore();
      if (!opt.raw) { [[-0.4, -0.2, 1], [0.3, 0.1, 0], [-0.1, 0.4, 1], [0.35, -0.4, 0], [0, -0.1, 1]].forEach(([dx, dy, ch2]) => { ctx.fillStyle = ch2 ? 'rgba(70,30,10,.7)' : 'rgba(90,45,15,.22)'; ctx.beginPath(); ctx.arc(dx * r, dy * r, r * (ch2 ? 0.075 : 0.05), 0, TAU); ctx.fill(); }); }
      if (c.strokes?.length) {
        ctx.save(); shapePath(ctx, c.shape, r * 0.97); ctx.clip(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        c.strokes.forEach((st) => { ctx.beginPath(); st.pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 26; ctx.save(); ctx.translate(1, 2.4); ctx.stroke(); ctx.restore(); ctx.strokeStyle = st.col; ctx.lineWidth = 24; ctx.stroke(); if (st.pts.length === 1) { ctx.beginPath(); ctx.arc(st.pts[0][0], st.pts[0][1], 12, 0, TAU); ctx.fillStyle = st.col; ctx.fill(); } });
        ctx.restore();
      }
      if (c.strokes?.length) { ctx.save(); shapePath(ctx, c.shape, r * 0.97); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; c.strokes.forEach((st) => { if (st.pts.length > 1) { ctx.beginPath(); st.pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x - 5, y - 6)); ctx.stroke(); } }); ctx.restore(); }
      (c.spr || []).forEach(([x, y, col, a]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-4, -1.5, 8, 3, 1.5); ctx.fill(); ctx.restore(); });
      ctx.restore();
    };
    const timerBar = (frac) => { rr(24, 104, 352, 9, 5, 'rgba(0,0,0,.22)'); rr(24, 104, Math.max(6, 352 * frac), 9, 5, frac > 0.3 ? '#ffd34e' : '#ff5d5d'); };
    const egg = (x, y, s = 1, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(3, 20, 13, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f6e9d2'; ctx.strokeStyle = '#c9a874'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 15, 20, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-5, -7, 3.5, 6.5, 0.3, 0, TAU); ctx.fill(); ctx.restore(); };
    const BX = 200, BY = 470, BRX = 132, BRY = 36;

    const E = {
      egg: {
        init: (g) => { g.s = { n: 0, miss: 0, e: { x: 200, y: 190, held: false, hx: 200, hy: 190 }, cd: 0, yolks: [], shells: [] }; },
        upd(g, dt) {
          const s = g.s, e = s.e; s.cd -= dt;
          s.shells = s.shells.filter((q) => { q.t += dt; q.vy += 520 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; return q.t < 0.9; });
          if (s.cd > 0) return;
          if (e.held) { e.x += (g.ptr.x - e.x) * Math.min(1, dt * 22); e.y += (g.ptr.y - 24 - e.y) * Math.min(1, dt * 22); } else { e.x += (e.hx - e.x) * Math.min(1, dt * 9); e.y += (e.hy - e.y) * Math.min(1, dt * 9); }
        },
        draw(g, t) {
          const s = g.s; bowlBack(BX, BY, BRX, BRY);
          s.yolks.forEach((y, i) => { const a = clamp((t - y.t) / 0.35, 0, 1); ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.ellipse(BX - 56 + i * 56, BY + 6, 30 * a, 12 * a, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffb81c'; ctx.beginPath(); ctx.arc(BX - 56 + i * 56, BY + 3 - (1 - a) * 20, 11 * a, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(BX - 60 + i * 56, BY, 3, 0, TAU); ctx.fill(); });
          bowlFront(BX, BY, BRX, BRY, 96);
          rr(24, 150, 92, 38, 12, 'rgba(255,255,255,.35)'); for (let i = 0; i < 3 - s.n - (s.cd > 0 ? 0 : 1); i++) egg(48 + i * 26, 168, 0.55);
          if (s.cd <= 0 && s.n < 3) { const e = s.e; egg(e.x, e.y + (e.held ? 0 : Math.sin(t * 3) * 3), e.held ? 1.3 : 1.15, e.held ? Math.sin(t * 12) * 0.15 : Math.sin(t * 2) * 0.05); if (!e.held && s.n === 0) txt('drag me!', e.x, e.y - 40, 16, '#fff', '#7a3b1e'); }
          s.shells.forEach((q) => { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.globalAlpha = 1 - q.t; ctx.fillStyle = '#f6e9d2'; ctx.strokeStyle = '#c9a874'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(0, -12, 10, 0); ctx.quadraticCurveTo(0, 6, -10, 0); ctx.fill(); ctx.stroke(); ctx.restore(); });
          txt(`${s.n} / 3`, 340, 170, 22, '#fff', '#7a3b1e');
        },
        down(g, x, y) { const s = g.s, e = s.e; if (s.cd > 0 || s.n >= 3) return; if (Math.hypot(e.x - x, e.y - y) < 60) { e.held = true; sfx.pop(); } },
        up(g) {
          const s = g.s, e = s.e; if (!e.held) return; e.held = false;
          e.x = g.ptr.x; e.y = g.ptr.y - 24; if (e.y > 330 && Math.abs(e.x - BX) < BRX - 10) { s.n += 1; s.cd = 0.9; sfx.crack(); for (let i = 0; i < 2; i++) s.shells.push({ x: e.x, y: e.y, vx: (i ? 1 : -1) * rnd(50, 100), vy: rnd(-180, -90), r: 0, vr: (i ? 1 : -1) * rnd(3, 8), t: 0 }); s.yolks.push({ t: g.t }); burst(g, e.x, BY, 16, ['#ffb81c', '#fff8e6', '#fff']); pop(g, ['Crack!', 'Nice!', 'Eggcellent!'][s.n - 1], e.x, 330); e.x = e.hx; e.y = e.hy; }
          else { s.miss += 1; sfx.no(); pop(g, 'Into the bowl!', e.x, e.y - 30, '#ffb4b4'); g.chef.mood = 'sad'; g.chef.t = 1; }
        },
        done: (g) => g.s.n >= 3 && g.s.cd < 0.1,
        score: (g) => clamp((g.s.n / 3) * (1 - g.s.miss * 0.18), 0, 1),
      },
      pour: {
        init: (g) => { g.s = { r: 0, fill: 0, tgt: [0.62, 0.48], res: [], pouring: false, tilt: 0, wait: 0 }; },
        upd(g, dt) {
          const s = g.s; s.wait -= dt; s.pouring = g.ptr.down && s.wait <= 0 && s.r < 2; s.tilt += ((s.pouring ? 1 : 0) - s.tilt) * Math.min(1, dt * 8);
          if (s.pouring) { s.fill = Math.min(1.15, s.fill + 0.22 * dt); for (let i = 0; i < 3; i++) g.fx.push({ x: 268 + rnd(-3, 3), y: 260, vx: rnd(-14, 6) - 30, vy: rnd(60, 130), age: 0, life: 0.3, s: rnd(2, 3.6), col: s.r ? '#fff' : '#fffaf0', rot: 0 }); if (Math.floor(s.fill * 30) !== s.lf) { s.lf = Math.floor(s.fill * 30); sfx.tick(); } }
        },
        draw(g) {
          const s = g.s, rI = Math.min(1, s.r); bowlBack(BX, BY, BRX, BRY);
          if (s.r >= 1 || rI === 1) { ctx.fillStyle = '#fff6e2'; ctx.beginPath(); ctx.ellipse(BX, BY + 16, 90, 18, 0, 0, TAU); ctx.fill(); }
          ctx.fillStyle = rI ? '#ffffff' : '#fff6e2'; ctx.beginPath(); ctx.ellipse(BX, BY + 10 - (s.fill * 6), 100 * Math.min(1, 0.25 + s.fill), 6 + 22 * Math.min(1, s.fill), 0, 0, TAU); ctx.fill();
          bowlFront(BX, BY, BRX, BRY, 96);
          const ly = BY + 34 - s.tgt[rI] * 56 + 0;
          ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#ffd34e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(BX - BRX + 6, ly + 26); ctx.lineTo(BX + BRX - 6, ly + 26); ctx.stroke(); ctx.restore(); txt('fill to here', BX, ly + 44, 13, '#ffe08a', '#5a2a10');
          ctx.save(); ctx.translate(300, 200); ctx.rotate(-s.tilt * 1.25); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(6, 80, 46, 8, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = rI ? '#dff0ff' : '#f6ecd9'; ctx.strokeStyle = rI ? '#8fb6d8' : '#c9b48a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-40, -20, 80, 96, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = rI ? '#8fb6d8' : '#dcc9a2'; ctx.fillRect(-38, -20, 76, 16);
          ctx.fillStyle = rI ? '#ff7fa8' : '#c9354c'; ctx.beginPath(); ctx.roundRect(-26, 12, 52, 34, 8); ctx.fill(); txt(rI ? 'SUGAR' : 'FLOUR', 0, 29, 13, '#fff'); ctx.restore();
          txt(rI ? 'SUGAR' : 'FLOUR', 130, 150, 22, '#fff', '#7a3b1e'); s.res.forEach((q, i) => txt(['Flour', 'Sugar'][i] + (q > 0.85 ? ' ★★★' : q > 0.55 ? ' ★★' : ' ★'), 70, 190 + i * 24, 14, '#fff', '#7a3b1e'));
          if (s.fill < 0.02 && !g.ptr.down) txt('hold to pour', 150, 240, 18, '#fff', '#7a3b1e');
        },
        down() {},
        up(g) {
          const s = g.s; if (s.fill < 0.08 || s.wait > 0 || s.r >= 2) return; const tg = s.tgt[s.r], q = s.fill > 1.05 ? 0.05 : clamp(1 - Math.abs(s.fill - tg) / 0.42, 0.1, 1); s.res.push(q); sfx.ding(); burst(g, 200, 440, 10, ['#fff', '#fff6e2']); pop(g, q > 0.85 ? 'PERFECT!' : q > 0.55 ? 'Good!' : 'Hmm…', 200, 330, q > 0.55 ? '#ffd23f' : '#ffb4b4'); s.r += 1; s.fill = 0; s.wait = 0.7;
        },
        done: (g) => g.s.r >= 2,
        score: (g) => (g.s.res.length ? g.s.res.reduce((a, b) => a + b, 0) / 2 : 0),
      },
      stir: {
        init: (g) => { g.s = { prog: 0, sp: 0, ang: null, swirl: 0, sx: 200, sy: 470, band: false }; },
        upd(g, dt) {
          const s = g.s, p = g.ptr;
          if (p.down) { const tx = clamp(p.x, BX - 90, BX + 90), ty = clamp(p.y, BY - 22, BY + 26); s.sx += (tx - s.sx) * Math.min(1, dt * 18); s.sy += (ty - s.sy) * Math.min(1, dt * 18); const a = Math.atan2((s.sy - BY) * 2.6, s.sx - BX); if (s.ang != null) { let da = a - s.ang; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; const v = Math.abs(da) / Math.max(dt, 0.001); s.sp += (v - s.sp) * 0.15; s.swirl += da; } s.ang = a; } else { s.sp *= 0.93; s.ang = null; }
          s.band = s.sp > 2.2 && s.sp < 9; if (s.band) { s.prog = Math.min(1, s.prog + dt / 8); if (Math.random() < dt * 12) sfx.swish(s.sp); if (Math.random() < dt * 8) g.fx.push({ x: s.sx + rnd(-10, 10), y: s.sy, vx: rnd(-40, 40), vy: rnd(-90, -30), age: 0, life: 0.5, s: rnd(3, 5), col: '#fff3cf', rot: 0 }); }
        },
        draw(g) {
          const s = g.s; bowlBack(BX, BY, BRX, BRY);
          ctx.fillStyle = mix('#f7e4a8', '#e6c26e', s.prog); ctx.beginPath(); ctx.ellipse(BX, BY + 6, 112, 27, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(BX, BY + 6, 30 + i * 30, 7 + i * 7, 0, s.swirl + i * 2, s.swirl + i * 2 + 2.4); ctx.stroke(); }
          ctx.strokeStyle = '#c9985a'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(s.sx, s.sy); ctx.lineTo(s.sx + 40 + (s.sx - BX) * 0.3, 190); ctx.stroke(); ctx.fillStyle = '#b07c42'; ctx.beginPath(); ctx.ellipse(s.sx, s.sy, 18, 10, 0, 0, TAU); ctx.fill();
          bowlFront(BX, BY, BRX, BRY, 96);
          rr(336, 150, 20, 260, 10, 'rgba(0,0,0,.3)'); ctx.fillStyle = 'rgba(126,224,138,.9)'; ctx.fillRect(338, 410 - 260 * 0.8, 16, 260 * 0.54); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9354c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(346, 410 - clamp(s.sp / 10, 0, 1) * 260, 9, 0, TAU); ctx.fill(); ctx.stroke();
          rr(24, 150, 14, 260, 7, 'rgba(0,0,0,.25)'); rr(25, 410 - 258 * s.prog, 12, Math.max(6, 258 * s.prog), 6, '#ffd34e'); txt(!g.ptr.down ? 'circle the spoon!' : s.sp < 2.6 ? 'faster!' : s.sp > 8 ? 'slow down!' : 'YES!', 200, 175, 20, '#fff', '#7a3b1e');
        },
        down() {}, up() {}, done: (g) => g.s.prog >= 1, score: (g) => g.s.prog,
      },
      knead: {
        init: (g) => { g.s = { n: 0, dir: 0, x0: null, sq: 0 }; },
        upd(g, dt) { g.s.sq = Math.max(0, g.s.sq - dt * 4); },
        draw(g, t) {
          const s = g.s; ctx.save(); ctx.translate(200, 330);
          ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(0, 6, 160, 110, 0, 0, TAU); ctx.fill();
          const q = Math.sin(s.sq * Math.PI * 0.5); ctx.scale(1 + 0.32 * q, 1 - 0.26 * q); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(6, 16, 100, 62, 0, 0, TAU); ctx.fill();
          const dg = ctx.createRadialGradient(-30, -30, 10, 0, 0, 110); dg.addColorStop(0, '#fbeac1'); dg.addColorStop(1, '#dcb678'); ctx.fillStyle = dg; ctx.strokeStyle = '#c49a5c'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, k2 = 1 + 0.04 * Math.sin(a * 3 + t * 2); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 98 * k2, Math.sin(a) * 62 * k2); } ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(-80 + ((i * 53) % 160), -40 + ((i * 37) % 80), 1.5 + (i % 3) * 0.6, 0, TAU); ctx.fill(); }
          ctx.strokeStyle = 'rgba(160,110,50,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-50, -5); ctx.quadraticCurveTo(0, 15, 50, -8); ctx.stroke(); ctx.restore();
          if (g.ptr.down) { ctx.fillStyle = '#ffd9b8'; ctx.strokeStyle = '#d9a982'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(g.ptr.x - 34, g.ptr.y - 20, 68, 40, 20); ctx.fill(); ctx.stroke(); }
          rr(60, 440, 280, 20, 10, 'rgba(0,0,0,.25)'); rr(62, 442, Math.max(8, 276 * clamp(s.n / 12, 0, 1)), 16, 8, '#ffd34e'); txt(`${s.n} / 12`, 200, 484, 20, '#fff', '#7a3b1e'); if (s.n === 0) txt('← swipe →', 200, 200, 26, '#fff', '#7a3b1e');
        },
        down(g, x) { g.s.x0 = x; },
        move(g, x) { const s = g.s; if (s.x0 == null) return; const dx = x - s.x0; if (Math.abs(dx) > 70) { const d = Math.sign(dx); if (d !== s.dir) { s.dir = d; s.n += 1; s.sq = 1; sfx.thump(); burst(g, 200 + d * 80, 330, 6, ['#fff', '#fff6e2'], 90); if (s.n % 4 === 0) pop(g, ['Nice!', 'Yes!', 'Go go!', 'Wow!'][(s.n / 4 - 1) % 4], 200, 250); } s.x0 = x; } },
        up(g) { g.s.x0 = null; }, done: (g) => g.s.n >= 12, score: (g) => clamp(g.s.n / 12, 0, 1),
      },
      roll: {
        init: (g) => { g.s = { prog: 0, py: 330 }; },
        upd(g, dt) { const s = g.s; if (g.ptr.down) { const ny = clamp(g.ptr.y, 220, 440); const d = Math.abs(ny - s.py); s.py += (ny - s.py) * Math.min(1, dt * 14); s.prog = Math.min(1, s.prog + d / 1000); if (d > 3 && Math.random() < 0.4) sfx.swish(d); if (d > 5 && Math.random() < 0.3) g.fx.push({ x: rnd(90, 310), y: s.py, vx: rnd(-30, 30), vy: rnd(-60, -10), age: 0, life: 0.4, s: 3, col: '#fff', rot: 0 }); } },
        draw(g) {
          const s = g.s, k = s.prog, rx = lerp(60, 160, k), ry = lerp(46, 112, k);
          ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.roundRect(24, 130, 352, 330, 26); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(206, 340, rx, ry, 0, 0, TAU); ctx.fill();
          const dg = ctx.createRadialGradient(170, 300, 10, 200, 330, rx); dg.addColorStop(0, '#fbeac1'); dg.addColorStop(1, '#dcb678'); ctx.fillStyle = dg; ctx.strokeStyle = '#c49a5c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(200, 330, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(66, s.py + 16, 270, 10);
          ctx.fillStyle = '#b9854a'; ctx.strokeStyle = '#8a5c2c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(70, s.py - 20, 260, 38, 19); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e6bb7c'; ctx.beginPath(); ctx.roundRect(78, s.py - 15, 244, 10, 5); ctx.fill();
          ctx.fillStyle = '#8a5c2c'; ctx.beginPath(); ctx.roundRect(36, s.py - 10, 40, 18, 9); ctx.roundRect(324, s.py - 10, 40, 18, 9); ctx.fill();
          rr(60, 490, 280, 16, 8, 'rgba(0,0,0,.25)'); rr(62, 492, Math.max(8, 276 * k), 12, 6, '#ffd34e'); if (k < 0.05 && !g.ptr.down) txt('roll up and down!', 200, 180, 22, '#fff', '#7a3b1e');
        },
        down() {}, up() {}, done: (g) => g.s.prog >= 1, score: (g) => g.s.prog,
      },
      cut: {
        init: (g) => { g.cookies = []; g.s = { tool: 0, finish: false }; },
        upd() {},
        draw(g, t) {
          rr(24, 126, 352, 318, 30, '#dca66a'); rr(24, 126, 352, 16, 8, '#f0c58c');
          const dg = ctx.createLinearGradient(0, 140, 0, 440); dg.addColorStop(0, '#fbeac1'); dg.addColorStop(1, '#ead094'); rr(40, 146, 320, 280, 24, dg, '#c49a5c');
          g.cookies.forEach((c) => { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); shapePath(ctx, c.shape, 27); ctx.fillStyle = 'rgba(120,80,30,.28)'; ctx.fill(); ctx.restore(); });
          g.cookies.forEach((c) => drawCookie({ ...c, y: c.y - 3 - 3 * (1 - clamp((t - c.born) / 0.3, 0, 1)) }, 26, { raw: true, age: clamp((t - c.born) / 0.4, 0, 1) }));
          if (g.ptr.down || g.cookies.length === 0) { const px = g.ptr.down ? g.ptr.x : 200, py = g.ptr.down ? g.ptr.y : 290; ctx.save(); ctx.translate(px, py - 6); shapePath(ctx, SHAPES[g.s.tool], 27); ctx.strokeStyle = '#7b8794'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = '#eef3f8'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
          SHAPES.forEach((sh, i) => { const x = 62 + i * 92, y = 510, on = g.s.tool === i; rr(x - 40, y - 42, 80, 84, 16, on ? '#fff' : 'rgba(255,255,255,.55)', on ? '#c9354c' : '#c9985a'); ctx.save(); ctx.translate(x, y); shapePath(ctx, sh, 22); ctx.strokeStyle = '#7b8794'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = '#eef3f8'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); });
          txt(`${g.cookies.length} cookies`, 200, 456, 20, '#fff', '#7a3b1e'); btn('DONE', 200, 590, 150, 46, '#3f9b62', g.cookies.length > 0);
        },
        down(g, x, y) {
          if (y > 460 && y < 555) { const i = Math.round((x - 62) / 92); if (i >= 0 && i < 4 && Math.abs(x - (62 + i * 92)) < 42) { g.s.tool = i; sfx.pop(); } return; }
          if (y > 565 && Math.abs(x - 200) < 80) { if (g.cookies.length > 0) g.s.finish = true; return; }
          if (x < 67 || x > 333 || y < 173 || y > 399) return;
          if (g.cookies.length >= 16) return; if (g.cookies.some((c) => Math.hypot(c.x - x, c.y - y) < 52)) { sfx.no(); pop(g, 'Too close!', x, y - 30, '#ffb4b4'); return; }
          g.cookies.push({ x, y, shape: SHAPES[g.s.tool], rot: rnd(-0.3, 0.3), born: g.t, strokes: [], spr: [] }); sfx.thump(); sfx.pop(); burst(g, x, y, 8, ['#fff', '#f6e2b6'], 90);
          if (g.cookies.length === 6) pop(g, 'Keep going!', 200, 250); if (g.cookies.length === 10) pop(g, 'So many!', 200, 250, '#ffd23f');
        },
        up() {}, done: (g) => g.s.finish, score: (g) => clamp(g.cookies.length / 10, 0, 1),
      },
      bake: {
        init: (g) => { g.cookies.forEach((c) => { c.bake = 0; }); g.s = { t: -0.9, res: null, zone: [4.6, 6.8], bt: 0 }; },
        upd(g, dt) { const s = g.s; if (!s.res) { s.t += dt * (s.t < 0 ? 1 : 0.6); if (s.t > 0) g.cookies.forEach((c) => { c.bake = clamp(s.t / 10, 0, 1); }); if (s.t > 0 && Math.floor(s.t) !== s.lt) { s.lt = Math.floor(s.t); sfx.tick(); } if (s.t >= 10.5) { s.res = 0.1; s.over = true; sfx.no(); } } else s.bt += dt; },
        draw(g, t) {
          const s = g.s, open = clamp((s.t + 0.9) / 0.6, 0, 1);
          rr(34, 124, 332, 330, 26, '#cfd4db', '#6b7480'); [0, 1, 2].forEach((i) => { ctx.fillStyle = '#4b525c'; ctx.beginPath(); ctx.arc(100 + i * 100, 146, 11, 0, TAU); ctx.fill(); });
          rr(62, 170, 276, 250, 16, '#21140e', '#4b525c', 5); const gl = ctx.createRadialGradient(200, 300, 10, 200, 300, 180); gl.addColorStop(0, 'rgba(255,179,71,.95)'); gl.addColorStop(1, 'rgba(255,110,40,.18)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.roundRect(70, 178, 260, 234, 12); ctx.fill();
          ctx.fillStyle = '#2c3138'; ctx.fillRect(74, 370, 252, 6);
          ctx.save(); ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 7); ctx.fillStyle = '#ffd089'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(110 + i * 45, 405 + Math.sin(t * 5 + i) * 2, 16, 5, 0, 0, TAU); ctx.fill(); } ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.moveTo(74, 180); ctx.lineTo(170, 180); ctx.lineTo(110, 410); ctx.lineTo(74, 410); ctx.fill();
          const n = Math.min(g.cookies.length, 8); g.cookies.slice(0, n).forEach((c, i) => { const x = 110 + (i % 4) * 60, y = 300 + Math.floor(i / 4) * 56, sz = 20 + (s.t > 0 ? s.t * 0.7 : 0); drawCookie({ ...c, x, y: y + (1 - open) * 120, rot: 0, strokes: [], spr: [] }, sz * 0.78); });
          if (g.cookies.length > 8) txt(`+${g.cookies.length - 8}`, 300, 200, 18, '#fff');
          const zone = s.zone; rr(40, 470, 320, 24, 12, 'rgba(0,0,0,.35)'); rr(40 + (zone[0] / 10) * 320, 467, ((zone[1] - zone[0]) / 10) * 320, 30, 8, '#ffd34e'); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9354c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(40 + clamp(s.t, 0, 10) / 10 * 320, 482, 14, 0, TAU); ctx.fill(); ctx.stroke(); txt('GOLDEN', 40 + ((zone[0] + zone[1]) / 2 / 10) * 320, 516, 14, '#ffe08a', '#5a2a10');
          if (!s.res) btn('TAKE OUT!', 200, 572, 230, 56, '#e0405a', s.t > 0.3); else txt(s.res > 0.9 ? 'GOLDEN! ★★★' : s.over ? 'BURNT!' : s.res > 0.55 ? 'Nice!' : 'Hmm…', 200, 572, 28, '#fff', '#7a3b1e');
          if (s.t > 7.5 && !s.res && Math.floor(t * 5) % 2) txt('!!', 200, 130, 22, '#ff5d5d');
        },
        down(g) { const s = g.s; if (s.res || s.t < 0.3) return; const z = s.zone; s.res = s.t >= z[0] && s.t <= z[1] ? 1 : clamp(1 - Math.min(Math.abs(s.t - z[0]), Math.abs(s.t - z[1])) / 3.4, 0.12, 0.85); sfx.ding(); if (s.res > 0.9) burst(g, 200, 300, 24, ['#ffd23f', '#fff']); else sfx.no(); },
        up() {}, done: (g) => g.s.res != null && g.s.bt > 0.9, score: (g) => g.s.res ?? 0.1,
      },
      ice: {
        init: (g) => {
          while (g.cookies.length < 4) g.cookies.push({ x: 0, y: 0, shape: 'round', rot: 0, born: 0, strokes: [], spr: [], bake: 0.5 });
          g.cookies = g.cookies.slice(0, 4); const pos = [[118, 230], [282, 230], [118, 392], [282, 392]];
          g.cookies.forEach((c, i) => {
            c.x = pos[i][0]; c.y = pos[i][1]; c.rot = 0; c.strokes = []; c.spr = []; c.bake = c.bake || 0.5;
            mcv.width = 300; mcv.height = 300; mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.translate(150, 150); const cells = [];
            for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) { const px = -66 + a * 11 + 5.5, py = -66 + b * 11 + 5.5; shapePath(mctx, c.shape, 58); mctx.save(); mctx.setTransform(1, 0, 0, 1, 0, 0); const inside = mctx.isPointInPath(150 + px, 150 + py); mctx.restore(); if (inside) cells.push([px, py]); }
            c.cells = cells; c.cov = new Set();
          });
          g.s = { ink: 0, tool: 'ice', cur: null, spN: 0, finish: false };
        },
        upd() {},
        draw(g) {
          ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(200, 312, 190, 200, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#cfc4ae'; ctx.lineWidth = 4; ctx.stroke();
          g.cookies.forEach((c) => drawCookie(c, 58));
          ICING.forEach((col, i) => { const x = 50 + i * 75, y = 520, on = g.s.tool === 'ice' && g.s.ink === i; rr(x - 32, y - 32, 64, 64, 14, on ? '#fff' : 'rgba(255,255,255,.55)', on ? '#c9354c' : '#c9985a'); ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 19, 0, TAU); ctx.fill(); ctx.stroke(); });
          { const x = 350, y = 520, on = g.s.tool === 'spr'; rr(x - 32, y - 32, 64, 64, 14, on ? '#fff' : 'rgba(255,255,255,.55)', on ? '#c9354c' : '#c9985a'); SPR.forEach((col, i) => { ctx.save(); ctx.translate(x - 14 + (i % 3) * 14, y - 10 + Math.floor(i / 3) * 18); ctx.rotate(i); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-6, -2, 12, 4, 2); ctx.fill(); ctx.restore(); }); }
          const cov = g.cookies.reduce((a, c) => a + c.cov.size / Math.max(1, c.cells.length), 0) / g.cookies.length; txt(`${Math.round(clamp(cov / 0.8, 0, 1) * 100)}% iced`, 200, 128, 16, '#fff', '#7a3b1e'); btn('DONE', 200, 596, 150, 44, '#3f9b62');
        },
        down(g, x, y) {
          if (y > 478 && y < 562) { const i = Math.round((x - 50) / 75); if (i >= 0 && i < 4 && Math.abs(x - (50 + i * 75)) < 34) { g.s.tool = 'ice'; g.s.ink = i; sfx.pop(); return; } if (Math.abs(x - 350) < 34) { g.s.tool = 'spr'; sfx.pop(); return; } }
          if (y > 572 && Math.abs(x - 200) < 80) { g.s.finish = true; return; }
          E.ice.paint(g, x, y, true);
        },
        move(g, x, y) { E.ice.paint(g, x, y, false); },
        paint(g, x, y, first) {
          const c = g.cookies.find((q) => Math.hypot(q.x - x, q.y - y) < 64); if (!c) { g.s.cur = null; return; }
          const lx = x - c.x, ly = y - c.y;
          if (g.s.tool === 'ice') { if (first || !g.s.cur || g.s.cur.c !== c) { const st = { col: ICING[g.s.ink], pts: [] }; c.strokes.push(st); g.s.cur = { c, st }; } const pts = g.s.cur.st.pts, l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - lx, l[1] - ly) > 3) { const sx = l ? l[0] : lx, sy = l ? l[1] : ly, nst = Math.max(1, Math.ceil(Math.hypot(lx - sx, ly - sy) / 6)); pts.push([lx, ly]); for (let q = 1; q <= nst; q++) { const qx = sx + ((lx - sx) * q) / nst, qy = sy + ((ly - sy) * q) / nst; c.cells.forEach(([px, py], i) => { if (Math.hypot(px - qx, py - qy) < 14) c.cov.add(i); }); } if (pts.length % 5 === 0) { sfx.swish(2); burst(g, x, y, 1, [ICING[g.s.ink]], 30); } } }
          else if (first || !c.lastS || Math.hypot(c.lastS[0] - x, c.lastS[1] - y) > 8) { c.lastS = [x, y]; for (let i = 0; i < 3; i++) { c.spr.push([clamp(lx + rnd(-10, 10), -50, 50), clamp(ly + rnd(-10, 10), -50, 50), SPR[(Math.random() * 5) | 0], rnd(0, 3)]); g.s.spN += 1; } if (c.spr.length > 70) c.spr.splice(0, 9); burst(g, x, y - 12, 3, SPR, 40); if (g.s.spN % 3 === 0) sfx.pop(); }
        },
        up(g) { g.s.cur = null; }, done: (g) => g.s.finish,
        score: (g) => { const cov = g.cookies.reduce((a, c) => a + c.cov.size / Math.max(1, c.cells.length), 0) / g.cookies.length; return clamp(clamp(cov / 0.8, 0, 1) * 0.85 + clamp(g.s.spN / 30, 0, 1) * 0.15, 0, 1); },
      },
    };
    const startStep = (g) => { g.ph = 'intro'; g.pt = 0; g.s = {}; g.chef.mood = 'happy'; E[STEPS[g.si].id].init(g); sfx.go(); };
    const stars = (q) => (q >= 0.85 ? 3 : q >= 0.55 ? 2 : 1);

    return {
      frame(t, dtRaw) {
        const dt = Math.min(dtRaw, 0.05); let g = G.current; const nt = net.current, P = peer.current;
        for (const m of inbox.current.splice(0)) if (m.k === 'go') { G.current = newG(g.ch); g = G.current; P.score = 0; P.si = 0; P.done = false; sfx.go(); sync(); }
        if (nt.online && t - (nt.sp || 0) > 0.1) { nt.sp = t; nt.room?.send({ k: 'p', id: nt.id, ch: g.ch, score: g.total || 0, si: g.si || 0, done: g.st === 'end' }); }
        g.t = t;
        if (g.st === 'play' && !g.inited) { g.inited = true; E[STEPS[g.si].id].init(g); }
        if (g.st === 'play') {
          const st = STEPS[g.si], step = E[st.id]; g.pt += dt; g.chef.t = Math.max(0, g.chef.t - dt); if (g.chef.t <= 0 && g.ph === 'play') g.chef.mood = 'happy';
          if (g.ph === 'intro') { /* waits for a tap */ }
          else if (g.ph === 'play') { step.upd(g, dt, t); if (g.pt >= st.dur || step.done(g)) { const q = clamp(step.score(g), 0, 1); g.last = q; g.scores.push(Math.round(q * 100)); g.total += Math.round(q * 100); g.ph = 'result'; g.pt = 0; g.rk = 0; g.chef.mood = q >= 0.55 ? 'wow' : 'sad'; g.chef.t = 2; g.ptr.down = false; sync(); } }
          else if (g.ph === 'result') { if (g.next && g.pt > 1.2) { g.next = false; if (g.si >= STEPS.length - 1) { g.st = 'end'; g.ph = 'final'; g.pt = 0; sfx.fan(); burst(g, 200, 300, 60); sync(); } else { g.si += 1; startStep(g); sync(); } } else { const k = Math.floor((g.pt - 0.3) / 0.4) + 1; if (k > g.rk && k <= stars(g.last)) { g.rk = k; sfx.star(k - 1); } } }
        } else if (g.st === 'end') g.finT += dt;
        if (g.st === 'end' || g.st === 'play') { g.ckT = (g.ckT || 0) + dt; if (g.ckT > 0.3) { g.ckT = 0; sync(); } }

        background(t);
        if (g.st === 'ready') return;
        ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
        if (g.st === 'play') {
          const st = STEPS[g.si];
          mat(); E[st.id].draw(g, t);
          chefs(g, t, false); rr(86, 22, 292, 76, 18, 'rgba(60,20,5,.25)'); { const bg2 = ctx.createLinearGradient(0, 16, 0, 92); bg2.addColorStop(0, '#fffdf6'); bg2.addColorStop(1, '#ffeed6'); rr(84, 16, 292, 76, 18, bg2, '#c9985a', 4); } rr(90, 20, 280, 6, 3, 'rgba(255,255,255,.7)'); txt(st.title, 230, 42, 22, '#c9354c', null, 900); txt(st.hint, 230, 70, 12.5, '#7a3b1e', null, 700);
          
          if (g.ph === 'intro') { ctx.fillStyle = 'rgba(60,20,8,.42)'; ctx.fillRect(-ox, 116, w / sc, 540); const k = clamp(g.pt / 0.35, 0, 1), e = 1 - (1 - k) ** 3; ctx.save(); ctx.translate(200, 350); ctx.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e); ctx.globalAlpha = e; rr(-150, -110, 300, 230, 28, 'rgba(60,20,5,.3)'); rr(-150, -118, 300, 230, 28, '#fffaf0', '#e0405a', 5); ctx.fillStyle = '#e0405a'; ctx.beginPath(); ctx.arc(0, -118, 34, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); txt(String(g.si + 1), 0, -117, 36, '#fff', null, 900); txt(`of ${STEPS.length}`, 0, -66, 13, '#a56a3a', null, 800); txt(st.title, 0, -24, 27, '#c9354c', null, 900); txt(st.hint, 0, 18, 13, '#7a3b1e', null, 700); const pu = 1 + 0.05 * Math.sin(t * 5); ctx.save(); ctx.translate(0, 74); ctx.scale(pu, pu); rr(-96, -22, 192, 44, 22, '#3f9b62'); rr(-88, -18, 176, 14, 7, 'rgba(255,255,255,.25)'); txt('TAP TO START', 0, 1, 20); ctx.restore(); ctx.restore(); }
          if (g.ph === 'result') { ctx.fillStyle = 'rgba(60,20,8,.42)'; ctx.fillRect(-ox, 116, w / sc, 540); const k = stars(g.last), e = 1 - (1 - clamp(g.pt / 0.35, 0, 1)) ** 3; ctx.save(); ctx.translate(200, 350); ctx.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e); ctx.globalAlpha = e; rr(-150, -150, 300, 300, 28, 'rgba(60,20,5,.3)'); rr(-150, -158, 300, 300, 28, '#fffaf0', '#ffb81c', 5); txt(g.last >= 0.85 ? 'PERFECT!' : g.last >= 0.55 ? 'NICE!' : 'GOOD TRY!', 0, -108, 36, '#e0405a', '#fff', 900);
          for (let i = 0; i < 3; i++) { const on = i < k && g.pt > 0.3 + i * 0.4, a2 = clamp((g.pt - 0.3 - i * 0.4) / 0.25, 0, 1); ctx.save(); ctx.translate(-76 + i * 76, -30 - (i === 1 ? 10 : 0)); const sz = on ? 1 + (1 - a2) * 0.8 : 1; ctx.scale(sz, sz); ctx.rotate(on ? (1 - a2) * 0.6 : 0); shapePath(ctx, 'star', 30); ctx.fillStyle = on ? '#ffd23f' : '#efe3cc'; ctx.fill(); ctx.strokeStyle = on ? '#d99a06' : '#d9c9a8'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke(); if (on) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(-9, -10, 5, 0, TAU); ctx.fill(); } ctx.restore(); }
          txt(`+${g.scores[g.scores.length - 1]}`, 0, 52, 40, '#3f9b62', '#fff', 900); txt('points', 0, 84, 13, '#a56a3a', null, 800);
          if (g.pt > 1.2) { const pu = 1 + 0.05 * Math.sin(t * 5); ctx.save(); ctx.translate(0, 120); ctx.scale(pu, pu); rr(-110, -20, 220, 40, 20, '#3f9b62'); txt(g.si >= STEPS.length - 1 ? 'TAP TO FINISH' : 'NEXT STEP', 0, 1, 18); ctx.restore(); } ctx.restore(); }
        } else if (g.st === 'end') {
          mat(); chefs(g, t, true); const cs = g.cookies, n = cs.length; ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(200, 290, 186, 190, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f7f1e6'; ctx.beginPath(); ctx.ellipse(200, 280, 182, 186, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 5; ctx.stroke();
          cs.forEach((c, i) => { const a = (i / n) * TAU - Math.PI / 2, rx = 84, k = clamp(g.finT * 2 - i * 0.2, 0, 1); drawCookie({ ...c, x: 200 + Math.cos(a) * rx, y: 280 + Math.sin(a) * rx, rot: Math.sin(g.finT * 1.5 + i) * 0.1 }, 48 * k, {}); });
        }
        if (g.st === 'end') { ctx.save(); for (let i = 0; i < 9; i++) { const a3 = (i / 9) * TAU + t * 0.4, px = 200 + Math.cos(a3) * 196, py = 290 + Math.sin(a3) * 200; ctx.save(); ctx.translate(px, py); const pz = 0.7 + 0.3 * Math.sin(t * 3 + i); ctx.scale(pz, pz); ctx.fillStyle = i % 2 ? '#ff6fa3' : '#ffd23f'; if (i % 2) { ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-16, -2, -8, -14, 0, -6); ctx.bezierCurveTo(8, -14, 16, -2, 0, 8); ctx.fill(); } else { shapePath(ctx, 'star', 9); ctx.fill(); } ctx.restore(); }
          rr(70, 424, 260, 44, 22, 'rgba(60,20,5,.25)'); rr(70, 418, 260, 44, 22, '#e0405a', '#fff', 3); txt('Baked with love ♥', 200, 441, 22, '#fff', 'rgba(0,0,0,.2)', 900); ctx.restore(); }
        ctx.restore();
        finish(t);
        for (let j = g.fx.length - 1; j >= 0; j--) { const q = g.fx[j]; q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * dt; q.rot += dt * 6; if (q.age > q.life) { g.fx.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1 - q.age / q.life, 0, 1); ctx.translate(ox + q.x * sc, oy + q.y * sc); ctx.rotate(q.heart ? q.rot * 0.15 : q.rot); ctx.fillStyle = q.heart ? '#ff6fa3' : q.col; if (q.heart) { const hs = q.s * sc * 0.9; ctx.beginPath(); ctx.moveTo(0, hs * 0.6); ctx.bezierCurveTo(-hs * 1.2, -hs * 0.1, -hs * 0.5, -hs * 0.9, 0, -hs * 0.3); ctx.bezierCurveTo(hs * 0.5, -hs * 0.9, hs * 1.2, -hs * 0.1, 0, hs * 0.6); ctx.fill(); } else ctx.fillRect(-q.s * sc / 2, -q.s * sc / 4, q.s * sc, q.s * sc / 2); ctx.restore(); }
        for (let j = g.pops.length - 1; j >= 0; j--) { const q = g.pops[j]; q.age += dt; if (q.age > 1) { g.pops.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1.1 - q.age, 0, 1); txt(q.txt, ox + q.x * sc, oy + (q.y - q.age * 44) * sc, 26 * sc, q.col, '#7a3b1e', 900); ctx.restore(); }
      },
      down(x, y) { const g = G.current; if (g.st === 'play' && g.ph === 'intro' && g.pt > 0.35) { g.ph = 'play'; g.pt = 0; sfx.go(); return; } if (g.st === 'play' && g.ph === 'result' && g.pt > 1.2) { g.next = true; return; } if (g.st !== 'play' || g.ph !== 'play') return; const [lx, ly] = toL(x, y); g.ptr = { x: lx, y: ly, down: true }; E[STEPS[g.si].id].down?.(g, lx, ly); },
      move(x, y) { const g = G.current; if (g.st !== 'play') return; const [lx, ly] = toL(x, y); g.ptr.x = lx; g.ptr.y = ly; if (g.ph === 'play' && g.ptr.down) E[STEPS[g.si].id].move?.(g, lx, ly); },
      up() { const g = G.current; if (g.st !== 'play') return; const was = g.ptr.down; g.ptr.down = false; if (g.ph === 'play' && was) E[STEPS[g.si].id].up?.(g); },
    };
  }, []);

  const myK = KITS[hud.myCh] || KITS[0], op = hud.final?.oppCh != null ? KITS[hud.final.oppCh] || KITS[1] : KITS[1 - hud.myCh];
  const fin = hud.final, won = fin && fin.online ? fin.mine > fin.theirs : null;
  const rank = (s) => (s >= 680 ? 'MASTER BAKER!' : s >= 500 ? 'GREAT BAKER!' : s >= 320 ? 'NICE TRY!' : 'KEEP PRACTISING');
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#ffd0b0' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Cookie baking game with eight quick mini-games." />
      </div>
      {hud.st === 'play' && <div className="fb-score" role="status"><div className="fb-side" style={{ background: myK.kit }}><small>YOU</small><b>{hud.score}</b></div><div className="fb-mid">STEP {hud.si + 1}/{STEPS.length}</div>{mode === 'online' ? <div className="fb-side" style={{ background: op.kit }}><b>{hud.theirs}</b><small>{op.n.toUpperCase()}</small></div> : <div className="fb-side" style={{ background: '#2a3a6b' }}><b>800</b><small>MAX</small></div>}</div>}
      {hud.st === 'ready' && (
        <div className="fb-intro">
          <h3>COOKIE PARTY</h3>
          <div className="fb-pick" role="radiogroup" aria-label="Choose your colour">{KITS.map((k, i) => <button type="button" key={k.n} role="radio" aria-checked={ch === i} className={`fb-ch${ch === i ? ' on' : ''}`} style={{ '--kit': k.kit }} onClick={() => choose(i)}><i style={{ background: k.kit }} /><b>{k.n}</b></button>)}</div>
          <div className="fb-mode"><button type="button" className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>SOLO</button><button type="button" className={mode === 'online' ? 'on' : ''} onClick={() => setMode('online')}>TWO PHONES</button></div>
          {mode === 'online' && <div className={`fb-status${peerOn ? ' ok' : ''}`}>{peerOn ? 'Partner is here' : 'Waiting for partner… open this on their phone'}</div>}
          <button type="button" className="fb-btn" disabled={mode === 'online' && !peerOn} onClick={begin}>{mode === 'online' && !peerOn ? 'WAITING FOR PARTNER…' : 'LET’S BAKE!'}</button>
          <p>Eight quick steps. Crack, pour, stir, knead, roll, cut, bake, ice.</p>
        </div>
      )}
      {hud.st === 'end' && !fin && <div className="fb-intro"><h3>ALL DONE!</h3><p>Waiting for partner to finish…</p></div>}
      {hud.st === 'end' && fin && (
        <div className="fb-intro" style={{ top: 'auto', bottom: 12 }}>
          <h3>{fin.online ? (fin.mine === fin.theirs ? 'IT’S A TIE!' : won ? 'YOU WIN!' : `${op.n.toUpperCase()} WINS`) : rank(fin.mine)}</h3>
          <div className="fb-pick"><div className="fb-ch on" style={{ '--kit': myK.kit, justifyContent: 'center' }}><b>You · {fin.mine}</b></div>{fin.online && <div className="fb-ch" style={{ '--kit': op.kit, justifyContent: 'center' }}><b>{op.n} · {fin.theirs}</b></div>}</div>
          <button type="button" className="fb-btn" onClick={begin} disabled={mode === 'online' && !peerOn}>BAKE AGAIN</button>
        </div>
      )}
    </div>
  );
}
