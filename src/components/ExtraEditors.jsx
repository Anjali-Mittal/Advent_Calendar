import { useState } from 'react';

const objs = items => (Array.isArray(items) ? items.filter(i => i && typeof i === 'object') : []);

export function OpenWhenEditor({ items, onChange }) {
  const list = objs(items);
  const set = next => onChange(next);
  return (
    <div className="admin-field full">
      <div className="admin-field-head">
        <label>Envelopes ({list.length})</label>
        <button type="button" className="admin-mini-btn" onClick={() => set([...list, { label: '', text: '' }])}>
          + Add envelope
        </button>
      </div>
      {list.map((it, i) => (
        <div className="admin-item-card" key={i}>
          <input
            type="text"
            className="admin-input"
            placeholder="Open when you miss me"
            value={it.label || ''}
            onChange={e => set(list.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))}
          />
          <textarea
            className="admin-input admin-textarea"
            rows={3}
            placeholder="The note inside…"
            value={it.text || ''}
            onChange={e => set(list.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))}
          />
          <button type="button" className="admin-mini-btn danger" onClick={() => set(list.filter((_, k) => k !== i))}>
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}

export function JarEditor({ items, onChange }) {
  const initial = (Array.isArray(items) ? items.filter(i => typeof i === 'string') : []).join('\n');
  const [text, setText] = useState(initial);
  return (
    <div className="admin-field full">
      <label>Reasons (one per line)</label>
      <textarea
        className="admin-input admin-textarea"
        rows={8}
        value={text}
        placeholder={'The way you laugh at your own jokes\nYou remember small things\n…'}
        onChange={e => {
          setText(e.target.value);
          onChange(e.target.value.split('\n').map(s => s.trim()).filter(Boolean));
        }}
      />
    </div>
  );
}

export function QuizEditor({ items, onChange }) {
  const list = objs(items);
  const set = next => onChange(next);
  const patch = (i, p) => set(list.map((x, k) => (k === i ? { ...x, ...p } : x)));
  return (
    <div className="admin-field full">
      <div className="admin-field-head">
        <label>Questions ({list.length}) · "Message / Note" above is the result message</label>
        <button
          type="button"
          className="admin-mini-btn"
          onClick={() => set([...list, { q: '', options: ['', '', ''], answer: 0 }])}
        >
          + Add question
        </button>
      </div>
      {list.map((it, i) => {
        const opts = [...(it.options || []), '', '', ''].slice(0, 3);
        return (
          <div className="admin-item-card" key={i}>
            <input
              type="text"
              className="admin-input"
              placeholder="Question"
              value={it.q || ''}
              onChange={e => patch(i, { q: e.target.value })}
            />
            {opts.map((o, idx) => (
              <label className="admin-opt-row" key={idx}>
                <input
                  type="radio"
                  name={`quiz-answer-${i}`}
                  checked={(it.answer || 0) === idx}
                  onChange={() => patch(i, { answer: idx })}
                />
                <input
                  type="text"
                  className="admin-input"
                  placeholder={`Option ${idx + 1}${(it.answer || 0) === idx ? ' (correct)' : ''}`}
                  value={o}
                  onChange={e => patch(i, { options: opts.map((x, k) => (k === idx ? e.target.value : x)) })}
                />
              </label>
            ))}
            <button type="button" className="admin-mini-btn danger" onClick={() => set(list.filter((_, k) => k !== i))}>
              Remove
            </button>
          </div>
        );
      })}
    </div>
  );
}
