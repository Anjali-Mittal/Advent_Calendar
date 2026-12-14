import { useRef, useState } from 'react';
import { ease, glow, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { useNotes } from './common';
import { TREE_LINES } from './treeLines';
import { HIS, box, limb } from './people';
import { standing } from './figures';

const MEMORIES = [
  '15 April. It didn’t even feel like a date.',
  'How you laugh when you can’t stop.',
  'The way you listen to me.',
  'Your hugs. The long ones.',
  'How safe I feel with you.',
  'Every ordinary day with you.',
];
const STAR = 'Now tap the star. I’ll lift you.';
const COLORS = ['#e0566a', '#f2b53c', '#6fb4d9', '#b58adf', '#8fc77a', '#f08a4b', '#ff9fb4', '#4fc3a8'];
// Hanging places on the tree, measured from its foot.
const HOOKS = [[-62, -74], [52, -96], [-24, -134], [38, -176], [-28, -212], [10, -256], [6, -64], [-2, -174]];

export function MemoryTree({ text, sign, config }) {
  const [intro, end] = TREE_LINES.map(([key, , fallback]) => config?.[key]?.trim() || fallback);
  const notes = useNotes(text);
  // One bauble for each memory, six at least.
  const count = Math.max(MEMORIES.length, notes.length);
  const lines = [intro, ...Array.from({ length: count }, (_, i) => notes[i] || MEMORIES[i]), STAR, end];
  const STAR_AT = count + 1, END_AT = count + 2;
  const [line, setLine] = useState(0);
  const S = useRef({ hung: [], drag: null, lit: null });

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, floor = h * 0.62, top = floor - 318 * u;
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
        const age = s.lit === null ? 0 : t - s.lit;
        const lift = s.lit === null ? 0 : ease(age / 1.6);
        const lit = s.lit === null ? 0 : ease((age - 2) / 1.2);
        const wall = g.createLinearGradient(0, 0, 0, floor); wall.addColorStop(0, '#2b1c3a'); wall.addColorStop(1, '#5a3550');
        g.fillStyle = wall; g.fillRect(0, 0, w, h);
        g.fillStyle = '#7a4c36'; g.fillRect(0, floor, w, h);
        oval(g, cx, floor + 14 * u, 185 * u, 26 * u, '#a63d52'); oval(g, cx, floor + 14 * u, 150 * u, 19 * u, '#bd5266');
        glow(g, cx, floor - 160 * u, (210 + 90 * lit) * u, '255,200,120', 0.18 + 0.3 * lit);
        box(g, cx - 14 * u, floor - 30 * u, 28 * u, 36 * u, 4, '#4a2f22');
        // soft scalloped tiers
        [[116, -24, -130, '#24503f'], [98, -90, -192, '#2c614b'], [76, -152, -252, '#347158'], [52, -214, -304, '#3d8266']].forEach(([half, lo, hi, c]) => {
          g.beginPath(); g.moveTo(cx, floor + hi * u);
          g.quadraticCurveTo(cx + half * 0.35 * u, floor + (lo - 26) * u, cx + half * u, floor + lo * u);
          for (let k = 0; k < 4; k++) { const x0 = cx + (half - (k * half) / 2) * u, x1 = x0 - (half / 2) * u; g.quadraticCurveTo((x0 + x1) / 2, floor + (lo + 20) * u, x1, floor + lo * u); }
          g.quadraticCurveTo(cx - half * 0.35 * u, floor + (lo - 26) * u, cx, floor + hi * u);
          g.fillStyle = c; g.fill();
        });
        // gold ribbon garland and lights
        g.strokeStyle = 'rgba(240,205,120,.75)'; g.lineWidth = 3 * u; g.lineCap = 'round';
        [[-84, -58, 80, -92], [-66, -124, 62, -158], [-48, -190, 42, -218]].forEach(([x0, y0, x1, y1]) => {
          g.beginPath(); g.moveTo(cx + x0 * u, floor + y0 * u); g.quadraticCurveTo(cx, floor + (y0 + 8) * u, cx + x1 * u, floor + y1 * u); g.stroke();
        });
        for (let i = 0; i < 22; i++) {
          const q = i / 22, x = cx + Math.sin(i * 2.3) * (92 - 72 * q) * u, y = floor - (40 + 240 * q) * u;
          const on = 0.35 + 0.65 * lit * Math.abs(Math.sin(t * 2.5 + i));
          glow(g, x, y, 11 * u, '255,220,140', on * 0.8); oval(g, x, y, 2.2 * u, 2.2 * u, `rgba(255,236,170,${0.5 + 0.5 * on})`);
        }
        s.hung.forEach((p, i) => { if (p) bauble(i, cx + p[0] * u, floor + p[1] * u + Math.sin(t * 1.8 + i) * 1.5, u * 0.92); });
        // presents
        [[-64, 30, '#e8a13d'], [34, 26, '#6fa7c9']].forEach(([x, s2, c]) => { box(g, cx + x * u, floor - s2 * u + 12 * u, s2 * 1.2 * u, s2 * u, 4, c); box(g, cx + (x + s2 * 0.52) * u, floor - s2 * u + 12 * u, 6 * u, s2 * u, 1, '#fff1de'); });

        const ready = full();
        const star = (x, y, r) => {
          if (ready) glow(g, x, y, (r * 1.8 + 80 * lit * u), '255,230,140', 0.5 + 0.3 * Math.sin(t * 4));
          g.save(); g.translate(x, y); g.rotate(Math.sin(t) * 0.08);
          g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath();
          g.fillStyle = ready ? '#ffe27a' : '#c9b26e'; g.fill(); g.restore();
        };
        const placed = lift >= 1;
        if (placed) star(cx, top, 24 * u);
        else if (ready) glow(g, cx, top, 36 * u, '255,230,140', 0.45 + 0.35 * Math.sin(t * 4));

        // us: she reaches for whatever is being hung, he lifts her to the top
        const k = 0.4 * u;
        const drag = s.drag ? [s.drag.x, s.drag.y] : null;
        const hisX = cx + (148 - 154 * lift) * u;
        standing(g, 'him', hisX, floor + 26 * u, k, t, { happy: lit > 0, arms: lift === 0, reach: drag && drag[0] > cx ? drag : null });
        const herX = cx + (-148 + 82 * lift) * u, herFeet = floor + (26 - 122 * lift) * u;
        const hold = lift > 0 ? [cx - (placed ? 26 : 4) * u, top + (placed ? 26 : 10) * u] : drag && drag[0] <= cx ? drag : [herX + 34 * u, floor - 88 * u];
        standing(g, 'her', herX, herFeet, k * 0.94, t, { happy: lit > 0 || lift > 0, reach: hold });
        if (!placed) star(hold[0], hold[1] - 12 * u, 19 * u);
        // his arms round her legs, so she is clearly held
        if (lift > 0) {
          const hy = floor + 26 * u - 390 * k, kneeY = herFeet - 62 * u * 0.94;
          g.save();
          [-1, 1].forEach((d) => {
            const end = [herX - d * 9 * u, kneeY + d * 5 * u];
            limb(g, [[hisX + d * 23 * u, hy + 39 * u], [herX + d * 34 * u, kneeY + 38 * u], end], 12 * u, '#245443');
            oval(g, ...end, 7 * u, 6 * u, HIS.skin);
          });
          g.restore();
        }

        if (!ready) {
          box(g, cx - 188 * u, h * 0.715 - 30 * u, 376 * u, 62 * u, 14, 'rgba(20,10,28,.45)');
          HOOKS.slice(0, count).forEach((_, i) => { if (!s.hung[i] && s.drag?.i !== i) bauble(i, ...boxSpot(i), u); });
        }
        if (s.drag) bauble(s.drag.i, s.drag.x, s.drag.y, u * 1.3);
        if (lit > 0) for (let i = 0; i < 12; i++) { const q = (t * 0.2 + i / 12) % 1; g.save(); g.globalAlpha = (1 - q) * lit; heart(g, cx + Math.sin(i * 2.4 + t) * (40 + q * 110) * u, floor - 60 * u - q * 340 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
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
