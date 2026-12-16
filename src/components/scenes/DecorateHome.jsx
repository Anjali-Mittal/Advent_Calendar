import { useEffect, useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { box } from './people';
import { sitting } from './figures';
import { ITEMS, LIT, RADIUS, SWAY, TABS, draw } from './decorArt';

const NEED = 8;
const MAX_ITEMS = 44;
const tabOf = (name) => TABS.find(([k]) => ITEMS[k].includes(name))[0];

// ---- room geometry (logical units). Portrait and landscape each get their own room. ----
const PORTRAIT = { RW: 520, RH: 560, FY: 372, mantel: 232, fp: { x: 22, w: 160 }, win: { x: 212, y: 64, w: 100, h: 176 }, tree: { x: 428, top: 104, tw: 78 }, ia: 1 };
const LAND = { RW: 900, RH: 560, FY: 372, mantel: 236, fp: { x: 52, w: 214 }, win: { x: 372, y: 62, w: 190, h: 184 }, tree: { x: 752, top: 84, tw: 100 }, ia: 1.12 };
const isLand = (w, h) => w >= 760 && w >= h * 1.1;

function zonesOf(G) {
  const { RW, FY, RH, fp, tree, mantel } = G;
  return {
    tree: [tree.x - tree.tw * 0.5, tree.top - 8, tree.x + tree.tw * 0.5, FY - 20],
    mantle: [fp.x - 14, mantel - 70, fp.x + fp.w + 14, mantel + 96],
    walls: [14, 34, RW - 14, FY - 74],
    floor: [14, FY + 18, RW - 14, RH - 14],
  };
}

// ---- tiny textures, built once ----
let TEX = null;
function textures(g) {
  if (TEX) return TEX;
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return g.createPattern(c, 'repeat'); };
  const wall = mk(64, 64, (x, w, h) => {
    x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w / 2, 0); x.lineTo(w, h / 2); x.lineTo(w / 2, h); x.closePath(); x.stroke();
    x.fillStyle = 'rgba(150,66,62,.13)';
    [[w / 2, h / 2], [0, 0], [w, 0], [0, h], [w, h]].forEach(([cx, cy]) => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * 3.4, cy + Math.sin(a) * 3.4, 2.6, 1.6, a, 0, 7); x.fill(); } });
  });
  const wood = mk(240, 76, (x, w, h) => {
    const r = rng(5);
    for (let row = 0; row < 2; row++) {
      const y = row * 38;
      x.fillStyle = row ? 'rgba(255,215,170,.05)' : 'rgba(0,0,0,.05)'; x.fillRect(0, y, w, 38);
      x.fillStyle = 'rgba(30,10,2,.38)'; x.fillRect(0, y + 36, w, 2.4);
      x.fillStyle = 'rgba(255,225,180,.14)'; x.fillRect(0, y, w, 1.4);
      const jx = row ? 60 : 150; x.fillStyle = 'rgba(30,10,2,.34)'; x.fillRect(jx, y, 2.2, 38);
      x.strokeStyle = 'rgba(40,16,4,.2)'; x.lineWidth = 1;
      for (let i = 0; i < 7; i++) { const gx = r() * w, gy = y + 6 + r() * 26; x.beginPath(); x.moveTo(gx, gy); x.bezierCurveTo(gx + 20, gy - 3, gx + 40, gy + 3, gx + 20 + r() * 40, gy); x.stroke(); }
    }
    void h;
  });
  TEX = { wall, wood };
  return TEX;
}

function bakeIcons() {
  const out = {};
  Object.values(ITEMS).flat().forEach((name, n) => {
    const big = document.createElement('canvas'); big.width = 300; big.height = 300;
    const b = big.getContext('2d', { willReadFrequently: true });
    b.translate(150, 190); b.scale(2, 2); draw(b, name, 0.7, false, n % 4);
    const { data } = b.getImageData(0, 0, 300, 300);
    let x0 = 300, y0 = 300, x1 = 0, y1 = 0;
    for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) if (data[(y * 300 + x) * 4 + 3] > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const iw = Math.max(1, x1 - x0), ih = Math.max(1, y1 - y0), sc = Math.min(104 / iw, 104 / ih);
    const c = document.createElement('canvas'); c.width = 120; c.height = 120;
    c.getContext('2d').drawImage(big, x0, y0, iw, ih, 60 - (iw * sc) / 2, 60 - (ih * sc) / 2, iw * sc, ih * sc);
    out[name] = c.toDataURL();
  });
  return out;
}

