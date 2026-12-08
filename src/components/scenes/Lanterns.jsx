import { useRef } from 'react';
import { useNotes, useFound, Note, Hint, Finale, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

// layout of the floating field: x, y (fractions), size
const SPOTS = [
  [0.3, 0.72, 1.5], [0.66, 0.5, 1.15], [0.22, 0.3, 0.9], [0.76, 0.24, 0.85],
  [0.5, 0.1, 0.5], [0.76, 0.1, 0.46], [0.86, 0.68, 0.7], [0.12, 0.52, 0.55],
];

const SW = 260, SH = 300;
function bodyPath(c) {
  c.beginPath();
  c.moveTo(60, 62);
  c.bezierCurveTo(72, 30, 188, 30, 200, 62);
  c.bezierCurveTo(236, 108, 232, 170, 192, 234);
  c.quadraticCurveTo(130, 270, 68, 234);
  c.bezierCurveTo(28, 170, 24, 108, 60, 62);
  c.closePath();
}

function makeSprites(seed) {
  const r = rng(seed);
  const body = document.createElement('canvas'); body.width = SW; body.height = SH;
  const c = body.getContext('2d');
  bodyPath(c);
  const g = c.createLinearGradient(0, 30, 0, 270);
  g.addColorStop(0, '#d9361a'); g.addColorStop(0.3, '#ee6a34'); g.addColorStop(0.62, '#fbb062'); g.addColorStop(1, '#fff0b4');
  c.fillStyle = g; c.fill();
  c.save(); bodyPath(c); c.clip();
  // paper fibre
  for (let i = 0; i < 900; i++) {
    c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(150,50,15,0.05)';
    c.fillRect(r() * SW, r() * SH, 1 + r() * 3, 1 + r() * 2);
  }
  // soft side shading for volume
  const sh = c.createLinearGradient(0, 0, SW, 0);
  sh.addColorStop(0, 'rgba(120,20,10,0.28)'); sh.addColorStop(0.22, 'rgba(120,20,10,0)'); sh.addColorStop(0.78, 'rgba(120,20,10,0)'); sh.addColorStop(1, 'rgba(120,20,10,0.32)');
  c.fillStyle = sh; c.fillRect(0, 0, SW, SH);
  // creases
  c.strokeStyle = 'rgba(160,45,15,0.38)'; c.lineWidth = 3; c.lineCap = 'round';
  [[92, 52, 80, 150, 96, 240], [140, 40, 150, 150, 138, 262], [188, 54, 204, 150, 182, 236]].forEach(([x0, y0, cx, cy, x1, y1]) => {
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
  });
  c.strokeStyle = 'rgba(255,230,190,0.28)'; c.lineWidth = 2;
  [[100, 56, 90, 150, 106, 238], [196, 60, 212, 150, 190, 236]].forEach(([x0, y0, cx, cy, x1, y1]) => {
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
  });
  c.restore();
  // opening seen from below
  c.beginPath(); c.moveTo(68, 234); c.quadraticCurveTo(130, 270, 192, 234); c.quadraticCurveTo(130, 208, 68, 234); c.closePath();
  c.fillStyle = '#ffeaa8'; c.fill(); c.strokeStyle = '#e07a3c'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(130, 228); c.lineTo(142, 238); c.lineTo(130, 248); c.lineTo(118, 238); c.closePath();
  c.fillStyle = '#c4501c'; c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(132, 235, 5, 7, 0.3, 0, 7); c.fill();

  // glow overlay baked inside the paper
  const glow = document.createElement('canvas'); glow.width = SW; glow.height = SH;
  const gc = glow.getContext('2d');
  gc.save(); bodyPath(gc); gc.clip();
  const rg = gc.createRadialGradient(130, 225, 6, 130, 200, 150);
  rg.addColorStop(0, 'rgba(255,252,215,1)'); rg.addColorStop(0.45, 'rgba(255,225,140,0.6)'); rg.addColorStop(1, 'rgba(255,170,80,0)');
  gc.fillStyle = rg; gc.fillRect(0, 0, SW, SH); gc.restore();
  return { body, glow };
}

function sparkle(ctx, x, y, s, a, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);
  halo.addColorStop(0, `rgba(255,236,140,${0.5 * a})`); halo.addColorStop(1, 'rgba(255,220,110,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = halo; ctx.fillRect(-s * 2.4, -s * 2.4, s * 4.8, s * 4.8);
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s); ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s);
  ctx.fillStyle = `rgba(255,243,150,${a})`; ctx.fill();
  ctx.restore();
}

