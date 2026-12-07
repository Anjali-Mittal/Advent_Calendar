import { useMemo, useState } from 'react';

const N = 8;
const W = 300;
const H = 250;

// Eight stars sit on a heart outline.
const HEART = Array.from({ length: N }, (_, i) => {
  const t = (Math.PI * 2 * i) / N;
  const x = 16 * Math.sin(t) ** 3;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [W / 2 + x * 6.4, H / 2 - 4 - y * 6.4];
});

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// Notes split by a line containing only "---"; note n belongs to star n.
export function Constellation({ text = '', sign = '' }) {
  const notes = useMemo(() => (text || '').split(/\n\s*---+\s*\n/).map((s) => s.trim()).filter(Boolean), [text]);
  const dust = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * H, r: 0.4 + r() * 1.1, d: r() * 4 }));
  }, []);
  const [found, setFound] = useState([]);
  const [sel, setSel] = useState(null);
  const total = Math.min(N, Math.max(notes.length, 1));
  const done = found.length >= total;

  const tap = (i) => {
    setSel(i);
    setFound((f) => (f.includes(i) ? f : [...f, i]));
  };

  const segs = HEART.map((p, i) => [i, (i + 1) % N]).filter(([a, b]) => found.includes(a) && found.includes(b));

  return (
    <div className={`cn-wrap ${done ? 'is-done' : ''}`}>
      <div className="cn-window">
        <svg className="cn-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Constellation of us">
          <defs>
            <radialGradient id="cng" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fff6d8" /><stop offset=".4" stopColor="#ffd98a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
          </defs>
          {dust.map((d, i) => <circle key={i} className="cn-dust" cx={d.x} cy={d.y} r={d.r} style={{ animationDelay: `${d.d}s` }} />)}
          <path className="cn-shoot" d="M250 18 L214 40" />
          {HEART.map(([x, y], i) => {
            const j = (i + 1) % N;
            return <line key={`g${i}`} className="cn-ghost" x1={x} y1={y} x2={HEART[j][0]} y2={HEART[j][1]} />;
          })}
          {segs.map(([a, b]) => <line key={`l${a}`} className="cn-line" x1={HEART[a][0]} y1={HEART[a][1]} x2={HEART[b][0]} y2={HEART[b][1]} />)}
          {HEART.map(([x, y], i) => {
            const on = found.includes(i);
            const has = Boolean(notes[i]);
            return (
              <g key={i} className={`cn-star ${on ? 'is-on' : ''} ${sel === i ? 'is-sel' : ''}`} onClick={() => has && tap(i)} role="button" aria-label={`Star ${i + 1}`}>
                <circle cx={x} cy={y} r="22" fill="transparent" />
                <circle className="cn-glow" cx={x} cy={y} r="17" fill="url(#cng)" />
                <path className="cn-spark" transform={`translate(${x} ${y})`} d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z" />
                {!on && <circle className="cn-ping" cx={x} cy={y} r="5" style={{ animationDelay: `${i * 0.25}s` }} />}
              </g>
            );
          })}
        </svg>
      </div>
      {sel === null ? (
        <div className="cn-hint">find our stars</div>
      ) : (
        <div className="cn-note" key={sel}>
          <div className="cn-note-head">star {sel + 1} of {total}</div>
          <div className="cn-note-text">{notes[sel]}</div>
        </div>
      )}
      {done && (
        <div className="cn-final">
          <div className="cn-final-text">we made a heart in the sky ♥</div>
          {sign && <div className="cn-final-sign">— {sign}</div>}
        </div>
      )}
    </div>
  );
}
