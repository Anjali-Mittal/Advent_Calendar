import { useRef, useState, useEffect } from 'react';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { MilestoneNote, LeaveNote } from './NoteBits';
import { standing } from './figures';

// Cozy kitchen storybook. SVG art, big simple gestures: tap, swipe, circle.
const STEPS = [
  ['Mix the dough', 'Tap each ingredient. Then stir in circles.'],
  ['Roll it out', 'Swipe the rolling pin up and down.'],
  ['Cut the shapes', 'Pick a cutter. Tap the dough. Six or more.'],
  ['Bake them', 'Tap Out! when they glow golden.'],
  ['Ice and sprinkle', 'Pick a topping. Tap or drag on cookies.'],
];
const ING = [
  { id: 'flour', x: 62, label: 'flour' }, { id: 'egg', x: 138, label: 'egg' },
  { id: 'sugar', x: 262, label: 'sugar' }, { id: 'butter', x: 338, label: 'butter' },
];
const SHAPES = ['star', 'heart', 'tree', 'round', 'ginger'];
const ICING = ['#ffffff', '#ff9db8', '#d9344c', '#3f9b62', '#4a9fd8'];
const SPR = ['#ff5d7a', '#ffd34e', '#5bc0ff', '#7ee08a', '#fff'];
const BAKE = 10, GOLD = [5, 7.2];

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
      {c.icing != null && (
        <g>
          <path d={shapeD(c.shape, r * 0.74)} fill={ICING[c.icing]} stroke="rgba(0,0,0,.14)" strokeWidth="1.2" strokeLinejoin="round" />
          <path d={shapeD(c.shape, r * 0.6)} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.6" strokeDasharray="1 5" strokeLinecap="round" />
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

function Kitchen() {
  return (
    <svg className="ck3-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ckw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a3a3f" /><stop offset="1" stopColor="#5a2230" /></linearGradient>
        <linearGradient id="cknight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101c40" /><stop offset="1" stopColor="#3b4f86" /></linearGradient>
        <linearGradient id="ckwood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c28a52" /><stop offset="1" stopColor="#8e5b32" /></linearGradient>
        <radialGradient id="cklamp" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd48a" stopOpacity=".7" /><stop offset="1" stopColor="#ffd48a" stopOpacity="0" /></radialGradient>
        <pattern id="ckpat" width="50" height="50" patternUnits="userSpaceOnUse"><circle cx="25" cy="25" r="3" fill="#ffffff10" /><circle cx="0" cy="0" r="3" fill="#ffffff10" /><circle cx="50" cy="50" r="3" fill="#ffffff10" /></pattern>
      </defs>
      <rect width="1000" height="600" fill="url(#ckw)" /><rect width="1000" height="600" fill="url(#ckpat)" />
      <rect y="360" width="1000" height="22" fill="#e9d6b4" opacity=".14" />
      <g transform="translate(445 60)">
        <rect x="-8" y="-8" width="226" height="196" rx="14" fill="#4a2a1c" /><rect width="210" height="180" rx="8" fill="url(#cknight)" />
        {[...Array(28)].map((_, i) => <circle key={i} cx={(i * 73) % 205 + 3} cy={(i * 41) % 170 + 4} r={i % 5 ? 1.2 : 2} fill="#fff" opacity={0.4 + (i % 4) * 0.15} className="ck3-tw" style={{ animationDelay: `${i * 0.2}s` }} />)}
        <circle cx="160" cy="40" r="16" fill="#fff6d6" /><circle cx="167" cy="35" r="14" fill="#101c40" opacity=".28" />
        <path d="M0 150 Q60 128 105 146 T210 138 V180 H0Z" fill="#e9f1ff" />
        <rect x="102" width="6" height="180" fill="#4a2a1c" /><rect y="86" width="210" height="6" fill="#4a2a1c" />
        <rect x="-14" y="184" width="238" height="12" rx="4" fill="#6b3f26" />
      </g>
      <g>{[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${60 + i * 62} 210)`}><rect x="-22" y="-60" width="44" height="60" rx="10" fill="#fff8e8" opacity=".12" stroke="#fff8e8" strokeOpacity=".25" strokeWidth="2" /><rect x="-26" y="-70" width="52" height="12" rx="5" fill="#e6c27c" opacity=".7" /></g>)}
        <rect x="20" y="214" width="260" height="10" rx="4" fill="#4a2a1c" /></g>
      <g transform="translate(790 60)"><rect width="180" height="160" rx="12" fill="#3d2218" /><rect x="14" y="14" width="152" height="132" rx="8" fill="#201008" />
        <ellipse cx="90" cy="120" rx="52" ry="12" fill="#ff8a3a" opacity=".5" className="ck3-fire" /><path d="M60 126 Q72 70 90 100 Q96 64 112 94 Q124 78 124 126Z" fill="#ffb347" className="ck3-fire" /><path d="M76 126 Q86 92 94 110 Q102 88 112 126Z" fill="#fff1a8" className="ck3-fire" /></g>
      <path d="M0 78 Q250 130 500 86 T1000 78" fill="none" stroke="#2a1a12" strokeWidth="3" />
      {[...Array(14)].map((_, i) => { const x = 35 + i * 71; const y = 92 + Math.sin(i * 0.9) * 14 + (i % 2) * 4; return <g key={i}><circle cx={x} cy={y} r="22" fill="url(#cklamp)" /><circle cx={x} cy={y} r="5.5" fill={['#ffd37a', '#ff8fa8', '#9fe3ff', '#ffe9a6'][i % 4]} className="ck3-tw" style={{ animationDelay: `${i * 0.3}s` }} /></g>; })}
      <rect y="440" width="1000" height="160" fill="url(#ckwood)" />
      {[...Array(10)].map((_, i) => <path key={i} d={`M${i * 100 + 20} 450 V600`} stroke="#6b3f26" strokeOpacity=".35" strokeWidth="2" />)}
      <rect y="436" width="1000" height="10" fill="#e9c58f" opacity=".6" />
    </svg>
  );
}

const fresh = () => ({ step: 0, added: [], stir: 0, roll: 0, cookies: [], shape: 0, bake: 0, baking: false, res: '', tool: 0, ci: -1, grade: [] });
const rnd = (a, b) => a + Math.random() * (b - a);

export function CookieBake({ text, sign, onWish }) {
  const [s, setS] = useState(fresh);
  const [bakeT, setBakeT] = useState(0);
  const [toast, setToast] = useState(null);
  const [fx, setFx] = useState([]);
  const svg = useRef(null), D = useRef({ down: false, last: null, ang: null }), SR = useRef(s);
  SR.current = s;
  const up = (p) => setS((o) => ({ ...o, ...(typeof p === 'function' ? p(o) : p) }));
  const say = (t, ms = 1300) => { setToast({ t, k: Math.random() }); setTimeout(() => setToast((x) => (x && x.t === t ? null : x)), ms); };
  const burst = (x, y, kind = 'puff') => { const k = Math.random(); setFx((f) => [...f.slice(-14), { x, y, kind, k }]); setTimeout(() => setFx((f) => f.filter((q) => q.k !== k)), 900); };
  const pt = (e) => { const el = svg.current; const m = el.getScreenCTM(); const p = el.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(m.inverse()); return [q.x, q.y]; };

  // bake clock
  useEffect(() => {
    if (!(s.step === 3 && s.baking)) return undefined;
    const t0 = performance.now(); let raf;
    const loop = () => { const v = Math.min(BAKE, (performance.now() - t0) / 1000); setBakeT(v); if (v < BAKE) raf = requestAnimationFrame(loop); else { sfx.no?.(); up({ baking: false, res: 'dark' }); } };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [s.step, s.baking]);

  // the two of us, cooking in the corners
  const fig = useRef({ at: -9 });
  const ref = useCanvasScene(({ ctx: g, w, h }) => ({
    frame(t) {
      g.clearRect(0, 0, w, h);
      if (w < 720) return;
      const rk = Math.max(0, 1 - (t - fig.current.at) / 1.4), bob = -Math.abs(Math.sin((t - fig.current.at) * 9)) * 22 * rk;
      standing(g, 'her', w * 0.1, h + 6 + bob, 0.3 * (h / 700), t, { happy: rk > 0 });
      standing(g, 'him', w * 0.9, h + 6 + bob * 0.8, 0.3 * (h / 700), t, { happy: rk > 0 });
    },
  }), []);
  const cheer = () => { fig.current.at = performance.now() / 1000; };

  const done = (n, msg) => { sfx.chime?.(); cheer(); say(msg || ['', 'Good try!', 'Great!', 'Perfect!'][n], 1500); };
  const nextStep = (n) => setTimeout(() => up((o) => ({ step: o.step + 1 })), n || 1200);

  // ---- step 0
  const addIng = (id, x) => {
    if (s.step !== 0 || s.added.includes(id)) return;
    sfx.pour?.(); sfx.pop?.(); burst(200, 180, 'flour');
    up((o) => ({ added: [...o.added, id] }));
    setTimeout(() => sfx.pop?.(), 280); void x;
  };
  const stirMove = (e) => {
    const o = SR.current; if (o.step !== 0 || o.added.length < 4 || o.stir >= 1) return;
    const [x, y] = pt(e); const a = Math.atan2(y - 196, x - 200); const d = D.current;
    if (d.ang != null) { let da = a - d.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; const n = Math.min(1, o.stir + Math.abs(da) / (Math.PI * 2 * 3.2)); if (Math.abs(da) > 0.05 && Math.random() < 0.15) sfx.pipe?.(); up({ stir: n }); if (n >= 1) { done(3, 'Silky dough!'); nextStep(); } }
    d.ang = a; d.sp = [x, y];
  };
  // ---- step 1
  const rollMove = (e) => {
    const o = SR.current; if (o.step !== 1 || o.roll >= 1) return;
    const [, y] = pt(e); const d = D.current;
    if (d.ly != null) { const n = Math.min(1, o.roll + Math.abs(y - d.ly) / 520); if (Math.random() < 0.1) { sfx.thud?.(); burst(rnd(110, 290), rnd(120, 220), 'flour'); } up({ roll: n }); if (n >= 1) { done(3, 'Smooth and even!'); nextStep(); } }
    d.ly = y; d.py = y;
  };
  // ---- step 2
  const cut = (e) => {
    const o = SR.current; if (o.step !== 2 || o.cookies.length >= 8) return;
    const [x, y] = pt(e);
    if (((x - 200) / 150) ** 2 + ((y - 160) / 100) ** 2 > 1) return;
    if (o.cookies.some((c) => Math.hypot(c.x - x, c.y - y) < 36)) { sfx.no?.(); return; }
    sfx.pop?.(); burst(x, y, 'flour');
    const shape = SHAPES[o.shape];
    const c = { x, y, shape, rot: rnd(-14, 14), dots: [...Array(5)].map(() => [rnd(-0.6, 0.6), rnd(-0.6, 0.6)]), icing: null, spr: [], born: Date.now() };
    up({ cookies: [...o.cookies, c] });
    if (o.cookies.length + 1 === 6) say('Six! Add more or bake.', 1400);
  };
  // ---- step 3
  const oven = () => { if (s.res) return; sfx.whoosh?.(); up({ baking: true }); setBakeT(0); };
  const out = () => {
    if (!s.baking) return; sfx.bell?.();
    const v = bakeT; const res = v < GOLD[0] ? 'raw' : v <= GOLD[1] ? 'golden' : 'dark';
    up((o) => ({ baking: false, res, bake: v / BAKE, grade: [...o.grade, res === 'golden' ? 3 : 1] }));
    if (res === 'golden') { done(3, 'Golden. Perfect.'); } else say(res === 'raw' ? 'Still doughy…' : 'A bit dark…', 1500);
  };
  const retry = () => { setBakeT(0); up({ res: '', baking: false }); };
  const keep = () => { up((o) => ({ step: 4, bake: o.bake || bakeT / BAKE, res: '' })); };
  // ---- step 4
  const decorate = (i, e) => {
    const o = SR.current; if (o.step !== 4) return;
    const c = o.cookies[i]; const next = o.cookies.map((q, j) => {
      if (j !== i) return q;
      if (o.tool < 5) return { ...q, icing: o.tool };
      if (q.spr.length > 40) return q;
      const [x, y] = pt(e); const r = 38; const bx = (x - q.x) / r, by = (y - q.y) / r;
      return { ...q, spr: [...q.spr, [Math.max(-0.8, Math.min(0.8, bx + rnd(-0.1, 0.1))), Math.max(-0.8, Math.min(0.8, by + rnd(-0.1, 0.1))), SPR[(Math.random() * 5) | 0], rnd(0, 180)]] };
    });
    if (o.tool < 5 && c.icing === o.tool) return;
    sfx[o.tool < 5 ? 'pipe' : 'pop']?.(); burst(c.x, c.y, o.tool < 5 ? 'heart' : 'spark'); cheer();
    up({ cookies: next });
  };
  const decorated = s.cookies.filter((c) => c.icing != null || c.spr.length).length;
  const serve = () => { sfx.jingle?.(); cheer(); up({ step: 5 }); };
  const again = () => { setBakeT(0); setS(fresh()); };

  const sd = s.step, lvl = sd >= 3 ? (sd === 3 ? (s.res || s.baking ? bakeT / BAKE : 0) : s.bake) : 0;
  const stars = s.grade.reduce((a, b) => a + b, 0);
  const rating = stars >= 3 ? 3 : stars >= 1 ? 2 : 1;
  const stirDone = s.stir >= 1;

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame ck3">
        <Kitchen />
        <canvas ref={ref} className="ck3-fig" aria-hidden="true" />
        {sd < 5 && (
          <div className="ck2-banner">
            <b className="ck2-n">{sd + 1}</b>
            <div><h3>{STEPS[sd][0]}</h3><p>{STEPS[sd][1]}</p></div>
          </div>
        )}
        <svg ref={svg} className="ck3-stage" viewBox="0 0 400 300" style={{ touchAction: 'none' }}
          onPointerDown={(e) => { D.current = { down: true, ang: null, ly: null }; if (e.target.setPointerCapture) try { e.target.setPointerCapture(e.pointerId); } catch { /* */ } if (sd === 2) cut(e); }}
          onPointerMove={(e) => { if (!D.current.down) return; if (sd === 0) stirMove(e); if (sd === 1) rollMove(e); }}
          onPointerUp={() => { D.current = { down: false, ang: null, ly: null }; }} onPointerCancel={() => { D.current = { down: false }; }}>
          <defs>
            <radialGradient id="ckdough" cx=".4" cy=".35" r=".8"><stop offset="0" stopColor="#f6e2b6" /><stop offset="1" stopColor="#dcb678" /></radialGradient>
            <linearGradient id="ckbowl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fb7c9" /><stop offset="1" stopColor="#3b7a92" /></linearGradient>
            <linearGradient id="ckoven" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9dde3" /><stop offset="1" stopColor="#8e97a3" /></linearGradient>
            <radialGradient id="ckglow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffb347" stopOpacity=".95" /><stop offset="1" stopColor="#ff7a2a" stopOpacity=".1" /></radialGradient>
            <filter id="ckshadow"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1a0a05" floodOpacity=".45" /></filter>
          </defs>

          {sd === 0 && (
            <g>
              {ING.map(({ id, x, label }) => {
                const gone = s.added.includes(id);
                return (
                  <g key={id} className={`ck3-ing${gone ? ' gone' : ''}`} style={{ transform: gone ? `translate(${200 - x}px,110px) scale(.5)` : 'none' }} onPointerDown={(e) => { e.stopPropagation(); addIng(id, x); }}>
                    <g transform={`translate(${x} 70)`} filter="url(#ckshadow)"><Icon id={id} /></g>
                    {!gone && <text x={x} y="108" textAnchor="middle" className="ck3-lbl">{label}</text>}
                  </g>
                );
              })}
              <g filter="url(#ckshadow)">
                <ellipse cx="200" cy="230" rx="98" ry="22" fill="#1a0a05" opacity=".3" />
                <path d="M92 168 Q96 258 200 262 Q304 258 308 168Z" fill="url(#ckbowl)" />
                <path d="M110 190 Q118 250 160 258" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="6" strokeLinecap="round" />
                <ellipse cx="200" cy="168" rx="108" ry="28" fill="#2f6479" />
                <ellipse cx="200" cy="172" rx="98" ry="22" fill={s.added.length ? mix('#f7efd9', '#d9b377', s.added.length / 4) : '#1f4a5c'} />
                {stirDone && <ellipse cx="200" cy="168" rx="70" ry="14" fill="#f2deb0" />}
                {s.added.includes('egg') && <circle cx="214" cy="170" r="10" fill="#ffc83c" opacity={stirDone ? 0 : 1} />}
              </g>
              {s.added.length === 4 && (
                <g>
                  <path d={`M${200 + Math.cos(s.stir * 18) * 48} ${172 + Math.sin(s.stir * 18) * 10} L${200 + Math.cos(s.stir * 18) * 62 + 30} 60`} stroke="#c9985a" strokeWidth="9" strokeLinecap="round" />
                  <ellipse cx={200 + Math.cos(s.stir * 18) * 48} cy={172 + Math.sin(s.stir * 18) * 10} rx="13" ry="7" fill="#b07c42" />
                  <path d="M120 176A82 22 0 1 1 280 176" fill="none" stroke="#ffe08a" strokeOpacity=".55" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
                  <rect x="130" y="284" width="140" height="8" rx="4" fill="#00000040" /><rect x="130" y="284" width={140 * s.stir} height="8" rx="4" fill="#ffd34e" />
                </g>
              )}
            </g>
          )}

          {sd === 1 && (
            <g filter="url(#ckshadow)">
              <rect x="30" y="70" width="340" height="180" rx="14" fill="#dca66a" /><rect x="30" y="70" width="340" height="14" rx="7" fill="#f0c58c" />
              <ellipse cx="200" cy="165" rx={lerp(40, 150, s.roll)} ry={lerp(30, 88, s.roll)} fill="url(#ckdough)" stroke="#c49a5c" strokeWidth="2" />
              <ellipse cx="190" cy="150" rx={lerp(20, 90, s.roll)} ry={lerp(12, 40, s.roll)} fill="#fff" opacity=".18" />
              {(() => { const y = Math.max(100, Math.min(230, D.current.py != null ? D.current.py : 140)); return (
                <g transform={`translate(0 ${y - 165})`} className="ck3-pin"><rect x="62" y="158" width="276" height="22" rx="11" fill="#b9854a" stroke="#8a5c2c" strokeWidth="2" /><rect x="68" y="161" width="264" height="6" rx="3" fill="#e6bb7c" /><rect x="40" y="164" width="30" height="10" rx="5" fill="#8a5c2c" /><rect x="330" y="164" width="30" height="10" rx="5" fill="#8a5c2c" /></g>); })()}
              <rect x="130" y="284" width="140" height="8" rx="4" fill="#00000040" /><rect x="130" y="284" width={140 * s.roll} height="8" rx="4" fill="#ffd34e" />
            </g>
          )}

          {sd === 2 && (
            <g>
              <g filter="url(#ckshadow)"><rect x="30" y="50" width="340" height="230" rx="14" fill="#dca66a" />
                <ellipse cx="200" cy="160" rx="150" ry="100" fill="url(#ckdough)" stroke="#c49a5c" strokeWidth="2" /></g>
              {s.cookies.map((c, i) => <g key={i} className="ck3-pop"><Cookie c={c} level={0} r={26} /></g>)}
              {s.cookies.length === 0 && <text x="200" y="165" textAnchor="middle" className="ck3-hint">tap the dough</text>}
            </g>
          )}

          {sd === 3 && (
            <g filter="url(#ckshadow)">
              <rect x="40" y="20" width="320" height="262" rx="22" fill="url(#ckoven)" stroke="#6b7480" strokeWidth="3" />
              {[0, 1, 2].map((i) => <circle key={i} cx={100 + i * 100} cy="46" r="11" fill="#4b525c" stroke="#2c3138" strokeWidth="2" />)}
              <rect x="70" y="72" width="260" height="170" rx="14" fill="#21140e" stroke="#4b525c" strokeWidth="5" />
              <rect x="78" y="80" width="244" height="154" rx="9" fill="url(#ckglow)" opacity={s.baking || (s.res && true) ? 1 : 0.35} />
              <rect x="86" y="178" width="228" height="5" fill="#2c3138" /><rect x="86" y="130" width="228" height="5" fill="#2c3138" />
              {s.cookies.slice(0, 8).map((c, i) => <Cookie key={i} c={{ ...c, x: 118 + (i % 4) * 54, y: i < 4 ? 118 : 166, rot: 0 }} level={lvl} r={16} />)}
              <rect x="70" y="258" width="260" height="8" rx="4" fill="#00000050" /><rect x="70" y="258" width={260 * (bakeT / BAKE)} height="8" rx="4" fill={bakeT < GOLD[0] ? '#7fd0ff' : bakeT <= GOLD[1] ? '#ffd34e' : '#d9344c'} />
              <rect x={70 + 260 * (GOLD[0] / BAKE)} y="254" width={260 * ((GOLD[1] - GOLD[0]) / BAKE)} height="16" rx="3" fill="none" stroke="#ffe08a" strokeWidth="2.5" />
            </g>
          )}

          {sd === 4 && (
            <g>
              <g filter="url(#ckshadow)"><ellipse cx="200" cy="150" rx="185" ry="128" fill="#f4efe6" stroke="#cfc4ae" strokeWidth="3" /><ellipse cx="200" cy="150" rx="160" ry="104" fill="none" stroke="#c9354c" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" /></g>
              {s.cookies.map((c, i) => { const n = s.cookies.length, a = (i / n) * Math.PI * 2 - 1.2, rr = n > 5 ? 82 : 60; const pos = { ...c, x: 200 + Math.cos(a) * rr * 1.45 * (n > 3 ? 1 : 0.6), y: 150 + Math.sin(a) * rr * 0.9, rot: c.rot }; return (
                <g key={i} onPointerDown={(e) => { e.stopPropagation(); decorate(i, e); }} onPointerMove={(e) => { if (e.buttons && s.tool === 5) decorate(i, e); }} style={{ cursor: 'pointer' }}><Cookie c={pos} level={s.bake} r={38} /></g>); })}
            </g>
          )}

          {sd === 5 && (
            <g>
              <g filter="url(#ckshadow)"><ellipse cx="200" cy="170" rx="185" ry="118" fill="#f4efe6" stroke="#cfc4ae" strokeWidth="3" /></g>
              {s.cookies.map((c, i) => { const n = s.cookies.length, a = (i / n) * Math.PI * 2 - 1.2, pos = { ...c, x: 200 + Math.cos(a) * 112, y: 172 + Math.sin(a) * 66 }; return (
                <g key={i} onPointerDown={(e) => { e.stopPropagation(); sfx.pop?.(); cheer(); burst(pos.x, pos.y, 'heart'); up({ ci: i }); }} style={{ cursor: 'pointer' }}><Cookie c={pos} level={s.bake} r={34} /></g>); })}
              {[0, 1, 2].map((i) => <path key={i} className="ck3-steam" style={{ animationDelay: `${i * 0.7}s` }} d={`M${150 + i * 50} 120 q-8 -16 0 -30 q8 -14 0 -28`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />)}
            </g>
          )}

          {fx.map((f) => (
            <g key={f.k} transform={`translate(${f.x} ${f.y})`}>
              {[...Array(8)].map((_, i) => { const a = (i / 8) * Math.PI * 2; return <circle key={i} r={f.kind === 'heart' ? 4 : 3} fill={f.kind === 'flour' ? '#fff' : f.kind === 'heart' ? '#ff7f9c' : SPR[i % 5]} className="ck3-bit" style={{ '--dx': `${Math.cos(a) * 34}px`, '--dy': `${Math.sin(a) * 28 - 10}px` }} />; })}
            </g>
          ))}
        </svg>

        {toast && <div className="ck3-toast" key={toast.k}>{toast.t}</div>}

        {sd === 0 && <p className="ck3-tip">{s.added.length < 4 ? `${s.added.length} / 4 added` : stirDone ? '' : 'Drag around the bowl'}</p>}
        {sd === 2 && (
          <div className="ck3-bar">{SHAPES.map((sh, i) => (
            <button type="button" key={sh} className={s.shape === i ? 'on' : ''} onClick={() => { sfx.pick?.(); up({ shape: i }); }} aria-label={`${sh} cutter`}><svg viewBox="-34 -34 68 68"><path d={shapeD(sh, 22)} fill="none" stroke={s.shape === i ? '#ffe08a' : '#cfd8e2'} strokeWidth="6" strokeLinejoin="round" /></svg></button>
          ))}{s.cookies.length >= 6 && <button type="button" className="go" onClick={() => { cheer(); up({ step: 3 }); setBakeT(0); }}>to the oven →</button>}</div>
        )}
        {sd === 3 && !s.res && <div className="ck3-bar">{!s.baking ? <button type="button" className="go" onClick={oven}>slide them in</button> : <button type="button" className="go big" onClick={out}>Out!</button>}</div>}
        {sd === 3 && s.res && !toast && (
          <div className="ck3-bar">{s.res !== 'golden' && <button type="button" onClick={retry}>bake again</button>}<button type="button" className="go" onClick={keep}>{s.res === 'golden' ? 'let’s decorate →' : 'keep them →'}</button></div>
        )}
        {sd === 4 && (
          <div className="ck3-bar">
            {ICING.map((c, i) => <button type="button" key={c} className={`sw${s.tool === i ? ' on' : ''}`} style={{ '--c': c }} onClick={() => { sfx.pick?.(); up({ tool: i }); }} aria-label="icing" />)}
            <button type="button" className={`sp${s.tool === 5 ? ' on' : ''}`} onClick={() => { sfx.pick?.(); up({ tool: 5 }); }} aria-label="sprinkles">✦</button>
            {decorated >= Math.ceil(s.cookies.length / 2) && <button type="button" className="go" onClick={serve}>ta-da! →</button>}
          </div>
        )}
        {sd === 5 && (
          <>
            <div className="ck2-final" role="status"><div className="ck2-stars big">{[1, 2, 3].map((i) => <span key={i} className={i <= rating ? 'on' : ''} style={{ '--d': `${i * 0.2}s` }}>★</span>)}</div><strong>{rating === 3 ? 'Master baker!' : rating === 2 ? 'Lovely batch!' : 'Delicious anyway!'}</strong><small>Tap a cookie. Then eat it.</small></div>
            <MilestoneNote text={text} at={s.ci} label="inside the cookie" />
            <button type="button" className="fx-btn top-btn" style={{ top: 'auto', bottom: 'calc(max(18px,env(safe-area-inset-bottom)) + 12px)', top: 'auto' }} onClick={again}>bake again</button>
            <LeaveNote onWish={onWish} game="baking cookies" /><EndNotes text={text} fallback="Warm cookies. Cold nose. You." sign={sign || 'me'} />
          </>
        )}
      </div>
    </div>
  );
}
