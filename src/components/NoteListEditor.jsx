import { useEffect, useRef, useState } from 'react';

// Edits a list of notes stored in one text field (blocks joined by a "---" line).
// With `withMessage`, a separate short message is stored after a "===" line.
export const parseNotes = (text = '') => {
  const [head, ...rest] = String(text).split(/\n\s*={3,}\s*\n/);
  const notes = head.split(/\n\s*-{3,}\s*\n/).map((s) => s.trim());
  return { notes: notes.length ? notes : [''], message: rest.join('\n').trim() };
};

export const joinNotes = (notes, message = '') => {
  const body = notes.map((s) => s.trim()).join('\n---\n').replace(/(\n---\n)+$/, '');
  return message.trim() ? `${body}\n===\n${message.trim()}` : body;
};

export function NoteListEditor({ value, onChange, max = 8, withMessage = false, noteLabel = 'Note' }) {
  const init = () => {
    let { notes, message } = parseNotes(value);
    if (withMessage && !message && notes.length > max) { message = notes[max]; notes = notes.slice(0, max); }
    return { notes, message };
  };
  const [state, setState] = useState(init);
  const lastOut = useRef(value);

  // pick up outside changes (switching day, loading) but not our own edits
  useEffect(() => {
    if (value !== lastOut.current) { lastOut.current = value; setState(init()); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const { notes, message } = state;
  const commit = (n, m = message) => {
    setState({ notes: n, message: m });
    const out = joinNotes(n, withMessage ? m : '');
    lastOut.current = out;
    onChange(out);
  };
  const words = message.trim() ? message.trim().split(/\s+/).length : 0;

  return (
    <div className="nle">
      {notes.map((n, i) => (
        <div className="nle-row" key={i}>
          <span className="nle-num">{i + 1}</span>
          <textarea
            className="admin-input"
            rows={2}
            value={n}
            placeholder={`${noteLabel} ${i + 1}`}
            onChange={(e) => commit(notes.map((x, k) => (k === i ? e.target.value : x)))}
          />
          {notes.length > 1 && (
            <button type="button" className="nle-x" aria-label={`Remove ${noteLabel} ${i + 1}`} onClick={() => commit(notes.filter((_, k) => k !== i))}>×</button>
          )}
        </div>
      ))}
      <button type="button" className="nle-add" disabled={notes.length >= max} onClick={() => commit([...notes, ''])}>
        + Add more ({notes.length}/{max})
      </button>
      {withMessage && (
        <div className="nle-msg">
          <label>Sky message, about 10 words (writes itself after the heart forms)</label>
          <input
            type="text"
            className="admin-input"
            value={message}
            placeholder="Eight months down, a lifetime of stars to go"
            onChange={(e) => commit(notes, e.target.value)}
          />
          <small>{words} words</small>
        </div>
      )}
    </div>
  );
}
