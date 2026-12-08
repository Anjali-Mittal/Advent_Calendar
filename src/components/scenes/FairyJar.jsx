import { useMemo } from 'react';
import { useNotes, useFound, Note, Hint, Finale, rng } from './common';

export function FairyJar({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  const flies = useMemo(() => { const r = rng(11); return Array.from({ length: 8 }, () => ({ x: 24 + r() * 52, y: 30 + r() * 52, d: r() * 4, t: 5 + r() * 4 })); }, []);
  return (
    <div className="sc-wrap">
      <div className="sc-frame fj-night">
        <div className="fj-table" />
        <div className="fj-jar">
          <div className="fj-lid" />
          <div className="fj-glass" />
          <div className="fj-shine" />
          {flies.slice(0, n).map((f, i) => (
            <button key={i} type="button" aria-label={`Firefly ${i + 1}`} className={`fj-fly ${found.includes(i) ? 'is-on' : ''} ${sel === i ? 'is-sel' : ''}`}
              style={{ left: `${f.x}%`, top: `${f.y}%`, animationDuration: `${f.t}s`, animationDelay: `${f.d}s` }} onClick={() => tap(i)}><i /></button>
          ))}
        </div>
      </div>
      {sel === null ? <Hint>catch a firefly</Hint> : <Note k={sel} head={`firefly ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>all of them are yours ♥</Finale>
    </div>
  );
}
