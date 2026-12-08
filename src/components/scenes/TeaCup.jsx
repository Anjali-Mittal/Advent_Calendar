import { useState } from 'react';
import { useNotes, Hint, Finale } from './common';

export function TeaCup({ text, sign }) {
  const notes = useNotes(text);
  const [i, setI] = useState(-1);
  const [spin, setSpin] = useState(0);
  const go = () => { setSpin((s) => s + 1); setI((v) => Math.min(v + 1, notes.length - 1)); };
  return (
    <div className="sc-wrap">
      <button type="button" className="sc-frame tc-table" onClick={go} aria-label="Stir the tea">
        <div className="tc-steam"><i /><i /><i /></div>
        <div className="tc-cup">
          <div className="tc-rim"><div className={`tc-tea ${spin ? 'is-stir' : ''}`} key={spin} /></div>
          <div className="tc-body"><span>♥</span></div>
          <div className="tc-handle" />
        </div>
        <div className="tc-saucer" />
        {i >= 0 && (
          <div className="tc-tag" key={`t${spin}`}>
            <span className="tc-string" />
            <div className="tc-tag-card"><div className="tc-tag-text">{notes[i]}</div></div>
          </div>
        )}
      </button>
      {i < 0 ? <Hint>stir the tea</Hint> : <div className="cn-note-head" style={{ marginTop: 12 }}>fortune {i + 1} of {notes.length}</div>}
      <Finale show={i >= notes.length - 1 && i >= 0} sign={sign}>a perfect cup, a perfect us ♥</Finale>
    </div>
  );
}
