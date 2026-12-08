import { useRef } from 'react';
import { useNotes, useFound, Note, Hint, Finale, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

const N = 8;
const heartXY = (t) => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];

function milkyWay(w, h, seed) {
  const r = rng(seed);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.save(); g.translate(w * 0.55, h * 0.32); g.rotate(-0.62);
  const band = g.createLinearGradient(0, -h * 0.2, 0, h * 0.2);
  band.addColorStop(0, 'rgba(120,130,220,0)'); band.addColorStop(0.5, 'rgba(150,150,235,0.16)'); band.addColorStop(1, 'rgba(120,130,220,0)');
  g.fillStyle = band; g.fillRect(-w * 1.2, -h * 0.2, w * 2.4, h * 0.4);
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * w * 1.6, y = (r() + r() + r() - 1.5) * h * 0.12, rad = 20 + r() * 70;
    const cg = g.createRadialGradient(x, y, 0, x, y, rad);
    const warm = r() > 0.7;
    cg.addColorStop(0, warm ? 'rgba(255,200,170,0.07)' : 'rgba(160,170,255,0.08)'); cg.addColorStop(1, 'rgba(120,130,220,0)');
    g.fillStyle = cg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 5200; i++) {
    const x = (r() - 0.5) * w * 1.8, y = (r() + r() + r() - 1.5) * h * 0.13;
    g.fillStyle = `rgba(235,235,255,${0.1 + r() * 0.45})`; g.fillRect(x, y, 0.8 + r() * 0.8, 0.8 + r() * 0.8);
  }
  // dark dust lane
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 18; i++) {
    const x = (r() - 0.5) * w * 1.3, y = (r() - 0.5) * h * 0.04, rad = 14 + r() * 40;
    const dg = g.createRadialGradient(x, y, 0, x, y, rad);
    dg.addColorStop(0, 'rgba(0,0,0,0.4)'); dg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = dg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.restore();
  return c;
}

function landscape(w, h, seed) {
  const r = rng(seed);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const base = h * 0.9;
  const glow = g.createLinearGradient(0, base - h * 0.14, 0, base);
  glow.addColorStop(0, 'rgba(70,110,140,0)'); glow.addColorStop(1, 'rgba(90,120,150,0.32)');
  g.fillStyle = glow; g.fillRect(0, base - h * 0.14, w, h * 0.14);
  g.fillStyle = '#04060f';
  g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) g.lineTo(x, base - 10 - 20 * Math.sin(x * 0.011 + 1) - 10 * Math.sin(x * 0.034) - 4 * Math.sin(x * 0.09));
  g.lineTo(w, h); g.fill();
  // pines
  for (let i = 0; i < 40; i++) {
    const x = r() * w, hh = 16 + r() * 34, y = base - 6 - 16 * Math.sin(x * 0.011 + 1) - 8 * Math.sin(x * 0.034) + 6;
    g.beginPath(); g.moveTo(x, y - hh); g.lineTo(x + hh * 0.22, y - hh * 0.35); g.lineTo(x + hh * 0.13, y - hh * 0.35); g.lineTo(x + hh * 0.3, y); g.lineTo(x - hh * 0.3, y); g.lineTo(x - hh * 0.13, y - hh * 0.35); g.lineTo(x - hh * 0.22, y - hh * 0.35); g.closePath(); g.fill();
  }
  g.fillRect(0, base + 6, w, h);
  return c;
}

const SCRIPT = "'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive";

// largest font size (<= max) at which the wrapped text fits the box
function fitText(ctx, msg, maxW, maxH, max, min = 20) {
  let size = max, lines = [];
  for (; size >= min; size -= 2) {
    ctx.font = `500 ${size}px ${SCRIPT}`;
    lines = wrapLines(ctx, msg, maxW);
    if (lines.length * size * 1.2 <= maxH) break;
  }
  return { size, lines };
}

