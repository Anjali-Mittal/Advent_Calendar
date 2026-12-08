import { useNotes, useFound, Note, Hint, Finale } from './common';

export function PaperBoats({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  return (
    <div className="sc-wrap">
      <div className="sc-frame pb-river">
        <div className="pb-sun" />
        <div className="pb-hills" />
        {[0, 1, 2, 3, 4].map((k) => <i key={k} className="pb-ripple" style={{ top: `${46 + k * 11}%`, animationDelay: `${k * .8}s` }} />)}
        {Array.from({ length: n }, (_, i) => (
          <button key={i} type="button" aria-label={`Boat ${i + 1}`} className={`pb-boat ${found.includes(i) ? 'is-seen' : ''} ${sel === i ? 'is-sel' : ''}`}
            style={{ top: `${44 + (i % 4) * 12}%`, animationDelay: `-${i * 3.1}s`, animationDuration: `${22 + (i % 3) * 4}s` }} onClick={() => tap(i)}>
            <svg viewBox="0 0 60 44"><path d="M30 2 L30 26 L6 26Z" fill="#fff6e6" stroke="#e3cfa8" strokeWidth=".8" /><path d="M30 8 L30 26 L50 26Z" fill="#f3d894" stroke="#d9b870" strokeWidth=".8" /><path d="M2 28 H58 L48 40 H12Z" fill="#a8232f" /></svg>
          </button>
        ))}
      </div>
      {sel === null ? <Hint>catch a boat</Hint> : <Note k={sel} head={`boat ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>every boat found its way to you ♥</Finale>
    </div>
  );
}
