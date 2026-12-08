// Edits a list of notes stored in one text field (blocks joined by a "---" line).
// With `withMessage`, a separate short message is stored after a "===" line.
export const parseNotes = (text = '') => {
  const [head, ...rest] = String(text).split(/\n\s*={3,}\s*\n/);
  const notes = head.split(/\n\s*-{3,}\s*\n/).map((s) => s.trim());
  return { notes: notes.length ? notes : [''], message: rest.join('\n').trim() };
};

export const joinNotes = (notes, message = '') => {
  const body = notes.map((s) => s.trim()).filter((s, i, a) => s || i < a.length - 1).join('\n---\n');
  return message.trim() ? `${body}\n===\n${message.trim()}` : body;
};

export function NoteListEditor({ value, onChange, max = 8, withMessage = false, noteLabel = 'Note' }) {
  let { notes, message } = parseNotes(value);
  // old format: a 9th block was the message
  if (withMessage && !message && notes.length > max) { message = notes[max]; notes = notes.slice(0, max); }
  const commit = (n, m = message) => onChange(joinNotes(n, withMessage ? m : ''));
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
