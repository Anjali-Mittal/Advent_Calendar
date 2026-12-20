import { useRef, useState } from 'react';
import { useCanvasScene } from './scenes/useCanvasScene';

// A painted bouquet of rhododendrons, hydrangeas and peonies in kraft paper.
// Same dusk room as the birthday scene: warm glow, bokeh, string lights. Touch the buds and they bloom.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c, k = 1, a = 1) => `rgba(${clamp(c[0] * k, 0, 255) | 0},${clamp(c[1] * k, 0, 255) | 0},${clamp(c[2] * k, 0, 255) | 0},${a})`;
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

let AC = null;
function tone(freqs, dur = 0.6, gain = 0.05) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.08; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
function glowDot(ctx, x, y, r, c, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function sparkle(ctx, x, y, s, a, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalCompositeOperation = 'lighter';
  glowDot(ctx, 0, 0, s * 2.4, '255,226,170', 0.5 * a); ctx.globalCompositeOperation = 'source-over'; ctx.beginPath();
  ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s); ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s);
  ctx.fillStyle = `rgba(255,243,200,${a})`; ctx.fill(); ctx.restore();
}

function mk(size, k) { const cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(size * k); const c = cv.getContext('2d'); c.scale(k, k); c.translate(size / 2, size / 2); return [cv, c]; }

function leaf(c, x, y, len, wid, ang, dark = 1) {
  c.save(); c.translate(x, y); c.rotate(ang);
  const g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, rgb([24, 62, 34], dark)); g.addColorStop(0.5, rgb([46, 100, 52], dark)); g.addColorStop(1, rgb([96, 150, 82], dark));
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * 0.72, 0, -len); c.bezierCurveTo(-wid * 0.9, -len * 0.72, -wid, -len * 0.25, 0, 0);
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 6; c.fillStyle = g; c.fill(); c.shadowBlur = 0;
  c.save(); c.clip(); c.fillStyle = 'rgba(0,20,10,.24)'; c.fillRect(0, -len, wid * 1.3, len); c.restore();
  c.strokeStyle = 'rgba(200,228,160,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -len * 0.92); c.stroke();
  c.restore();
}

function hydrangea(R, seed, k) {
  const S = R * 2 + 24, [cv, c] = mk(S, k), r = mulberry(seed), N = 150, items = [];
  for (let i = 0; i < N; i++) { const q = Math.sqrt((i + 0.5) / N), a = i * 2.39996 + r() * 0.2, d = q * R * 0.93; items.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, d: q, rot: r() * TAU, m: r() }); }
  items.sort((a, b) => b.d - a.d);
  const blue = [100, 146, 228], peri = [138, 150, 240], lav = [180, 152, 228], pale = [205, 218, 248];
  items.forEach((it) => {
    const fs = R * (0.205 - 0.04 * it.d) * (0.9 + it.m * 0.25), nz = Math.sqrt(1 - it.d * it.d * 0.8), lx = -(it.x / R) * 0.5 - (it.y / R) * 0.6;
    const light = clamp(0.62 + 0.34 * nz + 0.22 * lx, 0.45, 1.2), base = it.m < 0.5 ? mix(blue, peri, it.m * 2) : mix(peri, lav, (it.m - 0.5) * 2);
    for (let p = 0; p < 4; p++) {
      const a = it.rot + (p * TAU) / 4, px = it.x + Math.cos(a) * fs * 0.42, py = it.y + Math.sin(a) * fs * 0.42;
      const g = c.createRadialGradient(px, py, 0, px, py, fs * 0.62); g.addColorStop(0, rgb(mix(base, pale, 0.35), light)); g.addColorStop(1, rgb(base, light * 0.8));
      c.beginPath(); c.ellipse(px, py, fs * 0.58, fs * 0.5, a, 0, TAU); c.fillStyle = g; c.shadowColor = 'rgba(20,30,90,.35)'; c.shadowBlur = 2.5; c.fill(); c.shadowBlur = 0;
      c.strokeStyle = rgb(mix(base, [60, 70, 160], 0.5), light * 0.8, 0.5); c.lineWidth = 0.5; c.stroke();
    }
    c.beginPath(); c.arc(it.x, it.y, fs * 0.11, 0, TAU); c.fillStyle = rgb([235, 240, 225], light); c.fill();
  });
  c.globalCompositeOperation = 'source-atop';
  const g = c.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * 1.05); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,10,50,.5)');
  c.fillStyle = g; c.fillRect(-S / 2, -S / 2, S, S);
  return cv;
}

