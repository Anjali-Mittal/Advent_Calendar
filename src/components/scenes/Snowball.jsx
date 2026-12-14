import { useRef, useState } from 'react';
import { ease, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { useLines } from './people';
import { bundled, night, pine, snowfall } from './winter';

const LINES = [
  'Snowball fight! Swipe up to throw.',
  'Hey! That got my scarf.',
  'Okay okay, one more…',
  'You win. Come warm my hands?',
];
const WIN = 5;

export function Snowball({ text, sign }) {
  const lines = useLines(text, LINES);
  const [hits, setHits] = useState(0);
  const S = useRef({ from: null, balls: [], splats: [], hits: 0, hitAt: -9, next: 4, won: null, t: 0 });

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2;
    const herY = h * 0.34, line = h * 0.45;
    const herX = (t) => cx + Math.sin(t * 1.1) * 90 * u + Math.sin(t * 2.3) * 28 * u;
    return {
      down(x, y) { if (S.current.hits < WIN) { S.current.from = [x, y]; S.current.to = [x, y]; } },
      move(x, y) { if (S.current.from) S.current.to = [x, y]; },
      up() {
        const s = S.current;
        if (!s.from) return;
        const [fx, fy] = s.from, [x, y] = s.to, dy = y - fy;
        s.from = null;
        if (dy > -30) return;
        // The swipe's direction decides where it lands.
        const tx = fx + ((x - fx) / -dy) * (fy - line);
        s.balls.push({ x: fx, y: Math.max(fy, h * 0.62), tx, at: s.t });
      },
      frame(t) {
        const s = S.current;
        s.t = t;
        night(g, w, h, t, 0.5);
        [[30, 0.52, 1.1], [80, 0.5, 0.7], [330, 0.51, 0.9], [368, 0.54, 1.3]].forEach(([x, y, k]) => pine(g, x * (w / 390), h * y, k * u));
        const won = s.hits >= WIN;
        if (won && s.won === null) s.won = t;
        const come = won ? ease((t - s.won) / 1.6) : 0;
        const x = herX(won ? s.won : t) * (1 - come) + cx * come;
        const flinch = t - s.hitAt < 0.8;
        bundled(g, 'her', x + (flinch ? Math.sin(t * 40) * 4 : 0), herY + come * 60 * u, (0.46 + come * 0.36) * u, t, flinch || won, flinch ? 0.16 : 0, won ? come : 0);
        s.balls = s.balls.filter((b) => {
          const q = (t - b.at) / 0.6;
          if (q >= 1) {
            if (!won && Math.abs(b.tx - herX(t)) < 66 * u) { s.hits += 1; s.hitAt = t; s.splats.push({ x: b.tx, y: line, at: t, r: 24 * u, life: 0.8 }); setHits(s.hits); }
            else s.splats.push({ x: b.tx, y: line + 70 * u, at: t, r: 13 * u, life: 1.6 });
            return false;
          }
          oval(g, b.x + (b.tx - b.x) * q, b.y + (line - b.y) * q - Math.sin(q * 3.14) * 90 * u, (26 - 14 * q) * u, (26 - 14 * q) * u, '#fff');
          return true;
        });
        // she throws back
        if (!won && s.hits > 0 && t > s.next) { s.next = t + 3.5; s.splats.push({ x: cx + Math.sin(t * 7) * 120 * u, y: h * 0.55, at: t + 0.45, r: 62 * u, life: 1.1, from: [x, herY + 90 * u] }); }
        s.splats = s.splats.filter((p) => {
          const age = t - p.at;
          if (age < 0) { const q = 1 + age / 0.45; oval(g, p.from[0] + (p.x - p.from[0]) * q, p.from[1] + (p.y - p.from[1]) * q, (10 + 34 * q) * u, (10 + 34 * q) * u, '#fff'); return true; }
          if (age > p.life) return false;
          g.save(); g.globalAlpha = 1 - age / p.life;
          for (let i = 0; i < 11; i++) { const a = i * 0.571, d = p.r * (0.5 + age * 1.6); oval(g, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d + age * 30, p.r * 0.28, p.r * 0.28, '#fff'); }
          oval(g, p.x, p.y, p.r * 0.7, p.r * 0.6, '#fff');
          g.restore();
          return true;
        });
        if (!won) { // the next snowball, ready in his mitten
          oval(g, cx, h * 0.72, 34 * u, 34 * u, '#fff'); oval(g, cx - 9 * u, h * 0.72 - 9 * u, 10 * u, 8 * u, '#dfe8ff');
          oval(g, cx + 4 * u, h * 0.72 + 30 * u, 44 * u, 22 * u, '#e8a13d');
        } else for (let i = 0; i < 12; i++) { const q = (t * 0.22 + i / 12) % 1; g.save(); g.globalAlpha = (1 - q) * come; heart(g, cx + Math.sin(i * 2.4 + t) * 100 * u, h * 0.6 - q * 320 * u, (7 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        snowfall(g, w, h, t);
      },
    };
  }, []);

  const step = hits >= WIN ? 3 : hits >= 3 ? 2 : hits >= 1 ? 1 : 0;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Snowball fight. Swipe up to throw." />
      </div>
      <div className="cn-note" key={step}>
        <div className="cn-note-text">{lines[step]}</div>
        {step < 3 && <div className="cn-note-head" style={{ textAlign: 'right' }}>hits {hits} / {WIN}</div>}
        {step === 3 && <div className="cn-final-sign fx-sign">— {sign || 'me'}</div>}
      </div>
    </div>
  );
}
