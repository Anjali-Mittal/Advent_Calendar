import { useRef } from 'react';
import { useNotes, useFound, Note, Hint, Finale, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

// layout of the floating field: x, y (fractions), size
const SPOTS = [
  [0.3, 0.72, 1.5], [0.66, 0.5, 1.15], [0.22, 0.3, 0.9], [0.76, 0.24, 0.85],
  [0.5, 0.1, 0.5], [0.76, 0.1, 0.46], [0.86, 0.68, 0.7], [0.12, 0.52, 0.55],
];

const SW = 260, SH = 300;
// faceted paper lantern: shoulders, straight tapering panels, rounded corners
const P = [[84, 44], [182, 36], [238, 118], [212, 230], [52, 236], [24, 124]];
function bodyPath(c) {
  c.beginPath();
  const n = P.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(P[n - 1], P[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const cur = P[i], nxt = P[(i + 1) % n];
    if (i === 3) { // bottom rim bows down slightly
      const m = mid(cur, nxt);
      c.quadraticCurveTo(cur[0], cur[1], m[0], m[1]);
      continue;
    }
    const m = mid(cur, nxt);
    c.quadraticCurveTo(cur[0], cur[1], m[0], m[1]);
  }
  c.closePath();
}

function makeSprites(seed) {
  const r = rng(seed);
  const body = document.createElement('canvas'); body.width = SW; body.height = SH;
  const c = body.getContext('2d');
  bodyPath(c);
  const g = c.createLinearGradient(0, 30, 0, 270);
  g.addColorStop(0, '#d8361a'); g.addColorStop(0.28, '#ec6a34'); g.addColorStop(0.62, '#f9ae62'); g.addColorStop(1, '#ffeeb0');
  c.fillStyle = g; c.fill();
  c.save(); bodyPath(c); c.clip();
  for (let i = 0; i < 1100; i++) {
    c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(150,50,15,0.055)';
    c.fillRect(r() * SW, r() * SH, 1 + r() * 3, 1 + r() * 2);
  }
  // facet shading: each panel a slightly different tone
  const panels = [[24, 124, 84, 44, 118, 232, 52, 236, 'rgba(110,20,8,0.30)'], [84, 44, 130, 40, 138, 236, 118, 232, 'rgba(255,200,120,0.10)'], [130, 40, 182, 36, 212, 230, 138, 236, 'rgba(255,230,160,0.14)'], [182, 36, 238, 118, 212, 230, 212, 230, 'rgba(110,20,8,0.34)']];
  panels.forEach(([x0, y0, x1, y1, x2, y2, x3, y3, col]) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill(); });
  c.strokeStyle = 'rgba(150,40,12,0.42)'; c.lineWidth = 3; c.lineCap = 'round';
  [[84, 44, 96, 140, 70, 236], [130, 40, 138, 140, 128, 238], [182, 36, 190, 140, 176, 232], [24, 124, 52, 170, 60, 236]].forEach(([x0, y0, cx, cy, x1, y1]) => {
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
  });
  // top ring highlight
  c.strokeStyle = 'rgba(255,215,170,0.35)'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(84, 46); c.quadraticCurveTo(132, 30, 182, 38); c.stroke();
  c.restore();
  // opening seen from below
  c.beginPath(); c.moveTo(60, 238); c.quadraticCurveTo(132, 288, 208, 232); c.quadraticCurveTo(132, 206, 60, 238); c.closePath();
  c.fillStyle = '#ffe9a6'; c.fill(); c.strokeStyle = '#d9703a'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(134, 232); c.lineTo(150, 242); c.lineTo(134, 254); c.lineTo(118, 242); c.closePath();
  c.fillStyle = '#bf4a1a'; c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(136, 240, 5, 7, 0.3, 0, 7); c.fill();

  const glow = document.createElement('canvas'); glow.width = SW; glow.height = SH;
  const gc = glow.getContext('2d');
  gc.save(); bodyPath(gc); gc.clip();
  const rg = gc.createRadialGradient(134, 232, 6, 134, 205, 150);
  rg.addColorStop(0, 'rgba(255,252,215,1)'); rg.addColorStop(0.45, 'rgba(255,225,140,0.6)'); rg.addColorStop(1, 'rgba(255,170,80,0)');
  gc.fillStyle = rg; gc.fillRect(0, 0, SW, SH); gc.restore();

  const halo = document.createElement('canvas'); halo.width = halo.height = 128;
  const hc = halo.getContext('2d');
  const hg = hc.createRadialGradient(64, 64, 0, 64, 64, 64);
  hg.addColorStop(0, 'rgba(255,175,80,0.55)'); hg.addColorStop(0.4, 'rgba(255,130,50,0.18)'); hg.addColorStop(1, 'rgba(255,110,40,0)');
  hc.fillStyle = hg; hc.fillRect(0, 0, 128, 128);
  return { body, glow, halo };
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
    const r = rng(17);
    const k = Math.min(w / 390, h / 700);
    const horizon = h * 0.84;
    const { body, glow, halo } = makeSprites(3);
    const stars = Array.from({ length: 120 }, () => ({ x: r() * w, y: r() * horizon * 0.8, s: 0.3 + r() * 1.0, p: r() * 6 }));

    // the sea of lanterns
    const sea = Array.from({ length: 125 }, () => {
      const d = Math.pow(r(), 1.8); // many far, few near
      return { size: 0.07 + d * 0.5, x: r() * w, y: horizon * (0.02 + r() * 0.98), v: 3 + r() * 7, ph: r() * 6, note: -1, heat: 0, hot: 0, fade: 1 };
    });
    // the ones that carry notes: bigger, spread over the sky
    const noteSpots = [[0.28, 0.62], [0.68, 0.46], [0.2, 0.28], [0.8, 0.2], [0.5, 0.36], [0.86, 0.62], [0.42, 0.14], [0.12, 0.5]];
    const mine = Array.from({ length: n }, (_, i) => ({
      size: 0.62 + ((i * 37) % 5) * 0.09, x: noteSpots[i][0] * w, y: noteSpots[i][1] * horizon, v: 3 + (i % 3) * 1.5, ph: r() * 6, note: i, heat: 0, hot: launched.current.has(i) ? 1 : 0, fade: 1, pulse: r() * 6,
    }));
    mine.forEach((l) => { if (l.hot) l.heat = 1; });
    const all = [...sea, ...mine].sort((a, b) => a.size - b.size);
    const bursts = [];
    const sparks = Array.from({ length: 16 }, () => ({ x: r() * w, y: r() * horizon, s: 3 + r() * 5, p: r() * 6, f: 0.6 + r() * 1.4, vy: -(2 + r() * 4) }));

    const dims = (l) => { const lw = 100 * k * l.size; return [lw, lw * (SH / SW)]; };

    const drawLantern = (l, t, alpha) => {
      const [lw, lh] = dims(l);
      const bob = Math.sin(t * 0.8 + l.ph) * 3 * k * l.size;
      const x = l.x + Math.sin(t * 0.5 + l.ph) * 5 * k * l.size, y = l.y + bob;
      const heat = l.heat;
      const flick = 0.85 + 0.1 * Math.sin(t * 8 + l.ph) + 0.05 * Math.sin(t * 14 + l.ph * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'lighter';
      const hr = lw * (1.5 + 1.4 * heat);
      ctx.globalAlpha = alpha * (0.55 + 0.45 * heat);
      ctx.drawImage(halo, x - hr, y - hr * 0.9, hr * 2, hr * 2);
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'source-over';
      if (lw > 5) {
        ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.6 + l.ph) * 0.04);
        ctx.drawImage(body, -lw / 2, -lh / 2, lw, lh);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * Math.min(1, flick * (0.5 + 0.6 * heat));
        ctx.drawImage(glow, -lw / 2, -lh / 2, lw, lh);
      }
      ctx.restore();
      // hint ring on unopened note lanterns
      if (l.note >= 0 && !l.hot) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pr = lw * (0.62 + 0.12 * Math.sin(t * 2.2 + l.pulse));
        ctx.strokeStyle = `rgba(255,236,170,${0.28 + 0.18 * Math.sin(t * 2.2 + l.pulse)})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x, y, pr, 0, 7); ctx.stroke(); ctx.restore();
      }
    };

    return {
      frame(t, dt) {
        // night sky with warm haze from the lanterns
        const bg = ctx.createLinearGradient(0, 0, 0, horizon);
        bg.addColorStop(0, '#04061a'); bg.addColorStop(0.55, '#0e1236'); bg.addColorStop(0.9, '#3a2440'); bg.addColorStop(1, '#8a4a38');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        stars.forEach((s) => {
          ctx.globalAlpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.2 + s.p));
          ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 7); ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const haze = ctx.createRadialGradient(w / 2, horizon, 10, w / 2, horizon, h * 0.8);
        haze.addColorStop(0, 'rgba(255,140,60,0.28)'); haze.addColorStop(1, 'rgba(255,120,50,0)');
        ctx.fillStyle = haze; ctx.fillRect(0, 0, w, horizon); ctx.restore();

        // distant shore
        ctx.fillStyle = '#05061a';
        ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, horizon - 10 - 14 * Math.sin(x * 0.015 + 2) - 7 * Math.sin(x * 0.047));
        ctx.lineTo(w, horizon); ctx.fill();

        // lanterns drift up
        all.forEach((l) => {
          const sp = l.v * (0.5 + l.size) * k;
          l.y -= sp * dt; l.x += Math.sin(t * 0.3 + l.ph) * 2.2 * dt * k + 1.2 * dt;
          if (l.y < -60 * k) { l.y = horizon + 4; l.x = Math.random() * w; }
          if (l.x > w + 40) l.x = -30;
          const fadeIn = Math.min(1, Math.max(0, (horizon - l.y) / 28));
          l.heat += ((l.hot ? 1 : 0) - l.heat) * Math.min(1, dt * 2.5);
          l.fade = fadeIn;
        });
        all.forEach((l) => { if (l.y < horizon) drawLantern(l, t, l.fade); });

        sparks.forEach((s) => {
          s.y += s.vy * dt; if (s.y < -20) { s.y = horizon; s.x = Math.random() * w; }
          sparkle(ctx, s.x, s.y, s.s * k, 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.f * 2 + s.p)), 0);
        });

        // lake and reflections
        const wg = ctx.createLinearGradient(0, horizon, 0, h);
        wg.addColorStop(0, '#2a2442'); wg.addColorStop(1, '#05061a');
        ctx.fillStyle = wg; ctx.fillRect(0, horizon, w, h - horizon);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        all.forEach((l) => {
          if (l.y > horizon || l.size < 0.12) return;
          const [lw] = dims(l);
          const ry = horizon + (horizon - l.y) * 0.16;
          if (ry > h) return;
          const wob = Math.sin(t * 2 + l.ph + l.y * 0.05) * 3;
          ctx.globalAlpha = Math.min(0.32, 0.06 + l.size * 0.22) * (l.fade) * (0.6 + 0.8 * l.heat);
          ctx.drawImage(halo, l.x - lw * 0.9 + wob, ry - lw * 0.18, lw * 1.8, lw * 0.5);
          const sg = ctx.createLinearGradient(0, ry, 0, ry + lw * 1.1);
          sg.addColorStop(0, 'rgba(255,170,80,0.28)'); sg.addColorStop(1, 'rgba(255,170,80,0)');
          ctx.fillStyle = sg; ctx.fillRect(l.x - lw * 0.05 + wob, ry, lw * 0.1, Math.min(lw * 1.1, h - ry));
        });
        ctx.restore();
        // water shimmer lines
        ctx.fillStyle = 'rgba(255,200,140,0.05)';
        for (let i = 0; i < 18; i++) { const yy = horizon + 6 + i * ((h - horizon) / 18); ctx.fillRect(((t * 8 + i * 53) % (w + 80)) - 40, yy, 60 + (i % 5) * 20, 1); }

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
        mine.forEach((l) => {
          if (l.hot) return;
          const [lw] = dims(l);
          const d = Math.hypot(px - l.x, py - l.y);
          if (d < Math.max(36, lw * 0.75) && d < bd) { best = l; bd = d; }
        });
        if (best) {
          best.hot = 1; launched.current.add(best.note);
          bursts.push({ x: best.x, y: best.y, age: 0, p: Array.from({ length: 16 }, (_, q) => ({ a: (q / 16) * 6.283 + Math.random() * 0.3, d: 50 + Math.random() * 100, s: 4 + Math.random() * 6 })) });
          tapRef.current(best.note);
        }
      },
    };
  }, [n]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#04061a' }}><canvas ref={ref} className="rl-canvas" aria-label="A sea of floating sky lanterns" /></div>
      {sel === null ? <Hint>find the glowing lanterns</Hint> : <Note k={sel} head={`lantern ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>the whole sky is full of us ♥</Finale>
    </div>
  );
}