function rhodo(R, seed, k) {
  const S = R * 2.5, [cv, c] = mk(S, k), r = mulberry(seed), N = 13, items = [];
  for (let i = 0; i < N; i++) { const q = Math.sqrt((i + 0.5) / N), a = i * 2.39996, d = q * R * 0.72; items.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.92, d: q, rot: r() * TAU, s: 0.9 + r() * 0.22 }); }
  items.sort((a, b) => b.d - a.d);
  items.forEach((it) => {
    const fr = R * 0.4 * it.s * (1 - 0.12 * it.d), light = clamp(1.08 - it.d * 0.22 - (it.x / R) * 0.06 + (-it.y / R) * 0.08, 0.7, 1.15);
    for (let p = 0; p < 5; p++) {
      c.save(); c.translate(it.x, it.y); c.rotate(it.rot + (p * TAU) / 5);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-fr * 0.62, -fr * 0.15, -fr * 0.8, -fr * 0.85, -fr * 0.2, -fr * 0.98); c.quadraticCurveTo(0, -fr * 1.08, fr * 0.2, -fr * 0.98); c.bezierCurveTo(fr * 0.8, -fr * 0.85, fr * 0.62, -fr * 0.15, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, -fr); g.addColorStop(0, rgb([255, 238, 244], light)); g.addColorStop(0.35, rgb([247, 172, 202], light)); g.addColorStop(1, rgb([226, 108, 160], light));
      c.shadowColor = 'rgba(110,20,60,.4)'; c.shadowBlur = 3; c.fillStyle = g; c.fill(); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,230,240,.35)'; c.lineWidth = 0.7; c.stroke();
      c.strokeStyle = 'rgba(185,60,110,.3)'; c.lineWidth = 0.6;
      [-0.2, 0, 0.2].forEach((o) => { c.beginPath(); c.moveTo(0, -fr * 0.12); c.quadraticCurveTo(o * fr * 0.4, -fr * 0.5, o * fr, -fr * 0.86); c.stroke(); });
      if (p === 0) { c.fillStyle = 'rgba(176,44,98,.65)'; for (let s = 0; s < 14; s++) { c.beginPath(); c.arc((r() - 0.5) * fr * 0.5, -fr * (0.3 + r() * 0.4), fr * (0.02 + r() * 0.02), 0, TAU); c.fill(); } }
      c.restore();
    }
    for (let s = 0; s < 8; s++) {
      const a = it.rot + r() * TAU, len = fr * (0.55 + r() * 0.3), ex = it.x + Math.cos(a) * len, ey = it.y + Math.sin(a) * len - fr * 0.12;
      c.strokeStyle = 'rgba(255,226,236,.9)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(it.x, it.y); c.quadraticCurveTo((it.x + ex) / 2, (it.y + ey) / 2 - fr * 0.18, ex, ey); c.stroke();
      c.beginPath(); c.arc(ex, ey, fr * 0.04, 0, TAU); c.fillStyle = '#9a3552'; c.fill();
    }
  });
  c.globalCompositeOperation = 'source-atop';
  const g = c.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * 0.9); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,0,40,.3)');
  c.fillStyle = g; c.fillRect(-S / 2, -S / 2, S, S);
  return cv;
}

