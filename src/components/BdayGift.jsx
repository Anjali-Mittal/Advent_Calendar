import { useRef, useState } from 'react';
import { useCanvasScene } from './scenes/useCanvasScene';

// Two painted gift scenes for the birthday: a bouquet he picks and wraps, and a wrapped box he shakes.
// Same dusk look as the lanterns and the birthday room: warm glow, bokeh, grain, soft light.
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

let AC = null;
function tone(freqs, dur = 0.5, gain = 0.07, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.07; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
function rattle() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    for (let i = 0; i < 5; i++) { const t = AC.currentTime + i * 0.06 + Math.random() * 0.03, n = AC.createBufferSource(), b = AC.createBuffer(1, 2400, AC.sampleRate), d = b.getChannelData(0); for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / d.length); n.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 1800; const g = AC.createGain(); g.gain.value = 0.18; n.connect(f); f.connect(g); g.connect(AC.destination); n.start(t); }
  } catch { /* audio blocked */ }
}

function sparkle(ctx, x, y, s, a, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);
  halo.addColorStop(0, `rgba(255,236,160,${0.5 * a})`); halo.addColorStop(1, 'rgba(255,220,110,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = halo; ctx.fillRect(-s * 2.4, -s * 2.4, s * 4.8, s * 4.8);
  ctx.globalCompositeOperation = 'source-over'; ctx.beginPath();
  ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s); ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s);
  ctx.fillStyle = `rgba(255,243,170,${a})`; ctx.fill(); ctx.restore();
}
function grain(c, w, h, seed) { const r = mulberry(seed); c.save(); c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 700; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(60,10,30,.07)'; c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2); } c.restore(); }

// ---------- painted flowers ----------
const S = 132, C = S / 2;
const mk = () => { const cv = document.createElement('canvas'); cv.width = S; cv.height = S; return [cv, cv.getContext('2d')]; };
function petal(c, rot, r0, len, wid, c0, c1, edge) {
  c.save(); c.translate(C, C); c.rotate(rot);
  const g = c.createLinearGradient(0, -r0, 0, -r0 - len); g.addColorStop(0, c0); g.addColorStop(1, c1);
  c.beginPath(); c.moveTo(0, -r0); c.bezierCurveTo(wid, -r0 - len * 0.2, wid * 0.9, -r0 - len, 0, -r0 - len); c.bezierCurveTo(-wid * 0.9, -r0 - len, -wid, -r0 - len * 0.2, 0, -r0);
  c.fillStyle = g; c.fill(); c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); c.restore();
}
function ring(c, n, off, r0, len, wid, c0, c1, edge) { for (let i = 0; i < n; i++) petal(c, off + (i / n) * TAU, r0, len, wid, c0, c1, edge); }
const DRAW = {
  rose(c, p) { ring(c, 6, 0.2, 10, 46, 26, p[0], p[1], p[2]); ring(c, 5, 0.9, 6, 34, 22, p[0], p[1], p[2]); ring(c, 4, 0.5, 3, 24, 16, p[0], p[1], p[2]); c.strokeStyle = p[2]; c.lineWidth = 2; c.beginPath(); for (let a = 0; a < 11; a += 0.2) { const r = 1.4 * a; c.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } c.stroke(); const hl = c.createRadialGradient(C - 12, C - 14, 2, C, C, 40); hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = hl; c.beginPath(); c.arc(C, C, 44, 0, TAU); c.fill(); },
  peony(c, p) { ring(c, 11, 0, 8, 50, 20, p[0], p[1], p[2]); ring(c, 10, 0.3, 6, 42, 18, p[0], p[1], p[2]); ring(c, 9, 0.1, 4, 32, 15, p[0], p[1], p[2]); ring(c, 7, 0.6, 2, 22, 12, p[0], p[1], p[2]); },
  daisy(c, p) { ring(c, 18, 0, 8, 46, 8, '#ffffff', '#f4eaf2', '#e8d6df'); const g = c.createRadialGradient(C - 3, C - 3, 1, C, C, 15); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#e0902a'); c.fillStyle = g; c.beginPath(); c.arc(C, C, 14, 0, TAU); c.fill(); },
  tulip(c, p) { const g = c.createLinearGradient(0, 24, 0, 108); g.addColorStop(0, p[1]); g.addColorStop(1, p[0]); c.fillStyle = g; c.strokeStyle = p[2]; c.lineWidth = 1.2; [[-1, 0.9], [1, 0.9], [0, 1]].forEach(([d, s], i) => { c.beginPath(); c.moveTo(C, 112); c.bezierCurveTo(C + d * 46 * s, 98, C + d * 40 * s, 40, C + d * (i === 2 ? 0 : 12), 18); c.bezierCurveTo(C + d * (i === 2 ? 0 : 2), 38, C + d * 6, 80, C, 112); if (i === 2) { c.moveTo(C, 112); c.bezierCurveTo(C + 28, 96, C + 22, 40, C, 12); c.bezierCurveTo(C - 22, 40, C - 28, 96, C, 112); } c.fill(); c.stroke(); }); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3; c.beginPath(); c.moveTo(C - 8, 90); c.quadraticCurveTo(C - 14, 60, C - 6, 32); c.stroke(); },
  lavender(c, p) { c.strokeStyle = '#6a8f5a'; c.lineWidth = 3; c.beginPath(); c.moveTo(C, 126); c.lineTo(C, 22); c.stroke(); const r = mulberry(4); for (let i = 0; i < 26; i++) { const y = 20 + i * 3.6, side = i % 2 ? 1 : -1, x = C + side * (4 + r() * 3); const g = c.createRadialGradient(x - 1, y - 1, 0, x, y, 6); g.addColorStop(0, p[1]); g.addColorStop(1, p[0]); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 5.5, 4, side * 0.6, 0, TAU); c.fill(); } },
  baby(c) { const r = mulberry(9); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 38; c.fillStyle = '#fff'; c.beginPath(); c.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, 3 + r() * 2.4, 0, TAU); c.fill(); c.strokeStyle = 'rgba(190,200,170,.8)'; c.lineWidth = 0.8; c.stroke(); } },
};
const PAL = {
  roseP: ['#d84f78', '#ffb3c8', '#a3274b'], roseR: ['#9c1530', '#e0405e', '#650a1c'], roseC: ['#f1c9a8', '#fff2e0', '#c99673'], peonyP: ['#f08aa8', '#fff0f4', '#d46688'], peonyC: ['#ff9a7c', '#ffe4d4', '#d46f55'],
  daisy: [], tulipY: ['#e8a020', '#ffe27a', '#b9741a'], tulipP: ['#d8508e', '#ffb0d0', '#a02a62'], lav: ['#7a4fb8', '#c7a6f0'], baby: [],
};
const KIND = { roseP: 'rose', roseR: 'rose', roseC: 'rose', peonyP: 'peony', peonyC: 'peony', daisy: 'daisy', tulipY: 'tulip', tulipP: 'tulip', lav: 'lavender', baby: 'baby' };
const sprites = {};
function sprite(key) {
  if (sprites[key]) return sprites[key];
  const [cv, c] = mk(); DRAW[KIND[key]](c, PAL[key]); grain(c, S, S, key.length * 7 + 3); sprites[key] = cv; return cv;
}
function glowDot(ctx, x, y, r, rgb, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function skyBack(ctx, w, h, t, stars, flies) {
  const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#07041a'); bg.addColorStop(0.45, '#1f1038'); bg.addColorStop(0.8, '#5a2a48'); bg.addColorStop(1, '#a45a48'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  stars.forEach((s) => { ctx.globalAlpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.2 + s.p)); ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, w / 2, h * 0.78, h * 0.6, '255,140,90', 0.26);
  flies.forEach((f) => { const x = f.x + Math.sin(t * 0.5 + f.p) * 18, y = f.y + Math.cos(t * 0.4 + f.p) * 12; glowDot(ctx, x, y, f.r, '255,214,140', 0.34 + 0.26 * Math.sin(t * 2 + f.p)); }); ctx.restore();
}

// ---------- BOUQUET ----------
const NEED = 7;
export function BdayBouquet({ L, gift, audio, onNext }) {
  const [stage, setStage] = useState('pick'); // pick, paper, ribbon, done
  const [picked, setPicked] = useState(0);
  const stRef = useRef(setStage); stRef.current = setStage;
  const pkRef = useRef(setPicked); pkRef.current = setPicked;
  const stageRef = useRef('pick'); stageRef.current = stage;
  const api = useRef({});
  const ref = useCanvasScene(({ ctx, w, h }) => {
    const u = Math.min(w / 390, h / 760), r = mulberry(21);
    const stars = Array.from({ length: 60 }, () => ({ x: r() * w, y: r() * h * 0.6, s: 0.4 + r() * 1.2, p: r() * 6 }));
    const flies = Array.from({ length: 16 }, () => ({ x: r() * w, y: h * (0.3 + r() * 0.5), r: (10 + r() * 22) * u, p: r() * 6 }));
    const kinds = ['roseP', 'peonyP', 'daisy', 'tulipY', 'roseR', 'lav', 'peonyC', 'tulipP', 'roseC', 'baby', 'daisy', 'roseP', 'lav', 'peonyP', 'tulipY', 'roseR'];
    const field = kinds.map((key, i) => { const back = i % 2; return { key, x: w * (0.08 + ((i * 0.137 + (back ? 0.07 : 0)) % 0.86)), y: h * (back ? 0.7 : 0.8) + r() * 20 * u, s: (back ? 0.62 : 0.86) * u * (0.9 + r() * 0.25), ph: r() * 6, back, state: 0, fly: 0, slot: -1 }; }).sort((a, b) => b.back - a.back);
    const hx = w / 2, hy = h * 0.6;
    const order = [3, 2, 4, 1, 5, 0, 6];
    const slotPos = (i) => { const a = (-0.95 + (i / (NEED - 1)) * 1.9), R = (150 + ((i * 37) % 3) * 24) * u; return [hx + Math.sin(a) * R * 1.05, hy - Math.cos(a) * R * 0.95 - 20 * u]; };
    const bursts = []; const petals = [];
    const S2 = { picked: 0, paper: 0, ribbon: 0, drag: null, fade: 0, pop: 0 };
    api.current = S2;
    const headPos = (f, t) => [f.x + Math.sin(t * 0.8 + f.ph) * 5 * u, f.y - 34 * u];
    const stem = (x0, y0, x1, y1, wd, a = 1) => { ctx.globalAlpha = a; const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#2f5a3a'); g.addColorStop(1, '#6fa05a'); ctx.strokeStyle = g; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.2, (y0 + y1) / 2, x1, y1); ctx.stroke(); ctx.globalAlpha = 1; };
    const leaf = (x, y, rot, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const g = ctx.createLinearGradient(0, 0, 0, -26 * s); g.addColorStop(0, '#2f5a3a'); g.addColorStop(1, '#7cae62'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(12 * s, -12 * s, 0, -28 * s); ctx.quadraticCurveTo(-12 * s, -12 * s, 0, 0); ctx.fill(); ctx.restore(); };
    const head = (f, x, y, sc, a = 1, rot = 0) => { const sp = sprite(f.key), sz = S * sc; ctx.save(); ctx.globalAlpha = a * (f.back ? 0.85 : 1); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(sp, -sz / 2, -sz / 2, sz, sz); ctx.restore(); ctx.globalAlpha = 1; };
    const bow = (x, y, sc, p) => { ctx.save(); ctx.translate(x, y); ctx.scale(sc * p, sc * p); const rb = ctx.createLinearGradient(-40, 0, 40, 0); rb.addColorStop(0, '#b4284a'); rb.addColorStop(0.5, '#e8607e'); rb.addColorStop(1, '#a01e40'); ctx.fillStyle = rb; [[-1, 1], [1, 1]].forEach(([d]) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(d * 20, -40, d * 62, -34, d * 52, 0); ctx.bezierCurveTo(d * 62, 30, d * 20, 34, 0, 0); ctx.fill(); }); [[-1], [1]].forEach(([d]) => { ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(d * 18, 40, d * 34, 78); ctx.lineTo(d * 20, 70); ctx.lineTo(d * 14, 82); ctx.quadraticCurveTo(d * 2, 44, 0, 4); ctx.fill(); }); ctx.fillStyle = '#d04466'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 12, 0, 0, TAU); ctx.fill(); ctx.restore(); };
    const cone = (t) => {
      const topY = h * 0.5, tipY = hy + 110 * u, wTop = 112 * u, reveal = S2.paper;
      if (reveal <= 0.01) return;
      ctx.save(); ctx.beginPath(); ctx.rect(0, tipY - (tipY - topY + 14 * u) * reveal, w, h); ctx.clip();
      const g = ctx.createLinearGradient(hx - wTop, 0, hx + wTop, 0); g.addColorStop(0, '#d9b98a'); g.addColorStop(0.45, '#f5e3bf'); g.addColorStop(1, '#c79c6a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hx - wTop, topY); for (let i = 0; i <= 6; i++) ctx.lineTo(hx - wTop + (i / 6) * wTop * 2, topY + (i % 2 ? 0 : 12 * u)); ctx.lineTo(hx + 12 * u, tipY); ctx.lineTo(hx - 12 * u, tipY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,30,.25)'; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * wTop * 0.35, topY + 6 * u); ctx.lineTo(hx + i * 5 * u, tipY); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,170,190,.5)'; for (let i = 0; i < 20; i++) { const q = (i * 53) % 100 / 100; ctx.beginPath(); ctx.arc(hx - wTop + q * wTop * 2 * (1 - (i % 4) * 0.12), topY + 20 * u + (i * 29 % 60) / 60 * (tipY - topY - 30 * u), 2.4 * u, 0, TAU); ctx.fill(); }
      ctx.restore();
    };
    return {
      frame(t, dt) {
        skyBack(ctx, w, h, t, stars, flies);
        const ps = stageRef.current; const bouquetUp = ps !== 'pick';
        S2.fade += ((bouquetUp ? 1 : 0) - S2.fade) * Math.min(1, dt * 2.2);
        // field
        field.forEach((f) => {
          if (f.state === 2) return;
          const [px, py] = f.state === 0 ? headPos(f, t) : [f.px, f.py];
          let a = 1 - S2.fade; if (a < 0.02) return;
          const sway = Math.sin(t * 0.8 + f.ph) * 5 * u;
          stem(f.x, h + 20, px, py, 3.6 * f.s, a * (f.back ? 0.7 : 1));
          ctx.globalAlpha = a; leaf(f.x + sway * 0.3, py + (h - py) * 0.45, -0.9, f.s * 1.2); leaf(f.x + sway * 0.2, py + (h - py) * 0.62, 0.9, f.s * 1.1); ctx.globalAlpha = 1;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, px, py, 70 * f.s, '255,200,160', 0.16 * a * (1 + 0.3 * Math.sin(t * 2 + f.ph))); ctx.restore();
          head(f, px, py, f.s * (f.state === 1 ? 1 : 1), a, Math.sin(t * 0.8 + f.ph) * 0.06);
        });
        // flying picks and the bouquet
        const done = field.filter((f) => f.state >= 1).sort((a, b) => a.slot - b.slot);
        // stems of bouquet
        done.forEach((f) => { if (f.state === 1) { f.fly = Math.min(1, f.fly + dt * 1.5); const [tx, ty] = slotPos(f.slot), e = f.fly * f.fly * (3 - 2 * f.fly); f.px = f.sx + (tx - f.sx) * e; f.py = f.sy + (ty - f.sy) * e - Math.sin(e * Math.PI) * 60 * u; if (f.fly >= 1) f.state = 3; } });
        done.forEach((f) => {
          const [tx, ty] = f.state === 3 ? slotPos(f.slot) : [f.px, f.py]; f.cx = tx; f.cy = ty;
          const sway = f.state === 3 ? Math.sin(t * 0.9 + f.slot) * 3 * u : 0;
          stem(hx, hy + 40 * u, tx + sway, ty, 4.2 * u);
        });
        // little leaves behind the bouquet
        if (done.length) { ctx.save(); ctx.translate(hx, hy); [-1, 1].forEach((d) => leaf(d * 10 * u, -34 * u, d * 0.9, 1.9 * u)); ctx.restore(); }
        cone(t);
        done.forEach((f) => { const sway = f.state === 3 ? Math.sin(t * 0.9 + f.slot) * 3 * u : 0; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, f.cx + sway, f.cy, 80 * u, '255,205,170', 0.14); ctx.restore(); head(f, f.cx + sway, f.cy, 0.9 * u * 1.02, 1, (f.slot - 3) * 0.12 + sway * 0.01); });
        // ribbon
        if (S2.ribbon > 0) {
          const y = h * 0.505 + 28 * u, x0 = hx - 112 * u * 0.95;
          ctx.save(); ctx.strokeStyle = '#d04466'; ctx.lineWidth = 12 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y - 4 * u); ctx.quadraticCurveTo(hx, y + 16 * u, x0 + 224 * u * 0.95 * Math.min(1, S2.ribbon), y - 4 * u); ctx.stroke(); ctx.restore();
          if (S2.ribbon >= 1) { S2.pop = Math.min(1, S2.pop + dt * 3); const e = 1 + 0.25 * Math.sin(Math.min(1, S2.pop) * Math.PI); bow(hx, y + 8 * u, 0.62 * u * e, Math.min(1, S2.pop)); }
        }
        // petals & sparkles
        if (ps === 'done' && Math.random() < 0.18) petals.push({ x: rnd(0, w), y: -10, vx: rnd(-14, 14), vy: rnd(30, 60), r: rnd(0, 6), c: ['#ffb3c8', '#ff8aa8', '#fff0f4'][(Math.random() * 3) | 0] });
        for (let i = petals.length - 1; i >= 0; i--) { const q = petals[i]; q.y += q.vy * dt; q.x += q.vx * dt + Math.sin(t + q.r) * 0.5; q.r += dt * 2; if (q.y > h + 20) { petals.splice(i, 1); continue; } ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillStyle = q.c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(0, 0, 6 * u, 3.4 * u, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        for (let j = bursts.length - 1; j >= 0; j--) { const b = bursts[j]; b.age += dt; if (b.age > 1.2) { bursts.splice(j, 1); continue; } b.p.forEach((q) => { const e = 1 - (1 - b.age / 1.2) ** 2; sparkle(ctx, b.x + Math.cos(q.a) * q.d * e, b.y + Math.sin(q.a) * q.d * e - 14 * b.age, q.s * u * (1 - b.age / 1.2) + 1, 1 - b.age / 1.2, q.a); }); }
      },
      down(px, py) {
        const ps = stageRef.current;
        if (ps === 'pick') {
          let best = null, bd = 1e9; const t = performance.now() / 1000;
          field.forEach((f) => { if (f.state) return; const [x, y] = headPos(f, t), d = Math.hypot(px - x, py - y); if (d < 56 * f.s + 14 && d < bd) { best = f; bd = d; } });
          if (best && S2.picked < NEED) {
            const [x, y] = headPos(best, t); best.sx = x; best.sy = y; best.px = x; best.py = y; best.state = 1; best.slot = order[S2.picked]; S2.picked += 1; pkRef.current(S2.picked);
            bursts.push({ x, y, age: 0, p: Array.from({ length: 12 }, (_, q) => ({ a: (q / 12) * TAU + Math.random() * 0.3, d: 40 + Math.random() * 70, s: 5 + Math.random() * 5 })) });
            tone([660 + S2.picked * 70, 990 + S2.picked * 70], 0.5, 0.06);
          }
        } else { S2.drag = [px, py]; }
      },
      move(px, py) {
        if (!S2.drag) return; const [x0, y0] = S2.drag, ps = stageRef.current;
        if (ps === 'paper') { S2.paper = clamp(S2.paper + (y0 - py) / (h * 0.22), 0, 1); if (S2.paper >= 1) { stRef.current('ribbon'); tone([523, 659, 784], 0.6, 0.05); } }
        if (ps === 'ribbon') { S2.ribbon = clamp(S2.ribbon + Math.abs(px - x0) / (w * 0.55), 0, 1); if (S2.ribbon >= 1) { stRef.current('done'); tone([784, 988, 1175, 1568], 0.9, 0.06); for (let i = 0; i < 5; i++) bursts.push({ x: hx + rnd(-90, 90) * u, y: h * 0.38 + rnd(-40, 40) * u, age: -i * 0.1, p: Array.from({ length: 10 }, (_, q) => ({ a: (q / 10) * TAU, d: 40 + Math.random() * 60, s: 5 + Math.random() * 5 })) }); } }
        S2.drag = [px, py];
      },
      up() { S2.drag = null; },
    };
  }, []);
  const title = { pick: L.bqT1, paper: L.bqT2, ribbon: L.bqT3, done: L.bqT4 }[stage];
  const hint = { pick: `${L.bqH1} (${picked}/${NEED})`, paper: L.bqH2, ribbon: L.bqH3, done: '' }[stage];
  return (
    <div className="bg-over">
      <canvas ref={ref} className="bg-cv" aria-label="A dusky garden. Pick flowers to make a bouquet." />
      <div className="bd-top"><h2>{title}</h2>{hint && <p>{hint}</p>}</div>
      {stage === 'pick' && picked >= NEED && <button type="button" className="bd-btn bd-bottom" onClick={() => setStage('paper')}>{L.bqWrap}</button>}
      {stage === 'done' && (
        <div className="bg-card">
          <p className="bg-note">{L.bqCard}</p>
          {audio}
          {gift.sign && <p className="bg-sign">— {gift.sign}</p>}
          <button type="button" className="bd-btn" onClick={onNext}>{L.next}</button>
        </div>
      )}
    </div>
  );
}

