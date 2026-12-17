import { useRef, useState } from 'react';
import { ease, glow, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { MilestoneNote, LeaveNote } from './NoteBits';
import { box } from './people';

const GIFTS = [[150, 118], [214, 88], [108, 168]];
const PAPERS = [
  { name: 'Candy stripe', a: '#c9354c', b: '#fff1de', rib: '#e8b84a' },
  { name: 'Pine & stars', a: '#2f6b55', b: '#f2cf6b', rib: '#c9354c' },
  { name: 'Snowfall', a: '#3f6fb0', b: '#ffffff', rib: '#f2cf6b' },
  { name: 'Hearts', a: '#f6e6cf', b: '#d93b5a', rib: '#c9354c' },
];
const GX = 12, GY = 10;
const HINT = ['Rub the paper over the box.', 'Tap the sticky tape.', 'Ribbon: drag down, then across.', 'Read the tag. Tree next.'];

function paper(g, kind, x, y, w, h, u) {
  const p = PAPERS[kind];
  g.fillStyle = p.a; g.fillRect(x, y, w, h);
  g.fillStyle = p.b; g.strokeStyle = p.b;
  const step = 22 * u;
  if (kind === 0) { g.globalAlpha = 0.9; for (let i = -h; i < w + h; i += step * 1.2) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineTo(x + i + h + 8 * u, y); g.lineTo(x + i + 8 * u, y + h); g.fill(); } g.globalAlpha = 1; }
  if (kind === 1) for (let r = 0, yy = y; yy < y + h + step; yy += step, r++) for (let xx = x + (r % 2) * step * 0.7; xx < x + w + step; xx += step * 1.4) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, d = (k % 2 ? 2.6 : 6) * u; g.lineTo(xx + Math.cos(a) * d, yy + Math.sin(a) * d); } g.closePath(); g.fill(); }
  if (kind === 2) for (let r = 0, yy = y; yy < y + h + step; yy += step * 0.9, r++) for (let xx = x + (r % 2) * step * 0.6; xx < x + w + step; xx += step * 1.2) { g.lineWidth = 1.3 * u; for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; g.beginPath(); g.moveTo(xx - Math.cos(a) * 5 * u, yy - Math.sin(a) * 5 * u); g.lineTo(xx + Math.cos(a) * 5 * u, yy + Math.sin(a) * 5 * u); g.stroke(); } }
  if (kind === 3) for (let r = 0, yy = y; yy < y + h + step; yy += step, r++) for (let xx = x + (r % 2) * step * 0.6; xx < x + w + step; xx += step * 1.2) heart(g, xx, yy, 4.4 * u, p.b);
}