function peony(R, seed, k) {
  const S = R * 2.5, [cv, c] = mk(S, k), r = mulberry(seed);
  const rings = [{ n: 9, rho: 1, w: 1.25 }, { n: 8, rho: 0.86, w: 1.3 }, { n: 7, rho: 0.72, w: 1.35 }, { n: 6, rho: 0.58, w: 1.4 }, { n: 5, rho: 0.44, w: 1.5 }, { n: 4, rho: 0.3, w: 1.6 }];
  rings.forEach((rg, ri) => {
    const off = r() * TAU;
    for (let i = 0; i < rg.n; i++) {
      const a = off + (i * TAU) / rg.n + (r() - 0.5) * 0.25, L = R * rg.rho * (0.92 + r() * 0.16), W = L * Math.sin(Math.PI / rg.n) * rg.w;
      c.save(); c.rotate(a);
      c.beginPath(); c.moveTo(L * 0.06, 0); c.bezierCurveTo(L * 0.3, -W * 0.95, L * 0.78, -W * 1.25, L * 0.95, -W * 0.6); c.quadraticCurveTo(L * 1.06, -W * 0.4, L, -W * 0.2); c.quadraticCurveTo(L * 1.1, 0, L, W * 0.2); c.quadraticCurveTo(L * 1.06, W * 0.4, L * 0.95, W * 0.6); c.bezierCurveTo(L * 0.78, W * 1.25, L * 0.3, W * 0.95, L * 0.06, 0);
      const g = c.createLinearGradient(0, 0, L, 0), d = 1 - ri * 0.02; g.addColorStop(0, rgb([222, 118, 160], d)); g.addColorStop(0.5, rgb([244, 178, 204], d)); g.addColorStop(1, rgb([252, 226, 236], 1));
      c.shadowColor = 'rgba(100,15,60,.42)'; c.shadowBlur = R * 0.09; c.fillStyle = g; c.fill(); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(200,90,140,.3)'; c.lineWidth = 0.6; c.stroke();
      c.strokeStyle = 'rgba(190,80,130,.16)'; for (let v = -2; v <= 2; v++) { c.beginPath(); c.moveTo(L * 0.2, 0); c.lineTo(L * 0.92, v * W * 0.28); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L * 0.95, -W * 0.6); c.quadraticCurveTo(L * 1.06, -W * 0.4, L, -W * 0.2); c.stroke();
      c.restore();
    }
  });
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.2); g.addColorStop(0, 'rgba(190,70,120,.55)'); g.addColorStop(1, 'rgba(190,70,120,0)'); c.fillStyle = g; c.fillRect(-R * 0.2, -R * 0.2, R * 0.4, R * 0.4);
  c.globalCompositeOperation = 'source-atop';
  const h = c.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * 1.05); h.addColorStop(0, 'rgba(255,255,255,.14)'); h.addColorStop(0.65, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(90,10,50,.28)');
  c.fillStyle = h; c.fillRect(-S / 2, -S / 2, S, S);
  return cv;
}

function budSprite(col, k) {
  const [cv, c] = mk(60, k);
  [-0.7, 0.7, 0].forEach((a) => leaf(c, 0, 18, 22, 7, a, 1));
  const g = c.createRadialGradient(-3, -8, 1, 0, -4, 16); g.addColorStop(0, rgb(mix(col, [255, 255, 255], 0.5))); g.addColorStop(1, rgb(col, 0.8));
  c.beginPath(); c.ellipse(0, -2, 9, 15, 0, 0, TAU); c.fillStyle = g; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 5; c.fill(); c.shadowBlur = 0;
  return cv;
}

