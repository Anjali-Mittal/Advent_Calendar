import { useState } from 'react';
import { useNotes, Note, Hint, Finale } from './common';

export function Fireplace({ text, sign }) {
  const notes = useNotes(text);
  const [i, setI] = useState(-1);
  const level = Math.max(0, i + 1);
  return (
    <div className="sc-wrap">
      <button type="button" className="sc-frame fp-room" onClick={() => setI((v) => Math.min(v + 1, notes.length - 1))} aria-label="Add a log to the fire">
        <div className="fp-glow" style={{ opacity: 0.25 + level * 0.09 }} />
        <div className="fp-mantel"><span>♥</span><span>🕯</span><span>♥</span></div>
        <div className="fp-hearth">
          <div className="fp-inner">
            <div className="fp-fire" style={{ '--lvl': 0.55 + level * 0.1 }}>
              <i className="f1" /><i className="f2" /><i className="f3" />
              {Array.from({ length: 6 }, (_, k) => <b key={k} className="fp-ember" style={{ left: `${20 + k * 12}%`, animationDelay: `${k * .5}s` }} />)}
            </div>
            <div className="fp-logs"><u /><u /></div>
          </div>
        </div>
        <div className="fp-rug" />
      </button>
      {i < 0 ? <Hint>tap to add a log</Hint> : <Note k={i} head={`log ${i + 1} of ${notes.length}`} text={notes[i]} />}
      <Finale show={i >= notes.length - 1 && i >= 0} sign={sign}>warm enough for the whole winter ♥</Finale>
    </div>
  );
}