// A whole box: bare or papered, with ribbon progress and bow.
function drawBox(g, S, o, u, t) {
  const { cx, base, W, H, dx, dy } = o, x0 = cx - W / 2, y0 = base - H;
  const front = () => { g.beginPath(); g.rect(x0, y0, W, H); };
  const top = () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + W, y0); g.lineTo(x0 + W + dx, y0 + dy); g.lineTo(x0 + dx, y0 + dy); g.closePath(); };
  const side = () => { g.beginPath(); g.moveTo(x0 + W, y0); g.lineTo(x0 + W + dx, y0 + dy); g.lineTo(x0 + W + dx, base + dy); g.lineTo(x0 + W, base); g.closePath(); };
  oval(g, cx + dx / 2, base + 4 * u * o.k, (W / 2 + dx) * 1.05, 9 * u * o.k, 'rgba(20,8,2,.35)');
  const faces = [[front, 0], [top, 1], [side, -1]];
  faces.forEach(([path, sh]) => {
    g.save(); path(); g.clip();
    g.fillStyle = '#c9a06a'; g.fillRect(x0, y0 + dy, W + dx, H + Math.abs(dy));
    if (o.kind >= 0 && o.cells) {
      g.beginPath(); const cw = (W + dx) / GX, ch = (H - dy) / GY;
      o.cells.forEach((id) => { const cxn = id % GX, cyn = (id / GX) | 0; g.rect(x0 + cxn * cw - 0.5, y0 + dy + cyn * ch - 0.5, cw + 1, ch + 1); });
      g.clip(); paper(g, o.kind, x0, y0 + dy, W + dx, H - dy + 2, u * o.k);
    }
    if (sh) { g.fillStyle = sh > 0 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,30,.22)'; g.fillRect(x0, y0 + dy, W + dx, H - dy); }
    g.restore();
  });
  g.strokeStyle = 'rgba(40,20,8,.25)'; g.lineWidth = 1.2; [front, top, side].forEach((p) => { p(); g.stroke(); });
  // tape
  (o.tape || []).forEach((tp) => { g.save(); g.translate(tp[0], tp[1]); g.rotate(-0.1); g.fillStyle = 'rgba(255,255,240,.55)'; g.fillRect(-16 * u * o.k, -7 * u * o.k, 32 * u * o.k, 14 * u * o.k); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-16 * u * o.k, -7 * u * o.k, 32 * u * o.k, 3 * u * o.k); g.restore(); });
  // ribbon
  const rc = o.rib, bw = Math.max(12, W * 0.11);
  if (o.p1 > 0) {
    const full = base - (y0 + dy), reach = Math.min(1, o.p1) * full;
    g.save(); g.beginPath(); g.rect(0, y0 + dy, 4000, reach); g.clip();
    g.fillStyle = rc; g.beginPath(); g.moveTo(cx - bw / 2 + dx / 2, y0 + dy); g.lineTo(cx + bw / 2 + dx / 2, y0 + dy); g.lineTo(cx + bw / 2, y0); g.lineTo(cx + bw / 2, base); g.lineTo(cx - bw / 2, base); g.lineTo(cx - bw / 2, y0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cx - bw / 2, y0, bw * 0.3, H); g.restore();
  }
  if (o.p2 > 0) {
    const my = y0 + H * 0.5, r = Math.min(1, o.p2) * (W + dx);
    g.save(); g.beginPath(); g.rect(x0, 0, r, 4000); g.clip(); g.fillStyle = rc;
    g.fillRect(x0, my - bw / 2, W, bw); g.beginPath(); g.moveTo(x0 + W, my - bw / 2); g.lineTo(x0 + W + dx, my - bw / 2 + dy); g.lineTo(x0 + W + dx, my + bw / 2 + dy); g.lineTo(x0 + W, my + bw / 2); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x0, my - bw / 2, W, bw * 0.3); g.restore();
  }
  if (o.bow > 0) {
    const k = ease(o.bow) * (1 + Math.sin(o.bow * Math.PI) * 0.18), bx = cx + dx / 2, by = y0 + dy / 2, bs = Math.max(0.75, Math.min(1.25, W / 140)) * u * o.k;
    g.save(); g.translate(bx, by); g.scale(k * bs, k * bs);
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(d * 12, -34, d * 46, -30, d * 36, -2); g.bezierCurveTo(d * 36, 12, d * 14, 6, 0, 0); g.fillStyle = rc; g.fill(); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.4; g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(d * 20, 26); g.lineTo(d * 8, 28); g.closePath(); g.fillStyle = rc; g.fill(); });
    oval(g, 0, -2, 7, 7, rc); oval(g, -1.5, -4, 2.6, 2.6, 'rgba(255,255,255,.55)'); g.restore();
    if (o.tag) { const wob = Math.sin(t * 2) * 0.05; g.save(); g.translate(bx + 14 * u * o.k, by + 14 * u * o.k); g.rotate(0.25 + wob); g.strokeStyle = '#a88a52'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(6 * u, 22 * u); g.stroke(); box(g, 0, 22 * u, 30 * u * o.k, 38 * u * o.k, 4, '#fff3d6'); oval(g, 15 * u * o.k, 28 * u * o.k, 2, 2, '#a88a52'); heart(g, 15 * u * o.k, 46 * u * o.k, 6 * u * o.k, '#d93b5a'); g.restore(); }
  }
}

const fresh = () => ({ gi: 0, stage: 0, kind: 0, marks: new Set(), tape: [], p1: 0, p2: 0, bow: 0, bowAt: 0, pile: [], slide: null, fin: null, sparks: [], t: 0, held: false, last: null, tapeSpots: [], started: false });

