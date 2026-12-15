import { useRef, useState } from 'react';
import { ease, glow, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HER, HIS, box, herHead, hisHead } from './people';

const SECONDS = 60;
const GOAL = 7;
const BEST_KEY = 'cocoa-best-cups';
const NAMES = ['cocoa', 'milk', 'cream', 'mallows', 'candy cane'];
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } };
const saveBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window */ } };
const GUESTS = [
  { who: 'her', hat: '#c8354c', scarf: '#f3e6d4', coat: '#2f6b55' },
  { who: 'him', hat: '#e8a13d', scarf: '#c8354c', coat: '#3b4f7a' },
  { who: 'her', hat: '#6b8fd1', scarf: '#fff1de', coat: '#a5527a' },
  { who: 'him', hat: '#2f6b55', scarf: '#e8a13d', coat: '#7a4a32' },
];

// Cocoa, milk, then one to three toppings.
function order() {
  const tops = [2, 3, 4].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3));
  return [0, 1, ...tops];
}

function icon(g, i, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (i === 0) { // cocoa tin
    box(g, -15, -17, 30, 34, 5, '#8a4a2a'); box(g, -15, -17, 30, 8, [5, 5, 0, 0], '#c9a45a'); box(g, -11, -4, 22, 14, 3, '#f3e0c0'); oval(g, 0, 3, 5, 5, '#7a4428');
  }
  if (i === 1) { // milk jug
    box(g, -11, -10, 22, 28, [4, 4, 6, 6], '#f8efe2'); box(g, -7, -19, 14, 11, [6, 6, 0, 0], '#f8efe2'); box(g, -11, -2, 22, 10, 0, '#9cc7ff'); g.strokeStyle = '#f8efe2'; g.lineWidth = 4; g.beginPath(); g.arc(11, 4, 7, -1.4, 1.4); g.stroke();
  }
  if (i === 2) { // cream can
    box(g, -10, -10, 20, 26, 4, '#f4f4f8'); box(g, -10, -4, 20, 9, 0, '#e8495f'); box(g, -6, -18, 12, 9, [5, 5, 0, 0], '#c7c9d4'); oval(g, 0, -22, 5, 4, '#fff');
  }
  if (i === 3) [[-7, 4, '#ffc9d6'], [7, 4, '#fff'], [0, -8, '#fff']].forEach(([a, b, c]) => { box(g, a - 8, b - 8, 16, 16, 5, c); oval(g, a - 2, b - 3, 3, 2, 'rgba(255,255,255,.7)'); });
  if (i === 4) { g.lineCap = 'round'; g.lineWidth = 7; const hook = () => { g.beginPath(); g.moveTo(6, 17); g.lineTo(6, -7); g.arc(-1, -7, 7, 0, Math.PI, true); g.stroke(); }; g.strokeStyle = '#fff'; hook(); g.strokeStyle = '#d8364f'; g.setLineDash([4, 5]); hook(); }
  g.restore();
}

function guest(g, who, look, t, happy, mood) {
  const her = who.who === 'her';
  g.save();
  box(g, -64, 70, 128, 120, [52, 52, 0, 0], who.coat);
  box(g, -30, 54, 60, 26, 13, who.scarf); box(g, 14, 64, 20, 54, 9, who.scarf);
  g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(-64, 120, 128, 70);
  if (her) herHead(g, happy, t); else hisHead(g, happy, t);
  g.beginPath(); g.moveTo(-60, -34); g.bezierCurveTo(-56, -100, 56, -100, 60, -34); g.closePath(); g.fillStyle = who.hat; g.fill();
  box(g, -64, -48, 128, 22, 11, '#fff3e4'); oval(g, 0, -96, 16, 16, '#fff3e4');
  if (mood === 'cross') { g.strokeStyle = '#2a1712'; g.lineWidth = 4; g.lineCap = 'round'; [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(d * 28 - 12, -14 - d * 4); g.lineTo(d * 28 + 12, -14 + d * 4); g.stroke(); }); }
  void look;
  g.restore();
}

const fresh = () => ({ state: 'ready', cups: 0, missed: 0, want: order(), got: [], pours: [], mallows: [], fill: 0, cream: 0, cane: 0, liquid: 0, end: 0, left: SECONDS, who: 0, arrive: 0, wait: 0, patience: 16, shake: -9, serve: null, leave: null, lastTap: 0, combo: 0, steam: [], coins: [], t: 0 });

