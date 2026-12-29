import { useEffect, useRef, useState } from 'react';
import { useCanvasScene } from './useCanvasScene';
import { openRoom } from '../../lib/room';

// Air hockey: neon arcade table. Vs bot, or two phones online (host runs the physics).
const TAU = Math.PI * 2;
const W = 100, H = 160, PADR = 9.5, PUCKR = 5.2, GOALW = 42, WIN = 7;
const KITS = [{ n: 'Anjali', kit: '#ff6fa3', dark: '#b8346a' }, { n: 'Satwik', kit: '#4f8bff', dark: '#2756b8' }];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let AC = null;
function tone(freqs, dur = 0.3, gain = 0.05, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.08; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
const hit = (v) => tone([320 + Math.min(300, v), 200], 0.08, 0.07, 'triangle');
const wall = () => tone([520], 0.05, 0.03, 'square');
const goalSfx = () => tone([523, 659, 784, 1047, 1319], 0.6, 0.05);
const fresh = (st, role = 'solo', ch = 0) => ({ st, role, ch, sc: [0, 0], last: -1, puck: { x: W / 2, y: H / 2, vx: 0, vy: 0 }, me: { x: W / 2, y: H * 0.82, tx: W / 2, ty: H * 0.82, vx: 0, vy: 0 }, opp: { x: W / 2, y: H * 0.18, vx: 0, vy: 0, ch: 1 - ch }, goalT: 0, over: 0, lastS: 0, sentS: 0, fx: [], serve: 1, shake: 0, trail: [] });

export function AirHockey() {
  const [ch, setCh] = useState(0);
  const [mode, setMode] = useState('solo');
  const [peerOn, setPeerOn] = useState(false);
  const [hud, setHud] = useState({ st: 'ready', mine: 0, theirs: 0, myCh: 0, oppCh: 1 });
  const G = useRef(fresh('ready'));
  const net = useRef({ id: Math.random().toString(36).slice(2, 8), room: null, online: false });
  const peer = useRef({ id: null, ch: 1, x: W / 2, y: H * 0.18, seen: -99 });
  const inbox = useRef([]);
  const chRef = useRef(0); chRef.current = ch;
  const sync = () => { const g = G.current, mi = g.role === 'guest' ? 1 : 0; setHud({ st: g.st, mine: g.sc[mi], theirs: g.sc[1 - mi], myCh: g.ch, oppCh: g.opp.ch }); };
  const begin = () => {
    const online = mode === 'online'; if (online && !peerOn) return;
    G.current = fresh('play', online ? 'host' : 'solo', chRef.current);
    if (online) G.current.opp.ch = peer.current.ch === chRef.current ? 1 - chRef.current : peer.current.ch;
    tone([660, 880], 0.15, 0.05); sync();
    if (online) net.current.room?.send({ k: 'go', id: net.current.id });
  };
  const choose = (i) => { setCh(i); G.current.ch = i; if (G.current.st === 'ready') G.current.opp.ch = 1 - i; sync(); tone([523 + i * 90], 0.15, 0.04); };
  useEffect(() => {
    const nt = net.current; nt.online = mode === 'online';
    if (mode !== 'online') return undefined;
    nt.room = openRoom('air-hockey', (m) => {
      if (!m || m.id === nt.id) return;
      const P = peer.current;
      if (m.k === 'p') { P.id = m.id; P.ch = m.ch; P.x = m.x; P.y = m.y; P.seen = performance.now() / 1000; } else inbox.current.push(m);
    });
    const iv = setInterval(() => setPeerOn(performance.now() / 1000 - peer.current.seen < 3), 500);
    return () => { clearInterval(iv); nt.room?.close(); nt.room = null; nt.online = false; setPeerOn(false); };
  }, [mode]);
  if (import.meta.env.DEV) window.__ah = G;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    const sc = Math.min((w - 36) / W, (h - 130) / H), ox = (w - W * sc) / 2, oy = (h - H * sc) / 2 + 28;
    const layer = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); return [cv, c]; };
    const [bgCv, bc] = layer();
    bc.fillStyle = '#0b1230'; bc.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { bc.fillStyle = 'rgba(120,150,255,.035)'; bc.beginPath(); bc.arc((i * 137) % w, (i * 211) % h, 40 + ((i * 29) % 80), 0, TAU); bc.fill(); }
    const tx = ox - 12, ty = oy - 12, tw = W * sc + 24, th = H * sc + 24;
    bc.fillStyle = 'rgba(0,0,0,.4)'; bc.beginPath(); bc.roundRect(tx, ty + 9, tw, th, 28); bc.fill();
    bc.fillStyle = '#e8eeff'; bc.beginPath(); bc.roundRect(tx, ty, tw, th, 28); bc.fill();
    const sf = bc.createLinearGradient(0, oy, 0, oy + H * sc); sf.addColorStop(0, '#2a52c9'); sf.addColorStop(0.5, '#3a68e8'); sf.addColorStop(1, '#2a52c9');
    bc.fillStyle = sf; bc.beginPath(); bc.roundRect(ox - 4, oy - 4, W * sc + 8, H * sc + 8, 20); bc.fill();
    bc.strokeStyle = 'rgba(255,255,255,.06)'; bc.lineWidth = 1; for (let i = 0; i < 40; i++) { bc.beginPath(); bc.moveTo(ox, oy + (i * H * sc) / 40); bc.lineTo(ox + W * sc, oy + (i * H * sc) / 40); bc.stroke(); }
    bc.strokeStyle = 'rgba(255,255,255,.7)'; bc.lineWidth = Math.max(2, sc * 0.55); bc.lineCap = 'round';
    bc.beginPath(); bc.moveTo(ox, oy + (H * sc) / 2); bc.lineTo(ox + W * sc, oy + (H * sc) / 2); bc.stroke();
    bc.beginPath(); bc.arc(ox + (W * sc) / 2, oy + (H * sc) / 2, 16 * sc, 0, TAU); bc.stroke();
    [0, 1].forEach((k) => { bc.beginPath(); bc.arc(ox + (W * sc) / 2, k ? oy + H * sc : oy, 22 * sc, k ? Math.PI : 0, k ? TAU : Math.PI); bc.stroke(); });
    [0, 1].forEach((k) => { const gxs = ox + ((W - GOALW) / 2) * sc, yy = k ? oy + H * sc - 2 : oy - 8 * sc + 2; bc.fillStyle = '#0b1230'; bc.beginPath(); bc.roundRect(gxs, yy, GOALW * sc, 8 * sc, 8); bc.fill(); });
    let flip = false;
    const sx = (x) => ox + (flip ? W - x : x) * sc, sy = (y) => oy + (flip ? H - y : y) * sc;
    const toW = (px, py) => { const x = (px - ox) / sc, y = (py - oy) / sc; return flip ? [W - x, H - y] : [x, y]; };
    const burst = (g, x, y, n, col) => { for (let i = 0; i < n; i++) g.fx.push({ x, y, vx: (Math.random() - 0.5) * 300, vy: -80 - Math.random() * 240, age: 0, life: 0.9 + Math.random(), s: 5 + Math.random() * 8, col: col || ['#ffd23f', '#ff6fa3', '#4f8bff', '#fff'][i % 4], rot: Math.random() * TAU }); };
    const pill = (txt, x, y, col, fs) => { ctx.save(); ctx.font = `800 ${fs}px system-ui, sans-serif`; const tw = ctx.measureText(txt).width + fs * 1.2, th2 = fs * 1.5; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - th2 / 2, tw, th2, th2 / 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1); ctx.restore(); };
    const drawPaddle = (x, y, K, vx, vy) => {
      const rr = PADR * sc; ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(rr * 0.1, rr * 0.2, rr * 1.02, rr * 0.9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = K.dark; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();
      ctx.fillStyle = K.kit; ctx.beginPath(); ctx.arc(0, -rr * 0.06, rr * 0.9, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(2, rr * 0.1); ctx.beginPath(); ctx.arc(0, -rr * 0.06, rr * 0.62, 0, TAU); ctx.stroke();
      ctx.fillStyle = K.dark; ctx.beginPath(); ctx.arc(0, -rr * 0.06, rr * 0.28, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-rr * 0.3, -rr * 0.5, rr * 0.28, rr * 0.13, -0.6, 0, TAU); ctx.fill();
      ctx.restore(); void vx; void vy;
    };
    const step = (g, dt) => {
      const p = g.puck; let res = -1;
      const subs = 3, d = dt / subs;
      for (let s = 0; s < subs; s++) {
        p.x += p.vx * d; p.y += p.vy * d;
        if (p.x < PUCKR) { p.x = PUCKR; p.vx = Math.abs(p.vx) * 0.96; wall(); } if (p.x > W - PUCKR) { p.x = W - PUCKR; p.vx = -Math.abs(p.vx) * 0.96; wall(); }
        const inG = Math.abs(p.x - W / 2) < GOALW / 2 - 1;
        if (p.y < PUCKR) { if (inG) { res = 0; break; } p.y = PUCKR; p.vy = Math.abs(p.vy) * 0.96; wall(); }
        if (p.y > H - PUCKR) { if (inG) { res = 1; break; } p.y = H - PUCKR; p.vy = -Math.abs(p.vy) * 0.96; wall(); }
        [g.me, g.opp].forEach((m) => {
          const dx = p.x - m.x, dy = p.y - m.y, dd = Math.hypot(dx, dy) || 0.001, md = PADR + PUCKR;
          if (dd >= md) return;
          const nx = dx / dd, ny = dy / dd; p.x = m.x + nx * md; p.y = m.y + ny * md;
          const rv = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny;
          if (rv < 0) { p.vx -= 1.96 * rv * nx; p.vy -= 1.96 * rv * ny; }
          const sp = Math.hypot(p.vx, p.vy); if (sp < 90) { p.vx += nx * (90 - sp); p.vy += ny * (90 - sp); }
          const s2 = Math.hypot(p.vx, p.vy); if (s2 > 460) { p.vx *= 460 / s2; p.vy *= 460 / s2; }
          hit(s2); g.shake = Math.min(0.12, s2 / 4000);
        });
      }
      const f = 0.86 ** dt; p.vx *= f; p.vy *= f; return res;
    };
    let animT = 0, touch = false, dragging = false, anchor = null;
    return {
      frame(t, dtRaw) {
        const dt = Math.min(dtRaw, 0.04); animT = t; let g = G.current; const nt = net.current, P = peer.current, now = performance.now() / 1000;
        for (const m of inbox.current.splice(0)) {
          if (m.k === 'go') { if (g.st === 'play' && g.role === 'host' && nt.id < m.id) continue; G.current = fresh('play', 'guest', g.ch); g = G.current; g.opp.ch = P.ch === g.ch ? 1 - g.ch : P.ch; g.me.y = H * 0.18; g.me.ty = g.me.y; g.opp.y = H * 0.82; g.lastS = now; tone([660, 880], 0.15, 0.05); sync(); }
          else if (m.k === 's') {
            if (g.st === 'ready') { G.current = fresh('play', 'guest', g.ch); g = G.current; g.opp.ch = P.ch === g.ch ? 1 - g.ch : P.ch; g.me.y = H * 0.18; g.me.ty = g.me.y; g.opp.y = H * 0.82; sync(); }
            if (g.role === 'guest') { g.lastS = now; Object.assign(g.puck, { x: m.b[0], y: m.b[1], vx: m.b[2], vy: m.b[3] }); if (m.st !== g.st || m.sc[0] !== g.sc[0] || m.sc[1] !== g.sc[1]) { const was = g.st; g.st = m.st; g.sc = m.sc; g.last = m.lt; if (m.st === 'goal' && was !== 'goal') { goalSfx(); burst(g, w / 2, h / 2, 40); } if (m.st === 'over' && was !== 'over') { g.over = t; goalSfx(); } sync(); } }
          }
        }
        flip = g.role === 'guest';
        const me = g.me, mx0 = me.x, my0 = me.y;
        const top = g.role === 'guest', yMin = top ? PADR : H / 2 + PADR * 0.6, yMax = top ? H / 2 - PADR * 0.6 : H - PADR;
        const dx = me.tx - me.x, dy = me.ty - me.y, dd = Math.hypot(dx, dy), stp = Math.min(dd * Math.min(1, dt * 20), 420 * dt); if (dd > 0.01) { me.x += (dx / dd) * stp; me.y += (dy / dd) * stp; }
        me.x = clamp(me.x, PADR, W - PADR); me.y = clamp(me.y, yMin, yMax); me.vx = (me.x - mx0) / dt; me.vy = (me.y - my0) / dt;
        const op = g.opp, ox0 = op.x, oy0 = op.y;
        if (g.role === 'solo') {
          const p = g.puck; let tx2 = W / 2, ty2 = H * 0.14;
          if (g.st === 'play') { if (p.y < H * 0.5 && Math.hypot(p.vx, p.vy) < 70) { tx2 = p.x; ty2 = p.y - 7; } else { tx2 = clamp(p.x, W / 2 - 28, W / 2 + 28); ty2 = H * 0.14; } }
          const bdx = tx2 - op.x, bdy = ty2 - op.y, bl = Math.hypot(bdx, bdy), bs = Math.min(bl, 105 * dt); if (bl > 0.01) { op.x += (bdx / bl) * bs; op.y += (bdy / bl) * bs; }
        } else { op.x += (P.x - op.x) * Math.min(1, dt * 16); op.y += (P.y - op.y) * Math.min(1, dt * 16); }
        const otop = g.role !== 'guest'; op.x = clamp(op.x, PADR, W - PADR); op.y = otop ? clamp(op.y, PADR, H / 2 - PADR * 0.6) : clamp(op.y, H / 2 + PADR * 0.6, H - PADR); op.vx = (op.x - ox0) / dt; op.vy = (op.y - oy0) / dt;
        if (g.role !== 'guest') {
          if (g.st === 'play') {
            if (g.serve) { g.serve -= dt; if (g.serve < 0) g.serve = 0; }
            const res = step(g, dt);
            if (res >= 0) { g.sc[res] += 1; g.last = res; g.goalT = t; g.st = g.sc[res] >= WIN ? 'over' : 'goal'; goalSfx(); burst(g, w / 2, h / 2, 40); g.shake = 0.3; if (g.st === 'over') g.over = t; sync(); }
          } else if (g.st === 'goal' && t - g.goalT > 1.6) { g.st = 'play'; g.puck = { x: W / 2, y: g.last === 0 ? H * 0.62 : H * 0.38, vx: 0, vy: 0 }; me.tx = W / 2; me.ty = H * 0.82; me.x = me.tx; me.y = me.ty; if (g.role === 'solo') { op.x = W / 2; op.y = H * 0.18; } sync(); }
          if (nt.online && now - P.seen < 3 && t - g.sentS > 0.033) { g.sentS = t; nt.room?.send({ k: 's', id: nt.id, st: g.st, sc: g.sc, lt: g.last, b: [+g.puck.x.toFixed(2), +g.puck.y.toFixed(2), +g.puck.vx.toFixed(1), +g.puck.vy.toFixed(1)] }); }
        } else {
          if (g.st === 'play') { g.puck.x += g.puck.vx * dt; g.puck.y += g.puck.vy * dt; const f = 0.86 ** dt; g.puck.vx *= f; g.puck.vy *= f; g.puck.x = clamp(g.puck.x, PUCKR, W - PUCKR); }
          if (now - g.lastS > 3) { g.role = 'host'; g.me.y = H * 0.82; g.me.ty = g.me.y; }
        }
        if (nt.online && t - (nt.sentP || 0) > 0.033) { nt.sentP = t; nt.room?.send({ k: 'p', id: nt.id, ch: g.ch, x: +me.x.toFixed(2), y: +me.y.toFixed(2) }); }
        g.trail.push([g.puck.x, g.puck.y]); if (g.trail.length > 7) g.trail.shift();
        // draw
        ctx.save(); if (g.shake > 0) { g.shake -= dt; ctx.translate((Math.random() - 0.5) * 7 * g.shake * 5, (Math.random() - 0.5) * 7 * g.shake * 5); }
        ctx.drawImage(bgCv, 0, 0, w, h);
        const meK = KITS[g.ch] || KITS[0], opK = KITS[g.opp.ch] || KITS[1];
        const gxs = ox + ((W - GOALW) / 2) * sc;
        ctx.save(); ctx.shadowBlur = 18; ctx.fillStyle = meK.kit; ctx.shadowColor = meK.kit; ctx.beginPath(); ctx.roundRect(gxs, oy + H * sc - 3, GOALW * sc, 5, 3); ctx.fill(); ctx.fillStyle = opK.kit; ctx.shadowColor = opK.kit; ctx.beginPath(); ctx.roundRect(gxs, oy - 2, GOALW * sc, 5, 3); ctx.fill(); ctx.restore();
        g.trail.forEach((q, i) => { ctx.fillStyle = `rgba(255,255,255,${(i / g.trail.length) * 0.18})`; ctx.beginPath(); ctx.arc(sx(q[0]), sy(q[1]), PUCKR * sc * (0.5 + i / 14), 0, TAU); ctx.fill(); });
        drawPaddle(sx(op.x), sy(op.y), opK, op.vx, op.vy); drawPaddle(sx(me.x), sy(me.y), meK, me.vx, me.vy);
        const px = sx(g.puck.x), py = sy(g.puck.y), pr = PUCKR * sc;
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(px + pr * 0.15, py + pr * 0.3, pr, pr * 0.9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#10142a'; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, pr * 0.18); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(px, py, pr * 0.32, 0, TAU); ctx.fill();
        pill('YOU', sx(me.x), sy(me.y) + PADR * sc * 1.55, meK.kit, Math.max(11, sc * 3.2));
        for (let j = g.fx.length - 1; j >= 0; j--) { const q = g.fx[j]; q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; q.rot += dt * 5; if (q.age > q.life) { g.fx.splice(j, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1 - q.age / q.life, 0, 1); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.col; ctx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); ctx.restore(); }
        if (g.st === 'goal' || g.st === 'over') {
          const q = t - (g.st === 'goal' ? g.goalT : g.over || t), a2 = clamp(q * 5, 0, 1), mine = (g.last === 0) === (g.role !== 'guest'), sz = Math.min(w * 0.19, 84), pop = 1 + Math.max(0, 0.25 - q) * 2;
          ctx.save(); ctx.globalAlpha = a2; ctx.translate(w / 2, h * 0.47); ctx.rotate(-0.06); ctx.scale(pop, pop); ctx.font = `900 italic ${sz}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.2; ctx.strokeStyle = '#0b1230'; const label = g.st === 'over' ? (mine ? 'YOU WIN!' : 'YOU LOSE') : 'GOAL!'; ctx.strokeText(label, 0, 0); ctx.fillStyle = mine ? '#ffd23f' : '#ff7b9c'; ctx.fillText(label, 0, 0); ctx.restore();
        }
        ctx.restore();
      },
      down(x, y) { const m = G.current.me; touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0; dragging = true; const [wx, wy] = toW(x, y); anchor = { wx, wy, mx: m.x, my: m.y }; if (!touch) { m.tx = clamp(wx, PADR, W - PADR); m.ty = wy; } },
      move(x, y) { const m = G.current.me, [wx, wy] = toW(x, y); if (touch) { if (!dragging || !anchor) return; m.tx = clamp(anchor.mx + (wx - anchor.wx) * 1.7, PADR, W - PADR); m.ty = anchor.my + (wy - anchor.wy) * 1.7; } else { m.tx = clamp(wx, PADR, W - PADR); m.ty = wy; } },
      up() { dragging = false; anchor = null; },
    };
  }, []);

  const myK = KITS[hud.myCh] || KITS[0], opK = KITS[hud.oppCh] || KITS[1], over = hud.st === 'over';
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#0b1230' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Air hockey. Drag to move your paddle and hit the puck into their goal." />
      </div>
      {hud.st !== 'ready' && <div className="fb-score" role="status"><div className="fb-side" style={{ background: myK.kit }}><small>YOU</small><b>{hud.mine}</b></div><div className="fb-mid">FIRST TO {WIN}</div><div className="fb-side" style={{ background: opK.kit }}><b>{hud.theirs}</b><small>{mode === 'online' ? opK.n.toUpperCase() : 'BOT'}</small></div></div>}
      {hud.st === 'ready' && (
        <div className="fb-intro">
          <h3>AIR HOCKEY</h3>
          <div className="fb-pick" role="radiogroup" aria-label="Choose your colour">{KITS.map((k, i) => <button type="button" key={k.n} role="radio" aria-checked={ch === i} className={`fb-ch${ch === i ? ' on' : ''}`} style={{ '--kit': k.kit }} onClick={() => choose(i)}><i style={{ background: k.kit }} /><b>{k.n}</b></button>)}</div>
          <div className="fb-mode"><button type="button" className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>VS BOT</button><button type="button" className={mode === 'online' ? 'on' : ''} onClick={() => setMode('online')}>TWO PHONES</button></div>
          {mode === 'online' && <div className={`fb-status${peerOn ? ' ok' : ''}`}>{peerOn ? 'Partner is here' : 'Waiting for partner… open this on their phone'}</div>}
          <button type="button" className="fb-btn" disabled={mode === 'online' && !peerOn} onClick={begin}>{mode === 'online' && !peerOn ? 'WAITING FOR PARTNER…' : 'START'}</button>
          <p>First to {WIN} goals wins</p>
        </div>
      )}
      {over && <button type="button" className="fb-btn fb-again" onClick={begin}>REMATCH</button>}
    </div>
  );
}
