import { useState } from 'react';
import { useNotes } from './common';

// The finishing card. Every note typed in Admin shows here, one tap at a time.
export function EndNotes({ text, fallback, sign }) {
  const notes = useNotes(text);
  const list = notes.length ? notes : [fallback];
  const [i, setI] = useState(0);
  const at = i % list.length;
  return (
    <button type="button" className="cn-note fx-end" onClick={() => setI(at + 1)} disabled={list.length < 2}>
      <span className="cn-note-text">{list[at]}</span>
      {list.length > 1 && <span className="cn-note-head">{at + 1} / {list.length} · tap ›</span>}
      {sign && <span className="cn-final-sign fx-sign">— {sign}</span>}
    </button>
  );
}
