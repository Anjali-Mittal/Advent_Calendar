import { useRef, useState, useEffect } from 'react';
import { sfx } from '../../lib/sfx';
import { Chef, useChef } from './Chef';
import { EndNotes } from './EndNotes';
import { MilestoneNote, LeaveNote } from './NoteBits';

// Cozy kitchen storybook. SVG art, big simple gestures: tap, swipe, circle.
const STEPS = [
  ['Pour the flour', 'Drag the bag over the bowl. Stop at the gold line.'],
  ['Crack the eggs', 'Drag an egg into the bowl.'],
  ['Stir it up', 'Circle the spoon. Faster!'],
  ['Roll it out', 'Roll the pin up and down.'],
  ['Cut the shapes', 'Pick a cutter. Tap the dough. Four or more.'],
  ['Bake them', 'Tap Out! when they glow golden.'],
  ['Ice and sprinkle', 'Draw icing. Shake sprinkles. Decorate!'],
];
const SHAPES = ['star', 'heart', 'tree', 'round', 'ginger'];
const ICING = ['#ffffff', '#ff9db8', '#d9344c', '#3f9b62', '#4a9fd8'];
const SPR = ['#ff5d7a', '#ffd34e', '#5bc0ff', '#7ee08a', '#fff'];
const BAKE = 8, GOLD = [4, 5.8];

const lerp = (a, b, k) => a + (b - a) * k;
const mix = (c1, c2, k) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`; };
const bakeColor = (b) => (b < 0.5 ? mix('#ead3a0', '#dba350', b / 0.5) : mix('#dba350', '#4a2410', (b - 0.5) / 0.5));
const P = (n) => +n.toFixed(1);

function shapeD(shape, r) {
  if (shape === 'star') { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r * 1.12; d += `${i ? 'L' : 'M'}${P(Math.cos(a) * q)} ${P(Math.sin(a) * q)}`; } return `${d}Z`; }
  if (shape === 'heart') return `M0 ${P(r * 0.95)}C${P(-r * 1.5)} ${P(-r * 0.1)} ${P(-r * 0.7)} ${P(-r * 1.2)} 0 ${P(-r * 0.4)}C${P(r * 0.7)} ${P(-r * 1.2)} ${P(r * 1.5)} ${P(-r * 0.1)} 0 ${P(r * 0.95)}Z`;
  if (shape === 'tree') { const pts = [[0, -1.1], [0.55, -0.35], [0.3, -0.35], [0.85, 0.3], [0.3, 0.3], [1, 0.85], [0.16, 0.85], [0.16, 1.1], [-0.16, 1.1], [-0.16, 0.85], [-1, 0.85], [-0.3, 0.3], [-0.85, 0.3], [-0.3, -0.35], [-0.55, -0.35]]; return `${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${P(x * r)} ${P(y * r)}`).join('')}Z`; }
  if (shape === 'round') return `M${P(-r)} 0a${P(r)} ${P(r)} 0 1 0 ${P(r * 2)} 0a${P(r)} ${P(r)} 0 1 0 ${P(-r * 2)} 0Z`;
  const c = (cx, cy, rr) => `M${P(cx - rr)} ${P(cy)}a${P(rr)} ${P(rr)} 0 1 0 ${P(rr * 2)} 0a${P(rr)} ${P(rr)} 0 1 0 ${P(-rr * 2)} 0Z`;
  const b = (x, y, w, h) => `M${P(x)} ${P(y)}h${P(w)}v${P(h)}h${P(-w)}Z`;
  return c(0, -r * 0.72, r * 0.36) + b(-r * 0.34, -r * 0.5, r * 0.68, r * 1.1) + b(-r * 1.0, -r * 0.42, r * 2, r * 0.3) + b(-r * 0.5, r * 0.3, r * 0.4, r * 0.8) + b(r * 0.1, r * 0.3, r * 0.4, r * 0.8);
}