function wrapLines(ctx, msg, maxW) {
  const words = msg.split(/\s+/); const lines = []; let cur = '';
  words.forEach((wd) => { const t2 = cur ? `${cur} ${wd}` : wd; if (ctx.measureText(t2).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t2; });
  if (cur) lines.push(cur);
  return lines;
}

// Notes 1-8 belong to the eight stars. An optional 9th block (about ten words) is
// written across the sky once the heart is complete.
export function Constellation({ text, sign }) {
  const [head, ...rest] = String(text || '').split(/\n\s*={3,}\s*\n/);
  const all = useNotes(head, 9);
  const notes = all.slice(0, N);
  const n = Math.min(N, Math.max(notes.length, 1));
  const message = rest.join(' ').trim() || (all.length > N ? all[N] : '');
  const { found, sel, tap } = useFound();
  const tapRef = useRef(tap);
  tapRef.current = tap;
  const foundRef = useRef(found);
  foundRef.current = found;
  const selRef = useRef(sel);
  selRef.current = sel;

  const ref = useCanvasScene(({ ctx, w, h }) => {
    try { document.fonts?.load(`500 30px ${SCRIPT}`); } catch { /* font optional */ }
    const r = rng(101);
    const k = Math.min(w / 390, h / 700);
    const sky = Array.from({ length: Math.round((w * h) / 520) }, () => {
      const m = r();
      return { x: r() * w, y: r() * h * 0.9, s: m > 0.985 ? 1.5 + r() : m > 0.9 ? 0.9 + r() * 0.5 : 0.35 + r() * 0.45, p: r() * 6, f: 0.5 + r() * 2.2, c: r() > 0.82 ? '255,214,180' : r() > 0.6 ? '190,210,255' : '255,255,255', a: 0.35 + r() * 0.6 };
    });
    const mw = milkyWay(w, h, 7);
    const land = landscape(w, h, 4);
    const cx = w / 2, cy = h * 0.36;
    const sc = Math.min((w * 0.84) / 32, (h * 0.3) / 28);
    const P = (t) => { const [x, y] = heartXY(t); return [cx + x * sc, cy - (y + 2.85) * sc]; };
    const stars = Array.from({ length: N }, (_, i) => { const [x, y] = P((Math.PI * 2 * i) / N); return { i, x, y }; });
    const heartBottom = cy + 14.2 * sc;
    const zoneTop = heartBottom + 34, zoneBot = h * 0.82;
    const safeY = (zoneTop + zoneBot) / 2;
    const outline = Array.from({ length: 150 }, (_, i) => P((Math.PI * 2 * i) / 150));
    const segStart = {};
    const whispers = [];
    let now = 0, nextAmbient = 12;
    const notesNow = notes;
    let doneAt = null;
    let shoot = { t0: 3, x: 0, y: 0, a: 0 };
    const respawn = (t) => { shoot = { t0: t + 5 + Math.random() * 6, x: w * (0.2 + Math.random() * 0.7), y: h * (0.04 + Math.random() * 0.25), a: 0.5 + Math.random() * 0.4 }; };

    const bigStar = (x, y, size, a, gold) => {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const rr = size * 5;
      const hg = ctx.createRadialGradient(x, y, 0, x, y, rr);
      hg.addColorStop(0, gold ? `rgba(255,225,150,${0.8 * a})` : `rgba(210,225,255,${0.7 * a})`); hg.addColorStop(0.25, gold ? `rgba(255,200,110,${0.25 * a})` : `rgba(160,190,255,${0.2 * a})`); hg.addColorStop(1, 'rgba(120,150,255,0)');
      ctx.fillStyle = hg; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      ctx.strokeStyle = gold ? `rgba(255,236,190,${0.8 * a})` : `rgba(235,242,255,${0.7 * a})`; ctx.lineWidth = 1;
      const sp = size * 4.2;
      ctx.beginPath(); ctx.moveTo(x - sp, y); ctx.lineTo(x + sp, y); ctx.moveTo(x, y - sp); ctx.lineTo(x, y + sp); ctx.stroke();
      const sp2 = sp * 0.55; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(x - sp2, y - sp2); ctx.lineTo(x + sp2, y + sp2); ctx.moveTo(x - sp2, y + sp2); ctx.lineTo(x + sp2, y - sp2); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(x, y, size * 0.7, 0, 7); ctx.fill();
      ctx.restore();
    };

    return {
      frame(t, dt) {
        const fnd = foundRef.current;
        now = t;
        const done = fnd.length >= n;
        if (done && doneAt === null) { doneAt = t; if (message) whispers.forEach((q) => { q.dur = Math.min(q.dur, t - q.t0 + 1.2); }); }
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#02030c'); bg.addColorStop(0.5, '#070c26'); bg.addColorStop(0.85, '#14224a'); bg.addColorStop(1, '#2a3c66');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(mw, 0, 0);
        sky.forEach((s) => {
          const tw = 0.55 + 0.45 * Math.sin(t * s.f + s.p);
          ctx.fillStyle = `rgba(${s.c},${s.a * tw})`;
          if (s.s < 0.9) ctx.fillRect(s.x, s.y, s.s * 1.3, s.s * 1.3); else { ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 7); ctx.fill(); }
        });

        // shooting star
        if (t > shoot.t0) {
          const p = (t - shoot.t0) / 1.1;
          if (p > 1) respawn(t);
          else {
            const len = 140 * k, x = shoot.x + p * 260 * k, y = shoot.y + p * 120 * k, a = Math.sin(p * Math.PI) * shoot.a;
            const g = ctx.createLinearGradient(x, y, x - len, y - len * 0.46);
            g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len, y - len * 0.46); ctx.stroke();
          }
        }

        // constellation lines
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N;
          if (!(fnd.includes(i) && fnd.includes(j))) continue;
          if (segStart[i] === undefined) segStart[i] = t;
          const p = Math.min(1, (t - segStart[i]) / 0.9);
          const a = stars[i], b = stars[j];
          ctx.strokeStyle = 'rgba(255,224,160,0.55)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,200,120,0.15)'; ctx.lineWidth = 5; ctx.stroke();
        }
        ctx.restore();

        // heart completes: outline stars light up one after another
        if (done) {
          const prog = Math.min(1, (t - doneAt) / 3.2);
          const cnt = Math.floor(prog * outline.length);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const hg = ctx.createRadialGradient(cx, cy, 5, cx, cy, sc * 18);
          hg.addColorStop(0, `rgba(255,170,150,${0.16 * prog})`); hg.addColorStop(1, 'rgba(255,140,120,0)');
          ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h * 0.7);
          for (let i = 0; i < cnt; i++) {
            const [x, y] = outline[i];
            const a = 0.45 + 0.5 * Math.sin(t * 2 + i);
            ctx.fillStyle = `rgba(255,226,170,${0.35 + 0.4 * a})`; ctx.beginPath(); ctx.arc(x, y, 1.1 + (i % 3) * 0.4, 0, 7); ctx.fill();
            if (i % 5 === 0) { const rr = 7; const g = ctx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,220,160,0.4)'); g.addColorStop(1, 'rgba(255,220,160,0)'); ctx.fillStyle = g; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
          }
          ctx.restore();
        }

        // the eight note stars
        stars.slice(0, n).forEach((s) => {
          const on = fnd.includes(s.i);
          const pulse = 0.75 + 0.25 * Math.sin(t * 2.2 + s.i);
          bigStar(s.x, s.y, (on ? 5 : 3.6) * k + 1, on ? 1 : pulse, on);
          if (!on) {
            ctx.strokeStyle = `rgba(230,240,255,${0.18 + 0.15 * Math.sin(t * 2 + s.i)})`; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(s.x, s.y, 20 * k + 3 * Math.sin(t * 2 + s.i), 0, 7); ctx.stroke();
          }
          if (selRef.current === s.i) { ctx.strokeStyle = 'rgba(255,236,170,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(s.x, s.y, 22 * k + 3 * Math.sin(t * 4), 0, 7); ctx.stroke(); }
        });

        // sky message, written letter by letter
        if (done && message) {
          ctx.save();
          const { size, lines } = fitText(ctx, message, w * 0.82, zoneBot - zoneTop, Math.max(28, Math.min(48, w * 0.11)));
          ctx.font = `500 ${size}px ${SCRIPT}`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const total = lines.join('').length;
          const shown = Math.max(0, Math.floor((t - doneAt - 3.2) * 12));
          let left = Math.min(total, shown);
          const y0 = safeY - ((lines.length - 1) * size * 1.2) / 2;
          lines.forEach((ln, idx) => {
            const part = ln.slice(0, Math.max(0, left)); left -= ln.length;
            if (!part) return;
            // keep centered on full line width so letters appear in place
            const full = ctx.measureText(ln).width; const x0 = w / 2 - full / 2;
            ctx.textAlign = 'left';
            ctx.shadowColor = 'rgba(255,214,150,0.85)'; ctx.shadowBlur = 14;
            ctx.fillStyle = '#fff3d6'; ctx.fillText(part, x0, y0 + idx * size * 1.2);
          });
          ctx.restore();
        }

        // faint light-writing: tapped notes drift across the sky and fade, again and again
        if (t > nextAmbient && fnd.length && !(done && message)) {
          const idx = fnd[Math.floor(Math.random() * fnd.length)];
          if (notesNow[idx]) whispers.push({ text: notesNow[idx], t0: t, y: safeY, peak: 0.4, dur: 7 });
          nextAmbient = t + 8 + Math.random() * 5;
        }
        for (let q = whispers.length - 1; q >= 0; q--) {
          const wsp = whispers[q]; const p = (t - wsp.t0) / wsp.dur;
          if (p > 1) { whispers.splice(q, 1); continue; }
          const a = wsp.peak * Math.min(1, p / 0.22) * Math.min(1, (1 - p) / 0.55);
          ctx.save();
          const { size, lines } = fitText(ctx, wsp.text, w * 0.82, zoneBot - zoneTop, Math.max(26, Math.min(42, w * 0.095)));
          ctx.font = `500 ${size}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = `rgba(255,214,150,${a})`; ctx.shadowBlur = 18;
          ctx.fillStyle = `rgba(255,243,214,${a})`;
          const drift = (p - 0.5) * 18;
          lines.forEach((ln, idx) => ctx.fillText(ln, w / 2 + drift, wsp.y + (idx - (lines.length - 1) / 2) * size * 1.2));
          ctx.restore();
        }
        ctx.drawImage(land, 0, 0);
      },
      down(px, py) {
        let best = null, bd = 1e9;
        stars.slice(0, n).forEach((s) => { const d = Math.hypot(px - s.x, py - s.y); if (d < 38 && d < bd) { best = s; bd = d; } });
        if (best) { if (!(message && foundRef.current.length >= n)) whispers.push({ text: notesNow[best.i] || '', t0: now, y: safeY, peak: 0.9, dur: 6 }); tapRef.current(best.i); }
      },
    };
  }, [n, message, notes.join('|')]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#02030c' }}><canvas ref={ref} className="rl-canvas" aria-label="A starry night sky" /></div>
      {sel === null && <Hint>tap the bright stars</Hint>}
      <Finale show={found.length >= n && !message} sign={sign}>we made a heart in the sky ♥</Finale>
    </div>
  );
}
