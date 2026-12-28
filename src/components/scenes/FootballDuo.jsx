import { useEffect, useRef, useState } from 'react';
import { rng } from './common';
import { useCanvasScene } from './useCanvasScene';
import { openRoom } from '../../lib/room';

// Two-player football: top-down, painterly night stadium. Solo vs a bot, or two phones online.
const TAU = Math.PI * 2;
const SCRIPT = "'Dancing Script', 'Caveat', 'Brush Script MT', cursive";
const W = 100, H = 160, GOALW = 36, PR = 7.5, BR = 4.2, WIN = 5;
const KITS = [
  { n: 'Anjali', kit: '#e0709a', trim: '#ffd1e0', hair: '#1f1416', skin: '#e9bf9a', long: true },
  { n: 'Satwik', kit: '#2f56b8', trim: '#cfe0ff', hair: '#1a1210', skin: '#d9a47a', long: false },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let AC = null;
function tone(freqs, dur = 0.4, gain = 0.05, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.08; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
const kickSfx = () => tone([180, 90], 0.12, 0.09, 'triangle');
const goalSfx = () => tone([523, 659, 784, 1047, 1319], 0.7, 0.05);
const whistle = () => tone([1500, 1800, 1500], 0.25, 0.04, 'square');
function glowDot(ctx, x, y, r, c, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.4); c.bezierCurveTo(x - s * 1.15, y - s * 0.3, x - s * 0.6, y - s * 1.05, x, y - s * 0.42); c.bezierCurveTo(x + s * 0.6, y - s * 1.05, x + s * 1.15, y - s * 0.3, x, y + s * 0.4); c.closePath(); }

const fresh = (st, role = 'solo', ch = 0) => ({ st, role, ch, sc: [0, 0], ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 }, me: { x: W / 2, y: H * 0.78, tx: W / 2, ty: H * 0.78, vx: 0, vy: 0 }, opp: { x: W / 2, y: H * 0.22, vx: 0, vy: 0, ch: 1 - ch }, goalT: 0, last: -1, lastS: 0, sentS: 0, fx: [], over: 0, kickoff: 0, shake: 0 });

