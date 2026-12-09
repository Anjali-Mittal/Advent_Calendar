import { useRef } from 'react';
import { useNotes, useFound, rng } from './common';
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

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

function petalPath(g, L, W, notch = 0) {
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-W * 0.9, -L * 0.2, -W * 1.05, -L * 0.88, -W * 0.3 * (notch ? 1 : 0), -L);
  if (notch) g.quadraticCurveTo(0, -L * (1 - notch), W * 0.3, -L);
  g.bezierCurveTo(W * 1.05, -L * 0.88, W * 0.9, -L * 0.2, 0, 0);
  g.closePath();
}

function drawPetal(g, L, W, c1, c2, o = {}) {
  const r = o.r || Math.random; const notch = o.notch || 0; const veins = o.veins || 9;
  g.save();
  g.shadowColor = 'rgba(55,20,30,0.34)'; g.shadowBlur = o.shadow ?? 4; g.shadowOffsetY = 1.2;
  petalPath(g, L, W, notch);
  const gr = g.createLinearGradient(0, 0, 0, -L);
  gr.addColorStop(0, c2); gr.addColorStop(0.5, mix2(c1, c2, 0.35)); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fill();
  g.shadowColor = 'transparent';
  g.save(); petalPath(g, L, W, notch); g.clip();
  // per-petal tone drift
  g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.04 + r() * 0.1})` : `rgba(70,20,45,${0.03 + r() * 0.09})`;
  g.fillRect(-W * 1.3, -L * 1.1, W * 2.6, L * 1.2);
  // fine lengthwise grain, like the real thing
  for (let k = 0; k < veins * 3; k++) {
    const a = (k / (veins * 3 - 1) - 0.5) * 1.7 + (r() - 0.5) * 0.06;
    g.strokeStyle = k % 2 ? `rgba(255,255,255,${0.07 + r() * 0.1})` : `rgba(80,30,50,${0.06 + r() * 0.1})`;
    g.lineWidth = 0.4 + r() * 0.7;
    g.beginPath(); g.moveTo(0, -L * 0.02); g.quadraticCurveTo(Math.sin(a) * W * 0.45, -L * 0.5, Math.sin(a) * W * 1.05, -L * 0.96); g.stroke();
  }
  // crinkles from pressing
  for (let k = 0; k < 4; k++) {
    const y = -L * (0.25 + r() * 0.6), x = (r() - 0.5) * W;
    g.strokeStyle = `rgba(90,50,40,${0.1 + r() * 0.1})`; g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(x - W * 0.3, y); g.quadraticCurveTo(x, y - 3 - r() * 3, x + W * 0.3, y + (r() - 0.5) * 5); g.stroke();
  }
  // papery browning at the tip and a lighter, translucent rim
  const tg = g.createRadialGradient(0, -L, 0, 0, -L, L * 0.34);
  tg.addColorStop(0, `rgba(125,85,40,${o.brown ?? 0.34})`); tg.addColorStop(1, 'rgba(125,85,40,0)');
  g.fillStyle = tg; g.fillRect(-W * 1.3, -L * 1.1, W * 2.6, L * 1.2);
  const cg = g.createRadialGradient(0, 0, 0, 0, 0, L * 0.3);
  cg.addColorStop(0, 'rgba(70,25,35,0.28)'); cg.addColorStop(1, 'rgba(70,25,35,0)');
  g.fillStyle = cg; g.fillRect(-W * 1.3, -L * 0.4, W * 2.6, L * 0.5);
  g.restore();
  petalPath(g, L, W, notch);
  g.strokeStyle = 'rgba(95,55,50,0.3)'; g.lineWidth = 0.7; g.stroke();
  g.restore();
}
function mix2(a, b, t) { return /^#/.test(a) && /^#/.test(b) ? mix(a, b, t) : a; }

function leaf(g, L, W, r) {
  // serrated, pointed leaf with veins and papery brown edge
  const side = (u) => W * Math.sin(Math.PI * Math.pow(u, 0.78)) * (1 + 0.07 * Math.sin(u * 46 + 1));
  g.beginPath(); g.moveTo(0, 0);
  for (let u = 0; u <= 1.001; u += 0.025) g.lineTo(-side(u), -L * u);
  for (let u = 1; u >= -0.001; u -= 0.025) g.lineTo(side(u), -L * u);
  g.closePath();
  const gr = g.createLinearGradient(-W, 0, W, -L);
  gr.addColorStop(0, '#869560'); gr.addColorStop(0.5, '#6a7d46'); gr.addColorStop(1, '#8a8a4c');
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  g.strokeStyle = 'rgba(190,175,110,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L); g.stroke();
  g.strokeStyle = 'rgba(40,60,25,0.38)'; g.lineWidth = 0.55;
  for (let v = 1; v < 9; v++) {
    const y = -L * (v / 9.5), run = side(v / 9.5) * 1.1;
    g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(-run * 0.5, y - L * 0.04, -run, y - L * 0.11); g.moveTo(0, y); g.quadraticCurveTo(run * 0.5, y - L * 0.04, run, y - L * 0.11); g.stroke();
  }
  const eg = g.createLinearGradient(-W, 0, W, 0);
  eg.addColorStop(0, 'rgba(140,95,45,0.4)'); eg.addColorStop(0.22, 'rgba(140,95,45,0)'); eg.addColorStop(0.78, 'rgba(140,95,45,0)'); eg.addColorStop(1, 'rgba(140,95,45,0.4)');
  g.fillStyle = eg; g.fillRect(-W * 1.2, -L * 1.05, W * 2.4, L * 1.1);
  for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(120,85,40,${0.1 + r() * 0.15})`; g.beginPath(); g.arc((r() - 0.5) * W, -r() * L, 0.8 + r() * 1.6, 0, 7); g.fill(); }
  g.restore();
  g.strokeStyle = 'rgba(45,60,28,0.55)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0, 0);
  for (let u = 0; u <= 1.001; u += 0.025) g.lineTo(-side(u), -L * u);
  for (let u = 1; u >= -0.001; u -= 0.025) g.lineTo(side(u), -L * u);
  g.stroke();
}

