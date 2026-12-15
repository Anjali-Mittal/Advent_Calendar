import { useRef, useState } from 'react';
import { oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { box, herHead, hisHead, limb } from './people';
import { night, pine, snowfall } from './winter';

const GOAL = 15;
const LIVES = 3;

const fresh = () => ({ state: 'ready', passed: 0, lives: LIVES, y: 0, vy: 0, things: [], next: 0, hurt: -9, end: 0, dist: 0, t: 0 });

// (x, y) is where its hooves touch the snow.
function reindeer(g, x, y, s, t, running, happy) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const swing = (i) => (running ? Math.sin(t * 13 + i * 1.8) * 16 : 0);
  [-42, -26, 30, 46].forEach((lx, i) => limb(g, [[lx, -62], [lx + swing(i) * 0.4, -32], [lx + swing(i), -4]], 11, i % 2 ? '#7d4f30' : '#96633d'));
  oval(g, 0, -72, 62, 34, '#a8714a'); oval(g, -60, -84, 9, 9, '#fff3e4');
  limb(g, [[40, -80], [62, -100], [66, -126]], 26, '#a8714a');
  oval(g, 76, -130, 27, 21, '#a8714a'); oval(g, 98, -124, 9, 8, '#e0364f'); oval(g, 80, -137, 3.5, 4, '#2a1712');
  g.strokeStyle = '#6d4429'; g.lineWidth = 5; g.lineCap = 'round';
  [0, 1].forEach((i) => { const a = 62 + i * 18; g.beginPath(); g.moveTo(a, -147); g.lineTo(a - 8, -178); g.moveTo(a - 4, -162); g.lineTo(a - 18, -170); g.moveTo(a - 6, -170); g.lineTo(a + 6, -184); g.stroke(); });
  box(g, -36, -108, 66, 28, 10, '#c8354c');
  // us, riding
  [[-30, 'him'], [10, 'her']].forEach(([dx, who]) => {
    box(g, dx - 18, -138, 36, 42, 14, who === 'her' ? '#e6a93a' : '#2f6b55');
    g.save(); g.translate(dx, -160); g.scale(0.42, 0.42);
    if (who === 'her') herHead(g, happy, t); else hisHead(g, happy, t);
    g.beginPath(); g.moveTo(-60, -34); g.bezierCurveTo(-56, -98, 56, -98, 60, -34); g.closePath(); g.fillStyle = who === 'her' ? '#d9566f' : '#e8a13d'; g.fill(); oval(g, 0, -86, 15, 15, '#fff3e4');
    g.restore();
  });
  g.restore();
}

export function ReindeerRun({ text, sign }) {
  const [hud, setHud] = useState({ state: 'ready', passed: 0, lives: LIVES });
  const S = useRef(fresh());
  const sync = () => setHud({ state: S.current.state, passed: S.current.passed, lives: S.current.lives });
  const begin = () => { const { t, dist } = S.current; S.current = { ...fresh(), state: 'play', next: t + 1.2, t, dist }; sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), ground = h * 0.64, rx = w * 0.3;
    return {
      down() {
        const s = S.current;
        if (s.state === 'play' && s.y === 0) s.vy = 640;
      },
      move() {},
      up() {},
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        const playing = s.state === 'play';
        const speed = 200 + s.passed * 6;
        if (playing) s.dist += speed * dt;
        night(g, w, h, t, 0.56);
        for (let i = 0; i < 6; i++) pine(g, ((((i * 130 - s.dist * 0.35) % 780) + 780) % 780) * u - 60 * u, ground - 8 * u, (0.7 + (i % 3) * 0.25) * u);
        g.fillStyle = '#eef2fd'; g.fillRect(0, ground, w, h);
        for (let i = 0; i < 9; i++) oval(g, ((((i * 70 - s.dist) % 630) + 630) % 630) * u, ground + (18 + (i % 3) * 22) * u, 9 * u, 3 * u, '#cdd6ef');

        if (s.y > 0 || s.vy > 0) { s.y += s.vy * dt; s.vy -= 1700 * dt; if (s.y <= 0) { s.y = 0; s.vy = 0; } }
        if (playing && t > s.next) { s.next = t + 1.4 + Math.random() * 0.9; s.things.push({ x: w + 50 * u, kind: Math.floor(Math.random() * 3), done: false }); }

        s.things = s.things.filter((o) => {
          if (playing) o.x -= speed * u * dt;
          const x = o.x;
          if (o.kind === 0) { oval(g, x, ground, 30 * u, 26 * u, '#fff'); oval(g, x - 20 * u, ground + 2, 18 * u, 16 * u, '#dfe6f8'); box(g, x - 40 * u, ground, 80 * u, 12 * u, 6, '#eef2fd'); }
          if (o.kind === 1) { box(g, x - 28 * u, ground - 26 * u, 56 * u, 28 * u, 14 * u, '#7a4a32'); oval(g, x - 24 * u, ground - 12 * u, 10 * u, 13 * u, '#c99a6e'); }
          if (o.kind === 2) { box(g, x - 22 * u, ground - 36 * u, 44 * u, 38 * u, 5, '#c9566b'); box(g, x - 4 * u, ground - 36 * u, 8 * u, 38 * u, 1, '#fff1de'); heart(g, x, ground - 40 * u, 9 * u, '#fff1de'); }
          if (playing && !o.done) {
            if (Math.abs(x - rx) < 34 * u && s.y < 34) { o.done = true; s.hurt = t; s.lives -= 1; if (!s.lives) { s.state = 'lost'; } sync(); }
            else if (x < rx - 60 * u) { o.done = true; s.passed += 1; if (s.passed >= GOAL) s.state = 'won'; sync(); }
          }
          return x > -60 * u;
        });

        const blink = t - s.hurt < 1 && Math.floor(t * 14) % 2;
        oval(g, rx, ground + 4, 56 * u * (1 - Math.min(0.6, s.y / 260)), 9 * u, 'rgba(40,50,100,.2)');
        if (!blink) reindeer(g, rx, ground - s.y * u, u, t, playing && s.y === 0, s.state === 'won' || s.y > 0);
        if (s.state === 'won') for (let i = 0; i < 14; i++) { const q = (t * 0.2 + i / 14) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, w / 2 + Math.sin(i * 2.4 + t) * 120 * u, ground - 80 * u - q * 320 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        snowfall(g, w, h, t);
      },
    };
  }, []);

  const { state, passed, lives } = hud;
  const over = state === 'won' || state === 'lost';
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Reindeer run. Tap to jump." />
      </div>
      {state === 'play' && <div className="fx-score" role="status"><span><b>{passed}</b> / {GOAL}</span><span>tap to jump</span><span>{'♥'.repeat(lives)}</span></div>}
      {state !== 'play' && <button type="button" className="fx-btn" onClick={begin}>{over ? 'again' : 'start'}</button>}
      {state === 'ready' && <div className="cn-note"><div className="cn-note-text">Ride home with me. Tap to jump.</div></div>}
      {over && <EndNotes text={text} fallback={state === 'won' ? 'We made it home. Together.' : 'We fell in the snow. Worth it.'} sign={sign || 'me'} />}
    </div>
  );
}
