import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HIS, HOOD_HER, HOOD_HIS, box, herHead, hisHead, hoodie, limb } from './people';

const LINES = [
  'Make our pizza. Tap or drag.',
  'In the oven it goes…',
  'Best pizza ever, because we made it.',
];
const INGREDIENTS = ['sauce', 'cheese', 'tomato', 'mushroom', 'olive', 'capsicum', 'basil'];
const R = 128;

function topping(g, kind, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (kind === 'tomato') { oval(g, 0, 0, 15, 15, '#c8432f'); oval(g, 0, 0, 10, 10, '#e4664a'); for (let i = 0; i < 5; i++) oval(g, Math.cos(i * 1.26) * 5, Math.sin(i * 1.26) * 5, 1.6, 2.4, '#ffd9a0', i); }
  if (kind === 'mushroom') { g.beginPath(); g.arc(0, 0, 15, Math.PI, 0); g.closePath(); g.fillStyle = '#d9b99a'; g.fill(); box(g, -5, -1, 10, 14, 4, '#f0dcc4'); }
  if (kind === 'olive') { oval(g, 0, 0, 10, 10, '#2f2a2c'); oval(g, 0, 0, 4, 4, '#f6c95c'); }
  if (kind === 'capsicum') { g.beginPath(); g.arc(0, 0, 14, 0.2, Math.PI * 1.2); g.strokeStyle = '#4f8a3a'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); }
  if (kind === 'basil') { g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(0, -14, 14, 0); g.quadraticCurveTo(0, 14, -14, 0); g.fillStyle = '#4f8a3a'; g.fill(); g.strokeStyle = '#8fbf6a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); }
  g.restore();
}

// A random spot on the dough, in dough coordinates.
function scatter(reach) {
  const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R * reach;
  return [Math.cos(a) * d, Math.sin(a) * d, Math.random() * 6];
}