function Cookie({ c, level, r, spin = 0 }) {
  const body = bakeColor(level);
  return (
    <g transform={`translate(${c.x} ${c.y}) rotate(${c.rot + spin})`}>
      <path d={shapeD(c.shape, r)} fill="#2a1408" opacity=".28" transform="translate(2.5 4)" />
      <path d={shapeD(c.shape, r)} fill={body} stroke="rgba(70,34,10,.55)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={shapeD(c.shape, r * 0.84)} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1.4" strokeLinejoin="round" />
      {c.dots.map(([dx, dy], i) => <circle key={i} cx={dx * r} cy={dy * r} r={r * 0.07} fill="rgba(90,45,15,.35)" />)}
      {c.strokes?.length > 0 && (
        <g>
          <clipPath id={`ckc${c.id}`}><path d={shapeD(c.shape, r * 0.96)} /></clipPath>
          <g clipPath={`url(#ckc${c.id})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
            {c.strokes.map((st, i) => <g key={i}><polyline points={st.pts.map(([x, y]) => `${P(x * r)},${P(y * r)}`).join(' ')} stroke="rgba(0,0,0,.18)" strokeWidth={r * 0.2} transform="translate(0.8 1.4)" /><polyline points={st.pts.map(([x, y]) => `${P(x * r)},${P(y * r)}`).join(' ')} stroke={st.color} strokeWidth={r * 0.16} /><polyline points={st.pts.map(([x, y]) => `${P(x * r - 0.8)},${P(y * r - 1)}`).join(' ')} stroke="rgba(255,255,255,.55)" strokeWidth={r * 0.04} /></g>)}
          </g>
        </g>
      )}
      {c.spr.map(([dx, dy, col, a], i) => <rect key={i} x={dx * r - 3} y={dy * r - 1} width="6.5" height="2.6" rx="1.3" fill={col} transform={`rotate(${a} ${dx * r} ${dy * r})`} />)}
    </g>
  );
}

function Icon({ id }) {
  if (id === 'flour') return <g><rect x="-18" y="-34" width="36" height="50" rx="6" fill="#f6ecd9" stroke="#c9b48a" strokeWidth="2" /><rect x="-18" y="-34" width="36" height="12" rx="5" fill="#dcc9a2" /><rect x="-12" y="-16" width="24" height="20" rx="3" fill="#c9354c" /><text y="-2" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="DM Sans,sans-serif">FLOUR</text></g>;
  if (id === 'egg') return <g><ellipse cx="-8" cy="4" rx="13" ry="17" fill="#f3e2c3" stroke="#c9a874" strokeWidth="2" /><ellipse cx="9" cy="6" rx="13" ry="17" fill="#f8ead0" stroke="#c9a874" strokeWidth="2" /><ellipse cx="4" cy="-3" rx="3.5" ry="6" fill="#fff" opacity=".7" /></g>;
  if (id === 'sugar') return <g><rect x="-17" y="-30" width="34" height="48" rx="9" fill="#cfe8ff" opacity=".75" stroke="#9cc3e6" strokeWidth="2" /><rect x="-15" y="-8" width="30" height="24" rx="6" fill="#fffdf6" /><rect x="-19" y="-36" width="38" height="9" rx="4" fill="#c9354c" /></g>;
  return <g><rect x="-28" y="-12" width="56" height="26" rx="4" fill="#ffe48a" stroke="#d9b94c" strokeWidth="2" /><rect x="-28" y="-12" width="56" height="8" rx="4" fill="#fff1b3" /><rect x="-4" y="-12" width="8" height="26" fill="#c9354c" opacity=".85" /></g>;
}

export function Kitchen() {
  return (
    <svg className="ck3-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ckw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3e2" /><stop offset="1" stopColor="#ffd9c2" /></linearGradient>
        <linearGradient id="cksky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fc8f2" /><stop offset="1" stopColor="#dff2ff" /></linearGradient>
        <radialGradient id="cklamp" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff0b0" stopOpacity=".9" /><stop offset="1" stopColor="#fff0b0" stopOpacity="0" /></radialGradient>
        <pattern id="ckpat" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="3" fill="#e8a0a0" opacity=".25" /><circle cx="30" cy="30" r="3" fill="#e8a0a0" opacity=".25" /></pattern>
        <pattern id="ckgin" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#fff8f0" /><rect width="30" height="60" fill="#e0405a" opacity=".5" /><rect width="60" height="30" fill="#e0405a" opacity=".5" /></pattern>
        <linearGradient id="ckcab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f9b62" /><stop offset="1" stopColor="#2a7a49" /></linearGradient>
      </defs>
      <rect width="1000" height="600" fill="url(#ckw)" /><rect width="1000" height="600" fill="url(#ckpat)" />
      <rect y="300" width="1000" height="150" fill="#fff" opacity=".5" />
      {[...Array(25)].map((_, i) => <path key={i} d={`M${i * 40} 300 V450`} stroke="#e8c9b0" strokeWidth="2" />)}{[0, 1, 2].map((i) => <path key={i} d={`M0 ${300 + i * 50} H1000`} stroke="#e8c9b0" strokeWidth="2" />)}
      <g transform="translate(400 50)">
        <rect x="-12" y="-12" width="244" height="214" rx="16" fill="#b9733a" /><rect width="220" height="190" rx="8" fill="url(#cksky)" />
        <circle cx="170" cy="40" r="16" fill="#fff6c8" opacity=".9" />
        <path d="M0 150 Q60 126 110 146 T220 136 V190 H0Z" fill="#fff" /><path d="M0 170 Q70 150 130 168 T220 160 V190 H0Z" fill="#e6f1ff" />
        {[...Array(18)].map((_, i) => <circle key={i} cx={(i * 47) % 215 + 4} cy={(i * 31) % 120 + 6} r={1.6 + (i % 3)} fill="#fff" className="ck3-snow" style={{ animationDelay: `${i * 0.35}s` }} />)}
        <rect x="108" width="7" height="190" fill="#b9733a" /><rect y="92" width="220" height="7" fill="#b9733a" />
        <rect x="-18" y="194" width="256" height="12" rx="5" fill="#8e5428" />
        <path d="M-30 -14 Q-6 90 -8 190 L-40 190 Q-34 90 -30 -14Z" fill="#d9344c" /><path d="M250 -14 Q226 90 228 190 L260 190 Q254 90 250 -14Z" fill="#d9344c" />
        <path d="M-12 -12 Q60 20 110 -4 T232 -12" fill="none" stroke="#2f7d5b" strokeWidth="14" strokeLinecap="round" />
        {[20, 70, 120, 170, 215].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 4 : 10} r="6" fill={['#d9344c', '#ffd34e', '#d9344c'][i % 3]} />)}
      </g>
      <g>
        <rect x="30" y="226" width="300" height="12" rx="4" fill="#8e5428" />
        {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${75 + i * 70} 226)`}><rect x="-24" y="-62" width="48" height="62" rx="12" fill={['#ffffff', '#ffe9b0', '#ffc7d4', '#c9ecd6'][i]} stroke="#8e5428" strokeWidth="3" /><rect x="-28" y="-74" width="56" height="14" rx="6" fill="#d9344c" stroke="#8e5428" strokeWidth="3" /><circle cy="-30" r="9" fill="#d9344c" opacity=".55" /></g>)}
      </g>
      <g transform="translate(800 70)"><circle r="52" fill="#fffaf0" stroke="#8e5428" strokeWidth="6" /><path d="M0 0 V-34 M0 0 L22 10" stroke="#5a2230" strokeWidth="5" strokeLinecap="round" /><circle r="4" fill="#d9344c" />{[...Array(12)].map((_, i) => <circle key={i} cx={Math.cos(i * 0.5236) * 42} cy={Math.sin(i * 0.5236) * 42} r="2" fill="#8e5428" />)}</g>
      <g transform="translate(870 190)"><path d="M-30 0 H30 L24 52 H-24Z" fill="#d9344c" stroke="#8e5428" strokeWidth="3" /><path d="M-10 0 L-22 -50 M0 0 L2 -58 M10 0 L24 -46" stroke="#c9985a" strokeWidth="7" strokeLinecap="round" /></g>
      <path d="M0 40 Q250 110 500 52 T1000 40" fill="none" stroke="#2f7d5b" strokeWidth="9" />
      {[...Array(14)].map((_, i) => { const x = 35 + i * 71; const y = 56 + Math.sin(i * 0.9) * 12 + (i % 2) * 4 + 8; return <g key={i}><circle cx={x} cy={y} r="22" fill="url(#cklamp)" /><circle cx={x} cy={y} r="6" fill={['#ffd34e', '#ff6f8f', '#6fd0ff', '#ffb347'][i % 4]} stroke="#fff" strokeWidth="2" className="ck3-tw" style={{ animationDelay: `${i * 0.3}s` }} /></g>; })}
      <rect y="440" width="1000" height="160" fill="url(#ckgin)" />
      <rect y="428" width="1000" height="18" fill="#c98b4e" /><rect y="428" width="1000" height="6" fill="#e8b77a" />
      <rect y="446" width="1000" height="8" fill="#000" opacity=".1" />
    </svg>
  );
}

