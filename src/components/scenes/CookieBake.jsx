import { useRef, useState } from 'react';
import { ease, glow, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { MilestoneNote, LeaveNote } from './NoteBits';
import { box } from './people';

const ING = ['flour', 'sugar', 'butter', 'egg', 'chocolate chips'];
const SHAPES = ['star', 'heart', 'tree', 'round', 'ginger'];
const ICING = ['#ffffff', '#ff9db8', '#d9344c', '#3f9b62', '#4a9fd8'];
const HINT = ['Drag each ingredient into the bowl.', 'Stir. Round and round.', 'Drag cutters onto the dough. 6 or more.', 'Watch the colour. Take them out when golden.', 'Pick a colour. Draw on the cookies.', 'Tap a cookie to read it.'];
const BAKE = 9; // seconds for a full bake
const GOLD = [4.6, 6.6];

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

const fresh = () => ({ stage: 0, added: [], stir: 0, last: null, cookies: [], bake: 0, baking: false, bakeDone: null, tray: null, color: 0, painting: null, ci: -1, drag: null, sparks: [], t: 0, plateTap: -1, doughPulse: 0 });

export function CookieBake({ text, sign, onWish }) {
  const [hud, setHud] = useState({ stage: 0, count: 0, res: '', color: 0, ci: -1, ready: false });
  const S = useRef(fresh());
  const sync = () => { const s = S.current; setHud({ stage: s.stage, count: s.cookies.length, res: s.res || '', color: s.color, ci: s.plateTap, ready: s.cookies.filter((c) => c.strokes.length).length >= Math.min(3, s.cookies.length) }); };
  const again = () => { const t = S.current.t; S.current = { ...fresh(), t }; sync(); };
  const act = (what) => {
    const s = S.current;
    if (what === 'oven' && s.stage === 2 && s.cookies.length >= 6) { s.stage = 3; s.bake = 0; s.baking = true; s.res = ''; sfx.pick(); }
    if (what === 'out' && s.stage === 3 && s.baking) {
      s.baking = false; const sec = s.bake;
      s.res = sec < GOLD[0] ? 'raw' : sec <= GOLD[1] ? 'golden' : 'dark'; s.level = sec / BAKE;
      if (s.res === 'golden') sfx.ding(); else sfx.no();
    }
    if (what === 'retry' && s.stage === 3) { s.bake = 0; s.baking = true; s.res = ''; sfx.pick(); }
    if (what === 'keep' && s.stage === 3) { s.stage = 4; sfx.pick(); }
    if (what === 'golden' && s.stage === 3) { s.stage = 4; sfx.chime(); }
    if (what === 'plate' && s.stage === 4) { s.stage = 5; sfx.jingle(); }
    sync();
  };
  const setColor = (k) => { S.current.color = k; sfx.pick(); sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(1.5, Math.min(w / 390, h / 720));
    const cx = w / 2, bowl = { x: cx, y: h * 0.44, rx: Math.min(150 * u, w * 0.36), ry: 62 * u };
    const slab = { x: cx, y: h * 0.4, w: Math.min(w * 0.88, 480 * u), h: Math.min(h * 0.4, 300 * u) };
    const trayY = h * 0.84;
    const items = () => (S.current.stage === 0 ? ING.filter((n) => !S.current.added.includes(n)) : SHAPES);
    const itemX = (i, n) => cx + (i - (n - 1) / 2) * Math.min(76 * u, (w - 30) / n);
    const burst = (x, y, c = '#fff2b8') => { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; S.current.sparks.push({ x, y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80 - 30, at: S.current.t, c }); } };
    const cookieAtPlate = (i, n) => { const a = (i / n) * 6.283 + 0.4, ring = i % 2 ? 0.55 : 1; return [cx + Math.cos(a) * 92 * u * ring * (n > 5 ? 1.1 : 1), h * 0.5 + Math.sin(a) * 36 * u * ring * (n > 5 ? 1.1 : 1) * 1.3]; };
    const tray = () => ({ x: cx, y: h * 0.45, w: Math.min(w * 0.9, 480 * u), h: Math.min(h * 0.46, 330 * u) });
    const laid = (c) => { const k = (S.current.stage >= 4 ? 1.3 : 1), tr = tray(); return [cx + (c.x - slab.x) * k * (tr.w / slab.w), tr.y + (c.y - slab.y) * k * (tr.h / slab.h)]; };
    const sizeK = () => (S.current.stage >= 4 ? 1.3 : 1);
    return {
      down(x, y) {
        const s = S.current;
        if (s.stage === 0 || s.stage === 2) {
          const list = items(), n = list.length;
          const q = list.findIndex((_, i) => Math.abs(x - itemX(i, n)) < 38 * u && Math.abs(y - trayY) < 48 * u);
          if (q >= 0) { s.drag = { name: list[q], x, y }; sfx.pick(); }
        }
        if (s.stage === 1) s.last = null;
        if (s.stage === 4) { s.painting = null; const i = s.cookies.findIndex((c) => { const [px, py] = laid(c); return Math.hypot(px - x, py - y) < 34 * u * sizeK(); }); if (i >= 0) { s.painting = { i, pts: [[x, y]] }; } }
        if (s.stage === 5) { const n = s.cookies.length; const i = s.cookies.findIndex((c, k) => { const [px, py] = cookieAtPlate(k, n); return Math.hypot(px - x, py - y) < 40 * u; }); if (i >= 0) { s.plateTap = i; sfx.chime(); burst(...cookieAtPlate(i, n)); sync(); } }
      },
      move(x, y) {
        const s = S.current;
        if (s.drag) { s.drag.x = x; s.drag.y = y; }
        if (s.stage === 1 && s.last !== undefined && s.held) {
          const a = Math.atan2(y - bowl.y, x - bowl.x);
          if (s.last !== null && Math.hypot((x - bowl.x) / bowl.rx, (y - bowl.y) / bowl.ry) < 1.15) { let d = a - s.last; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; s.stir += Math.abs(d); if (s.stir > 6.283 * 3.2) { s.stage = 2; sfx.pop(); burst(cx, bowl.y); sync(); } }
          s.last = a; s.spoon = [x, y];
        }
        if (s.painting) { const p = s.painting, c = s.cookies[p.i]; const [px, py] = laid(c); p.pts.push([x, y]); if (!p.cur) { p.cur = { color: ICING[s.color], pts: [] }; c.strokes.push(p.cur); sync(); } p.cur.pts.push([(x - px) / (28 * u * sizeK()), (y - py) / (28 * u * sizeK())]); }
      },
      up() {
        const s = S.current, d = s.drag; s.held = false; s.drag = null; s.painting = null;
        if (!d) return;
        if (s.stage === 0 && Math.hypot((d.x - bowl.x) / bowl.rx, (d.y - bowl.y) / (bowl.ry * 1.8)) < 1) { s.added.push(d.name); sfx.pour?.() ?? sfx.pop(); burst(bowl.x, bowl.y, '#fff'); if (s.added.length >= ING.length) { s.stage = 1; s.last = null; sync(); } }
        if (s.stage === 2) {
          const inside = Math.abs(d.x - slab.x) < slab.w / 2 - 22 * u && Math.abs(d.y - slab.y) < slab.h / 2 - 22 * u;
          const clear = s.cookies.every((c) => Math.hypot(c.x - d.x, c.y - d.y) > 56 * u);
          if (inside && clear && s.cookies.length < 12) { s.cookies.push({ shape: d.name, x: d.x, y: d.y, rot: (Math.random() - 0.5) * 0.5, at: s.t, strokes: [], sprinkles: [] }); sfx.thud(); burst(d.x, d.y, '#ffe9bf'); sync(); } else sfx.no();
        }
      },
      held: false,
      frame(t, dt) {
        const s = S.current; s.t = t;
        if (!s.held && s.stage === 1) { /* set by pointer-down below */ }
        // bake clock
        if (s.stage === 3 && s.baking) { s.bake = Math.min(BAKE, s.bake + dt); if (s.bake >= BAKE) { s.baking = false; s.res = 'dark'; s.level = 1; sfx.no(); sync(); } }
        const level = s.stage >= 4 ? s.level ?? 0.5 : s.stage === 3 ? s.bake / BAKE : 0;
        // kitchen
        const wl = g.createLinearGradient(0, 0, 0, h * 0.62); wl.addColorStop(0, '#f3e4cc'); wl.addColorStop(1, '#e2c9a4'); g.fillStyle = wl; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(150,100,60,.15)'; g.lineWidth = 1.5; for (let x = 0; x < w; x += 40 * u) for (let y = 0; y < h * 0.6; y += 40 * u) g.strokeRect(x, y, 40 * u, 40 * u);
        // window with snow
        box(g, w * 0.08, h * 0.06, 90 * u, 100 * u, 8, '#f8eedd'); const wsk = g.createLinearGradient(0, h * 0.06, 0, h * 0.06 + 100 * u); wsk.addColorStop(0, '#16224e'); wsk.addColorStop(1, '#5a6aa6'); box(g, w * 0.08 + 6 * u, h * 0.06 + 6 * u, 78 * u, 88 * u, 4, wsk);
        for (let i = 0; i < 14; i++) oval(g, w * 0.08 + 10 * u + ((i * 53) % 70) * u, h * 0.06 + 10 * u + ((i * 31 + t * 18) % 80) * u, 1.3, 1.3, '#fff');
        const cs = g.createLinearGradient(0, h * 0.62, 0, h); cs.addColorStop(0, '#b98458'); cs.addColorStop(1, '#7a4a2c'); g.fillStyle = cs; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = 'rgba(255,230,190,.35)'; g.fillRect(0, h * 0.62, w, 5 * u);
        // ---------- stage 0/1: bowl ----------
        if (s.stage <= 1) {
          oval(g, bowl.x, bowl.y + bowl.ry * 1.5, bowl.rx * 1.05, bowl.ry * 0.5, 'rgba(40,20,8,.3)');
          g.beginPath(); g.moveTo(bowl.x - bowl.rx, bowl.y); g.bezierCurveTo(bowl.x - bowl.rx, bowl.y + bowl.ry * 2.4, bowl.x + bowl.rx, bowl.y + bowl.ry * 2.4, bowl.x + bowl.rx, bowl.y); g.closePath();
          const bg = g.createLinearGradient(bowl.x - bowl.rx, 0, bowl.x + bowl.rx, 0); bg.addColorStop(0, '#9fc0d9'); bg.addColorStop(0.35, '#e9f3fa'); bg.addColorStop(1, '#8aaac4'); g.fillStyle = bg; g.fill();
          oval(g, bowl.x, bowl.y, bowl.rx, bowl.ry, '#d8e8f3'); oval(g, bowl.x, bowl.y + 4 * u, bowl.rx - 10 * u, bowl.ry - 8 * u, '#7e99b0');
          const fillC = s.stage === 1 ? mix('#fbeccd', '#e8c98a', Math.min(1, s.stir / 19)) : '#f2e0b8';
          if (s.added.length) { g.save(); g.beginPath(); g.ellipse(bowl.x, bowl.y + 4 * u, bowl.rx - 10 * u, bowl.ry - 8 * u, 0, 0, 7); g.clip();
            const sw = Math.sin(s.stir * 1.2 + 1); g.fillStyle = fillC; g.fillRect(bowl.x - bowl.rx, bowl.y - bowl.ry + (1 - s.added.length / 5) * bowl.ry * 1.2, bowl.rx * 2, bowl.ry * 2);
            if (s.added.includes('chocolate chips')) for (let i = 0; i < 18; i++) oval(g, bowl.x + Math.cos(i * 2.3 + s.stir * 0.6) * bowl.rx * 0.55 * ((i % 5) / 5 + 0.3), bowl.y + 4 * u + Math.sin(i * 2.3 + s.stir * 0.6) * bowl.ry * 0.5 * ((i % 5) / 5 + 0.3), 3.4 * u, 2.4 * u, '#4a2814');
            if (s.stage === 1) { g.strokeStyle = 'rgba(160,110,50,.4)'; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(bowl.x, bowl.y + 4 * u, bowl.rx * 0.5, bowl.ry * 0.5, 0, s.stir * 1.4, s.stir * 1.4 + 4.4 * (0.4 + sw * 0.1)); g.stroke(); } g.restore(); }
          if (s.stage === 1 && s.spoon) { g.save(); g.translate(s.spoon[0], s.spoon[1]); g.rotate(0.5); box(g, -3 * u, -90 * u, 6 * u, 100 * u, 3, '#b8854f'); oval(g, 0, 14 * u, 11 * u, 15 * u, '#c99560'); g.restore(); }
          if (s.stage === 1) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.roundRect(cx - 80 * u, bowl.y + bowl.ry * 2.5, 160 * u, 8 * u, 4); g.fill(); g.fillStyle = '#e6a93a'; g.beginPath(); g.roundRect(cx - 80 * u, bowl.y + bowl.ry * 2.5, 160 * u * Math.min(1, s.stir / 20), 8 * u, 4); g.fill(); }
        }
        // ---------- stage 2: dough slab ----------
        if (s.stage === 2) {
          g.fillStyle = 'rgba(40,20,8,.3)'; g.beginPath(); g.roundRect(slab.x - slab.w / 2 + 4, slab.y - slab.h / 2 + 8, slab.w, slab.h, 22 * u); g.fill();
          const dg = g.createLinearGradient(0, slab.y - slab.h / 2, 0, slab.y + slab.h / 2); dg.addColorStop(0, '#f1dcae'); dg.addColorStop(1, '#e0c58c'); g.fillStyle = dg; g.beginPath(); g.roundRect(slab.x - slab.w / 2, slab.y - slab.h / 2, slab.w, slab.h, 22 * u); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; g.stroke();
        }
        // cookies (stages 2–5)
        const n = s.cookies.length;
        if (s.stage >= 2 && s.stage <= 3) { if (s.stage === 3) { /* oven view below */ } else s.cookies.forEach((c) => { const age = t - c.at, k = age < 0.3 ? 0.7 + ease(age / 0.3) * 0.3 : 1; g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.scale(k, k); shapePath(g, c.shape, 28 * u); g.fillStyle = '#d9bd80'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(120,80,30,.4)'; g.stroke(); g.restore(); }); }
        // ---------- stage 3: oven ----------
        if (s.stage === 3) {
          const ow = Math.min(w * 0.9, 460 * u), oh = h * 0.5, ox = cx - ow / 2, oy = h * 0.14;
          box(g, ox, oy, ow, oh, 18 * u, '#cfd6dd'); box(g, ox + 8 * u, oy + 8 * u, ow - 16 * u, 30 * u, 10 * u, '#aeb8c2');
          for (let i = 0; i < 4; i++) { oval(g, ox + ow * (0.2 + i * 0.2), oy + 23 * u, 9 * u, 9 * u, '#7c8793'); oval(g, ox + ow * (0.2 + i * 0.2), oy + 23 * u, 3 * u, 3 * u, '#e7eef4'); }
          const wx = ox + 22 * u, wy = oy + 56 * u, ww = ow - 44 * u, wh = oh - 80 * u;
          box(g, wx, wy, ww, wh, 12 * u, '#2a1008'); glow(g, cx, wy + wh * 0.6, ww * 0.7, '255,150,50', 0.5 + 0.1 * Math.sin(t * 6));
          g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, 12 * u); g.clip();
          const sx = ww / slab.w, sy = wh * 0.7 / slab.h; box(g, wx + 10 * u, wy + wh * 0.8, ww - 20 * u, 8 * u, 3, '#9aa3ab');
          s.cookies.forEach((c) => { const px = wx + ww / 2 + (c.x - slab.x) * sx, py = wy + wh * 0.46 + (c.y - slab.y) * sy; g.save(); g.translate(px, py); g.rotate(c.rot); const r = 28 * u * Math.min(sx, 1.2) * 0.95; shapePath(g, c.shape, r); g.fillStyle = bakeColor(level); g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(60,30,10,.35)'; g.stroke(); g.restore(); });
          g.restore(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.beginPath(); g.roundRect(wx, wy, ww, wh, 12 * u); g.stroke();
          // timer bar with the golden window
          const bx = cx - 150 * u, by = oy + oh + 34 * u, bw = 300 * u;
          box(g, bx, by, bw, 14 * u, 7 * u, '#5a3a2a'); box(g, bx + (GOLD[0] / BAKE) * bw, by, ((GOLD[1] - GOLD[0]) / BAKE) * bw, 14 * u, 7 * u, '#e6b845');
          oval(g, bx + (s.bake / BAKE) * bw, by + 7 * u, 9 * u, 9 * u, '#fff'); g.strokeStyle = '#5a2630'; g.lineWidth = 2; g.stroke();
          g.fillStyle = '#5a2630'; g.font = `600 ${13 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.fillText('raw', bx + 14 * u, by + 34 * u); g.fillText('golden', bx + ((GOLD[0] + GOLD[1]) / 2 / BAKE) * bw, by + 34 * u); g.fillText('burnt', bx + bw - 18 * u, by + 34 * u);
        }
        // ---------- stage 4/5: baked cookies ----------
        if (s.stage === 4) {
          const tr = tray(); box(g, tr.x - tr.w / 2, tr.y - tr.h / 2, tr.w, tr.h, 16 * u, '#aeb7c0'); box(g, tr.x - tr.w / 2 + 8 * u, tr.y - tr.h / 2 + 8 * u, tr.w - 16 * u, tr.h - 16 * u, 10 * u, '#c9d1d8');
          s.cookies.forEach((c) => drawBaked(g, c, laid(c), 28 * u * sizeK(), level, u * sizeK(), t, c.shape));
        }
        if (s.stage === 5) {
          oval(g, cx, h * 0.52, 150 * u, 64 * u, 'rgba(40,20,8,.35)'); oval(g, cx, h * 0.5, 150 * u, 62 * u, '#fbf3e4'); oval(g, cx, h * 0.5, 120 * u, 46 * u, '#f1e2c8'); g.strokeStyle = '#d8b25a'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, h * 0.5, 148 * u, 60 * u, 0, 0, 7); g.stroke();
          s.cookies.forEach((c, i) => { const [px, py] = cookieAtPlate(i, n), pulse = s.plateTap === i ? 1 + 0.12 * Math.sin(t * 8) : 1; drawBaked(g, c, [px, py], 26 * u * pulse, level, u, t, c.shape); });
          // milk glass + steam
          const gx = cx + 150 * u, gy = h * 0.5; box(g, gx - 16 * u, gy - 46 * u, 32 * u, 56 * u, [4, 4, 10, 10], 'rgba(200,225,245,.6)'); box(g, gx - 14 * u, gy - 26 * u, 28 * u, 34 * u, [2, 2, 8, 8], '#fffdf6');
          for (let i = 0; i < 12; i++) { const q = (t * 0.2 + i / 12) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx + Math.sin(i * 2.4 + t) * 130 * u, h * 0.4 - q * 180 * u, (5 + (i % 3) * 2) * u, i % 2 ? '#ff7f9c' : '#e0405c'); g.restore(); }
        }
        // tray + ghost
        if (s.stage === 0 || s.stage === 2) {
          box(g, 0, trayY - 56 * u, w, h - trayY + 56 * u, 0, 'rgba(120,76,48,.96)'); g.fillStyle = 'rgba(255,225,190,.25)'; g.fillRect(0, trayY - 56 * u, w, 2);
          const list = items(), m = list.length;
          list.forEach((name, i) => { const x = itemX(i, m); g.save(); g.translate(x, trayY + 6 * u); g.scale(u, u); if (s.stage === 0) drawIng(g, name, 1); else { g.translate(0, 4); drawCutter(g, name, 24); } g.restore(); g.fillStyle = '#ffe9d6'; g.font = `600 ${15 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(name, x, trayY + 44 * u); });
        }
        if (s.drag) { g.save(); g.translate(s.drag.x, s.drag.y); g.scale(u * 1.1, u * 1.1); g.globalAlpha = 0.95; if (s.stage === 0) drawIng(g, s.drag.name, 1.15); else { shapePath(g, s.drag.name, 28); g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(); drawCutter(g, s.drag.name, 28); } g.restore(); }
        s.sparks = s.sparks.filter((p) => { const age = t - p.at; if (age > 0.6) return false; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; oval(g, p.x, p.y, 3 * u * (1 - age / 0.6), 3 * u * (1 - age / 0.6), p.c); return true; });
      },
    };
  }, []);

  // stirring needs the pointer held; track via DOM events on the canvas wrapper
  const hold = (v) => { S.current.held = v; if (!v) S.current.last = null; };
  const { stage, count, res, color, ci, ready } = hud;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" onPointerDown={() => hold(true)} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Bake cookies. Mix, cut, bake, decorate." />
      </div>
      <div className="gw-hint">{stage === 3 ? (res === 'raw' ? 'Still doughy. Try again.' : res === 'dark' ? 'A bit dark. We eat them anyway.' : res === 'golden' ? 'Golden. Perfect.' : HINT[3]) : HINT[stage]}</div>
      {stage === 2 && count >= 6 && <button type="button" className="fx-btn" onClick={() => act('oven')}>into the oven</button>}
      {stage === 3 && !res && <button type="button" className="fx-btn" onClick={() => act('out')}>take them out</button>}
      {stage === 3 && res === 'golden' && <button type="button" className="fx-btn" onClick={() => act('golden')}>let’s decorate</button>}
      {stage === 3 && (res === 'raw' || res === 'dark') && <div className="ck-row"><button type="button" onClick={() => act('retry')}>bake again</button><button type="button" className="go" onClick={() => act('keep')}>keep them</button></div>}
      {stage === 4 && (
        <>
          <div className="gw-bar" role="radiogroup" aria-label="Icing colour">
            {ICING.map((c, i) => <button key={c} type="button" role="radio" aria-checked={color === i} aria-label={`icing ${i + 1}`} className={color === i ? 'on' : ''} style={{ background: c }} onClick={() => setColor(i)} />)}
          </div>
          {ready && <button type="button" className="fx-btn" style={{ bottom: 'calc(max(26px,env(safe-area-inset-bottom)) + 76px)' }} onClick={() => act('plate')}>ta-da!</button>}
        </>
      )}
      {stage === 5 && <><MilestoneNote text={text} at={ci} label="inside the cookie" /><button type="button" className="fx-btn top-btn" onClick={again}>bake again</button><LeaveNote onWish={onWish} game="baking cookies" /><EndNotes text={text} fallback="Warm cookies. Cold nose. You." sign={sign || 'me'} /></>}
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
