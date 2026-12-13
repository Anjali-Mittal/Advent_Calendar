import { useState, useRef } from 'react';
import { DEFAULT_LOOK } from './SnowGlobe';
import { drawHer, ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';

const HIS = DEFAULT_LOOK.his, HER = DEFAULT_LOOK.her;
const PINK = '#efa9b8', PINK_DARK = '#d98a9c', BLACK = '#1d1a20', JEANS = '#4a6d99', JEANS_DARK = '#34517a';
const LINES = [
  '15 April. A cosy café, one afternoon.',
  'One pizza. Two drinks.',
  '“This doesn’t even feel like a date.”',
  '“I love you so much.”',
  'It still doesn’t feel like a date. It feels like home.',
];

function box(g, x, y, w, h, r, f) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); }
function limb(g, pts, width, color) {
  g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]);
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.stroke();
}

// Same face as the birthday scene. Origin = middle of the face.
function face(g, look, happy, t, lashes) {
  oval(g, 0, 0, 50, 57, look.skin);
  oval(g, -29, 20, 12, 7, 'rgba(226,90,100,.3)'); oval(g, 29, 20, 12, 7, 'rgba(226,90,100,.3)');
  g.strokeStyle = '#2a1712'; g.lineCap = 'round'; g.lineWidth = lashes ? 3 : 3.5;
  [-20, 20].forEach((x) => { g.beginPath(); g.moveTo(x - 10, -16); g.quadraticCurveTo(x, lashes ? -23 : -19, x + 10, -16); g.stroke(); });
  const blink = happy || t % 3.6 > 3.46;
  [-20, 20].forEach((x) => {
    if (blink) { g.lineWidth = 3; g.beginPath(); g.arc(x, 5, 8, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else { oval(g, x, 0, 5.4, 6.6, '#2a1712'); oval(g, x - 1.7, -2.4, 1.8, 1.8, '#fff'); }
  });
  g.strokeStyle = look.glasses; g.lineWidth = 2.2;
  [-20, 20].forEach((x) => { g.beginPath(); g.roundRect(x - 15.5, -11.5, 31, 25, 8); g.stroke(); });
  g.beginPath(); g.moveTo(-5, -2); g.quadraticCurveTo(0, -6, 5, -2); g.stroke();
  g.beginPath(); g.moveTo(-15, 29); g.quadraticCurveTo(0, happy ? 52 : 44, 15, 29); g.quadraticCurveTo(0, 35, -15, 29); g.fillStyle = '#8c2f42'; g.fill();
  g.beginPath(); g.moveTo(-11, 30.5); g.quadraticCurveTo(0, 36, 11, 30.5); g.quadraticCurveTo(0, 33, -11, 30.5); g.fillStyle = '#fff6ee'; g.fill();
}

function legs(g) {
  [-1, 1].forEach((d) => {
    limb(g, [[d * 30, 232], [d * 46, 262], [d * 42, 300]], 50, JEANS);
    limb(g, [[d * 42, 300], [d * 40, 350], [d * 38, 392]], 38, JEANS_DARK);
    oval(g, d * 40, 400, 26, 13, '#f3ece2');
  });
  box(g, -68, 196, 136, 52, 22, JEANS);
}

// She: black deep-neck top, blue jeans, short hair. `hands` are the two wrist points.
function her(g, t, happy, tilt, hands) {
  legs(g);
  box(g, -15, 40, 30, 40, 10, HER.skin);
  g.beginPath(); g.moveTo(-34, 68); g.bezierCurveTo(-72, 74, -74, 104, -62, 140); g.quadraticCurveTo(-52, 176, -64, 214);
  g.lineTo(64, 214); g.quadraticCurveTo(52, 176, 62, 140); g.bezierCurveTo(74, 104, 72, 74, 34, 68); g.closePath(); g.fillStyle = BLACK; g.fill();
  g.beginPath(); g.moveTo(-27, 68); g.bezierCurveTo(-24, 100, -12, 114, 0, 116); g.bezierCurveTo(12, 114, 24, 100, 27, 68); g.closePath(); g.fillStyle = HER.skin; g.fill();
  g.strokeStyle = '#d9b66a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, 70); g.quadraticCurveTo(0, 96, 14, 70); g.stroke(); oval(g, 0, 84, 3, 3, '#f3d58a');
  g.save(); g.rotate(tilt);
  oval(g, 0, -4, 62, 62, HER.hair);
  [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(d * 60, -8); g.bezierCurveTo(d * 74, 34, d * 68, 62, d * 40, 66); g.lineTo(d * 30, 20); g.closePath(); g.fillStyle = HER.hair; g.fill(); });
  face(g, HER, happy, t, true);
  [-1, 1].forEach((d) => {
    g.beginPath(); g.moveTo(0, -57); g.bezierCurveTo(d * 40, -67, d * 66, -37, d * 57, 12); g.bezierCurveTo(d * 62, 36, d * 64, 52, d * 52, 62);
    g.bezierCurveTo(d * 44, 42, d * 48, 22, d * 48, 4); g.bezierCurveTo(d * 46, -18, d * 22, -34, 0, -57); g.fillStyle = HER.hair; g.fill();
  });
  g.restore();
  hands.forEach(([x, y], i) => {
    const d = i ? 1 : -1;
    limb(g, [[d * 52, 92], [d * 100, 170], [x, y]], 27, BLACK);
    oval(g, x, y, 13, 12, HER.skin);
  });
}

// He: pink shirt, blue jeans.
function him(g, t, happy, tilt, hands) {
  legs(g);
  box(g, -19, 40, 38, 36, 10, HIS.skin);
  g.beginPath(); g.moveTo(-32, 62); g.bezierCurveTo(-92, 68, -92, 104, -76, 148); g.lineTo(-68, 214);
  g.lineTo(68, 214); g.lineTo(76, 148); g.bezierCurveTo(92, 104, 92, 68, 32, 62); g.closePath(); g.fillStyle = PINK; g.fill();
  g.beginPath(); g.moveTo(-18, 62); g.lineTo(0, 92); g.lineTo(18, 62); g.closePath(); g.fillStyle = HIS.skin; g.fill();
  [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(d * 18, 58); g.lineTo(d * 37, 66); g.lineTo(d * 22, 98); g.lineTo(0, 90); g.closePath(); g.fillStyle = '#f7c2ce'; g.fill(); g.strokeStyle = PINK_DARK; g.lineWidth = 1.5; g.stroke(); });
  g.strokeStyle = PINK_DARK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 92); g.lineTo(0, 214); g.stroke();
  [112, 140, 168, 196].forEach((y) => oval(g, 5, y, 2.6, 2.6, '#fff6ee'));
  g.save(); g.rotate(tilt);
  oval(g, -50, 4, 9, 13, HIS.skin); oval(g, 50, 4, 9, 13, HIS.skin);
  face(g, HIS, happy, t + 1.7, false);
  g.beginPath(); g.moveTo(-52, 2); g.bezierCurveTo(-66, -70, -20, -82, 10, -72); g.bezierCurveTo(52, -78, 66, -36, 51, 2); g.bezierCurveTo(46, -26, 36, -38, 24, -40); g.bezierCurveTo(0, -24, -30, -34, -42, -28); g.closePath(); g.fillStyle = HIS.hair; g.fill();
  g.restore();
  hands.forEach(([x, y], i) => {
    const d = i ? 1 : -1;
    limb(g, [[d * 66, 94], [d * 112, 170], [x, y]], 32, PINK);
    oval(g, x, y, 15, 13, HIS.skin);
  });
}

