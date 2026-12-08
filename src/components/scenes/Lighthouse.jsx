import { useState } from 'react';
import { useNotes, Note, Hint, Finale } from './common';

export function Lighthouse({ text, sign }) {
  const notes = useNotes(text);
  const [i, setI] = useState(-1);
  const [flash, setFlash] = useState(0);
  const go = () => { setFlash((f) => f + 1); setI((v) => Math.min(v + 1, notes.length - 1)); };
  return (
    <div className="sc-wrap">
      <button type="button" className="sc-frame lh-night" onClick={go} aria-label="Light the lighthouse">
        <div className="lh-moon" />
        <div className="lh-beam" />
        <div className={`lh-flash ${flash ? 'go' : ''}`} key={flash} />
        <svg className="lh-tower" viewBox="0 0 80 160">
          <path d="M26 150 L32 50 H48 L54 150Z" fill="#f7efe2" />
          <path d="M28 120 L29.6 90 H50.4 L52 120Z M31 80 L32 62 H48 L49 80Z" fill="#a8232f" opacity=".92" />
          <rect x="28" y="40" width="24" height="10" fill="#2f2a27" />
          <rect x="32" y="22" width="16" height="18" fill="#ffe9a8" stroke="#2f2a27" strokeWidth="2" />
          <path d="M30 22 L40 8 L50 22Z" fill="#a8232f" />
          <rect x="34" y="128" width="12" height="22" rx="6" fill="#4a3320" />
        </svg>
        <div className="lh-rock" />
        <div className="lh-sea"><i /><i /><i /></div>
      </button>
      {i < 0 ? <Hint>light the lighthouse</Hint> : <Note k={i} head={`signal ${i + 1} of ${notes.length}`} text={notes[i]} />}
      <Finale show={i >= notes.length - 1 && i >= 0} sign={sign}>I will always find my way to you ♥</Finale>
    </div>
  );
}
