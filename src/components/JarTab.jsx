import { useEffect, useState } from 'react';

// A quiet page where he drops a folded note for her, whenever he likes.
// Notes are stored as replies tagged 'jar', so no database change is needed.
export const JAR_TAG = 'jar';

const PAPERS = ['#f6e7c8', '#f1cfd0', '#d8e0f4', '#d9ead3', '#eadcf2'];
const dayKey = (d) => new Date(d).toDateString();
const niceDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// Where the n-th note rests: stacked from the bottom, slightly untidy.
function spot(i, total) {
  const perRow = 5;
  const size = total > 60 ? 0.62 : total > 35 ? 0.78 : 1;
  const row = Math.floor(i / perRow);
  const col = i % perRow;
  const jitter = ((i * 37) % 11) - 5;
  return {
    left: `${9 + col * 17 + (row % 2) * 5 + jitter * 0.6}%`,
    bottom: `${3 + row * 8.5 * size}%`,
    rotate: `${((i * 53) % 46) - 23}deg`,
    scale: size,
  };
}

export function JarTab({ notes, onDrop, onRefresh }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const today = notes.filter((n) => dayKey(n.created_at) === dayKey(new Date())).length;

  // New notes show up by themselves while the page is open.
  useEffect(() => {
    onRefresh?.();
    const id = setInterval(() => onRefresh?.(), 15000);
    return () => clearInterval(id);
  }, []);

  const drop = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setStatus('');
    try {
      await onDrop(text);
      setText('');
    } catch (err) {
      setStatus(err?.message || 'Could not drop it. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="jar-tab">
      <h2>drop something for me here</h2>

      <div className="jar">
        <div className="jar-lid" />
        <div className="jar-glass" style={{ '--warm': Math.min(1, notes.length / 24) }}>
          {notes.map((n, i) => (
            <button
              key={n.id}
              type="button"
              className="jar-note"
              style={{ ...spot(i, notes.length), background: PAPERS[i % PAPERS.length] }}
              onClick={() => setOpen(n)}
              aria-label={`Open the note from ${niceDate(n.created_at)}`}
            />
          ))}
        </div>
      </div>

      <p className="jar-count">
        {today === 0 ? 'nothing from today yet' : today === 1 ? 'one from today' : `${today} from today`}
      </p>

      <form onSubmit={drop}>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your note" />
        <button type="submit" disabled={busy || !text.trim()}>fold it in</button>
      </form>
      {status && <p className="jar-count" role="alert">{status}</p>}

      {open && (
        <div className="jar-open" role="dialog" aria-label="Note" onClick={() => setOpen(null)}>
          <div className="jar-paper" style={{ background: PAPERS[notes.indexOf(open) % PAPERS.length] || PAPERS[0] }}>
            <small>{niceDate(open.created_at)}</small>
            <p>{open.message}</p>
            <button type="button">fold it back</button>
          </div>
        </div>
      )}
    </section>
  );
}
