import { useEffect, useRef, useState } from 'react';
import { useNotes, Hint, Finale } from './common';

export function FoggyWindow({ text, sign }) {
  const notes = useNotes(text, 1);
  const ref = useRef(null);
  const [clear, setClear] = useState(false);
  const drawing = useRef(false);

  useEffect(() => {
    const c = ref.current;
    const w = c.clientWidth, h = c.clientHeight;
    c.width = w * 2; c.height = h * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#dfe8ea'); grad.addColorStop(1, '#c4d2d6');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.globalAlpha = .35; g.fillStyle = '#fff';
    for (let i = 0; i < 120; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    g.globalAlpha = 1;
  }, []);

  const wipe = (e) => {
    if (!drawing.current) return;
    const c = ref.current, r = c.getBoundingClientRect();
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(e.clientX - r.left, e.clientY - r.top, 20, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-over';
    const d = g.getImageData(0, 0, c.width, c.height, { willReadFrequently: true }).data;
    let n = 0, t = 0;
    for (let k = 3; k < d.length; k += 4 * 97) { t++; if (d[k] < 40) n++; }
    if (n / t > 0.4) setClear(true);
  };

  return (
    <div className="sc-wrap">
      <div className="sc-frame fw-pane">
        <div className="fw-view">
          <div className="fw-bokeh" />
          <div className="fw-msg"><div className="fw-msg-text">{notes[0] || '…'}</div></div>
        </div>
        <canvas ref={ref} className={`fw-fog ${clear ? 'is-clear' : ''}`} onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); wipe(e); }} onPointerMove={wipe} onPointerUp={() => (drawing.current = false)} />
        {Array.from({ length: 7 }, (_, i) => <i key={i} className="fw-drop" style={{ left: `${10 + i * 13}%`, animationDelay: `${i * 1.1}s`, animationDuration: `${5 + (i % 3)}s` }} />)}
        <div className="fw-sill" />
      </div>
      {clear ? <Finale show sign={sign}>some things show up when you wipe the fog ♥</Finale> : <Hint>wipe the glass with your finger</Hint>}
    </div>
  );
}
