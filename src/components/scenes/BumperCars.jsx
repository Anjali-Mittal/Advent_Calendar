import { useEffect, useRef, useState } from 'react';
import { useCanvasScene } from './useCanvasScene';
import { openRoom } from '../../lib/room';

// Bumper cars: shove the other car off the shrinking arena. Vs bot, or two phones online (host runs physics).
const TAU = Math.PI * 2;
const W = 100, H = 160, CX = 50, CY = 80, CARR = 6.6, R0 = 47, RMIN = 31, WIN = 3;
const KITS = [
  { n: 'Anjali', kit: '#ff6fa3', dark: '#b8346a', hair: '#1f1416', skin: '#e9bf9a', long: true },
  { n: 'Satwik', kit: '#4f8bff', dark: '#2756b8', hair: '#1a1210', skin: '#d9a47a', long: false },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let AC = null;
function tone(freqs, dur = 0.3, gain = 0.05, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.08; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
const bonk = (v) => tone([140 + Math.min(120, v), 80], 0.14, 0.1, 'triangle');
const whoosh = () => tone([300, 600], 0.12, 0.04, 'sawtooth');
const roundSfx = () => tone([523, 659, 784, 1047], 0.5, 0.05);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, fall: 0, ang: 0, dashT: -9 });
const fresh = (st, role = 'solo', ch = 0) => ({ st, role, ch, oppCh: 1 - ch, sc: [0, 0], last: -1, R: R0, rt: 0, cars: [mk(CX, CY + 22), mk(CX, CY - 22)], in: [{ ax: 0, ay: 0 }, { ax: 0, ay: 0 }], dashSeen: 0, goalT: 0, over: 0, lastS: 0, sentS: 0, fx: [], shake: 0, tip: 1, cd: 2.6 });