export function PizzaNight({ text, sign }) {
  const lines = LINES;
  const [step, setStep] = useState(0);
  const [added, setAdded] = useState(false);
  const S = useRef({ step: 0, since: null, sauce: [], cheese: [], tops: [], drag: null });
  const go = (n) => { S.current.step = n; S.current.since = null; setStep(n); };
  const restart = () => { Object.assign(S.current, { sauce: [], cheese: [], tops: [] }); setAdded(false); go(0); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, cy = h * 0.385;
    const bowls = INGREDIENTS.map((k, i) => (i < 2
      ? { k, x: cx + (i ? 48 : -48) * u, y: h * 0.63 }
      : { k, x: cx + (i - 4) * 72 * u, y: h * 0.712 }));
    const inside = (x, y, m = 1) => Math.hypot(x - cx, y - cy) < R * u * m;
    const spreads = (k) => k === 'sauce' || k === 'cheese';
    const spread = (k, x, y) => {
      if (!inside(x, y, 0.88)) return;
      S.current[k].push([(x - cx) / u, (y - cy) / u, Math.random() * 6]);
      setAdded(true);
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.step !== 0) return;
        const b = bowls.find((q) => Math.hypot(x - q.x, y - q.y) < 36 * u);
        if (b) s.drag = { k: b.k, x, y, from: [x, y], moved: false };
      },
      move(x, y) {
        const d = S.current.drag;
        if (!d) return;
        d.x = x; d.y = y;
        if (Math.hypot(x - d.from[0], y - d.from[1]) > 12) d.moved = true;
        if (spreads(d.k)) spread(d.k, x, y);
      },
      up() {
        const s = S.current, d = s.drag;
        s.drag = null;
        if (!d) return;
        // A tap puts it all over; a drag puts it where he lets go.
        if (spreads(d.k)) {
          if (!d.moved) { for (let i = 0; i < 40; i++) s[d.k].push(scatter(0.82)); setAdded(true); }
        } else if (!d.moved) {
          for (let i = 0; i < 3; i++) s.tops.push([d.k, ...scatter(0.75)]);
          setAdded(true);
        } else if (inside(d.x, d.y, 0.86)) {
          s.tops.push([d.k, (d.x - cx) / u, (d.y - cy) / u, Math.random() * 6]);
          setAdded(true);
        }
      },
      frame(t) {
        const s = S.current;
        if (s.since === null) s.since = t;
        const k = t - s.since;
        const wall = g.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, '#3b4a63'); wall.addColorStop(1, '#232a3d'); g.fillStyle = wall; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h * 0.22; y += 26 * u) for (let x = 0; x < w; x += 26 * u) box(g, x + 1, y + 1, 24 * u, 24 * u, 3, 'rgba(255,255,255,.05)');
        glow(g, cx, 0, 300 * u, '255,200,120', 0.35);
        const wood = g.createLinearGradient(0, h * 0.2, 0, h); wood.addColorStop(0, '#9a6440'); wood.addColorStop(1, '#5c3824'); g.fillStyle = wood; g.fillRect(0, h * 0.21, w, h);
        g.strokeStyle = 'rgba(40,20,10,.25)'; g.lineWidth = 2; for (let y = h * 0.27; y < h; y += 46 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 6); g.stroke(); }
        if (s.step < 1) {
          oval(g, cx, cy + 10 * u, R * 1.2 * u, R * 1.2 * u, 'rgba(30,12,5,.3)'); oval(g, cx, cy, R * 1.19 * u, R * 1.19 * u, '#d9b184');
        } else {
          // the oven
          box(g, cx - 180 * u, cy - 180 * u, 360 * u, 360 * u, 36 * u, '#2b2a30'); box(g, cx - 158 * u, cy - 158 * u, 316 * u, 316 * u, 24 * u, '#15100f');
          glow(g, cx, cy + 90 * u, 240 * u, '255,120,40', 0.5 + Math.sin(t * 5) * 0.06);
        }
        const baked = s.step === 1 ? ease(k / 3.5) : s.step > 1 ? 1 : 0;
        const bite = s.step === 2;
        g.save(); g.translate(cx, cy);
        if (bite) g.scale(0.82, 0.82);
        oval(g, 0, 0, R * u, R * u, baked > 0.5 ? '#c8853f' : '#f0d3a0');
        oval(g, 0, 0, R * 0.9 * u, R * 0.9 * u, baked > 0.5 ? '#e0a656' : '#f7e2b8');
        g.save(); g.beginPath(); g.arc(0, 0, R * 0.9 * u, 0, 7); g.clip();
        s.sauce.forEach(([x, y]) => oval(g, x * u, y * u, 26 * u, 26 * u, '#b8392a'));
        s.cheese.forEach(([x, y, a]) => oval(g, x * u, y * u, 20 * u, 12 * u, baked > 0.5 ? '#f2b843' : '#ffe7a3', a));
        const r = rng(5); if (baked > 0.4) for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R * 0.85; oval(g, Math.cos(a) * d * u, Math.sin(a) * d * u, (2 + r() * 5) * u, (2 + r() * 4) * u, 'rgba(160,80,20,.35)'); }
        g.restore();
        s.tops.forEach(([kind, x, y, a]) => topping(g, kind, x * u, y * u, u * 1.25, a));
        if (baked > 0.8) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 0.785) * R * u, Math.sin(i * 0.785) * R * u); g.moveTo(0, 0); g.lineTo(-Math.cos(i * 0.785) * R * u, -Math.sin(i * 0.785) * R * u); g.strokeStyle = 'rgba(120,60,20,.45)'; g.lineWidth = 2; g.stroke(); }
        g.restore();
        if (s.step === 1) { box(g, cx - 158 * u, cy - 158 * u, 316 * u, 316 * u, 24 * u, 'rgba(255,150,60,.12)'); if (k > 4.2) go(2); }
        if (bite) {
          [[-1, hisHead, HOOD_HIS], [1, herHead, HOOD_HER]].forEach(([d, head, shirt]) => {
            const x = cx + d * 100 * u, y = h * 0.66 + (1 - ease(k)) * 200 * u + Math.sin(t * 2 + d) * 3;
            g.save(); g.translate(x, y + 40 * u); g.scale(u, u); hoodie(g, 0, 0, 140, 320, shirt); g.restore();
            g.save(); g.translate(x, y); g.rotate(-d * 0.1); g.scale(0.95 * u, 0.95 * u); head(g, true, t); g.restore();
          });
          for (let i = 0; i < 12; i++) { const q = (t * 0.25 + i / 12) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx + Math.sin(i * 2.4 + t) * 70 * u, h * 0.62 - q * 300 * u, (7 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        }
        const food = (kind, x, y, size) => {
          if (kind === 'sauce') { oval(g, x, y, 17 * size, 15 * size, '#b8392a'); oval(g, x - 4 * size, y - 4 * size, 5 * size, 3 * size, '#d9604c'); }
          else if (kind === 'cheese') [[-8, -3, 0.5], [6, -6, 2.2], [1, 7, 1.2], [-4, 4, 2.8], [9, 4, 0.2]].forEach(([dx, dy, a]) => oval(g, x + dx * size, y + dy * size, 10 * size, 3.5 * size, '#ffd96a', a));
          else topping(g, kind, x, y, size, 0);
        };
        if (s.step === 0) bowls.forEach((b) => {
          oval(g, b.x, b.y + 5 * u, 33 * u, 30 * u, 'rgba(30,12,5,.3)'); oval(g, b.x, b.y, 32 * u, 30 * u, '#f6ead8'); oval(g, b.x, b.y, 25 * u, 23 * u, '#e6d2b8');
          if (spreads(b.k)) {
            food(b.k, b.x, b.y, u);
            g.fillStyle = '#fff1de'; g.textAlign = 'center'; g.font = `600 ${18 * u}px Caveat, cursive`;
            g.fillText(b.k, b.x + (b.k === 'sauce' ? -56 : 58) * u, b.y + 6 * u);
          } else [[-8, -4, 0.3], [8, -2, 2], [0, 9, 4]].forEach(([dx, dy, a]) => topping(g, b.k, b.x + dx * u, b.y + dy * u, u * 0.8, a));
        });
        const d = s.drag;
        if (d && d.moved) {
          food(d.k, d.x, d.y, u * 1.5);
          limb(g, [[d.x + 90 * u, h], [d.x + 50 * u, d.y + 110 * u], [d.x + 14 * u, d.y + 26 * u]], 34 * u, HOOD_HIS[0]);
          oval(g, d.x + 12 * u, d.y + 22 * u, 17 * u, 15 * u, HIS.skin);
        }
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Make a pizza together" />
      </div>
      {step === 0 && added && <button type="button" className="fx-btn" onClick={() => go(1)}>bake it</button>}
      {step === 2
        ? <EndNotes text={text} fallback={lines[2]} sign={sign || 'us'} />
        : <div className="cn-note" key={step}><div className="cn-note-text">{lines[step]}</div></div>}
      {step === 2 && <button type="button" className="fx-btn" onClick={restart}>make another</button>}
    </div>
  );
}
