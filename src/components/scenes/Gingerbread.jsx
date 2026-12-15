import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HER, HIS, box, limb } from './people';

// House shapes, in drawing units from the middle of its foot.
const PIECES = [
  { id: 'front', name: 'front wall', pts: [[-118, 0], [12, 0], [12, -108], [-53, -186], [-118, -108]], tone: ['#d99a55', '#a9662f'] },
  { id: 'side', name: 'side wall', pts: [[12, 0], [120, -24], [120, -130], [12, -108]], tone: ['#b4713a', '#80481f'] },
  { id: 'roof', name: 'roof', pts: [[-53, -192], [57, -218], [138, -118], [20, -94]], tone: ['#94522a', '#5e2f15'] },
  { id: 'chimney', name: 'chimney', pts: [[56, -168], [56, -234], [86, -240], [86, -156], [72, -172]], tone: ['#a9602f', '#70391b'] },
];
const CANDIES = ['gumdrop', 'peppermint', 'cane', 'button', 'holly', 'star'];
const ICING_NEEDED = 420;
const CANDY_NEEDED = 8;
const STAGES = ['build', 'ice', 'decorate', 'light'];
const WORDS = {
  build: 'Drag each piece into place.',
  ice: 'Pipe the icing. Draw with your finger.',
  decorate: 'Pick a sweet. Tap our house.',
  light: 'Look who’s home.',
};

const trace = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const centre = (pts) => pts.reduce((a, [x, y]) => [a[0] + x / pts.length, a[1] + y / pts.length], [0, 0]);
const PATHS = PIECES.map((p) => trace(p.pts));

// White royal icing: soft shadow, body, shine.
function bead(g, draw, width) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  [[width, 'rgba(70,30,10,.35)', 2.2], [width, '#f3e9e2', 0], [width * 0.45, '#ffffff', -1.2]].forEach(([lw, colour, dy]) => {
    g.save(); g.translate(0, dy); g.strokeStyle = colour; g.lineWidth = lw; g.beginPath(); draw(); g.stroke(); g.restore();
  });
}
const blob = (g, x, y, r) => { oval(g, x + 0.6, y + 1.6, r, r, 'rgba(70,30,10,.3)'); oval(g, x, y, r, r, '#f6eee8'); oval(g, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.32, '#fff'); };

// One baked slab: thickness, warm gradient, crumbs and a browned edge.
function slab(g, i, lit) {
  const piece = PIECES[i], path = PATHS[i];
  g.save(); g.translate(3, 4); g.fillStyle = '#5a2b12'; g.fill(path); g.restore();
  const ys = piece.pts.map((p) => p[1]);
  const fill = g.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
  fill.addColorStop(0, piece.tone[0]); fill.addColorStop(1, piece.tone[1]);
  g.fillStyle = fill; g.fill(path);
  g.save(); g.clip(path);
  const r = rng(31 + i);
  for (let n = 0; n < 150; n++) oval(g, -130 + r() * 270, -240 + r() * 240, 0.6 + r() * 1.6, 0.5 + r() * 1.2, r() > 0.55 ? 'rgba(255,214,150,.35)' : 'rgba(80,35,10,.3)');
  g.strokeStyle = 'rgba(70,28,6,.45)'; g.lineWidth = 9; g.stroke(path);
  if (piece.id === 'roof') { g.strokeStyle = 'rgba(60,24,6,.45)'; g.lineWidth = 2; for (let row = 1; row < 6; row++) for (let n = 0; n < 9; n++) { const q = row / 6, x = -53 + 73 * q + n * 13 + (row % 2) * 6, y = -192 + 98 * q - n * 2.9; g.beginPath(); g.arc(x, y, 7, 0.1, Math.PI - 0.1); g.stroke(); } }
  g.restore();
  const window_ = (x, y, wide, tall, skew) => {
    g.save(); g.translate(x, y); g.transform(1, skew, 0, 1, 0, 0);
    if (lit > 0) glow(g, 0, 0, 46, '255,190,90', 0.55 * lit);
    box(g, -wide / 2 - 3, -tall / 2 - 3, wide + 6, tall + 6, [wide / 2, wide / 2, 4, 4], '#5a2b12');
    const inside = g.createLinearGradient(0, -tall / 2, 0, tall / 2);
    inside.addColorStop(0, lit > 0.3 ? '#fff3bf' : '#46210f'); inside.addColorStop(1, lit > 0.3 ? '#ffb347' : '#2f1509');
    g.globalAlpha = 1; box(g, -wide / 2, -tall / 2, wide, tall, [wide / 2, wide / 2, 2, 2], inside);
    bead(g, () => { g.roundRect(-wide / 2 - 3, -tall / 2 - 3, wide + 6, tall + 6, [wide / 2, wide / 2, 4, 4]); g.moveTo(0, -tall / 2); g.lineTo(0, tall / 2); g.moveTo(-wide / 2, 2); g.lineTo(wide / 2, 2); }, 2.6);
    g.restore();
  };
  if (piece.id === 'front') {
    window_(-90, -64, 28, 36, 0); window_(-18, -64, 28, 36, 0); window_(-53, -128, 30, 30, 0);
    box(g, -73, -50, 40, 50, [20, 20, 0, 0], '#6b2f16'); box(g, -68, -44, 30, 44, [15, 15, 0, 0], lit > 0.5 ? '#c9783a' : '#8a421f');
    bead(g, () => { g.moveTo(-73, 0); g.lineTo(-73, -30); g.arc(-53, -30, 20, Math.PI, 0); g.lineTo(-33, 0); }, 3);
    oval(g, -44, -22, 3, 3, '#ffd36b');
  }
  if (piece.id === 'side') { window_(48, -66, 26, 34, -0.21); window_(90, -75, 26, 34, -0.21); }
}

