import { useRef, useState } from 'react';
import { ease, glow, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { bundled, night, pine } from './winter';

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
        night(g, w, h, t, 0.62);
        pine(g, w * 0.07, h * 0.64, 1.1 * u); pine(g, w * 0.94, h * 0.66, 1.3 * u);
        const busy = s.caught.some((c) => c.up === undefined);
        if (!busy && s.caught.length < 3 && t > s.next) { s.next = t + 1.1; const fromLeft = Math.random() > 0.5; s.stars.push({ x: fromLeft ? -20 : w + 20, y: h * (0.1 + Math.random() * 0.2), vx: (fromLeft ? 1 : -1) * (65 + Math.random() * 45), vy: 24 + Math.random() * 26, last: t }); }
        s.stars = s.stars.filter((q) => {
          const dt = Math.min(0.05, t - q.last); q.last = t; q.x += q.vx * dt; q.y += q.vy * dt;
          const trail = g.createLinearGradient(q.x, q.y, q.x - q.vx * 0.7, q.y - q.vy * 0.7); trail.addColorStop(0, 'rgba(255,240,190,.8)'); trail.addColorStop(1, 'rgba(255,240,190,0)');
          g.strokeStyle = trail; g.lineWidth = 4 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 0.7, q.y - q.vy * 0.7); g.stroke();
          star(q.x, q.y, 15 * u);
          return q.x > -60 && q.x < w + 60;
        });
        const done = s.caught.filter((c) => c.up !== undefined).length >= 3;
        bundled(g, 'him', cx - 68 * u, h * 0.47, 0.52 * u, t, done, 0.14);
        bundled(g, 'her', cx + 68 * u, h * 0.485, 0.5 * u, t, done, -0.14);
        s.caught.forEach((c, i) => {
          const p = ease((t - c.at) / 0.9), tx = cx + (i - 1) * 56 * u, ty = h * 0.33 - (i === 1 ? 20 * u : 0);
          let y = c.y + (ty - c.y) * p, a = 1;
          // once wished on, it rises back into the sky
          if (c.up !== undefined) { const q = ease((t - c.up) / 2.5); y -= q * h * 0.2; a = 1 - q * 0.4; }
          star(c.x + (tx - c.x) * p, y + Math.sin(t * 2 + i) * 4 * u, 18 * u, a);
        });
        if (done) for (let i = 0; i < 14; i++) { const q = (t * 0.2 + i / 14) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx + Math.sin(i * 2.4 + t) * 120 * u, h * 0.55 - q * 340 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        for (let i = 0; i < 16; i++) oval(g, (i * 97 + Math.sin(t + i) * 8) % w, (i * 131 + t * 18) % h, 1.6, 1.6, 'rgba(255,255,255,.7)');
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
        <form className="fx-wish" onSubmit={send}>
          <textarea value={wish} onChange={(e) => setWish(e.target.value)} placeholder="I wish…" aria-label="Your wish" rows={2} maxLength={300} />
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={sending || !wish.trim()}>{sending ? 'sending…' : 'send it up'}</button>
        </form>
      )}
      {step === 4
        ? <EndNotes text={text} fallback={lines[4]} sign={sign || 'me'} />
        : <div className="cn-note" key={step}><div className="cn-note-text">{lines[step]}</div></div>}
    </div>
  );
}
