import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { MilestoneNote, LeaveNote } from './NoteBits';
import { standing } from './figures';
import { Kitchen } from './CookieBake';

// Hands-on gift wrapping: snip, fold, tape, ribbon, bow, tag. Three gifts.
const RIB = ['#ffd34e', '#d9344c', '#ffffff'];
const PH = {
  cut: ['Cut the paper', 'Hold and drag the scissors down the dotted line.'],
  fold: ['Fold the paper', 'Drag each side over the box.'],
  tape: ['Tape it shut', 'Tap the middle.'],
  ribbon: ['Tie the ribbon', 'Drag down. Then drag across.'],
  bow: ['Add the bow', 'Drag the bow onto the ribbon.'],
  tag: ['Stick the tag', 'Tap the tag.'],
  send: ['Wrapped!', ''],
};
const TIP = { cut: 'Follow the dotted line', fold: 'Drag from the left. Then from the right', tape: 'Tap the middle', ribbon: 'Drag down, then across', bow: 'Drag the bow onto the crossing', tag: 'Tap the tag', send: '' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const P = (n) => +n.toFixed(1);
const MSG = ['', 'Good try!', 'Great!', 'Perfect!'];

const mk = () => ({
  gi: 0, ph: 'cut', t: 0, p: [200, 150], down: false, parts: [], gg: [], grades: [], lock: false, fin: false,
  cutY: 40, stray: 0, strip: -1, a: 0, b: 0, ad: 0, bd: 0, side: 0, tape: -1, rv: 0, rh: 0, rvd: 0, rhd: 0,
  bow: { x: 70, y: 262, hx: 70, hy: 262, placed: false, t0: 0, d: 99 }, tag: { placed: false, t0: 0 }, send: -1, ci: -1,
});
const fresh = (s) => ({ ...mk(), gi: s.gi, grades: s.grades, parts: s.parts });

function Bow({ c, s = 1 }) {
  const dark = c === '#ffffff' ? '#cfd8e2' : 'rgba(0,0,0,.25)';
  return (
    <g transform={`scale(${s})`}>
      <path d="M0 0 L-16 30 L-6 26 L0 34Z" fill={c} stroke={dark} strokeWidth="1.5" /><path d="M0 0 L16 30 L6 26 L0 34Z" fill={c} stroke={dark} strokeWidth="1.5" />
      <ellipse cx="-20" cy="-6" rx="22" ry="13" transform="rotate(-24 -20 -6)" fill={c} stroke={dark} strokeWidth="2" /><ellipse cx="20" cy="-6" rx="22" ry="13" transform="rotate(24 20 -6)" fill={c} stroke={dark} strokeWidth="2" />
      <ellipse cx="-20" cy="-7" rx="12" ry="5" transform="rotate(-24 -20 -7)" fill="#fff" opacity=".35" /><ellipse cx="20" cy="-7" rx="12" ry="5" transform="rotate(24 20 -7)" fill="#fff" opacity=".35" />
      <circle r="8" fill={c} stroke={dark} strokeWidth="2" /><circle cx="-2" cy="-2" r="3" fill="#fff" opacity=".5" />
    </g>
  );
}
function Tag({ big }) {
  return (<g transform={big ? 'scale(1.3)' : ''}><path d="M0 -14 L-13 -6 L-13 16 Q-13 20 -9 20 L9 20 Q13 20 13 16 L13 -6Z" fill="#fff6e0" stroke="#c9a874" strokeWidth="2" /><circle cy="-6" r="3" fill="#5a2230" opacity=".5" /><path d="M0 12 q-7 -5 -7 -9 q0 -5 7 -1 q7 -4 7 1 q0 4 -7 9Z" fill="#d9344c" /></g>);
}

function Pkg({ k, a = 1, b = 1, tape, rv = 1, rh = 1, bow, tag }) {
  const f = `url(#gwp${k})`, c = RIB[k];
  return (
    <g>
      <path d="M150 62 L250 62 L270 84 L130 84Z" fill={f} /><path d="M150 62 L250 62 L270 84 L130 84Z" fill="#000" opacity=".16" />
      <path d="M150 238 L250 238 L270 216 L130 216Z" fill={f} /><path d="M150 238 L250 238 L270 216 L130 216Z" fill="#000" opacity=".16" />
      <rect x="130" y="80" width="140" height="140" rx="6" fill={f} stroke="rgba(0,0,0,.25)" strokeWidth="2" />
      <rect x="130" y="80" width="140" height="140" rx="6" fill="url(#gwsh)" />
      {a >= 1 && b >= 1 && <path d="M200 80 V220" stroke="rgba(0,0,0,.22)" strokeWidth="2" />}
      {tape > 0 && <g><rect x="187" y="72" width="26" height="156" rx="2" fill="#fff" opacity=".5" stroke="#fff" strokeOpacity=".7" /><path d="M193 76 V224" stroke="#fff" strokeOpacity=".5" strokeWidth="2" /></g>}
      {rv > 0 && <g><rect x="192" y="50" width="16" height={200 * rv} fill={c} stroke="rgba(0,0,0,.2)" /><rect x="195" y="50" width="4" height={200 * rv} fill="#fff" opacity=".4" /></g>}
      {rh > 0 && <g><rect x="70" y="142" width={260 * rh} height="16" fill={c} stroke="rgba(0,0,0,.2)" /><rect x="70" y="145" width={260 * rh} height="4" fill="#fff" opacity=".4" /></g>}
      {bow && <g transform="translate(200 150)"><Bow c={c} /></g>}
      {tag && <g transform="translate(256 100) rotate(14)"><path d="M0 -14 Q-20 -30 -36 -20" stroke="#fff6e0" strokeWidth="2" fill="none" /><Tag /></g>}
    </g>
  );
}

export function GiftWrap({ text, sign, onWish }) {
  const G = useRef(null);
  if (!G.current) G.current = mk();
  const [, tick] = useState(0);
  const [toast, setToast] = useState(null);
  const svg = useRef(null);
  const fig = useRef({ at: -9 });
  const g = G.current;
  const cheer = () => { fig.current.at = performance.now() / 1000; };
  const say = (t, ms = 1300) => { const k = Math.random(); setToast({ t, k }); setTimeout(() => setToast((x) => (x && x.k === k ? null : x)), ms); };
  const burst = (x, y, c = '#fff', n = 10, sp = 80) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; G.current.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: rnd(0.5, 0.9), t: 0, c: Array.isArray(c) ? c[i % c.length] : c, r: rnd(1.8, 3.6) }); } };
  const go = (s, ph, msg) => { s.ph = ph; s.down = false; s.side = 0; if (msg) say(msg, 900); sfx.pick?.(); };

  const update = (s, dt) => {
    s.t += dt;
    s.parts = s.parts.filter((q) => { q.t += dt; q.vy += 220 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.t < q.life; });
    const [px, py] = s.p, k = 1 - Math.exp(-14 * dt);
    s.ad += (s.a - s.ad) * k; s.bd += (s.b - s.bd) * k; s.rvd += (s.rv - s.rvd) * k; s.rhd += (s.rh - s.rhd) * k;
    if (s.ph === 'cut' && s.strip < 0) {
      if (s.down) {
        const near = Math.abs(px - 330) < 34;
        if (near && py > s.cutY - 50) { if (py > s.cutY) { s.cutY = Math.min(256, py); if (Math.random() < 0.3) { sfx.pipe?.(); burst(330, py, '#fff', 1, 30); } } } else if (s.cutY > 44) s.stray += 1;
        if (s.cutY >= 250) { s.strip = s.t; s.gg.cut = s.stray < 12 ? 3 : s.stray < 40 ? 2 : 1; sfx.whoosh?.(); cheer(); say('Snip!', 800); }
      }
    }
    if (s.ph === 'cut' && s.strip >= 0 && s.t - s.strip > 0.9) go(s, 'fold');
    if (s.ph === 'fold') {
      if (s.down && s.side) { if (s.side < 0 && s.a < 1) s.a = clamp((px - 70) / 125, 0, 1); if (s.side > 0 && s.b < 1) s.b = clamp((330 - px) / 125, 0, 1); }
      if (s.a >= 1 && s.b >= 1 && s.ad > 0.97 && s.bd > 0.97) { sfx.thud?.(); go(s, 'tape', 'Folded!'); }
    }
    if (s.ph === 'tape' && s.tape >= 0 && s.t - s.tape > 0.6) go(s, 'ribbon');
    if (s.ph === 'ribbon') {
      if (s.down) { if (s.rv < 1) s.rv = clamp((py - 55) / 170, 0, 1); else if (s.rh < 1) s.rh = clamp((px - 70) / 250, 0, 1); }
      if (s.rv >= 1 && s.rh >= 1 && s.rvd > 0.97 && s.rhd > 0.97) { sfx.chime?.(); burst(200, 150, ['#fff', RIB[s.gi % 3]], 12, 70); go(s, 'bow', 'Ribbon on!'); }
    }
    if (s.ph === 'bow') {
      const b = s.bow;
      if (!b.placed) { if (s.down && b.grab) { b.x += (px - b.x) * k; b.y += (py - b.y) * k; } else { b.x += (b.hx - b.x) * k * 0.6; b.y += (b.hy - b.y) * k * 0.6; } }
      if (b.placed && s.t - b.t0 > 0.9) go(s, 'tag');
    }
    if (s.ph === 'tag' && s.tag.placed && s.t - s.tag.t0 > 0.6) { go(s, 'send'); }
    if (s.ph === 'send' && s.send >= 0 && s.t - s.send > 1) {
      const gr = Math.round(((s.gg.cut || 2) + (s.gg.bow || 2)) / 2); s.grades.push(gr);
      if (s.gi >= 2) { s.fin = true; sfx.jingle?.(); cheer(); } else { const n = { ...mk(), gi: s.gi + 1, grades: s.grades, parts: s.parts }; Object.assign(s, n); }
    }
  };
  useEffect(() => {
    let raf, last = performance.now();
    const loop = (ms) => { update(G.current, Math.min(0.05, (ms - last) / 1000)); last = ms; tick((n) => (n + 1) % 1e6); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pt = (e) => { const el = svg.current; const m = el.getScreenCTM(); const p = el.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(m.inverse()); return [q.x, q.y]; };
  const onDown = (e) => {
    const s = G.current; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ }
    s.p = pt(e); s.down = true; const [x, y] = s.p;
    if (s.ph === 'fold') s.side = x < 200 ? -1 : 1;
    if (s.ph === 'tape' && s.tape < 0 && Math.hypot(x - 200, y - 150) < 80) { s.tape = s.t; sfx.whoosh?.(); sfx.thud?.(); burst(200, 150, '#fff', 10, 60); cheer(); }
    if (s.ph === 'bow' && !s.bow.placed) s.bow.grab = Math.hypot(x - s.bow.x, y - s.bow.y) < 70;
    if (s.ph === 'tag' && !s.tag.placed && Math.hypot(x - 330, y - 262) < 80) { s.tag = { placed: true, t0: s.t }; sfx.pop?.(); burst(256, 100, ['#ff7f9c', '#ffd34e'], 12, 60); s.ci = s.gi; }
  };
  const onMove = (e) => { G.current.p = pt(e); };
  const onUp = () => {
    const s = G.current; s.down = false;
    if (s.ph === 'fold') { if (s.side < 0 && s.a < 1) s.a = s.a > 0.85 ? 1 : 0; if (s.side > 0 && s.b < 1) s.b = s.b > 0.85 ? 1 : 0; if ((s.side < 0 && s.a === 1) || (s.side > 0 && s.b === 1)) sfx.pop?.(); s.side = 0; }
    if (s.ph === 'ribbon') { if (s.rv < 1) s.rv = s.rv > 0.88 ? 1 : 0; else if (s.rh < 1) s.rh = s.rh > 0.88 ? 1 : 0; }
    if (s.ph === 'cut' && s.strip < 0 && s.cutY < 250) { s.cutY = 40; sfx.no?.(); }
    if (s.ph === 'bow' && s.bow.grab && !s.bow.placed) {
      const d = Math.hypot(s.bow.x - 200, s.bow.y - 150); s.bow.grab = false;
      if (d < 60) { s.bow.placed = true; s.bow.t0 = s.t; s.bow.d = d; s.gg.bow = d < 20 ? 3 : d < 40 ? 2 : 1; sfx.pop?.(); sfx.chime?.(); burst(200, 150, ['#fff', '#ffd34e', RIB[s.gi % 3]], 14, 80); cheer(); say(MSG[s.gg.bow], 900); } else sfx.no?.();
    }
  };
  const toTree = () => { const s = G.current; if (s.send < 0) { s.send = s.t; sfx.whoosh?.(); burst(200, 150, ['#ffd34e', '#fff', '#ff7f9c'], 16, 90); cheer(); } };
  const again = () => { G.current = mk(); };

  const ref = useCanvasScene(({ ctx: c, w, h }) => ({
    frame(t) {
      c.clearRect(0, 0, w, h); if (w < 720) return;
      const rk = Math.max(0, 1 - (t - fig.current.at) / 1.4), bob = -Math.abs(Math.sin((t - fig.current.at) * 9)) * 22 * rk;
      standing(c, 'her', w * 0.1, h + 6 + bob, 0.3 * (h / 700), t, { happy: rk > 0 });
      standing(c, 'him', w * 0.9, h + 6 + bob * 0.8, 0.3 * (h / 700), t, { happy: rk > 0 });
    },
  }), []);

  const { ph, gi } = g;
  const [px, py] = g.p;
  const k = gi % 3;
  const wrapped = g.a >= 1 && g.b >= 1 && ph !== 'cut' && ph !== 'fold';
  const sendT = g.send >= 0 ? clamp((g.t - g.send) / 1, 0, 1) : 0;
  const avg = g.grades.length ? g.grades.reduce((a, b) => a + b, 0) / g.grades.length : 2;
  const rating = avg > 2.5 ? 3 : avg > 1.6 ? 2 : 1;
  const sheetL = 70 + g.ad * 62, sheetR = (g.strip >= 0 ? 330 : 380) - g.bd * 62;
  const f = `url(#gwp${k})`;

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame ck3">
        <Kitchen />
        <canvas ref={ref} className="ck3-fig" aria-hidden="true" />
        {!g.fin && (
          <div className="ck2-banner">
            <b className="ck2-n">{gi + 1}</b>
            <div><h3>{PH[ph][0]}</h3><p>{ph === 'send' ? `Gift ${gi + 1} of 3` : PH[ph][1]}</p></div>
          </div>
        )}
        <svg ref={svg} className="ck3-stage" viewBox="0 0 400 300" style={{ touchAction: 'none' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <defs>
            <pattern id="gwp0" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="18" height="18" fill="#c9354c" /><rect width="6" height="18" fill="#fff" opacity=".85" /></pattern>
            <pattern id="gwp1" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#2f7d5b" /><circle cx="5" cy="5" r="2.6" fill="#ffd34e" /><circle cx="15" cy="15" r="2.6" fill="#ffd34e" /></pattern>
            <pattern id="gwp2" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#3b6fb6" /><path d="M6 2 l1.6 4 4 .2 -3.2 2.6 1.1 4 -3.5 -2.3 -3.5 2.3 1.1 -4 -3.2 -2.6 4 -.2Z" fill="#fff" opacity=".9" /><circle cx="18" cy="17" r="2" fill="#fff" opacity=".8" /></pattern>
            <linearGradient id="gwsh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".2" /><stop offset="1" stopColor="#000" stopOpacity=".22" /></linearGradient>
            <filter id="ckshadow"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1a0a05" floodOpacity=".45" /></filter>
          </defs>

          {!g.fin && (
            <g>
              <g filter="url(#ckshadow)"><rect x="40" y="30" width="320" height="258" rx="16" fill="#2f6b55" stroke="#e6c27c" strokeWidth="3" /></g>
              {[...Array(7)].map((_, i) => <path key={i} d={`M${40 + (i + 1) * 40} 34 V284`} stroke="#fff" strokeOpacity=".12" />)}{[...Array(6)].map((_, i) => <path key={i} d={`M44 ${30 + (i + 1) * 36} H356`} stroke="#fff" strokeOpacity=".12" />)}
              <g transform={`translate(200 150) scale(${1 - sendT * 0.7}) translate(${sendT * 360 - 200 + 0} ${-150 - sendT * 20}) `} opacity={1 - sendT * 0.2} style={{ transformOrigin: '0 0' }}>
                <g transform="translate(0 0)">
                  {(ph === 'cut' || ph === 'fold') && !wrapped && (
                    <g>
                      <g filter="url(#ckshadow)"><rect x={sheetL} y="50" width={sheetR - sheetL} height="200" fill={f} stroke="rgba(0,0,0,.18)" strokeWidth="1.5" /></g>
                      <rect x={sheetL} y="50" width={sheetR - sheetL} height="200" fill="url(#gwsh)" />
                      <rect x="130" y="80" width="140" height="140" rx="6" fill="#e9d3a3" stroke="#b9975c" strokeWidth="2" /><path d="M130 150 H270 M200 80 V220" stroke="#b9975c" strokeWidth="2" opacity=".6" /><rect x="130" y="80" width="140" height="140" rx="6" fill="url(#gwsh)" />
                      {g.ad > 0.01 && <g><rect x="130" y="80" width={g.ad * 70} height="140" fill={f} /><rect x="130" y="80" width={g.ad * 70} height="140" fill="url(#gwsh)" /><path d={`M${130 + g.ad * 70} 80 V220`} stroke="rgba(0,0,0,.3)" strokeWidth="2" /></g>}
                      {g.bd > 0.01 && <g><rect x={270 - g.bd * 70} y="80" width={g.bd * 70} height="140" fill={f} /><rect x={270 - g.bd * 70} y="80" width={g.bd * 70} height="140" fill="url(#gwsh)" /><path d={`M${270 - g.bd * 70} 80 V220`} stroke="rgba(0,0,0,.3)" strokeWidth="2" /></g>}
                    </g>
                  )}
                  {wrapped && <Pkg k={k} a={1} b={1} tape={g.tape >= 0 ? clamp((g.t - g.tape) / 0.3, 0, 1) : 0} rv={g.rvd} rh={g.rhd} bow={g.bow.placed} tag={g.tag.placed} />}
                  {ph === 'cut' && g.strip < 0 && (
                    <g>
                      <path d="M330 38 V262" stroke="#fff" strokeWidth="3" strokeDasharray="7 7" strokeLinecap="round" className="ck3-dash" opacity=".9" />
                      {g.cutY > 44 && <path d={`M330 40 V${g.cutY}`} stroke="#00000055" strokeWidth="3" strokeLinecap="round" />}
                      {!g.down && <path d="M352 90 q14 14 0 28 m0 0 l-7 -6 m7 6 l7 -6" stroke="#ffe08a" strokeWidth="3" fill="none" strokeLinecap="round" className="ck3-tw" />}
                    </g>
                  )}
                  {g.strip >= 0 && ph === 'cut' && (() => { const q = clamp((g.t - g.strip) / 0.9, 0, 1); return <g transform={`translate(${P(q * 40)} ${P(q * q * 200)}) rotate(${P(q * 28)} 355 150)`} opacity={1 - q}><rect x="330" y="50" width="50" height="200" fill={f} /></g>; })()}
                  {ph === 'fold' && !wrapped && (g.a < 1 || g.b < 1) && (
                    <g className="ck3-tw" fill="none" stroke="#ffe08a" strokeWidth="4" strokeLinecap="round">
                      {g.a < 1 && <path d="M82 150 h30 m-9 -9 l9 9 -9 9" />}{g.b < 1 && <path d="M318 150 h-30 m9 -9 l-9 9 9 9" />}
                    </g>
                  )}
                  {ph === 'tape' && g.tape < 0 && <circle cx="200" cy="150" r="22" fill="none" stroke="#ffe08a" strokeWidth="4" strokeDasharray="4 6" className="ck3-tw" />}
                  {ph === 'ribbon' && (g.rv < 1 ? <path d="M200 60 v34 m-9 -9 l9 9 9 -9" fill="none" stroke="#ffe08a" strokeWidth="4" strokeLinecap="round" className="ck3-tw" /> : <path d="M84 150 h34 m-9 -9 l9 9 -9 9" fill="none" stroke="#ffe08a" strokeWidth="4" strokeLinecap="round" className="ck3-tw" />)}
                </g>
              </g>

              {ph === 'bow' && !g.bow.placed && (
                <g>
                  <g transform={`translate(${P(g.bow.x)} ${P(g.bow.y - 6)}) scale(${g.down && g.bow.grab ? 1.3 : 1.1})`} filter="url(#ckshadow)" style={{ pointerEvents: 'none' }}><Bow c={RIB[k]} /></g>
                  <circle cx="200" cy="150" r="30" fill="none" stroke="#ffe08a" strokeWidth="3" strokeDasharray="4 6" className="ck3-tw" />
                </g>
              )}
              {ph === 'tag' && !g.tag.placed && <g transform="translate(330 262) rotate(-8)" filter="url(#ckshadow)" className="ck3-pulse"><Tag big /></g>}

              {ph === 'cut' && (
                <g transform={`translate(${P(g.down ? px : 330)} ${P(g.down ? py : 64)}) rotate(${g.down ? 90 : 90})`} style={{ pointerEvents: 'none' }} filter="url(#ckshadow)">
                  <g transform={`rotate(${P(g.down ? Math.sin(g.t * 22) * 9 + 9 : 14)})`}><path d="M0 0 L40 -5 L40 -1Z" fill="#dfe6ee" stroke="#8e97a3" strokeWidth="1.5" /><circle cx="-10" cy="-8" r="8" fill="none" stroke="#e8554a" strokeWidth="5" /></g>
                  <g transform={`rotate(${P(g.down ? -Math.sin(g.t * 22) * 9 - 9 : -14)})`}><path d="M0 0 L40 5 L40 1Z" fill="#dfe6ee" stroke="#8e97a3" strokeWidth="1.5" /><circle cx="-10" cy="8" r="8" fill="none" stroke="#e8554a" strokeWidth="5" /></g>
                </g>
              )}
              {g.grades.map((gr, i) => (
                <g key={i} transform={`translate(${46 + i * 34} 44) scale(.14) translate(-200 -150)`}><Pkg k={i % 3} tape={1} rv={1} rh={1} bow tag /></g>
              ))}
            </g>
          )}

          {g.fin && (
            <g>
              <g filter="url(#ckshadow)"><path d="M200 22 L262 112 H230 L290 198 H250 L316 270 H84 L150 198 H110 L170 112 H138Z" fill="#1f6b46" stroke="#154d32" strokeWidth="3" strokeLinejoin="round" /></g>
              {[[160, 120], [236, 160], [170, 214], [262, 240], [118, 252], [210, 70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={['#ffd37a', '#ff8fa8', '#9fe3ff'][i % 3]} className="ck3-tw" style={{ animationDelay: `${i * 0.3}s` }} />)}
              <path d="M200 6 l5 12 13 1 -10 9 3 13 -11 -7 -11 7 3 -13 -10 -9 13 -1Z" fill="#ffd34e" transform="translate(0 4)" className="ck3-tw" />
              {[0, 1, 2].map((i) => <g key={i} transform={`translate(${100 + i * 100} 266) scale(.3) translate(-200 -150)`} filter="url(#ckshadow)"><Pkg k={i} tape={1} rv={1} rh={1} bow tag /></g>)}
            </g>
          )}
          {g.parts.map((q, i) => <circle key={i} cx={P(q.x)} cy={P(q.y)} r={q.r} fill={q.c} opacity={1 - q.t / q.life} />)}
        </svg>

        {toast && <div className="ck3-toast" key={toast.k}>{toast.t}</div>}
        {!g.fin && TIP[ph] && <p className="ck3-tip">{TIP[ph]}</p>}
        {!g.fin && ph === 'send' && g.send < 0 && (
          <><MilestoneNote text={text} at={g.ci} label="the tag says" /><button type="button" className="fx-btn" onClick={toTree}>put it under the tree</button></>
        )}
        {g.fin && (
          <>
            <div className="ck2-final" role="status"><div className="ck2-stars big">{[1, 2, 3].map((i) => <span key={i} className={i <= rating ? 'on' : ''} style={{ '--d': `${i * 0.2}s` }}>★</span>)}</div><strong>{rating === 3 ? 'Master wrapper!' : rating === 2 ? 'Lovely gifts!' : 'Wrapped with love!'}</strong></div>
            <button type="button" className="fx-btn top-btn" style={{ top: 'auto', bottom: 'calc(max(18px,env(safe-area-inset-bottom)) + 12px)' }} onClick={again}>wrap again</button>
            <LeaveNote onWish={onWish} game="wrapping gifts" /><EndNotes text={text} fallback="Three little gifts. The best one is you." sign={sign || 'me'} />
          </>
        )}
      </div>
    </div>
  );
}