function sweet(g, kind, seed) {
  if (kind === 'gumdrop') {
    const [a, b] = [['#ff7d8f', '#c92f52'], ['#8fe0a0', '#3b9a5c'], ['#ffd06b', '#dd8a1f'], ['#c9a2f2', '#7d52bd']][seed % 4];
    oval(g, 1, 8, 11, 4, 'rgba(60,20,0,.3)');
    const f = g.createRadialGradient(-4, -5, 1, 0, 0, 15); f.addColorStop(0, a); f.addColorStop(1, b);
    g.beginPath(); g.moveTo(-11, 7); g.bezierCurveTo(-12, -16, 12, -16, 11, 7); g.closePath(); g.fillStyle = f; g.fill();
    for (let i = 0; i < 9; i++) oval(g, Math.cos(i * 2.4) * (3 + (i % 3) * 2), -2 + Math.sin(i * 2.4) * (3 + (i % 3) * 2), 0.9, 0.9, 'rgba(255,255,255,.8)');
  }
  if (kind === 'peppermint') {
    oval(g, 1.5, 2.5, 12, 12, 'rgba(60,20,0,.3)'); oval(g, 0, 0, 12, 12, '#fff');
    g.fillStyle = '#d8364f'; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.1) * 8, Math.sin(a + 0.1) * 8, Math.cos(a + 0.55) * 12, Math.sin(a + 0.55) * 12); g.arc(0, 0, 12, a + 0.55, a + 1.02); g.quadraticCurveTo(Math.cos(a + 0.55) * 6, Math.sin(a + 0.55) * 6, 0, 0); g.fill(); }
    oval(g, -4, -5, 4, 2.6, 'rgba(255,255,255,.75)');
  }
  if (kind === 'cane') {
    g.lineCap = 'round';
    const hook = () => { g.beginPath(); g.moveTo(5, 17); g.lineTo(5, -7); g.arc(-2, -7, 7, 0, Math.PI, true); g.stroke(); };
    g.save(); g.translate(1.5, 2); g.strokeStyle = 'rgba(60,20,0,.3)'; g.lineWidth = 7; hook(); g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 7; hook(); g.strokeStyle = '#d8364f'; g.setLineDash([4, 5]); hook(); g.setLineDash([]);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3, 14); g.lineTo(3, -6); g.stroke();
  }
  if (kind === 'button') {
    const c = ['#e8495f', '#4a9fd8', '#f2b53c', '#59b07a'][seed % 4];
    oval(g, 1, 2, 9, 9, 'rgba(60,20,0,.3)'); oval(g, 0, 0, 9, 9, c); oval(g, -3, -3, 3, 2.4, 'rgba(255,255,255,.7)');
  }
  if (kind === 'holly') {
    [-1, 1].forEach((d) => { g.save(); g.scale(d, 1); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(5, -10, 11, -5); g.quadraticCurveTo(12, -1, 17, -1); g.quadraticCurveTo(10, 8, 0, 0); g.fillStyle = '#2f7a4c'; g.fill(); g.strokeStyle = '#7fc28f'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.lineTo(13, -2); g.stroke(); g.restore(); });
    [[-3, 1], [3, 1], [0, -3]].forEach(([x, y]) => { oval(g, x, y, 3.4, 3.4, '#d62f45'); oval(g, x - 1, y - 1, 1, 1, '#fff'); });
  }
  if (kind === 'star') {
    const path = () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 6 : 13; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); };
    g.save(); g.translate(1.5, 2); path(); g.fillStyle = 'rgba(60,20,0,.3)'; g.fill(); g.restore();
    path(); g.fillStyle = '#ffd95e'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  }
}

