import { useMemo, useState } from 'react';

export function useNotes(text, max = 8) {
  return useMemo(
    () => (text || '').split(/\n\s*---+\s*\n/).map((s) => s.trim()).filter(Boolean).slice(0, max),
    [text, max]
  );
}

export function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// found-set + selected helper
export function useFound() {
  const [found, setFound] = useState([]);
  const [sel, setSel] = useState(null);
  const tap = (i) => {
    setSel(i);
    setFound((f) => (f.includes(i) ? f : [...f, i]));
  };
  return { found, sel, tap };
}

export function Note({ head, text, sign, k }) {
  return (
    <div className="cn-note" key={k}>
      {head && <div className="cn-note-head">{head}</div>}
      <div className="cn-note-text">{text}</div>
      {sign && <div className="cn-final-sign" style={{ textAlign: 'right' }}>— {sign}</div>}
    </div>
  );
}

export function Hint({ children }) {
  return <div className="cn-hint">{children}</div>;
}

export function Finale({ show, children, sign }) {
  if (!show) return null;
  return (
    <div className="cn-final">
      <div className="cn-final-text">{children}</div>
      {sign && <div className="cn-final-sign">— {sign}</div>}
    </div>
  );
}