export function GiftWrap({ text, sign, onWish }) {
  const [hud, setHud] = useState({ gi: 0, stage: 0, kind: 0, fin: false, started: false });
  const S = useRef(fresh());
  const sync = () => { const s = S.current; setHud({ gi: s.gi, stage: s.stage, kind: s.kind, fin: s.fin !== null, started: s.started }); };
  const again = () => { const { t } = S.current; S.current = { ...fresh(), t }; sync(); };
  const setKind = (k) => { S.current.kind = k; sfx.pick(); sync(); };
  const toTree = () => { const s = S.current; if (s.stage !== 3 || s.slide) return; s.slide = { at: s.t }; sfx.whoosh?.(); sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(1.5, Math.min(w / 390, h / 720));
    const cx = w * (w > h ? 0.56 : 0.5), tableY = h * 0.7;
    const treeX = w > h ? w * 0.2 : w * 0.2, treeBase = h * 0.5;
    const geom = (i, sc = 1) => { const [W, H] = GIFTS[i]; return { W: W * u * sc, H: H * u * sc, dx: 26 * u * sc, dy: -20 * u * sc }; };
    const cellsOf = (o) => {
      const { W, H, dx, dy } = o, x0 = cx - W / 2, y0 = tableY - H, cw = (W + dx) / GX, ch = (H - dy) / GY, out = [];
      for (let i = 0; i < GX * GY; i++) { const px = x0 + (i % GX + 0.5) * cw, py = y0 + dy + (((i / GX) | 0) + 0.5) * ch; const inFront = px >= x0 && px <= x0 + W && py >= y0 && py <= tableY, inSide = px > x0 + W && px <= x0 + W + dx && py >= y0 + dy + (px - x0 - W) * 0 && py <= tableY + dy, inTop = py >= y0 + dy && py <= y0 && px >= x0 + (y0 - py) * (dx / -dy) && px <= x0 + W + (y0 - py) * (dx / -dy); if (inFront || inSide || inTop) out.push(i); }
      return out;
    };
    const cur = () => { const s = S.current, o = geom(s.gi); o.cells = cellsOf(o); o.s = s; return o; };
    const markAt = (x, y) => {
      const s = S.current, o = cur(), { W, H, dx, dy } = o, x0 = cx - W / 2, y0 = tableY - H, cw = (W + dx) / GX, ch = (H - dy) / GY;
      o.cells.forEach((id) => { const px = x0 + (id % GX + 0.5) * cw, py = y0 + dy + (((id / GX) | 0) + 0.5) * ch; if (Math.hypot(px - x, py - y) < 36 * u && !s.marks.has(id)) s.marks.add(id); });
      if (s.marks.size >= o.cells.length * 0.82) { o.cells.forEach((id) => s.marks.add(id)); s.stage = 1; s.held = false; s.last = null; sfx.pop(); sync(); }
    };
    const tapeSpots = () => { const o = cur(), x0 = cx - o.W / 2, y0 = tableY - o.H; return [[x0 + o.W * 0.2 + o.dx / 2, y0 + o.dy / 2], [x0 + o.W * 0.8 + o.dx / 2, y0 + o.dy / 2]]; };
    const burst = (x, y) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; S.current.sparks.push({ x, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 - 40, at: S.current.t }); } };
    const ribbonMove = (x, y) => {
      const s = S.current, o = cur(), y0 = tableY - o.H, top = y0 + o.dy, x0 = cx - o.W / 2;
      if (s.p1 < 1) { if (Math.abs(x - cx) < 46 * u) { const v = (y - top) / (tableY - top); if (v > s.p1 - 0.05 && v > s.p1) s.p1 = Math.min(1, v); if (s.p1 >= 0.94) { s.p1 = 1; sfx.pipe(); } } }
      else if (s.p2 < 1) { if (Math.abs(y - (y0 + o.H * 0.5)) < 46 * u) { const v = (x - x0) / (o.W + o.dx); if (v > s.p2 - 0.05 && v > s.p2) s.p2 = Math.min(1, v); if (s.p2 >= 0.94) { s.p2 = 1; s.bowAt = s.t; s.stage = 3; sfx.chime(); burst(cx + o.dx / 2, y0 + o.dy / 2); sync(); } } }
    };
    return {
      down(x, y) {
        const s = S.current; if (s.fin !== null || s.slide) return; s.held = true; if (import.meta.env.DEV) window.__gw = S; s.last = [x, y]; s.started = true;
        if (s.stage === 0) markAt(x, y);
        if (s.stage === 1) tapeSpots().forEach(([tx, ty], i) => { if (!s.tape.includes(i) && Math.hypot(x - tx, y - ty) < 36 * u) { s.tape.push(i); sfx.thud(); if (s.tape.length >= 2) { s.stage = 2; sfx.pop(); sync(); } } });
        if (s.stage === 2) ribbonMove(x, y);
        sync();
      },
      move(x, y) {
        const s = S.current; if (!s.held) return;
        if (s.stage === 0) { const [lx, ly] = s.last || [x, y]; const n = Math.ceil(Math.hypot(x - lx, y - ly) / (14 * u)) || 1; for (let i = 1; i <= n; i++) markAt(lx + ((x - lx) * i) / n, ly + ((y - ly) * i) / n); s.last = [x, y]; }
        if (s.stage === 2) ribbonMove(x, y);
      },
      up() { S.current.held = false; S.current.last = null; },
      frame(t, dt) {
        const s = S.current; s.t = t;
        const lit = s.fin === null ? 0 : ease((t - s.fin) / 2);
        // room
        const wl = g.createLinearGradient(0, 0, 0, tableY); wl.addColorStop(0, '#f0d8b8'); wl.addColorStop(1, '#dcb48c'); g.fillStyle = wl; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(150,70,60,.07)'; for (let x = 0; x < w; x += 46 * u) for (let y = 0; y < h * 0.6; y += 46 * u) { g.beginPath(); g.moveTo(x, y + 23 * u); g.lineTo(x + 23 * u, y); g.lineTo(x + 46 * u, y + 23 * u); g.lineTo(x + 23 * u, y + 46 * u); g.closePath(); g.fill(); }
        const fl = g.createLinearGradient(0, h * 0.58, 0, h); fl.addColorStop(0, '#9a6240'); fl.addColorStop(1, '#5a3220'); g.fillStyle = fl; g.fillRect(0, h * 0.58, w, h * 0.42);
        g.strokeStyle = 'rgba(30,10,2,.28)'; g.lineWidth = 2; for (let y = h * 0.62; y < h; y += 34 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        box(g, 0, h * 0.575, w, 12 * u, 0, '#f6ead6');
        // tree
        const th = h * 0.4, tw = Math.min(w * 0.17, 110 * u);
        box(g, treeX - 7 * u, treeBase - 14 * u, 14 * u, 16 * u, 2, '#5a3322');
        for (let k = 3; k >= 0; k--) { const by = treeBase - 10 * u - k * th * 0.22, ay = by - th * 0.38, hw = tw * (1 - k * 0.2); g.beginPath(); g.moveTo(treeX, ay); g.lineTo(treeX + hw, by); g.quadraticCurveTo(treeX, by + 12 * u, treeX - hw, by); g.closePath(); const tg = g.createLinearGradient(treeX - hw, 0, treeX + hw, 0); tg.addColorStop(0, '#1b5139'); tg.addColorStop(0.5, '#2f7a52'); tg.addColorStop(1, '#17432f'); g.fillStyle = tg; g.fill(); }
        const sy = treeBase - th * 0.95; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, d = (k % 2 ? 5 : 12) * u; g.lineTo(treeX + Math.cos(a) * d, sy + Math.sin(a) * d); } g.closePath(); g.fillStyle = '#ffd95e'; g.fill();
        for (let i = 0; i < 14; i++) { const q = i / 13, yy = treeBase - th * 0.18 - q * th * 0.62, xx = treeX + Math.sin(i * 2.1) * tw * 0.4 * (1 - q * 0.8); const col = ['255,120,140', '255,210,110', '140,200,255'][i % 3]; glow(g, xx, yy, (10 + 14 * lit) * u, col, 0.2 + 0.5 * lit * (0.6 + 0.4 * Math.sin(t * 3 + i))); oval(g, xx, yy, 2.6 * u, 2.6 * u, `rgb(${col})`); }
        if (lit > 0) glow(g, treeX, treeBase - th * 0.5, th * 0.8, '255,200,120', 0.18 * lit);
        // table
        box(g, cx - 230 * u, tableY, 460 * u, 18 * u, 4, '#a9744a'); box(g, cx - 230 * u, tableY, 460 * u, 5 * u, 3, '#cf9a68'); box(g, cx - 210 * u, tableY + 18 * u, 14 * u, 140 * u, 2, '#7a4a2c'); box(g, cx + 196 * u, tableY + 18 * u, 14 * u, 140 * u, 2, '#7a4a2c');
        // paper roll + spool on the table
        box(g, cx - 220 * u, tableY - 26 * u, 64 * u, 26 * u, 13 * u, PAPERS[s.kind].a); oval(g, cx - 158 * u, tableY - 13 * u, 6 * u, 13 * u, '#f0e0c0');
        oval(g, cx + 190 * u, tableY - 10 * u, 16 * u, 10 * u, '#c9354c'); oval(g, cx + 190 * u, tableY - 16 * u, 16 * u, 10 * u, '#e04a62'); oval(g, cx + 190 * u, tableY - 16 * u, 5 * u, 3 * u, '#7a1d2b');
        // pile under the tree
        s.pile.forEach((p, i) => { const sc = 0.4, o = geom(p.i, sc); const bx = treeX - tw * 0.2 + i * (tw * 1.05), bs = treeBase + 18 * u; drawBox(g, s, { ...o, cx: bx, base: bs, k: sc, kind: p.kind, cells: Array.from({ length: GX * GY }, (_, q) => q), rib: PAPERS[p.kind].rib, p1: 1, p2: 1, bow: 1, tag: false }, u * 1, t); });
        // the gift in hand
        if (s.fin === null) {
          let o = geom(s.gi); o.cx = cx; o.base = tableY; o.k = 1; o.kind = s.stage === 0 && s.marks.size === 0 ? -1 : s.kind; o.cells = [...s.marks]; o.rib = PAPERS[s.kind].rib; o.p1 = s.p1; o.p2 = s.p2; o.bow = s.bowAt ? Math.min(1, (t - s.bowAt) / 0.5) : 0; o.tag = s.stage === 3; o.tape = s.tape.map((i) => tapeSpots()[i]);
          if (s.slide) { const q = ease((t - s.slide.at) / 0.9), tx = treeX - tw * 0.2 + s.pile.length * (tw * 1.05), ty = treeBase + 18 * u; const sc = 1 - 0.6 * q; o = { ...o, k: sc, ...geom(s.gi, sc), cx: cx + (tx - cx) * q, base: tableY + (ty - tableY) * q - Math.sin(q * Math.PI) * 70 * u, tag: false }; if (q >= 1) { s.pile.push({ i: s.gi, kind: s.kind }); s.slide = null; s.gi += 1; s.stage = 0; s.marks = new Set(); s.tape = []; s.p1 = s.p2 = 0; s.bow = 0; s.bowAt = 0; s.kind = (s.kind + 1) % 4; if (s.gi >= 3) { s.fin = t; sfx.jingle(); } sync(); } }
          if (s.gi < 3) {
            drawBox(g, s, o, u, t);
            if (s.stage === 1) tapeSpots().forEach(([tx, ty], i) => { if (s.tape.includes(i)) return; const p = 0.5 + 0.5 * Math.sin(t * 5); g.save(); g.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * p})`; g.lineWidth = 2.5; g.setLineDash([5, 5]); g.beginPath(); g.arc(tx, ty, (18 + 4 * p) * u, 0, 7); g.stroke(); g.restore(); });
          }
        } else {
          // finale: the pile glows, us sitting by it
          for (let i = 0; i < 12; i++) { const q = (t * 0.2 + i / 12) % 1; g.save(); g.globalAlpha = (1 - q) * lit; heart(g, treeX + Math.sin(i * 2.3 + t) * 90 * u, treeBase - 60 * u - q * 220 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#e0405c'); g.restore(); }
        }
        s.sparks = s.sparks.filter((p) => { const age = t - p.at; if (age > 0.6) return false; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; oval(g, p.x, p.y, 3 * u * (1 - age / 0.6), 3 * u * (1 - age / 0.6), '#ffe9a8'); return true; });
        if (lit > 0) { g.fillStyle = `rgba(20,8,40,${0.3 * lit})`; g.fillRect(0, 0, w, h); glow(g, treeX, treeBase - th * 0.5, th * 0.8, '255,200,120', 0.3 * lit); }
      },
    };
  }, []);

  const { gi, stage, kind, fin, started } = hud;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Wrap the gifts. Rub paper on, tape, ribbon, then a tag." />
      </div>
      {!fin && <div className="gw-hint">{`Gift ${Math.min(3, gi + 1)} of 3 · ${HINT[stage]}`}</div>}
      {!fin && stage === 0 && (
        <div className="gw-bar" role="radiogroup" aria-label="Wrapping paper">
          {PAPERS.map((p, i) => (
            <button key={p.name} type="button" role="radio" aria-checked={kind === i} aria-label={p.name} className={kind === i ? 'on' : ''} onClick={() => setKind(i)} style={{ background: `linear-gradient(135deg,${p.a} 55%,${p.b} 55%)` }} />
          ))}
        </div>
      )}
      {!fin && stage === 3 && <><MilestoneNote text={text} at={gi} label="the tag says" /><button type="button" className="fx-btn" onClick={toTree}>put it under the tree</button></>}
      {fin && <><button type="button" className="fx-btn top-btn" onClick={again}>wrap again</button><LeaveNote onWish={onWish} game="wrapping gifts" /><EndNotes text={text} fallback="Three little gifts. The best one is you." sign={sign || 'me'} /></>}
      {!fin && !started && <div className="cn-hint" style={{ display: 'none' }} />}
    </div>
  );
}
