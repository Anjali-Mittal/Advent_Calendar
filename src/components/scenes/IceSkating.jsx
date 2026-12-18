import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { MilestoneNote, LeaveNote } from './NoteBits';
import { useNotes } from './common';
import { box } from './people';
import { standing, OUTFITS } from './figures';
import { night, pine, snowfall } from './winter';

const heartAt = (a) => [16 * Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
const fresh = (got = 0) => ({ her: null, him: null, target: null, held: false, trail: [], got: 0, taken: [], sparks: [], lanterns: [], poofs: [], t: 0, last: 0, fin: null, spray: [], keep: got });

export function IceSkating({ text, sign, onWish }) {
  const notes = useNotes(text, 24);
  const N = Math.max(3, Math.min(8, notes.length || 3));
  const [hud, setHud] = useState({ got: 0, fin: false, started: false });
  const S = useRef(fresh());
  const sync = () => setHud({ got: S.current.got, fin: S.current.fin !== null, started: S.current.started || false });
  const again = () => { const t = S.current.t; S.current = { ...fresh(), t }; sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(1.6, Math.min(w / 390, h / 720));
    const cx = w / 2, top = h * 0.4, bot = h * 0.9, cy = (top + bot) / 2, ry = (bot - top) / 2, rx = Math.min(w * 0.47, 560 * u);
    const inIce = (x, y, k = 1) => ((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 < 1;
    const depth = (y) => 0.72 + 0.36 * ((y - top) / (bot - top));
    const rs = rng(77);
    const orbs = Array.from({ length: N }, (_, i) => { const a = (i / N) * 6.283 + 0.5 + rs() * 0.5, r = 0.45 + rs() * 0.4; return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; });
    const s0 = S.current;
    s0.orbs = orbs; if (import.meta.env.DEV) window.__sk = S;
    if (!s0.her) { s0.her = { x: cx - 30 * u, y: cy + ry * 0.35, vx: 0, vy: 0 }; s0.him = { x: cx + 20 * u, y: cy + ry * 0.38, vx: 0, vy: 0 }; }
    const ptr = (x, y) => { const s = S.current; if (s.fin !== null) return; s.target = [x, y]; s.started = true; };
    const skater = (who, p, t, happy, oi) => {
      const sc = 0.255 * u * depth(p.y), tilt = Math.max(-0.22, Math.min(0.22, p.vx * 0.0007));
      oval(g, p.x, p.y + 4, 30 * sc * 3.2, 7 * sc * 2.2, 'rgba(20,40,80,.28)');
      g.save(); g.translate(p.x, p.y); g.rotate(tilt); g.translate(-p.x, -p.y);
      standing(g, who, p.x, p.y, sc, t, { happy, outfit: OUTFITS[who][oi % 4] });
      g.restore();
    };
    return {
      down(x, y) { S.current.held = true; ptr(x, y); },
      move(x, y) { if (S.current.held) ptr(x, y); },
      up() { S.current.held = false; },
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        night(g, w, h, t, 0.34);
        // aurora curtains
        g.save(); g.globalCompositeOperation = 'lighter';
        [['80,255,190', 0.11, 0.0], ['120,160,255', 0.09, 1.7], ['255,120,200', 0.07, 3.1]].forEach(([c, a, ph], k) => {
          for (let x = 0; x < w; x += 10) { const y0 = h * (0.12 + 0.05 * k) + Math.sin(x * 0.012 + t * 0.5 + ph) * 28 * u + Math.sin(x * 0.03 - t * 0.3) * 10 * u, hh = (110 + 40 * Math.sin(x * 0.02 + t * 0.7 + ph)) * u; const gr = g.createLinearGradient(0, y0, 0, y0 + hh); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.3, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x, y0, 11, hh); }
        });
        g.restore();
        glow(g, w * 0.82, h * 0.1, 90 * u, '255,240,200', 0.35); oval(g, w * 0.82, h * 0.1, 22 * u, 22 * u, '#fff6dc'); oval(g, w * 0.82 + 7 * u, h * 0.1 - 3 * u, 20 * u, 20 * u, 'rgba(20,24,70,.22)');
        { const q = (t * 0.12) % 1; if (q < 0.18) { const k = q / 0.18, sx = w * (0.1 + 0.5 * k), sy = h * (0.04 + 0.2 * k); g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 60 * u, sy - 28 * u); g.stroke(); } }
        // pines behind the lake
        const pr = rng(3); for (let i = 0; i < 9; i++) pine(g, (i + 0.5) * (w / 9) + (pr() - 0.5) * 30, h * 0.37 + pr() * 14, (0.9 + pr() * 0.6) * u);
        // lantern string
        g.strokeStyle = 'rgba(40,30,20,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * 0.2); g.quadraticCurveTo(w / 2, h * 0.34, w, h * 0.2); g.stroke();
        for (let i = 0; i < 11; i++) { const q = (i + 0.5) / 11, x = q * w, y = h * 0.2 + (1 - (2 * q - 1) ** 2) * h * 0.07 + 4; glow(g, x, y, 22 * u, '255,205,120', 0.5 + 0.25 * Math.sin(t * 2 + i * 1.3)); oval(g, x, y, 4 * u, 5 * u, ['#ffd67a', '#ff9db0', '#ffe9b0'][i % 3]); }
        // the lake
        g.save(); g.beginPath(); g.ellipse(cx, cy, rx + 10 * u, ry + 8 * u, 0, 0, 7); g.fillStyle = '#e8eef9'; g.fill();
        g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.clip();
        const ice = g.createLinearGradient(0, top, 0, bot); ice.addColorStop(0, '#5f78b0'); ice.addColorStop(0.5, '#8fb0dc'); ice.addColorStop(1, '#bfd5f0'); g.fillStyle = ice; g.fillRect(cx - rx, top, rx * 2, bot - top);
        for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9); const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, 'rgba(255,214,140,.32)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gr; g.fillRect(x - 3 * u + Math.sin(t * 1.6 + i) * 4 * u, top, 6 * u, (bot - top) * 0.7); }
        g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const px = cx - rx + ((i * 137.5) % (rx * 2)), py = top + ((i * 71.3) % (bot - top)), tw = Math.max(0, Math.sin(t * 2.2 + i * 1.7)); if (tw > 0.2) { g.fillStyle = `rgba(255,255,255,${tw * 0.75})`; const r = (1.4 + tw * 2.2) * u; g.fillRect(px - r, py - 0.6, r * 2, 1.2); g.fillRect(px - 0.6, py - r, 1.2, r * 2); } } g.restore();
        for (let i = 0; i < 11; i++) { const q = (i + 0.5) / 11; glow(g, q * w, top + (bot - top) * 0.16, 30 * u, '255,205,130', 0.2); }
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; const cr = rng(9); for (let i = 0; i < 16; i++) { const x = cx - rx + cr() * rx * 2, y = top + cr() * (bot - top); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (cr() - 0.5) * 70 * u, y + (cr() - 0.5) * 18 * u); g.stroke(); }
        // trails carved in the ice
        s.trail = s.trail.filter((p) => t - p.t < 7);
        g.lineCap = 'round';
        for (let i = 1; i < s.trail.length; i++) { const a = s.trail[i - 2], b = s.trail[i]; if (!a || b.t - a.t > 0.15) continue; const f = 1 - (t - b.t) / 7; g.strokeStyle = `rgba(255,255,255,${0.5 * f})`; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); if (i % 5 === 0) { const hue = (i * 23 + b.k * 120) % 360; g.fillStyle = `hsla(${hue},95%,78%,${f})`; const r = (2.2 + 2 * Math.sin(t * 6 + i)) * u * f + 1; g.fillRect(b.x - r, b.y - 0.8, r * 2, 1.6); g.fillRect(b.x - 0.8, b.y - r, 1.6, r * 2); } }
        g.restore();

        // letters waiting on the ice
        orbs.forEach(([x, y], i) => {
          if (s.taken.includes(i)) return;
          const bob = Math.sin(t * 2 + i) * 4 * u;
          glow(g, x, y + bob, 44 * u, '255,225,150', 0.55 + 0.25 * Math.sin(t * 3 + i));
          g.save(); g.translate(x, y + bob); g.rotate(Math.sin(t + i) * 0.08);
          box(g, -15 * u, -10 * u, 30 * u, 21 * u, 3, '#fff3d6'); g.strokeStyle = '#d8a45a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-15 * u, -10 * u); g.lineTo(0, 3 * u); g.lineTo(15 * u, -10 * u); g.stroke();
          heart(g, 0, 4 * u, 4.5 * u, '#e0405c'); g.restore();
        });

        // skating
        const her = s.her, him = s.him;
        if (s.fin === null) {
          if (s.target) {
            const dx = s.target[0] - her.x, dy = s.target[1] - her.y, d = Math.hypot(dx, dy) || 1, pull = s.held ? 900 * u : 0;
            if (d > 10 * u) { her.vx += (dx / d) * pull * dt; her.vy += (dy / d) * pull * dt * 0.8; }
          }
          const sp = Math.hypot(her.vx, her.vy), max = 330 * u;
          if (sp > max) { her.vx *= max / sp; her.vy *= max / sp; }
          const fr = Math.pow(0.55, dt); her.vx *= fr; her.vy *= fr;
          her.x += her.vx * dt; her.y += her.vy * dt;
          if (!inIce(her.x, her.y, 0.96)) { const a = Math.atan2((her.y - cy) / ry, (her.x - cx) / rx); her.x = cx + Math.cos(a) * rx * 0.96; her.y = cy + Math.sin(a) * ry * 0.96; her.vx *= -0.3; her.vy *= -0.3; }
          const ox = her.vx >= 0 ? -44 * u : 44 * u, kx = (her.x + ox - him.x) * 5, ky = (her.y + 6 * u - him.y) * 5;
          him.vx += (kx - him.vx * 2.2) * dt * 1.4; him.vy += (ky - him.vy * 2.2) * dt * 1.4; him.x += him.vx * dt; him.y += him.vy * dt;
          orbs.forEach(([x, y], i) => {
            if (s.taken.includes(i) || Math.hypot(her.x - x, her.y - y) > 40 * u) return;
            s.taken.push(i); s.got += 1; sfx.chime();
            for (let q = 0; q < 18; q++) { const a = (q / 18) * 6.28; s.sparks.push({ x, y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110 - 40, at: t }); }
            s.lanterns.push({ x, y, at: t, hue: 20 + (s.got * 47) % 300 }); s.poofs.push({ x: her.x, y: her.y, at: t }, { x: him.x, y: him.y, at: t }); s.rings = (s.rings || []).concat([{ x, y, at: t }]); sfx.bell?.();
            if (s.got >= N) s.fin = t + 1.4;
            sync();
          });
        } else if (s.fin > 0) {
          // heart dance, then holding hands
          const k = (t - s.fin) / 7, a = ease(Math.min(1, k)) * 6.283, hs = Math.min(rx * 0.036, ry * 0.05);
          if (t >= s.fin) {
            const [hx, hy] = heartAt(a), [bx, by] = heartAt(Math.max(0, a - 0.3));
            const m = ease(Math.min(1, (t - s.fin) / 1.2)), cxh = cx, cyh = cy - 4 * hs;
            const tx = cxh + hx * hs, ty = cyh + hy * hs + 13 * hs * 0.4, ux = cxh + bx * hs, uy = cyh + by * hs + 13 * hs * 0.4;
            her.vx = (tx - her.x) * 6 * m; her.vy = (ty - her.y) * 6 * m; him.vx = (ux - him.x) * 6 * m; him.vy = (uy - him.y) * 6 * m;
            her.x += (tx - her.x) * Math.min(1, dt * 6 * m); her.y += (ty - her.y) * Math.min(1, dt * 6 * m); him.x += (ux - him.x) * Math.min(1, dt * 6 * m); him.y += (uy - him.y) * Math.min(1, dt * 6 * m);
            if (k >= 1.05) { s.done = t; s.fin = -1; sync(); }
          } else { her.vx *= 0.9; him.vx *= 0.9; }
        } else {
          const m = ease((t - s.done) / 1.5);
          her.x += (cx - 22 * u - her.x) * Math.min(1, dt * 3); her.y += (cy + ry * 0.1 - her.y) * Math.min(1, dt * 3); him.x += (cx + 24 * u - him.x) * Math.min(1, dt * 3); him.y += (cy + ry * 0.1 + 3 * u - him.y) * Math.min(1, dt * 3); her.vx = him.vx = m * 0;
        }
        if (Math.hypot(her.vx, her.vy) > 40 * u || s.fin !== null) { if (t - s.last > 0.025) { s.last = t; s.trail.push({ x: her.x, y: her.y + 2, t, k: 0 }, { x: him.x, y: him.y + 2, t, k: 1 }); } }
        if (Math.hypot(her.vx, her.vy) > 130 * u && Math.random() < 0.5) s.spray.push({ x: her.x, y: her.y, vx: -her.vx * 0.15 + (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, at: t });
        s.rings = (s.rings || []).filter((r) => t - r.at < 1.4); s.rings.forEach((r) => { const k = (t - r.at) / 1.4; g.strokeStyle = `rgba(255,236,170,${1 - k})`; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(r.x, r.y, (20 + 110 * k) * u, (8 + 44 * k) * u, 0, 0, 7); g.stroke(); });
        const order = [['her', her], ['him', him]].sort((a, b) => a[1].y - b[1].y);
        order.forEach(([who, p]) => skater(who, p, t, s.got > 0 || s.fin !== null, who === 'her' ? s.got : s.got + 1));
        for (let i = 0; i < 26; i++) { const fx = ((i * 97 + Math.sin(t * 0.4 + i) * 40 * u) % w + w) % w, fy = top - 30 * u + ((i * 53 + Math.cos(t * 0.5 + i * 2) * 30 * u) % (bot - top + 60 * u)), a = 0.4 + 0.5 * Math.sin(t * 2 + i * 3); glow(g, fx, fy, 14 * u, '255,236,150', a * 0.7); oval(g, fx, fy, 1.8 * u, 1.8 * u, `rgba(255,248,200,${a})`); }
        s.lanterns = s.lanterns.filter((l) => t - l.at < 14); s.lanterns.forEach((l) => { const k = (t - l.at); const lx = l.x + Math.sin(k * 0.9 + l.hue) * 26 * u + k * 8 * u, ly = l.y - 20 * u - k * 38 * u * (1 - k / 40); g.save(); g.globalAlpha = Math.min(1, 14 - k); glow(g, lx, ly, 46 * u, `255,${150 + (l.hue % 60)},90`, 0.6); box(g, lx - 9 * u, ly - 12 * u, 18 * u, 24 * u, [7, 7, 4, 4], '#ffbf6b'); box(g, lx - 7 * u, ly - 8 * u, 14 * u, 15 * u, 5, '#fff0b8'); g.restore(); });
        s.poofs = s.poofs.filter((p) => t - p.at < 0.9); s.poofs.forEach((p) => { const k = (t - p.at) / 0.9; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28 + k, r = (20 + 70 * k) * u; g.fillStyle = `hsla(${(i * 40) % 360},95%,75%,${1 - k})`; const q = 3.4 * u * (1 - k); g.fillRect(p.x + Math.cos(a) * r - q, p.y - 40 * u + Math.sin(a) * r * 0.7 - 0.8, q * 2, 1.6); g.fillRect(p.x + Math.cos(a) * r - 0.8, p.y - 40 * u + Math.sin(a) * r * 0.7 - q, 1.6, q * 2); } });
        if (s.done) for (let i = 0; i < 10; i++) { const q = (t * 0.2 + i / 10) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx + Math.sin(i * 2.3 + t) * 70 * u, cy - 40 * u - q * 200 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        s.spray = s.spray.filter((p) => { const age = t - p.at; if (age > 0.5) return false; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; oval(g, p.x, p.y, 1.6 * u, 1.6 * u, `rgba(255,255,255,${1 - age * 2})`); return true; });
        s.sparks = s.sparks.filter((p) => { const age = t - p.at; if (age > 0.7) return false; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; oval(g, p.x, p.y, 3.2 * u * (1 - age / 0.7), 3.2 * u * (1 - age / 0.7), '#ffe9a8'); return true; });
        snowfall(g, w, h, t);
      },
    };
  }, [N]);

  const { got, fin, started } = hud;
  const done = fin && S.current.done;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Ice skating. Press and drag to skate." />
      </div>
      {!done && <div className="sk-count">{got} / {N} letters</div>}
      <MilestoneNote text={text} at={got - 1} />
      {!done && !started && <div className="cn-hint">Hold and drag to skate. Find the letters.</div>}
      {done && <><button type="button" className="fx-btn top-btn" onClick={again}>skate again</button><LeaveNote onWish={onWish} game="skating" /><EndNotes text={text} fallback="Round and round. Always with you." sign={sign || 'me'} /></>}
    </div>
  );
}