// Builds one pressed flower sprite. Blossom centre sits at (S/2, S*0.4); returns {cv, cx, cy}
function makeFlower(kind, pal, S, seed, dpr) {
  const r = rng(seed);
  const raw = document.createElement('canvas'); raw.width = S * dpr; raw.height = S * dpr * 1.25;
  const g = raw.getContext('2d'); g.scale(dpr, dpr);
  const cx = S / 2, cy = S * 0.4;
  const bx = cx + (r() - 0.5) * 14, bendX = cx + 16 + r() * 8;
  // stem: two-tone with nodes
  const stemPath = () => { g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(bendX, S * 0.8, bx, S * 1.2); };
  g.lineCap = 'round';
  g.strokeStyle = '#4f6035'; g.lineWidth = Math.max(2.6, S * 0.03); stemPath(); g.stroke();
  g.strokeStyle = '#7e9059'; g.lineWidth = Math.max(1.3, S * 0.014); g.save(); g.translate(-0.6, 0); stemPath(); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(190,175,110,0.45)'; g.lineWidth = 0.6; g.save(); g.translate(-1, 0); stemPath(); g.stroke(); g.restore();
  // leaves with short stalks
  [[0.66, -1], [0.88, 1]].forEach(([f, side], j) => {
    const sx = cx + 9 + (f - 0.6) * 22, sy = S * f;
    g.save(); g.translate(sx, sy); g.rotate(side * (1.0 + j * 0.15) + (side > 0 ? 0.15 : 0));
    g.strokeStyle = '#586b3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -S * 0.05); g.stroke();
    g.translate(0, -S * 0.04); leaf(g, S * (0.3 + r() * 0.06), S * 0.085, r); g.restore();
  });
  g.save(); g.translate(cx, cy);
  if (kind === 'lavender') {
    g.restore(); g.save();
    // calyx spike with whorls of little tubular florets
    g.strokeStyle = '#7b8660'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx, cy - S * 0.22); g.lineTo(cx, cy + S * 0.08); g.stroke();
    for (let i = 0; i < 13; i++) {
      const y = cy - S * 0.2 + i * S * 0.03, sc = 0.7 + i * 0.03;
      for (let k = 0; k < 4; k++) {
        const sd = k % 2 ? 1 : -1, off = k > 1 ? 0.5 : 0;
        g.save(); g.translate(cx + sd * (2.5 + off), y + off * 2); g.rotate(sd * (0.55 + off * 0.35));
        g.fillStyle = '#7f8c66'; g.beginPath(); g.ellipse(0, -2, 2.6 * sc, 4.6 * sc, 0, 0, 7); g.fill();
        const fg = g.createLinearGradient(0, 0, 0, -11 * sc);
        fg.addColorStop(0, pal[1]); fg.addColorStop(1, mix2(pal[0], '#cdbfee', 0.3));
        g.shadowColor = 'rgba(40,25,70,0.3)'; g.shadowBlur = 2;
        g.fillStyle = fg; g.beginPath(); g.moveTo(-2.4 * sc, -2); g.bezierCurveTo(-4 * sc, -8 * sc, -2 * sc, -11 * sc, 0, -11 * sc); g.bezierCurveTo(2 * sc, -11 * sc, 4 * sc, -8 * sc, 2.4 * sc, -2); g.closePath(); g.fill();
        g.shadowColor = 'transparent';
        g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -10 * sc); g.stroke();
        g.strokeStyle = 'rgba(50,30,95,0.3)'; g.lineWidth = 0.5; g.stroke();
        g.restore();
      }
    }
    g.fillStyle = pal[0]; g.beginPath(); g.ellipse(cx, cy - S * 0.215, 2.2, 5, 0, 0, 7); g.fill();
  } else if (kind === 'daisy') {
    [[17, 0.31, 0], [15, 0.27, 0.2]].forEach(([n, len, off], layer) => {
      for (let i = 0; i < n; i++) {
        g.save(); g.rotate((i / n) * 6.283 + off + (r() - 0.5) * 0.16);
        drawPetal(g, S * len + (r() - 0.5) * 7, S * 0.05 + r() * 1.2, pal[0], layer ? pal[1] : mix2(pal[0], pal[1], 0.15), { r, notch: 0.05, veins: 6, shadow: 3, brown: 0.28 });
        g.restore();
      }
    });
    const cg = g.createRadialGradient(-3, -3, 1, 0, 0, S * 0.1);
    cg.addColorStop(0, '#f7d667'); cg.addColorStop(0.7, '#d9a22e'); cg.addColorStop(1, '#8e5f16');
    g.shadowColor = 'rgba(70,40,5,0.45)'; g.shadowBlur = 3;
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, S * 0.088, 0, 7); g.fill(); g.shadowColor = 'transparent';
    // phyllotaxis florets
    for (let k = 0; k < 70; k++) {
      const a = k * 2.399963, rr = Math.sqrt(k / 70) * S * 0.078;
      g.fillStyle = `rgba(${k % 3 ? '120,78,12' : '248,222,120'},${0.45 + r() * 0.3})`;
      g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.1 + (1 - k / 70) * 0.5, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(100,60,10,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, 0, S * 0.088, 0, 7); g.stroke();
  } else if (kind === 'cosmos') {
    const n = 8;
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i / n) * 6.283 + 0.2 + (r() - 0.5) * 0.12);
      drawPetal(g, S * (0.33 + (r() - 0.5) * 0.03), S * 0.118, pal[0], pal[1], { r, notch: 0.09, veins: 11, shadow: 5 });
      // toothed tip
      g.strokeStyle = 'rgba(70,25,45,0.3)'; g.lineWidth = 0.6;
      const L = S * 0.33, W = S * 0.118;
      g.beginPath(); g.moveTo(-W * 0.55, -L * 0.985); g.lineTo(-W * 0.3, -L * 0.93); g.lineTo(0, -L * 0.985); g.lineTo(W * 0.3, -L * 0.93); g.lineTo(W * 0.55, -L * 0.985); g.stroke();
      g.restore();
    }
    const cg = g.createRadialGradient(0, 0, 1, 0, 0, S * 0.07);
    cg.addColorStop(0, '#ecb73e'); cg.addColorStop(1, '#9a6416');
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, S * 0.058, 0, 7); g.fill();
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * 6.283, rr = S * 0.047;
      g.strokeStyle = 'rgba(120,80,15,0.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(Math.cos(a) * rr * 0.4, Math.sin(a) * rr * 0.4); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); g.stroke();
      g.fillStyle = '#f6d46a'; g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.5, 0, 7); g.fill();
    }
  } else {
    // rose seen from above: a spiral of overlapping, cupped petals
    const rings = [[8, 0.34, 0], [7, 0.28, 0.4], [6, 0.22, 0.9], [5, 0.16, 1.5], [4, 0.105, 2.1], [3, 0.06, 2.9]];
    rings.forEach(([n, len, off], ri) => {
      const tone = ri / (rings.length - 1);
      for (let i = 0; i < n; i++) {
        g.save(); g.rotate((i / n) * 6.283 + off + (r() - 0.5) * 0.22);
        const L = S * len * (0.94 + r() * 0.12), W = L * (0.56 + r() * 0.08);
        drawPetal(g, L, W, mix2(pal[0], pal[1], tone * 0.55), mix2(pal[0], pal[1], 0.5 + tone * 0.5), { r, notch: 0.03, veins: 8, shadow: 6 + ri, brown: 0.3 - ri * 0.04 });
        g.restore();
      }
    });
    g.fillStyle = 'rgba(80,15,35,0.45)'; g.beginPath(); g.arc(0, 0, S * 0.022, 0, 7); g.fill();
  }
  g.restore();
  // sepia press wash and a slightly dry, matte finish
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(170,135,85,0.17)'; g.fillRect(0, 0, S, S * 1.3);
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(120,85,45,${0.03 + r() * 0.05})`; g.fillRect(r() * S, r() * S * 1.2, 2 + r() * 6, 1 + r() * 3); }
  g.globalCompositeOperation = 'source-over';
  const cv = document.createElement('canvas'); cv.width = raw.width + 24 * dpr; cv.height = raw.height + 24 * dpr;
  const o = cv.getContext('2d');
  o.shadowColor = 'rgba(70,45,20,0.4)'; o.shadowBlur = 7 * dpr; o.shadowOffsetX = 2 * dpr; o.shadowOffsetY = 4 * dpr;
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

const fmtWhen = (ms) => {
  const d = new Date(ms); const today = new Date();
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  if (d.toDateString() === today.toDateString()) return `today at ${time}`;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${time}`;
};

