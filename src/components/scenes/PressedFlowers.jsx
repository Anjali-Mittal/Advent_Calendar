import { useRef } from 'react';
import { useNotes, useFound, Finale, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

const SCRIPT = "'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive";
const SANS = "'DM Sans', system-ui, sans-serif";

// blossom centre (fraction of page), tilt, kind, palette
const SPOTS = [
  [0.27, 0.15, -0.35], [0.73, 0.18, 0.3], [0.28, 0.32, 0.25], [0.74, 0.35, -0.3],
  [0.27, 0.5, -0.2], [0.72, 0.52, 0.35], [0.3, 0.66, 0.3], [0.7, 0.68, -0.25],
];
const KINDS = ['rose', 'daisy', 'cosmos', 'lavender', 'daisy', 'rose', 'cosmos', 'lavender'];
const PAL = [
  ['#e8a0b4', '#c8627f'], ['#fffaf0', '#e9dcc0'], ['#b583c9', '#7b4a98'], ['#9c88d6', '#5f4fa6'],
  ['#fff1e0', '#efc690'], ['#f1b27b', '#cf6a3c'], ['#e988ab', '#b0386a'], ['#8fa8e6', '#4f66b8'],
];

function petalPath(g, L, W, notch = 0) {
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-W, -L * 0.25, -W * 1.0, -L * 0.92, -W * 0.28 * (notch ? 1 : 0), -L);
  if (notch) g.quadraticCurveTo(0, -L * (1 - notch), W * 0.28, -L);
  g.bezierCurveTo(W * 1.0, -L * 0.92, W, -L * 0.25, 0, 0);
  g.closePath();
}

function drawPetal(g, L, W, c1, c2, notch = 0, veins = 5) {
  petalPath(g, L, W, notch);
  const gr = g.createLinearGradient(0, 0, 0, -L);
  gr.addColorStop(0, c2); gr.addColorStop(0.55, c1); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  const sh = g.createRadialGradient(0, -L * 0.5, 1, 0, -L * 0.5, L * 0.7);
  sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(1, 'rgba(0,0,0,0.12)');
  g.fillStyle = sh; g.fillRect(-W * 1.3, -L * 1.1, W * 2.6, L * 1.2);
  g.strokeStyle = 'rgba(70,30,40,0.2)'; g.lineWidth = 0.6;
  for (let v = 0; v < veins; v++) {
    const a = (v / (veins - 1) - 0.5) * 1.1;
    g.beginPath(); g.moveTo(0, -L * 0.04); g.quadraticCurveTo(Math.sin(a) * W * 0.5, -L * 0.5, Math.sin(a) * W * 0.85, -L * 0.93); g.stroke();
  }
  g.restore();
  petalPath(g, L, W, notch);
  g.strokeStyle = 'rgba(80,40,40,0.28)'; g.lineWidth = 0.8; g.stroke();
}

function leaf(g, L, W, tone) {
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(-W, -L * 0.3, -W * 0.8, -L * 0.8, 0, -L);
  g.bezierCurveTo(W * 0.8, -L * 0.8, W, -L * 0.3, 0, 0);
  const gr = g.createLinearGradient(-W, 0, W, -L);
  gr.addColorStop(0, tone[0]); gr.addColorStop(1, tone[1]);
  g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(40,55,25,0.45)'; g.lineWidth = 0.9;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L * 0.96); g.stroke();
  g.lineWidth = 0.5;
  for (let v = 1; v < 6; v++) {
    const y = -L * (v / 6.4);
    g.beginPath(); g.moveTo(0, y); g.lineTo(-W * 0.7 * (1 - v / 7), y - L * 0.09); g.moveTo(0, y); g.lineTo(W * 0.7 * (1 - v / 7), y - L * 0.09); g.stroke();
  }
}