// kraft paper with fibres
function kraft(c, x0, y0, x1, y1, a, b, seed) {
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fill();
  c.save(); c.clip(); const r = mulberry(seed);
  for (let i = 0; i < 260; i++) { const x = x0 + (x1 - x0) * r() + (r() - 0.5) * 120, y = y0 + (y1 - y0) * r() + (r() - 0.5) * 120; c.strokeStyle = r() > 0.5 ? 'rgba(255,235,190,.09)' : 'rgba(90,50,20,.09)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 + r() * 14, y + (r() - 0.5) * 3); c.stroke(); }
  c.restore();
}

const SPEC = [
  { t: 'r', x: -8, y: -92, R: 54, s: 1 }, { t: 'h', x: 62, y: -42, R: 54, s: 2 }, { t: 'p', x: -102, y: -42, R: 42, s: 3 },
  { t: 'h', x: -52, y: 4, R: 62, s: 4 }, { t: 'r', x: 84, y: 26, R: 46, s: 5 }, { t: 'p', x: 14, y: 40, R: 46, s: 6 }, { t: 'p', x: -80, y: 52, R: 36, s: 7 },
];
const PETAL = { r: '240,140,180', h: '130,160,235', p: '250,190,215' };

export function BdayBouquet({ L, gift, audio, onNext }) {
  const [done, setDone] = useState(false);
  const doneRef = useRef(setDone); doneRef.current = setDone;
  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    const u = Math.min(w / 390, h / 760), k = dpr, r = mulberry(21);
    const cx = w / 2, edge = h * 0.78, tipY = edge + 12 * u, rimY = tipY - 262 * u, cy = rimY - 24 * u, hw = 150 * u;
    const stars = Array.from({ length: 40 }, () => ({ x: r() * w, y: r() * h * 0.35, s: 0.4 + r() * 1.1, p: r() * 6 }));
    const bokeh = Array.from({ length: 22 }, () => ({ x: r() * w, y: r() * h * 0.7, r: (8 + r() * 26) * u, p: r() * 6, c: r() < 0.6 ? '255,185,100' : '225,140,200' }));
    const layer = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const c = cv.getContext('2d'); c.scale(k, k); return [cv, c]; };
    // ---- back layer: leaves and paper behind the flowers
    const [backCv, bc] = layer();
    const flapL = () => { bc.beginPath(); bc.moveTo(cx - hw, rimY - 26 * u); bc.lineTo(cx - hw - 22 * u, rimY - 118 * u); bc.lineTo(cx - 40 * u, rimY - 40 * u); bc.closePath(); kraft(bc, cx - hw, rimY - 120 * u, cx - 40 * u, rimY, '#b9854c', '#9a6a38', 3); };
    const flapR = () => { bc.beginPath(); bc.moveTo(cx + hw, rimY - 30 * u); bc.lineTo(cx + hw + 14 * u, rimY - 150 * u); bc.lineTo(cx + 30 * u, rimY - 50 * u); bc.closePath(); kraft(bc, cx + 30 * u, rimY - 150 * u, cx + hw, rimY, '#c99a5e', '#a4733f', 4); };
    flapL(); flapR();
    bc.beginPath(); bc.moveTo(cx - 14 * u, tipY); bc.lineTo(cx - hw, rimY - 26 * u); bc.quadraticCurveTo(cx, rimY - 76 * u, cx + hw, rimY - 30 * u); bc.lineTo(cx + 14 * u, tipY); bc.closePath(); kraft(bc, cx - hw, rimY, cx + hw, tipY, '#9d6c3a', '#7e5329', 5);
    SPEC.filter((f) => f.t === 'r').forEach((f, n) => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + ((i - 4.5) / 4.5) * 1.8 + (r() - 0.5) * 0.2; leaf(bc, cx + (f.x + Math.cos(a) * 18) * u, cy + (f.y + Math.sin(a) * 18) * u, (60 + r() * 26) * u * (f.R / 50), 11 * u, a + Math.PI / 2, 0.75 + r() * 0.3); } });
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + ((i - 3) / 3) * 1.25; leaf(bc, cx + Math.cos(a) * 20 * u, cy + 20 * u + Math.sin(a) * 10 * u, (118 + r() * 24) * u, 38 * u, a + Math.PI / 2, 0.6 + r() * 0.25); }
    // ---- front layer: paper flaps and ribbon
    const [frontCv, fc] = layer();
    fc.beginPath(); fc.moveTo(cx - 6 * u, tipY); fc.lineTo(cx - hw + 2 * u, rimY - 6 * u); fc.quadraticCurveTo(cx - 70 * u, rimY + 52 * u, cx + 14 * u, rimY + 42 * u); fc.closePath();
    fc.shadowColor = 'rgba(0,0,0,.4)'; fc.shadowBlur = 10 * u; kraft(fc, cx - hw, rimY, cx, tipY, '#d8aa6c', '#b58650', 7); fc.shadowBlur = 0;
    fc.strokeStyle = 'rgba(255,232,190,.55)'; fc.lineWidth = 1.4; fc.stroke();
    fc.beginPath(); fc.moveTo(cx + 6 * u, tipY); fc.lineTo(cx + hw - 2 * u, rimY - 12 * u); fc.quadraticCurveTo(cx + 80 * u, rimY + 40 * u, cx - 30 * u, rimY + 36 * u); fc.closePath();
    fc.shadowColor = 'rgba(0,0,0,.4)'; fc.shadowBlur = 10 * u; kraft(fc, cx + hw, rimY, cx, tipY, '#c89a5c', '#9f7041', 8); fc.shadowBlur = 0;
    fc.strokeStyle = 'rgba(255,232,190,.45)'; fc.lineWidth = 1.4; fc.stroke();
    fc.strokeStyle = 'rgba(90,50,20,.3)'; fc.lineWidth = 1; fc.beginPath(); fc.moveTo(cx, tipY - 4 * u); fc.quadraticCurveTo(cx + 6 * u, (tipY + rimY) / 2, cx - 20 * u, rimY + 38 * u); fc.stroke();
    const ry = tipY - (tipY - rimY) * 0.34, rw = hw * ((tipY - ry) / (tipY - rimY)) * 0.96;
    const rg = fc.createLinearGradient(cx - rw, 0, cx + rw, 0); rg.addColorStop(0, '#a84468'); rg.addColorStop(0.45, '#e695b3'); rg.addColorStop(1, '#a84468');
    fc.beginPath(); fc.moveTo(cx - rw, ry); fc.quadraticCurveTo(cx, ry + 16 * u, cx + rw, ry); fc.lineTo(cx + rw, ry + 13 * u); fc.quadraticCurveTo(cx, ry + 29 * u, cx - rw, ry + 13 * u); fc.closePath(); fc.fillStyle = rg; fc.shadowColor = 'rgba(0,0,0,.35)'; fc.shadowBlur = 4; fc.fill(); fc.shadowBlur = 0;
    const by = ry + 14 * u;
    [-1, 1].forEach((d) => {
      fc.beginPath(); fc.moveTo(cx, by); fc.bezierCurveTo(cx + d * 16 * u, by - 40 * u, cx + d * 64 * u, by - 34 * u, cx + d * 50 * u, by + 2 * u); fc.bezierCurveTo(cx + d * 38 * u, by + 14 * u, cx + d * 12 * u, by + 6 * u, cx, by);
      const g = fc.createLinearGradient(cx, by - 30 * u, cx + d * 50 * u, by + 10 * u); g.addColorStop(0, '#f2a9c0'); g.addColorStop(1, '#b44c70'); fc.fillStyle = g; fc.fill(); fc.strokeStyle = 'rgba(120,30,60,.4)'; fc.lineWidth = 1; fc.stroke();
      fc.beginPath(); fc.moveTo(cx, by + 4 * u); fc.bezierCurveTo(cx + d * 10 * u, by + 30 * u, cx + d * 30 * u, by + 50 * u, cx + d * 40 * u, by + 78 * u); fc.lineTo(cx + d * 24 * u, by + 70 * u); fc.bezierCurveTo(cx + d * 16 * u, by + 46 * u, cx + d * 4 * u, by + 24 * u, cx, by + 4 * u); fc.fillStyle = '#d8688d'; fc.fill(); fc.stroke();
    });
    fc.beginPath(); fc.ellipse(cx, by, 11 * u, 10 * u, 0, 0, TAU); fc.fillStyle = '#e07a9b'; fc.fill(); fc.stroke();
    // ---- flowers
    const bud = { r: budSprite([240, 130, 175], k), h: budSprite([120, 150, 235], k), p: budSprite([246, 175, 205], k) };
    const maker = { r: rhodo, h: hydrangea, p: peony };
    const F = SPEC.map((s) => ({ ...s, X: s.x * u, Y: s.y * u, RR: s.R * u, spr: maker[s.t](s.R * u, s.s * 17, k), on: false, b: 0, dir: s.s % 2 ? 1 : -1 }));
    const fx = []; let blooms = 0, doneT = 0, doneFlag = false, off = 0, ang = 0;
    const burst = (x, y, col, n) => { for (let i = 0; i < n; i++) fx.push({ x, y, vx: (r() - 0.5) * 150, vy: -30 - r() * 110, rot: r() * TAU, vr: (r() - 0.5) * 6, col, age: 0, life: 1.6 + r() * 1.2, s: (3 + r() * 4) * u, sp: i % 4 === 0 }); };
    const tryBloom = (px, py, tap) => {
      F.forEach((f) => {
        if (f.on) return; const dx = px - (cx + f.X), dy = py - off - (cy + f.Y);
        if (dx * dx + dy * dy < (f.RR * (tap ? 1.05 : 0.9) + 14 * u) ** 2) { f.on = true; blooms += 1; tone([[523, 659], [587, 740], [659, 831], [698, 880], [784, 988], [880, 1109], [988, 1319]][Math.min(6, blooms - 1)], 0.9, 0.045); burst(cx + f.X, cy + f.Y + off, PETAL[f.t], 20); }
      });
    };
    return {
      frame(t, dt) {
        ctx.fillStyle = '#07050c'; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, cx, h * 0.45, h * 0.62, '150,70,60', 0.4); glowDot(ctx, cx, cy, 230 * u, '255,150,170', 0.12 + 0.04 * Math.sin(t));
        bokeh.forEach((b) => glowDot(ctx, b.x, b.y, b.r, b.c, 0.12 + 0.07 * Math.sin(t + b.p)));
        for (let i = 1; i < 12; i++) { const q = i / 12; glowDot(ctx, w * q, 14 + 150 * u * q * (1 - q), 22 * u, '255,190,100', 0.55 * (0.85 + 0.15 * Math.sin(t * 2 + i * 1.7))); }
        ctx.restore();
        stars.forEach((s) => { ctx.globalAlpha = 0.2 + 0.3 * Math.sin(t + s.p) ** 2; ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
        const wood = ctx.createLinearGradient(0, edge, 0, h); wood.addColorStop(0, '#7a4630'); wood.addColorStop(1, '#3d2018');
        ctx.beginPath(); ctx.moveTo(w * 0.02, edge); ctx.lineTo(w * 0.98, edge); ctx.lineTo(w * 1.4, h); ctx.lineTo(-w * 0.4, h); ctx.closePath(); ctx.fillStyle = wood; ctx.fill();
        ctx.strokeStyle = 'rgba(30,12,8,.35)'; ctx.lineWidth = 2; for (let i = 1; i < 6; i++) { const q = i / 6; ctx.beginPath(); ctx.moveTo(w * (0.02 + 0.96 * q), edge); ctx.lineTo(w * (-0.4 + 1.8 * q), h); ctx.stroke(); }
        ctx.fillStyle = '#a5684a'; ctx.fillRect(w * 0.02, edge - 2, w * 0.96, 5);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, cx, edge + 40 * u, 200 * u, '255,190,110', 0.28); ctx.restore();
        // finish state
        const all = blooms >= F.length && F.every((f) => f.b >= 1);
        if (all) { doneT += dt; if (doneT > 0.9 && !doneFlag) { doneFlag = true; doneRef.current(true); tone([523, 659, 784, 1047], 1.6, 0.05); for (let i = 0; i < 40; i++) burst(cx + (r() - 0.5) * 240 * u, cy - 100 * u, PETAL[['r', 'h', 'p'][i % 3]], 1); } }
        off += ((doneFlag ? -h * 0.045 : 0) - off) * Math.min(1, dt * 2.4);
        ang = Math.sin(t * 0.9) * (doneFlag ? 0.016 : 0.008);
        // contact shadow
        ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx, edge + 14 * u, 62 * u, 13 * u, 0, 0, TAU); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(cx, tipY + off); ctx.rotate(ang); ctx.translate(-cx, -tipY);
        ctx.drawImage(backCv, 0, 0, w, h);
        F.forEach((f, i) => {
          if (f.on && f.b < 1) f.b = Math.min(1, f.b + dt / 1.25);
          const bob = Math.sin(t * 1.3 + i * 1.9) * 1.6 * u, x = cx + f.X, y = cy + f.Y + bob;
          if (f.b < 0.55) { const a = 1 - f.b / 0.55, bs = 1 + f.b * 0.5; ctx.save(); ctx.globalAlpha = a; ctx.drawImage(bud[f.t], x - 30 * u * bs * (f.R / 50), y - 36 * u * bs * (f.R / 50), 60 * u * bs * (f.R / 50), 60 * u * bs * (f.R / 50)); ctx.restore(); }
          if (!f.on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, y - 6 * u, f.RR * (0.55 + 0.1 * Math.sin(t * 2.2 + i)), PETAL[f.t], 0.35 + 0.2 * Math.sin(t * 2.2 + i)); ctx.restore(); sparkle(ctx, x + Math.cos(t + i) * f.RR * 0.5, y + Math.sin(t * 1.2 + i) * f.RR * 0.4, 5 * u, 0.5 + 0.5 * Math.sin(t * 3 + i), t); }
          if (f.b > 0) {
            const e = easeOutBack(clamp((f.b - 0.12) / 0.88, 0, 1)), sc = 0.12 + 0.88 * e, al = clamp((f.b - 0.12) / 0.3, 0, 1);
            const S = f.spr.width / k; ctx.save(); ctx.translate(x, y); ctx.rotate((1 - e) * 0.9 * f.dir + Math.sin(t * 0.7 + i) * 0.03); ctx.scale(sc, sc); ctx.globalAlpha = al;
            ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14 * u; ctx.drawImage(f.spr, -S / 2, -S / 2, S, S); ctx.restore();
            if (f.b < 1) sparkle(ctx, x + Math.cos(f.b * 9) * f.RR * 0.7, y + Math.sin(f.b * 9) * f.RR * 0.7, 6 * u, 1 - f.b, f.b * 6);
          }
        });
        ctx.drawImage(frontCv, 0, 0, w, h);
        ctx.restore();
        // petals and sparkles
        if (doneFlag && r() < dt * 7) burst(cx + (r() - 0.5) * 300 * u, cy - 150 * u, PETAL[['r', 'h', 'p'][(r() * 3) | 0]], 1);
        for (let j = fx.length - 1; j >= 0; j--) {
          const p = fx[j]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.vx *= 0.99; p.rot += p.vr * dt;
          if (p.age > p.life || p.y > edge + 30 * u) { fx.splice(j, 1); continue; }
          const a = clamp(1 - p.age / p.life, 0, 1);
          if (p.sp) sparkle(ctx, p.x, p.y, p.s * 0.9, a, p.rot); else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = a; ctx.fillStyle = `rgb(${p.col})`; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        }
      },
      down(px, py) { tryBloom(px, py, true); },
      move(px, py) { tryBloom(px, py, false); },
      up() {},
    };
  }, []);
  return (
    <div className="bg-over">
      <canvas ref={ref} className="bg-cv" aria-label="A wrapped bouquet. Touch the buds." />
      <div className="bd-top"><h2>{done ? L.bqT4 : L.bqT1}</h2><p>{done ? '' : L.bqH1}</p></div>
      {done && (
        <div className="bg-card bottom">
          <p className="bg-note">{L.bqCard}</p>
          {audio}
          {gift.sign && <p className="bg-sign">— {gift.sign}</p>}
          <button type="button" className="bd-btn" onClick={onNext}>{L.next}</button>
        </div>
      )}
    </div>
  );
}
