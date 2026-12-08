import { useNotes, useFound, Note, Hint, Finale } from './common';

export function FrostPanes({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  return (
    <div className="sc-wrap">
      <div className="sc-frame fr-window">
        <div className="fr-view" />
        <div className="fr-grid">
          {Array.from({ length: 8 }, (_, i) => {
            const on = found.includes(i);
            const live = i < n;
            return (
              <button key={i} type="button" aria-label={`Pane ${i + 1}`} disabled={!live} className={`fr-pane ${on ? 'is-melt' : ''} ${sel === i ? 'is-sel' : ''}`} onClick={() => tap(i)}>
                <span className="fr-frost" />
                <span className="fr-num">{i + 1}</span>
                <span className="fr-heart">♥</span>
              </button>
            );
          })}
        </div>
      </div>
      {sel === null ? <Hint>breathe on a pane</Hint> : <Note k={sel} head={`pane ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>you melt all my frost ♥</Finale>
    </div>
  );
}
