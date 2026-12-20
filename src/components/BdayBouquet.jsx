import { useRef, useState } from 'react';

// Illustrated sticker bouquet. Drag flowers from the tray into the wrap; the ribbon ties itself when it is full.
const INK = '#4a3226';
const SW = 2;
const rad = (d) => (d * Math.PI) / 180;

function blob(r, n, b, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * 2 * Math.PI, m = a + Math.PI / n; pts.push([Math.cos(a) * r, Math.sin(a) * r, Math.cos(m) * (r + b), Math.sin(m) * (r + b)]); }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) { const nx = pts[(i + 1) % n]; d += ` Q${pts[i][2].toFixed(1)},${pts[i][3].toFixed(1)} ${nx[0].toFixed(1)},${nx[1].toFixed(1)}`; }
  return `${d}Z`;
}

function Defs() {
  const lg = (id, a, b, v = true) => <linearGradient id={id} x1="0" y1="0" x2={v ? 0 : 1} y2={v ? 1 : 0}><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>;
  const rg = (id, a, b) => <radialGradient id={id} cx=".5" cy=".5" r=".6"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient>;
  return (
    <defs>
      {lg('sfA', '#ffcf48', '#f0961e')}{lg('sfB', '#ffe27a', '#f6b02c')}{rg('sfC', '#6a3a1a', '#2e170a')}
      {lg('tuP', '#ffc0d2', '#ec6f96')}{lg('tuP2', '#ffb0c8', '#d9507c')}
      {rg('roP', '#f7a7c0', '#df5f88')}{rg('roP2', '#ffc3d4', '#ec7da0')}
      {rg('liP', '#fff4f7', '#f5a3bf')}{rg('daC', '#ffe07a', '#e9992a')}{rg('caP', '#ffb3c9', '#e45e8a')}
      {lg('paper', '#fbeed6', '#efd7b3')}{lg('paper2', '#f6e0c8', '#e8c7a4')}{lg('paper3', '#fff7e6', '#f1dcbc')}{lg('rib', '#d9663a', '#a8431f')}
      {lg('leaf', '#8fb59a', '#5f8f76')}
    </defs>
  );
}

