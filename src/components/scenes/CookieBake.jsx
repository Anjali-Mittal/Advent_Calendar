import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { MilestoneNote, LeaveNote } from './NoteBits';
import { box } from './people';
import { standing } from './figures';

const SHAPES = ['star', 'heart', 'tree', 'round', 'ginger'];
const ICING = ['#ffffff', '#ff9db8', '#d9344c', '#3f9b62', '#4a9fd8'];
const STEPS = [
  ['Pour the flour', 'Hold and shake the bag over the bowl.'],
  ['Crack two eggs', 'Drag an egg to the rim of the bowl.'],
  ['Sugar and butter', 'Drag each one into the bowl.'],
  ['Stir it up', 'Hold and draw circles in the bowl.'],
  ['Roll the dough', 'Hold and roll the pin up and down.'],
  ['Cut the shapes', 'Drag cutters onto the dough. 6 or more.'],
  ['Bake them golden', 'Take them out when the bar is gold.'],
  ['Ice and sprinkle', 'Pick a colour. Draw on the cookies.'],
];
const PRAISE = ['', 'Good try!', 'Great!', 'Perfect!'];
const BAKE = 9;
const GOLD = [4.6, 6.6];
const SPR = ['#ff5d7a', '#ffd34e', '#5bc0ff', '#7ee08a', '#ffffff'];

