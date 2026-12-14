import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { useNotes } from './common';
import { box } from './people';

const INTRO = 'Decorate our tree. Every bauble holds something.';
const MEMORIES = [
  '15 April. It didn’t even feel like a date.',
  'How you laugh when you can’t stop.',
  'The way you listen to me.',
  'Your hugs. The long ones.',
  'How safe I feel with you.',
  'Every ordinary day with you.',
];
const STAR = 'Now tap the star.';
const END = 'Our tree. Our year. I love you.';
const COLORS = ['#e0566a', '#f2b53c', '#6fb4d9', '#b58adf', '#8fc77a', '#f08a4b', '#ff9fb4', '#4fc3a8'];
// Hanging places on the tree, measured from its foot.
const HOOKS = [[-78, -74], [62, -96], [-30, -138], [46, -184], [-34, -224], [14, -276], [8, -66], [-4, -188]];

export function MemoryTree({ text, sign }) {
  const notes = useNotes(text);
  // One bauble for each memory, six at least.
  const count = Math.max(MEMORIES.length, notes.length);
  const lines = [INTRO, ...Array.from({ length: count }, (_, i) => notes[i] || MEMORIES[i]), STAR, END];
  const STAR_AT = count + 1, END_AT = count + 2;
  const [line, setLine] = useState(0);
  const S = useRef({ hung: [], drag: null, lit: null });

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, floor = h * 0.62, top = floor - 352 * u;
    const boxSpot = (i) => [cx + (i - (count - 1) / 2) * (count > 6 ? 46 : 60) * u, h * 0.715];
    const bauble = (i, x, y, k) => {
      g.strokeStyle = '#e9d9a8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 20 * k); g.lineTo(x, y - 13 * k); g.stroke();
      box(g, x - 5 * k, y - 18 * k, 10 * k, 7 * k, 2, '#e9d9a8');
      oval(g, x, y, 17 * k, 17 * k, COLORS[i]); oval(g, x - 6 * k, y - 6 * k, 5 * k, 4 * k, 'rgba(255,255,255,.65)');
    };
    const full = () => S.current.hung.filter(Boolean).length === count;
    return {
      down(x, y) {
        const s = S.current;
        if (full() && Math.hypot(x - cx, y - top) < 46 * u) { if (s.lit === null) s.lit = -1; setLine(END_AT); return; }
        for (let i = 0; i < count; i++) {
          if (s.hung[i]) { const [hx, hy] = s.hung[i]; if (Math.hypot(x - (cx + hx * u), y - (floor + hy * u)) < 24 * u) { setLine(i + 1); return; } }
          else { const [bx, by] = boxSpot(i); if (Math.hypot(x - bx, y - by) < 30 * u) { s.drag = { i, x, y }; return; } }
        }
      },
      move(x, y) { const d = S.current.drag; if (d) { d.x = x; d.y = y; } },
      up() {
        const s = S.current, d = s.drag;
        s.drag = null;
        if (!d || d.y > floor || d.y < top || Math.abs(d.x - cx) > 140 * u) return;
        s.hung[d.i] = HOOKS[s.hung.filter(Boolean).length];
        setLine(d.i + 1);
      },
      frame(t) {
        const s = S.current;
        if (s.lit === -1) s.lit = t;
        const lit = s.lit === null ? 0 : ease((t - s.lit) / 1.5);
        g.fillStyle = '#3a2742'; g.fillRect(0, 0, w, h);
        const r = rng(2); for (let i = 0; i < 90; i++) oval(g, r() * w, r() * floor, 2, 2, 'rgba(255,230,200,.12)');
        g.fillStyle = '#6a4430'; g.fillRect(0, floor, w, h);
        glow(g, cx, floor - 170 * u, (210 + 90 * lit) * u, '255,200,120', 0.16 + 0.3 * lit);
        box(g, cx - 16 * u, floor - 36 * u, 32 * u, 40 * u, 4, '#4a2f22');
        [[132, -30, -150], [108, -110, -228], [82, -188, -300], [56, -256, -344]].forEach(([half, b, a], i) => {
          g.beginPath(); g.moveTo(cx - half * u, floor + b * u); g.quadraticCurveTo(cx, floor + (b + 26) * u, cx + half * u, floor + b * u); g.lineTo(cx, floor + a * u); g.closePath(); g.fillStyle = i % 2 ? '#2f6150' : '#285646'; g.fill();
        });
        for (let i = 0; i < 34; i++) {
          const q = i / 34, x = cx + Math.sin(q * 25) * (125 - 100 * q) * u, y = floor - (44 + 280 * q) * u;
          const on = 0.3 + 0.7 * lit * Math.abs(Math.sin(t * 2.5 + i));
          glow(g, x, y, 13 * u, '255,220,140', on * 0.8); oval(g, x, y, 2.4 * u, 2.4 * u, `rgba(255,236,170,${0.4 + 0.6 * on})`);
        }
        s.hung.forEach((p, i) => { if (p) bauble(i, cx + p[0] * u, floor + p[1] * u + Math.sin(t * 1.8 + i) * 1.5, u); });
        // the star
        g.save(); g.translate(cx, top); g.rotate(Math.sin(t) * 0.08);
        const ready = full();
        if (ready) glow(g, 0, 0, (44 + 80 * lit) * u, '255,230,140', 0.5 + 0.3 * Math.sin(t * 4));
        g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = (i % 2 ? 11 : 27) * u; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath();
        g.fillStyle = lit > 0 ? '#ffe27a' : ready ? '#d9c27a' : '#8d7f62'; g.fill(); g.restore();
        // presents
        [[-150, 44, '#c9566b'], [106, 36, '#6fa7c9']].forEach(([x, s2, c]) => { box(g, cx + x * u, floor - s2 * u + 12 * u, s2 * 1.2 * u, s2 * u, 4, c); box(g, cx + (x + s2 * 0.52) * u, floor - s2 * u + 12 * u, 7 * u, s2 * u, 1, '#fff1de'); });
        if (!ready) {
          box(g, cx - 188 * u, h * 0.715 - 34 * u, 376 * u, 66 * u, 14, 'rgba(20,10,28,.45)');
          HOOKS.slice(0, count).forEach((_, i) => { if (!s.hung[i] && s.drag?.i !== i) bauble(i, ...boxSpot(i), u); });
        }
        if (s.drag) bauble(s.drag.i, s.drag.x, s.drag.y, u * 1.3);
        if (lit > 0) for (let i = 0; i < 14; i++) { const q = (t * 0.2 + i / 14) % 1; g.save(); g.globalAlpha = (1 - q) * lit; heart(g, cx + Math.sin(i * 2.4 + t) * (40 + q * 110) * u, floor - 60 * u - q * 340 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
      },
    };
  }, [count]);

  const hung = S.current.hung.filter(Boolean).length;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Decorate the tree with memories" />
      </div>
      <div className="cn-note" key={`${line}-${hung}`}>
        <div className="cn-note-text">{lines[line]}</div>
        {hung === count && line !== END_AT && <div className="cn-note-head" style={{ textAlign: 'right' }}>{lines[STAR_AT]}</div>}
        {line === END_AT && <div className="cn-final-sign fx-sign">— {sign || 'us'}</div>}
      </div>
    </div>
  );
}