export function BumperCars() {
  const [ch, setCh] = useState(0);
  const [mode, setMode] = useState('solo');
  const [peerOn, setPeerOn] = useState(false);
  const [hud, setHud] = useState({ st: 'ready', mine: 0, theirs: 0, myCh: 0, oppCh: 1 });
  const G = useRef(fresh('ready'));
  const net = useRef({ id: Math.random().toString(36).slice(2, 8), room: null, online: false });
  const peer = useRef({ id: null, ch: 1, ax: 0, ay: 0, dash: 0, seen: -99 });
  const inbox = useRef([]);
  const chRef = useRef(0); chRef.current = ch;
  const sync = () => { const g = G.current, mi = g.role === 'guest' ? 1 : 0; setHud({ st: g.st, mine: g.sc[mi], theirs: g.sc[1 - mi], myCh: g.ch, oppCh: g.oppCh }); };
  const begin = () => {
    const online = mode === 'online'; if (online && !peerOn) return;
    G.current = fresh('play', online ? 'host' : 'solo', chRef.current);
    if (online) G.current.oppCh = peer.current.ch === chRef.current ? 1 - chRef.current : peer.current.ch;
    tone([660, 880], 0.15, 0.05); sync();
    if (online) net.current.room?.send({ k: 'go', id: net.current.id });
  };
  const choose = (i) => { setCh(i); G.current.ch = i; if (G.current.st === 'ready') G.current.oppCh = 1 - i; sync(); tone([523 + i * 90], 0.15, 0.04); };
  useEffect(() => {
    const nt = net.current; nt.online = mode === 'online';
    if (mode !== 'online') return undefined;
    nt.room = openRoom('bumper-cars', (m) => {
      if (!m || m.id === nt.id) return;
      const P = peer.current;
      if (m.k === 'p') { P.id = m.id; P.ch = m.ch; P.ax = m.ax; P.ay = m.ay; P.dash = m.dash; P.seen = performance.now() / 1000; } else inbox.current.push(m);
    });
    const iv = setInterval(() => setPeerOn(performance.now() / 1000 - peer.current.seen < 3), 500);
    return () => { clearInterval(iv); nt.room?.close(); nt.room = null; nt.online = false; setPeerOn(false); };
  }, [mode]);
  if (import.meta.env.DEV) window.__bc = G;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    const sc = Math.min((w - 20) / W, (h - 120) / H) * 1.0, ox = (w - W * sc) / 2, oy = (h - H * sc) / 2 + 26;
    const layer = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); return [cv, c]; };
    const [bgCv, bc] = layer();
    const bgr = bc.createRadialGradient(w / 2, oy + CY * sc, 20, w / 2, oy + CY * sc, Math.max(w, h)); bgr.addColorStop(0, '#2a1a5c'); bgr.addColorStop(1, '#0d0a26'); bc.fillStyle = bgr; bc.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { bc.fillStyle = `rgba(255,255,255,${0.1 + ((i * 7) % 10) / 20})`; bc.beginPath(); bc.arc((i * 97) % w, (i * 53) % h, 0.8 + ((i * 3) % 3) * 0.6, 0, TAU); bc.fill(); }
    let flip = false;
    const sx = (x) => ox + (flip ? W - x : x) * sc, sy = (y) => oy + (flip ? H - y : y) * sc;
    const toW = (px, py) => { const x = (px - ox) / sc, y = (py - oy) / sc; return flip ? [W - x, H - y] : [x, y]; };
    const spark = (g, x, y, n, cols) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 200; g.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 0.4 + Math.random() * 0.6, s: 4 + Math.random() * 6, col: cols[i % cols.length], rot: Math.random() * TAU }); } };
    const pill = (txt, x, y, col, fs) => { ctx.save(); ctx.font = `800 ${fs}px system-ui, sans-serif`; const tw = ctx.measureText(txt).width + fs * 1.2, th2 = fs * 1.5; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - th2 / 2, tw, th2, th2 / 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1); ctx.restore(); };
    const drawArena = (Rr, t) => {
      const cx = sx(CX), cy = sy(CY), rr = Rr * sc;
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(cx, cy + 10, rr + 10 * sc * 0.3 + 6, 0, TAU); ctx.fill(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.clip();
      const n = 14, cell = (rr * 2) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { ctx.fillStyle = (i + j) % 2 ? '#ff8fa8' : '#ffb870'; ctx.fillRect(cx - rr + i * cell, cy - rr + j * cell, cell + 1, cell + 1); }
      const gl = ctx.createRadialGradient(cx - rr * 0.3, cy - rr * 0.4, rr * 0.1, cx, cy, rr); gl.addColorStop(0, 'rgba(255,255,255,.28)'); gl.addColorStop(1, 'rgba(60,0,60,.18)'); ctx.fillStyle = gl; ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
      ctx.restore();
      const danger = Rr < R0 * 0.72, pulse = danger ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
      ctx.lineWidth = sc * 3.4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, rr + sc * 1.7, 0, TAU); ctx.stroke();
      ctx.setLineDash([sc * 5, sc * 5]); ctx.strokeStyle = danger ? `rgba(255,${60 + pulse * 40},${60},1)` : '#ff3b6b'; ctx.beginPath(); ctx.arc(cx, cy, rr + sc * 1.7, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    };
    const drawCar = (c, K, name, t, isMe) => {
      const x = sx(c.x), y = sy(c.y); const rr = CARR * sc, f = c.fall ? clamp(1 - (t - c.fall) * 1.4, 0, 1) : 1; if (f <= 0) return;
      const sp = Math.hypot(c.vx, c.vy), ang = sp > 8 ? Math.atan2(flip ? -c.vy : c.vy, flip ? -c.vx : c.vx) : c.ang; c.ang = ang;
      ctx.save(); ctx.translate(x, y); ctx.scale(f, f); ctx.rotate(c.fall ? (t - c.fall) * 6 : 0);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(rr * 0.12, rr * 0.22, rr * 1.12, rr * 1.02, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.rotate(ang);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-rr * 1.12, -rr * 0.95, rr * 2.24, rr * 1.9, rr * 0.8); ctx.fill();
      ctx.fillStyle = K.dark; [[-0.6, -1.02], [0.6, -1.02], [-0.6, 0.9], [0.6, 0.9]].forEach(([wx2, wy2]) => { ctx.beginPath(); ctx.roundRect((wx2 - 0.22) * rr, wy2 * rr, rr * 0.44, rr * 0.14, 2); ctx.fill(); });
      ctx.fillStyle = K.kit; ctx.beginPath(); ctx.roundRect(-rr * 0.98, -rr * 0.8, rr * 1.96, rr * 1.6, rr * 0.7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(-rr * 0.2, -rr * 0.45, rr * 0.7, rr * 0.2, 0, 0, TAU); ctx.fill();
      ctx.restore();
      // driver
      ctx.fillStyle = K.hair; ctx.beginPath(); ctx.arc(0, -rr * 0.05, rr * 0.62, 0, TAU); ctx.fill(); if (K.long) { ctx.beginPath(); ctx.ellipse(0, rr * 0.2, rr * 0.7, rr * 0.5, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = K.skin; ctx.beginPath(); ctx.ellipse(0, rr * 0.12, rr * 0.48, rr * 0.44, 0, 0, TAU); ctx.fill();
      [-1, 1].forEach((q) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q * rr * 0.2, rr * 0.05, rr * 0.13, 0, TAU); ctx.fill(); ctx.fillStyle = '#1c1630'; ctx.beginPath(); ctx.arc(q * rr * 0.2, rr * 0.07, rr * 0.07, 0, TAU); ctx.fill(); });
      ctx.strokeStyle = '#b5524f'; ctx.lineWidth = Math.max(1.4, rr * 0.06); ctx.beginPath(); ctx.arc(0, rr * 0.22, rr * 0.14, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.restore();
      if (!c.fall) pill(name, x, y + rr * 1.75, K.kit, Math.max(11, sc * 3.1));
      if (isMe && t - c.dashT < 1.4) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, rr * 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * ((t - c.dashT) / 1.4)); ctx.stroke(); ctx.restore(); }
    };
    const stepCars = (g, t, dt) => {
      const [a, b] = g.cars;
      g.cars.forEach((c, i) => {
        if (c.fall) return;
        const inp = g.in[i], m = Math.hypot(inp.ax, inp.ay), mm = Math.min(1, m);
        if (m > 0.01) { c.vx += (inp.ax / m) * mm * 240 * dt; c.vy += (inp.ay / m) * mm * 240 * dt; }
        const sp = Math.hypot(c.vx, c.vy), cap = t - c.dashT < 0.4 ? 190 : 68; if (sp > cap) { c.vx *= cap / sp; c.vy *= cap / sp; }
        const f = 0.28 ** dt; c.vx *= f; c.vy *= f; c.x += c.vx * dt; c.y += c.vy * dt;
      });
      if (!a.fall && !b.fall) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, md = CARR * 2;
        if (d < md) {
          const nx = dx / d, ny = dy / d, ov = (md - d) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) { const j = -(1 + 0.95) * rv / 2; a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny; bonk(-rv); g.shake = Math.min(0.25, -rv / 500); spark(g, sx((a.x + b.x) / 2), sy((a.y + b.y) / 2), 10, ['#ffd23f', '#fff', '#ff6fa3']); }
        }
      }
      g.cars.forEach((c, i) => { if (!c.fall && Math.hypot(c.x - CX, c.y - CY) > g.R + CARR * 0.35) { c.fall = t; g.fallen = i; } });
    };
    let animT = 0, touch = false, dragging = false, anchor = null, downT = 0, moved = 0, dashCount = 0;
    const doDash = (g, i, t) => { const c = g.cars[i]; if (t - c.dashT < 1.4 || c.fall) return; c.dashT = t; const sp = Math.hypot(c.vx, c.vy), ux = sp > 5 ? c.vx / sp : (g.in[i].ax || 0), uy = sp > 5 ? c.vy / sp : (g.in[i].ay || -1); const ul = Math.hypot(ux, uy) || 1; c.vx += (ux / ul) * 125; c.vy += (uy / ul) * 125; whoosh(); };
    return {
      frame(t, dtRaw) {
        const dt = Math.min(dtRaw, 0.04); animT = t; let g = G.current; const nt = net.current, P = peer.current, now = performance.now() / 1000;
        for (const m of inbox.current.splice(0)) {
          if (m.k === 'go') { if (g.st === 'play' && g.role === 'host' && nt.id < m.id) continue; G.current = fresh('play', 'guest', g.ch); g = G.current; g.oppCh = P.ch === g.ch ? 1 - g.ch : P.ch; g.lastS = now; tone([660, 880], 0.15, 0.05); sync(); }
          else if (m.k === 's') {
            if (g.st === 'ready') { G.current = fresh('play', 'guest', g.ch); g = G.current; g.oppCh = P.ch === g.ch ? 1 - g.ch : P.ch; sync(); }
            if (g.role === 'guest') {
              g.lastS = now; g.R = m.R; g.cd = m.cd; m.c.forEach((q, i) => { const c = g.cars[i]; c.x = q[0]; c.y = q[1]; c.vx = q[2]; c.vy = q[3]; if (q[4] && !c.fall) c.fall = t; if (!q[4]) c.fall = 0; });
              if (m.st !== g.st || m.sc[0] !== g.sc[0] || m.sc[1] !== g.sc[1]) { const was = g.st; g.st = m.st; g.sc = m.sc; g.last = m.lt; if ((m.st === 'goal' || m.st === 'over') && was === 'play') { roundSfx(); g.goalT = t; } if (m.st === 'over') g.over = t; sync(); }
            }
          }
        }
        flip = g.role === 'guest'; const mi = flip ? 1 : 0;
        // inputs
        if (g.role === 'solo') {
          const [a, b] = g.cars; g.in[0] = g.in[0]; let ax = 0, ay = 0;
          if (g.st === 'play' && g.cd < -0.8 && !b.fall && !a.fall) {
            const dx = a.x - CX, dy = a.y - CY, dl = Math.hypot(dx, dy) || 1, bd = Math.hypot(b.x - CX, b.y - CY);
            let tx = a.x - (dx / dl) * CARR * 1.6, ty = a.y - (dy / dl) * CARR * 1.6;
            if (bd > g.R - 21) { tx = CX; ty = CY; }
            ax = tx - b.x; ay = ty - b.y; const al = Math.hypot(ax, ay) || 1; const k = Math.min(1, al / 14); ax = (ax / al) * 0.7 * k; ay = (ay / al) * 0.7 * k;
            if (t - b.dashT > 4.5 && Math.random() < 0.02 && Math.hypot(a.x - b.x, a.y - b.y) < CARR * 4.5 && bd < g.R - 24) doDash(g, 1, t);
          }
          g.in[1] = { ax, ay };
        } else if (g.role === 'host') { g.in[1] = { ax: P.ax, ay: P.ay }; if (P.dash !== g.dashSeen) { g.dashSeen = P.dash; doDash(g, 1, t); } }
        if (g.role !== 'guest') {
          if (g.st === 'play') {
            if (g.cd > -0.9) { const was = Math.ceil(g.cd); g.cd -= dt; if (g.cd > 0 && Math.ceil(g.cd) !== was) tone([440], 0.1, 0.05); if (g.cd <= 0 && g.cd + dt > 0) tone([880], 0.25, 0.06); }
            if (g.cd <= 0) { g.rt += dt; g.R = Math.max(RMIN, R0 - Math.max(0, g.rt - 6) * 0.42); if (g.tip > 0) g.tip -= dt * 0.25; stepCars(g, t, dt); }
            const fl = g.cars.findIndex((c) => c.fall);
            if (fl >= 0 && !g.endT) g.endT = t;
            if (g.endT && t - g.endT > 0.9) { const winner = 1 - fl; g.sc[winner] += 1; g.last = winner; g.goalT = t; g.endT = 0; g.st = g.sc[winner] >= WIN ? 'over' : 'goal'; roundSfx(); spark(g, w / 2, h / 2, 30, ['#ffd23f', '#fff', '#ff6fa3', '#4f8bff']); if (g.st === 'over') g.over = t; sync(); }
          } else if (g.st === 'goal' && t - g.goalT > 1.6) { const keep = { sc: g.sc, last: g.last }; Object.assign(g, fresh('play', g.role, g.ch), { sc: keep.sc, last: keep.last, oppCh: g.oppCh, dashSeen: g.dashSeen }); sync(); }
          if (nt.online && now - P.seen < 3 && t - g.sentS > 0.05) { g.sentS = t; nt.room?.send({ k: 's', id: nt.id, st: g.st, sc: g.sc, lt: g.last, R: +g.R.toFixed(2), cd: +g.cd.toFixed(2), c: g.cars.map((c) => [+c.x.toFixed(2), +c.y.toFixed(2), +c.vx.toFixed(1), +c.vy.toFixed(1), c.fall ? 1 : 0]) }); }
        } else {
          if (g.st === 'play') g.cars.forEach((c) => { if (!c.fall) { c.x += c.vx * dt; c.y += c.vy * dt; } });
          if (now - g.lastS > 3) g.role = 'host';
        }
        if (nt.online && t - (nt.sentP || 0) > 0.05) { nt.sentP = t; nt.room?.send({ k: 'p', id: nt.id, ch: g.ch, ax: +g.in[mi].ax.toFixed(2), ay: +g.in[mi].ay.toFixed(2), dash: dashCount }); }
        // draw
        ctx.save(); if (g.shake > 0) { g.shake -= dt; ctx.translate((Math.random() - 0.5) * 9 * g.shake * 5, (Math.random() - 0.5) * 9 * g.shake * 5); }
        ctx.drawImage(bgCv, 0, 0, w, h);
        drawArena(g.R, t);
        const meK = KITS[g.ch] || KITS[0], opK = KITS[g.oppCh] || KITS[1], me = g.cars[mi], op = g.cars[1 - mi];
        [[me, meK, 'YOU', true], [op, opK, nt.online ? opK.n : 'BOT', false]].sort((p, q) => sy(p[0].y) - sy(q[0].y)).forEach(([c, K, nm, isMe]) => drawCar(c, K, nm, t, isMe));
        for (let j = g.fx.length - 1; j >= 0; j--) { const q = g.fx[j]; q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt; q.rot += dt * 6; if (q.age > q.life) { g.fx.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1 - q.age / q.life, 0, 1); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); ctx.restore(); }
        if (g.st === 'play' && g.cd > -0.6) { const q = g.cd > 0 ? Math.ceil(g.cd) : 0, fr = g.cd > 0 ? 1 - (g.cd % 1) : 1 + g.cd / 0.6, sz = Math.min(w * 0.4, 170) * (g.cd > 0 ? 0.8 + (1 - fr) * 0.3 : 1); ctx.save(); ctx.globalAlpha = g.cd > 0 ? 1 : clamp(fr, 0, 1); ctx.translate(w / 2, h * 0.46); ctx.font = `900 italic ${sz}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.16; ctx.strokeStyle = '#0d0a26'; const tx = q ? String(q) : 'GO!'; ctx.strokeText(tx, 0, 0); ctx.fillStyle = q ? '#fff' : '#ffd23f'; ctx.fillText(tx, 0, 0); ctx.restore(); }
        if (g.tip > 0 && g.st === 'play' && g.cd <= 0) { ctx.save(); ctx.globalAlpha = clamp(g.tip, 0, 1); pill('drag to steer · tap to dash · let go to brake', w / 2, oy + H * sc * 0.93, 'rgba(13,10,38,.85)', Math.max(13, w * 0.038)); ctx.restore(); }
        if (g.st === 'goal' || g.st === 'over') {
          const q = t - (g.st === 'goal' ? g.goalT : g.over || t), a2 = clamp(q * 5, 0, 1), mine = (g.last === 0) === (g.role !== 'guest'), sz = Math.min(w * 0.17, 76), pop = 1 + Math.max(0, 0.25 - q) * 2;
          ctx.save(); ctx.globalAlpha = a2; ctx.translate(w / 2, h * 0.46); ctx.rotate(-0.06); ctx.scale(pop, pop); ctx.font = `900 italic ${sz}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.2; ctx.strokeStyle = '#0d0a26'; const label = g.st === 'over' ? (mine ? 'YOU WIN!' : 'YOU LOSE') : (mine ? 'KNOCKED OUT!' : 'YOU FELL!'); ctx.strokeText(label, 0, 0); ctx.fillStyle = mine ? '#ffd23f' : '#ff7b9c'; ctx.fillText(label, 0, 0); ctx.restore();
        }
        ctx.restore();
      },
      down(x, y) { touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0; dragging = true; const [wx, wy] = toW(x, y); anchor = { wx, wy }; downT = performance.now(); moved = 0; if (!touch) { const g = G.current, c = g.cars[g.role === 'guest' ? 1 : 0]; g.in[g.role === 'guest' ? 1 : 0] = { ax: clamp((wx - c.x) / 18, -1, 1), ay: clamp((wy - c.y) / 18, -1, 1) }; } },
      move(x, y) {
        const g = G.current, i = g.role === 'guest' ? 1 : 0, [wx, wy] = toW(x, y);
        if (touch) { if (!dragging || !anchor) return; const dx = wx - anchor.wx, dy = wy - anchor.wy; moved = Math.max(moved, Math.hypot(dx, dy)); g.in[i] = { ax: clamp(dx / 9, -1, 1), ay: clamp(dy / 9, -1, 1) }; }
        else { const c = g.cars[i]; g.in[i] = { ax: clamp((wx - c.x) / 18, -1, 1), ay: clamp((wy - c.y) / 18, -1, 1) }; }
      },
      up() { const g = G.current, i = g.role === 'guest' ? 1 : 0; if (dragging && performance.now() - downT < 260 && moved < 3) { if (g.role === 'guest') { dashCount += 1; } else doDash(g, 0, animT); } if (touch) g.in[i] = { ax: 0, ay: 0 }; dragging = false; anchor = null; },
    };
  }, []);

  const myK = KITS[hud.myCh] || KITS[0], opK = KITS[hud.oppCh] || KITS[1], over = hud.st === 'over';
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#0d0a26' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Bumper cars. Drag to drive, tap to dash, push the other car off the arena." />
      </div>
      {hud.st !== 'ready' && <div className="fb-score" role="status"><div className="fb-side" style={{ background: myK.kit }}><small>YOU</small><b>{hud.mine}</b></div><div className="fb-mid">FIRST TO {WIN}</div><div className="fb-side" style={{ background: opK.kit }}><b>{hud.theirs}</b><small>{mode === 'online' ? opK.n.toUpperCase() : 'BOT'}</small></div></div>}
      {hud.st === 'ready' && (
        <div className="fb-intro">
          <h3>BUMPER CARS</h3>
          <div className="fb-pick" role="radiogroup" aria-label="Choose your driver">{KITS.map((k, i) => <button type="button" key={k.n} role="radio" aria-checked={ch === i} className={`fb-ch${ch === i ? ' on' : ''}`} style={{ '--kit': k.kit }} onClick={() => choose(i)}><i style={{ background: k.kit }} /><b>{k.n}</b></button>)}</div>
          <div className="fb-mode"><button type="button" className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>VS BOT</button><button type="button" className={mode === 'online' ? 'on' : ''} onClick={() => setMode('online')}>TWO PHONES</button></div>
          {mode === 'online' && <div className={`fb-status${peerOn ? ' ok' : ''}`}>{peerOn ? 'Partner is here' : 'Waiting for partner… open this on their phone'}</div>}
          <button type="button" className="fb-btn" disabled={mode === 'online' && !peerOn} onClick={begin}>{mode === 'online' && !peerOn ? 'WAITING FOR PARTNER…' : 'START'}</button>
          <p>Shove them off the arena. It shrinks. Best of {WIN * 2 - 1}.</p>
        </div>
      )}
      {over && <button type="button" className="fb-btn fb-again" onClick={begin}>REMATCH</button>}
    </div>
  );
}