export function CocoaRush({ text, sign }) {
  const [hud, setHud] = useState({ state: 'ready', cups: 0, left: SECONDS, combo: 0 });
  const S = useRef(fresh());
  const sync = () => setHud({ state: S.current.state, cups: S.current.cups, left: S.current.left, combo: S.current.combo });
  const begin = () => { const t = S.current.t; S.current = { ...fresh(), state: 'play', end: t + SECONDS, arrive: t, lastTap: t, t }; sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, counter = h * 0.545, shelf = h * 0.7;
    const spot = (i) => cx + (i - 2) * 68 * u;
    const mugX = cx + 6 * u, mugY = counter + 6 * u;
    const nextCustomer = (s, t, served) => {
      if (served) s.cups += 1; else { s.missed += 1; s.combo = 0; }
      s.leave = { at: t, served }; s.serve = served ? { at: t } : null;
      sync();
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.state !== 'play' || s.serve || s.leave || Math.abs(y - shelf) > 52 * u || s.got.length >= s.want.length) return;
        const i = [0, 1, 2, 3, 4].find((n) => Math.abs(x - spot(n)) < 33 * u);
        if (i === undefined) return;
        s.lastTap = s.t;
        if (i !== s.want[s.got.length]) { s.shake = s.t; s.got = []; s.pours = []; s.mallows = []; s.fill = 0; s.cream = 0; s.cane = 0; s.liquid = 0; s.combo = 0; sfx.no(); sync(); return; }
        s.got.push(i);
        if (i === 0) { s.pours.push({ at: s.t, c: '#5a2f1c' }); s.fillTo = 0.5; sfx.pour(); }
        if (i === 1) { s.pours.push({ at: s.t, c: '#f6ead8' }); s.fillTo = 0.82; sfx.pour(); }
        if (i === 2) { s.cream = s.t; sfx.pop(); }
        if (i === 3) { for (let n = 0; n < 3; n += 1) s.mallows.push({ at: s.t + n * 0.14, x: (n - 1) * 16 + (Math.random() - 0.5) * 6, r: Math.random() * 0.8 }); sfx.pop(); }
        if (i === 4) { s.cane = s.t; sfx.pop(); }
        if (s.got.length === s.want.length) {
          s.combo += 1; s.coins = Array.from({ length: 5 }, (_, n) => ({ at: s.t + n * 0.08, x: (n - 2) * 20 })); setTimeout(() => sfx.coin(), 380); sfx.ding();
          s.serve = { at: s.t }; nextCustomer(s, s.t, true);
        }
      },
      move() {},
      up() {},
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        if (import.meta.env.DEV) window.__cr = s;
        if (s.state === 'play') {
          const left = Math.max(0, Math.ceil(s.end - t));
          if (left !== s.left) { s.left = left; sync(); }
          s.wait = t - s.arrive;
          if (!s.leave && s.wait > Math.max(9, s.patience - s.cups * 0.5)) nextCustomer(s, t, false);
          if (s.leave && t - s.leave.at > 1.5) {
            Object.assign(s, { got: [], pours: [], mallows: [], fill: 0, cream: 0, cane: 0, liquid: 0, want: order(), who: s.who + 1, arrive: t, wait: 0, serve: null, leave: null, lastTap: t });
          }
          if (left === 0 && !s.leave) { s.state = 'over'; if (s.cups > readBest()) saveBest(s.cups); sync(); }
        }
        if (s.fillTo !== undefined) { s.fill += (s.fillTo - s.fill) * Math.min(1, dt * 3); if (!s.got.length) s.fillTo = 0; }
        s.liquid += ((s.got.includes(1) ? 1 : s.got.includes(0) ? 0 : 0) - s.liquid) * Math.min(1, dt * 4);

        // café wall
        const wall = g.createLinearGradient(0, 0, 0, counter); wall.addColorStop(0, '#2b1830'); wall.addColorStop(1, '#5a3048'); g.fillStyle = wall; g.fillRect(0, 0, w, counter);
        g.fillStyle = 'rgba(255,215,190,.05)'; for (let x = 0; x < w; x += 30 * u) g.fillRect(x, 0, 11 * u, counter);
        // string lights
        g.strokeStyle = '#1f4a34'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(0, h * 0.04); g.quadraticCurveTo(w * 0.5, h * 0.1, w, h * 0.04); g.stroke();
        for (let i = 0; i < 11; i++) { const q = (i + 0.5) / 11, x = q * w, y = h * 0.04 + Math.sin(q * Math.PI) * h * 0.03 + 6 * u, c = ['255,120,140', '255,205,100', '130,215,160', '150,190,255'][i % 4]; glow(g, x, y, 16 * u, c, 0.4 + 0.3 * Math.sin(t * 2.4 + i)); oval(g, x, y, 3.4 * u, 5 * u, `rgb(${c})`); }
        // shelf of mugs and a menu board
        box(g, w - 124 * u, h * 0.215, 104 * u, 64 * u, 7, '#2a2a34'); g.strokeStyle = '#a97a4c'; g.lineWidth = 5 * u; g.strokeRect(w - 124 * u, h * 0.215, 104 * u, 64 * u);
        g.fillStyle = '#fff1de'; g.font = `600 ${17 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText('hot cocoa', w - 72 * u, h * 0.215 + 24 * u); g.font = `${13 * u}px 'Caveat',cursive`; g.fillText('made with love', w - 72 * u, h * 0.215 + 44 * u);
        box(g, 14 * u, h * 0.24, 82 * u, 5 * u, 2, '#7a4a2e');
        [['#e8495f', 0], ['#f2b53c', 1], ['#6b8fd1', 2]].forEach(([c, i]) => { box(g, (24 + i * 24) * u, h * 0.24 - 20 * u, 18 * u, 20 * u, [3, 3, 7, 7], c); });

        // guest walks in from the left and leaves with a smile
        const g0 = GUESTS[s.who % GUESTS.length];
        const walkIn = ease((t - s.arrive) / 0.9), walkOut = s.leave ? ease((t - s.leave.at - 0.3) / 1.1) : 0;
        const gx = (cx - 110 * u) * walkIn - 160 * u * (1 - walkIn) + walkOut * (w * 0.7);
        const happy = !!(s.serve || s.state === 'over');
        const mood = s.leave && !s.leave.served ? 'cross' : s.wait > 9 ? 'cross' : '';
        g.save(); g.translate(gx, h * 0.285 + Math.abs(Math.sin(t * 7)) * (walkIn < 1 || walkOut > 0 ? 4 * u : 0)); g.scale(0.9 * u, 0.9 * u); guest(g, g0, 0, t, happy, mood); g.restore();

        // order ticket and patience
        if (s.state === 'play' && !s.leave) {
          const tw = 188 * u, th = 78 * u, tx = w - tw - 10 * u, ty = h * 0.085;
          g.save(); g.translate(tx + tw / 2, ty + th / 2); g.rotate(-0.03); g.translate(-tw / 2, -th / 2);
          g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, 5, tw, th);
          box(g, 0, 0, tw, th, 4, '#fbf1dd');
          for (let n = 0; n < 9; n++) { g.beginPath(); g.moveTo(n * (tw / 9), th); g.lineTo(n * (tw / 9) + tw / 18, th + 7 * u); g.lineTo((n + 1) * (tw / 9), th); g.fill(); }
          g.fillStyle = '#5a2630'; g.font = `600 ${15 * u}px 'Caveat',cursive`; g.textAlign = 'left'; g.fillText(`order #${s.who + 1}`, 10 * u, 18 * u);
          const m = Math.max(0, 1 - s.wait / Math.max(9, s.patience - s.cups * 0.5));
          box(g, 10 * u, 25 * u, tw - 20 * u, 7 * u, 3 * u, 'rgba(90,38,48,.15)'); box(g, 10 * u, 25 * u, (tw - 20 * u) * m, 7 * u, 3 * u, m > 0.4 ? '#59b07a' : m > 0.2 ? '#f2b53c' : '#e8495f');
          s.want.forEach((i, n) => {
            const x = tw / 2 + (n - (s.want.length - 1) / 2) * 34 * u, y = 54 * u;
            if (n < s.got.length) { oval(g, x, y, 15 * u, 15 * u, '#bfe6c4'); } else if (n === s.got.length) oval(g, x, y, 16 * u + Math.sin(t * 6) * 1.2, 16 * u + Math.sin(t * 6) * 1.2, '#ffe2a8');
            g.save(); g.globalAlpha = n < s.got.length ? 0.55 : 1; icon(g, i, x, y, 0.62 * u); g.restore();
          });
          g.restore();
        }

        // counter
        const wood = g.createLinearGradient(0, counter, 0, h); wood.addColorStop(0, '#a9693f'); wood.addColorStop(0.12, '#8a5232'); wood.addColorStop(1, '#4f2c1c'); g.fillStyle = wood; g.fillRect(0, counter, w, h - counter);
        g.fillStyle = 'rgba(255,225,190,.3)'; g.fillRect(0, counter, w, 3 * u); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, counter + 3 * u, w, 7 * u);

        // the mug slides to the guest once served
        const slide = s.serve ? ease((t - s.serve.at - 0.35) / 0.7) : 0;
        const mx = mugX - slide * (mugX - (cx - 96 * u)), my = mugY - slide * 36 * u + (s.serve ? Math.sin(slide * Math.PI) * -18 * u : 0);
        const shake = t - s.shake < 0.4 ? Math.sin(t * 60) * 8 * u : 0;
        g.save(); g.translate(mx + shake, my); g.scale(u, u);
        oval(g, 0, 4, 66, 10, 'rgba(30,10,0,.35)');
        const body = new Path2D(); body.moveTo(-50, -92); body.lineTo(50, -92); body.bezierCurveTo(52, -30, 42, 0, 24, 0); body.lineTo(-24, 0); body.bezierCurveTo(-42, 0, -52, -30, -50, -92);
        g.strokeStyle = '#c8354c'; g.lineWidth = 14; g.beginPath(); g.arc(52, -50, 22, -1.35, 1.35); g.stroke();
        g.strokeStyle = '#8f2438'; g.lineWidth = 4; g.beginPath(); g.arc(52, -50, 22, -1.35, 1.35); g.stroke();
        g.save(); g.clip(body);
        const top = -92 + (1 - s.fill) * 82;
        const coc = g.createLinearGradient(0, top, 0, 0); coc.addColorStop(0, s.got.includes(1) ? '#b57b53' : '#4a2514'); coc.addColorStop(1, s.got.includes(1) ? '#8f5836' : '#2e150a');
        if (s.fill > 0.01) { g.fillStyle = coc; g.fillRect(-60, top, 120, 100); }
        g.restore();
        const gl = g.createLinearGradient(-50, 0, 50, 0); gl.addColorStop(0, '#d94e63'); gl.addColorStop(0.35, '#f0768a'); gl.addColorStop(1, '#b32c46');
        g.globalAlpha = s.fill > 0.01 ? 0.48 : 1; g.fillStyle = gl; g.fill(body); g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-38, -80); g.quadraticCurveTo(-42, -40, -30, -14); g.stroke();
        box(g, -52, -96, 104, 9, 4, '#e8495f');
        // snowflake on the mug
        g.strokeStyle = 'rgba(255,245,235,.9)'; g.lineWidth = 3; for (let n = 0; n < 3; n++) { g.save(); g.translate(0, -46); g.rotate((n * Math.PI) / 3); g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.stroke(); g.restore(); }
        // pour streams
        s.pours = s.pours.filter((p) => { const age = t - p.at; if (age > 0.7) return false; const a = Math.min(1, age / 0.1) * (age > 0.5 ? 1 - (age - 0.5) / 0.2 : 1); g.save(); g.globalAlpha = a; g.fillStyle = p.c; g.fillRect(-4 + Math.sin(t * 30) * 0.8, -210, 8, 210 - 8 - (1 - s.fill) * 82 - 8); g.restore(); if (Math.random() < 0.4) oval(g, (Math.random() - 0.5) * 22, top - 2, 2.4, 1.6, p.c); return true; });
        // toppings
        const cr = s.got.includes(2) ? ease((t - s.cream) / 0.4) : 0;
        if (cr > 0) { for (let n = 0; n < 4; n++) { const wd = 40 - n * 9; g.save(); g.translate(0, -94 - n * 9 * cr); oval(g, 1, 2, wd + 1, 8, 'rgba(70,30,10,.2)'); oval(g, 0, 0, wd, 8 * cr, '#fff8f0'); oval(g, -wd * 0.3, -2, wd * 0.4, 2.4, '#fff'); g.restore(); } g.beginPath(); g.moveTo(-4, -131 * cr + -1); g.quadraticCurveTo(0, -150 * cr, 6, -134 * cr); g.fillStyle = '#fff8f0'; g.fill(); }
        const stack = s.got.includes(2) ? 22 : 0;
        s.mallows.forEach((m) => {
          const q = ease((t - m.at) / 0.4); if (t < m.at) return;
          const yy = -94 - stack - 4 + (1 - q) * -120 + (q >= 1 ? 0 : 0);
          g.save(); g.translate(m.x * 1.1, yy); g.rotate(m.r + (1 - q) * 2); const sq = q >= 1 && t - m.at < 0.55 ? 1 + Math.sin((t - m.at - 0.4) * 30) * 0.08 : 1; g.scale(sq, 2 - sq);
          box(g, -13, -11, 26, 22, 8, '#fff'); box(g, -13, -11, 26, 9, [8, 8, 0, 0], '#ffe3ea'); oval(g, -4, -4, 5, 3, 'rgba(255,255,255,.9)'); g.restore();
        });
        if (s.got.includes(4)) { const q = ease((t - s.cane) / 0.35); g.save(); g.translate(30, -96 - 6 * q); g.rotate(0.55 - (1 - q) * 1.4); g.globalAlpha = q; g.scale(1.6, 1.6); g.lineCap = 'round'; g.lineWidth = 6; const hook = () => { g.beginPath(); g.moveTo(5, 16); g.lineTo(5, -26); g.arc(-3, -26, 8, 0, Math.PI, true); g.stroke(); }; g.strokeStyle = '#fff'; hook(); g.strokeStyle = '#d8364f'; g.setLineDash([4, 5]); hook(); g.restore(); }
        if (s.fill > 0.4) { for (let n = 0; n < 4; n++) { const q = (t * 0.45 + n / 4) % 1; g.save(); g.globalAlpha = 0.34 * (1 - q) * Math.min(1, (s.fill - 0.4) * 4); g.translate(-26 + n * 17 + Math.sin(t * 2 + n) * 6, -130 - stack - q * 64); oval(g, 0, 0, 7 + q * 6, 10 + q * 8, '#fff'); g.restore(); } }
        g.restore();

        s.coins = s.coins.filter((c) => { const age = t - c.at - 0.4; if (age > 1) return false; if (age < 0) return true; g.save(); g.globalAlpha = 1 - age; heart(g, cx - 96 * u + c.x * u, my - 130 * u - age * 90 * u, 9 * u, '#ff7f9c'); g.restore(); return true; });
        if (s.combo > 1 && s.serve) { g.save(); g.globalAlpha = Math.max(0, 1 - (t - s.serve.at) / 1.4); g.fillStyle = '#ffe9b0'; g.font = `700 ${26 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(`${s.combo} in a row!`, cx, h * 0.43 - (t - s.serve.at) * 30 * u); g.restore(); }

        // shelf of ingredients
        box(g, cx - 188 * u, shelf - 46 * u, 376 * u, 96 * u, 22 * u, 'rgba(32,14,10,.45)');
        const hint = s.state === 'play' && !s.serve && !s.leave && t - s.lastTap > 4 ? s.want[s.got.length] : -1;
        [0, 1, 2, 3, 4].forEach((i) => {
          const pressed = s.got.length && s.state === 'play' && t - s.lastTap < 0.18 && s.got[s.got.length - 1] === i;
          oval(g, spot(i), shelf, 31 * u, 31 * u, '#fbf0df'); oval(g, spot(i), shelf, 26 * u, 26 * u, '#e6c9a6');
          if (hint === i) { g.strokeStyle = `rgba(255,226,160,${0.5 + 0.5 * Math.sin(t * 7)})`; g.lineWidth = 4 * u; g.beginPath(); g.arc(spot(i), shelf, 36 * u, 0, 7); g.stroke(); }
          icon(g, i, spot(i), shelf - (pressed ? 3 * u : 0), 1.12 * u);
          g.fillStyle = '#ffe9d6'; g.font = `600 ${15 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(NAMES[i], spot(i), shelf + 47 * u);
        });
        const shade = g.createRadialGradient(w / 2, h * 0.45, h * 0.25, w / 2, h * 0.45, h * 0.8); shade.addColorStop(0, 'rgba(10,0,10,0)'); shade.addColorStop(1, 'rgba(10,0,10,.4)'); g.fillStyle = shade; g.fillRect(0, 0, w, h);
        void HER; void HIS;
      },
    };
  }, []);

  const { state, cups, left, combo } = hud;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Hot cocoa rush. Tap ingredients in the order on the ticket." />
      </div>
      {state === 'play' && <div className="fx-score" role="status"><span>cups <b>{cups}</b></span><span>{combo > 1 ? `${combo} in a row` : `make ${GOAL}`}</span><span><b>{left}</b>s</span></div>}
      {state !== 'play' && <button type="button" className="fx-btn" onClick={begin}>{state === 'over' ? 'again' : 'open the café'}</button>}
      {state === 'ready' && <div className="cn-note"><div className="cn-note-text">Our café. Follow the ticket, left to right. Don’t keep them waiting.</div></div>}
      {state === 'over' && (
        <>
          <div className="fx-result">{'★'.repeat(cups >= GOAL ? 3 : cups >= 4 ? 2 : 1)}{'☆'.repeat(cups >= GOAL ? 0 : cups >= 4 ? 1 : 2)} · {cups} cups · best {Math.max(cups, readBest())}</div>
          <EndNotes text={text} fallback={cups >= GOAL ? 'Best cocoa in town. Kiss for the chef.' : 'Still sweet. One more round?'} sign={sign || 'me'} />
        </>
      )}
    </div>
  );
}
