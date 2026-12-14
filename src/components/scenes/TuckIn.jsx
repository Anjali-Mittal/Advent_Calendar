import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { HIS, PINK, box, herHead, hisHead, limb, useLines } from './people';

const LINES = [
  'I’m sleepy. Pull my blanket up?',
  'Now switch off the lamp.',
  'Goodnight kiss? Tap my forehead.',
  'Goodnight. Dream of us.',
];

export function TuckIn({ text, sign }) {
  const lines = useLines(text, LINES);
  const [step, setStep] = useState(0);
  const S = useRef({ step: 0, since: null, pull: 0, hold: false });
  const go = (n) => { S.current.step = n; S.current.since = null; setStep(n); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2;
    const headY = h * 0.39, low = h * 0.67, high = headY + 66 * u;
    const lamp = [cx + 142 * u, h * 0.3];
    const drag = (y) => {
      const s = S.current;
      s.pull = Math.max(s.pull, Math.min(1, (low - y) / (low - high)));
      if (s.pull > 0.93) { s.pull = 1; s.hold = false; go(1); }
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.step === 0 && y > headY) s.hold = true;
        else if (s.step === 1 && Math.hypot(x - lamp[0], y - lamp[1]) < 70 * u) go(2);
        else if (s.step === 2 && Math.hypot(x - cx, y - headY) < 90 * u) go(3);
      },
      move(x, y) { if (S.current.hold) drag(y); },
      up() { S.current.hold = false; },
      frame(t) {
        const s = S.current;
        if (s.since === null) s.since = t;
        const k = t - s.since;
        const dark = s.step < 2 ? 0 : s.step === 2 ? ease(k / 0.9) : 1;
        g.fillStyle = '#6d5a78'; g.fillRect(0, 0, w, h);
        // window
        box(g, cx - 180 * u, h * 0.09, 120 * u, 130 * u, [60 * u, 60 * u, 6, 6], '#141a40');
        const r = rng(6); for (let i = 0; i < 18; i++) oval(g, cx - 172 * u + r() * 104 * u, h * 0.11 + r() * 100 * u, 1.3, 1.3, `rgba(255,248,220,${0.4 + 0.5 * Math.abs(Math.sin(t * 1.3 + i))})`);
        oval(g, cx - 92 * u, h * 0.13, 14 * u, 14 * u, '#fff1cf');
        box(g, cx - 160 * u, headY - 100 * u, 320 * u, 220 * u, [80 * u, 80 * u, 0, 0], '#5c3424');
        box(g, cx - 150 * u, headY - 20 * u, 300 * u, h, 30 * u, '#f3e6dc');
        box(g, cx - 108 * u, headY - 66 * u, 216 * u, 136 * u, 56 * u, '#fffaf3');
        // nightstand and lamp
        box(g, lamp[0] - 30 * u, h * 0.36, 66 * u, 90 * u, 8, '#7a4a32');
        box(g, lamp[0] - 3 * u, lamp[1], 6 * u, h * 0.36 - lamp[1], 2, '#d9b66a');
        g.beginPath(); g.moveTo(lamp[0] - 32 * u, lamp[1] + 6 * u); g.lineTo(lamp[0] - 18 * u, lamp[1] - 34 * u); g.lineTo(lamp[0] + 18 * u, lamp[1] - 34 * u); g.lineTo(lamp[0] + 32 * u, lamp[1] + 6 * u); g.closePath(); g.fillStyle = dark > 0.5 ? '#8d7a68' : '#ffe2a8'; g.fill();
        // her, resting
        box(g, cx - 60 * u, headY + 54 * u, 120 * u, 160 * u, 40 * u, '#c9a7c8');
        g.save(); g.translate(cx, headY + Math.sin(t * 1.4) * 2); g.rotate(-0.08); g.scale(1.05 * u, 1.05 * u);
        herHead(g, s.step >= 2 || t % 5 > 3.6, t);
        g.restore();
        // blanket
        const top = low + (high - low) * s.pull + (s.pull === 1 ? Math.sin(t * 1.4) * 2 : 0);
        g.beginPath(); g.moveTo(cx - 162 * u, top + 16 * u); g.quadraticCurveTo(cx - 60 * u, top - 14 * u, cx, top + 4 * u); g.quadraticCurveTo(cx + 70 * u, top + 20 * u, cx + 162 * u, top); g.lineTo(cx + 176 * u, h); g.lineTo(cx - 176 * u, h); g.closePath(); g.fillStyle = '#c2566b'; g.fill();
        g.save(); g.clip(); g.fillStyle = 'rgba(255,230,220,.16)'; for (let x = cx - 190 * u; x < cx + 190 * u; x += 52 * u) g.fillRect(x, 0, 14 * u, h); for (let y = top + 40 * u; y < h; y += 52 * u) g.fillRect(0, y, w, 14 * u); g.restore();
        g.strokeStyle = '#fff1e4'; g.lineWidth = 16 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 158 * u, top + 18 * u); g.quadraticCurveTo(cx - 60 * u, top - 12 * u, cx, top + 6 * u); g.quadraticCurveTo(cx + 70 * u, top + 22 * u, cx + 158 * u, top + 2 * u); g.stroke();
        if (s.step === 0) { const hx = cx - 92 * u, hy = top + 6 * u; limb(g, [[-40, hy + 190 * u], [hx - 70 * u, hy + 90 * u], [hx, hy]], 34 * u, PINK); oval(g, hx + 6 * u, hy, 19 * u, 15 * u, HIS.skin); if (!s.hold) { g.save(); g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 4); g.fillStyle = '#fff'; g.font = `${34 * u}px serif`; g.textAlign = 'center'; g.fillText('↑', cx, top - 4 * u + Math.sin(t * 4) * 6); g.restore(); } }
        // night falls
        g.fillStyle = `rgba(12,10,40,${0.62 * dark})`; g.fillRect(0, 0, w, h);
        glow(g, lamp[0], lamp[1], 250 * u, '255,190,110', 0.4 * (1 - dark));
        glow(g, cx - 92 * u, h * 0.13, 230 * u, '150,170,255', 0.25 * dark);
        if (s.step === 1) { g.strokeStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 4)})`; g.lineWidth = 3; g.beginPath(); g.arc(lamp[0], lamp[1] - 12 * u, 46 * u, 0, 7); g.stroke(); }
        if (s.step === 3) {
          // he leans in, kisses her forehead, and stays
          const lean = k < 2.6 ? ease(k / 1.2) : 1 - 0.12 * ease((k - 2.6) / 1.5);
          const x = cx - (270 - 214 * lean) * u, y = headY - 62 * u - (1 - lean) * 40 * u;
          g.save(); g.translate(x, y); g.rotate(0.45 * lean); g.scale(u, u); box(g, -70, 46, 140, 240, 56, PINK); hisHead(g, true, t); g.restore();
          if (k > 1.1) for (let i = 0; i < 9; i++) { const q = ((k - 1.1) * 0.3 + i / 9) % 1; g.save(); g.globalAlpha = (1 - q) * 0.9; heart(g, cx + Math.sin(i * 2.4 + t) * 60 * u, headY - 50 * u - q * 160 * u, (6 + (i % 3) * 2) * u, '#ff9fb4'); g.restore(); }
          g.fillStyle = '#e8ddff'; g.textAlign = 'center';
          for (let i = 0; i < 3; i++) { const q = (t * 0.3 + i / 3) % 1; g.globalAlpha = 1 - q; g.font = `${(16 + q * 18) * u}px serif`; g.fillText('z', cx + (60 + q * 40) * u, headY - (20 + q * 100) * u); }
          g.globalAlpha = 1;
        }
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Tuck her in" />
      </div>
      <div className="cn-note" key={step}>
        <div className="cn-note-text">{lines[step]}</div>
        {step === 3 && <div className="cn-final-sign fx-sign">— {sign || 'me'}</div>}
      </div>
    </div>
  );
}