// Builds one pressed flower sprite. Blossom centre sits at (S/2, S*0.36); returns {cv, cx, cy}
function makeFlower(kind, pal, S, seed, dpr) {
  const r = rng(seed);
  const raw = document.createElement('canvas'); raw.width = S * dpr; raw.height = S * dpr * 1.25;
  const g = raw.getContext('2d'); g.scale(dpr, dpr);
  const cx = S / 2, cy = S * 0.4;
  const stemTop = [cx, cy], stemBot = [cx + (r() - 0.5) * 14, S * 1.2];
  const stemTone = ['#7d8b52', '#566a3a'];
  // stem
  g.strokeStyle = '#5c6e3c'; g.lineWidth = Math.max(2.2, S * 0.028); g.lineCap = 'round';
  g.beginPath(); g.moveTo(...stemTop); g.quadraticCurveTo(cx + 16 + r() * 8, S * 0.8, ...stemBot); g.stroke();
  g.strokeStyle = 'rgba(190,200,140,0.5)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(cx - 1, cy + 6); g.quadraticCurveTo(cx + 15, S * 0.8, stemBot[0] - 1, stemBot[1]); g.stroke();
  // leaves
  [[0.68, -1], [0.88, 1]].forEach(([f, side], j) => {
    g.save(); g.translate(cx + 9 + (f - 0.6) * 22, S * f);
    g.rotate(side * (1.0 + j * 0.15) + (side > 0 ? 0.15 : 0));
    leaf(g, S * (0.3 + r() * 0.06), S * 0.09, stemTone); g.restore();
  });
  g.save(); g.translate(cx, cy);
  if (kind === 'lavender') {
    g.restore(); g.save();
    // a spike of little florets down the stem top
    for (let i = 0; i < 16; i++) {
      const y = cy - S * 0.16 + i * S * 0.036, sc = 1 - i * 0.012;
      [-1, 1].forEach((sd) => {
        g.save(); g.translate(cx + sd * 3 + Math.sin(i * 0.4) * 2, y); g.rotate(sd * 0.7);
        const fg = g.createRadialGradient(0, -4, 1, 0, -4, 8);
        fg.addColorStop(0, pal[0]); fg.addColorStop(1, pal[1]);
        g.fillStyle = fg; g.beginPath(); g.ellipse(0, -5 * sc, 3.3 * sc, 7 * sc, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(50,30,90,0.3)'; g.lineWidth = 0.5; g.stroke();
        g.restore();
      });
    }
    g.fillStyle = pal[0]; g.beginPath(); g.ellipse(cx, cy - S * 0.19, 3, 6, 0, 0, 7); g.fill();
  } else if (kind === 'daisy') {
    const n = 16;
    for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * 6.283 + r() * 0.08); drawPetal(g, S * 0.3 + r() * 6, S * 0.055, pal[0], pal[1], 0, 3); g.restore(); }
    const cg = g.createRadialGradient(-2, -2, 1, 0, 0, S * 0.1);
    cg.addColorStop(0, '#f5cf5a'); cg.addColorStop(1, '#b8801f');
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, S * 0.085, 0, 7); g.fill();
    g.fillStyle = 'rgba(110,70,10,0.45)';
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * S * 0.075; g.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 1.3, 1.3); }
  } else if (kind === 'cosmos') {
    const n = 8;
    for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * 6.283 + 0.2); drawPetal(g, S * 0.33, S * 0.115, pal[0], pal[1], 0.1, 7); g.restore(); }
    const cg = g.createRadialGradient(0, 0, 1, 0, 0, S * 0.07);
    cg.addColorStop(0, '#f3c94e'); cg.addColorStop(1, '#a8741a');
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, S * 0.058, 0, 7); g.fill();
  } else {
    // rose seen from above: rings of rounded petals
    const rings = [[7, S * 0.33, S * 0.17, 0], [6, S * 0.26, S * 0.15, 0.4], [5, S * 0.19, S * 0.12, 0.9], [4, S * 0.12, S * 0.09, 1.6], [3, S * 0.065, S * 0.06, 2.4]];
    rings.forEach(([n, L, W, off], ri) => {
      for (let i = 0; i < n; i++) {
        g.save(); g.rotate((i / n) * 6.283 + off);
        const dk = ri / rings.length;
        drawPetal(g, L, W, ri < 2 ? pal[0] : pal[1], ri < 2 ? pal[1] : pal[1], 0.04, 6);
        g.restore();
      }
    });
    g.fillStyle = 'rgba(90,20,40,0.35)'; g.beginPath(); g.arc(0, 0, S * 0.025, 0, 7); g.fill();
  }
  g.restore();
  // press / age: slight sepia wash, paper translucency, crease lines
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(175,140,90,0.2)'; g.fillRect(0, 0, S, S * 1.3);
  g.globalCompositeOperation = 'source-over';
  // drop shadow bake
  const cv = document.createElement('canvas'); cv.width = raw.width + 24 * dpr; cv.height = raw.height + 24 * dpr;
  const o = cv.getContext('2d');
  o.shadowColor = 'rgba(70,45,20,0.38)'; o.shadowBlur = 6 * dpr; o.shadowOffsetX = 2 * dpr; o.shadowOffsetY = 4 * dpr;
  o.drawImage(raw, 8 * dpr, 8 * dpr);
  return { cv, cx: cx + 8, cy: cy + 8 };
}