const FL = {
  sunflower: () => (
    <g>
      {Array.from({ length: 16 }, (_, i) => <path key={`a${i}`} d="M0,-22 C10,-30 11,-46 0,-54 C-11,-46 -10,-30 0,-22Z" transform={`rotate(${(i * 360) / 16})`} fill="url(#sfA)" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />)}
      {Array.from({ length: 16 }, (_, i) => <path key={`b${i}`} d="M0,-22 C8,-28 9,-40 0,-46 C-9,-40 -8,-28 0,-22Z" transform={`rotate(${(i * 360) / 16 + 11.25})`} fill="url(#sfB)" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />)}
      <circle r="25" fill="url(#sfC)" stroke={INK} strokeWidth={SW} />
      {Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = 3.4 * Math.sqrt(i + 1); return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="1.6" fill="#1e0f06" opacity=".55" />; })}
      <path d="M-14,-14 A20,20 0 0 1 8,-20" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  tulip: () => (
    <g strokeLinejoin="round" strokeWidth={SW} stroke={INK}>
      <path d="M0,40 C-36,32 -40,-12 -24,-44 C-12,-32 -2,-12 0,40Z" fill="url(#tuP2)" />
      <path d="M0,40 C36,32 40,-12 24,-44 C12,-32 2,-12 0,40Z" fill="url(#tuP2)" />
      <path d="M0,44 C-28,30 -28,-22 0,-56 C28,-22 28,30 0,44Z" fill="url(#tuP)" />
      <path d="M-10,28 C-16,6 -12,-18 -4,-34" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  rose: () => (
    <g strokeLinejoin="round" strokeWidth={SW} stroke={INK}>
      <path d={blob(40, 6, 12, 0.3)} fill="url(#roP)" />
      <path d={blob(29, 5, 10, 1)} fill="url(#roP2)" />
      <path d={blob(18, 4, 8, 0.5)} fill="url(#roP)" />
      <path d="M0,0 m-3,0 a3,3 0 1 1 3,3 a6,6 0 1 1 -6,-6 a10,10 0 0 1 10,10" fill="none" strokeWidth="1.6" />
      <path d="M-24,-20 Q-12,-34 6,-32" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  lily: () => (
    <g strokeLinejoin="round" stroke={INK} strokeWidth={SW}>
      {[0, 2, 4, 1, 3, 5].map((k, j) => <path key={j} d="M0,0 C14,-14 17,-40 0,-58 C-17,-40 -14,-14 0,0Z" transform={`rotate(${k * 60 + (j > 2 ? 30 : 0)}) scale(${j > 2 ? 0.92 : 1})`} fill="url(#liP)" />)}
      {[0, 1, 2, 3, 4, 5].map((k) => <path key={`l${k}`} d={`M0,-8 L0,-40`} transform={`rotate(${k * 60 + 30})`} stroke="#d8648a" strokeWidth="1.6" strokeLinecap="round" fill="none" />)}
      {[-28, 0, 28].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0,0 L0,-28" stroke={INK} strokeWidth="1.6" /><ellipse cx="0" cy="-31" rx="3.4" ry="6" fill="#f08a2a" strokeWidth="1.4" /></g>)}
      <circle r="4" fill="#e8c24a" strokeWidth="1.4" />
    </g>
  ),
  daisy: () => (
    <g strokeLinejoin="round" stroke={INK} strokeWidth="1.8">
      {Array.from({ length: 16 }, (_, i) => <path key={i} d="M0,-13 C6,-26 6,-42 0,-48 C-6,-42 -6,-26 0,-13Z" transform={`rotate(${(i * 360) / 16})`} fill="#fffdf6" />)}
      <circle r="14" fill="url(#daC)" strokeWidth={SW} />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={Math.cos(i * 2.4) * (2 + i)} cy={Math.sin(i * 2.4) * (2 + i)} r="1.4" fill="#b8641a" stroke="none" opacity=".6" />)}
    </g>
  ),
  carnation: () => (
    <g strokeLinejoin="round" stroke={INK} strokeWidth={SW}>
      <path d={blob(38, 12, 7, 0)} fill="url(#caP)" />
      <path d={blob(28, 10, 6, 0.2)} fill="#f78fb0" />
      <path d={blob(18, 8, 5, 0.1)} fill="url(#caP)" />
      <path d="M-12,-8 Q0,-18 12,-8 M-10,6 Q0,-4 10,6" fill="none" strokeWidth="1.4" />
    </g>
  ),
  lavender: () => (
    <g strokeLinejoin="round" stroke={INK} strokeWidth="1.5">
      <path d="M0,60 L0,-52" stroke="#5f8f66" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => { const y = -48 + i * 8, s = i % 2 ? 1 : -1; return <ellipse key={i} cx={s * 5} cy={y} rx="7" ry="5" transform={`rotate(${s * 30} ${s * 5} ${y})`} fill={i % 3 ? '#9a74d4' : '#b99be6'} />; })}
      <ellipse cx="0" cy="-56" rx="4" ry="6" fill="#b99be6" />
    </g>
  ),
  baby: () => (
    <g stroke="#6f9a78" strokeWidth="1.4" fill="none" strokeLinecap="round">
      {[[-30, -20], [-10, -34], [14, -32], [32, -16], [0, -10], [-22, 6], [24, 8]].map(([x, y], i) => <g key={i}><path d={`M0,24 Q${x / 2},${y / 2} ${x},${y}`} />{[[0, 0], [7, -5], [-6, -6], [4, 6], [-8, 4]].map(([dx, dy], j) => <circle key={j} cx={x + dx} cy={y + dy} r="4.2" fill="#fffdf6" stroke={INK} strokeWidth="1.2" />)}</g>)}
    </g>
  ),
};
const KINDS = ['sunflower', 'rose', 'tulip', 'lily', 'daisy', 'carnation', 'lavender', 'baby'];
// where flowers sit in the wrap: x, y, scale, tilt
const SLOTS = [[200, 150, 1.15, 0], [128, 188, 1.02, -10], [272, 188, 1.02, 10], [165, 238, 0.98, -5], [237, 238, 0.98, 5], [86, 238, 0.82, -20], [316, 236, 0.82, 20]];
const ORDER = [0, 3, 4, 1, 2, 5, 6];
const NEED = SLOTS.length;

function Euc({ x, y, rot, s = 1 }) {
  const leaves = [[0, 0], [12, -18], [-12, -34], [12, -52], [-10, -70], [8, -88]];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
      <path d="M0,0 Q4,-46 0,-100" fill="none" />
      {leaves.map(([dx, dy], i) => <ellipse key={i} cx={dx} cy={dy} rx="11" ry="8.5" fill="url(#leaf)" transform={`rotate(${dx > 0 ? 28 : -28} ${dx} ${dy})`} />)}
    </g>
  );
}
function Blade({ x, y, rot, s = 1 }) {
  return <path d="M0,0 C14,-40 12,-100 0,-150 C-12,-100 -14,-40 0,0Z" transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill="url(#leaf)" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />;
}

