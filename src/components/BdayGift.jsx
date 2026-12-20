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

function glowDot(ctx, x, y, r, rgb, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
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
