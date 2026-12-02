import { useEffect, useState } from 'react';

export function TypewriterText({ text = '', className = 'note-paper', prefix = null, sign = '', reduceMotion = false }) {
  const [shownCount, setShownCount] = useState(reduceMotion ? text.length : 0);
  const done = shownCount >= text.length;

  useEffect(() => {
    if (reduceMotion || !text) {
      setShownCount(text.length);
      return;
    }
    setShownCount(0);
    let idx = 0;
    let timer = null;
    let cancelled = false;

    const step = () => {
      if (cancelled) return;
      idx++;
      setShownCount(idx);
      if (idx >= text.length) return;
      const ch = text[idx - 1];
      let delay = 18 + Math.random() * 14;
      if (ch === '\n') delay = 130;
      else if ('.!?'.includes(ch)) delay = 140;
      else if (',;:'.includes(ch)) delay = 70;
      timer = setTimeout(step, delay);
    };

    timer = setTimeout(step, 240);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [text, reduceMotion]);

  const finishNow = () => {
    if (!done) setShownCount(text.length);
  };

  return (
    <div
      className={className}
      onClick={finishNow}
      style={{ cursor: done ? 'default' : 'pointer' }}
    >
      {prefix}
      <div className={`message ${!done ? 'is-typing' : ''}`}>
        {text.slice(0, shownCount)}
      </div>
      {sign && <div className="signed">— {sign}</div>}
      {!done && text && <p className="type-hint">Tap note to show all</p>}
    </div>
  );
}