function makeBackdrop(w, h, seed) {
  const r = rng(seed);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  // dark walnut desk
  const wd = g.createLinearGradient(0, 0, w, h);
  wd.addColorStop(0, '#2b1a10'); wd.addColorStop(1, '#3d2616');
  g.fillStyle = wd; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(${r() > 0.5 ? '15,8,4' : '90,58,34'},${0.05 + r() * 0.1})`; g.lineWidth = 0.6 + r() * 1.6;
    const y = r() * h; g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 18, w * 0.7, y + (r() - 0.5) * 18, w, y + (r() - 0.5) * 12); g.stroke();
  }
  // paper sheet with deckled edge
  const m = Math.max(10, w * 0.035);
  const x0 = m, y0 = m + 4, x1 = w - m, y1 = h - m - 4;
  const edge = () => (r() - 0.5) * 2.2;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 22; g.shadowOffsetY = 6;
  g.beginPath(); g.moveTo(x0, y0);
  for (let x = x0; x <= x1; x += 6) g.lineTo(x, y0 + edge());
  for (let y = y0; y <= y1; y += 6) g.lineTo(x1 + edge(), y);
  for (let x = x1; x >= x0; x -= 6) g.lineTo(x, y1 + edge());
  for (let y = y1; y >= y0; y -= 6) g.lineTo(x0 + edge(), y);
  g.closePath(); g.fillStyle = '#efe2c4'; g.fill(); g.restore();
  g.save(); g.clip();
  const pg = g.createRadialGradient(w / 2, h * 0.42, w * 0.1, w / 2, h * 0.5, h * 0.7);
  pg.addColorStop(0, '#f6ecd2'); pg.addColorStop(0.7, '#ecdcb8'); pg.addColorStop(1, '#d8c093');
  g.fillStyle = pg; g.fillRect(0, 0, w, h);
  // fibres and grain
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? '120,90,50' : '255,250,235'},${0.03 + r() * 0.07})`;
    g.fillRect(r() * w, r() * h, 0.7 + r() * 1.4, 0.7 + r() * 1.2);
  }
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(150,120,80,${0.05 + r() * 0.08})`; g.lineWidth = 0.5;
    const x = r() * w, y = r() * h, a = r() * 6.28, l = 6 + r() * 16;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // foxing and water stains
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rad = 5 + r() * 26;
    const fg = g.createRadialGradient(x, y, 0, x, y, rad);
    fg.addColorStop(0, `rgba(160,110,50,${0.1 + r() * 0.12})`); fg.addColorStop(1, 'rgba(160,110,50,0)');
    g.fillStyle = fg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 3; i++) {
    const x = r() * w, y = r() * h, rad = 40 + r() * 60;
    g.strokeStyle = 'rgba(150,105,55,0.12)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, y, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, 7); g.stroke();
  }
  // faint ruled margin line and edge darkening
  g.strokeStyle = 'rgba(160,70,70,0.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 14, y0); g.lineTo(x0 + 14, y1); g.stroke();
  const vg = g.createLinearGradient(x0, 0, x1, 0);
  vg.addColorStop(0, 'rgba(120,80,30,0.22)'); vg.addColorStop(0.06, 'rgba(120,80,30,0)'); vg.addColorStop(0.94, 'rgba(120,80,30,0)'); vg.addColorStop(1, 'rgba(120,80,30,0.22)');
  g.fillStyle = vg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.restore();
  return c;
}

function tapeFor(g, x, y, ang, len, col) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = col; g.globalAlpha = 0.72;
  g.beginPath(); g.moveTo(-len / 2, -7);
  for (let i = 0; i <= 5; i++) g.lineTo(-len / 2 + 1.5 * (i % 2 ? 1 : -1), -7 + i * 2.8);
  g.lineTo(len / 2, 7);
  for (let i = 5; i >= 0; i--) g.lineTo(len / 2 + 1.5 * (i % 2 ? -1 : 1), -7 + i * 2.8);
  g.closePath(); g.fill();
  g.globalAlpha = 0.5; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.7;
  for (let i = -len / 2 + 6; i < len / 2; i += 8) { g.beginPath(); g.moveTo(i, -6); g.lineTo(i + 4, 6); g.stroke(); }
  g.restore();
}

function wrap(ctx, msg, maxW) {
  const words = msg.split(/\s+/); const lines = []; let cur = '';
  words.forEach((wd) => { const t2 = cur ? `${cur} ${wd}` : wd; if (ctx.measureText(t2).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t2; });
  if (cur) lines.push(cur);
  return lines;
}

export function PressedFlowers({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.min(8, Math.max(notes.length, 1));
  const { found, sel, tap } = useFound();
  const tapRef = useRef(tap); tapRef.current = tap;
  const foundRef = useRef(found); foundRef.current = found;
  const selRef = useRef(sel); selRef.current = sel;
  const notesRef = useRef(notes); notesRef.current = notes;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    try { document.fonts?.load(`500 30px ${SCRIPT}`); } catch { /* optional */ }
    const bg = makeBackdrop(w, h, 21);
    const S = Math.min(w * 0.4, h * 0.2, 170);
    const flowers = Array.from({ length: n }, (_, i) => {
      const [fx, fy, tilt] = SPOTS[i];
      const spr = makeFlower(KINDS[i], PAL[i], S, 40 + i * 13, dpr);
      return { i, x: fx * w, y: fy * h, tilt, spr, hit: S * 0.5, tape: [fy * h + S * 0.62] };
    });
    const dust = Array.from({ length: 22 }, (_, k) => { const r = rng(300 + k); return { x: r() * w, y: r() * h, s: 0.6 + r() * 1.4, sp: 3 + r() * 6, p: r() * 6 }; });
    const tapes = ['#e9b8c4', '#b9d3c2', '#f0d9a0', '#c1c8ea'];
    let selAt = 0, lastSel = null, sparks = [];

    const zoneTop = h * 0.8, zoneBot = h - 34;
    const drawSlip = (t, idx, note) => {
      const age = Math.min(1, (t - selAt) / 0.55);
      const e = 1 - (1 - age) ** 3;
      const sw = Math.min(w - 44, 340), sx = (w - sw) / 2;
      ctx.font = `500 28px ${SCRIPT}`;
      let size = 30, lines = [];
      const maxH = zoneBot - zoneTop - 46;
      for (; size >= 18; size -= 2) { ctx.font = `500 ${size}px ${SCRIPT}`; lines = wrap(ctx, note, sw - 44); if (lines.length * size * 1.18 <= maxH) break; }
      const sh = lines.length * size * 1.18 + 46;
      const sy = zoneBot - sh + (1 - e) * 22;
      ctx.save(); ctx.globalAlpha = e;
      ctx.translate(w / 2, sy + sh / 2); ctx.rotate(-0.018); ctx.translate(-w / 2, -(sy + sh / 2));
      ctx.shadowColor = 'rgba(30,15,5,0.55)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      const pg = ctx.createLinearGradient(0, sy, 0, sy + sh);
      pg.addColorStop(0, '#fffaf0'); pg.addColorStop(1, '#f4e7cc');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 4); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(150,110,70,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(160,45,55,0.8)'; ctx.font = `600 10px ${SANS}`; ctx.textAlign = 'left';
      ctx.fillText(`FLOWER ${idx + 1} OF ${n}`.split('').join(String.fromCharCode(8202)), sx + 20, sy + 20);
      ctx.fillStyle = '#3f2a1b'; ctx.font = `500 ${size}px ${SCRIPT}`; ctx.textBaseline = 'alphabetic';
      lines.forEach((ln, k) => ctx.fillText(ln, sx + 22, sy + 34 + size * 0.85 + k * size * 1.18));
      tapeFor(ctx, w / 2, sy - 1, 0.03, 66, tapes[idx % 4]);
      ctx.restore();
    };

    return {
      frame(t, dt) {
        const fnd = foundRef.current, sl = selRef.current;
        if (sl !== lastSel) { lastSel = sl; selAt = t; }
        ctx.drawImage(bg, 0, 0, w, h);
        // soft window light drifting over the page
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const lx = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.12)));
        const lg = ctx.createRadialGradient(lx, h * 0.25, 10, lx, h * 0.25, h * 0.7);
        lg.addColorStop(0, 'rgba(255,236,190,0.13)'); lg.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h); ctx.restore();

        // title
        ctx.fillStyle = 'rgba(90,60,35,0.75)'; ctx.textAlign = 'center';
        ctx.font = `500 ${Math.min(30, w * 0.08)}px ${SCRIPT}`; ctx.fillText('pressed for you', w / 2, h * 0.075);
        ctx.strokeStyle = 'rgba(120,85,50,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.088); ctx.lineTo(w * 0.7, h * 0.088); ctx.stroke();

        flowers.forEach((f) => {
          const seen = fnd.includes(f.i), isSel = sl === f.i;
          const lift = isSel ? Math.min(1, (t - selAt) / 0.4) : 0;
          const sc = 1 + 0.1 * lift;
          const sway = Math.sin(t * 0.7 + f.i) * 0.006 + (isSel ? Math.sin(t * 2.2) * 0.012 : 0);
          const { cv, cx, cy } = f.spr;
          ctx.save();
          ctx.translate(f.x, f.y); ctx.rotate(f.tilt + sway); ctx.scale(sc, sc);
          ctx.drawImage(cv, -cx, -cy, cv.width / dpr, cv.height / dpr);
          ctx.restore();
          // washi tape across the stem
          tapeFor(ctx, f.x + Math.sin(f.tilt) * -S * 0.55, f.y + Math.cos(f.tilt) * S * 0.58, f.tilt + 0.5 * (f.i % 2 ? 1 : -1), 54, tapes[f.i % 4]);
          if (!seen) {
            const pu = 0.5 + 0.5 * Math.sin(t * 2.2 + f.i * 1.3);
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const gg = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, S * 0.5);
            gg.addColorStop(0, `rgba(255,225,150,${0.12 + 0.14 * pu})`); gg.addColorStop(1, 'rgba(255,225,150,0)');
            ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(f.x, f.y, S * 0.5, 0, 7); ctx.fill();
            ctx.strokeStyle = `rgba(255,236,180,${0.25 + 0.4 * pu})`; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(f.x, f.y, S * (0.3 + 0.1 * pu), 0, 7); ctx.stroke();
            ctx.restore();
          }
        });

        // golden sparkles from a tap
        sparks = sparks.filter((s) => s.l > 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach((s) => {
          s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 30 * dt;
          ctx.fillStyle = `rgba(255,222,150,${Math.max(0, s.l)})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
        });
        ctx.restore();

        // floating dust motes
        ctx.fillStyle = 'rgba(255,245,220,0.4)';
        dust.forEach((d) => { d.y -= d.sp * dt * 0.4; d.x += Math.sin(t * 0.4 + d.p) * 0.1; if (d.y < 0) d.y = h; ctx.beginPath(); ctx.arc(d.x, d.y, d.s, 0, 7); ctx.fill(); });

        const cur = notesRef.current;
        if (sl !== null && cur[sl]) drawSlip(t, sl, cur[sl]);
      },
      down(x, y) {
        let best = null, bd = 1e9;
        flowers.forEach((f) => { const d = Math.hypot(x - f.x, y - f.y); if (d < f.hit && d < bd) { best = f; bd = d; } });
        if (best) {
          tapRef.current(best.i);
          for (let k = 0; k < 26; k++) { const a = Math.random() * 6.283, sp = 20 + Math.random() * 70; sparks.push({ x: best.x, y: best.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, r: 0.8 + Math.random() * 1.6, l: 0.8 + Math.random() * 0.8 }); }
        }
      },
    };
  }, [n]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#2b1a10' }}><canvas ref={ref} className="rl-canvas" aria-label="A page of pressed flowers" /></div>
      {sel === null && <div className="cn-hint">tap a flower</div>}
      <Finale show={found.length >= n} sign={sign}>a whole garden, kept forever ♥</Finale>
    </div>
  );
}