// An antique slip with scorched, ragged edges. Baked once per (text, size).
function makeSlip({ text, head, sw, maxH, dpr, seed }) {
  const r = rng(seed);
  const meas = document.createElement('canvas').getContext('2d');
  let size = 30, lines = [];
  for (; size >= 18; size -= 2) { meas.font = `500 ${size}px ${SCRIPT}`; lines = wrap(meas, text, sw - 70); if (lines.length * size * 1.18 <= maxH - 80) break; }
  const sh = Math.round(lines.length * size * 1.18 + 78);
  const pad = 28, W = sw + pad * 2, H = sh + pad * 2;
  const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  // ragged burnt outline: random-walk inset with occasional bites, worse near the corners
  const pts = [];
  const edgeOff = (u, v) => {
    const corner = Math.max(0, 1 - Math.min(u, 1 - u) * 7) * Math.max(0, 1 - Math.min(v, 1 - v) * 7);
    return 2 + corner * 12;
  };
  let walk = 0;
  const push = (x, y, u, v) => { walk = walk * 0.7 + (r() - 0.5) * 4; const bite = r() > 0.93 ? r() * 7 : 0; pts.push([x, y, walk + bite + edgeOff(u, v) * r()]); };
  const x0 = pad, y0 = pad, x1 = pad + sw, y1 = pad + sh;
  for (let x = x0; x <= x1; x += 4) push(x, y0, (x - x0) / sw, 0);
  for (let y = y0; y <= y1; y += 4) push(x1, y, 1, (y - y0) / sh);
  for (let x = x1; x >= x0; x -= 4) push(x, y1, (x - x0) / sw, 1);
  for (let y = y1; y >= y0; y -= 4) push(x0, y, 0, (y - y0) / sh);
  const cxm = (x0 + x1) / 2, cym = (y0 + y1) / 2;
  const edge = new Path2D();
  pts.forEach(([x, y, o], k) => {
    const dx = cxm - x, dy = cym - y, d = Math.hypot(dx, dy) || 1;
    const px = x + (dx / d) * o, py = y + (dy / d) * o;
    if (k === 0) edge.moveTo(px, py); else edge.lineTo(px, py);
  });
  edge.closePath();
  g.save();
  g.shadowColor = 'rgba(15,6,0,0.6)'; g.shadowBlur = 18; g.shadowOffsetY = 7;
  g.fillStyle = '#d9c28f'; g.fill(edge);
  g.restore();
  g.save(); g.clip(edge);
  // aged parchment
  const pg = g.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H / 2, Math.max(W, H) * 0.65);
  pg.addColorStop(0, '#f3e4bd'); pg.addColorStop(0.65, '#e3cd98'); pg.addColorStop(1, '#c9a96c');
  g.fillStyle = pg; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,85,40' : '255,248,225'},${0.04 + r() * 0.08})`; g.fillRect(r() * W, r() * H, 0.7 + r() * 1.5, 0.7 + r() * 1.2); }
  for (let k = 0; k < 12; k++) {
    const x = r() * W, y = r() * H, rad = 8 + r() * 30;
    const fg = g.createRadialGradient(x, y, 0, x, y, rad);
    fg.addColorStop(0, `rgba(150,95,40,${0.12 + r() * 0.14})`); fg.addColorStop(1, 'rgba(150,95,40,0)');
    g.fillStyle = fg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // fold creases
  g.strokeStyle = 'rgba(110,75,35,0.16)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(x0, cym); g.lineTo(x1, cym + (r() - 0.5) * 3); g.stroke();
  g.strokeStyle = 'rgba(255,250,230,0.25)'; g.beginPath(); g.moveTo(x0, cym + 1.5); g.lineTo(x1, cym + 1.5); g.stroke();
  // charring: layered strokes along the burnt edge, clipped inward
  [[34, 'rgba(70,40,12,0.10)'], [24, 'rgba(60,32,8,0.16)'], [16, 'rgba(45,22,5,0.28)'], [9, 'rgba(25,10,2,0.5)'], [4, 'rgba(8,3,0,0.9)']].forEach(([lw, col]) => {
    g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(edge);
  });
  // scorch blotches creeping in at the corners
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => {
    const rad = 38 + r() * 26;
    const sg = g.createRadialGradient(x, y, 0, x, y, rad);
    sg.addColorStop(0, 'rgba(20,8,0,0.85)'); sg.addColorStop(0.5, 'rgba(55,28,8,0.4)'); sg.addColorStop(1, 'rgba(70,40,12,0)');
    g.fillStyle = sg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  });
  g.restore();
  // ink
  g.textBaseline = 'alphabetic';
  if (head) { g.fillStyle = 'rgba(120,35,30,0.85)'; g.font = `600 10px ${SANS}`; g.fillText(head.split('').join(String.fromCharCode(8202)), pad + 34, pad + 32); }
  g.fillStyle = '#34200f'; g.font = `500 ${size}px ${SCRIPT}`;
  lines.forEach((ln, k) => g.fillText(ln, pad + 34, pad + 40 + size * 0.85 + k * size * 1.18));
  return { cv, edge, W, H, pad, sh };
}

