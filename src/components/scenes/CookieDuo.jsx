import { useEffect, useRef, useState } from 'react';
import { useCanvasScene } from './useCanvasScene';
import { openRoom } from '../../lib/room';

// Cookie Bakery: orders roll in. Cut, bake, ice, serve. Solo, or race on two phones (same orders, most points wins).
const TAU = Math.PI * 2;
const LW = 400, LH = 640, TIME = 90;
const KITS = [{ n: 'Anjali', kit: '#ff6fa3' }, { n: 'Satwik', kit: '#4f8bff' }];
const SHAPES = ['star', 'heart', 'round', 'tree'];
const ICING = [['#ff7fa8', 'pink'], ['#ffffff', 'white'], ['#5bc0ff', 'blue'], ['#7ee08a', 'green']];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const makeOrder = (seed, i) => {
  const r = mulberry(seed * 977 + i * 131 + 7), n = i >= 3 ? 4 : 3;
  return { list: Array.from({ length: n }, () => ({ shape: SHAPES[(r() * 4) | 0], icing: (r() * 4) | 0 })), zone: 0.3 + r() * 0.4 };
};

let AC = null;
function tone(freqs, dur = 0.2, gain = 0.05, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.08; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
const sThump = () => tone([160, 110], 0.12, 0.09, 'triangle');
const sPop = () => tone([520, 760], 0.1, 0.05);
const sNo = () => tone([200, 150], 0.18, 0.06, 'square');
const sDing = () => tone([880, 1175], 0.3, 0.06);
const sServe = () => tone([523, 659, 784, 1047], 0.4, 0.06);

function shapePath(c, shape, r) {
  c.beginPath();
  if (shape === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r * 1.12; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }
  else if (shape === 'heart') { c.moveTo(0, r * 0.95); c.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.95); c.closePath(); }
  else if (shape === 'round') c.arc(0, 0, r, 0, TAU);
  else { const pts = [[0, -1.1], [0.55, -0.35], [0.3, -0.35], [0.85, 0.3], [0.3, 0.3], [1, 0.85], [0.16, 0.85], [0.16, 1.1], [-0.16, 1.1], [-0.16, 0.85], [-1, 0.85], [-0.3, 0.3], [-0.85, 0.3], [-0.3, -0.35], [-0.55, -0.35]]; pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * r, y * r)); c.closePath(); }
}
const mix = (a, b, k) => { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
const bakeCol = (q, side) => (q >= 3 ? '#dba350' : q === 2 ? (side < 0 ? '#e8c27c' : '#b97a35') : side < 0 ? '#ead3a0' : '#4a2410');

const fresh = (seed) => ({ seed, st: 'play', t0: -1, left: TIME, score: 0, oi: 0, phase: 'cut', order: makeOrder(seed, 0), cookies: [], tool: 0, ink: 0, mk: 0, bakeT: 0, res: null, phT: 0, fx: [], shake: 0, pops: [], oStart: 0, served: 0 });

export function CookieDuo() {
  const [ch, setCh] = useState(0);
  const [mode, setMode] = useState('solo');
  const [peerOn, setPeerOn] = useState(false);
  const [hud, setHud] = useState({ st: 'ready', score: 0, theirs: 0, left: TIME, final: null, myCh: 0 });
  const G = useRef({ st: 'ready', ch: 0 });
  const net = useRef({ id: Math.random().toString(36).slice(2, 8), room: null, online: false });
  const peer = useRef({ ch: 1, score: 0, done: false, seen: -99 });
  const inbox = useRef([]);
  const chRef = useRef(0); chRef.current = ch;
  const sync = () => {
    const g = G.current, P = peer.current, on = net.current.online;
    let fin = null; if (g.st === 'end' && (!on || P.done || performance.now() / 1000 - P.seen > 3)) fin = { mine: g.score, theirs: P.score, online: on, oppCh: P.ch, served: g.served };
    setHud({ st: g.st, score: g.score || 0, theirs: P.score, left: Math.max(0, Math.ceil(g.left ?? TIME)), final: fin, myCh: g.ch || 0 });
  };
  const begin = () => {
    const online = mode === 'online'; if (online && !peerOn) return;
    const seed = 1 + ((Math.random() * 1e6) | 0); G.current = Object.assign(fresh(seed), { ch: chRef.current });
    peer.current.score = 0; peer.current.done = false; sync(); tone([660, 880], 0.15, 0.05);
    if (online) net.current.room?.send({ k: 'go', id: net.current.id, seed });
  };
  const choose = (i) => { setCh(i); G.current.ch = i; sync(); tone([523 + i * 90], 0.15, 0.04); };
  useEffect(() => {
    const nt = net.current; nt.online = mode === 'online';
    if (mode !== 'online') return undefined;
    nt.room = openRoom('cookie-duo', (m) => {
      if (!m || m.id === nt.id) return;
      const P = peer.current;
      if (m.k === 'p') { P.ch = m.ch; P.score = m.score; P.done = m.done; P.seen = performance.now() / 1000; } else inbox.current.push(m);
    });
    const iv = setInterval(() => setPeerOn(performance.now() / 1000 - peer.current.seen < 3), 500);
    return () => { clearInterval(iv); nt.room?.close(); nt.room = null; nt.online = false; setPeerOn(false); };
  }, [mode]);
  if (import.meta.env.DEV) window.__cd = G;

  const ref = useCanvasScene(({ ctx, w, h }) => {
    const sc = Math.min(w / LW, (h - 96) / LH), ox = (w - LW * sc) / 2, oy = 78 + (h - 96 - LH * sc) / 2;
    const toL = (x, y) => [(x - ox) / sc, (y - oy) / sc];
    const burst = (g, x, y, n, cols = ['#ffd23f', '#ff6fa3', '#fff', '#5bc0ff']) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 180; g.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, age: 0, life: 0.6 + Math.random() * 0.7, s: 4 + Math.random() * 6, col: cols[i % cols.length], rot: Math.random() * TAU }); } };
    const pop = (g, txt, x, y, col = '#fff') => g.pops.push({ txt, x, y, age: 0, col });
    const btn = (txt, x, y, bw, bh, col, on = true) => { ctx.save(); ctx.globalAlpha = on ? 1 : 0.45; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh / 2 + 4, bw, bh, bh / 2); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, bh / 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 20px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1); ctx.restore(); };
    const cookieDraw = (c, r, age = 1, iced = null, q = 0, bakedSide = 0, baked = false) => {
      const s = age < 1 ? 1 + Math.sin(age * Math.PI) * 0.25 : 1;
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot || 0); ctx.scale(s, s);
      shapePath(ctx, c.shape, r); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.save(); ctx.translate(2, 5); ctx.fill(); ctx.restore();
      shapePath(ctx, c.shape, r); ctx.fillStyle = baked ? bakeCol(q, bakedSide) : '#ead3a0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,45,15,.5)'; ctx.stroke();
      if (iced != null) { shapePath(ctx, c.shape, r * 0.78); ctx.fillStyle = ICING[iced][0]; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.3, r * 0.14, 0, TAU); ctx.fill(); }
      ctx.restore();
    };
    const bg = () => {
      const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe9d2'); gr.addColorStop(1, '#ffc9b0'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(224,64,90,.10)'; const sz = 44; for (let y = h * 0.78; y < h; y += sz) for (let x = ((y / sz) % 2) * sz; x < w; x += sz * 2) ctx.fillRect(x, y, sz, sz);
      ctx.fillStyle = '#c98b4e'; ctx.fillRect(0, h * 0.78 - 8, w, 8);
    };
    const roundRect = (x, y, bw, bh, r, fill, stroke) => { ctx.beginPath(); ctx.roundRect(x, y, bw, bh, r); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); } };
    const ticket = (g, t) => {
      const o = g.order, n = o.list.length;
      roundRect(24, 6, 352, 86, 14, '#fffaf0', '#c9985a'); ctx.fillStyle = '#c9354c'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`ORDER #${g.oi + 1}`, 38, 22);
      const need = { ...{} }; g.cookies.forEach((c) => { need[c.slot] = true; });
      o.list.forEach((it, i) => {
        const cx = 70 + i * (260 / (n - 1)), cy = 58, done = need[i];
        ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = done && g.phase === 'cut' ? 0.3 : 1;
        shapePath(ctx, it.shape, 17); ctx.fillStyle = g.phase === 'deco' || g.phase === 'bake' ? ICING[it.icing][0] : '#ead3a0'; ctx.fill(); ctx.strokeStyle = '#8a5c2c'; ctx.lineWidth = 2; ctx.stroke();
        if (g.phase === 'cut') { ctx.fillStyle = ICING[it.icing][0]; ctx.strokeStyle = '#8a5c2c'; ctx.beginPath(); ctx.arc(20, 14, 6, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.restore();
      });
      void t;
    };
    let anim = 0, notify = 0;
    const layoutDeco = (g) => g.cookies.forEach((c, i) => { const n = g.cookies.length, cols = 2, row = Math.floor(i / cols), col = i % cols; c.tx = n === 3 && i === 2 ? 200 : 120 + col * 160; c.ty = 200 + row * 130; c.rot = 0; });
    const goPhase = (g, p) => { g.phase = p; g.phT = 0; if (p === 'bake') { g.bakeT = 0; g.res = null; } if (p === 'deco') { layoutDeco(g); g.cookies.forEach((c) => { c.x = c.tx; c.y = c.ty; c.ice = null; }); } };
    const serve = (g) => {
      let ok = 0; g.cookies.forEach((c) => { if (c.ice === g.order.list[c.slot].icing) ok += 1; });
      const secs = (g.t0 - g.oStart), bonus = Math.max(0, Math.round(25 - secs * 0.6)), bakePts = g.res ? g.res * 8 * g.cookies.length / 3 * 1 : 0;
      const pts = ok * 15 + Math.round(bakePts) + bonus; g.score += pts; g.served += 1; sServe(); burst(g, 200, 300, 40);
      pop(g, `+${pts}`, 200, 260, '#ffd23f'); if (ok === g.cookies.length) pop(g, 'PERFECT ORDER!', 200, 320, '#fff');
      g.oi += 1; g.order = makeOrder(g.seed, g.oi); g.cookies = []; g.phase = 'cut'; g.phT = 0; g.oStart = g.t0; g.res = null; sync();
    };
    return {
      frame(t, dtRaw) {
        const dt = Math.min(dtRaw, 0.05); anim = t; let g = G.current; const nt = net.current, P = peer.current;
        for (const m of inbox.current.splice(0)) if (m.k === 'go') { G.current = Object.assign(fresh(m.seed), { ch: g.ch }); g = G.current; P.score = 0; P.done = false; tone([660, 880], 0.15, 0.05); sync(); }
        if (g.st === 'play') {
          if (g.t0 < 0) { g.t0 = 0; g.oStart = 0; }
          g.t0 += dt; g.left = TIME - g.t0; g.phT += dt; g.shake = Math.max(0, g.shake - dt * 4);
          if (g.phase === 'bake' && !g.res) g.bakeT += dt;
          if (g.phase === 'bake' && g.res && g.phT > 1.1) goPhase(g, 'deco');
          if (g.left <= 0) { g.st = 'end'; g.left = 0; sDing(); sync(); }
        }
        if (nt.online && t - (nt.sp || 0) > 0.1) { nt.sp = t; nt.room?.send({ k: 'p', id: nt.id, ch: g.ch, score: g.score, done: g.st === 'end' }); }
        if (t - notify > 0.25) { notify = t; if (g.st !== 'ready' && (g.st === 'play' || nt.online)) sync(); }

        bg();
        if (g.st === 'ready') return;
        ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
        if (g.shake > 0) ctx.translate(Math.sin(t * 60) * g.shake * 6, 0);
        ticket(g, t);
        ctx.font = '800 16px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#7a3b1e';
        const tips = { cut: 'Pick a cutter. Tap the dough.', bake: g.res ? (g.res === 3 ? 'PERFECT!' : g.res === 2 ? 'Nice!' : 'Oof!') : 'Tap when the marker is gold!', deco: 'Match the icing. Then SERVE.' };
        ctx.fillText(tips[g.phase], 200, 112);
        if (g.phase === 'cut') {
          roundRect(30, 130, 340, 290, 22, '#dca66a'); roundRect(30, 130, 340, 16, 8, '#f0c58c');
          ctx.save(); ctx.beginPath(); ctx.ellipse(200, 280, 160, 125, 0, 0, TAU); ctx.fillStyle = '#f6e2b6'; ctx.fill(); ctx.strokeStyle = '#c49a5c'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
          g.cookies.forEach((c) => cookieDraw(c, 30, clamp((g.t0 - c.born) / 0.4, 0, 1)));
          SHAPES.forEach((s, i) => { const x = 62 + i * 92, y = 500, on = g.tool === i; roundRect(x - 40, y - 42, 80, 84, 16, on ? '#fff' : 'rgba(255,255,255,.55)', on ? '#c9354c' : '#c9985a'); ctx.save(); ctx.translate(x, y); shapePath(ctx, s, 24); ctx.strokeStyle = '#7b8794'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = '#eef3f8'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); });
          ctx.fillStyle = '#7a3b1e'; ctx.font = '700 14px system-ui'; ctx.fillText(`${g.cookies.length} / ${g.order.list.length} cut`, 200, 572);
        } else if (g.phase === 'bake') {
          roundRect(40, 120, 320, 280, 24, '#c9ced6', '#6b7480'); roundRect(66, 150, 268, 190, 16, '#21140e', '#4b525c');
          const glow = ctx.createRadialGradient(200, 250, 10, 200, 250, 150); glow.addColorStop(0, 'rgba(255,179,71,.95)'); glow.addColorStop(1, 'rgba(255,122,42,.15)'); ctx.fillStyle = glow; ctx.beginPath(); ctx.roundRect(74, 158, 252, 174, 12); ctx.fill();
          const lvl = g.res ? g.bakeM : 0.5; void lvl;
          g.cookies.forEach((c, i) => { const n2 = g.cookies.length; const x = 200 + (i - (n2 - 1) / 2) * 72, y = 250 + (i % 2) * 22 - 10; const side = g.res ? (g.res === 1 ? g.rawSide : 1) : -1; cookieDraw({ ...c, x, y, rot: 0 }, 27, 1, null, g.res || 2, g.res ? side : -1, true); });
          const m = 0.5 + 0.5 * Math.sin(g.bakeT * (2.4 + g.oi * 0.18) - Math.PI / 2), zone = g.order.zone, zw = 0.09;
          roundRect(40, 380 + 40, 320, 26, 13, 'rgba(0,0,0,.35)'); roundRect(40 + zone * 320 - zw * 320, 384 + 40 - 2, zw * 2 * 320, 30, 8, '#ffd34e');
          const mk = g.res ? g.bakeM : m; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9354c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(40 + mk * 320, 433, 15, 0, TAU); ctx.fill(); ctx.stroke();
          g.mNow = m;
          if (!g.res) btn('TAKE OUT!', 200, 520, 220, 58, '#e0405a');
        } else {
          ctx.save(); ctx.beginPath(); ctx.ellipse(200, 290, 184, 150, 0, 0, TAU); ctx.fillStyle = '#f4efe6'; ctx.fill(); ctx.strokeStyle = '#cfc4ae'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
          g.cookies.forEach((c) => { cookieDraw(c, 36, 1, c.ice, g.res || 2, 1, true); if (c.ice != null && c.ice !== g.order.list[c.slot].icing) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '800 20px system-ui'; ctx.fillText('?', c.x + 26, c.y - 26); } });
          ICING.forEach((ic, i) => { const x = 62 + i * 92, y = 500, on = g.ink === i; roundRect(x - 36, y - 36, 72, 72, 16, on ? '#fff' : 'rgba(255,255,255,.55)', on ? '#c9354c' : '#c9985a'); ctx.fillStyle = ic[0]; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill(); ctx.stroke(); });
          const allIced = g.cookies.every((c) => c.ice != null);
          btn('SERVE!', 200, 590, 200, 50, '#3f9b62', allIced);
        }
        ctx.restore();
        for (let j = g.fx?.length - 1; j >= 0; j--) { const q = g.fx[j]; q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * dt; q.rot += dt * 6; if (q.age > q.life) { g.fx.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1 - q.age / q.life, 0, 1); ctx.translate(ox + q.x * sc, oy + q.y * sc); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); ctx.restore(); }
        for (let j = (g.pops?.length || 0) - 1; j >= 0; j--) { const q = g.pops[j]; q.age += dt; if (q.age > 1.1) { g.pops.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1.1 - q.age, 0, 1); ctx.font = `900 italic ${28 * sc}px system-ui`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#7a3b1e'; const px = ox + q.x * sc, py = oy + (q.y - q.age * 40) * sc; ctx.strokeText(q.txt, px, py); ctx.fillStyle = q.col; ctx.fillText(q.txt, px, py); ctx.restore(); }
      },
      down(x, y) {
        const g = G.current; if (g.st !== 'play') return; const [lx, ly] = toL(x, y);
        if (g.phase === 'cut') {
          if (ly > 455 && ly < 545) { const i = Math.round((lx - 62) / 92); if (i >= 0 && i < 4 && Math.abs(lx - (62 + i * 92)) < 42) { g.tool = i; sPop(); } return; }
          if (((lx - 200) / 160) ** 2 + ((ly - 280) / 125) ** 2 > 0.9) return;
          const sh = SHAPES[g.tool], used = new Set(g.cookies.map((c) => c.slot));
          const slot = g.order.list.findIndex((it, i) => it.shape === sh && !used.has(i));
          if (slot < 0) { sNo(); g.shake = 0.6; pop(g, 'NOT ORDERED', lx, ly - 20, '#ffb4b4'); return; }
          if (g.cookies.some((c) => Math.hypot(c.x - lx, c.y - ly) < 56)) { sNo(); g.shake = 0.4; return; }
          g.cookies.push({ x: lx, y: ly, shape: sh, slot, rot: (Math.random() - 0.5) * 0.4, born: g.t0 }); sThump(); sPop(); burst(g, ox + lx * sc, oy + ly * sc, 8, ['#fff', '#f6e2b6']);
          if (g.cookies.length === g.order.list.length) setTimeout(() => { const gg = G.current; if (gg === g && g.phase === 'cut') goPhase(g, 'bake'); }, 450);
        } else if (g.phase === 'bake') {
          if (g.res || g.phT < 0.35) return;
          const m = g.mNow, d = Math.abs(m - g.order.zone); g.bakeM = m; g.res = d < 0.09 ? 3 : d < 0.22 ? 2 : 1; g.rawSide = m < g.order.zone ? -1 : 1; g.phT = 0; sDing();
          if (g.res === 3) burst(g, 200, 250, 24, ['#ffd23f', '#fff']); else sNo();
        } else if (g.phase === 'deco') {
          if (ly > 455 && ly < 545) { const i = Math.round((lx - 62) / 92); if (i >= 0 && i < 4 && Math.abs(lx - (62 + i * 92)) < 42) { g.ink = i; sPop(); } return; }
          if (ly > 560 && ly < 620 && Math.abs(lx - 200) < 100) { if (g.cookies.every((c) => c.ice != null)) serve(g); else sNo(); return; }
          const c = g.cookies.find((q) => Math.hypot(q.x - lx, q.y - ly) < 44); if (c) { c.ice = g.ink; sPop(); burst(g, ox + lx * sc, oy + ly * sc, 10, [ICING[g.ink][0], '#fff']); }
        }
      },
      move() {}, up() { void anim; },
    };
  }, []);

  const myK = KITS[hud.myCh] || KITS[0], op = hud.final?.oppCh != null ? KITS[hud.final.oppCh] || KITS[1] : KITS[1 - hud.myCh];
  const fin = hud.final, won = fin && fin.online ? fin.mine > fin.theirs : null;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#ffc9b0' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Cookie bakery game. Cut, bake and ice cookies to fill orders." />
      </div>
      {hud.st === 'play' && <div className="fb-score" role="status"><div className="fb-side" style={{ background: myK.kit }}><small>YOU</small><b>{hud.score}</b></div><div className="fb-mid">{hud.left}s</div>{mode === 'online' ? <div className="fb-side" style={{ background: op.kit }}><b>{hud.theirs}</b><small>{op.n.toUpperCase()}</small></div> : <div className="fb-side" style={{ background: '#2a3a6b' }}><b>{Math.max(0, 250 - hud.score)}</b><small>TO 250</small></div>}</div>}
      {hud.st === 'ready' && (
        <div className="fb-intro">
          <h3>COOKIE BAKERY</h3>
          <div className="fb-pick" role="radiogroup" aria-label="Choose your colour">{KITS.map((k, i) => <button type="button" key={k.n} role="radio" aria-checked={ch === i} className={`fb-ch${ch === i ? ' on' : ''}`} style={{ '--kit': k.kit }} onClick={() => choose(i)}><i style={{ background: k.kit }} /><b>{k.n}</b></button>)}</div>
          <div className="fb-mode"><button type="button" className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>SOLO</button><button type="button" className={mode === 'online' ? 'on' : ''} onClick={() => setMode('online')}>TWO PHONES</button></div>
          {mode === 'online' && <div className={`fb-status${peerOn ? ' ok' : ''}`}>{peerOn ? 'Partner is here' : 'Waiting for partner… open this on their phone'}</div>}
          <button type="button" className="fb-btn" disabled={mode === 'online' && !peerOn} onClick={begin}>{mode === 'online' && !peerOn ? 'WAITING FOR PARTNER…' : 'OPEN THE BAKERY'}</button>
          <p>90 seconds. Same orders for both. Most points wins.</p>
        </div>
      )}
      {hud.st === 'end' && !fin && <div className="fb-intro"><h3>TIME!</h3><p>Waiting for partner to finish…</p></div>}
      {hud.st === 'end' && fin && (
        <div className="fb-intro">
          <h3>{fin.online ? (fin.mine === fin.theirs ? 'IT’S A TIE!' : won ? 'YOU WIN!' : `${op.n.toUpperCase()} WINS`) : fin.mine >= 250 ? 'MASTER BAKER!' : 'TIME’S UP'}</h3>
          <div className="fb-pick"><div className="fb-ch on" style={{ '--kit': myK.kit, justifyContent: 'center' }}><b>You · {fin.mine}</b></div>{fin.online && <div className="fb-ch" style={{ '--kit': op.kit, justifyContent: 'center' }}><b>{op.n} · {fin.theirs}</b></div>}</div>
          <p>{fin.served} orders served</p>
          <button type="button" className="fb-btn" onClick={begin} disabled={mode === 'online' && !peerOn}>BAKE AGAIN</button>
        </div>
      )}
    </div>
  );
}