export function Lanterns({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const launched = useRef(new Set());

  const ref = useCanvasScene(({ ctx, w, h }) => {
    const r = rng(9);
    const k = Math.min(w / 390, h / 700) * 1.0;
    const { body, glow } = makeSprites(3);
    const lanterns = SPOTS.slice(0, n).map(([fx, fy, size], i) => ({
      i, x: fx * w, y: fy * h, hx: fx * w, hy: fy * h, size, ph: r() * 6, up: false, heat: 0, charge: 0, vy: 0,
      targetY: h * (0.06 + (i % 4) * 0.05), drift: (r() - 0.5) * 8,
    }));
    lanterns.forEach((l) => { l.hSize = l.size; if (launched.current.has(l.i)) { l.up = true; l.charge = 1; l.heat = 1; l.y = l.targetY; l.size *= 0.55; } });
    const sparks = Array.from({ length: 22 }, () => ({ x: r() * w, y: r() * h, s: 3 + r() * 7, p: r() * 6, f: 0.6 + r() * 1.4, vy: -(2 + r() * 5), rot: r() * 1.5 }));
    const bursts = [];
    const drawLantern = (l, t) => {
      const lw = 100 * k * l.size * 1.0, lh = lw * (SH / SW);
      const bob = l.up ? 0 : Math.sin(t * 0.9 + l.ph) * 6 * k * l.size;
      const sway = Math.sin(t * 0.6 + l.ph) * 4 * k * l.size;
      const x = l.x + sway, y = l.y + bob;
      const flick = 0.85 + 0.1 * Math.sin(t * 8 + l.ph) + 0.05 * Math.sin(t * 15 + l.ph * 2);
      const heat = l.heat;
      ctx.save();
      // soft aura
      ctx.globalCompositeOperation = 'lighter';
      const ar = lw * (0.95 + 0.7 * heat);
      const ag = ctx.createRadialGradient(x, y + lh * 0.1, lw * 0.1, x, y + lh * 0.1, ar);
      ag.addColorStop(0, `rgba(255,150,70,${0.28 + 0.3 * heat})`); ag.addColorStop(1, 'rgba(255,120,50,0)');
      ctx.fillStyle = ag; ctx.fillRect(x - ar, y - ar, ar * 2, ar * 2.2);
      ctx.restore();
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.7 + l.ph) * 0.04);
      ctx.drawImage(body, -lw / 2, -lh / 2, lw, lh);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, flick * (0.55 + 0.6 * heat));
      ctx.drawImage(glow, -lw / 2, -lh / 2, lw, lh);
      ctx.restore();
    };

    return {
      frame(t, dt) {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#1a0838'); bg.addColorStop(0.55, '#200a42'); bg.addColorStop(1, '#2a0d4a');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        const vg = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.2, w / 2, h * 0.55, h * 0.85);
        vg.addColorStop(0, 'rgba(90,30,120,0.18)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);

        sparks.forEach((s) => {
          s.y += s.vy * dt; s.x += Math.sin(t * 0.5 + s.p) * 3 * dt;
          if (s.y < -20) { s.y = h + 20; s.x = Math.random() * w; }
          const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.f * 2 + s.p));
          sparkle(ctx, s.x, s.y, s.s * k, a, s.rot);
        });

        lanterns.forEach((l) => {
          if (!l.up) return;
          if (l.charge < 1) { l.charge = Math.min(1, l.charge + dt / 0.9); l.heat = l.charge * l.charge; }
          else {
            l.vy = Math.min(l.vy + 14 * dt, 46);
            if (l.y > l.targetY) l.y -= l.vy * dt; else l.y -= 1.6 * dt;
            l.x += (l.drift + 4 * Math.sin(t * 0.4 + l.ph)) * dt;
            if (l.size > l.hSize * 0.55) l.size -= 0.07 * dt * l.hSize;
          }
        });
        [...lanterns].sort((a, b) => a.size - b.size).forEach((l) => drawLantern(l, t));

        for (let j = bursts.length - 1; j >= 0; j--) {
          const b = bursts[j]; b.age += dt;
          if (b.age > 1.4) { bursts.splice(j, 1); continue; }
          b.p.forEach((q) => {
            const e = 1 - Math.pow(1 - b.age / 1.4, 2);
            sparkle(ctx, b.x + Math.cos(q.a) * q.d * e, b.y + Math.sin(q.a) * q.d * e - 18 * b.age, q.s * k * (1 - b.age / 1.4) + 1, 1 - b.age / 1.4, q.a);
          });
        }
      },
      down(px, py) {
        let best = null, bd = 1e9;
        lanterns.forEach((l) => {
          if (l.up) return;
          const lw = 100 * k * l.size;
          const d = Math.hypot(px - l.x, py - l.y);
          if (d < Math.max(34, lw * 0.6) && d < bd) { best = l; bd = d; }
        });
        if (best) {
          best.up = true; best.charge = 0; best.vy = 0; best.hSize = best.size;
          launched.current.add(best.i);
          bursts.push({ x: best.x, y: best.y, age: 0, p: Array.from({ length: 14 }, (_, q) => ({ a: (q / 14) * 6.283 + Math.random() * 0.3, d: 50 + Math.random() * 90, s: 4 + Math.random() * 6 })) });
          tapRef.current(best.i);
        }
      },
    };
  }, [n]);

  // hSize init for lanterns restored as launched
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#1a0838' }}><canvas ref={ref} className="rl-canvas" aria-label="Floating sky lanterns" /></div>
      {sel === null ? <Hint>release a lantern</Hint> : <Note k={sel} head={`lantern ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>the sky is full of us ♥</Finale>
    </div>
  );
}