export function PressedFlowers({ text, sign, noteTimes, unlockAll }) {
  const notes = useNotes(text);
  const n = Math.min(8, Math.max(notes.length, 1));
  const { found, tap } = useFound();
  const tapRef = useRef(tap); tapRef.current = tap;
  const foundRef = useRef(found); foundRef.current = found;
  const notesRef = useRef(notes); notesRef.current = notes;
  const timesRef = useRef(noteTimes || []); timesRef.current = noteTimes || [];
  const allRef = useRef(!!unlockAll); allRef.current = !!unlockAll;
  const signRef = useRef(sign); signRef.current = sign;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    try { document.fonts?.load(`500 30px ${SCRIPT}`); } catch { /* optional */ }
    const bg = makeBackdrop(w, h, 21);
    const S = Math.min(w * 0.4, h * 0.2, 170);
    const flowers = Array.from({ length: n }, (_, i) => {
      const [fx, fy, tilt] = SPOTS[i];
      return { i, x: fx * w, y: fy * h, tilt, spr: makeFlower(KINDS[i], PAL[i], S, 40 + i * 13, dpr), hit: S * 0.5 };
    });
    const dust = Array.from({ length: 22 }, (_, k) => { const r = rng(300 + k); return { x: r() * w, y: r() * h, s: 0.6 + r() * 1.4, sp: 3 + r() * 6, p: r() * 6 }; });
    const tapes = ['#e9b8c4', '#b9d3c2', '#f0d9a0', '#c1c8ea'];
    const slips = {};
    let view = null, sparks = [], doneAt = null;

    const lockMs = (i) => {
      if (allRef.current) return 0;
      const v = timesRef.current[i];
      if (!v) return 0;
      const ms = new Date(v).getTime();
      return Number.isNaN(ms) || Date.now() >= ms ? 0 : ms;
    };
    const slipFor = (key, text2, head, idx) => {
      if (!slips[key]) slips[key] = makeSlip({ text: text2, head, sw: Math.min(w - 36, 350), maxH: h * 0.27, dpr, seed: 70 + idx * 7 + text2.length });
      return slips[key];
    };

    return {
      frame(t, dt) {
        const fnd = foundRef.current;
        ctx.drawImage(bg, 0, 0, w, h);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const lx = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.12)));
        const lg = ctx.createRadialGradient(lx, h * 0.25, 10, lx, h * 0.25, h * 0.7);
        lg.addColorStop(0, 'rgba(255,236,190,0.13)'); lg.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h); ctx.restore();

        const done = fnd.length >= n;
        if (done && doneAt === null) doneAt = t;
        ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(90,60,35,0.78)';
        if (done && t - doneAt > 2.5) {
          ctx.font = `500 ${Math.min(26, w * 0.068)}px ${SCRIPT}`; ctx.fillText('a whole garden, kept forever ♥', w / 2, h * 0.07);
          if (signRef.current) { ctx.font = `500 ${Math.min(22, w * 0.056)}px ${SCRIPT}`; ctx.fillText(`— ${signRef.current}`, w / 2, h * 0.098); }
        } else {
          ctx.font = `500 ${Math.min(30, w * 0.08)}px ${SCRIPT}`; ctx.fillText('pressed for you', w / 2, h * 0.075);
          ctx.strokeStyle = 'rgba(120,85,50,0.35)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.088); ctx.lineTo(w * 0.7, h * 0.088); ctx.stroke();
        }

        flowers.forEach((f) => {
          const seen = fnd.includes(f.i), isSel = view && view.idx === f.i && !view.locked;
          const lk = lockMs(f.i);
          const lift = isSel ? Math.min(1, (t - view.at) / 0.4) : 0;
          const sc = 1 + 0.1 * lift;
          const sway = Math.sin(t * 0.7 + f.i) * 0.006 + (isSel ? Math.sin(t * 2.2) * 0.012 : 0);
          const { cv, cx, cy } = f.spr;
          ctx.save();
          ctx.translate(f.x, f.y); ctx.rotate(f.tilt + sway); ctx.scale(sc, sc);
          ctx.globalAlpha = lk ? 0.5 : 1;
          ctx.drawImage(cv, -cx, -cy, cv.width / dpr, cv.height / dpr);
          ctx.restore();
          tapeFor(ctx, f.x + Math.sin(f.tilt) * -S * 0.55, f.y + Math.cos(f.tilt) * S * 0.58, f.tilt + 0.5 * (f.i % 2 ? 1 : -1), 54, tapes[f.i % 4]);
          if (lk) {
            // sealed: faded, with a small paper tag saying when it opens
            const label = `opens ${fmtWhen(lk)}`;
            ctx.font = `600 10px ${SANS}`;
            const tw = ctx.measureText(label).width + 16, ty = f.y + S * 0.34;
            ctx.save(); ctx.shadowColor = 'rgba(40,20,5,0.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
            ctx.fillStyle = '#f4e8cb'; ctx.beginPath(); ctx.roundRect(f.x - tw / 2, ty - 10, tw, 20, 3); ctx.fill(); ctx.restore();
            ctx.strokeStyle = 'rgba(130,95,55,0.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.roundRect(f.x - tw / 2, ty - 10, tw, 20, 3); ctx.stroke();
            ctx.fillStyle = '#5b3d22'; ctx.textAlign = 'center'; ctx.fillText(label, f.x, ty + 3.5);
          } else if (!seen) {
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

        sparks = sparks.filter((s) => s.l > 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach((s) => {
          s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 30 * dt;
          ctx.fillStyle = `rgba(255,222,150,${Math.max(0, s.l)})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
        });
        ctx.restore();
        ctx.fillStyle = 'rgba(255,245,220,0.4)';
        dust.forEach((d) => { d.y -= d.sp * dt * 0.4; d.x += Math.sin(t * 0.4 + d.p) * 0.1; if (d.y < 0) d.y = h; ctx.beginPath(); ctx.arc(d.x, d.y, d.s, 0, 7); ctx.fill(); });

        if (!view) {
          const a = 0.55 + 0.35 * Math.sin(t * 2);
          ctx.fillStyle = `rgba(75,48,25,${a})`; ctx.textAlign = 'center'; ctx.font = `500 26px ${SCRIPT}`;
          ctx.fillText('tap a flower', w / 2, h - 34);
        } else {
          const lk = view.locked ? lockMs(view.idx) : 0;
          const msg = view.locked ? `This one opens ${fmtWhen(lk || Date.now())}. Come back then, my love.` : notesRef.current[view.idx];
          const head = view.locked ? 'NOT YET' : `FLOWER ${view.idx + 1} OF ${n}`;
          if (msg) {
            const sl = slipFor(`${view.locked ? 'L' : 'N'}${view.idx}:${msg}`, msg, head, view.idx);
            const age = Math.min(1, (t - view.at) / 0.6), e = 1 - (1 - age) ** 3;
            const top = h - 18 - (sl.H - sl.pad) + (1 - e) * 26;
            const left = (w - sl.W) / 2;
            ctx.save(); ctx.globalAlpha = e;
            ctx.translate(w / 2, top + sl.H / 2); ctx.rotate(-0.014); ctx.translate(-w / 2, -(top + sl.H / 2));
            ctx.drawImage(sl.cv, left, top, sl.W, sl.H);
            // embers glowing faintly along the burnt rim
            const ember = 0.35 + 0.25 * Math.sin(t * 3 + view.idx);
            ctx.translate(left, top); ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(255,120,30,${ember * 0.55})`; ctx.lineWidth = 1.6; ctx.stroke(sl.edge);
            ctx.strokeStyle = `rgba(255,190,90,${ember * 0.3})`; ctx.lineWidth = 0.7; ctx.stroke(sl.edge);
            ctx.restore();
          }
        }
      },
      down(x, y, ) {
        let best = null, bd = 1e9;
        flowers.forEach((f) => { const d = Math.hypot(x - f.x, y - f.y); if (d < f.hit && d < bd) { best = f; bd = d; } });
        const now = performance.now() / 1000;
        if (!best) { view = null; return; }
        const locked = lockMs(best.i) > 0;
        view = { idx: best.i, locked, at: now };
        if (!locked) tapRef.current(best.i);
        for (let k = 0; k < (locked ? 8 : 26); k++) { const a = Math.random() * 6.283, sp = 20 + Math.random() * 70; sparks.push({ x: best.x, y: best.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, r: 0.8 + Math.random() * 1.6, l: 0.8 + Math.random() * 0.8 }); }
      },
    };
  }, [n]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#2b1a10' }}><canvas ref={ref} className="rl-canvas" aria-label="A page of pressed flowers" /></div>
    </div>
  );
}
