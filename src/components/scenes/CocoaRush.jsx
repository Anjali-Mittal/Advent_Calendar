import { useRef, useState } from 'react';
import { oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { box, herHead, hisHead } from './people';

const SECONDS = 45;
const GOAL = 6;
const BEST_KEY = 'cocoa-best-cups';
const ITEMS = [
  ['cocoa', '#7a4428'], ['milk', '#f6ead8'], ['cream', '#fffaf3'], ['mallow', '#ffc9d6'], ['cane', '#d8364f'],
];

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } };
const saveBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window */ } };

// Cocoa, then milk, then one to three toppings.
function order() {
  const tops = [2, 3, 4].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3));
  return [0, 1, ...tops];
}

function topping(g, i, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (i === 0) { box(g, -14, -10, 28, 20, 4, '#7a4428'); g.strokeStyle = '#a5653f'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 10); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke(); }
  if (i === 1) { box(g, -10, -12, 20, 28, 5, '#f6ead8'); box(g, -6, -19, 12, 9, 2, '#9cc7ff'); }
  if (i === 2) [[-9, 6, 9], [9, 6, 9], [0, 4, 11], [0, -7, 8]].forEach(([a, b, r]) => oval(g, a, b, r, r * 0.8, '#fffaf3'));
  if (i === 3) { box(g, -15, -8, 14, 16, 5, '#ffc9d6'); box(g, 2, -6, 14, 16, 5, '#fff'); box(g, -7, -15, 14, 12, 5, '#fff'); }
  if (i === 4) { g.lineCap = 'round'; g.lineWidth = 7; const hook = () => { g.beginPath(); g.moveTo(6, 16); g.lineTo(6, -6); g.arc(-1, -6, 7, 0, Math.PI, true); g.stroke(); }; g.strokeStyle = '#fff'; hook(); g.strokeStyle = '#d8364f'; g.setLineDash([5, 6]); hook(); }
  g.restore();
}

const fresh = () => ({ state: 'ready', cups: 0, want: order(), got: [], end: 0, left: SECONDS, shake: -9, served: -9, who: 0, t: 0 });