function cafe(g, w, h, u, t) {
  const wall = g.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, '#8a4f3d'); wall.addColorStop(1, '#4a2a24');
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  const r = rng(9);
  for (let y = 0, row = 0; y < h * 0.72; y += 22 * u, row++) for (let x = -(row % 2) * 30 * u; x < w; x += 60 * u) box(g, x + 1, y + 1, 58 * u, 20 * u, 2, `rgba(255,190,150,${0.03 + r() * 0.09})`);
  // afternoon window
  const wx = w / 2 - 148 * u, wy = h * 0.11, ww = 296 * u, wh = h * 0.36;
  box(g, wx - 9 * u, wy - 9 * u, ww + 18 * u, wh + 18 * u, [150 * u, 150 * u, 8, 8], '#e9d3b4');
  g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, [142 * u, 142 * u, 4, 4]); g.clip();
  const sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, '#bfe0ee'); sky.addColorStop(1, '#fff0c9'); g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
  for (let i = 0; i < 60; i++) oval(g, wx + r() * ww, wy + wh * (0.62 + r() * 0.4), (14 + r() * 20) * u, (12 + r() * 16) * u, ['#7fa86a', '#9cbc78', '#6b9460'][i % 3]);
  glow(g, wx + ww * 0.82, wy + wh * 0.24, 110 * u, '255,226,150', 0.8);
  g.restore();
  g.fillStyle = '#e9d3b4'; g.fillRect(w / 2 - 3 * u, wy, 6 * u, wh); g.fillRect(wx, wy + wh * 0.46, ww, 6 * u);
  box(g, wx - 18 * u, wy + wh + 6 * u, ww + 36 * u, 12 * u, 5, '#c9a67f');
  // hanging lamps
  [-118, 118].forEach((x, i) => {
    const lx = w / 2 + x * u, ly = h * 0.15 + Math.sin(t * 0.8 + i * 2) * 3 * u;
    g.strokeStyle = '#2a1a16'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ly); g.stroke();
    g.beginPath(); g.moveTo(lx - 24 * u, ly + 22 * u); g.quadraticCurveTo(lx, ly - 20 * u, lx + 24 * u, ly + 22 * u); g.closePath(); g.fillStyle = '#2f4a40'; g.fill();
    glow(g, lx, ly + 30 * u, 70 * u, '255,205,120', 0.5); oval(g, lx, ly + 23 * u, 9 * u, 6 * u, '#ffedb8');
  });
  // floor
  g.fillStyle = '#3a221c'; g.fillRect(0, h * 0.72, w, h);
  // slow dust in the sunlight
  for (let i = 0; i < 26; i++) oval(g, (r() * w + t * (4 + r() * 6)) % w, h * 0.12 + ((r() * h * 0.5 - t * 3) % (h * 0.5) + h * 0.5) % (h * 0.5), 1.4, 1.4, 'rgba(255,240,200,.45)');
}

