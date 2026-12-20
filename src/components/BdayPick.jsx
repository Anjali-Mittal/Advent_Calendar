import { useRef } from 'react';
import { useCanvasScene } from './scenes/useCanvasScene';

// Three gifts on the table, each bobbing and sparkling. He picks one.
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
function blossom(ctx, x, y, r, c0, c1, petals, rot) {
  for (let i = 0; i < petals; i++) {
    const a = rot + (i / petals) * TAU; ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const g = ctx.createRadialGradient(0, -r * 0.5, 0, 0, -r * 0.5, r * 0.7); g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.beginPath(); ctx.ellipse(0, -r * 0.5, r * 0.42, r * 0.55, 0, 0, TAU); ctx.fillStyle = g; ctx.shadowColor = 'rgba(60,0,40,.35)'; ctx.shadowBlur = r * 0.15; ctx.fill(); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, TAU); ctx.fillStyle = 'rgba(255,230,170,.9)'; ctx.fill();
}
function leaf(c, x, y, len, wid, ang) {
  c.save(); c.translate(x, y); c.rotate(ang);
  const g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, '#183e22'); g.addColorStop(1, '#5e9650');
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * 0.72, 0, -len); c.bezierCurveTo(-wid * 0.9, -len * 0.72, -wid, -len * 0.25, 0, 0); c.fillStyle = g; c.fill(); c.restore();
}

