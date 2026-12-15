import { useRef, useState } from 'react';
import { ease, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HIS, HOOD_HIS, box } from './people';
import { bundled, night, pine, snowfall } from './winter';
import { SnowballDuo } from './SnowballDuo';

const LINES = [
  'Snowball fight! Tap me to throw. Drag yourself to dodge.',
  'You win. Come warm my hands?',
  'I win! You owe me a hot chocolate.',
];
const GOAL = 5;
const BEST_KEY = 'snowball-best-seconds';
const FLIGHT = 0.45;

function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window */ }
}

const fresh = () => ({ state: 'ready', you: 0, me: 0, px: null, touch: false, balls: [], incoming: [], splats: [], hitAt: -9, youHitAt: -9, next: 0, start: 0, end: 0, t: 0 });

export function Snowball(props) {
  const [duo, setDuo] = useState(false);
  return duo ? <SnowballDuo {...props} onBack={() => setDuo(false)} /> : <Solo {...props} onDuo={() => setDuo(true)} />;
}

function Solo({ text, sign, onDuo }) {
  const lines = LINES;
  const [hud, setHud] = useState({ state: 'ready', you: 0, me: 0, secs: 0 });
  const [best, setBest] = useState(readBest);
  const S = useRef(fresh());
  const sync = (secs = 0) => setHud({ state: S.current.state, you: S.current.you, me: S.current.me, secs });
  const begin = () => {
    const px = S.current.px;
    S.current = { ...fresh(), state: 'play', px, start: S.current.t, next: S.current.t + 1.6, t: S.current.t };
    sync();
  };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2;
    const herY = h * 0.34, line = h * 0.45, mine = h * 0.7;
    // She gets quicker as you score.
    const herX = (t) => { const k = 0.8 + S.current.you * 0.06; return cx + Math.sin(t * 1.1 * k) * 95 * u + Math.sin(t * 2.3 * k) * 30 * u; };
    const clampX = (x) => Math.max(45 * u, Math.min(w - 45 * u, x));
    const finish = (s, state) => {
      s.state = state; s.end = s.t; s.incoming = [];
      const secs = Math.round(s.t - s.start);
      if (state === 'won') { const old = readBest(); if (!old || secs < old) { saveBest(secs); setBest(secs); } }
      sync(secs);
    };
    return {
      // Tap up top to throw; drag down below to dodge.
      down(x, y) {
        const s = S.current;
        if (s.state !== 'play') return;
        if (y > h * 0.56) { s.px = clampX(x); s.touch = true; return; }
        if (s.balls.length >= 2) return;
        // A tap near her counts as aiming at her, so lead the throw a little.
        const near = Math.abs(x - herX(s.t)) < 95 * u;
        const tx = near ? herX(s.t + FLIGHT) + (Math.random() - 0.5) * 90 * u : x;
        s.balls.push({ x: s.px ?? cx, y: mine, tx, at: s.t });
      },
      move(x, y) { const s = S.current; if (s.touch && y > h * 0.5) s.px = clampX(x); },
      up() { S.current.touch = false; },
      frame(t) {
        const s = S.current;
        s.t = t;
        if (s.px === null) s.px = cx;
        const playing = s.state === 'play';
        night(g, w, h, t, 0.5);
        [[30, 0.52, 1.1], [80, 0.5, 0.7], [330, 0.51, 0.9], [368, 0.54, 1.3]].forEach(([x, y, k]) => pine(g, x * (w / 390), h * y, k * u));
        const over = s.state === 'won' || s.state === 'lost';
        const come = over ? ease((t - s.end) / 1.4) : 0;
        const hx = s.state === 'ready' ? cx : herX(over ? s.end : t) * (1 - come) + cx * come;
        const flinch = t - s.hitAt < 0.7;
        bundled(g, 'her', hx + (flinch ? Math.sin(t * 40) * 4 : 0), herY + come * 30 * u, (0.46 + come * 0.3) * u, t, flinch || over, flinch ? 0.16 : 0, over ? come : 0);

        s.balls = s.balls.filter((b) => {
          const q = (t - b.at) / FLIGHT;
          if (q >= 1) {
            if (playing && Math.abs(b.tx - herX(t)) < 54 * u) { s.you += 1; s.hitAt = t; s.splats.push({ x: b.tx, y: line, at: t, r: 24 * u, life: 0.8 }); if (s.you >= GOAL) finish(s, 'won'); else sync(); }
            else s.splats.push({ x: b.tx, y: line + 70 * u, at: t, r: 13 * u, life: 1.2 });
            return false;
          }
          oval(g, b.x + (b.tx - b.x) * q, b.y + (line - b.y) * q - Math.sin(q * 3.14) * 90 * u, (26 - 14 * q) * u, (26 - 14 * q) * u, '#fff');
          return true;
        });

        // her turn: a red ring shows where it will land
        if (s.state === 'play' && t > s.next) {
          const flight = 1.8 - s.you * 0.1;
          s.next = t + 3 - s.you * 0.2;
          s.incoming.push({ x: herX(t), tx: clampX(s.px + (Math.random() - 0.5) * 40 * u), at: t, flight });
        }
        s.incoming = s.incoming.filter((b) => {
          if (s.state !== 'play') return false;
          const q = (t - b.at) / b.flight;
          if (q >= 1) {
            const hit = Math.abs(b.tx - s.px) < 44 * u;
            s.splats.push({ x: b.tx, y: mine, at: t, r: (hit ? 46 : 18) * u, life: hit ? 0.9 : 1.2 });
            if (hit) { s.me += 1; s.youHitAt = t; if (s.me >= GOAL) finish(s, 'lost'); else sync(); }
            return false;
          }
          g.strokeStyle = `rgba(220,70,100,${0.4 + 0.5 * q})`; g.lineWidth = 3; g.beginPath(); g.ellipse(b.tx, mine + 30 * u, 44 * u * (1.6 - q * 0.6), 14 * u * (1.6 - q * 0.6), 0, 0, 7); g.stroke();
          oval(g, b.x + (b.tx - b.x) * q, herY + 40 * u + (mine - herY - 40 * u) * q * q - Math.sin(q * 3.14) * 70 * u, (9 + 26 * q) * u, (9 + 26 * q) * u, '#fff');
          return true;
        });

        s.splats = s.splats.filter((p) => {
          const age = t - p.at;
          if (age > p.life) return false;
          g.save(); g.globalAlpha = 1 - age / p.life;
          for (let i = 0; i < 11; i++) { const a = i * 0.571, d = p.r * (0.5 + age * 1.6); oval(g, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d + age * 30, p.r * 0.28, p.r * 0.28, '#fff'); }
          oval(g, p.x, p.y, p.r * 0.7, p.r * 0.6, '#fff');
          g.restore();
          return true;
        });

        if (!over) { // you: beanie, shoulders and the next snowball, seen from behind
          const x = s.px + (t - s.youHitAt < 0.5 ? Math.sin(t * 45) * 6 : 0), y = mine;
          box(g, x - 46 * u, y + 46 * u, 92 * u, 70 * u, 30 * u, HOOD_HIS[0]);
          oval(g, x, y + 30 * u, 26 * u, 28 * u, HIS.hair);
          box(g, x - 28 * u, y + 4 * u, 56 * u, 22 * u, 11 * u, '#e8a13d'); oval(g, x, y + 2 * u, 9 * u, 9 * u, '#fff3e4');
          if (s.balls.length < 2) { oval(g, x + 42 * u, y + 34 * u, 19 * u, 19 * u, '#fff'); oval(g, x + 44 * u, y + 54 * u, 17 * u, 14 * u, '#e8a13d'); }
        } else for (let i = 0; i < 12; i++) { const q = (t * 0.22 + i / 12) % 1; g.save(); g.globalAlpha = (1 - q) * come; heart(g, cx + Math.sin(i * 2.4 + t) * 100 * u, h * 0.6 - q * 320 * u, (7 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        snowfall(g, w, h, t);
      },
    };
  }, []);

  const { state, you, me, secs } = hud;
  const over = state === 'won' || state === 'lost';
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Snowball fight. Tap her to throw, drag below to dodge." />
      </div>
      {state === 'play' && <div className="fx-score" role="status"><span>you <b>{you}</b></span><span>first to {GOAL}</span><span>me <b>{me}</b></span></div>}
      {state !== 'play' && (
        <div className="fx-stack">
          <button type="button" onClick={begin}>{over ? 'rematch' : 'play the computer'}</button>
          <button type="button" onClick={onDuo}>play together (2 phones)</button>
        </div>
      )}
      {state === 'ready' && <div className="cn-note"><div className="cn-note-text">{lines[0]}</div></div>}
      {over && (
        <>
          <div className="fx-result">{you} – {me} · {secs}s{best ? ` · best ${best}s` : ''}</div>
          <EndNotes text={text} fallback={lines[state === 'won' ? 1 : 2]} sign={sign || 'me'} />
        </>
      )}
    </div>
  );
}