function glass(g, x, y, u, color) {
  g.save(); g.translate(x, y); g.scale(u, u);
  g.strokeStyle = '#d9566f'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(3, -4); g.lineTo(12, -40); g.stroke();
  g.beginPath(); g.moveTo(-15, -26); g.lineTo(15, -26); g.lineTo(11, 18); g.lineTo(-11, 18); g.closePath(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.8; g.stroke();
  g.beginPath(); g.moveTo(-13.5, -17); g.lineTo(13.5, -17); g.lineTo(10, 16); g.lineTo(-10, 16); g.closePath(); g.fillStyle = color; g.fill();
  box(g, -8, -16, 9, 9, 2, 'rgba(255,255,255,.55)'); box(g, 1, -9, 8, 8, 2, 'rgba(255,255,255,.45)');
  g.restore();
}

function pizza(g, x, y, u, gone) {
  oval(g, x, y + 5 * u, 94 * u, 30 * u, 'rgba(30,10,5,.35)');
  oval(g, x, y, 92 * u, 29 * u, '#b9854f');
  for (let i = 0; i < 8; i++) {
    if (i < gone) continue;
    const a0 = (i * Math.PI) / 4 + 0.35, a1 = a0 + Math.PI / 4 - 0.03;
    const slice = (k, f) => { g.beginPath(); g.moveTo(x, y - 3 * u); g.ellipse(x, y - 3 * u, 82 * u * k, 25 * u * k, 0, a0, a1); g.closePath(); g.fillStyle = f; g.fill(); };
    slice(1, '#d99a4e'); slice(0.84, '#f6c95c');
    const a = (a0 + a1) / 2;
    oval(g, x + Math.cos(a) * 50 * u, y - 3 * u + Math.sin(a) * 15 * u, 8 * u, 4 * u, '#c8432f');
    oval(g, x + Math.cos(a + 0.2) * 30 * u, y - 3 * u + Math.sin(a + 0.2) * 9 * u, 4 * u, 2.4 * u, '#4f7a3a');
  }
}

export function FirstDate({ text, sign }) {
  const [step, setStep] = useState(0);
  const live = useRef({ step: 0, since: null });
  const custom = (text || '').split(/\n\s*---+\s*\n/).map((s) => s.trim()).filter(Boolean);
  const lines = LINES.map((l, i) => custom[i] || l);

  const next = () => {
    const s = live.current;
    s.step = (s.step + 1) % LINES.length; s.since = null;
    setStep(s.step);
  };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740);
    return {
      down: next,
      frame(t) {
        const s = live.current;
        if (s.since === null) s.since = t;
        const k = t - s.since, at = s.step;
        cafe(g, w, h, u, t);
        const cx = w / 2, faceY = h * 0.385, sc = 0.82 * u, gap = 92 * u;
        const lean = at >= 3 ? ease(at === 3 ? k / 1.4 : 1) : 0;
        const happy = at >= 2;
        const lift = at === 1 ? ease((k - 1.1) / 0.9) : 0;
        // chairs
        [-1, 1].forEach((d) => {
          const x = cx + d * gap;
          box(g, x - 70 * u, faceY + 62 * u, 140 * u, 150 * u, 46 * u, '#2f4a40');
          box(g, x - 55 * u, faceY + 76 * u, 110 * u, 130 * u, 34 * u, '#3d5e51');
        });
        const person = (draw, d) => {
          const x = cx + d * (gap - 10 * lean * u), y = faceY + Math.sin(t * 1.6 + d) * 2 * u;
          const near = -d;
          const rest = [[-52, 184], [52, 184]];
          // the hand nearest the other one raises the glass
          if (lift) rest[near > 0 ? 1 : 0] = [near * (52 + 40 * lift), 184 - 74 * lift];
          g.save(); g.translate(x, y); g.scale(sc, sc);
          draw(g, t, happy, -d * 0.11 * lean, rest);
          g.restore();
          return [x + (rest[near > 0 ? 1 : 0][0]) * sc, y + (rest[near > 0 ? 1 : 0][1] - 12) * sc];
        };
        const a = person(him, -1), b = person(her, 1);
        // table
        const ty = faceY + 205 * sc;
        box(g, cx - 9 * u, ty, 18 * u, 150 * u, 5, '#2a1812');
        oval(g, cx, ty + 150 * u, 74 * u, 14 * u, '#2a1812');
        oval(g, cx, ty + 9 * u, 184 * u, 46 * u, '#5a3022');
        oval(g, cx, ty, 184 * u, 46 * u, '#a5684a');
        oval(g, cx, ty - 2 * u, 168 * u, 40 * u, '#b9795a');
        const arrive = at === 0 ? 0 : ease(at === 1 ? k / 0.9 : 1);
        if (at > 0) pizza(g, cx + (1 - arrive) * w * 0.7, ty + 4 * u, u, at >= 2 ? 2 : 0);
        if (lift) { glass(g, a[0], a[1], u, '#e8a13d'); glass(g, b[0], b[1], u, '#c9566b'); if (k > 2) glow(g, cx, (a[1] + b[1]) / 2 - 20 * u, 34 * u, '255,250,220', Math.max(0, 1 - (k - 2))); }
        else { glass(g, cx - 130 * u, ty - 16 * u, u, '#e8a13d'); glass(g, cx + 130 * u, ty - 16 * u, u, '#c9566b'); }
        // the words, said at the table
        if (at === 2 || at === 3) {
          const p = ease(k / 0.5);
          [-1, 1].forEach((d) => {
            const x = cx + d * gap * 0.95, y = faceY - 100 * sc;
            g.save(); g.globalAlpha = p; g.translate(x, y + (1 - p) * 10);
            box(g, -52 * u, -26 * u, 104 * u, 44 * u, 20 * u, '#fff8ec');
            g.beginPath(); g.moveTo(-d * 4 * u, 16 * u); g.lineTo(d * 8 * u, 32 * u); g.lineTo(d * 18 * u, 14 * u); g.fillStyle = '#fff8ec'; g.fill();
            if (at === 3) heart(g, 0, -5 * u, 11 * u, '#d9566f');
            else for (let i = 0; i < 3; i++) oval(g, (i - 1) * 17 * u, -4 * u - Math.max(0, Math.sin(t * 6 - i)) * 4 * u, 5 * u, 5 * u, '#c99a8a');
            g.restore();
          });
        }
        if (at >= 3) for (let i = 0; i < 12; i++) {
          const q = (t * 0.22 + i / 12) % 1;
          g.save(); g.globalAlpha = (1 - q) * lean;
          heart(g, cx + Math.sin(i * 2.4 + t) * (24 + q * 70) * u, faceY + 40 * u - q * 210 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf');
          g.restore();
        }
        const warm = g.createLinearGradient(w, 0, 0, h); warm.addColorStop(0, 'rgba(255,200,110,.16)'); warm.addColorStop(0.6, 'rgba(255,200,110,0)');
        g.fillStyle = warm; g.fillRect(0, 0, w, h);
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" aria-label="Our first date at the café. Tap to move on." />
      </div>
      <div className="cn-note" key={step}>
        <div className="cn-note-text">{lines[step]}</div>
        {step === LINES.length - 1
          ? <div className="cn-final-sign" style={{ textAlign: 'right', color: '#2b5441', textShadow: 'none' }}>— {sign || 'us'}</div>
          : <div className="cn-note-head" style={{ textAlign: 'right' }}>tap ›</div>}
      </div>
    </div>
  );
}