function Bouquet({ placed, tied, sway }) {
  return (
    <svg viewBox="0 0 400 580" className={`bq-svg${sway ? ' sway' : ''}`} role="img" aria-label="A wrapped bouquet">
      <Defs />
      {/* back wrap */}
      <path d="M52,128 C150,64 250,64 348,128 L376,232 C352,306 276,350 200,350 C124,350 48,306 24,232 Z" fill="url(#paper)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M52,128 C80,170 100,230 124,320 M348,128 C320,170 300,230 276,320" fill="none" stroke="#d9b98c" strokeWidth="1.8" />
      {/* greenery */}
      <Blade x={170} y={290} rot={-34} s={0.9} /><Blade x={230} y={290} rot={36} s={0.95} /><Blade x={200} y={296} rot={4} s={0.8} />
      <Euc x={150} y={296} rot={-62} s={1.1} /><Euc x={250} y={296} rot={64} s={1.1} /><Euc x={118} y={270} rot={-44} s={0.8} />
      {/* flowers */}
      {placed.map((f) => { const [x, y, s, r] = SLOTS[f.slot]; return <g key={f.id} className="bq-pop" style={{ transformOrigin: `${x}px ${y}px` }}><g transform={`translate(${x} ${y}) rotate(${r}) scale(${s * 0.95})`}>{FL[f.kind]()}</g></g>; })}
      {/* front wrap */}
      <path d="M26,226 C70,330 150,356 202,350 L214,566 L134,566 C120,470 70,330 26,226Z" fill="url(#paper2)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M374,226 C330,330 250,356 198,350 L186,566 L266,566 C280,470 330,330 374,226Z" fill="url(#paper3)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M168,352 L232,352 L246,572 L154,572Z" fill="url(#paper)" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M186,360 L180,560 M214,360 L222,560 M200,362 L200,566 M60,260 C100,320 140,342 176,350 M340,260 C300,320 260,342 224,350" fill="none" stroke="#d9b98c" strokeWidth="1.6" strokeLinecap="round" />
      {/* ribbon */}
      {tied && (
        <g className="bq-bow" style={{ transformOrigin: '200px 372px' }}>
          <path d="M200,372 C176,346 126,354 136,382 C146,404 188,392 200,372Z M200,372 C224,346 274,354 264,382 C254,404 212,392 200,372Z" fill="url(#rib)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M200,374 C190,430 160,470 150,520 L166,510 L172,530 C186,480 204,430 204,376Z M200,374 C212,430 244,468 252,512 L236,504 L230,526 C216,470 198,430 198,376Z" fill="url(#rib)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="200" cy="374" rx="13" ry="12" fill="#c4532c" stroke={INK} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

function Pick({ kind, onDrop }) {
  const el = useRef(null), st = useRef(null); const [d, setD] = useState({ x: 0, y: 0, on: false });
  const down = (e) => { st.current = { sx: e.clientX, sy: e.clientY, m: 0 }; el.current.setPointerCapture(e.pointerId); setD({ x: 0, y: 0, on: true }); };
  const move = (e) => { const s = st.current; if (!s) return; s.m = Math.max(s.m, Math.hypot(e.clientX - s.sx, e.clientY - s.sy)); setD({ x: e.clientX - s.sx, y: e.clientY - s.sy, on: true }); };
  const up = (e) => { const s = st.current; if (!s) return; st.current = null; onDrop(e.clientX, e.clientY, s.m < 8); setD({ x: 0, y: 0, on: false }); };
  return (
    <div ref={el} className={`bq-pick${d.on ? ' on' : ''}`} style={{ transform: `translate(${d.x}px,${d.y}px) scale(${d.on ? 1.5 : 1})` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label={`Add ${kind}`}>
      <svg viewBox="-60 -64 120 128"><Defs />{FL[kind]()}</svg>
    </div>
  );
}

export function BdayBouquet({ L, gift, audio, onNext }) {
  const [placed, setPlaced] = useState([]); const idn = useRef(0); const zone = useRef(null);
  const full = placed.length >= NEED;
  const add = (kind) => setPlaced((p) => (p.length >= NEED ? p : [...p, { id: ++idn.current, kind, slot: ORDER[p.length] }]));
  const drop = (kind) => (x, y, tap) => { const r = zone.current?.getBoundingClientRect(); if (tap || (r && x > r.left - 30 && x < r.right + 30 && y > r.top - 30 && y < r.bottom + 30)) add(kind); };
  return (
    <div className="bq">
      <div className="bq-top">
        {full ? <h2 className="bq-type">{L.bqT4}</h2> : <><h2>{L.bqT1}</h2><p>{L.bqH1} ({placed.length}/{NEED})</p></>}
      </div>
      <div className={`bq-stage${full ? ' full' : ''}`} ref={zone}><Bouquet placed={placed} tied={full} sway={full} /></div>
      {!full && <div className="bq-tray">{KINDS.map((k) => <Pick key={k} kind={k} onDrop={drop(k)} />)}</div>}
      {full && (
        <div className="bq-card">
          <p>{L.bqCard}</p>
          {audio}
          {gift.sign && <b>— {gift.sign}</b>}
          <button type="button" className="bd-btn" onClick={onNext}>{L.next}</button>
        </div>
      )}
    </div>
  );
}
