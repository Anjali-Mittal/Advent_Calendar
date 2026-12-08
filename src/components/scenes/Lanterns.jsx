import { useRef } from 'react';
import { useNotes, useFound, Note, Hint, Finale, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

function lanternPath(ctx, x, y, w, h) {
  // soft paper lantern: wider at the belly, narrower at the mouth
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, y - h * 0.5);
  ctx.bezierCurveTo(x - w * 0.62, y - h * 0.3, x - w * 0.6, y + h * 0.28, x - w * 0.38, y + h * 0.5);
  ctx.lineTo(x + w * 0.38, y + h * 0.5);
  ctx.bezierCurveTo(x + w * 0.6, y + h * 0.28, x + w * 0.62, y - h * 0.3, x + w * 0.34, y - h * 0.5);
  ctx.closePath();
}

export function Lanterns({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const launched = useRef(new Set());

  const ref = useCanvasScene(({ ctx, w, h }) => {
    const r = rng(21);
    const horizon = h * 0.66;
    const stars = Array.from({ length: 130 }, () => ({ x: r() * w, y: r() * horizon * 0.95, s: 0.3 + r() * 1.1, p: r() * 6 }));
    const lanterns = Array.from({ length: n }, (_, i) => {
      const depth = r(); // 0 far .. 1 near
      return {
        i, depth, x: w * (0.14 + ((i + r() * 0.5) / n) * 0.74), baseY: horizon + 14 + depth * (h - horizon - 56),
        size: 0.55 + depth * 0.55, base: 0, heat: 0, charge: 0, prog: 0, ph: r() * 6, up: false, y: 0, vy: 0, t0: 0, drift: (r() - 0.5) * 0.6, targetY: h * (0.1 + r() * 0.32),
      };
    });
    lanterns.forEach((l) => { l.base = l.size; l.y = l.baseY; if (launched.current.has(l.i)) { l.up = true; l.y = l.targetY; l.vy = 0; l.t0 = 0; l.heat = 1; l.prog = 1; l.size = l.base * 0.45; } });
    const embers = [];
    const ripples = [];

    const drawSky = (t) => {
      const g = ctx.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, '#050a1c'); g.addColorStop(0.55, '#14204a'); g.addColorStop(0.85, '#3a3566'); g.addColorStop(1, '#a86a72');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // milky way
      ctx.save(); ctx.translate(w * 0.35, h * 0.2); ctx.rotate(-0.5);
      const mw = ctx.createLinearGradient(0, -h * 0.2, 0, h * 0.2);
      mw.addColorStop(0, 'rgba(180,190,255,0)'); mw.addColorStop(0.5, 'rgba(190,200,255,0.12)'); mw.addColorStop(1, 'rgba(180,190,255,0)');
      ctx.fillStyle = mw; ctx.fillRect(-w, -h * 0.2, w * 2, h * 0.4); ctx.restore();
      stars.forEach((s) => {
        ctx.globalAlpha = (0.45 + 0.45 * Math.sin(t * 1.3 + s.p)) * (1 - s.y / horizon * 0.5);
        ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;
      // moon
      const mx = w * 0.8, my = h * 0.16, mr = w * 0.055;
      const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 6);
      halo.addColorStop(0, 'rgba(255,240,200,0.35)'); halo.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = halo; ctx.fillRect(mx - mr * 6, my - mr * 6, mr * 12, mr * 12);
      const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
      mg.addColorStop(0, '#fffdf0'); mg.addColorStop(1, '#f0dfae');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(190,170,120,0.25)';
      [[-0.3, -0.2, 0.2], [0.25, 0.1, 0.25], [-0.1, 0.4, 0.14]].forEach(([a, b, c]) => { ctx.beginPath(); ctx.arc(mx + a * mr, my + b * mr, c * mr, 0, 7); ctx.fill(); });
      // hills
      ctx.fillStyle = '#0a1128';
      ctx.beginPath(); ctx.moveTo(0, horizon);
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, horizon - 14 - 18 * Math.sin(x * 0.012 + 1) - 9 * Math.sin(x * 0.037));
      ctx.lineTo(w, horizon); ctx.fill();
    };

    const drawWater = (t) => {
      const g = ctx.createLinearGradient(0, horizon, 0, h);
      g.addColorStop(0, '#2a2b52'); g.addColorStop(1, '#070c1e');
      ctx.fillStyle = g; ctx.fillRect(0, horizon, w, h - horizon);
      // moon reflection
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 14; k++) {
        const yy = horizon + 6 + k * ((h - horizon) / 15);
        const ww = 12 + k * 3 + Math.sin(t * 2 + k) * 6;
        ctx.fillStyle = `rgba(255,236,190,${0.18 - k * 0.011})`;
        ctx.fillRect(w * 0.8 - ww / 2 + Math.sin(t * 1.5 + k * 0.8) * 4, yy, ww, 1.6);
      }
      ctx.restore();
    };

    const drawLantern = (l, t, alpha = 1) => {
      const s = l.size * (w / 330);
      const lw = 38 * s, lh = 46 * s;
      const sway = l.up ? Math.sin(t * 1.1 + l.ph) * 3 * s : 0;
      const bob = l.up ? 0 : Math.sin(t * 1.4 + l.ph) * 2 * s;
      const x = l.x + sway, y = l.y + bob;
      const flick = 1 + 0.07 * Math.sin(t * 9 + l.ph) + 0.04 * Math.sin(t * 17 + l.ph * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      // outer glow
      ctx.globalCompositeOperation = 'lighter';
      const gr = lw * (2.6 + 1.6 * l.heat) * flick;
      const og = ctx.createRadialGradient(x, y, lw * 0.2, x, y, gr);
      og.addColorStop(0, `rgba(255,170,70,${0.55 + 0.25 * l.heat})`); og.addColorStop(0.4, 'rgba(255,120,40,0.18)'); og.addColorStop(1, 'rgba(255,100,30,0)');
      ctx.fillStyle = og; ctx.fillRect(x - gr, y - gr, gr * 2, gr * 2);
      ctx.globalCompositeOperation = 'source-over';
      // paper body
      lanternPath(ctx, x, y, lw, lh);
      const bg = ctx.createLinearGradient(x - lw / 2, 0, x + lw / 2, 0);
      bg.addColorStop(0, '#c4521c'); bg.addColorStop(0.5, '#ffb04e'); bg.addColorStop(1, '#c4521c');
      ctx.fillStyle = bg; ctx.fill();
      ctx.save(); lanternPath(ctx, x, y, lw, lh); ctx.clip();
      const ig = ctx.createRadialGradient(x, y + lh * 0.3, 0, x, y + lh * 0.2, lh * 0.8);
      ig.addColorStop(0, `rgba(255,248,210,${0.95 * flick})`); ig.addColorStop(0.5, 'rgba(255,200,100,0.55)'); ig.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = ig; ctx.fillRect(x - lw, y - lh, lw * 2, lh * 2);
      ctx.strokeStyle = 'rgba(120,40,10,0.28)'; ctx.lineWidth = 0.8 * s;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * lw * 0.13, y - lh * 0.5); ctx.quadraticCurveTo(x + k * lw * 0.3, y, x + k * lw * 0.17, y + lh * 0.5); ctx.stroke(); }
      ctx.restore();
      // top rim and mouth
      ctx.fillStyle = '#5a2410'; ctx.fillRect(x - lw * 0.35, y - lh * 0.52, lw * 0.7, 3.2 * s);
      ctx.fillStyle = 'rgba(255,238,170,0.95)'; ctx.beginPath(); ctx.ellipse(x, y + lh * 0.5, lw * 0.36, 3.2 * s, 0, 0, 7); ctx.fill();
      ctx.restore();
    };

    const drawReflection = (l, t) => {
      const s = l.size * (w / 330);
      const y = horizon + (horizon - (l.up ? l.y : l.baseY)) * -1; // mirror about horizon
      const ry = l.up ? horizon + (horizon - l.y) * 0.35 : l.baseY + 26 * s;
      if (ry < horizon || ry > h) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const hh = 70 * s;
      for (let k = 0; k < 9; k++) {
        const yy = ry + k * (hh / 9);
        const ww = (30 - k * 2) * s * (1 + 0.25 * Math.sin(t * 3 + k + l.ph));
        ctx.fillStyle = `rgba(255,150,60,${(l.up ? 0.12 : 0.28) - k * 0.026})`;
        ctx.fillRect(l.x - ww / 2 + Math.sin(t * 2 + k * 0.9 + l.ph) * 3, yy, ww, 2.4 * s);
      }
      ctx.restore();
    };

    return {
      frame(t, dt) {
        drawSky(t); drawWater(t);
        const list = [...lanterns].sort((a, b) => (a.up ? -1 : a.baseY) - (b.up ? -1 : b.baseY));
        list.forEach((l) => {
          if (l.up) {
            if (l.charge < 1) {
              // the flame swells, the paper fills with warm air
              l.charge = Math.min(1, l.charge + dt / 1.1);
              l.heat = l.charge * l.charge;
              l.y = l.baseY - 5 * l.heat;
            } else {
              l.vy = Math.min(l.vy + 9 * dt, 30 + l.depth * 8);
              const span = Math.max(1, l.baseY - l.targetY);
              l.prog = Math.min(1, (l.baseY - l.y) / span);
              const slow = l.prog >= 1 ? 0.04 : 1;
              l.y -= l.vy * dt * slow;
              if (l.prog >= 1) l.y -= 1.1 * dt;
              l.x += (4 + l.drift * 9 + 5 * Math.sin(t * 0.5 + l.ph)) * dt;
              l.size = l.base * (1 - 0.55 * Math.min(1, l.prog));
              if (l.y > 0 && Math.random() < dt * 22 && l.prog < 1) embers.push({ x: l.x + (Math.random() - 0.5) * 8, y: l.y + 14 * l.size, vx: (Math.random() - 0.5) * 10, vy: 10 + Math.random() * 12, life: 1 });
            }
          }
          drawReflection(l, t);
        });
        list.forEach((l) => drawLantern(l, t));
        // water ripples from launches
        for (let k = ripples.length - 1; k >= 0; k--) {
          const rp = ripples[k]; rp.age += dt; if (rp.age > 2.6) { ripples.splice(k, 1); continue; }
          ctx.strokeStyle = `rgba(255,190,120,${0.35 * (1 - rp.age / 2.6)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(rp.x, rp.y, 10 + rp.age * 46 * rp.s, 3 + rp.age * 12 * rp.s, 0, 0, 7); ctx.stroke();
        }
        // rising embers
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let k = embers.length - 1; k >= 0; k--) {
          const e = embers[k]; e.life -= dt * 0.8; if (e.life <= 0) { embers.splice(k, 1); continue; }
          e.x += e.vx * dt; e.y += e.vy * dt;
          ctx.fillStyle = `rgba(255,${150 + 80 * e.life | 0},60,${e.life * 0.8})`; ctx.beginPath(); ctx.arc(e.x, e.y, 1.3, 0, 7); ctx.fill();
        }
        ctx.restore();
      },
      down(px, py) {
        let best = null, bd = 1e9;
        lanterns.forEach((l) => {
          if (l.up) return;
          const d = Math.hypot(px - l.x, py - l.y);
          if (d < Math.max(32, 40 * l.size) && d < bd) { best = l; bd = d; }
        });
        if (best) { best.up = true; best.vy = 0; best.charge = 0; launched.current.add(best.i); ripples.push({ x: best.x, y: best.baseY + 26 * best.size * (w / 330), age: 0, s: best.size }); tapRef.current(best.i); }
      },
    };
  }, [n]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame"><canvas ref={ref} className="rl-canvas" aria-label="Lanterns floating on a lake" /></div>
      {sel === null ? <Hint>release a lantern</Hint> : <Note k={sel} head={`lantern ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>the sky is full of us ♥</Finale>
    </div>
  );
}