// The two of us as gingerbread cookies, holding hands.
function cookie(g, who, t, hop) {
  const her = who === 'her';
  g.save(); g.translate(0, -Math.abs(Math.sin(t * 3 + (her ? 0 : 1.4))) * 4 * hop);
  const body = (colour, dy) => {
    g.save(); g.translate(0, dy);
    [-1, 1].forEach((d) => { limb(g, [[d * 6, -24], [d * 9, -14], [d * 12, -3]], 12, colour); limb(g, [[d * 8, -36], [d * 17, -34], [d * 24, -28]], 10, colour); });
    oval(g, 0, -30, 13, 16, colour); oval(g, 0, -57, 17, 16, colour);
    g.restore();
  };
  body('#6b3616', 2.5); body('#c9854a', 0);
  const hair = (her ? HER : HIS).hair;
  g.beginPath();
  if (her) { g.moveTo(-18, -44); g.bezierCurveTo(-30, -82, 30, -82, 18, -44); g.quadraticCurveTo(12, -50, 13, -58); g.quadraticCurveTo(0, -70, -13, -58); g.quadraticCurveTo(-12, -50, -18, -44); }
  else { g.moveTo(-17, -60); g.bezierCurveTo(-20, -82, 22, -84, 17, -60); g.quadraticCurveTo(2, -68, -17, -60); }
  g.fillStyle = hair; g.fill();
  [-6, 6].forEach((x) => { oval(g, x, -57, 2, 2.4, '#2a1712'); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, -57, 5, 0, 7); g.stroke(); });
  g.beginPath(); g.arc(0, -53, 6, 0.25, Math.PI - 0.25); g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round'; g.stroke();
  [-9, 9].forEach((x) => oval(g, x, -50, 3, 2, 'rgba(255,100,120,.6)'));
  if (her) { heart(g, 0, -33, 5, '#e8495f'); bead(g, () => { g.moveTo(-10, -22); g.quadraticCurveTo(-5, -17, 0, -22); g.quadraticCurveTo(5, -17, 10, -22); }, 2.4); }
  else { [-36, -28].forEach((y) => oval(g, 0, y, 2.6, 2.6, '#2f7a4c')); bead(g, () => { g.moveTo(-7, -43); g.lineTo(0, -39); g.lineTo(7, -43); }, 2.4); }
  g.restore();
}