const lerp = (a, b, k) => a + (b - a) * k;
const mix = (c1, c2, k) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`; };
const bakeColor = (b) => (b < 0.5 ? mix('#ead3a0', '#dba350', b / 0.5) : mix('#dba350', '#4a2410', (b - 0.5) / 0.5));

function shapePath(g, shape, r) {
  g.beginPath();
  if (shape === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.48 : r * 1.12; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); }
  if (shape === 'heart') { g.moveTo(0, r * 0.95); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.4); g.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.95); g.closePath(); }
  if (shape === 'tree') { g.moveTo(0, -r * 1.1); g.lineTo(r * 0.55, -r * 0.35); g.lineTo(r * 0.3, -r * 0.35); g.lineTo(r * 0.85, r * 0.3); g.lineTo(r * 0.3, r * 0.3); g.lineTo(r * 1.0, r * 0.85); g.lineTo(r * 0.16, r * 0.85); g.lineTo(r * 0.16, r * 1.1); g.lineTo(-r * 0.16, r * 1.1); g.lineTo(-r * 0.16, r * 0.85); g.lineTo(-r, r * 0.85); g.lineTo(-r * 0.3, r * 0.3); g.lineTo(-r * 0.85, r * 0.3); g.lineTo(-r * 0.3, -r * 0.35); g.lineTo(-r * 0.55, -r * 0.35); g.closePath(); }
  if (shape === 'round') g.arc(0, 0, r * 0.95, 0, 7);
  if (shape === 'ginger') { g.arc(0, -r * 0.75, r * 0.34, 0, 7); g.moveTo(-r * 0.3, -r * 0.4); g.roundRect(-r * 0.32, -r * 0.5, r * 0.64, r * 1.1, 6); g.moveTo(-r * 0.3, -r * 0.3); g.roundRect(-r * 1.0, -r * 0.42, r * 0.8, r * 0.32, 8); g.roundRect(r * 0.2, -r * 0.42, r * 0.8, r * 0.32, 8); g.roundRect(-r * 0.5, r * 0.3, r * 0.4, r * 0.8, 8); g.roundRect(r * 0.1, r * 0.3, r * 0.4, r * 0.8, 8); }
}

function drawIng(g, name, k = 1) {
  g.save(); g.scale(k, k);
  if (name === 'flour') { box(g, -20, -34, 40, 54, 5, '#f4ead8'); box(g, -20, -34, 40, 12, 4, '#d9c7a4'); box(g, -13, -16, 26, 20, 3, '#c9354c'); g.fillStyle = '#fff'; g.font = "700 9px 'DM Sans',sans-serif"; g.textAlign = 'center'; g.fillText('FLOUR', 0, -2); }
  if (name === 'sugar') { box(g, -18, -32, 36, 52, [10, 10, 6, 6], 'rgba(190,225,255,.55)'); box(g, -18, -10, 36, 30, [2, 2, 6, 6], '#fffdf6'); box(g, -20, -38, 40, 9, 4, '#c9354c'); }
  if (name === 'butter') { box(g, -30, -14, 60, 28, 4, '#ffe48a'); box(g, -30, -14, 60, 8, 4, '#fff1b3'); box(g, -30, 6, 60, 8, 3, '#e8c75a'); }
  if (name === 'egg') { oval(g, 0, -6, 17, 22, '#f6e9d2'); oval(g, -6, -14, 5, 8, 'rgba(255,255,255,.7)'); }
  if (name === 'chocolate chips') { for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(-26 + (i % 4) * 16 + (i % 3) * 3, 10 - ((i / 4) | 0) * 10); g.lineTo(-20 + (i % 4) * 16 + (i % 3) * 3, 10 - ((i / 4) | 0) * 10); g.lineTo(-23 + (i % 4) * 16 + (i % 3) * 3, 2 - ((i / 4) | 0) * 10); g.closePath(); g.fillStyle = '#5a3018'; g.fill(); g.strokeStyle = '#a8764a'; g.lineWidth = 1; g.stroke(); } }
  g.restore();
}
function drawCutter(g, shape, r) { g.save(); shapePath(g, shape, r); g.lineWidth = 5; g.strokeStyle = '#b9c4cf'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#eef3f8'; g.stroke(); g.restore(); }

const TRAY = ['sugar', 'sugar', 'sugar', 'butter'];
const fresh = () => ({ step: 0, t0: 0, locked: false, stars: [], react: null, sparks: [], puffs: [], t: 0, held: false,
  bag: null, flour: 0, ptr: null, egg: null, eggs: 0, miss: 0, cracks: [], splats: [], tray: [...TRAY], drag: null,
  stir: 0, lastA: null, spoon: null, roll: 0, pin: null, lastY: null, cookies: [], bake: 0, baking: false, res: '', level: 0.5, color: 0, tool: 'ice', paint: null, plateTap: -1, deco: 0 });

export function CookieBake({ text, sign, onWish }) {
  const [hud, setHud] = useState({ step: 0, count: 0, res: '', color: 0, tool: 'ice', splash: null, stars: [], ci: -1, ready: false });
  const S = useRef(fresh());
  const sync = (extra = {}) => { const s = S.current; setHud((h) => ({ step: s.step, count: s.cookies.length, res: s.res, color: s.color, tool: s.tool, splash: h.splash, stars: [...s.stars], ci: s.plateTap, ready: s.cookies.filter((c) => c.strokes.length || c.spr?.length).length >= Math.ceil(s.cookies.length / 2), ...extra })); };
  const again = () => { const t = S.current.t; S.current = { ...fresh(), t }; sync({ splash: null }); };
  // Finish a step: grade it, show the splash, move on.
  const finish = (n) => {
    const s = S.current; if (s.locked) return;
    s.locked = true; s.stars.push(n); s.react = { kind: 'good', at: s.t };
    n >= 2 ? sfx.jingle() : sfx.chime();
    sync({ splash: { n, key: s.step } });
    setTimeout(() => { s.step += 1; s.locked = false; s.t0 = s.t; if (s.step === 6) { s.bake = 0; s.baking = true; s.res = ''; } sync({ splash: null }); }, 1900);
  };
  const act = (what) => {
    const s = S.current;
    if (what === 'oven' && s.step === 5 && s.cookies.length >= 6) finish(s.cookies.length >= 10 ? 3 : s.cookies.length >= 8 ? 2 : 1);
    if (what === 'out' && s.step === 6 && s.baking) { s.baking = false; const sec = s.bake; s.res = sec < GOLD[0] ? 'raw' : sec <= GOLD[1] ? 'golden' : 'dark'; s.level = sec / BAKE; s.res === 'golden' ? sfx.ding() : sfx.no(); sync(); }
    if (what === 'retry' && s.step === 6) { s.bake = 0; s.baking = true; s.res = ''; sfx.pick(); sync(); }
    if (what === 'next' && s.step === 6 && !s.locked) finish(s.res === 'golden' ? 3 : 1);
    if (what === 'serve' && s.step === 7) { const d = s.cookies.filter((c) => c.strokes.length || c.spr?.length).length; finish(d >= s.cookies.length ? 3 : d >= s.cookies.length / 2 ? 2 : 1); }
  };
  const setTool = (tool, color) => { const s = S.current; s.tool = tool; if (color !== undefined) s.color = color; sfx.pick(); sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(1.5, Math.min(w / 390, h / 720));
    const cx = w / 2, bowl = { x: cx, y: h * 0.5, rx: Math.min(140 * u, w * 0.36), ry: 58 * u };
    const board = { x: cx, y: h * 0.46, w: Math.min(w * 0.88, 470 * u), h: Math.min(h * 0.38, 290 * u) };
    const trayY = h * 0.85;
    const burst = (x, y, c = '#fff2b8', n = 10) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; S.current.sparks.push({ x, y, vx: Math.cos(a) * (60 + Math.random() * 40), vy: Math.sin(a) * (60 + Math.random() * 40) - 40, at: S.current.t, c }); } };
    const trayX = (i, n) => cx + (i - (n - 1) / 2) * Math.min(80 * u, (w - 30) / n);
    const tr = { x: cx, y: h * 0.45, w: Math.min(w * 0.9, 480 * u), h: Math.min(h * 0.46, 330 * u) };
    const laid = (c) => [cx + (c.x - board.x) * 1.3 * (tr.w / board.w), tr.y + (c.y - board.y) * 1.3 * (tr.h / board.h)];
    const cookieAtPlate = (i, n) => { const a = (i / n) * 6.283 + 0.4, ring = i % 2 ? 0.55 : 1, k = n > 5 ? 1.1 : 1; return [cx + Math.cos(a) * 92 * u * ring * k, h * 0.5 + Math.sin(a) * 36 * u * ring * k * 1.3]; };
    const paletteX = (i) => cx + (i - 2.5) * Math.min(58 * u, (w - 30) / 6);
    const s0 = S.current; if (import.meta.env.DEV) window.__ck = S;
    void s0;
    return {
      down(x, y) {
        const s = S.current; if (s.locked) return; s.held = true; s.ptr = [x, y]; s.lastY = y;
        if (s.step === 1 && s.eggs < 2) { const bx = Math.max(w * 0.16, 66 * u), by = h * 0.8; if (Math.hypot(x - bx, y - by) < 70 * u) { s.egg = { x, y }; sfx.pick(); } }
        if (s.step === 2 || s.step === 5) { const list = s.step === 2 ? s.tray : SHAPES; const n = list.length; const q = list.findIndex((_, i) => Math.abs(x - trayX(i, n)) < 38 * u && Math.abs(y - trayY) < 50 * u); if (q >= 0) { s.drag = { name: list[q], q, x, y }; sfx.pick(); } }
        if (s.step === 7) {
          const pi = [0, 1, 2, 3, 4, 5].findIndex((i) => Math.abs(x - paletteX(i)) < 26 * u && Math.abs(y - trayY) < 44 * u);
          if (pi >= 0) { setTool(pi === 5 ? 'spr' : 'ice', pi === 5 ? undefined : pi); return; }
          const i = s.cookies.findIndex((c) => { const [px, py] = laid(c); return Math.hypot(px - x, py - y) < 36 * u * 1.3; });
          if (i >= 0) {
            const c = s.cookies[i], [px, py] = laid(c);
            if (s.tool === 'spr') { c.spr = c.spr || []; for (let k = 0; k < 9; k++) c.spr.push([(Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4, SPR[(Math.random() * 5) | 0], Math.random() * 3]); s.puffs.push({ x, y, at: s.t, c: 0 }); sfx.pop(); sync(); }
            else { s.paint = { i, cur: { color: ICING[s.color], pts: [[(x - px) / (28 * u * 1.3), (y - py) / (28 * u * 1.3)]] } }; c.strokes.push(s.paint.cur); sync(); }
          }
        }
        if (s.step === 8) { const n = s.cookies.length; const i = s.cookies.findIndex((c, k) => { const [px, py] = cookieAtPlate(k, n); return Math.hypot(px - x, py - y) < 40 * u; }); if (i >= 0) { s.plateTap = i; sfx.chime(); burst(...cookieAtPlate(i, n)); sync(); } }
      },
      move(x, y) {
        const s = S.current; if (s.locked) return; const px = s.ptr?.[0] ?? x; s.ptr = [x, y];
        if (s.drag) { s.drag.x = x; s.drag.y = y; }
        if (s.egg) { s.egg.x = x; s.egg.y = y; }
        if (!s.held) return;
        if (s.step === 0) {
          s.bag = [x, Math.max(h * 0.16, Math.min(bowl.y - 50 * u, y))];
          const over = Math.abs(x - bowl.x) < bowl.rx * 0.85 && y < bowl.y - 20 * u;
          if (over) { const d = Math.abs(x - px); if (d > 0.5) { s.flour = Math.min(1, s.flour + d / (560 * u)); if (Math.random() < 0.6) s.puffs.push({ x: x + (Math.random() - 0.5) * 20 * u, y: s.bag[1] + 30 * u, at: s.t, c: 1 }); if (Math.random() < 0.08) sfx.pour?.(); if (s.flour >= 1) finish(s.t - s.t0 < 7 ? 3 : s.t - s.t0 < 12 ? 2 : 1); } }
        }
        if (s.step === 3 && Math.hypot((x - bowl.x) / bowl.rx, (y - bowl.y) / bowl.ry) < 1.2) {
          const a = Math.atan2(y - bowl.y, x - bowl.x);
          if (s.lastA !== null) { let d = a - s.lastA; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; s.stir += Math.abs(d); if (s.stir > 6.283 * 3.4) finish(s.t - s.t0 < 7 ? 3 : s.t - s.t0 < 12 ? 2 : 1); }
          s.lastA = a; s.spoon = [x, y];
        }
        if (s.step === 4 && Math.abs(x - board.x) < board.w / 2 && Math.abs(y - board.y) < board.h / 2) {
          s.pin = [x, y]; if (s.lastY != null) { s.roll = Math.min(1, s.roll + Math.abs(y - s.lastY) / (650 * u)); if (s.roll >= 1) finish(s.t - s.t0 < 7 ? 3 : s.t - s.t0 < 12 ? 2 : 1); } s.lastY = y;
        }
        if (s.paint) { const c = s.cookies[s.paint.i], [px2, py2] = laid(c); s.paint.cur.pts.push([(x - px2) / (28 * u * 1.3), (y - py2) / (28 * u * 1.3)]); }
      },
      up() {
        const s = S.current; s.held = false; s.lastA = null; s.lastY = null; s.paint = null; s.pin = null;
        if (s.locked) { s.drag = null; s.egg = null; return; }
        if (s.egg) {
          const e = s.egg; s.egg = null;
          const ok = Math.abs(e.x - bowl.x) < bowl.rx * 0.9 && Math.abs(e.y - (bowl.y - bowl.ry * 0.5)) < 50 * u;
          if (ok) { s.eggs += 1; s.cracks.push({ x: e.x, y: bowl.y - bowl.ry * 0.5, at: s.t }); sfx.thud(); burst(e.x, bowl.y, '#ffd34e', 8); if (s.eggs >= 2) setTimeout(() => finish(s.miss === 0 ? 3 : s.miss === 1 ? 2 : 1), 900); }
          else { s.miss += 1; s.splats.push({ x: e.x, y: Math.max(e.y, h * 0.66), at: s.t }); sfx.no(); }
          return;
        }
        const d = s.drag; s.drag = null; if (!d) return;
        if (s.step === 2 && Math.hypot((d.x - bowl.x) / bowl.rx, (d.y - bowl.y) / (bowl.ry * 1.8)) < 1) { s.tray.splice(d.q, 1); s.puffs.push({ x: bowl.x, y: bowl.y, at: s.t, c: 1 }); sfx.pop(); burst(bowl.x, bowl.y, '#fff'); if (!s.tray.length) finish(3); }
        if (s.step === 5) {
          const inside = Math.abs(d.x - board.x) < board.w / 2 - 24 * u && Math.abs(d.y - board.y) < board.h / 2 - 24 * u;
          const clear = s.cookies.every((c) => Math.hypot(c.x - d.x, c.y - d.y) > 56 * u);
          if (inside && clear && s.cookies.length < 12) { s.cookies.push({ shape: d.name, x: d.x, y: d.y, rot: (Math.random() - 0.5) * 0.5, at: s.t, strokes: [], spr: [] }); sfx.thud(); burst(d.x, d.y, '#ffe9bf'); sync(); } else sfx.no();
        }
      },
      frame(t, dt) {
        const s = S.current; s.t = t;
        if (s.step === 6 && s.baking) { s.bake = Math.min(BAKE, s.bake + dt); if (s.bake >= BAKE) { s.baking = false; s.res = 'dark'; s.level = 1; sfx.no(); sync(); } }
        const level = s.step >= 7 ? s.level : s.step === 6 ? s.bake / BAKE : 0;
        // ---------- kitchen ----------
        const wl = g.createLinearGradient(0, 0, 0, h * 0.62); wl.addColorStop(0, '#f6ead3'); wl.addColorStop(1, '#e7d2ae'); g.fillStyle = wl; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(120,150,150,.28)'; g.lineWidth = 1.5; for (let y = 0, r = 0; y < h * 0.62; y += 30 * u, r++) for (let x = -(r % 2) * 30 * u; x < w; x += 60 * u) g.strokeRect(x, y, 60 * u, 30 * u);
        // window
        const wx = w * 0.06, wy = h * 0.05, ww = 96 * u, wh = 116 * u; box(g, wx, wy, ww, wh, [ww / 2, ww / 2, 6, 6], '#fbf3e3');
        const sk = g.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#16224e'); sk.addColorStop(1, '#6a7cb8'); g.save(); g.beginPath(); g.roundRect(wx + 7 * u, wy + 7 * u, ww - 14 * u, wh - 14 * u, [ww / 2, ww / 2, 3, 3]); g.clip(); g.fillStyle = sk; g.fillRect(wx, wy, ww, wh); for (let i = 0; i < 18; i++) oval(g, wx + ((i * 47) % 80) * u + 8 * u, wy + ((i * 29 + t * 16) % 100) * u + 6 * u, 1.3, 1.3, '#fff'); g.restore(); g.strokeStyle = '#fbf3e3'; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(wx + ww / 2, wy + 8 * u); g.lineTo(wx + ww / 2, wy + wh - 6 * u); g.stroke();
        // hanging pans + shelf of jars
        g.strokeStyle = '#6b5240'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h * 0.02); g.stroke(); box(g, w * 0.34, h * 0.02, w * 0.32, 5 * u, 2, '#6b5240');
        [[0.38, 22], [0.46, 16], [0.54, 18], [0.62, 14]].forEach(([p, r], i) => { g.strokeStyle = '#6b5240'; g.beginPath(); g.moveTo(w * p, h * 0.02 + 5 * u); g.lineTo(w * p, h * 0.02 + 20 * u); g.stroke(); oval(g, w * p, h * 0.02 + (28 + r * 0.3) * u, r * u, r * u * 0.9, ['#9aa7b3', '#b87333', '#9aa7b3', '#b87333'][i]); oval(g, w * p, h * 0.02 + (28 + r * 0.3) * u, r * u * 0.7, r * u * 0.62, 'rgba(0,0,0,.18)'); });
        box(g, w * 0.7, h * 0.2, w * 0.26, 6 * u, 3, '#8a5a38'); ['#c9354c', '#3f9b62', '#e6b845'].forEach((c, i) => { box(g, w * 0.72 + i * w * 0.08, h * 0.2 - 34 * u, 28 * u, 34 * u, [4, 4, 2, 2], 'rgba(255,255,255,.55)'); box(g, w * 0.72 + i * w * 0.08 + 3 * u, h * 0.2 - 20 * u, 22 * u, 18 * u, 2, c); box(g, w * 0.72 + i * w * 0.08 - 1 * u, h * 0.2 - 40 * u, 30 * u, 7 * u, 3, '#8a5a38'); });
        // counter
        const cs = g.createLinearGradient(0, h * 0.62, 0, h); cs.addColorStop(0, '#c4915f'); cs.addColorStop(0.08, '#a8764a'); cs.addColorStop(1, '#5a3220'); g.fillStyle = cs; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = 'rgba(255,235,200,.4)'; g.fillRect(0, h * 0.62, w, 5 * u);
        g.fillStyle = 'rgba(201,53,76,.16)'; for (let x = 0; x < w; x += 40 * u) for (let r = 0; r < 3; r++) if ((x / (40 * u) + r) % 2 < 1) g.fillRect(x, h * 0.64 + r * 40 * u, 40 * u, 40 * u);
        g.strokeStyle = 'rgba(30,10,2,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * 0.93); g.lineTo(w, h * 0.93); g.stroke();
        // ---------- the work ----------
        const bowlDraw = () => {
          oval(g, bowl.x, bowl.y + bowl.ry * 1.55, bowl.rx * 1.05, bowl.ry * 0.5, 'rgba(40,20,8,.3)');
          g.beginPath(); g.moveTo(bowl.x - bowl.rx, bowl.y); g.bezierCurveTo(bowl.x - bowl.rx, bowl.y + bowl.ry * 2.4, bowl.x + bowl.rx, bowl.y + bowl.ry * 2.4, bowl.x + bowl.rx, bowl.y); g.closePath();
          const bg = g.createLinearGradient(bowl.x - bowl.rx, 0, bowl.x + bowl.rx, 0); bg.addColorStop(0, '#d9a2a6'); bg.addColorStop(0.35, '#fbe6e6'); bg.addColorStop(1, '#c98a92'); g.fillStyle = bg; g.fill();
          g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(bowl.x, bowl.y + bowl.ry * 1.2, bowl.rx * 0.72, bowl.ry * 0.6, 0, 0.3, 2.8); g.stroke();
          oval(g, bowl.x, bowl.y, bowl.rx, bowl.ry, '#f3d9da'); oval(g, bowl.x, bowl.y + 4 * u, bowl.rx - 10 * u, bowl.ry - 8 * u, '#b88890');
          let fill = 0, col = '#f7efe0';
          if (s.step === 0) { fill = s.flour * 0.5; col = '#fffdf6'; }
          else if (s.step === 1) { fill = 0.5; col = '#fffdf6'; } else if (s.step >= 2) { fill = 0.62; col = s.step === 2 ? '#f7ecc8' : mix('#f7ecc8', '#e8c98a', Math.min(1, s.stir / 21)); }
          if (fill > 0) { g.save(); g.beginPath(); g.ellipse(bowl.x, bowl.y + 4 * u, bowl.rx - 10 * u, bowl.ry - 8 * u, 0, 0, 7); g.clip(); g.fillStyle = col; g.fillRect(bowl.x - bowl.rx, bowl.y + bowl.ry * (0.9 - fill * 2), bowl.rx * 2, bowl.ry * 2);
            if (s.step >= 1) { const yolks = s.step === 1 ? s.eggs : 2; for (let i = 0; i < yolks; i++) { const k = s.step >= 3 ? 0.6 : 1; oval(g, bowl.x + (i ? 36 : -30) * u * k, bowl.y + 6 * u, 16 * u * k, 9 * u * k, '#ffb92e'); oval(g, bowl.x + (i ? 36 : -30) * u * k - 4 * u, bowl.y + 3 * u, 4 * u, 2.4 * u, 'rgba(255,255,255,.7)'); } }
            if (s.step === 3) { g.strokeStyle = 'rgba(160,110,50,.4)'; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(bowl.x, bowl.y + 4 * u, bowl.rx * 0.5, bowl.ry * 0.5, 0, s.stir * 1.4, s.stir * 1.4 + 4.6); g.stroke(); }
            g.restore(); }
          if (s.step === 0) { const my = bowl.y + bowl.ry * 0.9 - 0.5 * 2 * bowl.ry; g.strokeStyle = 'rgba(80,40,30,.5)'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(bowl.x - bowl.rx + 12 * u, my); g.lineTo(bowl.x + bowl.rx - 12 * u, my); g.stroke(); g.setLineDash([]); }
        };
        if (s.step <= 3) {
          bowlDraw();
          // step gauge
          const gauge = s.step === 0 ? s.flour : s.step === 3 ? Math.min(1, s.stir / 21) : s.step === 1 ? s.eggs / 2 : 1 - s.tray.length / 4;
          g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.roundRect(cx - 90 * u, bowl.y + bowl.ry * 2.65, 180 * u, 10 * u, 5); g.fill(); g.fillStyle = '#e6a93a'; g.beginPath(); g.roundRect(cx - 90 * u, bowl.y + bowl.ry * 2.65, 180 * u * gauge, 10 * u, 5); g.fill();
        }
        if (s.step === 0) {
          const bx = s.bag?.[0] ?? w * 0.78, by = s.bag?.[1] ?? h * 0.26, over = s.bag && Math.abs(bx - bowl.x) < bowl.rx * 0.85, ang = over ? -1.05 + Math.sin(t * 20) * 0.08 : -0.2 + Math.sin(t * 2) * 0.04;
          g.save(); g.translate(bx, by + (s.bag ? 0 : Math.sin(t * 2) * 4 * u)); g.rotate(ang); g.scale(1.9 * u, 1.9 * u); drawIng(g, 'flour', 1); g.restore();
          if (!s.bag) { g.fillStyle = '#5a2630'; g.font = `700 ${14 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.fillText('hold and shake', bx, by + 70 * u); }
        }
        if (s.step === 1) {
          // basket + eggs + rim marker
          const bx = Math.max(w * 0.16, 66 * u), by = h * 0.8; box(g, bx - 56 * u, by - 12 * u, 112 * u, 46 * u, [4, 4, 14, 14], '#b98250'); g.strokeStyle = '#8a5a38'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(bx - 56 * u + i * 22 * u, by - 12 * u); g.lineTo(bx - 56 * u + i * 22 * u, by + 34 * u); g.stroke(); }
          const left = 2 - s.eggs - (s.egg ? 1 : 0) - s.miss * 0; for (let i = 0; i < Math.max(0, Math.min(2, 2 - s.eggs - (s.egg ? 1 : 0))); i++) { g.save(); g.translate(bx - 18 * u + i * 36 * u, by - 12 * u); g.scale(u * 1.5, u * 1.5); drawIng(g, 'egg', 1); g.restore(); } void left;
          if (!s.egg && s.eggs < 2) { g.fillStyle = '#5a2630'; g.font = `700 ${14 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.fillText('drag an egg', bx, by - 36 * u); }
          const ry = bowl.y - bowl.ry * 0.5, p = 0.5 + 0.5 * Math.sin(t * 5); g.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * p})`; g.lineWidth = 3 * u; g.setLineDash([7, 6]); g.beginPath(); g.ellipse(bowl.x, ry + 6 * u, bowl.rx * 0.8, 14 * u, 0, 0, 7); g.stroke(); g.setLineDash([]);
          s.splats = s.splats.filter((q) => t - q.at < 6); s.splats.forEach((q) => { g.globalAlpha = Math.min(1, 6 - (t - q.at)); oval(g, q.x, q.y, 26 * u, 9 * u, '#fff3c8'); oval(g, q.x + 4 * u, q.y, 9 * u, 5 * u, '#ffb92e'); g.globalAlpha = 1; });
          s.cracks = s.cracks.filter((c) => t - c.at < 1); s.cracks.forEach((c) => { const k = (t - c.at); [-1, 1].forEach((d) => { g.save(); g.translate(c.x + d * (10 + k * 60) * u, c.y - 20 * u + k * k * 120 * u); g.rotate(d * (0.5 + k * 3)); g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(0, 0, 11 * u, 8 * u, 0, 0, Math.PI); g.fillStyle = '#f6e9d2'; g.fill(); g.restore(); }); oval(g, c.x, c.y - 10 * u + Math.min(1, k * 2.5) * 26 * u, 9 * u, 11 * u, `rgba(255,185,46,${1 - k * 0.6})`); });
          if (s.egg) { g.save(); g.translate(s.egg.x, s.egg.y); g.scale(u * 1.8, u * 1.8); drawIng(g, 'egg', 1); g.restore(); }
        }
        if (s.step === 2) {
          const list = s.tray, n = list.length;
          box(g, 0, trayY - 58 * u, w, h - trayY + 58 * u, 0, 'rgba(120,76,48,.96)'); g.fillStyle = 'rgba(255,225,190,.25)'; g.fillRect(0, trayY - 58 * u, w, 2);
          list.forEach((name, i) => { const x = trayX(i, n); g.save(); g.translate(x, trayY + 4 * u); g.scale(u * 1.15, u * 1.15); if (name === 'sugar') { drawIng(g, 'sugar', 0.9); oval(g, 0, -34, 8, 3, '#fff'); } else drawIng(g, 'butter', 0.9); g.restore(); g.fillStyle = '#ffe9d6'; g.font = `600 ${15 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(name === 'sugar' ? 'sugar' : 'butter', x, trayY + 44 * u); });
          if (s.drag) { g.save(); g.translate(s.drag.x, s.drag.y); g.scale(u * 1.3, u * 1.3); drawIng(g, s.drag.name, 1); g.restore(); }
        }
        if (s.step === 3 && s.spoon) { g.save(); g.translate(s.spoon[0], s.spoon[1]); g.rotate(0.5); box(g, -3 * u, -90 * u, 6 * u, 100 * u, 3, '#b8854f'); oval(g, 0, 14 * u, 11 * u, 15 * u, '#c99560'); g.restore(); }
        // board + dough
        if (s.step === 4 || s.step === 5) {
          g.fillStyle = 'rgba(40,20,8,.3)'; g.beginPath(); g.roundRect(board.x - board.w / 2 + 4, board.y - board.h / 2 + 8, board.w, board.h, 22 * u); g.fill();
          box(g, board.x - board.w / 2, board.y - board.h / 2, board.w, board.h, 22 * u, '#d6a56c'); g.strokeStyle = 'rgba(90,50,20,.25)'; g.lineWidth = 1.5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(board.x - board.w / 2 + 12 * u, board.y - board.h / 2 + i * board.h / 6); g.lineTo(board.x + board.w / 2 - 12 * u, board.y - board.h / 2 + i * board.h / 6); g.stroke(); }
          for (let i = 0; i < 60; i++) oval(g, board.x - board.w / 2 + ((i * 97) % 100) / 100 * board.w, board.y - board.h / 2 + ((i * 53) % 100) / 100 * board.h, 1.4, 1.4, 'rgba(255,255,255,.6)');
          const k = s.step === 4 ? ease(s.roll) : 1, dw = lerp(90 * u, board.w - 44 * u, k), dh = lerp(80 * u, board.h - 44 * u, k);
          g.fillStyle = 'rgba(40,20,8,.2)'; g.beginPath(); g.roundRect(board.x - dw / 2 + 3, board.y - dh / 2 + 6, dw, dh, lerp(40 * u, 22 * u, k)); g.fill();
          const dg = g.createLinearGradient(0, board.y - dh / 2, 0, board.y + dh / 2); dg.addColorStop(0, '#f6e4b8'); dg.addColorStop(1, '#e4c88e'); g.fillStyle = dg; g.beginPath(); g.roundRect(board.x - dw / 2, board.y - dh / 2, dw, dh, lerp(44 * u, 22 * u, k)); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.stroke();
          if (s.step === 4) { const pin = s.pin || [board.x, board.y - board.h / 2 - 20 * u]; g.save(); g.translate(pin[0], pin[1]); box(g, -70 * u, -10 * u, 140 * u, 20 * u, 10 * u, '#c99560'); box(g, -70 * u, -10 * u, 140 * u, 6 * u, 4, '#e6b883'); box(g, -92 * u, -5 * u, 26 * u, 10 * u, 5, '#a8764a'); box(g, 66 * u, -5 * u, 26 * u, 10 * u, 5, '#a8764a'); g.restore(); }
        }
        const n = s.cookies.length;
        if (s.step === 5) {
          s.cookies.forEach((c) => { const age = t - c.at, k = age < 0.3 ? 0.7 + ease(age / 0.3) * 0.3 : 1; g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.scale(k, k); shapePath(g, c.shape, 28 * u); g.fillStyle = '#d9bd80'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(120,80,30,.4)'; g.stroke(); g.restore(); });
          box(g, 0, trayY - 58 * u, w, h - trayY + 58 * u, 0, 'rgba(120,76,48,.96)'); g.fillStyle = 'rgba(255,225,190,.25)'; g.fillRect(0, trayY - 58 * u, w, 2);
          SHAPES.forEach((nm, i) => { const x = trayX(i, 5); g.save(); g.translate(x, trayY + 6 * u); g.scale(u, u); drawCutter(g, nm, 24); g.restore(); g.fillStyle = '#ffe9d6'; g.font = `600 ${15 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(nm, x, trayY + 44 * u); });
          if (s.drag) { g.save(); g.translate(s.drag.x, s.drag.y); g.scale(u * 1.1, u * 1.1); shapePath(g, s.drag.name, 28); g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(); drawCutter(g, s.drag.name, 28); g.restore(); }
        }
        // oven
        if (s.step === 6) {
          const ow = Math.min(w * 0.9, 460 * u), oh = h * 0.5, ox = cx - ow / 2, oy = h * 0.14;
          box(g, ox, oy, ow, oh, 18 * u, '#cfd6dd'); box(g, ox + 8 * u, oy + 8 * u, ow - 16 * u, 30 * u, 10 * u, '#aeb8c2');
          for (let i = 0; i < 4; i++) { oval(g, ox + ow * (0.2 + i * 0.2), oy + 23 * u, 9 * u, 9 * u, '#7c8793'); oval(g, ox + ow * (0.2 + i * 0.2), oy + 23 * u, 3 * u, 3 * u, '#e7eef4'); }
          const wx2 = ox + 22 * u, wy2 = oy + 56 * u, ww2 = ow - 44 * u, wh2 = oh - 80 * u;
          box(g, wx2, wy2, ww2, wh2, 12 * u, '#2a1008'); glow(g, cx, wy2 + wh2 * 0.6, ww2 * 0.7, '255,150,50', 0.5 + 0.1 * Math.sin(t * 6));
          g.save(); g.beginPath(); g.roundRect(wx2, wy2, ww2, wh2, 12 * u); g.clip();
          const sx = ww2 / board.w, sy = wh2 * 0.7 / board.h; box(g, wx2 + 10 * u, wy2 + wh2 * 0.8, ww2 - 20 * u, 8 * u, 3, '#9aa3ab');
          s.cookies.forEach((c) => { const px = wx2 + ww2 / 2 + (c.x - board.x) * sx, py = wy2 + wh2 * 0.46 + (c.y - board.y) * sy; g.save(); g.translate(px, py); g.rotate(c.rot); shapePath(g, c.shape, 28 * u * Math.min(sx, 1.2) * 0.95); g.fillStyle = bakeColor(level); g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(60,30,10,.35)'; g.stroke(); g.restore(); });
          g.restore();
          const bx = cx - 150 * u, by = oy + oh + 34 * u, bw = 300 * u;
          box(g, bx, by, bw, 14 * u, 7 * u, '#5a3a2a'); box(g, bx + (GOLD[0] / BAKE) * bw, by, ((GOLD[1] - GOLD[0]) / BAKE) * bw, 14 * u, 7 * u, '#e6b845'); oval(g, bx + (s.bake / BAKE) * bw, by + 7 * u, 9 * u, 9 * u, '#fff'); g.strokeStyle = '#5a2630'; g.lineWidth = 2; g.stroke();
          g.fillStyle = '#5a2630'; g.font = `600 ${13 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.fillText('raw', bx + 14 * u, by + 34 * u); g.fillText('golden', bx + ((GOLD[0] + GOLD[1]) / 2 / BAKE) * bw, by + 34 * u); g.fillText('burnt', bx + bw - 18 * u, by + 34 * u);
        }
        if (s.step === 7) {
          box(g, tr.x - tr.w / 2, tr.y - tr.h / 2, tr.w, tr.h, 16 * u, '#aeb7c0'); box(g, tr.x - tr.w / 2 + 8 * u, tr.y - tr.h / 2 + 8 * u, tr.w - 16 * u, tr.h - 16 * u, 10 * u, '#c9d1d8');
          s.cookies.forEach((c) => drawBaked(g, c, laid(c), 28 * u * 1.3, level, u * 1.3, t, c.shape));
          box(g, 0, trayY - 58 * u, w, h - trayY + 58 * u, 0, 'rgba(120,76,48,.96)'); g.fillStyle = 'rgba(255,225,190,.25)'; g.fillRect(0, trayY - 58 * u, w, 2);
          for (let i = 0; i < 6; i++) { const x = paletteX(i), on = i === 5 ? s.tool === 'spr' : s.tool === 'ice' && s.color === i; g.save(); g.translate(x, trayY + (on ? -8 : 0) * u); g.scale(u, u);
            if (i < 5) { g.beginPath(); g.moveTo(-14, -26); g.lineTo(14, -26); g.lineTo(5, 20); g.lineTo(-5, 20); g.closePath(); g.fillStyle = ICING[i]; g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-10, -26, 5, 40); oval(g, 0, 24, 3, 4, ICING[i]); }
            else { box(g, -13, -26, 26, 46, [6, 6, 4, 4], '#fff1de'); box(g, -13, -26, 26, 10, 4, '#c9354c'); SPR.forEach((c, k) => oval(g, -7 + (k % 3) * 7, -8 + ((k / 3) | 0) * 12, 2.4, 2.4, c)); }
            if (on) { g.strokeStyle = '#ffd36b'; g.lineWidth = 3; g.beginPath(); g.arc(0, -2, 34, 0, 7); g.stroke(); } g.restore(); }
        }
        if (s.step >= 8) {
          oval(g, cx, h * 0.52, 150 * u, 64 * u, 'rgba(40,20,8,.35)'); oval(g, cx, h * 0.5, 150 * u, 62 * u, '#fbf3e4'); oval(g, cx, h * 0.5, 120 * u, 46 * u, '#f1e2c8'); g.strokeStyle = '#d8b25a'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, h * 0.5, 148 * u, 60 * u, 0, 0, 7); g.stroke();
          s.cookies.forEach((c, i) => { const [px, py] = cookieAtPlate(i, n), pulse = s.plateTap === i ? 1 + 0.12 * Math.sin(t * 8) : 1; drawBaked(g, c, [px, py], 26 * u * pulse, level, u, t, c.shape); });
          const gx = cx + 150 * u, gy = h * 0.5; box(g, gx - 16 * u, gy - 46 * u, 32 * u, 56 * u, [4, 4, 10, 10], 'rgba(200,225,245,.6)'); box(g, gx - 14 * u, gy - 26 * u, 28 * u, 34 * u, [2, 2, 8, 8], '#fffdf6');
          for (let i = 0; i < 12; i++) { const q = (t * 0.2 + i / 12) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx + Math.sin(i * 2.4 + t) * 130 * u, h * 0.42 - q * 180 * u, (5 + (i % 3) * 2) * u, i % 2 ? '#ff7f9c' : '#e0405c'); g.restore(); }
        }
        // puffs (flour clouds / sprinkles)
        s.puffs = s.puffs.filter((p) => { const age = t - p.at; if (age > 0.9) return false; p.y += 30 * u * dt * (p.c ? 1 : 2); oval(g, p.x, p.y, (4 + age * 14) * u, (4 + age * 14) * u, p.c ? `rgba(255,255,255,${0.55 * (1 - age / 0.9)})` : `hsla(${(p.x * 3) % 360},90%,65%,${1 - age / 0.9})`); return true; });
        s.sparks = s.sparks.filter((p) => { const age = t - p.at; if (age > 0.6) return false; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; oval(g, p.x, p.y, 3 * u * (1 - age / 0.6), 3 * u * (1 - age / 0.6), p.c); return true; });
        // the two of us cheer from the corners
        if (s.step < 8 && ![2, 5, 7].includes(s.step)) {
          const re = s.react, rk = re ? Math.max(0, 1 - (t - re.at) / 1.4) : 0, bob = -Math.abs(Math.sin((t - re?.at || 0) * 9)) * 24 * u * rk;
          standing(g, 'her', w * 0.09, h * 0.985 + bob, 0.22 * u, t, { happy: rk > 0 }); standing(g, 'him', w * 0.91, h * 0.985 + bob * 0.8, 0.22 * u, t, { happy: rk > 0 });
        }
      },
    };
  }, []);

  const { step, count, res, color, tool, splash, stars, ci, ready } = hud;
  const total = stars.reduce((a, b) => a + b, 0), max = Math.max(1, stars.length * 3);
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Bake cookies. Follow each step." />
      </div>
      {step < 8 && (
        <div className="ck2-banner">
          <b className="ck2-n">{step + 1}</b>
          <div><h3>{STEPS[step][0]}</h3><p>{step === 6 && res ? (res === 'golden' ? 'Golden. Perfect.' : res === 'raw' ? 'Still doughy. Bake again?' : 'A bit dark. Bake again?') : STEPS[step][1]}</p></div>
          <div className="ck2-dots" aria-hidden="true">{STEPS.map((_, i) => <i key={i} className={i < stars.length ? 'done' : i === step ? 'now' : ''} />)}</div>
        </div>
      )}
      {splash && (
        <div className="ck2-splash" key={splash.key} role="status">
          <div className="ck2-stars">{[1, 2, 3].map((i) => <span key={i} className={i <= splash.n ? 'on' : ''} style={{ '--d': `${i * 0.14}s` }}>★</span>)}</div>
          <strong>{PRAISE[splash.n]}</strong>
        </div>
      )}
      {step === 5 && count >= 6 && !splash && <button type="button" className="ck2-btn" onClick={() => act('oven')}>into the oven</button>}
      {step === 6 && !res && !splash && <button type="button" className="ck2-btn" onClick={() => act('out')}>take them out</button>}
      {step === 6 && res && !splash && <div className="ck2-row">{res !== 'golden' && <button type="button" onClick={() => act('retry')}>bake again</button>}<button type="button" className="go" onClick={() => act('next')}>{res === 'golden' ? 'let’s decorate' : 'keep them'}</button></div>}
      {step === 7 && ready && !splash && <button type="button" className="ck2-btn" style={{ bottom: 'calc(max(18px,env(safe-area-inset-bottom)) + 150px)' }} onClick={() => act('serve')}>ta-da!</button>}
      {step >= 8 && (
        <>
          <div className="ck2-final" role="status"><div className="ck2-stars big">{[1, 2, 3].map((i) => <span key={i} className={total / max >= i / 3 - 0.12 ? 'on' : ''} style={{ '--d': `${i * 0.2}s` }}>★</span>)}</div><strong>{total / max > 0.85 ? 'Master baker!' : total / max > 0.6 ? 'Lovely batch!' : 'Delicious anyway!'}</strong><small>Tap a cookie. Then eat it.</small></div>
          <MilestoneNote text={text} at={ci} label="inside the cookie" />
          <button type="button" className="fx-btn top-btn" style={{ top: 'auto', bottom: 'calc(max(18px,env(safe-area-inset-bottom)) + 130px)' }} onClick={again}>bake again</button>
          <LeaveNote onWish={onWish} game="baking cookies" /><EndNotes text={text} fallback="Warm cookies. Cold nose. You." sign={sign || 'me'} />
        </>
      )}
    </div>
  );
}

function drawBaked(g, c, [px, py], r, level, u, t, shape) {
  g.save(); g.translate(px, py); g.rotate(c.rot);
  shapePath(g, shape, r * 1.0); g.fillStyle = 'rgba(30,12,4,.25)'; g.save(); g.translate(2, 4); g.fill(); g.restore();
  shapePath(g, shape, r); g.fillStyle = bakeColor(level); g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(60,30,10,.4)'; g.stroke();
  g.save(); shapePath(g, shape, r); g.clip(); g.lineCap = 'round'; g.lineJoin = 'round';
  c.strokes.forEach((st) => { g.strokeStyle = st.color; g.lineWidth = r * 0.2; g.beginPath(); st.pts.forEach(([x, y], i) => (i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r))); g.stroke(); });
  g.restore(); g.restore(); void t;
}