const fresh = () => ({ placed: [], brush: null, drag: null, hover: null, lit: null, sparks: [], t: 0, n: 0, rect: null, tf: { k: 1, tx: 0, ty: 0 }, api: null });

export function DecorateHome({ text, sign }) {
  const [hud, setHud] = useState({ tab: 'tree', count: 0, lit: false, brush: null });
  const [icons, setIcons] = useState({});
  const S = useRef(fresh());
  const panel = useRef(null);
  const tabRef = useRef('tree');

  const sync = () => setHud((h) => ({ ...h, count: S.current.placed.length, lit: S.current.lit !== null, brush: S.current.brush }));
  const again = () => { const { t } = S.current; const keep = S.current.api; S.current = { ...fresh(), t, api: keep }; sync(); };
  const turnOn = () => { const s = S.current; s.lit = s.t; s.brush = null; s.drag = null; sfx.jingle(); sync(); };
  useEffect(() => { setIcons(bakeIcons()); }, []);

  const ref = useCanvasScene(({ ctx: g, w, h, canvas }) => {
    const land = isLand(w, h);
    const G = land ? LAND : PORTRAIT;
    const PW = land ? Math.min(360, Math.max(300, w * 0.27)) : 0;
    const PH = land ? 0 : Math.min(236, h * 0.34);
    const { RW, RH, FY, fp, win, tree, mantel, ia } = G;
    const Z = zonesOf(G);
    const tex = textures(g);
    const s0 = S.current;
    s0.rect = null;
    if (import.meta.env.DEV) window.__dh = S;

    const toLogic = (cx, cy) => { const { k, tx, ty } = S.current.tf; return [(cx - tx) / k, (cy - ty) / k]; };
    const inZone = (tab, x, y) => { const [a, b, c, d] = Z[tab]; return x >= a && x <= c && y >= b && y <= d; };
    const burst = (x, y, col = '#fff7c9') => { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; S.current.sparks.push({ x, y, vx: Math.cos(a) * (60 + Math.random() * 50), vy: Math.sin(a) * (60 + Math.random() * 50) - 40, at: S.current.t, col }); } };
    const snap = (name, x, y) => {
      const tab = tabOf(name);
      if (tab === 'mantle') {
        const cx = Math.max(fp.x + 22, Math.min(fp.x + fp.w - 22, x));
        if (name === 'candle' || name === 'snow globe') return [cx, mantel - 14];
        if (name.startsWith('stocking')) return [cx, mantel + 44];
        return [fp.x + fp.w / 2, mantel + 12];
      }
      if (name === 'star' && y < tree.top + 70) return [tree.x, tree.top + 4];
      return [x, y];
    };
    const put = (name, x, y, seed) => {
      const s = S.current;
      if (!inZone(tabOf(name), x, y) || s.placed.length >= MAX_ITEMS) { sfx.no(); return false; }
      const [px, py] = snap(name, x, y);
      s.placed.push({ name, x: px, y: py, at: s.t, seed: seed ?? s.n++ });
      sfx.pop(); burst(px, py); sync(); return true;
    };
    const hit = (x, y) => { const p = S.current.placed; for (let i = p.length - 1; i >= 0; i--) if (Math.hypot(x - p[i].x, y - p[i].y + 14) < (RADIUS[p[i].name] || 28)) return i; return -1; };
    const overPanel = (cx, cy) => { const r = canvas.getBoundingClientRect(); const el = document.elementFromPoint(cx + r.left, cy + r.top); return !!el?.closest?.('.dh-panel'); };

    // used by the item cards (DOM) and by the canvas itself
    S.current.api = {
      setBrush(name) { const s = S.current; s.brush = s.brush === name ? null : name; sfx.pick(); sync(); },
      begin(name, cx, cy) { const r = canvas.getBoundingClientRect(); S.current.drag = { name, x: cx - r.left, y: cy - r.top, fresh: true }; S.current.brush = null; sfx.pick(); sync(); },
      drag(cx, cy) { const d = S.current.drag, r = canvas.getBoundingClientRect(); if (d) { d.x = cx - r.left; d.y = cy - r.top; } },
      end(cx, cy) {
        const s = S.current, d = s.drag; s.drag = null;
        if (!d) return;
        const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
        if (document.elementFromPoint(cx, cy)?.closest?.('.dh-panel')) { sfx.no(); return; }
        const [lx, ly] = toLogic(x, y);
        put(d.name, lx, ly);
      },
      cancel() { S.current.drag = null; },
      undo() { const s = S.current; if (s.placed.length && s.lit === null) { s.placed.pop(); sfx.no(); sync(); } },
      clear() { const s = S.current; if (s.placed.length && s.lit === null) { s.placed = []; sfx.no(); sync(); } },
    };

    return {
      down(x, y) {
        const s = S.current;
        if (s.lit !== null) return;
        const [lx, ly] = toLogic(x, y);
        const i = hit(lx, ly);
        if (i >= 0) { const [p] = s.placed.splice(i, 1); s.drag = { name: p.name, x, y, seed: p.seed, from: [p.x, p.y], moved: true }; s.brush = null; sfx.pick(); sync(); return; }
        if (s.brush) put(s.brush, lx, ly);
      },
      move(x, y) {
        const s = S.current;
        if (s.drag) { s.drag.x = x; s.drag.y = y; } else s.hover = [x, y, s.t];
      },
      up() {
        const s = S.current, d = s.drag;
        if (!d || !d.moved) return;
        s.drag = null;
        const [lx, ly] = toLogic(d.x, d.y);
        if (overPanel(d.x, d.y)) { sfx.no(); sync(); return; }
        if (!put(d.name, lx, ly, d.seed)) { s.placed.push({ name: d.name, x: d.from[0], y: d.from[1], at: s.t, seed: d.seed }); sync(); }
      },
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        const night = s.lit === null ? 0 : ease((t - s.lit) / 2.2);
        const flick = 0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3);

        // stage rect eases to full screen once the panel slides away
        const tgt = s.lit === null ? { x: 0, y: 0, w: w - PW, h: h - PH } : { x: 0, y: 0, w, h };
        if (!s.rect) s.rect = { ...tgt };
        const a = Math.min(1, dt * 4.5);
        ['x', 'y', 'w', 'h'].forEach((q) => { s.rect[q] += (tgt[q] - s.rect[q]) * a; });
        const r = s.rect, k = Math.min(r.w / RW, r.h / RH, 1.8);
        const tx = r.x + (r.w - RW * k) / 2, ty = r.y + (r.h - RH * k) / 2;
        s.tf = { k, tx, ty };
        const x0 = -tx / k - 40, x1 = (w - tx) / k + 40, y0 = -ty / k - 40, y1 = (h - ty) / k + 40;

        g.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
        g.fillStyle = '#c99872'; g.fillRect(0, 0, w, h);
        g.save(); g.translate(tx, ty); g.scale(k, k);

        // ---------- wall ----------
        const wl = g.createLinearGradient(0, y0, 0, FY); wl.addColorStop(0, '#e2bd98'); wl.addColorStop(0.55, '#ecd0ae'); wl.addColorStop(1, '#d9ab84');
        g.fillStyle = wl; g.fillRect(x0, y0, x1 - x0, FY - y0);
        g.fillStyle = tex.wall; g.fillRect(x0, y0, x1 - x0, FY - y0);
        // picture rail
        g.fillStyle = '#f3e6d2'; g.fillRect(x0, 22, x1 - x0, 7); g.fillStyle = 'rgba(60,30,10,.22)'; g.fillRect(x0, 29, x1 - x0, 3);
        // wainscot
        g.fillStyle = '#f1e4cf'; g.fillRect(x0, FY - 104, x1 - x0, 104);
        g.fillStyle = '#fff7ea'; g.fillRect(x0, FY - 108, x1 - x0, 8); g.fillStyle = 'rgba(60,30,10,.2)'; g.fillRect(x0, FY - 100, x1 - x0, 3);
        for (let px = Math.floor(x0 / 96) * 96 + 8; px < x1; px += 96) {
          box(g, px, FY - 90, 80, 62, 3, 'rgba(120,80,40,.14)'); box(g, px + 3, FY - 87, 74, 56, 2, '#f6ebd7');
          g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(px + 3, FY - 87, 74, 2);
        }
        box(g, x0, FY - 22, x1 - x0, 22, 0, '#fbf1df'); g.fillStyle = 'rgba(60,30,10,.25)'; g.fillRect(x0, FY - 22, x1 - x0, 2);

        // ---------- window ----------
        const { x: wx, y: wy, w: ww, h: wh } = win;
        // curtain rod and drapes sit over the trim
        box(g, wx - 10, wy - 10, ww + 20, wh + 20, [ww / 2 + 10, ww / 2 + 10, 5, 5], '#f8eedd');
        g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, [ww / 2, ww / 2, 3, 3]); g.clip();
        const sk = g.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#0e1740'); sk.addColorStop(0.6, '#2d437f'); sk.addColorStop(1, '#6e82b8'); g.fillStyle = sk; g.fillRect(wx, wy, ww, wh);
        const rs = rng(21); for (let i = 0; i < 16; i++) oval(g, wx + rs() * ww, wy + rs() * wh * 0.5, 0.9, 0.9, `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 2 + i)})`);
        glow(g, wx + ww * 0.74, wy + wh * 0.26, ww * 0.36, '255,244,200', 0.55); oval(g, wx + ww * 0.74, wy + wh * 0.26, ww * 0.075, ww * 0.075, '#fff6d8');
        const gy = wy + wh * 0.74;
        const hs = rng(8); for (let i = 0; i < 4; i++) {
          const hx = wx + 6 + i * (ww / 4) + hs() * 6, hw = ww * 0.17, hh = wh * (0.1 + hs() * 0.06);
          g.fillStyle = '#18204a'; g.fillRect(hx, gy - hh, hw, hh); g.beginPath(); g.moveTo(hx - 3, gy - hh); g.lineTo(hx + hw / 2, gy - hh - hh * 0.55); g.lineTo(hx + hw + 3, gy - hh); g.closePath(); g.fill();
          g.fillStyle = `rgba(255,214,120,${0.7 + 0.2 * Math.sin(t + i * 2)})`; g.fillRect(hx + hw * 0.3, gy - hh * 0.7, hw * 0.28, hh * 0.38);
        }
        [0.18, 0.55, 0.9].forEach((p, i) => { const px = wx + ww * p, ph = wh * (0.13 + (i % 2) * 0.04); g.beginPath(); g.moveTo(px, gy - ph); g.lineTo(px + 9, gy); g.lineTo(px - 9, gy); g.closePath(); g.fillStyle = '#122a2c'; g.fill(); });
        g.fillStyle = '#e8edfa'; g.beginPath(); g.moveTo(wx, gy); g.quadraticCurveTo(wx + ww * 0.5, gy - 12, wx + ww, gy); g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.closePath(); g.fill();
        const fs = rng(4); for (let i = 0; i < 34; i++) oval(g, wx + ((fs() * ww + Math.sin(t * 0.8 + i) * 5) % ww), wy + ((fs() * wh + t * (12 + fs() * 16)) % wh), 0.9 + fs() * 1.1, 0.9 + fs() * 1.1, 'rgba(255,255,255,.9)');
        g.restore();
        g.strokeStyle = '#f8eedd'; g.lineWidth = 5; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh * 0.5); g.lineTo(wx + ww, wy + wh * 0.5); g.stroke();
        box(g, wx - 18, wy + wh + 2, ww + 36, 13, 4, '#f8eedd'); box(g, wx - 12, wy + wh - 3, ww + 24, 8, 4, '#fff'); g.fillStyle = 'rgba(60,30,10,.22)'; g.fillRect(wx - 18, wy + wh + 14, ww + 36, 3);
        // drapes
        [-1, 1].forEach((d) => {
          const bx = d < 0 ? wx - 34 : wx + ww + 34, top = wy - 20, bot = wy + wh + 46, wid = 30;
          g.beginPath(); g.moveTo(bx - d * wid * 0.2, top); g.lineTo(bx + d * wid, top); g.quadraticCurveTo(bx + d * wid * 1.5, (top + bot) / 2, bx + d * wid * 0.9, bot); g.lineTo(bx - d * wid * 0.2, bot); g.closePath();
          const dg = g.createLinearGradient(bx - wid, 0, bx + wid * 1.4, 0); dg.addColorStop(0, '#6e1d2e'); dg.addColorStop(0.35, '#a02a42'); dg.addColorStop(0.7, '#7a2034'); dg.addColorStop(1, '#561423'); g.fillStyle = dg; g.fill();
          g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.4; for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(bx + d * q * 7, top); g.quadraticCurveTo(bx + d * (q * 7 + 4), (top + bot) / 2, bx + d * q * 6.4, bot); g.stroke(); }
          g.strokeStyle = '#d8b25a'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx - d * 2, wy + wh * 0.55); g.quadraticCurveTo(bx + d * wid * 0.5, wy + wh * 0.62, bx + d * wid * 1.05, wy + wh * 0.55); g.stroke();
        });
        box(g, wx - 64, wy - 26, ww + 128, 6, 3, '#8a6330'); [wx - 66, wx + ww + 66].forEach((bx) => oval(g, bx, wy - 23, 6, 6, '#d8b25a'));

        // ---------- fireplace ----------
        const fx = fp.x, fw = fp.w;
        // chimney breast
        box(g, fx + 12, y0, fw - 24, mantel - 14 - y0, 0, '#e8cba7'); g.strokeStyle = 'rgba(120,80,40,.3)'; g.lineWidth = 2; g.strokeRect(fx + 24, 58, fw - 48, mantel - 86); g.strokeStyle = 'rgba(255,255,255,.35)'; g.strokeRect(fx + 27, 61, fw - 54, mantel - 92);
        // stone surround
        box(g, fx, mantel, fw, FY - mantel, 0, '#bfae96');
        const sr = rng(11);
        for (let yy = mantel, row = 0; yy < FY; yy += 26, row++) for (let xx = fx - (row % 2) * 24; xx < fx + fw; xx += 48) {
          const sx = Math.max(fx, xx), ex = Math.min(fx + fw, xx + 48); if (ex - sx < 4) continue;
          g.fillStyle = `rgba(${sr() > 0.5 ? '255,245,225' : '60,40,25'},${0.07 + sr() * 0.1})`; g.fillRect(sx + 1, yy + 1, ex - sx - 2, 24);
          g.strokeStyle = 'rgba(70,52,38,.4)'; g.lineWidth = 1.5; g.strokeRect(sx, yy, ex - sx, 26);
        }
        // firebox
        const bw = fw * 0.62, bx = fx + (fw - bw) / 2, bt = mantel + 46, bb = FY - 6;
        g.beginPath(); g.moveTo(bx, bb); g.lineTo(bx, bt + bw * 0.3); g.quadraticCurveTo(bx, bt, bx + bw * 0.5, bt); g.quadraticCurveTo(bx + bw, bt, bx + bw, bt + bw * 0.3); g.lineTo(bx + bw, bb); g.closePath();
        const fb = g.createLinearGradient(0, bt, 0, bb); fb.addColorStop(0, '#0d0605'); fb.addColorStop(1, '#2d130a'); g.fillStyle = fb; g.fill();
        g.save(); g.clip();
        const cx = bx + bw / 2, fy = bb - 10;
        glow(g, cx, fy - 18, bw * (0.9 + 0.5 * night), '255,140,50', 0.55 + 0.18 * flick + 0.15 * night);
        const logs = [[-0.2, 0.18], [0.2, -0.14]];
        logs.forEach(([off, rot]) => { g.save(); g.translate(cx + off * bw, fy); g.rotate(rot); box(g, -bw * 0.32, -9, bw * 0.64, 16, 8, '#4a2a18'); box(g, -bw * 0.32, -9, bw * 0.64, 5, 4, '#6b3d22'); oval(g, bw * 0.32, -1, 4, 7, '#c9a070'); g.restore(); });
        for (let i = 0; i < 4; i++) {
          const sw = Math.sin(t * 6 + i * 1.9) * 3, bwid = (bw * 0.34) * (1 - i * 0.2), fh = (bw * 0.78 - i * bw * 0.14) + Math.sin(t * 8 + i * 2.3) * 5;
          g.beginPath(); g.moveTo(cx - bwid + (i - 1.5) * 3, fy); g.quadraticCurveTo(cx - bwid * 0.9 + sw, fy - fh * 0.55, cx + sw * 1.4, fy - fh); g.quadraticCurveTo(cx + bwid * 0.9 + sw, fy - fh * 0.55, cx + bwid + (i - 1.5) * 3, fy); g.closePath();
          g.fillStyle = ['#d93a22', '#ff7a26', '#ffb23e', '#fff0a6'][i]; g.fill();
        }
        for (let i = 0; i < 6; i++) { const q = (t * 0.5 + i / 6) % 1; oval(g, cx + Math.sin(i * 3.7 + t) * bw * 0.25, fy - 10 - q * bw * 0.9, 1.5, 1.5, `rgba(255,200,110,${1 - q})`); }
        g.restore();
        g.strokeStyle = 'rgba(40,20,8,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx, bb); g.lineTo(bx, bt + bw * 0.3); g.quadraticCurveTo(bx, bt, bx + bw * 0.5, bt); g.quadraticCurveTo(bx + bw, bt, bx + bw, bt + bw * 0.3); g.lineTo(bx + bw, bb); g.stroke();
        // mantel shelf + hearth
        box(g, fx - 16, mantel - 14, fw + 32, 20, 5, '#6b3f26'); box(g, fx - 16, mantel - 14, fw + 32, 6, 3, '#a56d44'); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(fx, mantel + 6, fw, 5);
        box(g, fx - 22, FY - 8, fw + 44, 18, 4, '#a89680'); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(fx - 22, FY - 8, fw + 44, 3);

        // ---------- floor ----------
        const fl = g.createLinearGradient(0, FY, 0, y1); fl.addColorStop(0, '#a46a42'); fl.addColorStop(0.5, '#86512f'); fl.addColorStop(1, '#4e2917'); g.fillStyle = fl; g.fillRect(x0, FY, x1 - x0, y1 - FY);
        g.fillStyle = tex.wood; g.fillRect(x0, FY, x1 - x0, y1 - FY);
        g.fillStyle = 'rgba(30,12,4,.4)'; g.fillRect(x0, FY, x1 - x0, 6);
        g.save(); g.translate(fx + fw / 2, FY + 26); g.scale(1, 0.34); glow(g, 0, 0, fw * (1 + 0.5 * night), '255,150,60', 0.42 + 0.12 * flick + 0.12 * night); g.restore();
        // window moonlight on the floor
        g.save(); g.translate(wx + ww / 2, FY + 60); g.scale(1, 0.4); glow(g, 0, 0, ww * 1.1, '190,210,255', 0.16 + 0.1 * night); g.restore();

        // ---------- tree ----------
        const tH = FY - tree.top - 12;
        oval(g, tree.x, FY + 10, tree.tw * 1.05, 14, 'rgba(30,12,4,.38)');
        box(g, tree.x - 6, FY - 40, 12, 46, 2, '#5a3322');
        for (let k = 4; k >= 0; k--) {
          const ay = tree.top + k * tH * 0.19, by = ay + tH * 0.36, hw = tree.tw * (0.36 + 0.64 * (k / 4));
          g.beginPath(); g.moveTo(tree.x, ay);
          g.lineTo(tree.x + hw, by - 8);
          for (let q = 0; q < 4; q++) g.quadraticCurveTo(tree.x + hw - (q + 0.5) * (hw / 2), by + 11, tree.x + hw - (q + 1) * (hw / 2), by - 8);
          g.closePath();
          const tg = g.createLinearGradient(tree.x - hw, 0, tree.x + hw, 0); tg.addColorStop(0, '#154731'); tg.addColorStop(0.45, '#2c7a50'); tg.addColorStop(0.7, '#256d46'); tg.addColorStop(1, '#123e2b'); g.fillStyle = tg; g.fill();
          const nr = rng(40 + k); g.lineWidth = 1.4;
          for (let q = 0; q < 60; q++) { const py = ay + 8 + nr() * (by - ay - 14), span = ((py - ay) / (by - ay)) * hw, px = tree.x + (nr() * 2 - 1) * span * 0.92; g.strokeStyle = nr() > 0.5 ? 'rgba(12,55,34,.55)' : 'rgba(110,190,130,.3)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (px > tree.x ? 7 : -7), py + 5); g.stroke(); }
          g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(tree.x - hw, by - 8); for (let q = 0; q < 4; q++) g.quadraticCurveTo(tree.x - hw + (q + 0.5) * (hw / 2), by + 11, tree.x - hw + (q + 1) * (hw / 2), by - 8); g.lineTo(tree.x + hw, by - 8); g.lineTo(tree.x + hw, by - 1); g.lineTo(tree.x - hw, by - 1); g.closePath(); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
        }
        oval(g, tree.x, FY + 4, tree.tw * 0.72, 11, '#f3e6d4'); box(g, tree.x - 30, FY - 22, 60, 30, [5, 5, 9, 9], '#9b2d3d'); box(g, tree.x - 33, FY - 25, 66, 8, 4, '#d8b25a');

        // ---------- us on the sofa (once the lights are on) ----------
        const arrive = s.lit === null ? 0 : ease((t - s.lit - 0.9) / 1.4);
        const sofaCx = RW * 0.5, sofaY = FY + (land ? 66 : 126);
        if (arrive > 0) {
          g.save(); g.globalAlpha = arrive; g.translate(0, (1 - arrive) * 40);
          oval(g, sofaCx, sofaY + 28, 150, 12, 'rgba(20,6,2,.4)');
          box(g, sofaCx - 132, sofaY - 96, 264, 78, [30, 30, 8, 8], '#7a2536'); box(g, sofaCx - 124, sofaY - 90, 248, 24, 14, 'rgba(255,255,255,.08)');
          [-1, 1].forEach((d) => { box(g, sofaCx + d * 138 - 18, sofaY - 62, 36, 90, 16, '#8f2d41'); box(g, sofaCx + d * 138 - 18, sofaY - 62, 14, 90, 8, 'rgba(255,255,255,.1)'); });
          sitting(g, sofaCx, sofaY - 70, 0.5, t, true);
          box(g, sofaCx - 120, sofaY - 24, 240, 40, [12, 12, 10, 10], '#b03a52'); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sofaCx, sofaY - 22); g.lineTo(sofaCx, sofaY + 14); g.stroke();
          [-1, 1].forEach((d) => box(g, sofaCx + d * 108 - 8, sofaY + 16, 16, 12, 3, '#4a2a18'));
          g.restore();
        }

        // ---------- the things you hung ----------
        const order = [...s.placed].sort((p, q) => (p.name === 'rug' ? -1e6 : p.y) - (q.name === 'rug' ? -1e6 : q.y));
        const paint = (list, litFlag) => list.forEach((p) => {
          const age = t - p.at, pop = age < 0.4 ? 0.5 + ease(age / 0.4) * 0.5 + Math.sin((age / 0.4) * Math.PI) * 0.2 : 1;
          g.save(); g.translate(p.x, p.y); g.scale(ia * pop, ia * pop);
          if (SWAY.has(p.name)) g.rotate(Math.sin(t * 1.5 + p.seed) * 0.03);
          draw(g, p.name, t, litFlag, p.seed); g.restore();
        });
        paint(order, night > 0.5);

        // dusk
        if (night > 0) {
          g.fillStyle = `rgba(14,8,44,${0.46 * night})`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
          glow(g, fx + fw / 2, FY - 40, 230 * (1 + flick * 0.06), '255,150,60', 0.34 * night);
          paint(order.filter((p) => LIT.has(p.name)), true);
          order.filter((p) => LIT.has(p.name)).forEach((p) => glow(g, p.x, p.y - 12, 52 * ia, '255,214,130', 0.34 * night));
          if (!order.some((p) => p.name === 'star')) void 0;
          if (arrive >= 1) for (let i = 0; i < 10; i++) { const q = (t * 0.2 + i / 10) % 1; g.save(); g.globalAlpha = (1 - q) * 0.9; heart(g, sofaCx + Math.sin(i * 2.4 + t * 0.7) * 90, sofaY - 120 - q * 150, 5 + (i % 3) * 2.4, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        }

        // zone hint for what is being carried
        const carry = s.drag?.name || s.brush;
        if (carry && s.lit === null) {
          const [a1, b1, c1, d1] = Z[tabOf(carry)], p = 0.5 + 0.5 * Math.sin(t * 4);
          g.save(); g.setLineDash([9, 8]); g.lineDashOffset = -t * 14; g.strokeStyle = `rgba(255,236,170,${0.55 + 0.3 * p})`; g.lineWidth = 2.2; g.beginPath(); g.roundRect(a1, b1, c1 - a1, d1 - b1, 18); g.stroke();
          g.fillStyle = `rgba(255,236,170,${0.06 + 0.05 * p})`; g.fill(); g.restore();
        }
        s.sparks = s.sparks.filter((q) => { const age = t - q.at; if (age > 0.6) return false; q.vy += 280 * dt; q.x += q.vx * dt; q.y += q.vy * dt; oval(g, q.x, q.y, 3 * (1 - age / 0.6), 3 * (1 - age / 0.6), q.col); return true; });
        g.restore();

        // ghost while carrying / hovering with a selected item
        const ghost = s.drag ? { name: s.drag.name, x: s.drag.x, y: s.drag.y, a: 0.95, seed: s.drag.seed || 0 } : (s.brush && s.hover && t - s.hover[2] < 4 ? { name: s.brush, x: s.hover[0], y: s.hover[1], a: 0.55, seed: 0 } : null);
        if (ghost) {
          const [lx, ly] = [(ghost.x - tx) / k, (ghost.y - ty) / k], ok = inZone(tabOf(ghost.name), lx, ly), [sx, sy] = ok ? snap(ghost.name, lx, ly) : [lx, ly];
          g.save(); g.globalAlpha = ghost.a * (ok ? 1 : 0.5); g.translate(tx + sx * k, ty + sy * k); g.scale(ia * k * 1.06, ia * k * 1.06); draw(g, ghost.name, t, false, ghost.seed); g.restore();
        }
      },
    };
  }, []);

  const pick = (name) => S.current.api?.setBrush(name);
  const startCard = (e, name) => {
    if (e.button > 0 || S.current.lit !== null) return;
    const sx = e.clientX, sy = e.clientY, id = e.pointerId, touch = e.pointerType !== 'mouse';
    const portrait = !window.matchMedia('(min-width:760px) and (min-aspect-ratio:11/10)').matches;
    let dragging = false;
    const done = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    function mv(ev) {
      if (ev.pointerId !== id) return;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!dragging) {
        const far = Math.hypot(dx, dy) > (touch ? 10 : 5), ok = !touch || (portrait ? Math.abs(dy) > Math.abs(dx) : Math.abs(dx) > Math.abs(dy));
        if (far && ok) { dragging = true; S.current.api.begin(name, ev.clientX, ev.clientY); }
      } else S.current.api.drag(ev.clientX, ev.clientY);
    }
    function up(ev) {
      if (ev.pointerId !== id) return;
      done();
      if (dragging) { if (ev.type === 'pointercancel') S.current.api.cancel(); else S.current.api.end(ev.clientX, ev.clientY); } else if (ev.type === 'pointerup') pick(name);
    }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };

  const { count, lit, brush } = hud;
  const [tab, setTab] = useState('tree');
  tabRef.current = tab;
  const pct = Math.min(100, (count / NEED) * 100);
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas dh-canvas" style={{ touchAction: 'none', cursor: brush ? 'crosshair' : 'default' }} aria-label="Our living room. Drag decorations in, or pick one and click where it goes." />
      </div>
      <aside ref={panel} className={`dh-panel${lit ? ' is-off' : ''}`} aria-label="Decorations">
        <header className="dh-head">
          <div className="dh-title"><b>Decorate our home</b><small>{count >= NEED ? 'Cosy. Add more, or light it up.' : `${count} of ${NEED} to light it up`}</small></div>
          <div className="dh-tools">
            <button type="button" aria-label="Undo" title="Undo" disabled={!count} onClick={() => S.current.api?.undo()}>↶</button>
            <button type="button" aria-label="Clear all" title="Clear all" disabled={!count} onClick={() => S.current.api?.clear()}>✕</button>
          </div>
        </header>
        <div className="dh-bar"><i style={{ width: `${pct}%` }} /></div>
        <nav className="dh-tabs" role="tablist">
          {TABS.map(([k, ico, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); sfx.pick(); }}><span>{ico}</span>{label}</button>
          ))}
        </nav>
        <div className="dh-items" role="list">
          {ITEMS[tab].map((name) => (
            <button key={name} type="button" role="listitem" className={`dh-card${brush === name ? ' on' : ''}`} onPointerDown={(e) => startCard(e, name)} onClick={(e) => { if (e.detail === 0) pick(name); }} aria-pressed={brush === name} aria-label={name}>
              {icons[name] ? <img src={icons[name]} alt="" draggable={false} /> : <i />}
              <span>{name}</span>
            </button>
          ))}
        </div>
        {count >= NEED && !lit && <button type="button" className="dh-go" onClick={turnOn}>Turn the lights on ✨</button>}
      </aside>
      {lit && <button type="button" className="fx-btn dh-up" onClick={again}>decorate again</button>}
      {lit
        ? <EndNotes text={text} fallback="Home is wherever you are. Merry Christmas." sign={sign || 'me'} />
        : count === 0 && <div className="cn-note dh-note"><div className="cn-note-text">Our first home. Let’s make it ours.</div></div>}
    </div>
  );
}