export function FootballDuo() {
  const [ch, setCh] = useState(0);
  const [mode, setMode] = useState('solo');
  const [peerOn, setPeerOn] = useState(false);
  const [hud, setHud] = useState({ st: 'ready', mine: 0, theirs: 0, last: -1, myCh: 0, oppCh: 1, role: 'solo' });
  const G = useRef(fresh('ready'));
  const net = useRef({ id: Math.random().toString(36).slice(2, 8), room: null, online: false });
  const peer = useRef({ id: null, ch: 1, x: W / 2, y: H * 0.22, seen: -99 });
  const inbox = useRef([]);
  const chRef = useRef(0); chRef.current = ch;
  const sync = () => {
    const g = G.current, mi = g.role === 'guest' ? 1 : 0;
    setHud({ st: g.st, mine: g.sc[mi], theirs: g.sc[1 - mi], last: g.last === -1 ? -1 : g.last === mi ? 1 : 0, myCh: g.ch, oppCh: g.opp.ch, role: g.role });
  };
  const begin = () => {
    const online = mode === 'online';
    G.current = fresh('play', online ? 'host' : 'solo', chRef.current);
    if (online && peer.current.seen > -50) G.current.opp.ch = peer.current.ch === chRef.current ? 1 - chRef.current : peer.current.ch;
    G.current.kickoff = 1; whistle(); sync();
    if (online) net.current.room?.send({ k: 'go', id: net.current.id });
  };
  const choose = (i) => { setCh(i); G.current.ch = i; if (G.current.st === 'ready') G.current.opp.ch = 1 - i; sync(); tone([523 + i * 90], 0.2, 0.04); };

  useEffect(() => {
    const nt = net.current; nt.online = mode === 'online';
    if (mode !== 'online') return undefined;
    nt.room = openRoom('football-duo', (m) => {
      if (!m || m.id === nt.id) return;
      const now = performance.now() / 1000, P = peer.current;
      if (m.k === 'p') { P.id = m.id; P.ch = m.ch; P.x = m.x; P.y = m.y; P.seen = now; }
      else inbox.current.push(m);
    });
    const iv = setInterval(() => setPeerOn(performance.now() / 1000 - peer.current.seen < 3), 500);
    return () => { clearInterval(iv); nt.room?.close(); nt.room = null; nt.online = false; setPeerOn(false); };
  }, [mode]);
  if (import.meta.env.DEV) window.__fb = G;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    const r = rng(33);
    const sc = Math.min((w - 28) / W, (h - 120) / H), ox = (w - W * sc) / 2, oy = (h - H * sc) / 2 + 26;
    const layer = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); return [cv, c]; };
    const [bgCv, bc] = layer();
    // night stadium backdrop
    const bg = bc.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1b1440'); bg.addColorStop(1, '#0c0a22'); bc.fillStyle = bg; bc.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { bc.fillStyle = `rgba(255,${200 + (r() * 55) | 0},${150 + (r() * 90) | 0},${0.1 + r() * 0.35})`; bc.beginPath(); bc.arc(r() * w, r() * h, 1 + r() * 3.5, 0, TAU); bc.fill(); }
    [[0, 0], [w, 0], [0, h], [w, h]].forEach(([x, y]) => glowDot(bc, x, y, Math.max(w, h) * 0.55, '255,236,190', 0.32));
    // grass
    const gx = ox - 10, gy = oy - 10, gw = W * sc + 20, gh = H * sc + 20;
    bc.save(); bc.beginPath(); bc.roundRect(gx, gy, gw, gh, 16); bc.clip();
    const gg = bc.createLinearGradient(0, gy, 0, gy + gh); gg.addColorStop(0, '#2f7d4a'); gg.addColorStop(0.5, '#38924f'); gg.addColorStop(1, '#2f7d4a'); bc.fillStyle = gg; bc.fillRect(gx, gy, gw, gh);
    const bands = 12; for (let i = 0; i < bands; i += 2) { bc.fillStyle = 'rgba(0,0,0,.09)'; bc.fillRect(gx, gy + (gh / bands) * i, gw, gh / bands); }
    for (let i = 0; i < 1800; i++) { bc.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,30,0,.1)'; bc.fillRect(gx + r() * gw, gy + r() * gh, 1.4, 3); }
    glowDot(bc, w / 2, h / 2, Math.max(w, h) * 0.55, '255,255,210', 0.16);
    bc.restore();
    // lines
    bc.strokeStyle = 'rgba(255,255,255,.85)'; bc.lineWidth = Math.max(2, sc * 0.5); bc.shadowColor = 'rgba(255,255,255,.5)'; bc.shadowBlur = 6;
    bc.strokeRect(ox, oy, W * sc, H * sc);
    bc.beginPath(); bc.moveTo(ox, oy + (H * sc) / 2); bc.lineTo(ox + W * sc, oy + (H * sc) / 2); bc.stroke();
    bc.beginPath(); bc.arc(ox + (W * sc) / 2, oy + (H * sc) / 2, 14 * sc, 0, TAU); bc.stroke();
    bc.fillStyle = 'rgba(255,255,255,.9)'; bc.beginPath(); bc.arc(ox + (W * sc) / 2, oy + (H * sc) / 2, sc * 1, 0, TAU); bc.fill();
    [0, 1].forEach((k) => { const y0 = k ? oy + H * sc : oy, dir = k ? -1 : 1; bc.strokeRect(ox + ((W - 56) / 2) * sc, k ? y0 - 26 * sc : y0, 56 * sc, 26 * sc); bc.strokeRect(ox + ((W - 30) / 2) * sc, k ? y0 - 10 * sc : y0, 30 * sc, 10 * sc); bc.beginPath(); bc.arc(ox + (W * sc) / 2, y0 + dir * 17 * sc, 1.2 * sc, 0, TAU); bc.fill(); });
    bc.shadowBlur = 0;
    // goals (nets)
    [0, 1].forEach((k) => { const gxs = ox + ((W - GOALW) / 2) * sc, depth = 9 * sc, y0 = k ? oy + H * sc : oy - depth, yy = k ? oy + H * sc : oy - depth; bc.fillStyle = 'rgba(255,255,255,.1)'; bc.fillRect(gxs, yy, GOALW * sc, depth); bc.strokeStyle = 'rgba(255,255,255,.3)'; bc.lineWidth = 1; for (let i = 0; i <= 12; i++) { bc.beginPath(); bc.moveTo(gxs + (i * GOALW * sc) / 12, yy); bc.lineTo(gxs + (i * GOALW * sc) / 12, yy + depth); bc.stroke(); } for (let i = 0; i <= 4; i++) { bc.beginPath(); bc.moveTo(gxs, yy + (i * depth) / 4); bc.lineTo(gxs + GOALW * sc, yy + (i * depth) / 4); bc.stroke(); } bc.strokeStyle = '#fff'; bc.lineWidth = Math.max(3, sc * 0.9); bc.shadowColor = 'rgba(255,255,255,.8)'; bc.shadowBlur = 10; bc.strokeRect(gxs, yy, GOALW * sc, depth); bc.shadowBlur = 0; void y0; });
    const [grainCv, gc] = layer();
    for (let i = 0; i < 4500; i++) { gc.fillStyle = `rgba(255,255,255,${r() * 0.05})`; gc.fillRect(r() * w, r() * h, 1.2, 1.2); gc.fillStyle = `rgba(0,0,0,${r() * 0.08})`; gc.fillRect(r() * w, r() * h, 1.2, 1.2); }
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.75); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.5)');

    let flip = false;
    const sx = (x) => ox + (flip ? W - x : x) * sc, sy = (y) => oy + (flip ? H - y : y) * sc;
    const toW = (px, py) => { const x = (px - ox) / sc, y = (py - oy) / sc; return flip ? [W - x, H - y] : [x, y]; };
    const burst = (g, x, y, n, col) => { for (let i = 0; i < n; i++) g.fx.push({ x, y, vx: (r() - 0.5) * 240, vy: -60 - r() * 220, age: 0, life: 1 + r() * 1.2, s: 5 + r() * 8, col, rot: r() * TAU, heart: r() < 0.5 }); };

    const drawPlayer = (px, py, K, back, t, vx, vy, name) => {
      const rr = PR * sc, run = Math.min(1, Math.hypot(vx, vy) / 60), sw = Math.sin(t * 16) * rr * 0.28 * run;
      ctx.save(); ctx.translate(px, py);
      ctx.fillStyle = 'rgba(0,0,0,.33)'; ctx.beginPath(); ctx.ellipse(0, rr * 0.35, rr * 0.95, rr * 0.36, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1d1730'; [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(s * rr * 0.28, rr * 0.18 + s * sw, rr * 0.2, rr * 0.34, 0, 0, TAU); ctx.fill(); });
      const bg2 = ctx.createLinearGradient(0, -rr * 1.2, 0, 0); bg2.addColorStop(0, K.trim); bg2.addColorStop(0.25, K.kit); bg2.addColorStop(1, K.kit);
      ctx.fillStyle = bg2; ctx.beginPath(); ctx.roundRect(-rr * 0.62, -rr * 1.05, rr * 1.24, rr * 1.2, rr * 0.38); ctx.fill();
      ctx.fillStyle = K.skin; [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(s * rr * 0.7, -rr * 0.6 - s * sw * 0.5, rr * 0.16, rr * 0.3, s * 0.2, 0, TAU); ctx.fill(); });
      ctx.fillStyle = K.skin; ctx.beginPath(); ctx.arc(0, -rr * 1.38, rr * 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = K.hair;
      if (back) { ctx.beginPath(); ctx.arc(0, -rr * 1.4, rr * 0.53, 0, TAU); ctx.fill(); if (K.long) { ctx.beginPath(); ctx.roundRect(-rr * 0.5, -rr * 1.5, rr, rr * 0.9, rr * 0.35); ctx.fill(); } }
      else { ctx.beginPath(); ctx.arc(0, -rr * 1.46, rr * 0.53, Math.PI, 0); ctx.fill(); if (K.long) { [-1, 1].forEach((s) => { ctx.beginPath(); ctx.roundRect(s * rr * 0.5 - rr * 0.1, -rr * 1.45, rr * 0.2, rr * 0.8, rr * 0.1); ctx.fill(); }); } ctx.fillStyle = '#2a1a14'; [-1, 1].forEach((s) => { ctx.beginPath(); ctx.arc(s * rr * 0.18, -rr * 1.34, rr * 0.055, 0, TAU); ctx.fill(); }); ctx.strokeStyle = '#a0504a'; ctx.lineWidth = Math.max(1, rr * 0.05); ctx.beginPath(); ctx.arc(0, -rr * 1.25, rr * 0.12, 0.2, Math.PI - 0.2); ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; ctx.font = `700 ${rr * 0.5}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.fillText(K.n === 'Anjali' ? '♥' : '10', 0, -rr * 0.36); ctx.globalAlpha = 1;
      ctx.restore();
      ctx.save(); ctx.font = `600 ${Math.max(12, rr * 0.5)}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4dc'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 5; ctx.fillText(name, px, py + rr * 0.95); ctx.restore();
    };
    const drawBall = (x, y, t, spd, ang) => {
      const br = BR * sc;
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + br * 0.2, y + br * 0.75, br * 0.95, br * 0.42, 0, 0, TAU); ctx.fill(); ctx.restore();
      if (spd > 60) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, y, br * 3.2, '255,240,200', Math.min(0.5, spd / 400)); ctx.restore(); }
      ctx.save(); ctx.translate(x, y - br * 0.35); ctx.rotate(ang);
      const bgx = ctx.createRadialGradient(-br * 0.35, -br * 0.4, br * 0.1, 0, 0, br); bgx.addColorStop(0, '#fff'); bgx.addColorStop(1, '#c9c4d8'); ctx.fillStyle = bgx; ctx.beginPath(); ctx.arc(0, 0, br, 0, TAU); ctx.fill();
      ctx.fillStyle = '#26203a'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * br * 0.38, Math.sin(a) * br * 0.38); } ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - Math.PI / 2; ctx.beginPath(); ctx.arc(Math.cos(a) * br * 0.9, Math.sin(a) * br * 0.9, br * 0.22, 0, TAU); ctx.fill(); }
      ctx.restore();
    };

    const collide = (p, b, g) => {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 0.001, md = PR * 0.7 + BR;
      if (d >= md) return;
      const nx = dx / d, ny = dy / d; b.x = p.x + nx * md; b.y = p.y + ny * md;
      const rv = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny;
      if (rv < 0) { b.vx -= 1.85 * rv * nx; b.vy -= 1.85 * rv * ny; }
      const sp = Math.hypot(b.vx, b.vy); if (sp < 120) { b.vx += nx * (120 - sp); b.vy += ny * (120 - sp); }
      const edge = Math.min(b.x, W - b.x, b.y, H - b.y); if (edge < 12) { const cx2 = W / 2 - b.x, cy2 = H / 2 - b.y, cl = Math.hypot(cx2, cy2) || 1; b.vx += (cx2 / cl) * 70; b.vy += (cy2 / cl) * 70; }
      const s2 = Math.hypot(b.vx, b.vy); if (s2 > 340) { b.vx *= 340 / s2; b.vy *= 340 / s2; }
      kickSfx(); g.shake = 0.08;
    };
    const stepBall = (g, dt) => {
      const b = g.ball; b.x += b.vx * dt; b.y += b.vy * dt; const f = 0.5 ** dt; b.vx *= f; b.vy *= f;
      if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx) * 0.85; } if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx) * 0.85; }
      const inGoal = Math.abs(b.x - W / 2) < GOALW / 2 - 1;
      if (b.y < BR) { if (inGoal) return 0; b.y = BR; b.vy = Math.abs(b.vy) * 0.85; }
      if (b.y > H - BR) { if (inGoal) return 1; b.y = H - BR; b.vy = -Math.abs(b.vy) * 0.85; }
      return -1;
    };
    let animT = 0, ballAng = 0, touch = false, dragging = false, anchor = null;
    return {
      frame(t, dtRaw) {
        const dt = Math.min(dtRaw, 0.04); animT = t; let g = G.current; const nt = net.current, P = peer.current, now = performance.now() / 1000;
        for (const m of inbox.current.splice(0)) {
          if (m.k === 'go') { if (g.st === 'play' && g.role === 'host' && nt.id < m.id) continue; G.current = fresh('play', 'guest', g.ch); g = G.current; g.opp.ch = P.ch === g.ch ? 1 - g.ch : P.ch; g.me.y = H * 0.22; g.me.ty = g.me.y; g.opp.y = H * 0.78; g.lastS = now; whistle(); sync(); }
          else if (m.k === 's') {
            if (g.st === 'ready') { G.current = fresh('play', 'guest', g.ch); g = G.current; g.me.y = H * 0.22; g.me.ty = g.me.y; g.opp.y = H * 0.78; g.opp.ch = P.ch === g.ch ? 1 - g.ch : P.ch; sync(); }
            if (g.role === 'guest') {
              g.lastS = now; g.ball.x = m.b[0]; g.ball.y = m.b[1]; g.ball.vx = m.b[2]; g.ball.vy = m.b[3];
              if (m.st !== g.st || m.sc[0] !== g.sc[0] || m.sc[1] !== g.sc[1]) { const was = g.st; g.st = m.st; g.sc = m.sc; g.last = m.lt; if (m.st === 'goal' && was !== 'goal') { goalSfx(); burst(g, w / 2, h / 2, 40, '#ff9ab5'); } if (m.st === 'over' && was !== 'over') { g.over = t; goalSfx(); } sync(); }
            }
          }
        }
        flip = g.role === 'guest';
        // my player
        const me = g.me, ox0 = me.x, oy0 = me.y;
        const dx = me.tx - me.x, dy = me.ty - me.y, dd = Math.hypot(dx, dy), step = Math.min(dd * Math.min(1, dt * 16), 300 * dt); if (dd > 0.01) { me.x += (dx / dd) * step; me.y += (dy / dd) * step; }
        me.x = clamp(me.x, PR, W - PR); me.y = clamp(me.y, PR, H - PR); me.vx = (me.x - ox0) / dt; me.vy = (me.y - oy0) / dt;
        // opponent
        const op = g.opp; const px0 = op.x, py0 = op.y;
        if (g.role === 'solo') {
          const b = g.ball; let tx, ty;
          if (g.st === 'play' && !g.kickoff) {
            if (b.y < H * 0.56) { const gx = W / 2, gy = H, ux = gx - b.x, uy = gy - b.y, ul = Math.hypot(ux, uy) || 1; tx = b.x - (ux / ul) * (PR + BR) * 0.9; ty = b.y - (uy / ul) * (PR + BR) * 0.9; }
            else { tx = W / 2 + (b.x - W / 2) * 0.35; ty = H * 0.2; }
          } else { tx = W / 2; ty = H * 0.22; }
          const ddx = tx - op.x, ddy = ty - op.y, dl = Math.hypot(ddx, ddy), st2 = Math.min(dl, 78 * dt); if (dl > 0.01) { op.x += (ddx / dl) * st2; op.y += (ddy / dl) * st2; }
        } else { op.x += (P.x - op.x) * Math.min(1, dt * 14); op.y += (P.y - op.y) * Math.min(1, dt * 14); }
        op.x = clamp(op.x, PR, W - PR); op.y = clamp(op.y, PR, H - PR); op.vx = (op.x - px0) / dt; op.vy = (op.y - py0) / dt;
        if (g.kickoff && (Math.abs(me.vx) + Math.abs(me.vy) > 8 || g.role === 'solo')) { g.kickoff -= dt; if (g.kickoff <= 0) g.kickoff = 0; }
        // host physics
        if (g.role !== 'guest') {
          if (g.st === 'play') {
            collide(me, g.ball, g); collide(op, g.ball, g);
            const gl = stepBall(g, dt);
            const bb = g.ball; if (!g.anc || Math.hypot(bb.x - g.anc.x, bb.y - g.anc.y) > 5) g.anc = { x: bb.x, y: bb.y, t };
            else if (!g.kickoff && t - g.anc.t > 1.6) { if (Math.min(bb.x, W - bb.x, bb.y, H - bb.y) < 16) { bb.x = W / 2 + (r() - 0.5) * 30; bb.y = H / 2 + (r() - 0.5) * 30; bb.vx = 0; bb.vy = 0; } else { bb.vx += (r() - 0.5) * 120; bb.vy += (r() - 0.5) * 120; } burst(g, sx(bb.x), sy(bb.y), 12, '#ffe6a8'); g.anc = null; }
            if (gl >= 0) { const who = gl; g.sc[who] += 1; g.last = who; g.goalT = t; g.st = (g.sc[0] >= WIN || g.sc[1] >= WIN) ? 'over' : 'goal'; goalSfx(); burst(g, w / 2, h / 2, 40, '#ff9ab5'); g.shake = 0.3; if (g.st === 'over') g.over = t; sync(); }
          } else if (g.st === 'goal' && t - g.goalT > 1.7) {
            g.st = 'play'; g.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 }; me.x = W / 2; me.y = H * 0.78; me.tx = me.x; me.ty = me.y; if (g.role === 'solo') { op.x = W / 2; op.y = H * 0.22; } g.kickoff = 1; whistle(); sync();
          }
          if (nt.online) { const peerGone = now - P.seen > 3; if (!peerGone && t - g.sentS > 0.033) { g.sentS = t; nt.room?.send({ k: 's', id: nt.id, st: g.st, sc: g.sc, lt: g.last, b: [+g.ball.x.toFixed(2), +g.ball.y.toFixed(2), +g.ball.vx.toFixed(1), +g.ball.vy.toFixed(1)] }); } }
        } else {
          // guest: predict ball between updates, local kick feel
          if (g.st === 'play') { g.ball.x += g.ball.vx * dt; g.ball.y += g.ball.vy * dt; const f = 0.5 ** dt; g.ball.vx *= f; g.ball.vy *= f; g.ball.x = clamp(g.ball.x, BR, W - BR); }
          if (now - g.lastS > 3) { g.role = 'host'; g.me.y = H * 0.78; g.me.ty = g.me.y; }
        }
        // goal pause position reset on guest handled by host; send my pos
        if (nt.online && t - (nt.sentP || 0) > 0.033) { nt.sentP = t; nt.room?.send({ k: 'p', id: nt.id, ch: g.ch, x: +me.x.toFixed(2), y: +me.y.toFixed(2) }); }
        // when guest, peer positions arrive in host coords; convert for opp (host at bottom there): in guest local coords flip applies at draw, keep world coords
        ballAng += (g.ball.vx + g.ball.vy) * dt * 0.05;

        // ---- draw
        ctx.save(); if (g.shake > 0) { g.shake -= dt; ctx.translate((r() - 0.5) * 8 * g.shake * 4, (r() - 0.5) * 8 * g.shake * 4); }
        ctx.drawImage(bgCv, 0, 0, w, h);
        const meKit = KITS[g.ch] || KITS[0], opKit = KITS[g.opp.ch] || KITS[1];
        const meS = [sx(me.x), sy(me.y)], opS = [sx(op.x), sy(op.y)], bS = [sx(g.ball.x), sy(g.ball.y)];
        const flipSign = flip ? -1 : 1;
        // in guest view my player is at top of world but drawn at bottom of screen: world flip handles it
        const ents = [{ y: opS[1], f: () => drawPlayer(opS[0], opS[1], opKit, false, animT, op.vx * flipSign, op.vy * flipSign, KITS[g.opp.ch]?.n || '') }, { y: meS[1], f: () => drawPlayer(meS[0], meS[1], meKit, true, animT, me.vx * flipSign, me.vy * flipSign, 'you') }, { y: bS[1], f: () => drawBall(bS[0], bS[1], animT, Math.hypot(g.ball.vx, g.ball.vy), ballAng) }];
        ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());
        for (let j = g.fx.length - 1; j >= 0; j--) { const p = g.fx[j]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.rot += dt * 4; if (p.age > p.life) { g.fx.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.heart ? p.col : ['#ffd27a', '#8fd0ff', '#ff9ab5', '#fff'][j % 4]; ctx.shadowColor = p.col; ctx.shadowBlur = 8; if (p.heart) { heartPath(ctx, 0, 0, p.s * 0.7); ctx.fill(); } else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
        if (g.st === 'goal' || g.st === 'over') {
          const q = t - (g.st === 'goal' ? g.goalT : g.over || t), a = clamp(q * 4, 0, 1), mine = (g.last === 0) === (g.role !== 'guest');
          ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${Math.min(w * 0.2, 90)}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(20,6,30,.9)'; ctx.shadowBlur = 18; ctx.fillStyle = mine ? '#ffe6a8' : '#ffc0d0'; ctx.fillText(g.st === 'over' ? (mine ? 'You win!' : 'You lose!') : 'GOAL!', w / 2, h * 0.47 + Math.sin(q * 3) * 4); ctx.restore();
        }
        if (g.kickoff && g.st === 'play') { ctx.save(); ctx.globalAlpha = 0.75; ctx.font = `600 ${Math.max(16, w * 0.045)}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4dc'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8; ctx.fillText('drag anywhere to move', w / 2, oy + H * sc * 0.62); ctx.restore(); }
        ctx.restore();
        ctx.drawImage(grainCv, 0, 0, w, h); ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
      },
      down(x, y) { const m = G.current.me; touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0; dragging = true; const [wx, wy] = toW(x, y); anchor = { wx, wy, mx: m.x, my: m.y }; if (!touch) { m.tx = clamp(wx, PR, W - PR); m.ty = clamp(wy, PR, H - PR); } },
      move(x, y) { const m = G.current.me, [wx, wy] = toW(x, y); if (touch) { if (!dragging || !anchor) return; m.tx = clamp(anchor.mx + (wx - anchor.wx) * 1.6, PR, W - PR); m.ty = clamp(anchor.my + (wy - anchor.wy) * 1.6, PR, H - PR); } else { m.tx = clamp(wx, PR, W - PR); m.ty = clamp(wy, PR, H - PR); } },
      up() { dragging = false; anchor = null; },
    };
  }, []);

  const over = hud.st === 'over';
  const myK = KITS[hud.myCh] || KITS[0], opK = KITS[hud.oppCh] || KITS[1];
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#0c0a22' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Football. Drag to move your player and hit the ball into the goal." />
      </div>
      {hud.st !== 'ready' && <div className="fb-score" role="status"><span style={{ color: myK.trim }}>{myK.n === 'Anjali' ? 'You' : 'You'}</span><b>{hud.mine}</b><i>–</i><b>{hud.theirs}</b><span style={{ color: opK.trim }}>{mode === 'online' ? opK.n : `${opK.n} (bot)`}</span></div>}
      {hud.st === 'ready' && (
        <div className="sd-intro fb-intro">
          <h3>Football</h3>
          <div className="sd-pick fb-pick" role="radiogroup" aria-label="Choose your player">
            {KITS.map((k, i) => <button type="button" key={k.n} role="radio" aria-checked={ch === i} className={`sd-ch${ch === i ? ' on' : ''}`} onClick={() => choose(i)}><span>{i ? '⚽' : '🌸'}</span><b>{k.n}</b></button>)}
          </div>
          <div className="sd-mode fb-mode"><button type="button" className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>Vs bot</button><button type="button" className={mode === 'online' ? 'on' : ''} onClick={() => setMode('online')}>Two phones</button>{mode === 'online' && <i>{peerOn ? 'partner is here ♥' : 'waiting for partner… open this on their phone'}</i>}</div>
          <p>First to {WIN} goals. Drag to move. Hit the ball into their goal.</p>
          <button type="button" className="fx-btn sd-go sd-in" onClick={begin}>Kick off</button>
        </div>
      )}
      {over && <button type="button" className="fx-btn sd-go" onClick={begin}>Rematch</button>}
    </div>
  );
}
