import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HER, HIS, box, herHead, hisHead } from './people';
import { standing } from './figures';

const TABS = ['tree', 'mantle', 'walls', 'floor'];
const NEED = 8;
const WORDS = {
  ready: 'Our first home. Let’s make it ours.',
  go: 'Drag things into the room, or tap one, then tap where it goes.',
};
const COLOURS = ['#d9344c', '#f2b53c', '#4a9fd8', '#59b07a', '#b58adf'];

// Everything you can hang or place. kind decides where it may go; lit marks things that glow at night.
const ITEMS = {
  tree: ['bauble red', 'bauble gold', 'bauble blue', 'star', 'candy cane', 'bow'],
  mantle: ['stocking red', 'stocking green', 'candle', 'snow globe', 'garland'],
  walls: ['wreath', 'bunting', 'fairy lights', 'photo of us', 'mistletoe', 'paper star'],
  floor: ['big gift', 'small gift', 'cushion', 'cocoa', 'rug', 'sleepy cat'],
};
const LIT = new Set(['star', 'candle', 'fairy lights', 'paper star', 'bauble gold']);
const RADIUS = { star: 20, garland: 56, bunting: 56, 'fairy lights': 62, rug: 70, wreath: 28 };

const shade = (g, x, y, rx, ry) => oval(g, x, y, rx, ry, 'rgba(40,18,6,.28)');

