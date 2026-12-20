import { useRef, useState } from 'react';
import { useCanvasScene } from './scenes/useCanvasScene';

// A sealed envelope on the birthday table. Tap it: the flap opens, the letter rises, her voice note plays.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
function heart(ctx, x, y, s, a) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; ctx.fillStyle = '#ff8fa8'; ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -4, -8, -14, 0, -6); ctx.bezierCurveTo(8, -14, 14, -4, 0, 6); ctx.fill(); ctx.restore(); }

export function BdayVoice({ L, gift, audio, onNext }) {
  const [open, setOpen] = useState(false);
  const openRef = useRef(setOpen); openRef.current = setOpen;
  const ref = useCanvasScene(({ ctx, w, h, canvas }) => {
    const r = mulberry(5), u = Math.min(w / 390, h / 760);
    const ew = clamp(Math.min(w * 0.74, h * 0.46), 200, 420), eh = ew * 0.66, cx = w / 2, edgeY = h * 0.66;
    let cy = h * 0.5, o = 0, opened = false, hover = false;
    const stars = Array.from({ length: 40 }, () => ({ x: r() * w, y: r() * h * 0.35, s: 0.4 + r() * 1.1, p: r() * 6 }));
    const bokeh = Array.from({ length: 22 }, () => ({ x: r() * w, y: r() * h * 0.7, r: (8 + r() * 26) * u, p: r() * 6, c: r() < 0.6 ? '255,185,100' : '225,140,200' }));
    const fx = [];
    const hit = (px, py) => Math.abs(px - cx) < ew * 0.55 && Math.abs(py - cy) < eh * 0.7;
    return {
      frame(t, dt) {
        ctx.fillStyle = '#07050c'; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, cx, h * 0.5, Math.max(w, h) * 0.55, '150,70,60', 0.38);
        bokeh.forEach((b) => glowDot(ctx, b.x, b.y, b.r, b.c, 0.12 + 0.07 * Math.sin(t + b.p)));
        for (let i = 1; i < 14; i++) { const q = i / 14; glowDot(ctx, w * q, 14 + 130 * u * q * (1 - q), 22 * u, '255,190,100', 0.55 * (0.85 + 0.15 * Math.sin(t * 2 + i * 1.7))); }
        ctx.restore();
        stars.forEach((st) => { ctx.globalAlpha = 0.2 + 0.3 * Math.sin(t + st.p) ** 2; ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
        const wood = ctx.createLinearGradient(0, edgeY, 0, h); wood.addColorStop(0, '#7a4630'); wood.addColorStop(1, '#3d2018');
        ctx.beginPath(); ctx.moveTo(w * 0.02, edgeY); ctx.lineTo(w * 0.98, edgeY); ctx.lineTo(w * 1.4, h); ctx.lineTo(-w * 0.4, h); ctx.closePath(); ctx.fillStyle = wood; ctx.fill();
        ctx.strokeStyle = 'rgba(30,12,8,.35)'; ctx.lineWidth = 2; for (let i = 1; i < 8; i++) { const q = i / 8; ctx.beginPath(); ctx.moveTo(w * (0.02 + 0.96 * q), edgeY); ctx.lineTo(w * (-0.4 + 1.8 * q), h); ctx.stroke(); }
        ctx.fillStyle = '#a5684a'; ctx.fillRect(w * 0.02, edgeY - 2, w * 0.96, 5);
        if (opened) o = Math.min(1, o + dt / 1.1);
        const e = o * o * (3 - 2 * o), tgt = opened ? h * 0.4 : h * 0.5; cy += (tgt - cy) * Math.min(1, dt * 3);
        const bob = opened ? 0 : Math.sin(t * 1.6) * 4 * u;
        const x0 = cx - ew / 2, y0 = cy - eh / 2 + bob;
        // pulsing voice rings
        if (!opened) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const q = ((t * 0.5 + i / 3) % 1); ctx.strokeStyle = `rgba(255,170,200,${0.4 * (1 - q)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy + bob, ew * (0.6 + q * 0.5), eh * (0.7 + q * 0.5), 0, 0, TAU); ctx.stroke(); } glowDot(ctx, cx, cy, ew * (0.8 + (hover ? 0.2 : 0)), '255,150,190', 0.22 + (hover ? 0.15 : 0)); ctx.restore(); }
        ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx, edgeY + 8 * u + (cy - h * 0.5) * 0.2, ew * 0.46, 11 * u, 0, 0, TAU); ctx.fill(); ctx.restore();
        // back of envelope
        ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16; ctx.fillStyle = '#d9c3a0'; ctx.beginPath(); ctx.roundRect(x0, y0, ew, eh, 6); ctx.fill(); ctx.shadowBlur = 0;
        // letter
        const ly = y0 + eh * 0.08 - e * eh * 0.62;
        ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.roundRect(x0 + ew * 0.07, ly, ew * 0.86, eh * 0.9, 4); ctx.fill();
        ctx.fillStyle = 'rgba(160,90,110,.5)'; for (let i = 0; i < 4; i++) ctx.fillRect(x0 + ew * 0.16, ly + eh * (0.14 + i * 0.1), ew * (0.68 - (i === 3 ? 0.3 : 0)), 2.5);
        const bw = ew * 0.5; ctx.fillStyle = 'rgba(214,100,140,.75)'; for (let i = 0; i < 17; i++) { const bh = (6 + 22 * Math.abs(Math.sin(i * 1.3 + 1)) * (opened ? 0.6 + 0.4 * Math.sin(t * 6 + i) : 1)) * u; ctx.fillRect(x0 + ew * 0.25 + (i / 16) * bw, ly + eh * 0.66 - bh / 2, 3 * u, bh); }
        // front pockets
        const fg = ctx.createLinearGradient(x0, y0, x0 + ew, y0 + eh); fg.addColorStop(0, '#f1e2c4'); fg.addColorStop(1, '#e2cda8');
        ctx.beginPath(); ctx.moveTo(x0, y0 + eh); ctx.lineTo(x0 + ew / 2, y0 + eh * 0.45); ctx.lineTo(x0 + ew, y0 + eh); ctx.closePath(); ctx.fillStyle = '#e8d6b4'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + ew / 2, y0 + eh * 0.52); ctx.lineTo(x0, y0 + eh); ctx.closePath(); ctx.fillStyle = '#e6d3ad'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(x0 + ew, y0); ctx.lineTo(x0 + ew / 2, y0 + eh * 0.52); ctx.lineTo(x0 + ew, y0 + eh); ctx.closePath(); ctx.fillStyle = '#dcc79f'; ctx.fill();
        ctx.beginPath(); ctx.roundRect(x0, y0, ew, eh, 6); ctx.strokeStyle = 'rgba(120,80,40,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
        // flap
        const apex = y0 + eh * 0.56 - e * eh * 1.12;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + ew / 2, apex); ctx.lineTo(x0 + ew, y0); ctx.closePath();
        ctx.fillStyle = o > 0.5 ? '#c9b08a' : fg; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = o > 0.5 ? 0 : 8; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(120,80,40,.4)'; ctx.stroke();
        // wax seal
        if (o < 0.5) { const sy = apex - 0, sx = cx, sr = ew * 0.075, a = 1 - o * 2; ctx.save(); ctx.globalAlpha = a; ctx.translate(sx, sy - eh * 0.04); const sg = ctx.createRadialGradient(-sr * 0.3, -sr * 0.3, 1, 0, 0, sr * 1.2); sg.addColorStop(0, '#d4546a'); sg.addColorStop(1, '#8e1f36'); ctx.beginPath(); ctx.arc(0, 0, sr, 0, TAU); ctx.fillStyle = sg; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 6; ctx.fill(); ctx.shadowBlur = 0; heart(ctx, 0, 0, sr / 14, 0.9); ctx.restore(); }
        if (opened) { if (r() < dt * 8) fx.push({ x: cx + (r() - 0.5) * ew * 0.8, y: y0 + eh * 0.2, vx: (r() - 0.5) * 40, vy: -30 - r() * 70, age: 0, life: 1.8, s: (4 + r() * 5) * u, h: r() < 0.4 }); }
        else { sparkle(ctx, cx + Math.cos(t * 1.1) * ew * 0.55, cy + Math.sin(t * 1.5) * eh * 0.5, 6 * u, 0.5 + 0.5 * Math.sin(t * 3), t); sparkle(ctx, cx - Math.cos(t * 0.9) * ew * 0.5, cy + Math.sin(t * 1.2) * eh * 0.55, 5 * u, 0.5 + 0.5 * Math.sin(t * 2.3), -t); }
        for (let j = fx.length - 1; j >= 0; j--) { const p = fx[j]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.age > p.life) { fx.splice(j, 1); continue; } const a = 1 - p.age / p.life; if (p.h) heart(ctx, p.x, p.y, 0.9 * u, a); else sparkle(ctx, p.x, p.y, p.s, a, p.age * 3); }
      },
      down(px, py) { if (opened || !hit(px, py)) return; opened = true; tone([523, 659, 784, 1047], 1.1, 0.05); for (let i = 0; i < 18; i++) fx.push({ x: cx, y: cy, vx: (r() - 0.5) * 240, vy: -40 - r() * 160, age: 0, life: 1.2, s: (4 + r() * 5) * u, h: i % 3 === 0 }); setTimeout(() => openRef.current(true), 1100); },
      move(px, py) { const hv = !opened && hit(px, py); if (hv !== hover) { hover = hv; if (canvas) canvas.style.cursor = hv ? 'pointer' : 'default'; } },
      up() {},
    };
  }, []);
  return (
    <div className="bg-over">
      <canvas ref={ref} className="bg-cv" aria-label="A sealed envelope. Tap it." />
      <div className="bd-top"><h2>{open ? L.vcT2 : L.vcT1}</h2><p>{open ? '' : L.vcH}</p></div>
      {open && (
        <div className="bg-card bottom">
          <p className="bg-note">{L.vcCard}</p>
          {audio}
          {gift.sign && <p className="bg-sign">— {gift.sign}</p>}
          <button type="button" className="bd-btn" onClick={onNext}>{L.next}</button>
        </div>
      )}
    </div>
  );
}