// ---------- MORNING GIFT ----------
export function BdayMorning({ L, gift, audio, onNext }) {
  const [shakes, setShakes] = useState(0); const [line, setLine] = useState(L.mg0);
  const shRef = useRef(setShakes); shRef.current = setShakes; const lnRef = useRef(setLine); lnRef.current = setLine;
  const lines = [L.mg1, L.mg2, L.mg3];
  const ref = useCanvasScene(({ ctx, w, h }) => {
    const u = Math.min(w / 390, h / 760), r = mulberry(11);
    const stars = Array.from({ length: 40 }, () => ({ x: r() * w, y: r() * h * 0.35, s: 0.4 + r() * 1.1, p: r() * 6 }));
    const bokeh = Array.from({ length: 22 }, () => ({ x: r() * w, y: r() * h * 0.7, r: (8 + r() * 26) * u, p: r() * 6, c: r() < 0.65 ? '255,185,100' : '190,130,255' }));
    const B = { x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, drag: null, last: null, flips: 0, lastDir: 0, energy: 0, cool: 0, n: 0, open: 0 };
    const bursts = [];
    const cx = w / 2, cy = h * 0.5, bw = 170 * u, bh = 124 * u, top = 46 * u;
    const shake = () => {
      B.n += 1; shRef.current(B.n); rattle(); if (B.n <= 3) lnRef.current(lines[B.n - 1]);
      for (let i = 0; i < 14; i++) bursts.push({ x: cx + rnd(-bw / 2, bw / 2), y: cy - bh / 2, vx: rnd(-60, 60), vy: rnd(-140, -50), age: 0, s: 4 + Math.random() * 5, heart: i % 3 === 0 });
      if (B.n >= 3) tone([784, 988, 1175], 0.9, 0.05);
    };
    const heart = (x, y, s, a) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; ctx.fillStyle = '#ff8fa8'; ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -4, -8, -14, 0, -6); ctx.bezierCurveTo(8, -14, 14, -4, 0, 6); ctx.fill(); ctx.restore(); };
    const paper = (x0, y0, x1, y1, c0, c1, seed) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; };
    const sprite = (() => { const cv = document.createElement('canvas'); cv.width = 260; cv.height = 260; const c = cv.getContext('2d'); const q = mulberry(3); c.fillStyle = 'rgba(255,226,150,.9)'; for (let i = 0; i < 26; i++) { const x = q() * 260, y = q() * 260, s = 3 + q() * 3; c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); } return cv; })();
    return {
      frame(t, dt) {
        // room
        ctx.fillStyle = '#07050c'; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, w / 2, h * 0.55, h * 0.6, '150,70,40', 0.45);
        bokeh.forEach((b) => glowDot(ctx, b.x, b.y, b.r, b.c, 0.13 + 0.07 * Math.sin(t + b.p)));
        for (let i = 1; i < 12; i++) { const q = i / 12, x = w * q, y = 14 + 150 * u * q * (1 - q); glowDot(ctx, x, y, 22 * u, '255,190,100', 0.55 * (0.85 + 0.15 * Math.sin(t * 2 + i * 1.7))); }
        ctx.restore();
        stars.forEach((s) => { ctx.globalAlpha = 0.2 + 0.3 * Math.sin(t + s.p) ** 2; ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
        // table
        const edge = h * 0.62, wood = ctx.createLinearGradient(0, edge, 0, h); wood.addColorStop(0, '#7a4630'); wood.addColorStop(1, '#3d2018');
        ctx.beginPath(); ctx.moveTo(w * 0.02, edge); ctx.lineTo(w * 0.98, edge); ctx.lineTo(w * 1.4, h); ctx.lineTo(-w * 0.4, h); ctx.closePath(); ctx.fillStyle = wood; ctx.fill();
        ctx.strokeStyle = 'rgba(30,12,8,.35)'; ctx.lineWidth = 2; for (let i = 1; i < 6; i++) { const q = i / 6; ctx.beginPath(); ctx.moveTo(w * (0.02 + 0.96 * q), edge); ctx.lineTo(w * (-0.4 + 1.8 * q), h); ctx.stroke(); }
        ctx.fillStyle = '#a5684a'; ctx.fillRect(w * 0.02, edge - 2, w * 0.96, 5);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, cx, edge + 30 * u, 190 * u, '255,190,110', 0.3); ctx.restore();
        // physics
        if (B.drag) { const tx = B.drag[0] - cx, ty = B.drag[1] - cy; B.vx += (tx - B.x) * 38 * dt; B.vy += (ty - B.y) * 38 * dt; B.vx *= 0.82; B.vy *= 0.82; } else { B.vx += -B.x * 60 * dt; B.vy += -B.y * 60 * dt; B.vx *= 0.9; B.vy *= 0.9; }
        const px = B.x; B.x += B.vx * dt; B.y += B.vy * dt; B.x = clamp(B.x, -w * 0.4, w * 0.4); B.y = clamp(B.y, -h * 0.2, h * 0.15);
        B.energy = Math.max(0, B.energy - dt * 1.6); B.cool -= dt;
        if (B.energy >= 3 && B.cool <= 0 && B.n < 6) { B.cool = 0.9; B.energy = 0; shake(); }
        B.vr += (-B.rot * 80 - B.vr * 6 + B.vx * 0.0009 * 60) * dt; B.rot += B.vr * dt; B.rot = clamp(B.rot, -0.45, 0.45);
        const lift = Math.min(1, Math.abs(B.vx) / 200);
        // shadow
        ctx.save(); ctx.translate(cx + B.x * 0.6, edge + 52 * u); ctx.globalAlpha = 0.5; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, 0, (bw * 0.62) * (1 - lift * 0.15), 20 * u, 0, 0, TAU); ctx.fill(); ctx.restore();
        // box
        ctx.save(); ctx.translate(cx + B.x, cy + B.y + 10 * u - lift * 8 * u); ctx.rotate(B.rot);
        const front = () => { ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2 + top / 2, bw, bh, 8 * u); };
        paper(-bw / 2, 0, bw / 2, 0, '#4a1f58', '#7a3a78'); front(); ctx.fill();
        ctx.save(); front(); ctx.clip(); ctx.drawImage(sprite, -bw / 2, -bh / 2 + top / 2, bw, bh); ctx.restore();
        const g2 = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2); g2.addColorStop(0, 'rgba(255,255,255,.12)'); g2.addColorStop(1, 'rgba(0,0,0,.3)'); ctx.fillStyle = g2; front(); ctx.fill();
        // lid
        ctx.fillStyle = '#6a2f70'; ctx.beginPath(); ctx.moveTo(-bw / 2 - 8 * u, -bh / 2 + top / 2); ctx.lineTo(-bw / 2 + 14 * u, -bh / 2 - top / 2 + 8 * u); ctx.lineTo(bw / 2 - 14 * u, -bh / 2 - top / 2 + 8 * u); ctx.lineTo(bw / 2 + 8 * u, -bh / 2 + top / 2); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.clip(); ctx.drawImage(sprite, -bw / 2, -bh / 2 - top / 2, bw, top + 10 * u); ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill();
        ctx.fillStyle = '#8a4a8a'; ctx.beginPath(); ctx.roundRect(-bw / 2 - 8 * u, -bh / 2 + top / 2 - 4 * u, bw + 16 * u, 22 * u, 4 * u); ctx.fill();
        // ribbon
        const rb = ctx.createLinearGradient(-14 * u, 0, 14 * u, 0); rb.addColorStop(0, '#e8c46a'); rb.addColorStop(0.5, '#fff0b8'); rb.addColorStop(1, '#d0a040');
        ctx.fillStyle = rb; ctx.fillRect(-14 * u, -bh / 2 - top / 2 + 8 * u, 28 * u, bh + top - 8 * u);
        ctx.fillStyle = 'rgba(232,196,106,.9)'; ctx.fillRect(-bw / 2, -6 * u + 8 * u, bw, 16 * u);
        // bow
        const by = -bh / 2 - top / 2 + 12 * u; ctx.fillStyle = rb;
        [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(0, by); ctx.bezierCurveTo(d * 20 * u, by - 50 * u, d * 72 * u, by - 44 * u, d * 54 * u, by - 4 * u); ctx.bezierCurveTo(d * 40 * u, by + 12 * u, d * 14 * u, by + 6 * u, 0, by); ctx.fill(); ctx.strokeStyle = 'rgba(160,110,30,.45)'; ctx.lineWidth = 1.5; ctx.stroke(); });
        ctx.beginPath(); ctx.ellipse(0, by, 12 * u, 11 * u, 0, 0, TAU); ctx.fillStyle = '#e8c46a'; ctx.fill();
        // tag
        ctx.save(); ctx.translate(bw / 2 - 10 * u, 10 * u); ctx.rotate(0.35 + Math.sin(t * 2.2) * 0.06 + B.vx * 0.001); ctx.fillStyle = '#fbeed8'; ctx.beginPath(); ctx.roundRect(0, 0, 64 * u, 40 * u, 4 * u); ctx.fill(); ctx.fillStyle = '#7a2a3a'; ctx.font = `600 ${15 * u}px Caveat, cursive`; ctx.textAlign = 'center'; ctx.fillText('for you', 32 * u, 18 * u); ctx.fillText('♥', 32 * u, 34 * u); ctx.restore();
        ctx.restore();
        // sparkles around once opened / hearts
        if (B.n >= 3) { sparkle(ctx, cx + Math.cos(t) * bw * 0.7, cy - 40 * u + Math.sin(t * 1.3) * 30 * u, 7 * u, 0.5 + 0.5 * Math.sin(t * 3), t); sparkle(ctx, cx - Math.cos(t * 0.8) * bw * 0.7, cy + Math.sin(t) * 30 * u, 6 * u, 0.5 + 0.5 * Math.sin(t * 2.4), -t); }
        for (let j = bursts.length - 1; j >= 0; j--) { const b = bursts[j]; b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 * dt; if (b.age > 1.6) { bursts.splice(j, 1); continue; } const a = 1 - b.age / 1.6; if (b.heart) heart(b.x, b.y, 0.9 * u, a); else sparkle(ctx, b.x, b.y, b.s * u * a + 1, a, b.age * 3); }
      },
      down(px, py) { B.drag = [px, py]; B.px = px; },
      move(px, py) { if (!B.drag) return; B.drag = [px, py]; const d = px - B.px; if (Math.abs(d) > 7) { const dir = Math.sign(d); if (B.lastDir && dir !== B.lastDir) B.energy += 1; B.lastDir = dir; B.px = px; } },
      up() { B.drag = null; },
    };
  }, []);
  const done = shakes >= 3;
  return (
    <div className="bg-over">
      <canvas ref={ref} className="bg-cv" aria-label="A wrapped present. Shake it." />
      <div className="bd-top"><h2>{done ? L.mgT2 : L.mgT1}</h2><p>{done ? '' : line}</p></div>
      {done && (
        <div className="bg-card bottom">
          <p className="bg-note">{L.mgCard}</p>
          {audio}
          {gift.sign && <p className="bg-sign">— {gift.sign}</p>}
          <button type="button" className="bd-btn" onClick={onNext}>{L.next}</button>
        </div>
      )}
    </div>
  );
}