function draw(g, name, t, lit, seed = 0, px = 1) {
  const c = COLOURS[seed % COLOURS.length];
  if (name.startsWith('bauble')) {
    const [a, b] = name.endsWith('red') ? ['#ff7d8f', '#b9213f'] : name.endsWith('gold') ? ['#ffe27a', '#c98a1f'] : ['#8fc7ff', '#2f6fb0'];
    g.strokeStyle = '#d8b25a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, -12); g.stroke(); box(g, -4, -14, 8, 5, 2, '#d8b25a');
    const f = g.createRadialGradient(-4, -4, 1, 0, 0, 14); f.addColorStop(0, a); f.addColorStop(1, b); oval(g, 0, 0, 11.5, 11.5, f);
    oval(g, -4, -5, 3.4, 2.2, 'rgba(255,255,255,.8)'); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 1, 7, 0.4, 2.4); g.stroke();
    if (lit && name.endsWith('gold')) glow(g, 0, 0, 26, '255,220,120', 0.5 + 0.3 * Math.sin(t * 3 + seed));
  }
  if (name === 'star') {
    if (lit) glow(g, 0, 0, 44, '255,226,120', 0.65 + 0.2 * Math.sin(t * 3));
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 8 : 19; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fillStyle = '#ffd95e'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = '#fff3b8'; g.lineWidth = 2; g.stroke();
  }
  if (name === 'candy cane') { g.lineCap = 'round'; const hook = () => { g.beginPath(); g.moveTo(6, 20); g.lineTo(6, -6); g.arc(-1, -6, 7, 0, Math.PI, true); g.stroke(); }; g.strokeStyle = '#fff'; g.lineWidth = 7; hook(); g.strokeStyle = '#d8364f'; g.setLineDash([4, 5]); hook(); g.setLineDash([]); }
  if (name === 'bow') { [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d * 20, -16, d * 22, 2); g.quadraticCurveTo(d * 18, 14, 0, 0); g.fillStyle = '#d9344c'; g.fill(); }); oval(g, 0, 0, 5, 5, '#a5233f'); g.fillStyle = '#d9344c'; g.fillRect(-4, 2, 3, 14); g.fillRect(2, 2, 3, 12); }
  if (name.startsWith('stocking')) {
    const [m, d] = name.endsWith('red') ? ['#d9344c', '#a5233f'] : ['#2f7a4c', '#1f5a38'];
    g.beginPath(); g.moveTo(-14, -26); g.lineTo(14, -26); g.lineTo(14, 4); g.quadraticCurveTo(16, 22, 32, 24); g.quadraticCurveTo(36, 40, 12, 38); g.quadraticCurveTo(-14, 36, -14, 10); g.closePath(); g.fillStyle = m; g.fill();
    g.fillStyle = d; g.beginPath(); g.ellipse(24, 30, 10, 8, 0, 0, 7); g.fill(); box(g, -17, -34, 34, 14, 7, '#fff'); oval(g, -4, -30, 5, 2.5, 'rgba(255,255,255,.9)'); oval(g, 2, 0, 5, 5, '#fff3d2'); g.strokeStyle = '#d8b25a'; g.lineWidth = 2; g.beginPath(); g.arc(12, -38, 5, 0, 7); g.stroke();
  }
  if (name === 'candle') {
    shade(g, 1, 3, 12, 3); box(g, -7, -34, 14, 36, 3, '#f6ead4'); box(g, -7, -34, 5, 36, 3, 'rgba(255,255,255,.6)');
    box(g, -11, 0, 22, 5, 2, '#d8b25a');
    const fl = lit ? 1 : 0.55; glow(g, 0, -46, (lit ? 54 : 26), '255,190,90', 0.45 * fl + 0.15 * Math.sin(t * 9 + seed));
    g.beginPath(); g.moveTo(0, -56 - Math.sin(t * 10) * 2); g.quadraticCurveTo(8, -44, 0, -36); g.quadraticCurveTo(-8, -44, 0, -56 - Math.sin(t * 10) * 2); g.fillStyle = '#ffd56a'; g.fill(); oval(g, 0, -42, 2.4, 4, '#fff6d0');
  }
  if (name === 'snow globe') {
    shade(g, 0, 3, 20, 4); box(g, -18, -6, 36, 10, 4, '#7a4a2e');
    const f = g.createRadialGradient(-6, -26, 2, 0, -22, 26); f.addColorStop(0, 'rgba(255,255,255,.55)'); f.addColorStop(1, 'rgba(160,200,255,.28)'); g.beginPath(); g.arc(0, -20, 22, 0, 7); g.fillStyle = f; g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.moveTo(0, -38); g.lineTo(9, -14); g.lineTo(-9, -14); g.closePath(); g.fillStyle = '#2f7a4c'; g.fill(); oval(g, 0, -10, 14, 3, '#fff');
    for (let i = 0; i < 7; i++) oval(g, Math.sin(i * 2.3 + t) * 14, -20 + ((t * 8 + i * 9) % 30) - 14, 1.2, 1.2, '#fff');
  }
  if (name === 'garland') {
    g.lineCap = 'round'; g.strokeStyle = '#25623f'; g.lineWidth = 14; g.beginPath(); g.moveTo(-56, -8); g.quadraticCurveTo(0, 22, 56, -8); g.stroke();
    g.strokeStyle = '#3d8b5c'; g.lineWidth = 8; g.beginPath(); g.moveTo(-56, -9); g.quadraticCurveTo(0, 20, 56, -9); g.stroke();
    for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6, x = -56 + q * 112, y = -8 + Math.sin(q * Math.PI) * 15; oval(g, x, y + 4, 3.4, 3.4, '#d9344c'); }
    [-56, 56].forEach((x) => { box(g, x - 7, -16, 14, 12, 3, '#d9344c'); }); if (lit) for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6; glow(g, -56 + q * 112, -4 + Math.sin(q * Math.PI) * 15, 12, '255,220,140', 0.5 + 0.3 * Math.sin(t * 3 + i)); }
  }
  if (name === 'wreath') {
    g.lineWidth = 12; g.strokeStyle = '#25623f'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#3d8b5c'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke();
    for (let i = 0; i < 7; i++) oval(g, Math.cos(i * 0.9) * 22, Math.sin(i * 0.9) * 22, 2.8, 2.8, '#d9344c');
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, 22); g.quadraticCurveTo(d * 18, 12, d * 20, 30); g.quadraticCurveTo(d * 10, 28, 0, 22); g.fillStyle = '#d9344c'; g.fill(); }); oval(g, 0, 22, 4, 4, '#a5233f');
  }
  if (name === 'bunting') {
    g.strokeStyle = '#8a6a44'; g.lineWidth = 2; g.beginPath(); g.moveTo(-56, -8); g.quadraticCurveTo(0, 12, 56, -8); g.stroke();
    for (let i = 0; i < 7; i++) { const q = (i + 0.5) / 7, x = -56 + q * 112, y = -8 + Math.sin(q * Math.PI) * 10; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.lineTo(x, y + 18); g.closePath(); g.fillStyle = ['#d9344c', '#fff1de', '#2f7a4c'][i % 3]; g.fill(); }
  }
  if (name === 'fairy lights') {
    g.strokeStyle = '#2a3a2e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-62, -6); g.quadraticCurveTo(0, 18, 62, -6); g.stroke();
    for (let i = 0; i < 9; i++) { const q = (i + 0.5) / 9, x = -62 + q * 124, y = -6 + Math.sin(q * Math.PI) * 12 + 4, col = ['255,120,140', '255,205,100', '130,215,160', '150,190,255'][i % 4]; glow(g, x, y, lit ? 26 : 13, col, (lit ? 0.6 : 0.25) + 0.25 * Math.sin(t * 3 + i * 1.7)); oval(g, x, y, 3.2, 4.6, `rgb(${col})`); }
  }
  if (name === 'photo of us') {
    g.save(); g.rotate(-0.04); box(g, -26, -32, 52, 62, 3, '#d8b25a'); box(g, -22, -28, 44, 54, 2, '#3a2a48');
    g.save(); g.beginPath(); g.rect(-22, -28, 44, 54); g.clip(); g.translate(-8, 4); g.scale(0.17, 0.17); herHead(g, true, t); g.restore();
    g.save(); g.beginPath(); g.rect(-22, -28, 44, 54); g.clip(); g.translate(9, 6); g.scale(0.17, 0.17); hisHead(g, true, t); g.restore(); heart(g, 0, 20, 6, '#ff7f9c'); g.restore();
  }
  if (name === 'mistletoe') {
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(d * 14, -22, d * 22, -10); g.quadraticCurveTo(d * 14, 2, 0, -4); g.fillStyle = '#3d8b5c'; g.fill(); }); [[-4, 2], [4, 2], [0, 7]].forEach(([x, y]) => { oval(g, x, y, 3.6, 3.6, '#f6f0e4'); oval(g, x - 1, y - 1, 1, 1, '#fff'); });
    box(g, -3, -8, 6, 4, 1, '#d9344c'); g.fillStyle = '#d9344c'; g.fillRect(-5, -6, 4, 16); g.fillRect(1, -6, 4, 14);
  }
  if (name === 'paper star') {
    if (lit) glow(g, 0, 8, 34, '255,226,150', 0.55 + 0.2 * Math.sin(t * 2));
    g.strokeStyle = '#d8b25a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -12); g.stroke();
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 8, d = i % 2 ? 9 : 20; g.lineTo(Math.cos(a) * d, 8 + Math.sin(a) * d); } g.closePath(); g.fillStyle = lit ? '#ffe9a8' : '#e8d9a8'; g.fill(); g.strokeStyle = 'rgba(160,120,30,.4)'; g.lineWidth = 1; g.stroke();
  }
  if (name.endsWith('gift')) {
    const big = name.startsWith('big'), s = big ? 1 : 0.7, col = [['#d9344c', '#fff1de'], ['#2f7a4c', '#f2b53c'], ['#4a9fd8', '#fff1de'], ['#b58adf', '#ffe27a']][seed % 4];
    g.save(); g.scale(s, s); shade(g, 2, 3, 30, 5); box(g, -26, -42, 52, 44, 4, col[0]); box(g, -26, -42, 52, 11, 4, 'rgba(255,255,255,.16)'); box(g, -4, -42, 8, 44, 0, col[1]); box(g, -26, -22, 52, 7, 0, col[1]);
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(d * 20, -62, d * 16, -44); g.closePath(); g.fillStyle = col[1]; g.fill(); }); g.restore();
  }
  if (name === 'cushion') { shade(g, 0, 3, 26, 5); g.beginPath(); g.moveTo(-26, -30); g.quadraticCurveTo(0, -38, 26, -30); g.quadraticCurveTo(32, -14, 26, 2); g.quadraticCurveTo(0, 10, -26, 2); g.quadraticCurveTo(-32, -14, -26, -30); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); heart(g, 0, -14, 8, '#fff1de'); }
  if (name === 'cocoa') { shade(g, 0, 2, 16, 3.4); box(g, -11, -22, 22, 22, [3, 3, 9, 9], '#d8364f'); g.strokeStyle = '#d8364f'; g.lineWidth = 4; g.beginPath(); g.arc(13, -11, 6, -1.3, 1.3); g.stroke(); oval(g, 0, -22, 10, 3, '#5a2f1c'); for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; oval(g, -5 + i * 5 + Math.sin(t * 2 + i) * 2, -28 - q * 16, 2.6, 4, `rgba(255,255,255,${0.4 * (1 - q)})`); } }
  if (name === 'rug') { oval(g, 0, 0, 78, 22, '#8f2438'); oval(g, 0, 0, 68, 18, '#b9364f'); oval(g, 0, 0, 52, 13, '#f3e6d4'); oval(g, 0, 0, 44, 10, '#c8354c'); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28; oval(g, Math.cos(a) * 76, Math.sin(a) * 21, 2.5, 2.5, '#f3e6d4'); } }
  if (name === 'sleepy cat') { shade(g, 0, 3, 28, 5); oval(g, 0, -12, 26, 14, '#e8a13d'); oval(g, -14, -20, 12, 11, '#e8a13d'); [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(-14 + d * 6, -27); g.lineTo(-14 + d * 10, -36); g.lineTo(-14 + d * 1, -29); g.fillStyle = '#e8a13d'; g.fill(); }); g.strokeStyle = '#a5651f'; g.lineWidth = 2; g.beginPath(); g.arc(-19, -20, 3, 0.2, Math.PI - 0.2); g.moveTo(-9, -20); g.arc(-9, -20, 3, 0.2, Math.PI - 0.2); g.stroke(); [-8, 2, 12].forEach((x) => { g.beginPath(); g.moveTo(x, -25); g.quadraticCurveTo(x + 3, -12, x - 1, -2); g.stroke(); }); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#e8a13d'; g.beginPath(); g.moveTo(22, -6); g.quadraticCurveTo(36, -10, 28, -22 + Math.sin(t * 2) * 2); g.stroke(); const zq = (t * 0.4) % 1; g.globalAlpha = 1 - zq; g.fillStyle = '#fff1de'; g.font = "700 12px 'Caveat',cursive"; g.fillText('z', -28 - zq * 6, -34 - zq * 14); g.globalAlpha = 1; }
  void px; void rng; void ease;
}

