import { useMemo } from 'react';
import { useNotes, useFound, Note, Hint, Finale, rng } from './common';

export function Lanterns({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  const pos = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 8 }, (_, i) => ({ x: 14 + (i % 4) * 24 + r() * 6, y: 36 + Math.floor(i / 4) * 34 + r() * 8, s: 0.85 + r() * 0.3, d: r() * 3 }));
  }, []);
  const stars = useMemo(() => { const r = rng(9); return Array.from({ length: 50 }, () => [r() * 100, r() * 100, 0.2 + r() * 0.5]); }, []);
  return (
    <div className="sc-wrap">
      <div className="sc-frame ln-sky">
        {stars.map((s, i) => <i key={i} className="sc-star" style={{ left: `${s[0]}%`, top: `${s[1]}%`, width: s[2] * 3, height: s[2] * 3, animationDelay: `${i % 7 * .4}s` }} />)}
        <div className="ln-moon" />
        <div className="ln-water" />
        {pos.slice(0, n).map((p, i) => (
          <button key={i} type="button" aria-label={`Lantern ${i + 1}`} className={`ln-lantern ${found.includes(i) ? 'is-up' : ''}`}
            style={{ left: `${p.x}%`, top: `${p.y}%`, '--s': p.s, animationDelay: `${p.d}s` }} onClick={() => tap(i)}>
            <span className="ln-body"><b /></span>
          </button>
        ))}
      </div>
      {sel === null ? <Hint>release a lantern</Hint> : <Note k={sel} head={`lantern ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>the sky is full of us ♥</Finale>
    </div>
  );
}
