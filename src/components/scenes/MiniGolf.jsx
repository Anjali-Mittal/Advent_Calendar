import { useEffect, useRef, useState } from 'react';
import { useCanvasScene } from './useCanvasScene';
import { openRoom } from '../../lib/room';

// Mini golf: 5 holes. Practice solo, or play together online (each plays their own ball on the same course, lowest strokes wins).
const TAU = Math.PI * 2;
const W = 100, H = 160, BALLR = 2.7, CUPR = 4.4, WALLT = 1.2, MAXPOW = 270, MAXSTROKES = 8;
const KITS = [{ n: 'Anjali', kit: '#ff6fa3', dark: '#b8346a' }, { n: 'Satwik', kit: '#4f8bff', dark: '#2756b8' }];
const rectPoly = [[22, 18], [78, 18], [78, 142], [22, 142]];
const RAW = [
  { par: 2, poly: rectPoly, walls: [], bump: [], tee: [50, 128], cup: [50, 34] },
  { par: 3, poly: [[22, 18], [78, 18], [78, 72], [48, 72], [48, 142], [22, 142]], walls: [], bump: [], tee: [35, 128], cup: [66, 38] },
  { par: 3, poly: rectPoly, walls: [], bump: [[38, 100, 6], [62, 100, 6], [50, 72, 7], [34, 46, 5], [66, 46, 5]], tee: [50, 130], cup: [50, 30] },
  { par: 3, poly: rectPoly, walls: [[[22, 95], [40, 95]], [[60, 95], [78, 95]]], bump: [], mills: [{ x: 50, y: 95, len: 30, spd: 1.6 }], tee: [50, 130], cup: [50, 36] },
  { par: 4, poly: rectPoly, walls: [[[22, 105], [62, 105]], [[38, 70], [78, 70]], [[22, 40], [55, 40]]], bump: [], tee: [35, 130], cup: [67, 28] },
  { par: 3, poly: rectPoly, walls: [[[22, 64], [44, 92]], [[78, 64], [56, 92]]], bump: [], tee: [50, 132], cup: [50, 32] },
  { par: 4, poly: rectPoly, walls: [[[22, 110], [40, 110]], [[60, 110], [78, 110]], [[22, 62], [40, 62]], [[60, 62], [78, 62]]], bump: [], mills: [{ x: 50, y: 110, len: 30, spd: 1.5 }, { x: 50, y: 62, len: 30, spd: -2 }], tee: [50, 134], cup: [50, 30] },
  { par: 4, poly: rectPoly, walls: [], bump: [[36, 112, 5], [64, 112, 5], [50, 92, 6], [30, 72, 5], [70, 72, 5], [50, 52, 6], [38, 32, 4.5], [62, 32, 4.5]], tee: [50, 132], cup: [50, 22] },
  { par: 5, poly: rectPoly, walls: [[[22, 112], [64, 112]], [[36, 82], [78, 82]]], bump: [[30, 34, 4.5], [70, 34, 4.5]], mills: [{ x: 50, y: 56, len: 34, spd: -2.2 }], tee: [34, 134], cup: [50, 24] },
  { par: 3, poly: rectPoly, walls: [], bump: [[38, 38, 4], [62, 38, 4], [50, 52, 4], [50, 24, 4], [26, 62, 4], [74, 62, 4]], tee: [50, 130], cup: [50, 38] },
  { par: 3, poly: rectPoly, walls: [], bump: [[30, 102, 5], [50, 102, 5], [70, 102, 5], [40, 72, 5], [60, 72, 5]], tee: [50, 134], cup: [50, 28] },
  { par: 3, poly: rectPoly, walls: [], bump: [[30, 52, 5], [70, 52, 5]], mills: [{ x: 50, y: 82, len: 34, spd: 1.8 }], tee: [50, 134], cup: [50, 26] },
  { par: 3, poly: rectPoly, walls: [[[50, 38], [50, 112]]], bump: [], tee: [66, 134], cup: [34, 26] },
  { par: 3, poly: rectPoly, walls: [[[22, 102], [58, 68]]], bump: [], tee: [34, 134], cup: [38, 26] },
  { par: 4, poly: [[22, 18], [78, 18], [78, 72], [48, 72], [48, 142], [22, 142]], walls: [], bump: [], mills: [{ x: 63, y: 48, len: 30, spd: 1.7 }], tee: [35, 128], cup: [64, 28] },
  { par: 4, poly: rectPoly, walls: [], bump: [], mills: [{ x: 35, y: 110, len: 28, spd: 1.4 }, { x: 65, y: 80, len: 28, spd: -1.8 }, { x: 35, y: 50, len: 28, spd: 2 }], tee: [50, 134], cup: [50, 26] },
  { par: 5, poly: rectPoly, walls: [[[22, 115], [66, 115]], [[34, 90], [78, 90]], [[22, 65], [66, 65]], [[34, 40], [78, 40]]], bump: [], tee: [50, 134], cup: [56, 26] },
  { par: 3, poly: rectPoly, walls: [], bump: [[68, 80, 5], [59, 64.4, 5], [41, 64.4, 5], [32, 80, 5], [41, 95.6, 5], [59, 95.6, 5]], tee: [50, 134], cup: [50, 80] },
  { par: 3, poly: [[38, 18], [62, 18], [62, 60], [78, 60], [78, 142], [22, 142], [22, 100], [38, 100]], walls: [], bump: [], tee: [50, 130], cup: [50, 28] },
  { par: 4, poly: rectPoly, walls: [[[22, 110], [70, 110]], [[70, 110], [70, 50]], [[70, 50], [34, 50]]], bump: [], tee: [60, 28], cup: [48, 90] },
];const XS = 1.38, mx = (x) => 50 + (x - 50) * XS;
const walls = (hole) => { const out = []; hole.poly.forEach((p, i) => { const q = hole.poly[(i + 1) % hole.poly.length]; out.push([p[0], p[1], q[0], q[1]]); }); hole.walls.forEach((s) => out.push([s[0][0], s[0][1], s[1][0], s[1][1]])); return out; };
const build = (hh, flip) => { const fx = flip ? (x) => 100 - x : (x) => x; return { par: hh.par, poly: hh.poly.map(([x, y]) => [mx(fx(x)), y]), walls: hh.walls.map((sg) => sg.map(([x, y]) => [mx(fx(x)), y])), bump: hh.bump.map(([x, y, r]) => [mx(fx(x)), y, r * 1.1]), tee: [mx(fx(hh.tee[0])), hh.tee[1]], cup: [mx(fx(hh.cup[0])), hh.cup[1]], mills: (hh.mills || []).map((m) => ({ ...m, x: mx(fx(m.x)), spd: flip ? -m.spd : m.spd })) }; };
const VARS = RAW.flatMap((hh) => [build(hh, false), build(hh, true)]);
const WALLS = VARS.map((hole) => walls(hole));
const makeSeq = (n) => { const idx = RAW.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, n).sort((a, b2) => RAW[a].par - RAW[b2].par + (Math.random() - 0.5) * 0.6); return idx.map((i) => i * 2 + (Math.random() < 0.5 ? 1 : 0)); };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let AC = null;
function tone(freqs, dur = 0.3, gain = 0.05, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.08; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
const putt = (p) => tone([220 + p * 200, 140], 0.1, 0.09, 'triangle');
const tick = (v) => tone([380 + Math.min(300, v * 2)], 0.04, 0.03, 'square');
const sinkSfx = () => tone([523, 659, 784, 1047], 0.5, 0.06);
const fresh = (st, ch = 0, hole = 0, n = 5, seq = makeSeq(n)) => ({ seq, n, st, ch, hole, ball: { x: VARS[seq[hole]].tee[0], y: VARS[seq[hole]].tee[1], vx: 0, vy: 0 }, cur: 0, strokes: [], mode: 'aim', sinkT: 0, doneT: 0, fx: [], trail: [], aim: null, last: { x: VARS[seq[hole]].tee[0], y: VARS[seq[hole]].tee[1] } });
const label = (strokes, par) => (strokes === 1 ? 'HOLE IN ONE!' : strokes <= par - 2 ? 'EAGLE!' : strokes === par - 1 ? 'BIRDIE!' : strokes === par ? 'PAR' : strokes === par + 1 ? 'BOGEY' : 'OUCH');

export function MiniGolf() {
  const [ch, setCh] = useState(0);
  const [mode, setMode] = useState('solo');
  const [nHoles, setNHoles] = useState(5);
  const nRef = useRef(5); nRef.current = nHoles;
  const [peerOn, setPeerOn] = useState(false);
  const [hud, setHud] = useState({ par: 2, n: 5, st: 'ready', hole: 0, cur: 0, total: 0, theirs: 0, theirTotal: 0, myCh: 0, final: null });
  const G = useRef(fresh('ready'));
  const net = useRef({ id: Math.random().toString(36).slice(2, 8), room: null, online: false });
  const peer = useRef({ id: null, ch: 1, x: 0, y: 0, hole: 0, done: false, st: [], cur: 0, seen: -99 });
  const inbox = useRef([]);
  const chRef = useRef(0); chRef.current = ch;
  const sync = () => {
    const g = G.current, P = peer.current, on = net.current.online;
    const total = g.strokes.reduce((a, b) => a + b, 0) + (g.mode === 'holed' ? 0 : 0), pt = P.st.reduce((a, b) => a + b, 0);
    let fin = null; if (g.st === 'end') fin = { mine: total, theirs: pt, online: on, oppCh: P.ch };
    setHud({ par: VARS[g.seq[g.hole]].par, n: g.n, st: g.st, hole: g.hole, cur: g.cur, total, theirs: P.hole === g.hole ? P.cur : 0, theirTotal: pt, myCh: g.ch, final: fin });
  };
  const begin = () => {
    const online = mode === 'online'; if (online && !peerOn) return;
    const seq = makeSeq(nRef.current); G.current = fresh('play', chRef.current, 0, nRef.current, seq); tone([660, 880], 0.15, 0.05); sync();
    if (online) net.current.room?.send({ k: 'go', id: net.current.id, n: nRef.current, seq });
  };
  const choose = (i) => { setCh(i); G.current.ch = i; sync(); tone([523 + i * 90], 0.15, 0.04); };
  useEffect(() => {
    const nt = net.current; nt.online = mode === 'online';
    if (mode !== 'online') return undefined;
    nt.room = openRoom('mini-golf', (m) => {
      if (!m || m.id === nt.id) return;
      const P = peer.current;
      if (m.k === 'p') { P.id = m.id; P.ch = m.ch; P.x = m.x; P.y = m.y; P.hole = m.hole; P.done = m.done; P.st = m.st; P.cur = m.cur; P.seen = performance.now() / 1000; } else inbox.current.push(m);
    });
    const iv = setInterval(() => setPeerOn(performance.now() / 1000 - peer.current.seen < 3), 500);
    return () => { clearInterval(iv); nt.room?.close(); nt.room = null; nt.online = false; setPeerOn(false); };
  }, [mode]);
  if (import.meta.env.DEV) window.__mg = G;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    const sc = Math.min((w - 24) / W, (h - 130) / H), ox = (w - W * sc) / 2, oy = (h - H * sc) / 2 + 26;
    const layer = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); return [cv, c]; };
    const [bgCv, bc] = layer();
    const bg = bc.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2fb6e8'); bg.addColorStop(1, '#1b6fc2'); bc.fillStyle = bg; bc.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { bc.fillStyle = 'rgba(255,255,255,.07)'; bc.beginPath(); bc.arc((i * 83) % w, (i * 151) % h, 22 + ((i * 17) % 50), 0, TAU); bc.fill(); }
    const X = (x) => ox + x * sc, Y = (y) => oy + y * sc;
    const burst = (g, x, y, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 200; g.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, age: 0, life: 0.7 + Math.random() * 0.8, s: 5 + Math.random() * 7, col: ['#ffd23f', '#ff6fa3', '#fff', '#4f8bff'][i % 4], rot: Math.random() * TAU }); } };
    const pill = (txt, x, y, col, fs) => { ctx.save(); ctx.font = `800 ${fs}px system-ui, sans-serif`; const tw = ctx.measureText(txt).width + fs * 1.2, th2 = fs * 1.5; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - th2 / 2, tw, th2, th2 / 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1); ctx.restore(); };
    const hitSeg = (b, x1, y1, x2, y2, rest, thick) => {
      const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1; const tt = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / l2, 0, 1);
      const cx = x1 + tt * dx, cy = y1 + tt * dy, ddx = b.x - cx, ddy = b.y - cy, d = Math.hypot(ddx, ddy), rr = BALLR + thick;
      if (d < rr && d > 0.0001) { const nx = ddx / d, ny = ddy / d; b.x = cx + nx * rr; b.y = cy + ny * rr; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; return -vn; } }
      return 0;
    };
    const millSeg = (m, t) => { const a = t * m.spd; return [m.x - Math.cos(a) * m.len / 2, m.y - Math.sin(a) * m.len / 2, m.x + Math.cos(a) * m.len / 2, m.y + Math.sin(a) * m.len / 2]; };
    const drawHole = (hole, t) => {
      ctx.save(); ctx.beginPath(); hole.poly.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])))); ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.save(); ctx.translate(0, 8); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#4fd47d'; ctx.fill(); ctx.save(); ctx.clip();
      for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.05)'; ctx.fillRect(ox, oy + (i * H * sc) / 16, W * sc, (H * sc) / 16); }
      ctx.restore();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#a8662f'; ctx.lineWidth = WALLT * 2.6 * sc; ctx.stroke(); ctx.strokeStyle = '#e2a164'; ctx.lineWidth = WALLT * 1.5 * sc; ctx.stroke();
      hole.walls.forEach((s) => { ctx.beginPath(); ctx.moveTo(X(s[0][0]), Y(s[0][1])); ctx.lineTo(X(s[1][0]), Y(s[1][1])); ctx.strokeStyle = '#a8662f'; ctx.lineWidth = WALLT * 2.6 * sc; ctx.stroke(); ctx.strokeStyle = '#e2a164'; ctx.lineWidth = WALLT * 1.5 * sc; ctx.stroke(); });
      hole.bump.forEach(([bx, by, br]) => { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(X(bx) + 2, Y(by) + 4, br * sc, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff6fa3'; ctx.beginPath(); ctx.arc(X(bx), Y(by), br * sc, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = sc * 1.2; ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(X(bx), Y(by), br * sc * 0.4, 0, TAU); ctx.fill(); });
      (hole.mills || []).forEach((mill) => { const s = millSeg(mill, t); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = sc * 2.6; ctx.beginPath(); ctx.moveTo(X(s[0]) + 2, Y(s[1]) + 4); ctx.lineTo(X(s[2]) + 2, Y(s[3]) + 4); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = sc * 2.4; ctx.beginPath(); ctx.moveTo(X(s[0]), Y(s[1])); ctx.lineTo(X(s[2]), Y(s[3])); ctx.stroke(); ctx.fillStyle = '#ff3b6b'; ctx.beginPath(); ctx.arc(X(mill.x), Y(mill.y), sc * 2.6, 0, TAU); ctx.fill(); });
      // tee mat and cup
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.roundRect(X(hole.tee[0]) - 5 * sc, Y(hole.tee[1]) - 5 * sc, 10 * sc, 10 * sc, 6); ctx.fill();
      ctx.fillStyle = '#10142a'; ctx.beginPath(); ctx.arc(X(hole.cup[0]), Y(hole.cup[1]), CUPR * sc, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    };
    const drawFlag = (hole, col, t) => { const x = X(hole.cup[0]), y = Y(hole.cup[1]); ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, sc * 0.5); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 17 * sc); ctx.stroke(); ctx.fillStyle = col; const wv = Math.sin(t * 5) * sc * 0.6; ctx.beginPath(); ctx.moveTo(x, y - 17 * sc); ctx.quadraticCurveTo(x + 4 * sc, y - 16 * sc + wv, x + 8 * sc, y - 14.5 * sc); ctx.quadraticCurveTo(x + 4 * sc, y - 13 * sc - wv, x, y - 12 * sc); ctx.fill(); ctx.restore(); };
    const drawBall = (b, K, a, scl = 1) => { const r = BALLR * sc * 1.15 * scl; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(X(b.x) + r * 0.15, Y(b.y) + r * 0.7, r * 0.95, r * 0.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = K ? K.kit : '#fff'; ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), r, 0, TAU); ctx.fill(); ctx.strokeStyle = K ? '#fff' : '#cfd5ea'; ctx.lineWidth = Math.max(1.5, r * 0.18); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(X(b.x) - r * 0.3, Y(b.y) - r * 0.32, r * 0.25, 0, TAU); ctx.fill(); ctx.restore(); };
    let animT = 0, dragging = false, aimV = null, anchor = null, notify = 0;
    return {
      frame(t, dtRaw) {
        const dt = Math.min(dtRaw, 0.04); animT = t; let g = G.current; const nt = net.current, P = peer.current, now = performance.now() / 1000;
        for (const m of inbox.current.splice(0)) { if (m.k === 'go') { G.current = fresh('play', g.ch, 0, m.n || 5, m.seq); g = G.current; tone([660, 880], 0.15, 0.05); sync(); } }
        const hole = VARS[g.seq[g.hole]], b = g.ball, peerLive = nt.online && now - P.seen < 3;
        if (g.st === 'play') {
          if (g.mode === 'roll') {
            const subs = 4, d = dt / subs;
            for (let s = 0; s < subs && g.mode === 'roll'; s++) {
              b.x += b.vx * d; b.y += b.vy * d;
              WALLS[g.seq[g.hole]].forEach((sg) => { const v = hitSeg(b, sg[0], sg[1], sg[2], sg[3], 0.82, WALLT); if (v > 12) tick(v); });
              hole.bump.forEach(([bx, by, br]) => { const dx = b.x - bx, dy = b.y - by, dd = Math.hypot(dx, dy), rr = br + BALLR; if (dd < rr && dd > 0.001) { const nx = dx / dd, ny = dy / dd; b.x = bx + nx * rr; b.y = by + ny * rr; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2.1 * vn * nx; b.vy -= 2.1 * vn * ny; tick(-vn); } } });
              hole.mills.forEach((mill) => { const sg = millSeg(mill, t); const v = hitSeg(b, sg[0], sg[1], sg[2], sg[3], 0.9, 1.1); if (v > 5) tick(v); });
              const cd = Math.hypot(b.x - hole.cup[0], b.y - hole.cup[1]), sp = Math.hypot(b.vx, b.vy);
              if (cd < CUPR - 0.6 && sp < 190) { g.mode = 'sink'; g.sinkT = t; sinkSfx(); burst(g, X(hole.cup[0]), Y(hole.cup[1]), 28); }
            }
            const sp = Math.hypot(b.vx, b.vy); const dec = 38 * dt; if (sp <= dec) { b.vx = 0; b.vy = 0; } else { b.vx -= (b.vx / sp) * dec; b.vy -= (b.vy / sp) * dec; }
            if (g.mode === 'roll' && sp < 3 && !(b.vx || b.vy)) { g.mode = 'aim'; g.last = { x: b.x, y: b.y }; if (g.cur >= MAXSTROKES) { g.mode = 'sink'; g.sinkT = t; g.skip = true; } }
            if (g.mode === 'roll') { g.trail.push([b.x, b.y]); if (g.trail.length > 8) g.trail.shift(); } else g.trail.length = 0;
          } else if (g.mode === 'sink') {
            const k = clamp((t - g.sinkT) / 0.45, 0, 1); b.x += (hole.cup[0] - b.x) * Math.min(1, dt * 12); b.y += (hole.cup[1] - b.y) * Math.min(1, dt * 12);
            if (k >= 1) { g.mode = 'holed'; g.doneT = t; g.strokes[g.hole] = g.cur; sync(); }
          } else if (g.mode === 'holed') {
            const both = !peerLive || P.hole > g.hole || (P.hole === g.hole && P.done);
            if (both && t - g.doneT > 1.7) {
              if (g.hole >= g.n - 1) { if (!peerLive || P.st.length >= g.n) { g.st = 'end'; sync(); } }
              else { const keep = g.strokes; G.current = Object.assign(fresh('play', g.ch, g.hole + 1, g.n, g.seq), { strokes: keep }); sync(); }
            }
          }
        } else if (g.st === 'end' && nt.online && P.st.length < g.n) { /* waiting for partner to finish */ }
        if (nt.online && t - (nt.sentP || 0) > 0.066) { nt.sentP = t; nt.room?.send({ k: 'p', id: nt.id, ch: g.ch, x: +b.x.toFixed(2), y: +b.y.toFixed(2), hole: g.hole, done: g.mode === 'holed' || g.st === 'end', st: g.strokes, cur: g.cur }); }
        if (t - notify > 0.3) { notify = t; if (nt.online) sync(); }

        // draw
        ctx.drawImage(bgCv, 0, 0, w, h);
        const meK = KITS[g.ch] || KITS[0];
        if (g.st !== 'ready') {
          drawHole(hole, t); drawFlag(hole, meK.kit, t);
          if (peerLive && P.hole === g.hole) { const oK = KITS[P.ch] || KITS[1]; drawBall({ x: P.x, y: P.y }, oK, 0.8); pill(oK.n, X(P.x), Y(P.y) + 6 * sc, oK.kit, Math.max(10, sc * 2.7)); }
          if (g.mode === 'holed' || g.mode === 'sink') { if (g.mode === 'sink') drawBall(b, null, 1, 1 - clamp((t - g.sinkT) / 0.45, 0, 1) * 0.6); }
          else { g.trail.forEach((q, i) => { ctx.fillStyle = `rgba(255,255,255,${(i / g.trail.length) * 0.25})`; ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), BALLR * sc * (0.4 + i / 14), 0, TAU); ctx.fill(); }); drawBall(b, null, 1); }
          if (g.mode === 'aim' && dragging && aimV) {
            const pw = clamp(Math.hypot(aimV[0], aimV[1]) / 32, 0, 1), L = Math.hypot(aimV[0], aimV[1]) || 1, ux = aimV[0] / L, uy = aimV[1] / L;
            ctx.save(); ctx.setLineDash([sc * 1.6, sc * 2]); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(2.5, sc * 0.7); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(b.x), Y(b.y)); ctx.lineTo(X(b.x + ux * (14 + pw * 40)), Y(b.y + uy * (14 + pw * 40))); ctx.stroke(); ctx.setLineDash([]);
            ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(X(b.x), Y(b.y)); ctx.lineTo(X(b.x - ux * pw * 18), Y(b.y - uy * pw * 18)); ctx.lineWidth = Math.max(4, sc * 1.4); ctx.stroke(); ctx.restore();
            ctx.fillStyle = `hsl(${120 - pw * 120},90%,55%)`; ctx.beginPath(); ctx.roundRect(w / 2 - 70, oy + H * sc + 14, 140 * pw, 12, 6); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(w / 2 - 70, oy + H * sc + 14, 140, 12, 6); ctx.stroke();
          }
          if (g.mode === 'aim' && !dragging && g.cur === 0 && g.hole === 0) pill('drag back, then let go', w / 2, oy + H * sc + 20, 'rgba(18,28,59,.85)', Math.max(13, w * 0.038));
          if (g.mode === 'holed') { const q = t - g.doneT, sz = Math.min(w * 0.15, 66), pop = 1 + Math.max(0, 0.25 - q) * 2; ctx.save(); ctx.globalAlpha = clamp(q * 5, 0, 1); ctx.translate(w / 2, h * 0.45); ctx.rotate(-0.05); ctx.scale(pop, pop); ctx.font = `900 italic ${sz}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.2; ctx.strokeStyle = '#0d2a5c'; const lb = g.skip ? 'PICKED UP' : label(g.cur, hole.par); ctx.strokeText(lb, 0, 0); ctx.fillStyle = '#ffd23f'; ctx.fillText(lb, 0, 0); ctx.restore(); if (peerLive && !(P.hole > g.hole || (P.hole === g.hole && P.done))) pill('waiting for partner…', w / 2, h * 0.45 + 56, 'rgba(18,28,59,.85)', 14); }
        }
        for (let j = g.fx.length - 1; j >= 0; j--) { const q = g.fx[j]; q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * dt; q.rot += dt * 6; if (q.age > q.life) { g.fx.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1 - q.age / q.life, 0, 1); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); ctx.restore(); }
      },
      down(x, y) { const g = G.current; if (g.st !== 'play' || g.mode !== 'aim') return; dragging = true; anchor = [x, y]; aimV = null; void animT; },
      move(x, y) { if (!dragging || !anchor) return; aimV = [(anchor[0] - x) / sc, (anchor[1] - y) / sc]; },
      up() {
        const g = G.current; if (dragging && aimV && g.st === 'play' && g.mode === 'aim') {
          const L = Math.hypot(aimV[0], aimV[1]);
          if (L > 4) { const pw = clamp(L / 32, 0.08, 1); g.ball.vx = (aimV[0] / L) * pw * MAXPOW; g.ball.vy = (aimV[1] / L) * pw * MAXPOW; g.mode = 'roll'; g.cur += 1; g.last = { x: g.ball.x, y: g.ball.y }; putt(pw); sync(); }
        }
        dragging = false; aimV = null; anchor = null;
      },
    };
  }, []);

  const myK = KITS[hud.myCh] || KITS[0], op = hud.final?.oppCh != null ? KITS[hud.final.oppCh] || KITS[1] : KITS[1 - hud.myCh];
  
  const fin = hud.final, won = fin && fin.online ? fin.mine < fin.theirs : null;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#1b6fc2' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Mini golf. Drag back from anywhere and let go to hit the ball toward the hole." />
      </div>
      {(hud.st === 'play') && <div className="fb-score" role="status"><div className="fb-side" style={{ background: myK.kit }}><small>YOU</small><b>{hud.cur}</b></div><div className="fb-mid">HOLE {hud.hole + 1}/{hud.n} · PAR {hud.par}</div>{mode === 'online' ? <div className="fb-side" style={{ background: op.kit }}><b>{hud.theirs}</b><small>{op.n.toUpperCase()}</small></div> : <div className="fb-side" style={{ background: '#2a3a6b' }}><b>{hud.total}</b><small>TOTAL</small></div>}</div>}
      {hud.st === 'ready' && (
        <div className="fb-intro">
          <h3>MINI GOLF</h3>
          <div className="fb-pick" role="radiogroup" aria-label="Choose your colour">{KITS.map((k, i) => <button type="button" key={k.n} role="radio" aria-checked={ch === i} className={`fb-ch${ch === i ? ' on' : ''}`} style={{ '--kit': k.kit }} onClick={() => choose(i)}><i style={{ background: k.kit }} /><b>{k.n}</b></button>)}</div>
          <div className="fb-mode"><button type="button" className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>SOLO</button><button type="button" className={mode === 'online' ? 'on' : ''} onClick={() => setMode('online')}>TWO PHONES</button></div>
          <div className="fb-mode fb-holes"><span>HOLES</span>{[3, 5, 7, 9].map((k) => <button type="button" key={k} className={nHoles === k ? 'on' : ''} onClick={() => setNHoles(k)}>{k}</button>)}</div>
          {mode === 'online' && <div className={`fb-status${peerOn ? ' ok' : ''}`}>{peerOn ? 'Partner is here' : 'Waiting for partner… open this on their phone'}</div>}
          <button type="button" className="fb-btn" disabled={mode === 'online' && !peerOn} onClick={begin}>{mode === 'online' && !peerOn ? 'WAITING FOR PARTNER…' : 'TEE OFF'}</button>
          <p>Fewest strokes wins.</p>
        </div>
      )}
      {hud.st === 'end' && fin && (
        <div className="fb-intro">
          <h3>{fin.online ? (fin.mine === fin.theirs ? 'IT’S A TIE!' : won ? 'YOU WIN!' : `${op.n.toUpperCase()} WINS`) : 'ROUND DONE'}</h3>
          <div className="fb-pick"><div className="fb-ch on" style={{ '--kit': myK.kit, justifyContent: 'center' }}><b>You · {fin.mine}</b></div>{fin.online && <div className="fb-ch" style={{ '--kit': op.kit, justifyContent: 'center' }}><b>{op.n} · {fin.theirs}</b></div>}</div>
          <button type="button" className="fb-btn" onClick={begin} disabled={mode === 'online' && !peerOn}>PLAY AGAIN</button>
        </div>
      )}
    </div>
  );
}
