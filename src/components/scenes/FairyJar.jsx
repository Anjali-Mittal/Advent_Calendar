import { useRef } from 'react';
import { useNotes, useFound, Note, Hint, Finale, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

export function FairyJar({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const foundRef = useRef(found);
  foundRef.current = found;
  const selRef = useRef(sel);
  selRef.current = sel;

  const ref = useCanvasScene(({ ctx, w, h }) => {
    const r = rng(31);
    const jx = w * 0.5, jw = Math.min(w * 0.62, h * 0.4), jh = jw * 1.32, jBot = h * 0.74, jTop = jBot - jh;
    const left = jx - jw / 2, right = jx + jw / 2;
    const neckW = jw * 0.74;
    const bokeh = Array.from({ length: 16 }, () => ({ x: r() * w, y: r() * h * 0.6, r: 10 + r() * 26, c: ['255,214,140', '255,170,120', '200,170,255', '255,240,200'][Math.floor(r() * 4)], a: 0.05 + r() * 0.09, p: r() * 6 }));
    const grain = Array.from({ length: 26 }, () => ({ y: r(), w: 0.3 + r() * 0.7, x: r(), a: 0.05 + r() * 0.07 }));
    const bx0 = left + 16, bx1 = right - 16, by0 = jTop + jh * 0.24, by1 = jBot - 16;
    const flies = Array.from({ length: n }, (_, i) => ({
      i, x: bx0 + r() * (bx1 - bx0), y: by0 + r() * (by1 - by0), ang: r() * 6.283, turn: 0, speed: 16 + r() * 14,
      blink: 1.6 + r() * 2, bp: r() * 6, glow: 0, ex: 0, trail: [],
    }));
    const rings = [];
    const dust = Array.from({ length: 40 }, () => ({ x: bx0 + r() * (bx1 - bx0), y: by0 + r() * (by1 - by0), vx: (r() - 0.5) * 3, vy: -1 - r() * 3, a: 0.1 + r() * 0.3 }));
    const pos = (f, t, dt) => {
      // wandering flight: heading drifts, soft walls steer back in
      f.turn += (Math.random() - 0.5) * 9 * dt; f.turn *= 0.97;
      f.ang += f.turn * dt * 3;
      const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
      if (f.x < bx0 || f.x > bx1 || f.y < by0 || f.y > by1) {
        const want = Math.atan2(cy - f.y, cx - f.x);
        let d = want - f.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); f.ang += d * Math.min(1, dt * 4);
      }
      const sp = f.speed * (1 + f.ex * 1.8) * (0.7 + 0.5 * Math.sin(t * 2 + f.bp));
      f.x += Math.cos(f.ang) * sp * dt; f.y += Math.sin(f.ang) * sp * dt + Math.sin(t * 5 + f.bp) * 4 * dt;
      f.x = Math.min(bx1 + 6, Math.max(bx0 - 6, f.x)); f.y = Math.min(by1 + 6, Math.max(by0 - 6, f.y));
      f.ex = Math.max(0, f.ex - dt * 0.5);
      f.trail.push([f.x, f.y]); if (f.trail.length > 14) f.trail.shift();
    };

    const jarPath = () => {
      ctx.beginPath();
      ctx.moveTo(jx - neckW / 2, jTop);
      ctx.lineTo(jx - neckW / 2, jTop + jh * 0.08);
      ctx.bezierCurveTo(left - 2, jTop + jh * 0.12, left, jTop + jh * 0.18, left, jTop + jh * 0.3);
      ctx.lineTo(left, jBot - 22);
      ctx.quadraticCurveTo(left, jBot, left + 22, jBot);
      ctx.lineTo(right - 22, jBot);
      ctx.quadraticCurveTo(right, jBot, right, jBot - 22);
      ctx.lineTo(right, jTop + jh * 0.3);
      ctx.bezierCurveTo(right, jTop + jh * 0.18, right + 2, jTop + jh * 0.12, jx + neckW / 2, jTop + jh * 0.08);
      ctx.lineTo(jx + neckW / 2, jTop);
      ctx.closePath();
    };

    return {
      frame(t, dt = 0.016) {
        const cnt = foundRef.current.length;
        // room
        const bg = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.5, h * 0.8);
        bg.addColorStop(0, '#3a2a40'); bg.addColorStop(1, '#0f0a16');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        bokeh.forEach((b) => {
          const tw = 0.7 + 0.3 * Math.sin(t * 0.8 + b.p);
          const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
          g.addColorStop(0, `rgba(${b.c},${b.a * tw})`); g.addColorStop(0.8, `rgba(${b.c},${b.a * tw * 0.8})`); g.addColorStop(1, `rgba(${b.c},0)`);
          ctx.fillStyle = g; ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
        });
        // table
        const ty = jBot - jh * 0.1;
        const tg = ctx.createLinearGradient(0, ty, 0, h);
        tg.addColorStop(0, '#6a4630'); tg.addColorStop(1, '#2c1a10');
        ctx.fillStyle = tg; ctx.fillRect(0, ty, w, h - ty);
        grain.forEach((g) => { ctx.fillStyle = `rgba(20,10,5,${g.a})`; ctx.fillRect(g.x * w * 0.5, ty + g.y * (h - ty), g.w * w * 0.6, 1.1); });
        // light cast on table
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const lp = ctx.createRadialGradient(jx, ty + 12, 4, jx, ty + 12, jw * 0.95);
        lp.addColorStop(0, `rgba(255,214,120,${0.28 + cnt * 0.03})`); lp.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.save(); ctx.translate(0, ty + 12); ctx.scale(1, 0.28); ctx.translate(0, -(ty + 12));
        ctx.fillStyle = lp; ctx.fillRect(0, ty - jw, w, jw * 2); ctx.restore(); ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(jx, jBot + 2, jw * 0.52, 8, 0, 0, 7); ctx.fill();

        // inside glow of jar (grows as you collect)
        ctx.save(); jarPath(); ctx.clip();
        ctx.fillStyle = 'rgba(255,230,160,0.04)'; ctx.fillRect(left, jTop, jw, jh);
        const ig = ctx.createRadialGradient(jx, jTop + jh * 0.55, 6, jx, jTop + jh * 0.55, jw * 0.8);
        ig.addColorStop(0, `rgba(255,220,120,${0.10 + cnt * 0.035})`); ig.addColorStop(1, 'rgba(255,220,120,0)');
        ctx.fillStyle = ig; ctx.fillRect(left, jTop, jw, jh);

        // fireflies
        ctx.globalCompositeOperation = 'lighter';
        // dust motes catching the light
        dust.forEach((d) => {
          d.x += d.vx * dt + Math.sin(t + d.y) * 0.1; d.y += d.vy * dt;
          if (d.y < by0 - 10) { d.y = by1; d.x = bx0 + Math.random() * (bx1 - bx0); }
          ctx.fillStyle = `rgba(255,240,190,${d.a * (0.4 + cnt * 0.08)})`; ctx.beginPath(); ctx.arc(d.x, d.y, 0.8, 0, 7); ctx.fill();
        });
        flies.forEach((f) => {
          pos(f, t, dt);
          ctx.strokeStyle = 'rgba(255,240,150,0.12)'; ctx.lineWidth = 1.2; ctx.beginPath(); f.trail.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
          const isOn = foundRef.current.includes(f.i);
          const pulse = Math.pow(0.5 + 0.5 * Math.sin((t / f.blink) * 6.283 + f.bp), 2.2);
          const lit = Math.min(1.4, (isOn ? 1 : 0.15 + 0.85 * pulse) + f.ex * 0.5);
          f.glow += ((isOn ? 1 : 0) - f.glow) * 0.06;
          const gr = (14 + 18 * lit + 20 * f.glow) * (w / 330);
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, gr);
          g.addColorStop(0, `rgba(255,250,200,${0.95 * lit})`); g.addColorStop(0.25, `rgba(220,255,120,${0.5 * lit})`); g.addColorStop(1, 'rgba(180,230,60,0)');
          ctx.fillStyle = g; ctx.fillRect(f.x - gr, f.y - gr, gr * 2, gr * 2);
          ctx.fillStyle = `rgba(255,255,230,${0.5 + 0.5 * lit})`; ctx.beginPath(); ctx.arc(f.x, f.y, 1.7, 0, 7); ctx.fill();
          if (selRef.current === f.i) { ctx.strokeStyle = 'rgba(255,240,170,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(f.x, f.y, gr * 0.6 + Math.sin(t * 4) * 2, 0, 7); ctx.stroke(); }
        });
        for (let k = rings.length - 1; k >= 0; k--) {
          const g = rings[k]; g.age += dt; if (g.age > 1.2) { rings.splice(k, 1); continue; }
          ctx.strokeStyle = `rgba(255,245,170,${0.6 * (1 - g.age / 1.2)})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(g.x, g.y, 6 + g.age * 60, 0, 7); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        // tiny bodies + wings
        flies.forEach((f) => {
          ctx.fillStyle = 'rgba(30,20,10,0.8)'; ctx.beginPath(); ctx.ellipse(f.x - 3, f.y - 0.5, 3, 1.3, -0.3, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.6;
          const flap = Math.sin(t * 60 + f.i) * 0.5;
          ctx.beginPath(); ctx.ellipse(f.x - 3, f.y - 3, 3.2, 1.2, -0.7 + flap, 0, 7); ctx.stroke();
        });
        ctx.restore();

        // glass
        jarPath();
        ctx.fillStyle = 'rgba(210,230,255,0.06)'; ctx.fill();
        const eg = ctx.createLinearGradient(left, 0, right, 0);
        eg.addColorStop(0, 'rgba(255,255,255,0.55)'); eg.addColorStop(0.08, 'rgba(255,255,255,0.12)'); eg.addColorStop(0.5, 'rgba(255,255,255,0.03)'); eg.addColorStop(0.92, 'rgba(255,255,255,0.12)'); eg.addColorStop(1, 'rgba(255,255,255,0.4)');
        ctx.strokeStyle = eg; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.save(); jarPath(); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.beginPath(); ctx.roundRect(left + jw * 0.08, jTop + jh * 0.22, jw * 0.055, jh * 0.5, 6); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.beginPath(); ctx.roundRect(right - jw * 0.12, jTop + jh * 0.3, jw * 0.03, jh * 0.28, 4); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.ellipse(jx, jBot - 3, jw * 0.42, 5, 0, 0, 7); ctx.fill();
        ctx.restore();

        // cork lid + twine
        const lx = jx - neckW / 2 - 4, lw2 = neckW + 8, ly = jTop - jh * 0.1, lh2 = jh * 0.12;
        const cg = ctx.createLinearGradient(lx, 0, lx + lw2, 0);
        cg.addColorStop(0, '#8a5a34'); cg.addColorStop(0.35, '#c99660'); cg.addColorStop(1, '#7a4c2a');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.roundRect(lx, ly, lw2, lh2, 6); ctx.fill();
        ctx.fillStyle = 'rgba(60,30,10,0.35)';
        for (let k = 0; k < 26; k++) ctx.fillRect(lx + ((k * 37) % 100) / 100 * lw2, ly + ((k * 53) % 100) / 100 * lh2, 1.6, 1.2);
        ctx.strokeStyle = '#e6d3a8'; ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) { const yy = jTop + k * 3.2; ctx.beginPath(); ctx.moveTo(jx - neckW / 2, yy); ctx.lineTo(jx + neckW / 2, yy + 1); ctx.stroke(); }
        ctx.strokeStyle = '#e6d3a8'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(jx, jTop + 8); ctx.quadraticCurveTo(jx - 22, jTop + 20, jx - 20, jTop + 4); ctx.moveTo(jx, jTop + 8); ctx.quadraticCurveTo(jx + 22, jTop + 20, jx + 20, jTop + 4); ctx.stroke();
      },
      down(px, py) {
        let best = null, bd = 1e9;
        flies.forEach((f) => { const d = Math.hypot(px - f.x, py - f.y); if (d < 34 && d < bd) { best = f; bd = d; } });
        if (best) { best.ex = 1.5; rings.push({ x: best.x, y: best.y, age: 0 }); tapRef.current(best.i); }
      },
    };
  }, [n]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#0f0a16' }}><canvas ref={ref} className="rl-canvas" aria-label="A jar of fireflies" /></div>
      {sel === null ? <Hint>catch a firefly</Hint> : <Note k={sel} head={`firefly ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>all of them are yours ♥</Finale>
    </div>
  );
}
