import { useState } from 'react';
import { useNotes } from './common';

// A note from Admin pops up at a milestone, then fades. `at` picks which one.
export function MilestoneNote({ text, at, label = 'a note from me' }) {
  const notes = useNotes(text, 24);
  const n = at >= 0 ? notes[at] : null;
  if (!n) return null;
  return (
    <div className="ms-note" key={at}>
      <span>{label}</span>
      <p>{n}</p>
    </div>
  );
}

// After the game he can write her a note. Lands in her jar via onWish.
export function LeaveNote({ onWish, who = 'His note', game = '' }) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState('');
  const [state, setState] = useState('idle');
  const [err, setErr] = useState('');
  if (!onWish) return null;
  const send = async () => {
    if (!val.trim() || state === 'sending') return;
    setState('sending'); setErr('');
    try { await onWish(`${who}${game ? ` after ${game}` : ''}:\n${val.trim()}`); setState('sent'); setVal(''); }
    catch (e) { setErr(e?.message || 'Could not save. Try again.'); setState('idle'); }
  };
  if (state === 'sent') return <div className="lv-note is-sent">Sent to her. ♥</div>;
  return (
    <div className={`lv-note${open ? ' is-open' : ''}`}>
      {!open
        ? <button type="button" className="lv-open" onClick={() => setOpen(true)}>write me a note ✎</button>
        : (
          <>
            <textarea value={val} onChange={(e) => setVal(e.target.value)} placeholder="Tell me anything…" rows={3} maxLength={600} autoFocus />
            {err && <small>{err}</small>}
            <div className="lv-row"><button type="button" onClick={() => setOpen(false)}>later</button><button type="button" className="go" onClick={send} disabled={!val.trim() || state === 'sending'}>{state === 'sending' ? 'sending…' : 'send ♥'}</button></div>
          </>
        )}
    </div>
  );
}