export function Gingerbread({ text, sign }) {
  const [hud, setHud] = useState({ stage: 'build', ready: false });
  const fresh = () => ({ stage: 'build', placed: [], drag: null, strokes: [], inked: 0, pen: false, beat: 0, sweets: [], kind: 'gumdrop', lit: null, sparks: [], t: 0 });
  const S = useRef(fresh());
  const sync = () => {
    const s = S.current;
    setHud({ stage: s.stage, ready: (s.stage === 'ice' && s.inked >= ICING_NEEDED) || (s.stage === 'decorate' && s.sweets.length >= CANDY_NEEDED) });
  };
  const next = () => {
    const s = S.current;
    s.stage = STAGES[STAGES.indexOf(s.stage) + 1];
    s.pen = false;
    if (s.stage === 'light') { s.lit = s.t; sfx.jingle(); } else sfx.chime();
    sync();
  };
  const again = () => { S.current = { ...fresh(), t: S.current.t }; sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), k = 1.12 * u, cx = w / 2 - 8 * u, base = h * 0.575, trayY = h * 0.715;
    const toHouse = (x, y) => [(x - cx) / k, (y - base) / k];
    const inPoly = (pts, x, y) => pts.reduce((inside, [x1, y1], i) => { const [x2, y2] = pts[(i + pts.length - 1) % pts.length]; return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !inside : inside; }, false);
    const covers = (x, y) => { const [hx, hy] = toHouse(x, y); return S.current.placed.some((p) => inPoly(PIECES[p.i].pts, hx, hy)); };
    let born;
    const sweetX = (i) => w / 2 + (i - 2.5) * 58 * u;
    const burst = (x, y, colour, n = 10) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + Math.random(); S.current.sparks.push({ x, y, vx: Math.cos(a) * (40 + Math.random() * 70), vy: Math.sin(a) * (40 + Math.random() * 70) - 30, at: S.current.t, colour }); } };
    const place = (i, from) => {
      const s = S.current;
      s.placed.push({ i, at: s.t, from });
      sfx.thud();
      const [mx, my] = centre(PIECES[i].pts);
      burst(cx + mx * k, base + my * k, '#fff3df', 14);
      if (s.placed.length === PIECES.length) { s.stage = 'ice'; setTimeout(() => sfx.chime(), 260); sync(); }
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.stage === 'build') {
          if (Math.abs(y - trayY) < 62 * u && Math.abs(x - w / 2) < 110 * u) { s.drag = { x, y, x0: x, y0: y }; sfx.pick(); }
        } else if (s.stage === 'ice') {
          if (covers(x, y)) { s.pen = true; s.strokes.push([toHouse(x, y)]); sfx.pipe(); }
        } else if (s.stage === 'decorate') {
          if (Math.abs(y - trayY) < 40 * u) { const i = CANDIES.findIndex((_, n) => Math.abs(x - sweetX(n)) < 29 * u); if (i >= 0) { s.kind = CANDIES[i]; sfx.pick(); } return; }
          if (covers(x, y) && s.sweets.length < 70) { const [hx, hy] = toHouse(x, y); s.sweets.push({ kind: s.kind, x: hx, y: hy, at: s.t, seed: s.sweets.length }); sfx.pop(); burst(x, y, '#fff7c9', 7); sync(); }
          else sfx.no();
        }
      },
      move(x, y) {
        const s = S.current;
        if (s.drag) { s.drag.x = x; s.drag.y = y; }
        if (!s.pen) return;
        const line = s.strokes[s.strokes.length - 1], [hx, hy] = toHouse(x, y), [px, py] = line[line.length - 1];
        const d = Math.hypot(hx - px, hy - py);
        if (d < 3) return;
        if (!covers(x, y)) { s.pen = false; return; }
        line.push([hx, hy]); s.inked += d; s.beat += d;
        if (s.beat > 34) { s.beat = 0; sfx.pipe(); }
        if (s.inked >= ICING_NEEDED && s.inked - d < ICING_NEEDED) { sfx.chime(); sync(); }
      },
      up() {
        const s = S.current;
        s.pen = false;
        const d = s.drag;
        if (!d) return;
        s.drag = null;
        const i = s.placed.length;
        const [mx, my] = centre(PIECES[i].pts);
        const tapped = Math.hypot(d.x - d.x0, d.y - d.y0) < 8;
        if (tapped || Math.hypot(d.x - (cx + mx * k), d.y - (base + my * k)) < 90 * u) place(i, [d.x, d.y]);
        else sfx.no();
      },
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        const lit = s.lit === null ? 0 : ease((t - s.lit - 0.3) / 1.6);
        // room
        const wall = g.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, '#2c1830'); wall.addColorStop(0.6, '#5d2e40'); g.fillStyle = wall; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,215,190,.05)'; for (let x = 0; x < w; x += 34 * u) g.fillRect(x, 0, 12 * u, h);
        // window onto the snow
        const wx = w / 2 - 128 * u, wy = h * 0.14, ww = 256 * u, wh = base - wy - 30 * u;
        box(g, wx - 10 * u, wy - 10 * u, ww + 20 * u, wh + 20 * u, [138 * u, 138 * u, 10, 10], '#7a4a2e');
        g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, [128 * u, 128 * u, 4, 4]); g.clip();
        const sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, '#0f1a44'); sky.addColorStop(1, '#4a5b93'); g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
        glow(g, wx + ww * 0.78, wy + wh * 0.18, 60 * u, '255,240,200', 0.55); oval(g, wx + ww * 0.78, wy + wh * 0.18, 14 * u, 14 * u, '#fff3d2');
        for (let i = 0; i < 9; i++) { const x = wx + (i * ww) / 8, y = wy + wh - (20 + (i % 3) * 16) * u; g.beginPath(); g.moveTo(x - 24 * u, wy + wh); g.lineTo(x, y - 40 * u); g.lineTo(x + 24 * u, wy + wh); g.fillStyle = '#1f3552'; g.fill(); }
        const r = rng(9); for (let i = 0; i < 55; i++) { const x = wx + r() * ww + Math.sin(t + i) * 6, y = wy + ((r() * wh + t * (10 + r() * 18)) % wh); oval(g, x, y, 1 + r() * 1.6, 1 + r() * 1.6, 'rgba(255,255,255,.8)'); }
        g.restore();
        g.strokeStyle = '#7a4a2e'; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(w / 2, wy); g.lineTo(w / 2, wy + wh); g.moveTo(wx, wy + wh * 0.52); g.lineTo(wx + ww, wy + wh * 0.52); g.stroke();
        // garland with bulbs
        g.strokeStyle = '#24533a'; g.lineWidth = 11 * u; g.beginPath(); g.moveTo(-10, h * 0.09); g.quadraticCurveTo(w * 0.25, h * 0.15, w * 0.5, h * 0.1); g.quadraticCurveTo(w * 0.75, h * 0.15, w + 10, h * 0.09); g.stroke();
        for (let i = 0; i < 13; i++) { const q = (i + 0.5) / 13, x = q * w, y = h * 0.102 + Math.sin(q * 6.28) ** 2 * h * 0.022 + 8 * u; const c = ['255,120,140', '255,205,100', '130,215,160', '150,190,255'][i % 4]; glow(g, x, y, 20 * u, c, 0.45 + 0.3 * Math.sin(t * 2.4 + i)); oval(g, x, y, 4 * u, 6 * u, `rgb(${c})`); }
        // table
        const top = base - 34 * u;
        const wood = g.createLinearGradient(0, top, 0, h); wood.addColorStop(0, '#8a5232'); wood.addColorStop(0.25, '#a9693f'); wood.addColorStop(1, '#5b3220'); g.fillStyle = wood; g.fillRect(0, top, w, h - top);
        g.strokeStyle = 'rgba(60,28,10,.3)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const y = top + (i * i * 4 + i * 18 + 10) * u; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y - 5 * u, w * 0.7, y + 6 * u, w, y); g.stroke(); }
        g.fillStyle = 'rgba(255,220,180,.25)'; g.fillRect(0, top, w, 3);
        // snowy board under the house
        oval(g, w / 2, base + 8 * u, 172 * u, 36 * u, 'rgba(30,10,0,.3)'); oval(g, w / 2, base - 2 * u, 168 * u, 33 * u, '#d9d3e3'); oval(g, w / 2, base - 8 * u, 162 * u, 29 * u, '#f8f5fa');
        // candle and cocoa
        const fx = w / 2 - 160 * u, fy = base + 14 * u;
        box(g, fx - 9 * u, fy - 40 * u, 18 * u, 44 * u, 5, '#f3e2c7'); glow(g, fx, fy - 52 * u, (52 + Math.sin(t * 9) * 4) * u, '255,185,90', 0.55);
        g.beginPath(); g.moveTo(fx, fy - (62 + Math.sin(t * 11) * 2) * u); g.quadraticCurveTo(fx + 7 * u, fy - 48 * u, fx, fy - 42 * u); g.quadraticCurveTo(fx - 7 * u, fy - 48 * u, fx, fy - (62 + Math.sin(t * 11) * 2) * u); g.fillStyle = '#ffd56a'; g.fill();

        g.save(); g.translate(cx, base); g.scale(k, k);
        if (s.stage === 'build') {
          const i = s.placed.length;
          g.setLineDash([7, 7]); g.lineWidth = 2;
          PATHS.forEach((p, n) => { if (n > i) { g.strokeStyle = 'rgba(255,240,220,.22)'; g.stroke(p); } });
          g.fillStyle = `rgba(255,226,160,${0.16 + 0.1 * Math.sin(t * 5)})`; g.fill(PATHS[i]); g.strokeStyle = '#ffe2a8'; g.lineWidth = 3; g.stroke(PATHS[i]);
          g.setLineDash([]);
        }
        if (lit > 0) { glow(g, 0, -90, 230, '255,180,90', 0.35 * lit); oval(g, -53, 6, 46, 12, `rgba(255,190,90,${0.55 * lit})`); }
        s.placed.forEach((p) => {
          const q = ease((t - p.at) / 0.32);
          const [mx, my] = centre(PIECES[p.i].pts);
          const fromX = (p.from[0] - cx) / k - mx, fromY = (p.from[1] - base) / k - my;
          const squash = q >= 1 ? Math.max(0, 1 - (t - p.at - 0.32) / 0.25) * 0.05 : 0;
          g.save(); g.translate(fromX * (1 - q), fromY * (1 - q)); g.scale(1 + squash, 1 - squash); slab(g, p.i, lit); g.restore();
        });
        // eaves trim once the roof is on
        if (s.placed.length > 2) { for (let n = 0; n <= 9; n++) blob(g, 20 + n * 13.1, -94 - n * 2.66, 6); bead(g, () => { g.moveTo(-126, -102); g.lineTo(-53, -192); g.lineTo(20, -94); g.moveTo(-53, -192); g.lineTo(57, -218); g.lineTo(138, -118); }, 9); }
        s.strokes.forEach((line) => {
          bead(g, () => { g.moveTo(...line[0]); line.forEach((p) => g.lineTo(p[0] + 0.01, p[1])); }, 6);
        });
        s.sweets.forEach((c) => {
          const age = t - c.at, pop = age < 0.3 ? 0.4 + ease(age / 0.3) * 0.6 + Math.sin((age / 0.3) * Math.PI) * 0.35 : 1;
          g.save(); g.translate(c.x, c.y); g.scale(pop, pop); sweet(g, c.kind, c.seed); g.restore();
        });
        if (lit > 0) {
          // fairy lights along the roof, smoke, and snow settling on top
          for (let n = 0; n < 16; n++) { const q = n / 15, x = q < 0.5 ? -126 + q * 2 * 73 : -53 + (q - 0.5) * 2 * 73, y = q < 0.5 ? -100 - q * 2 * 90 : -190 + (q - 0.5) * 2 * 96; const c = ['255,120,140', '255,205,100', '130,215,160', '150,190,255'][n % 4]; glow(g, x, y, 13, c, lit * (0.5 + 0.5 * Math.sin(t * 5 + n * 1.7))); oval(g, x, y, 3, 3.6, `rgba(${c},${lit})`); }
          for (let n = 0; n < 6; n++) { const q = (t * 0.22 + n / 6) % 1; oval(g, 71 + Math.sin(q * 6 + n) * 9 + q * 24, -244 - q * 70, 6 + q * 14, 5 + q * 11, `rgba(240,232,240,${0.4 * (1 - q) * lit})`); }
          const settle = ease((t - s.lit - 1) / 4);
          for (let n = 0; n < 12; n++) { const q = n / 11; oval(g, -53 + q * 110, -193 - q * 26, 9 * settle, 5 * settle, '#fdfbff'); }
        }
        g.restore();

        // then the two of us step out of the door
        if (s.lit !== null && t - s.lit > 1.5) {
          const out = ease((t - s.lit - 1.5) / 1.1);
          [['her', -1], ['him', 1]].forEach(([who, d]) => {
            g.save(); g.translate(cx - 53 * k + d * 27 * u * out, base + 34 * u * out); const z = (0.5 + 0.75 * out) * u; g.scale(z, z); g.globalAlpha = Math.min(1, out * 2);
            oval(g, 0, 0, 20, 5, 'rgba(60,20,0,.25)'); cookie(g, who, t, out); g.restore();
          });
          if (out >= 1) for (let i = 0; i < 9; i++) { const q = (t * 0.24 + i / 9) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx - 53 * k + Math.sin(i * 2.4 + t) * 46 * u, base - 40 * u - q * 170 * u, (5 + (i % 3) * 2) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        }

        s.sparks = s.sparks.filter((p) => {
          const age = t - p.at;
          if (age > 0.55) return false;
          p.vy += 220 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          oval(g, p.x, p.y, 2.6 * u * (1 - age), 2.6 * u * (1 - age), p.colour);
          return true;
        });

        // tray
        if (s.stage === 'build') {
          box(g, w / 2 - 112 * u, trayY - 62 * u, 224 * u, 124 * u, 22 * u, 'rgba(30,12,20,.45)');
          const i = s.placed.length, [mx, my] = centre(PIECES[i].pts);
          const d = s.drag, z = (d ? k : 0.46 * u) * (i === 3 && !d ? 1.7 : 1);
          g.save(); g.translate(d ? d.x : w / 2, d ? d.y : trayY - 7 * u + Math.sin(t * 2.5) * 3); g.scale(z, z); g.translate(-mx, -my); slab(g, i, 0); g.restore();
          if (!d) { g.fillStyle = '#ffeedd'; g.font = `600 ${18 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(PIECES[i].name, w / 2, trayY + 52 * u); }
        }
        if (s.stage === 'decorate') {
          box(g, w / 2 - 180 * u, trayY - 34 * u, 360 * u, 68 * u, 34 * u, 'rgba(30,12,20,.5)');
          CANDIES.forEach((c, i) => {
            const on = s.kind === c;
            if (on) oval(g, sweetX(i), trayY, 28 * u, 28 * u, '#fff1de');
            g.save(); g.translate(sweetX(i), trayY - (on ? 2 * u : 0)); g.scale(1.45 * u, 1.45 * u); sweet(g, c, i); g.restore();
          });
        }
        // progress, once the title has faded
        born ??= t;
        g.save(); g.globalAlpha = ease((t - born - 4.2) / 0.6);
        STAGES.forEach((name, i) => {
          const x = 48 * u + i * 68 * u, y = h * 0.045, at = STAGES.indexOf(s.stage);
          box(g, x - 32 * u, y - 11 * u, 64 * u, 22 * u, 11 * u, i === at ? '#fff1de' : i < at ? '#3f7a55' : 'rgba(255,255,255,.14)');
          g.fillStyle = i === at ? '#5a2630' : '#fff1de'; g.font = `600 ${11 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x, y); g.textBaseline = 'alphabetic';
        });
        g.restore();
        const shade = g.createRadialGradient(w / 2, h * 0.45, h * 0.2, w / 2, h * 0.45, h * 0.75); shade.addColorStop(0, 'rgba(10,0,10,0)'); shade.addColorStop(1, `rgba(10,0,10,${0.45 + 0.15 * lit})`); g.fillStyle = shade; g.fillRect(0, 0, w, h);
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Build our gingerbread house" />
      </div>
      {hud.ready && <button type="button" className="fx-btn" onClick={next}>{hud.stage === 'ice' ? 'add sweets' : 'light it up'}</button>}
      {hud.stage === 'light' && <button type="button" className="fx-btn" onClick={again}>build another</button>}
      {hud.stage === 'light'
        ? <EndNotes text={text} fallback="Our little house. One day, a real one." sign={sign || 'me'} />
        : <div className="cn-note" key={hud.stage}><div className="cn-note-text">{WORDS[hud.stage]}</div></div>}
    </div>
  );
}