const mk = () => ({
  step: 0, t: 0, p: [200, 150], down: false, parts: [], grade: [], lock: false,
  bag: { x: 330, y: 100, rot: 0 }, flour: 0, pouring: false, pt: 0,
  eggs: [{ x: 56, y: 250, hx: 56, hy: 250, used: false }, { x: 100, y: 254, hx: 100, hy: 254, used: false }], grab: -1, eggsDone: 0, miss: 0, shells: [], yolks: [],
  spoon: [250, 178], ang: null, sp: 0, stir: 0, swirl: 0, stirT: 0, stirStart: 0,
  pinY: 120, roll: 0, rollT: 0,
  shape: 0, cookies: [], press: 0,
  baking: false, bakeT: 0, res: '', bake: 0,
  tool: 0, ci: -1, cur: null, marks: 0,
});
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lay = (i, n, rx = 108, ry = 62, cy = 150) => { const a = (i / n) * Math.PI * 2 - 1.2; return [200 + Math.cos(a) * rx, cy + Math.sin(a) * ry]; };
const MSG = ['', 'Good try!', 'Great!', 'Perfect!'];

function Gauge({ v, band, label }) {
  const y = (q) => 270 - q * 170;
  return (
    <g>
      <rect x="346" y="96" width="16" height="178" rx="8" fill="#00000055" stroke="#ffe08a" strokeOpacity=".5" strokeWidth="2" />
      {band && <rect x="348" y={y(band[1])} width="12" height={y(band[0]) - y(band[1])} rx="4" fill="#ffd34e" opacity=".85" />}
      <circle cx="354" cy={y(clamp(v, 0, 1.05))} r="9" fill="#fff" stroke="#c9354c" strokeWidth="3" />
      <text x="354" y="88" textAnchor="middle" className="ck3-lbl">{label}</text>
    </g>
  );
}