export function CocoaRush({ text, sign }) {
  const [hud, setHud] = useState({ state: 'ready', cups: 0, left: SECONDS });
  const S = useRef(fresh());
  const sync = () => setHud({ state: S.current.state, cups: S.current.cups, left: S.current.left });
  const begin = () => { const t = S.current.t; S.current = { ...fresh(), state: 'play', end: t + SECONDS, t }; sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, counter = h * 0.57, shelf = h * 0.69;
    const spot = (i) => cx + (i - 2) * 68 * u;
    return {
      down(x, y) {
        const s = S.current;
        if (s.state !== 'play' || Math.abs(y - shelf) > 48 * u || s.got.length >= s.want.length) return;
        const i = ITEMS.findIndex((_, n) => Math.abs(x - spot(n)) < 33 * u);
        if (i < 0) return;
        if (i !== s.want[s.got.length]) { s.shake = s.t; s.got = []; return; }
        s.got.push(i);
        if (s.got.length === s.want.length) { s.cups += 1; s.served = s.t; sync(); }
      },
      move() {},
      up() {},
      frame(t) {
        const s = S.current;
        s.t = t;
        if (s.state === 'play') {
          const left = Math.max(0, Math.ceil(s.end - t));
          if (left !== s.left) { s.left = left; sync(); }
          if (s.got.length === s.want.length && t - s.served > 0.6) { s.want = order(); s.got = []; s.who += 1; }
          if (left === 0) { s.state = 'over'; if (s.cups > readBest()) saveBest(s.cups); sync(); }
        }
        g.fillStyle = '#4b2e45'; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 46 * u) box(g, x, 0, 23 * u, counter, 0, 'rgba(255,230,220,.05)');
        g.fillStyle = '#8a5638'; g.fillRect(0, counter, w, h); box(g, 0, counter, w, 14 * u, 0, '#a86c47');

        const happy = t - s.served < 0.8 || s.state === 'over';
        g.save(); g.translate(cx - 105 * u, h * 0.24); g.scale(0.95 * u, 0.95 * u);
        box(g, -62, 50, 124, 110, 46, s.who % 2 ? '#2f6b55' : '#c8354c');
        if (s.who % 2) hisHead(g, happy, t); else herHead(g, happy, t);
        g.restore();
        // their order, bottom layer first
        if (s.state === 'play') {
          box(g, cx - 34 * u, h * 0.17, 208 * u, 74 * u, 22 * u, '#b9826a');
          s.want.forEach((i, n) => { const x = cx + (70 + (n - (s.want.length - 1) / 2) * 39) * u, y = h * 0.17 + 37 * u; if (n < s.got.length) oval(g, x, y, 19 * u, 19 * u, '#bfe6c4'); else if (n === s.got.length) oval(g, x, y, 19 * u, 19 * u, '#ffe2a8'); topping(g, i, x, y, 0.95 * u); });
        }
        // the mug
        const mx = cx + (t - s.shake < 0.4 ? Math.sin(t * 60) * 9 * u : 0), my = counter - 8 * u;
        g.strokeStyle = '#d8364f'; g.lineWidth = 14 * u; g.beginPath(); g.arc(mx + 52 * u, my - 46 * u, 24 * u, -1.4, 1.4); g.stroke();
        box(g, mx - 56 * u, my - 96 * u, 112 * u, 100 * u, [8, 8, 34 * u, 34 * u], '#d8364f');
        oval(g, mx, my - 94 * u, 54 * u, 13 * u, '#8f2438');
        if (s.got.includes(0)) oval(g, mx, my - 94 * u, 48 * u, 10 * u, s.got.includes(1) ? '#b9805a' : '#5a2f1c');
        if (s.got.includes(2)) topping(g, 2, mx, my - 108 * u, 2.4 * u);
        if (s.got.includes(3)) topping(g, 3, mx - 14 * u, my - (s.got.includes(2) ? 128 : 100) * u, 1.2 * u);
        if (s.got.includes(4)) topping(g, 4, mx + 30 * u, my - 118 * u, 1.9 * u);
        heart(g, mx, my - 46 * u, 16 * u, '#fff1de');
        if (s.got.includes(0)) for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; oval(g, mx - 24 * u + i * 24 * u + Math.sin(t * 2 + i) * 6, my - 120 * u - q * 60 * u, 6 * u, 9 * u, `rgba(255,255,255,${0.35 * (1 - q)})`); }
        if (t - s.served < 0.8) { const q = (t - s.served) / 0.8; g.save(); g.globalAlpha = 1 - q; for (let i = 0; i < 5; i++) heart(g, mx + (i - 2) * 30 * u, my - 110 * u - q * 80 * u, 9 * u, '#ff9fb4'); g.restore(); }
        // ingredients
        ITEMS.forEach(([name, c], i) => {
          oval(g, spot(i), shelf, 31 * u, 31 * u, '#fbf0df'); oval(g, spot(i), shelf, 26 * u, 26 * u, i === 1 || i === 2 ? '#c99a7a' : `${c}22`);
          topping(g, i, spot(i), shelf, 1.15 * u);
          g.fillStyle = '#ffe9d6'; g.font = `600 ${16 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(name, spot(i), shelf + 48 * u);
        });
      },
    };
  }, []);

  const { state, cups, left } = hud;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Hot cocoa rush. Tap ingredients in the order shown." />
      </div>
      {state === 'play' && <div className="fx-score" role="status"><span>cups <b>{cups}</b></span><span>make {GOAL}</span><span><b>{left}</b>s</span></div>}
      {state !== 'play' && <button type="button" className="fx-btn" onClick={begin}>{state === 'over' ? 'again' : 'start'}</button>}
      {state === 'ready' && <div className="cn-note"><div className="cn-note-text">Hot cocoa rush! Follow the order, left to right.</div></div>}
      {state === 'over' && (
        <>
          <div className="fx-result">{cups} cups · best {Math.max(cups, readBest())}</div>
          <EndNotes text={text} fallback={cups >= GOAL ? 'Best cocoa ever. Kiss for the chef.' : 'Still sweet. One more round?'} sign={sign || 'me'} />
        </>
      )}
    </div>
  );
}