const fresh = () => ({ placed: [], brush: null, drag: null, tab: 'tree', lit: null, sparks: [], t: 0, n: 0 });

export function DecorateHome({ text, sign }) {
  const [hud, setHud] = useState({ tab: 'tree', count: 0, lit: false, started: false });
  const S = useRef(fresh());
  const sync = () => setHud({ tab: S.current.tab, count: S.current.placed.length, lit: S.current.lit !== null, started: S.current.placed.length > 0 });
  const again = () => { const t = S.current.t; S.current = { ...fresh(), t }; sync(); };
  const turnOn = () => { const s = S.current; s.lit = s.t; sfx.jingle(); sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), floor = h * 0.52, tabsY = h * 0.65, rowY = h * 0.75;
    const tabX = (i) => w / 2 + (i - 2) * 66 * u;
    const itemX = (i, n) => w / 2 + (i - (n - 1) / 2) * 58 * u;
    const tree = { x: w - 78 * u, top: h * 0.1, base: floor + 8 * u };
    const zones = {
      tree: [w - 156 * u, h * 0.1, w - 4 * u, floor + 4 * u],
      mantle: [10 * u, h * 0.2, 158 * u, h * 0.46],
      walls: [8 * u, h * 0.05, w - 8 * u, h * 0.3],
      floor: [8 * u, floor + 6 * u, w - 8 * u, h * 0.6],
    };
    const inZone = (tab, x, y) => { const [a, b, c, d] = zones[tab]; return x >= a && x <= c && y >= b && y <= d; };
    const tabOf = (name) => TABS.find((k) => ITEMS[k].includes(name));
    const burst = (x, y, col = '#fff7c9') => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; S.current.sparks.push({ x, y, vx: Math.cos(a) * (50 + Math.random() * 50), vy: Math.sin(a) * (50 + Math.random() * 50) - 30, at: S.current.t, col }); } };
    const put = (name, x, y) => {
      const s = S.current;
      if (!inZone(tabOf(name), x, y) || s.placed.length >= 40) { sfx.no(); return false; }
      s.placed.push({ name, x, y, at: s.t, seed: s.n++ }); sfx.pop(); burst(x, y); sync(); return true;
    };
    const hit = (x, y) => { const p = S.current.placed; for (let i = p.length - 1; i >= 0; i--) if (Math.hypot(x - p[i].x, y - p[i].y + 14 * u) < (RADIUS[p[i].name] || 26) * u) return i; return -1; };
    return {
      down(x, y) {
        const s = S.current;
        if (s.lit !== null) return;
        if (y > tabsY - 24 * u) {
          const i = [0, 1, 2, 3].find((q) => Math.abs(x - tabX(q)) < 32 * u && Math.abs(y - tabsY) < 18 * u);
          if (i !== undefined) { s.tab = TABS[i]; s.brush = null; sfx.pick(); sync(); return; }
          if (Math.abs(x - tabX(4)) < 32 * u && Math.abs(y - tabsY) < 18 * u && s.placed.length) { s.placed.pop(); sfx.no(); sync(); return; }
          const n = ITEMS[s.tab].length, q = Array.from({ length: n }, (_, k) => k).find((k) => Math.abs(x - itemX(k, n)) < 28 * u && Math.abs(y - rowY) < 34 * u);
          if (q !== undefined) { s.drag = { name: ITEMS[s.tab][q], x, y, x0: x, y0: y, fresh: true }; sfx.pick(); }
          return;
        }
        const i = hit(x, y);
        if (i >= 0) { const [p] = s.placed.splice(i, 1); s.drag = { name: p.name, x, y, x0: x, y0: y, seed: p.seed, moved: true }; sfx.pick(); sync(); return; }
        if (s.brush) put(s.brush, x, y);
      },
      move(x, y) { const d = S.current.drag; if (d) { d.x = x; d.y = y; } },
      up() {
        const s = S.current, d = s.drag;
        s.drag = null;
        if (!d) return;
        const tapped = Math.hypot(d.x - d.x0, d.y - d.y0) < 8;
        if (d.fresh && tapped) { s.brush = d.name; return; }
        if (d.y > tabsY - 24 * u) { if (d.moved) { sfx.no(); sync(); } return; } // dropped back on the tray
        if (!put(d.name, d.x, d.y) && d.moved) sync();
        else if (d.seed !== undefined && s.placed.length) s.placed[s.placed.length - 1].seed = d.seed;
      },
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        const lit = s.lit === null ? 0 : ease((t - s.lit) / 1.8), night = lit;
        // wall
        const wall = g.createLinearGradient(0, 0, 0, floor); wall.addColorStop(0, '#e9c9a8'); wall.addColorStop(1, '#d8aa84'); g.fillStyle = wall; g.fillRect(0, 0, w, floor);
        g.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < w; x += 36 * u) g.fillRect(x, 0, 14 * u, floor);
        box(g, 0, floor - 60 * u, w, 60 * u, 0, '#c99872'); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, floor - 60 * u, w, 4 * u);
        // window with snow outside
        const wx = 164 * u, wy = h * 0.115, ww = 84 * u, wh = h * 0.2;
        box(g, wx - 8 * u, wy - 8 * u, ww + 16 * u, wh + 16 * u, [ww / 2 + 8 * u, ww / 2 + 8 * u, 6, 6], '#f4ead8');
        g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, [ww / 2, ww / 2, 3, 3]); g.clip();
        const sk = g.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#16224e'); sk.addColorStop(1, '#4a5b93'); g.fillStyle = sk; g.fillRect(wx, wy, ww, wh);
        const rs = rng(4); for (let i = 0; i < 26; i++) oval(g, wx + rs() * ww + Math.sin(t + i) * 3, wy + ((rs() * wh + t * (10 + rs() * 14)) % wh), 1 + rs(), 1 + rs(), 'rgba(255,255,255,.85)');
        g.fillStyle = '#f4f2fb'; g.fillRect(wx, wy + wh - 14 * u, ww, 14 * u); g.restore();
        g.strokeStyle = '#f4ead8'; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh * 0.55); g.lineTo(wx + ww, wy + wh * 0.55); g.stroke();
        // fireplace
        box(g, 14 * u, h * 0.305, 148 * u, 14 * u, 4, '#7a4a2e'); box(g, 20 * u, h * 0.32, 136 * u, floor - h * 0.32, 0, '#b4614a');
        g.strokeStyle = 'rgba(70,24,14,.3)'; g.lineWidth = 1.5; for (let yy = h * 0.33; yy < floor; yy += 16 * u) for (let xx = 20 * u + ((yy / (16 * u)) % 2) * 17 * u; xx < 156 * u; xx += 34 * u) g.strokeRect(xx, yy, 34 * u, 16 * u);
        box(g, 40 * u, h * 0.385, 96 * u, floor - h * 0.385, [48 * u, 48 * u, 0, 0], '#1d0f0a');
        const fx = 88 * u, fy = floor - 4 * u;
        glow(g, fx, fy - 26 * u, (80 + 70 * night) * u, '255,150,60', 0.45 + 0.3 * night);
        for (let i = 0; i < 3; i++) { const sw = Math.sin(t * 7 + i * 2) * 3; g.beginPath(); g.moveTo(fx - (26 - i * 8) * u, fy); g.quadraticCurveTo(fx - (20 - i * 8) * u + sw, fy - (52 - i * 8) * u, fx + sw, fy - (70 - i * 14 + Math.sin(t * 9 + i) * 4) * u); g.quadraticCurveTo(fx + (20 - i * 8) * u + sw, fy - (52 - i * 8) * u, fx + (26 - i * 8) * u, fy); g.closePath(); g.fillStyle = ['#e0402a', '#ff8a2e', '#ffd56a'][i]; g.fill(); }
        box(g, fx - 34 * u, fy - 8 * u, 68 * u, 10 * u, 5, '#4a2a18');
        // bare tree
        const tw = (k) => (110 - k * 20) * u;
        oval(g, tree.x, tree.base + 4 * u, 64 * u, 9 * u, 'rgba(40,18,6,.28)'); box(g, tree.x - 7 * u, tree.base - 16 * u, 14 * u, 18 * u, 2, '#5a3322');
        [0, 1, 2, 3].forEach((k) => { const lo = tree.base - (14 + k * 42) * u, hi = lo - 74 * u + k * 6 * u; g.beginPath(); g.moveTo(tree.x, hi - 6 * u); g.lineTo(tree.x + tw(k) / 1.1, lo); g.lineTo(tree.x - tw(k) / 1.1, lo); g.closePath(); const tg = g.createLinearGradient(tree.x - tw(k), 0, tree.x + tw(k), 0); tg.addColorStop(0, '#1f5a3c'); tg.addColorStop(0.55, '#2f7a52'); tg.addColorStop(1, '#1b4d33'); g.fillStyle = tg; g.fill(); });
        // floor
        const fl = g.createLinearGradient(0, floor, 0, h); fl.addColorStop(0, '#8a5232'); fl.addColorStop(1, '#5b3220'); g.fillStyle = fl; g.fillRect(0, floor, w, h - floor);
        g.strokeStyle = 'rgba(40,18,6,.28)'; g.lineWidth = 2; for (let x = -10; x < w + 40; x += 62 * u) { g.beginPath(); g.moveTo(x, floor); g.lineTo(x - 60 * u, h); g.stroke(); } g.fillStyle = 'rgba(255,220,180,.2)'; g.fillRect(0, floor, w, 3);

        const order = [...s.placed].sort((a, b) => (a.name === 'rug' ? -1e6 : a.y) - (b.name === 'rug' ? -1e6 : b.y));
        order.forEach((p) => {
          const age = t - p.at, k = age < 0.35 ? 0.5 + ease(age / 0.35) * 0.5 + Math.sin((age / 0.35) * Math.PI) * 0.22 : 1;
          g.save(); g.translate(p.x, p.y); g.scale(u * k, u * k); const sway = ['stocking red', 'stocking green', 'wreath', 'photo of us', 'paper star', 'mistletoe'].includes(p.name) ? Math.sin(t * 1.5 + p.seed) * 0.03 : 0; g.rotate(sway); draw(g, p.name, t, lit > 0.5 || LIT.has(p.name) && lit > 0.2, p.seed); g.restore();
        });
        // dusk once lit: dim everything, glows stay
        if (night > 0) { g.fillStyle = `rgba(14,8,40,${0.38 * night})`; g.globalCompositeOperation = 'source-over'; g.fillRect(0, 0, w, h); glow(g, fx, fy - 26 * u, 150 * u, '255,160,70', 0.4 * night); order.forEach((p) => { if (LIT.has(p.name)) glow(g, p.x, p.y - 14 * u, 40 * u, '255,210,120', 0.45 * night); }); if (order.some((p) => p.name === 'fairy lights')) void 0; }
        // us, once the lights are on
        if (s.lit !== null) {
          const arrive = ease((t - s.lit - 0.8) / 1.4);
          standing(g, 'her', w * 0.42 - (1 - arrive) * 200 * u, floor + 74 * u, 0.3 * u, t, { happy: true });
          standing(g, 'him', w * 0.42 + 44 * u + (1 - arrive) * 200 * u, floor + 74 * u, 0.31 * u, t, { happy: true });
          if (arrive >= 1) for (let i = 0; i < 9; i++) { const q = (t * 0.22 + i / 9) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, w * 0.42 + 22 * u + Math.sin(i * 2.4 + t) * 50 * u, floor - 10 * u - q * 160 * u, (5 + (i % 3) * 2) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        }
        // zone hint while dragging
        const d = s.drag, drawTab = d && (d.fresh ? tabOf(d.name) : tabOf(d.name)), brushTab = s.brush && tabOf(s.brush);
        const hint = drawTab || brushTab;
        if (hint && s.lit === null) { const [a, b, c, e] = zones[hint]; g.setLineDash([8, 8]); g.strokeStyle = `rgba(255,255,255,${0.5 + 0.25 * Math.sin(t * 5)})`; g.lineWidth = 2; g.strokeRect(a, b, c - a, e - b); g.setLineDash([]); }
        // tray
        if (s.lit === null) {
          box(g, 0, tabsY - 28 * u, w, h - tabsY + 28 * u, 0, 'rgba(30,14,22,.94)'); g.fillStyle = 'rgba(255,225,190,.25)'; g.fillRect(0, tabsY - 28 * u, w, 2);
          TABS.forEach((n, i) => { const on = s.tab === n; box(g, tabX(i) - 30 * u, tabsY - 15 * u, 60 * u, 30 * u, 15 * u, on ? '#fff1de' : 'rgba(255,255,255,.14)'); g.fillStyle = on ? '#5a2630' : '#fff1de'; g.font = `600 ${13 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, tabX(i), tabsY + 1); });
          box(g, tabX(4) - 30 * u, tabsY - 15 * u, 60 * u, 30 * u, 15 * u, 'rgba(255,255,255,.08)'); g.fillStyle = s.placed.length ? '#ffd9c2' : 'rgba(255,255,255,.3)'; g.fillText('undo', tabX(4), tabsY + 1); g.textBaseline = 'alphabetic';
          const n = ITEMS[s.tab].length;
          ITEMS[s.tab].forEach((name, i) => {
            const x = itemX(i, n), on = s.brush === name;
            oval(g, x, rowY, 28 * u, 28 * u, on ? '#fff1de' : 'rgba(255,255,255,.17)'); if (on) { g.strokeStyle = '#ffd36b'; g.lineWidth = 3; g.beginPath(); g.arc(x, rowY, 30 * u, 0, 7); g.stroke(); }
            g.save(); g.beginPath(); g.arc(x, rowY, 27 * u, 0, 7); g.clip(); g.translate(x, rowY + (['star', 'stocking red', 'stocking green', 'big gift', 'small gift', 'wreath', 'paper star'].includes(name) ? 4 : 10) * u); g.scale((['garland', 'bunting', 'fairy lights', 'rug'].includes(name) ? 0.3 : 0.6) * u, (['garland', 'bunting', 'fairy lights', 'rug'].includes(name) ? 0.3 : 0.6) * u); draw(g, name, t, false, i); g.restore();
            g.fillStyle = '#ffe9d6'; g.font = `600 ${13.5 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(name, x, rowY + 44 * u);
          });
        }
        s.sparks = s.sparks.filter((p) => { const age = t - p.at; if (age > 0.55) return false; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; oval(g, p.x, p.y, 2.8 * u * (1 - age / 0.55), 2.8 * u * (1 - age / 0.55), p.col); return true; });
        if (s.drag) { g.save(); g.translate(s.drag.x, s.drag.y); g.scale(u, u); g.globalAlpha = 0.95; draw(g, s.drag.name, t, false, s.drag.seed || 0); g.restore(); }
        void HER; void HIS;
      },
    };
  }, []);

  const { count, lit, started } = hud;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Decorate our home. Drag decorations into the room." />
      </div>
      {!lit && count >= NEED && <button type="button" className="fx-btn dh-btn" onClick={turnOn}>turn the lights on</button>}
      {lit && <button type="button" className="fx-btn dh-up" onClick={again}>decorate again</button>}
      {lit
        ? <EndNotes text={text} fallback="Home is wherever you are. Merry Christmas." sign={sign || 'me'} />
        : <div className="cn-note dh-note" key={started ? 'go' : 'ready'}><div className="cn-note-text">{started ? (count >= NEED ? 'Looking cosy. Add more, or light it up.' : WORDS.go) : WORDS.ready}</div></div>}
    </div>
  );
}