export function BdayPick({ L, onPick, done = [] }) {
  const pickRef = useRef(onPick); pickRef.current = onPick;
  const ref = useCanvasScene(({ ctx, w, h, canvas }) => {
    const r = mulberry(9), u = Math.min(w / 390, h / 760);
    const s = clamp(Math.min(w / 3.3, h * 0.3), 96, 250), baseY = h * 0.56, gap = Math.min(w / 3, s * 1.2);
    const items = [{ k: 'bouquet', x: w / 2 - gap, label: L.pkA }, { k: 'voice', x: w / 2, label: L.pkB }, { k: 'morning', x: w / 2 + gap, label: L.pkC }].map((it, i) => ({ ...it, p: i * 1.7, hov: 0, sel: 0 }));
    const stars = Array.from({ length: 40 }, () => ({ x: r() * w, y: r() * h * 0.35, s: 0.4 + r() * 1.1, p: r() * 6 }));
    const bokeh = Array.from({ length: 22 }, () => ({ x: r() * w, y: r() * h * 0.7, r: (8 + r() * 26) * u, p: r() * 6, c: r() < 0.6 ? '255,185,100' : '225,140,200' }));
    const fx = []; let chosen = null, ct = 0, hover = null;
    const hit = (px, py) => items.find((it) => !done.includes(it.k) && Math.abs(px - it.x) < s * 0.46 && py > baseY - s * 0.75 && py < baseY + s * 0.5);
    const drawBouquet = (t, hs) => {
      ctx.save(); ctx.scale(hs, hs); ctx.translate(0, s * 0.05);
      ctx.beginPath(); ctx.moveTo(-s * 0.04, s * 0.42); ctx.lineTo(-s * 0.36, -s * 0.08); ctx.quadraticCurveTo(0, -s * 0.2, s * 0.36, -s * 0.1); ctx.lineTo(s * 0.04, s * 0.42); ctx.closePath();
      const kg = ctx.createLinearGradient(-s * 0.36, 0, s * 0.36, s * 0.4); kg.addColorStop(0, '#9d6c3a'); kg.addColorStop(1, '#7e5329'); ctx.fillStyle = kg; ctx.fill();
      [[-0.2, -0.22, -0.5], [0.04, -0.3, 0], [0.22, -0.2, 0.5], [-0.12, -0.28, -0.25], [0.14, -0.28, 0.25]].forEach(([lx, ly, a]) => leaf(ctx, s * lx, s * (ly + 0.14), s * 0.3, s * 0.07, a));
      blossom(ctx, -s * 0.12, -s * 0.12, s * 0.17, '#9db6f2', '#6a86d6', 9, t * 0.05);
      blossom(ctx, s * 0.14, -s * 0.16, s * 0.15, '#f7b4cf', '#e0709c', 5, 0.3);
      blossom(ctx, -s * 0.02, -s * 0.24, s * 0.15, '#fde4ee', '#f0a6c4', 9, 0.1);
      blossom(ctx, s * 0.0, -s * 0.04, s * 0.14, '#f4a9c4', '#d9638f', 7, 0.8);
      ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.06); ctx.lineTo(-s * 0.04, s * 0.42); ctx.lineTo(s * 0.12, -s * 0.02); ctx.quadraticCurveTo(-s * 0.1, s * 0.06, -s * 0.36, -s * 0.06); ctx.closePath();
      const f1 = ctx.createLinearGradient(-s * 0.36, 0, 0, s * 0.4); f1.addColorStop(0, '#d8aa6c'); f1.addColorStop(1, '#b58650'); ctx.fillStyle = f1; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 8; ctx.fill(); ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.moveTo(s * 0.36, -s * 0.07); ctx.lineTo(s * 0.04, s * 0.42); ctx.lineTo(-s * 0.1, -s * 0.0); ctx.quadraticCurveTo(s * 0.14, s * 0.06, s * 0.36, -s * 0.07); ctx.closePath(); ctx.fillStyle = '#c89a5c'; ctx.fill();
      ctx.fillStyle = '#e07a9b'; [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(0, s * 0.24); ctx.bezierCurveTo(d * s * 0.06, s * 0.14, d * s * 0.16, s * 0.16, d * s * 0.12, s * 0.26); ctx.bezierCurveTo(d * s * 0.08, s * 0.3, d * s * 0.02, s * 0.28, 0, s * 0.24); ctx.fill(); });
      ctx.restore();
    };
    const drawBook = (hs) => {
      ctx.save(); ctx.scale(hs, hs); const bw = s * 0.7, bh = s * 0.46;
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 14; ctx.fillStyle = '#d9c3a0'; ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 5); ctx.fill(); ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.moveTo(-bw / 2, bh / 2); ctx.lineTo(0, -bh * 0.02); ctx.lineTo(bw / 2, bh / 2); ctx.closePath(); ctx.fillStyle = '#e8d6b4'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-bw / 2, -bh / 2); ctx.lineTo(0, bh * 0.05); ctx.lineTo(-bw / 2, bh / 2); ctx.closePath(); ctx.fillStyle = '#e6d3ad'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(bw / 2, -bh / 2); ctx.lineTo(0, bh * 0.05); ctx.lineTo(bw / 2, bh / 2); ctx.closePath(); ctx.fillStyle = '#dcc79f'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-bw / 2, -bh / 2); ctx.lineTo(0, bh * 0.1); ctx.lineTo(bw / 2, -bh / 2); ctx.closePath(); ctx.fillStyle = '#f1e2c4'; ctx.fill(); ctx.strokeStyle = 'rgba(120,80,40,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
      const sy = bh * 0.1, sr = s * 0.07, sg = ctx.createRadialGradient(-sr * 0.3, sy - sr * 0.3, 1, 0, sy, sr * 1.2); sg.addColorStop(0, '#d4546a'); sg.addColorStop(1, '#8e1f36');
      ctx.beginPath(); ctx.arc(0, sy, sr, 0, TAU); ctx.fillStyle = sg; ctx.fill();
      ctx.fillStyle = '#ffd7df'; ctx.beginPath(); const hr = sr * 0.4; ctx.moveTo(0, sy + hr * 0.9); ctx.bezierCurveTo(-hr * 1.6, sy - hr * 0.2, -hr * 0.9, sy - hr * 1.5, 0, sy - hr * 0.6); ctx.bezierCurveTo(hr * 0.9, sy - hr * 1.5, hr * 1.6, sy - hr * 0.2, 0, sy + hr * 0.9); ctx.fill();
      ctx.strokeStyle = 'rgba(255,170,200,.85)'; ctx.lineWidth = 2.5; for (let i = -2; i <= 2; i++) { const hh = s * 0.05 + Math.abs(i % 2) * s * 0.03; ctx.beginPath(); ctx.moveTo(-bw * 0.28 + (i + 2) * bw * 0.14, -bh * 0.36 - hh * 0.3); ctx.lineTo(-bw * 0.28 + (i + 2) * bw * 0.14, -bh * 0.36 + hh * 0.3); ctx.stroke(); }
      ctx.restore();
    };
    const drawBox = (hs) => {
      ctx.save(); ctx.scale(hs, hs); const bw = s * 0.62, bh = s * 0.46, top = s * 0.12;
      const g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0); g.addColorStop(0, '#5b2a78'); g.addColorStop(0.5, '#7a3d9a'); g.addColorStop(1, '#4e2268');
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 14; ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2 + top / 2, bw, bh, 5); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#8c4cb0'; ctx.beginPath(); ctx.roundRect(-bw / 2 - 5, -bh / 2 - top / 2, bw + 10, top + 4, 4); ctx.fill();
      const rb = ctx.createLinearGradient(0, 0, s * 0.1, 0); rb.addColorStop(0, '#d9b05a'); rb.addColorStop(0.5, '#f4dc8e'); rb.addColorStop(1, '#c69a45');
      ctx.fillStyle = rb; ctx.fillRect(-s * 0.05, -bh / 2 - top / 2, s * 0.1, bh + top + 2); ctx.fillRect(-bw / 2, top / 2 - s * 0.05 - 4, bw, s * 0.1);
      const by = -bh / 2 - top / 2; ctx.fillStyle = rb;
      [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(0, by); ctx.bezierCurveTo(d * s * 0.05, by - s * 0.18, d * s * 0.2, by - s * 0.16, d * s * 0.15, by - s * 0.02); ctx.bezierCurveTo(d * s * 0.1, by + s * 0.03, d * s * 0.03, by + s * 0.02, 0, by); ctx.fill(); ctx.strokeStyle = 'rgba(140,100,30,.5)'; ctx.lineWidth = 1; ctx.stroke(); });
      ctx.beginPath(); ctx.ellipse(0, by, s * 0.035, s * 0.03, 0, 0, TAU); ctx.fillStyle = '#e8c46a'; ctx.fill();
      ctx.restore();
    };
    return {
      frame(t, dt) {
        ctx.fillStyle = '#07050c'; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, w / 2, h * 0.5, Math.max(w, h) * 0.55, '150,70,60', 0.38);
        bokeh.forEach((b) => glowDot(ctx, b.x, b.y, b.r, b.c, 0.12 + 0.07 * Math.sin(t + b.p)));
        for (let i = 1; i < 14; i++) { const q = i / 14; glowDot(ctx, w * q, 14 + 130 * u * q * (1 - q), 22 * u, '255,190,100', 0.55 * (0.85 + 0.15 * Math.sin(t * 2 + i * 1.7))); }
        ctx.restore();
        stars.forEach((st) => { ctx.globalAlpha = 0.2 + 0.3 * Math.sin(t + st.p) ** 2; ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
        const edge = baseY + s * 0.44, wood = ctx.createLinearGradient(0, edge, 0, h); wood.addColorStop(0, '#7a4630'); wood.addColorStop(1, '#3d2018');
        ctx.beginPath(); ctx.moveTo(w * 0.02, edge); ctx.lineTo(w * 0.98, edge); ctx.lineTo(w * 1.4, h); ctx.lineTo(-w * 0.4, h); ctx.closePath(); ctx.fillStyle = wood; ctx.fill();
        ctx.strokeStyle = 'rgba(30,12,8,.35)'; ctx.lineWidth = 2; for (let i = 1; i < 8; i++) { const q = i / 8; ctx.beginPath(); ctx.moveTo(w * (0.02 + 0.96 * q), edge); ctx.lineTo(w * (-0.4 + 1.8 * q), h); ctx.stroke(); }
        ctx.fillStyle = '#a5684a'; ctx.fillRect(w * 0.02, edge - 2, w * 0.96, 5);
        if (chosen) ct += dt;
        items.forEach((it) => {
          const isC = chosen === it.k, fade = chosen ? (isC ? 1 : clamp(1 - ct * 2.2, 0, 1)) : 1;
          it.hov += (((hover === it.k && !chosen) ? 1 : 0) - it.hov) * Math.min(1, dt * 9);
          if (fade <= 0) return;
          const bob = Math.sin(t * 1.6 + it.p) * s * 0.025, hs = 1 + it.hov * 0.09 + (isC ? Math.min(ct, 0.7) * 0.5 : 0), x = it.x, y = baseY + bob - (isC ? ct * s * 0.3 : 0);
          const dn = done.includes(it.k); ctx.globalAlpha = fade * (dn ? 0.5 : 1);
          ctx.save(); ctx.globalAlpha = 0.45 * fade; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, edge + 6, s * 0.34 * (1 - it.hov * 0.1), s * 0.06, 0, 0, TAU); ctx.fill(); ctx.restore();
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, y, s * (0.62 + it.hov * 0.2 + 0.05 * Math.sin(t * 2 + it.p)), it.k === 'bouquet' ? '255,150,190' : it.k === 'voice' ? '140,175,255' : '200,140,255', 0.22 + it.hov * 0.2); ctx.restore();
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.2 + it.p) * 0.025);
          if (it.k === 'bouquet') drawBouquet(t, hs); else if (it.k === 'voice') drawBook(hs); else drawBox(hs);
          ctx.restore();
          if (!dn) for (let q = 0; q < 2; q++) sparkle(ctx, x + Math.cos(t * 0.9 + it.p + q * 3) * s * 0.42, y + Math.sin(t * 1.3 + it.p * 2 + q * 2) * s * 0.4, s * 0.045, (0.5 + 0.5 * Math.sin(t * 3 + it.p + q * 4)) * fade, t + q);
          ctx.globalAlpha = fade; ctx.fillStyle = '#ffe9c9'; ctx.font = `600 ${clamp(s * 0.13, 17, 30)}px Caveat, cursive`; ctx.textAlign = 'center'; ctx.fillText(it.label, x, edge + clamp(s * 0.2, 28, 48)); ctx.globalAlpha = 1;
          if (dn) { ctx.fillStyle = '#ff8fa8'; ctx.font = `${clamp(s * 0.2, 24, 44)}px serif`; ctx.textAlign = 'center'; ctx.fillText('♥', x, y - s * 0.4); }
        });
        for (let j = fx.length - 1; j >= 0; j--) { const p = fx[j]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; if (p.age > p.life) { fx.splice(j, 1); continue; } sparkle(ctx, p.x, p.y, p.s, 1 - p.age / p.life, p.age * 4); }
        if (chosen && ct > 0.8 && !chosen.done) { pickRef.current(chosen); chosen = { done: true }; }
      },
      down(px, py) {
        if (chosen) return; const it = hit(px, py); if (!it) return;
        chosen = it.k; ct = 0; tone([523, 659, 784, 1047], 0.9, 0.05);
        for (let i = 0; i < 26; i++) fx.push({ x: it.x, y: baseY, vx: (r() - 0.5) * 320, vy: -60 - r() * 220, age: 0, life: 0.9 + r() * 0.6, s: (4 + r() * 6) * u });
      },
      move(px, py) { if (chosen) return; const it = hit(px, py); const nk = it ? it.k : null; if (nk !== hover) { hover = nk; if (canvas) canvas.style.cursor = nk ? 'pointer' : 'default'; } },
      up() {},
    };
  }, []);
  return (
    <div className="bg-over">
      <canvas ref={ref} className="bg-cv" aria-label="Three gifts. Pick one." />
      <div className="bd-top"><h2>{done.length ? L.pkT2 : L.pkT}</h2><p>{done.length ? L.pkH2 : L.pkH}</p></div>
    </div>
  );
}
