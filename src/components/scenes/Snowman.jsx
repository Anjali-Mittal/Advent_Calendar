import { useRef, useState } from 'react';
import { ease, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { box, limb } from './people';
import { bundled, night, pine, snowfall } from './winter';

const LINES = [
  'Build him with me. Roll the snow.',
  'Now give him a face.',
  'Look at our little guy. I love him.',
];
const BALLS = ['base', 'middle', 'head'];
const EXTRAS = ['eyes', 'nose', 'buttons', 'arms', 'scarf', 'hat'];

export function Snowman({ text, sign }) {
  const lines = LINES;
  const [step, setStep] = useState(0);
  const S = useRef({ on: {}, drag: null, done: null });

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, floor = h * 0.6;
    // Where each part sits, measured from the foot of the snowman.
    const spot = { base: [0, -58], middle: [0, -152], head: [0, -228], eyes: [0, -238], nose: [0, -224], buttons: [0, -152], arms: [0, -160], scarf: [0, -192], hat: [0, -262] };
    const part = (k, x, y, s) => {
      g.save(); g.translate(x, y); g.scale(s, s);
      const ball = (r) => { oval(g, 0, 0, r, r, '#fdfdff'); oval(g, r * 0.25, r * 0.3, r * 0.6, r * 0.5, 'rgba(180,192,230,.35)'); };
      if (k === 'base') ball(64);
      if (k === 'middle') ball(48);
      if (k === 'head') ball(38);
      if (k === 'eyes') { [-13, 13].forEach((d) => oval(g, d, 0, 5, 5, '#26222b')); for (let i = 0; i < 5; i++) oval(g, (i - 2) * 7, 25 - Math.abs(i - 2) * 3, 2.6, 2.6, '#26222b'); }
      if (k === 'nose') { g.beginPath(); g.moveTo(0, -6); g.lineTo(32, 2); g.lineTo(0, 7); g.closePath(); g.fillStyle = '#ee8a2f'; g.fill(); }
      if (k === 'buttons') [-18, 0, 18].forEach((d) => oval(g, 0, d, 6, 6, '#3b2a2a'));
      if (k === 'arms') [-1, 1].forEach((d) => { limb(g, [[d * 40, 0], [d * 72, -6], [d * 96, -34]], 6, '#6b4128'); limb(g, [[d * 78, -16], [d * 92, -12], [d * 102, -14]], 4, '#6b4128'); });
      if (k === 'scarf') { box(g, -36, -10, 72, 18, 9, '#c8432f'); box(g, 12, -2, 17, 46, 6, '#c8432f'); }
      if (k === 'hat') { box(g, -38, -2, 76, 10, 5, '#2b2632'); box(g, -25, -40, 50, 42, 6, '#2b2632'); box(g, -25, -12, 50, 8, 2, '#d9566f'); }
      g.restore();
    };
    const tray = () => {
      const on = S.current.on, ball = BALLS.find((k) => !on[k]);
      if (ball) return [{ k: ball, x: cx, y: h * 0.72, s: 0.55 * u, hit: 46 * u }];
      return EXTRAS.map((k, i) => ({ k, x: cx + ((i % 3) - 1) * 112 * u, y: h * (i < 3 ? 0.665 : 0.755), s: (k === 'arms' ? 0.32 : 0.8) * u, hit: 44 * u })).filter((p) => !on[p.k]);
    };
    return {
      down(x, y) { const p = tray().find((q) => Math.hypot(x - q.x, y - q.y) < q.hit); if (p) S.current.drag = { k: p.k, x, y }; },
      move(x, y) { const d = S.current.drag; if (d) { d.x = x; d.y = y; } },
      up() {
        const s = S.current, d = s.drag;
        s.drag = null;
        // Anywhere over the snowman is good enough; it settles into place.
        if (!d || d.y > floor + 30 * u || Math.abs(d.x - cx) > 130 * u) return;
        s.on[d.k] = true;
        const balls = BALLS.every((k) => s.on[k]), all = balls && EXTRAS.every((k) => s.on[k]);
        setStep(all ? 2 : balls ? 1 : 0);
      },
      frame(t) {
        const s = S.current;
        night(g, w, h, t, 0.55);
        pine(g, w * 0.08, h * 0.55, 1.2 * u); pine(g, w * 0.93, h * 0.57, 1.4 * u);
        const all = BALLS.concat(EXTRAS).every((k) => s.on[k]);
        if (all && s.done === null) s.done = t;
        const join = all ? ease((t - s.done) / 1.4) : 0;
        if (all) {
          bundled(g, 'him', cx - (260 - 130 * join) * u, floor - 190 * u, 0.5 * u, t, true, 0.1);
          bundled(g, 'her', cx + (260 - 130 * join) * u, floor - 180 * u, 0.48 * u, t, true, -0.1, join);
        }
        oval(g, cx, floor + 4 * u, 90 * u, 14 * u, 'rgba(90,100,150,.3)');
        if (!s.on.base) { g.setLineDash([7, 9]); g.strokeStyle = 'rgba(70,80,140,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, floor - 58 * u, 64 * u, 0, 7); g.stroke(); g.setLineDash([]); }
        const hop = all ? -Math.abs(Math.sin(t * 3)) * 7 * u : 0;
        ['arms', 'base', 'middle', 'head', 'buttons', 'scarf', 'eyes', 'nose', 'hat'].forEach((k) => { if (s.on[k]) part(k, cx + spot[k][0] * u, floor + spot[k][1] * u + hop, u); });
        if (!all) tray().forEach((p) => { oval(g, p.x, p.y, 42 * u, 38 * u, 'rgba(40,50,100,.28)'); part(p.k, p.x - (p.k === 'nose' ? 14 * u : 0), p.y + (p.k === 'hat' ? 14 * u : 0), p.s); });
        if (s.drag) part(s.drag.k, s.drag.x, s.drag.y, u);
        if (all) for (let i = 0; i < 12; i++) { const q = (t * 0.22 + i / 12) % 1; g.save(); g.globalAlpha = (1 - q) * join; heart(g, cx + Math.sin(i * 2.4 + t) * 110 * u, floor - 120 * u - q * 260 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        snowfall(g, w, h, t);
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Build a snowman" />
      </div>
      {step === 2
        ? <EndNotes text={text} fallback={lines[2]} sign={sign || 'us'} />
        : <div className="cn-note" key={step}><div className="cn-note-text">{lines[step]}</div></div>}
    </div>
  );
}