export function CookieBake({ text, sign, onWish }) {
  const G = useRef(null);
  if (!G.current) G.current = mk();
  const [, tick] = useState(0);
  const [toast, setToast] = useState(null);
  const svg = useRef(null);
  const g = G.current;

  const [chef, speak] = useChef();
  const cheer = () => speak('', 'cheer', 900);
  const say = (t, ms = 1500, oops) => { const k = Math.random(); setToast({ t, k }); setTimeout(() => setToast((x) => (x && x.k === k ? null : x)), ms); speak(t.replace(/^★+\s*/, ''), oops ? 'oops' : 'cheer', ms + 400); };
  const burst = (x, y, c = '#fff', n = 10, sp = 80) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; G.current.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: rnd(0.5, 0.9), t: 0, c: Array.isArray(c) ? c[i % c.length] : c, r: rnd(1.8, 3.6) }); } };
  const finish = (grade, msg) => {
    const s = G.current; if (s.lock) return; s.lock = true; s.grade.push(grade);
    sfx.chime?.(); cheer(); say(`${'★'.repeat(grade)}  ${msg || MSG[grade]}`, 1000);
    setTimeout(() => { s.step += 1; s.lock = false; s.p = [200, 150]; if (s.step === 6) s.cookies.forEach((c, i) => { [c.px, c.py] = lay(i, s.cookies.length); }); }, 1700);
  };
  const crack = (s, e, x) => {
    e.used = true; s.eggsDone += 1; s.grab = -1; sfx.pop?.(); sfx.thud?.();
    for (let i = 0; i < 2; i++) s.shells.push({ x, y: 168, vx: (i ? 1 : -1) * rnd(40, 90), vy: rnd(-120, -60), rot: 0, vr: (i ? 1 : -1) * rnd(120, 300), t: 0 });
    s.yolks.push({ x: 170 + s.yolks.length * 52, t: s.t }); burst(x, 176, ['#ffd34e', '#fff6d6', '#ffffff'], 14, 90);
    if (s.eggsDone >= 2) finish(s.miss === 0 ? 3 : s.miss < 3 ? 2 : 1);
  };

  const update = (s, dt) => {
    s.t += dt;
    s.parts = s.parts.filter((q) => { q.t += dt; q.vy += 220 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.t < q.life; });
    s.shells = s.shells.filter((q) => { q.t += dt; q.vy += 520 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; return q.t < 0.9; });
    const [px, py] = s.p, k = 1 - Math.exp(-16 * dt);
    if (s.step === 0 && !s.lock) {
      const b = s.bag;
      if (s.down) { b.x += (px - b.x) * k; b.y += (py - b.y) * k; }
      const cr = Math.cos((-100 * Math.PI) / 180), sr = Math.sin((-100 * Math.PI) / 180);
      const spx = b.x + (-20 * cr + 58 * sr), spy = b.y + (-20 * sr - 58 * cr);
      const over = s.down && Math.abs(spx - 200) < 78 && spy < 168 && spy > 40;
      b.rot += ((over ? -100 : 0) - b.rot) * (1 - Math.exp(-9 * dt));
      s.pouring = over && b.rot < -70;
      if (s.pouring) { s.flour = Math.min(1.12, s.flour + 0.5 * dt); s.pt += dt; for (let i = 0; i < 2; i++) s.parts.push({ x: spx + rnd(-3, 3), y: spy, vx: rnd(-8, 8), vy: rnd(20, 60), life: 0.45, t: 0, c: '#fffdf4', r: rnd(1.6, 3) }); if (Math.random() < 0.18) sfx.pour?.(); }
    }
    if (s.step === 1) s.eggs.forEach((e, i) => {
      if (e.used) return;
      if (s.grab === i) { e.x += (px - e.x) * k * 1.3; e.y += (py - e.y) * k * 1.3; if (e.y > 166 && Math.abs(e.x - 200) < 88) crack(s, e, e.x); } else { e.x += (e.hx - e.x) * k * 0.6; e.y += (e.hy - e.y) * k * 0.6; }
    });
    if (s.step === 2 && !s.lock) {
      if (s.down) {
        const tx = clamp(px, 130, 270), ty = clamp(py, 160, 196);
        s.spoon[0] += (tx - s.spoon[0]) * k; s.spoon[1] += (ty - s.spoon[1]) * k;
        const a = Math.atan2((s.spoon[1] - 176) * 2.6, s.spoon[0] - 200);
        if (s.ang != null) { let da = a - s.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; const v = Math.abs(da) / dt; s.sp += (v - s.sp) * 0.12; s.swirl += da; if (s.sp > 2.2 && s.sp < 9) { if (!s.stirStart) s.stirStart = s.t; s.stir = Math.min(1, s.stir + Math.abs(da) / (Math.PI * 2 * 3)); if (Math.random() < 0.08) sfx.pipe?.(); } if (s.stir >= 1) finish(s.t - s.stirStart < 9 ? 3 : 2, 'Silky dough!'); }
        s.ang = a;
      } else { s.sp *= 0.9; s.ang = null; }
    }
    if (s.step === 3 && !s.lock) {
      const ny = s.down ? s.pinY + (clamp(py, 96, 236) - s.pinY) * k : s.pinY;
      if (s.down) { s.roll = Math.min(1, s.roll + Math.abs(ny - s.pinY) / 340); s.rollT += dt; if (Math.random() < Math.abs(ny - s.pinY) * 0.02) { sfx.thud?.(); burst(rnd(120, 280), ny, '#fff', 3, 40); } }
      s.pinY = ny; if (s.roll >= 1) finish(s.rollT < 10 ? 3 : 2, 'Smooth!');
    }
    s.press += ((s.step === 4 && s.down ? 1 : 0) - s.press) * (1 - Math.exp(-20 * dt));
    if (s.step === 5 && s.baking) { s.bakeT += dt; if (s.bakeT >= BAKE) { s.baking = false; s.res = 'dark'; sfx.no?.(); } }
  };

  useEffect(() => {
    let raf, last = performance.now();
    const loop = (ms) => { update(G.current, Math.min(0.05, (ms - last) / 1000)); last = ms; tick((n) => (n + 1) % 1e6); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pt = (e) => { const el = svg.current; const m = el.getScreenCTM(); const p = el.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(m.inverse()); return [q.x, q.y]; };
  const hit = (s, [x, y]) => { const n = s.cookies.length; const r = (n > 6 ? 32 : 36) * 1.1; let b = -1, bd = 1e9; s.cookies.forEach((c, i) => { const d = Math.hypot(c.px - x, c.py - y); if (d < r && d < bd) { b = i; bd = d; } }); return b; };
  const mark = (s, i, [x, y], first) => {
    const c = s.cookies[i], r = s.cookies.length > 6 ? 32 : 36; const nx = clamp((x - c.px) / r, -0.95, 0.95), ny = clamp((y - c.py) / r, -0.95, 0.95);
    if (s.tool < 5) {
      if (first || !s.cur || s.cur.i !== i) { const st = { color: ICING[s.tool], pts: [] }; c.strokes.push(st); s.cur = { i, st }; }
      const pts = s.cur.st.pts; const l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - nx, l[1] - ny) > 0.05) { pts.push([nx, ny]); s.marks += 1; if (s.marks % 4 === 0) { sfx.pipe?.(); burst(x, y, ICING[s.tool], 1, 25); } }
    } else if (!c.lastS || Math.hypot(c.lastS[0] - x, c.lastS[1] - y) > 5) {
      c.lastS = [x, y]; for (let j = 0; j < 3; j++) c.spr.push([clamp(nx + rnd(-0.2, 0.2), -0.85, 0.85), clamp(ny + rnd(-0.2, 0.2), -0.85, 0.85), SPR[(Math.random() * 5) | 0], rnd(0, 180)]);
      if (c.spr.length > 90) c.spr.splice(0, 12); s.marks += 1; burst(x, y - 16, SPR, 3, 30); if (s.marks % 3 === 0) sfx.pop?.();
    }
  };
  const onDown = (e) => {
    const s = G.current; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ }
    s.p = pt(e); s.down = true;
    if (s.step === 1) { let b = -1, bd = 1e9; s.eggs.forEach((q, i) => { if (q.used) return; const d = Math.hypot(q.x - s.p[0], q.y - s.p[1]); if (d < bd) { b = i; bd = d; } }); s.grab = b; if (b >= 0) sfx.pick?.(); }
    if (s.step === 4) s.press = 0.2;
    if (s.step === 6) { const i = hit(s, s.p); if (i >= 0) mark(s, i, s.p, true); else s.cur = null; }
  };
  const onMove = (e) => {
    const s = G.current; s.p = pt(e);
    if (s.step === 6 && s.down) { const i = hit(s, s.p); if (i >= 0) mark(s, i, s.p, false); else s.cur = null; }
  };
  const onUp = () => {
    const s = G.current; s.down = false; s.cur = null; s.ang = null;
    if (s.step === 0 && !s.lock && s.flour >= 0.2) { const d = Math.abs(s.flour - 0.7); finish(s.flour > 1 ? 1 : d < 0.09 ? 3 : d < 0.2 ? 2 : 1, s.flour > 1 ? 'Whoa, too much!' : undefined); }
    if (s.step === 1 && s.grab >= 0) { s.miss += 1; s.grab = -1; sfx.no?.(); speak('Oops! Into the bowl!', 'oops', 1400); }
    if (s.step === 4 && s.cookies.length < 8) {
      const [x, y] = s.p; const ok = ((x - 200) / 150) ** 2 + ((y - 160) / 100) ** 2 < 0.92; const near = s.cookies.some((c) => Math.hypot(c.x - x, c.y - y) < 38);
      if (!ok) return; if (near) { sfx.no?.(); return; }
      sfx.thud?.(); sfx.pop?.(); burst(x, y, '#fff', 8, 60);
      s.cookies.push({ x, y, id: s.cookies.length, shape: SHAPES[s.shape], rot: rnd(-14, 14), dots: [...Array(5)].map(() => [rnd(-0.6, 0.6), rnd(-0.6, 0.6)]), strokes: [], spr: [], born: s.t });
      if (s.cookies.length === 4) say('Four! Add more or bake.');
    }
  };
  const oven = () => { const s = G.current; if (s.res || s.baking) return; sfx.whoosh?.(); s.baking = true; s.bakeT = 0; };
  const out = () => { const s = G.current; if (!s.baking) return; sfx.bell?.(); const v = s.bakeT; s.baking = false; s.bake = v / BAKE; s.res = v < GOLD[0] ? 'raw' : v <= GOLD[1] ? 'golden' : 'dark'; if (s.res === 'golden') { s.res = 'golden'; finish(3, 'Golden. Perfect.'); } else say(s.res === 'raw' ? 'Still doughy…' : 'A bit dark…', 1500, true); };
  const retry = () => { const s = G.current; s.res = ''; s.bakeT = 0; s.baking = false; };
  const keep = () => { const s = G.current; s.grade.push(1); s.step = 6; s.cookies.forEach((c, i) => { [c.px, c.py] = lay(i, s.cookies.length); }); };
  const serve = () => { const s = G.current; sfx.jingle?.(); cheer(); s.grade.push(Math.min(3, 1 + (s.marks > 60) + (s.marks > 140))); s.step = 7; s.p = [200, 150]; s.cookies.forEach((c, i) => { [c.px, c.py] = lay(i, s.cookies.length, 112, 66, 172); }); };
  const again = () => { G.current = mk(); };

  const sd = g.step;
  const idle = ['', 'Drag an egg into the bowl!', '', 'Roll it out flat!', 'Pick a cutter. Tap the dough!', g.baking ? (g.bakeT >= GOLD[0] && g.bakeT <= GOLD[1] ? 'NOW! Take them out!' : 'Wait for the glow…') : 'Slide them in!', 'Ice them! Draw or sprinkle!', 'Tap a cookie. Then eat it!'][sd]
    || (sd === 0 ? (g.flour < 0.2 ? 'Hold the bag over the bowl!' : g.flour > 1 ? 'Too much! Let go!' : 'Stop at the gold line!') : (!g.down ? 'Circle the spoon!' : g.sp < 2.2 ? 'Faster, faster!' : g.sp > 9 ? 'Whoa, slow down!' : 'Yes! Keep going!'));
  const lvl = sd === 5 ? (g.res || g.baking ? g.bakeT / BAKE : 0) : sd > 5 ? g.bake : 0;
  const avg = g.grade.length ? g.grade.reduce((a, b) => a + b, 0) / g.grade.length : 2;
  const rating = avg > 2.5 ? 3 : avg > 1.6 ? 2 : 1;
  const n = g.cookies.length, rr = n > 6 ? 32 : 36;
  const [px, py] = g.p;
  const flourCol = mix('#fffaf0', '#f2d9a0', clamp(g.eggsDone / 2, 0, 1));
  const marked = g.cookies.filter((c) => c.strokes.length || c.spr.length).length;

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame ck3">
        <Kitchen />
        <Chef chef={chef} idle={idle} who="her" /><Chef chef={chef} idle="" who="him" className="him" />
        {sd < 7 && (
          <div className="ck2-banner">
            <b className="ck2-n">{sd + 1}</b>
            <div><h3>{STEPS[sd][0]}</h3><p>{STEPS[sd][1]}</p></div>
          </div>
        )}
        <svg ref={svg} className="ck3-stage" viewBox="14 14 372 276" style={{ touchAction: 'none' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <defs>
            <radialGradient id="ckdough" cx=".4" cy=".35" r=".8"><stop offset="0" stopColor="#f6e2b6" /><stop offset="1" stopColor="#dcb678" /></radialGradient>
            <linearGradient id="ckbowl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fb7c9" /><stop offset="1" stopColor="#3b7a92" /></linearGradient>
            <linearGradient id="ckoven" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9dde3" /><stop offset="1" stopColor="#8e97a3" /></linearGradient>
            <radialGradient id="ckglow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffb347" stopOpacity=".95" /><stop offset="1" stopColor="#ff7a2a" stopOpacity=".1" /></radialGradient>
            <filter id="ckshadow"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1a0a05" floodOpacity=".45" /></filter>
          </defs>

          {sd <= 2 && (
            <g>
              <g filter="url(#ckshadow)">
                <ellipse cx="200" cy="262" rx="100" ry="14" fill="#1a0a05" opacity=".3" />
                <path d="M100 170 Q104 270 200 274 Q296 270 300 170Z" fill="url(#ckbowl)" />
                <path d="M118 194 Q126 252 168 264" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="6" strokeLinecap="round" />
                <ellipse cx="200" cy="170" rx="102" ry="27" fill="#2f6479" />
                <ellipse cx="200" cy="173" rx="92" ry="21" fill="#1f4a5c" />
              </g>
              {(g.flour > 0.01 || sd > 0) && <ellipse cx="200" cy={188 - Math.min(g.flour, 1) * 12} rx={40 + Math.min(g.flour, 1) * 48} ry={4 + Math.min(g.flour, 1) * 15} fill={flourCol} stroke="#00000018" />}
              {g.yolks.map((y, i) => { const a = clamp((g.t - y.t) / 0.5, 0, 1); return <g key={i} opacity={sd === 2 ? 0 : 1}><ellipse cx={y.x} cy={182 + (1 - a) * -30} rx="18" ry="8" fill="#fff8e6" opacity=".9" /><ellipse cx={y.x} cy={180 + (1 - a) * -30} rx="11" ry="6" fill="#ffc83c" /><ellipse cx={y.x - 3} cy={178 + (1 - a) * -30} rx="3.5" ry="2" fill="#fff" opacity=".8" /></g>; })}
              {sd === 2 && (
                <g>
                  <ellipse cx="200" cy="176" rx="82" ry="17" fill={mix('#f2deb0', '#e6c689', g.stir)} />
                  {[0, 1, 2].map((i) => <path key={i} d={`M200 176 q${P(Math.cos(g.swirl + i * 2.1) * 30)} ${P(Math.sin(g.swirl + i * 2.1) * 7)} ${P(Math.cos(g.swirl + i * 2.1 + 1) * 70)} ${P(Math.sin(g.swirl + i * 2.1 + 1) * 15)}`} stroke="#fff6dc" strokeOpacity=".7" strokeWidth="5" fill="none" strokeLinecap="round" />)}
                  <path d={`M${P(g.spoon[0])} ${P(g.spoon[1])} L${P(g.spoon[0] + 36 + (g.spoon[0] - 200) * 0.2)} 40`} stroke="#c9985a" strokeWidth="10" strokeLinecap="round" filter="url(#ckshadow)" />
                  <ellipse cx={g.spoon[0]} cy={g.spoon[1]} rx="14" ry="8" fill="#b07c42" />
                </g>
              )}
              {sd === 0 && <Gauge v={g.flour} band={[0.62, 0.78]} label="flour" />}
              {sd === 2 && <Gauge v={g.sp / 8} band={[0.28, 0.9]} label="speed" />}
              {sd === 0 && (
                <g transform={`translate(${P(g.bag.x)} ${P(g.bag.y)}) rotate(${P(g.bag.rot)}) scale(1.7)`} filter="url(#ckshadow)" style={{ pointerEvents: 'none' }}><Icon id="flour" /></g>
              )}
              {sd === 1 && g.eggs.map((e, i) => !e.used && (
                <g key={i} transform={`translate(${P(e.x)} ${P(e.y)}) scale(${g.grab === i ? 1.35 : 1.15}) rotate(${P(Math.sin(g.t * 6 + i) * (g.grab === i ? 12 : 0))})`} filter="url(#ckshadow)">
                  <ellipse rx="12" ry="16" fill="#f6e9d2" stroke="#c9a874" strokeWidth="2" /><ellipse cx="-4" cy="-6" rx="3" ry="5.5" fill="#fff" opacity=".75" />
                </g>
              ))}
              {sd === 1 && <g><rect x="30" y="262" width="100" height="22" rx="8" fill="#d9c7a4" stroke="#a8946c" strokeWidth="2" /><text x="80" y="296" textAnchor="middle" className="ck3-lbl">eggs</text></g>}
              {g.shells.map((q, i) => <path key={i} d="M-9 0 Q0 -11 9 0 Q0 5 -9 0Z" fill="#f6e9d2" stroke="#c9a874" strokeWidth="1.5" transform={`translate(${P(q.x)} ${P(q.y)}) rotate(${P(q.rot)})`} opacity={1 - q.t} />)}
            </g>
          )}

          {sd === 3 && (
            <g filter="url(#ckshadow)">
              <rect x="30" y="70" width="340" height="190" rx="14" fill="#dca66a" /><rect x="30" y="70" width="340" height="14" rx="7" fill="#f0c58c" />
              <ellipse cx="200" cy="165" rx={lerp(40, 150, g.roll)} ry={lerp(30, 88, g.roll)} fill="url(#ckdough)" stroke="#c49a5c" strokeWidth="2" />
              <ellipse cx="190" cy="150" rx={lerp(20, 90, g.roll)} ry={lerp(12, 40, g.roll)} fill="#fff" opacity=".18" />
              <g transform={`translate(0 ${P(g.pinY - 165)})`}><rect x="62" y="158" width="276" height="22" rx="11" fill="#b9854a" stroke="#8a5c2c" strokeWidth="2" /><rect x="68" y="161" width="264" height="6" rx="3" fill="#e6bb7c" /><rect x="40" y="164" width="30" height="10" rx="5" fill="#8a5c2c" /><rect x="330" y="164" width="30" height="10" rx="5" fill="#8a5c2c" /></g>
              <rect x="130" y="270" width="140" height="8" rx="4" fill="#00000040" /><rect x="130" y="270" width={140 * g.roll} height="8" rx="4" fill="#ffd34e" />
            </g>
          )}

          {sd === 4 && (
            <g>
              <g filter="url(#ckshadow)"><rect x="30" y="50" width="340" height="230" rx="14" fill="#dca66a" /><ellipse cx="200" cy="160" rx="150" ry="100" fill="url(#ckdough)" stroke="#c49a5c" strokeWidth="2" /></g>
              {g.cookies.map((c, i) => <path key={`h${i}`} d={shapeD(c.shape, 27)} transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`} fill="rgba(120,80,30,.28)" stroke="rgba(120,80,30,.4)" strokeWidth="1.5" />)}
              {g.cookies.map((c, i) => { const a = clamp((g.t - c.born) / 0.35, 0, 1); return <g key={i} transform={`translate(${-3 * a} ${-7 * a})`}><Cookie c={c} level={0} r={26} /></g>; })}
              {g.cookies.length === 0 && <text x="200" y="165" textAnchor="middle" className="ck3-hint">tap the dough</text>}
              {py > 40 && py < 290 && (
                <g transform={`translate(${P(px)} ${P(py - 8 * g.press)}) scale(${1 - 0.1 * g.press})`} style={{ pointerEvents: 'none' }} opacity=".92">
                  <path d={shapeD(SHAPES[g.shape], 30)} fill="rgba(255,255,255,.12)" stroke="#b9c4cf" strokeWidth="6" strokeLinejoin="round" /><path d={shapeD(SHAPES[g.shape], 30)} fill="none" stroke="#eef3f8" strokeWidth="2.5" strokeLinejoin="round" />
                </g>
              )}
            </g>
          )}

          {sd === 5 && (
            <g filter="url(#ckshadow)">
              <rect x="40" y="20" width="320" height="262" rx="22" fill="url(#ckoven)" stroke="#6b7480" strokeWidth="3" />
              {[0, 1, 2].map((i) => <circle key={i} cx={100 + i * 100} cy="46" r="11" fill="#4b525c" stroke="#2c3138" strokeWidth="2" />)}
              <rect x="70" y="72" width="260" height="170" rx="14" fill="#21140e" stroke="#4b525c" strokeWidth="5" />
              <rect x="78" y="80" width="244" height="154" rx="9" fill="url(#ckglow)" opacity={g.baking || g.res ? 1 : 0.35} />
              <rect x="86" y="178" width="228" height="5" fill="#2c3138" /><rect x="86" y="130" width="228" height="5" fill="#2c3138" />
              {g.cookies.slice(0, 8).map((c, i) => <Cookie key={i} c={{ ...c, x: 118 + (i % 4) * 54, y: i < 4 ? 118 : 166, rot: 0, strokes: [], spr: [] }} level={lvl} r={16} />)}
              <rect x="70" y="258" width="260" height="8" rx="4" fill="#00000050" /><rect x="70" y="258" width={260 * (g.bakeT / BAKE)} height="8" rx="4" fill={g.bakeT < GOLD[0] ? '#7fd0ff' : g.bakeT <= GOLD[1] ? '#ffd34e' : '#d9344c'} />
              <rect x={70 + 260 * (GOLD[0] / BAKE)} y="254" width={260 * ((GOLD[1] - GOLD[0]) / BAKE)} height="16" rx="3" fill="none" stroke="#ffe08a" strokeWidth="2.5" />
            </g>
          )}

          {(sd === 6 || sd === 7) && (
            <g>
              <g filter="url(#ckshadow)"><ellipse cx="200" cy={sd === 6 ? 150 : 170} rx="185" ry={sd === 6 ? 128 : 118} fill="#f4efe6" stroke="#cfc4ae" strokeWidth="3" />{sd === 6 && <ellipse cx="200" cy="150" rx="160" ry="104" fill="none" stroke="#c9354c" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" />}</g>
              {g.cookies.map((c, i) => <g key={i} style={{ cursor: 'pointer' }} onPointerDown={sd === 7 ? (e) => { e.stopPropagation(); sfx.pop?.(); cheer(); burst(c.px, c.py, ['#ff7f9c', '#ffd34e'], 10, 60); G.current.ci = i; } : undefined}><Cookie c={{ ...c, x: c.px, y: c.py }} level={g.bake} r={sd === 6 ? rr : 34} /></g>)}
              {sd === 7 && [0, 1, 2].map((i) => <path key={i} className="ck3-steam" style={{ animationDelay: `${i * 0.7}s` }} d={`M${150 + i * 50} 120 q-8 -16 0 -30 q8 -14 0 -28`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />)}
              {sd === 6 && py > 20 && (g.tool < 5 ? (
                <g transform={`translate(${P(px)} ${P(py)}) rotate(14)`} style={{ pointerEvents: 'none' }}><path d="M0 0 L-6 -14 L-26 -60 Q-6 -76 16 -62 L10 -16Z" fill={ICING[g.tool]} stroke="#00000030" strokeWidth="2" /><path d="M-14 -34 Q-2 -28 10 -36 M-18 -48 Q-4 -42 12 -50" stroke="#00000020" strokeWidth="2" fill="none" /><path d="M0 0 L-3 -8 L3 -8Z" fill="#fff" /></g>
              ) : (
                <g transform={`translate(${P(px)} ${P(py - 34 + Math.sin(g.t * 30) * (g.down ? 4 : 0))}) rotate(${g.down ? 150 + Math.sin(g.t * 30) * 12 : 160})`} style={{ pointerEvents: 'none' }}><rect x="-14" y="-26" width="28" height="44" rx="8" fill="#cfe8ff" opacity=".85" stroke="#9cc3e6" strokeWidth="2" /><rect x="-16" y="-34" width="32" height="10" rx="4" fill="#c9354c" />{SPR.map((c, i) => <rect key={i} x={-8 + (i % 3) * 7} y={-8 + (i % 2) * 12} width="5" height="2.4" rx="1" fill={c} />)}</g>
              ))}
            </g>
          )}

          {g.parts.map((q, i) => <circle key={i} cx={P(q.x)} cy={P(q.y)} r={q.r} fill={q.c} opacity={1 - q.t / q.life} />)}
        </svg>

        {toast && <div className="ck3-toast" key={toast.k}>{toast.t}</div>}

        {sd === 4 && (
          <div className="ck3-bar">{SHAPES.map((sh, i) => (
            <button type="button" key={sh} className={g.shape === i ? 'on' : ''} onClick={() => { sfx.pick?.(); g.shape = i; }} aria-label={`${sh} cutter`}><svg viewBox="-34 -34 68 68"><path d={shapeD(sh, 22)} fill="none" stroke={g.shape === i ? '#ffe08a' : '#cfd8e2'} strokeWidth="6" strokeLinejoin="round" /></svg></button>
          ))}{n >= 4 && <button type="button" className="go" onClick={() => { cheer(); g.grade.push(n >= 8 ? 3 : n >= 7 ? 2 : 2); g.step = 5; g.bakeT = 0; }}>to the oven →</button>}</div>
        )}
        {sd === 5 && !g.res && <div className="ck3-bar">{!g.baking ? <button type="button" className="go" onClick={oven}>slide them in</button> : <button type="button" className="go big" onClick={out}>Out!</button>}</div>}
        {sd === 5 && g.res && !toast && (
          <div className="ck3-bar">{g.res !== 'golden' && <button type="button" onClick={retry}>bake again</button>}<button type="button" className="go" onClick={keep}>{g.res === 'golden' ? 'let’s decorate →' : 'keep them →'}</button></div>
        )}
        {sd === 6 && (
          <div className="ck3-bar">
            {ICING.map((c, i) => <button type="button" key={c} className={`sw${g.tool === i ? ' on' : ''}`} style={{ '--c': c }} onClick={() => { sfx.pick?.(); g.tool = i; }} aria-label="icing" />)}
            <button type="button" className={`sp${g.tool === 5 ? ' on' : ''}`} onClick={() => { sfx.pick?.(); g.tool = 5; }} aria-label="sprinkles">✦</button>
            {marked >= Math.ceil(n / 2) && <button type="button" className="go" onClick={serve}>ta-da! →</button>}
          </div>
        )}
        {sd === 7 && (
          <>
            <div className="ck2-final" role="status"><div className="ck2-stars big">{[1, 2, 3].map((i) => <span key={i} className={i <= rating ? 'on' : ''} style={{ '--d': `${i * 0.2}s` }}>★</span>)}</div><strong>{rating === 3 ? 'Master baker!' : rating === 2 ? 'Lovely batch!' : 'Delicious anyway!'}</strong><small>Tap a cookie. Then eat it.</small></div>
            <MilestoneNote text={text} at={g.ci ?? -1} label="inside the cookie" />
            <button type="button" className="fx-btn top-btn" style={{ top: 'auto', bottom: 'calc(max(18px,env(safe-area-inset-bottom)) + 12px)' }} onClick={again}>bake again</button>
            <LeaveNote onWish={onWish} game="baking cookies" /><EndNotes text={text} fallback="Warm cookies. Cold nose. You." sign={sign || 'me'} />
          </>
        )}
      </div>
    </div>
  );
}
