import { useRef, useState } from 'react';
import { ease, glow } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { night } from './winter';
import { sitting } from './figures';

const LINES = [
  'Catch a falling star.',
  'One wish up. Catch another.',
  'One star left.',
  'Got it. Make a wish.',
  'Three wishes, safe with me.',
];

export function StarWish({ text, sign, onWish }) {
  const lines = LINES;
  const [sent, setSent] = useState(0);
  const [holding, setHolding] = useState(false);
  const [wish, setWish] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const S = useRef({ caught: [], stars: [], next: 0, t: 0 });
  // caught[i].up is the moment its wish was sent
  const step = holding ? 3 : sent >= 3 ? 4 : sent;

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2;
    const star = (x, y, r, a = 1) => {
      glow(g, x, y, r * 3.4, '255,232,150', 0.6 * a);
      g.beginPath(); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.closePath();
      g.fillStyle = `rgba(255,236,160,${a})`; g.fill();
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.caught.length >= 3 || s.caught.some((c) => c.up === undefined)) return;
        const i = s.stars.findIndex((q) => Math.hypot(x - q.x, y - q.y) < 46 * u);
        if (i < 0) return;
        const [q] = s.stars.splice(i, 1);
        s.caught.push({ x: q.x, y: q.y, at: s.t });
        setHolding(true);
      },
      frame(t) {
        const s = S.current;
        s.t = t;
        night(g, w, h, t, 0.64);
        const busy = s.caught.some((c) => c.up === undefined);
        // one falling star at a time
        if (!busy && s.caught.length < 3 && !s.stars.length && t > s.next) { const fromLeft = Math.random() > 0.5; s.stars.push({ x: fromLeft ? -20 : w + 20, y: h * (0.12 + Math.random() * 0.14), vx: (fromLeft ? 1 : -1) * (75 + Math.random() * 35), vy: 18 + Math.random() * 18, last: t }); }
        s.stars = s.stars.filter((q) => {
          const dt = Math.min(0.05, t - q.last); q.last = t; q.x += q.vx * dt; q.y += q.vy * dt;
          const trail = g.createLinearGradient(q.x, q.y, q.x - q.vx * 0.6, q.y - q.vy * 0.6); trail.addColorStop(0, 'rgba(255,240,190,.7)'); trail.addColorStop(1, 'rgba(255,240,190,0)');
          g.strokeStyle = trail; g.lineWidth = 3 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 0.6, q.y - q.vy * 0.6); g.stroke();
          star(q.x, q.y, 15 * u);
          const inside = q.x > -60 && q.x < w + 60;
          if (!inside) s.next = t + 0.5;
          return inside;
        });
        const done = s.caught.filter((c) => c.up !== undefined).length >= 3;
        sitting(g, cx, h * 0.5, 0.5 * u, t, done);
        s.caught.forEach((c, i) => {
          const p = ease((t - c.at) / 0.9);
          let x = c.x + (cx - c.x) * p, y = c.y + (h * 0.35 - c.y) * p, r = 22 * u, a = 1;
          // once wished on, it flies up and stays as a small star
          if (c.up !== undefined) { const q = ease((t - c.up) / 2); x += (cx + (i - 1) * 44 * u - x) * q; y += (h * 0.07 - y) * q; r = (22 - 13 * q) * u; }
          star(x, y + Math.sin(t * 2 + i) * 3 * u, r, a);
        });
        if (done) for (let i = 0; i < 8; i++) { const q = (t * 0.2 + i / 8) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx + Math.sin(i * 2.4 + t) * 100 * u, h * 0.48 - q * 220 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
      },
    };
  }, []);

  const send = async (e) => {
    e.preventDefault();
    if (!wish.trim()) return;
    setSending(true);
    setError('');
    try {
      await onWish?.(`His wish on a falling star:\n${wish.trim()}`);
      S.current.caught[S.current.caught.length - 1].up = S.current.t;
      setSent(S.current.caught.length);
      setHolding(false);
      setWish('');
    } catch (err) {
      setError(err?.message || 'Could not save it. Try again.');
    }
    setSending(false);
  };

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Catch falling stars" />
      </div>
      {holding && (
        <form className="fx-wish fx-wish-low" onSubmit={send}>
          <textarea value={wish} onChange={(e) => setWish(e.target.value)} placeholder="I wish…" aria-label="Your wish" rows={2} maxLength={300} />
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={sending || !wish.trim()}>{sending ? 'sending…' : 'send it up'}</button>
        </form>
      )}
      {holding ? null : step === 4
        ? <EndNotes text={text} fallback={lines[4]} sign={sign || 'me'} />
        : <div className="cn-note" key={step}><div className="cn-note-text">{lines[step]}</div></div>}
    </div>
  );
}
