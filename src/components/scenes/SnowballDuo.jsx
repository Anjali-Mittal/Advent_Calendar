import { useEffect, useRef, useState } from 'react';
import { oval } from '../birthday/draw';
import { openRoom } from '../../lib/room';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HER, HIS, HOOD_HER, HOOD_HIS, box } from './people';
import { bundled, night, pine, snowfall } from './winter';

const GOAL = 5;
const FLIGHT = 1;
const REACH = 150; // how far either side of the middle we can stand
const clamp = (v) => Math.max(-REACH, Math.min(REACH, v));
const NAME = { her: 'her', him: 'him' };

// Two phones, one fight. Each phone decides whether it was hit, so dodging is fair.
// Positions travel in drawing units from the middle, seen from the receiver's side.
export function SnowballDuo({ text, sign, onBack }) {
  const [who, setWho] = useState(null);
  const [hud, setHud] = useState({ state: 'lobby', you: 0, them: 0, peer: null, ready: false, lost: false });
  const G = useRef(null);
  const room = useRef(null);

  const sync = () => {
    const s = G.current;
    if (s) setHud({ state: s.state, you: s.you, them: s.them, peer: s.peer && { ...s.peer }, ready: s.ready, lost: s.lost });
  };

  const start = () => {
    const s = G.current;
    Object.assign(s, { state: 'play', you: 0, them: 0, ready: false, balls: [], incoming: [], splats: [] });
    if (s.peer) s.peer.ready = false;
    sync();
  };

  const finishIfDone = () => {
    const s = G.current;
    if (s.state === 'play' && (s.you >= GOAL || s.them >= GOAL)) { s.state = s.you >= GOAL ? 'won' : 'lost'; s.incoming = []; s.ready = false; }
    sync();
  };

  useEffect(() => {
    if (!who) return undefined;
    const id = Math.random().toString(36).slice(2);
    G.current = { id, who, state: 'lobby', you: 0, them: 0, x: 0, sent: 0, sentX: 0, ready: false, lost: false, peer: null, balls: [], incoming: [], splats: [], touch: false, thrown: 0, hitAt: -9, youHitAt: -9, t: 0 };
    const hello = () => room.current?.send({ k: 'here', id, who, ready: G.current.ready });
    room.current = openRoom('snowball-fight', (m) => {
      const s = G.current;
      if (!s || !m || m.id === id) return;
      // Only one opponent at a time.
      if (s.peer && s.peer.id !== m.id && Date.now() - s.peer.seen < 4000) return;
      const known = s.peer?.id === m.id;
      s.peer = { x: 0, show: 0, ready: false, ...(known ? s.peer : {}), id: m.id, who: m.who || s.peer?.who, seen: Date.now() };
      s.lost = false;
      if (m.k === 'here') { s.peer.ready = m.ready; if (!known) hello(); }
      if (m.k === 'move') s.peer.x = m.x;
      if (m.k === 'go' && s.state !== 'play') { start(); return; }
      if (m.k === 'throw' && s.state === 'play') s.incoming.push({ x: -s.peer.x, tx: m.tx, at: s.t });
      if (m.k === 'hit') { s.you = Math.max(s.you, m.n); s.hitAt = s.t; finishIfDone(); return; }
      if (m.k === 'bye') s.peer = null;
      sync();
    }, () => { if (G.current) { G.current.lost = true; sync(); } });
    hello();
    const beat = setInterval(() => {
      hello();
      const s = G.current;
      if (s.peer && Date.now() - s.peer.seen > 5000) { s.peer = null; if (s.state === 'play') s.state = 'lobby'; sync(); }
    }, 1000);
    return () => { clearInterval(beat); room.current?.send({ k: 'bye', id }); room.current?.close(); room.current = null; G.current = null; };
  }, [who]);

  const ready = () => {
    const s = G.current;
    s.ready = true;
    room.current.send({ k: 'here', id: s.id, who: s.who, ready: true });
    if (s.peer?.ready) { room.current.send({ k: 'go', id: s.id, who: s.who }); start(); } else sync();
  };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2;
    const farY = h * 0.34, line = h * 0.45, mine = h * 0.7;
    const snow = (x, y, r) => oval(g, x, y, r, r, '#fff');
    return {
      down(x, y) {
        const s = G.current;
        if (!s || s.state !== 'play') return;
        if (y > h * 0.56) { s.x = clamp((x - cx) / u); s.touch = true; return; }
        if (s.balls.length >= 2 || s.t - s.thrown < 0.45) return;
        s.thrown = s.t;
        // a tap close to them goes straight at them
        const seen = -(s.peer?.x || 0);
        const aim = Math.abs((x - cx) / u - seen) < 60 ? seen : clamp((x - cx) / u);
        s.balls.push({ x: s.x, tx: aim, at: s.t });
        room.current.send({ k: 'throw', id: s.id, who: s.who, tx: -aim });
      },
      move(x, y) { const s = G.current; if (s?.touch && y > h * 0.5) s.x = clamp((x - cx) / u); },
      up() { if (G.current) G.current.touch = false; },
      frame(t) {
        const s = G.current;
        night(g, w, h, t, 0.5);
        [[30, 0.52, 1.1], [80, 0.5, 0.7], [330, 0.51, 0.9], [368, 0.54, 1.3]].forEach(([x, y, k]) => pine(g, x * (w / 390), h * y, k * u));
        if (!s) { snowfall(g, w, h, t); return; }
        s.t = t;
        if (s.x !== s.sentX && t - s.sent > 0.12) { s.sent = t; s.sentX = s.x; room.current?.send({ k: 'move', id: s.id, who: s.who, x: s.x }); }

        if (s.peer) {
          s.peer.show += (-s.peer.x - s.peer.show) * 0.2;
          const flinch = t - s.hitAt < 0.7;
          bundled(g, s.peer.who, cx + s.peer.show * u + (flinch ? Math.sin(t * 40) * 4 : 0), farY, 0.46 * u, t, flinch || s.state !== 'play', flinch ? 0.16 : 0);
        }

        s.balls = s.balls.filter((b) => {
          const q = (t - b.at) / FLIGHT;
          if (q >= 1) { s.splats.push({ x: cx + b.tx * u, y: line, at: t, r: 20 * u }); return false; }
          snow(cx + (b.x + (b.tx - b.x) * q) * u, mine + (line - mine) * q - Math.sin(q * 3.14) * 90 * u, (26 - 14 * q) * u);
          return true;
        });

        s.incoming = s.incoming.filter((b) => {
          const q = (t - b.at) / FLIGHT;
          const tx = cx + b.tx * u;
          if (q >= 1) {
            const hit = Math.abs(b.tx - s.x) < 46;
            s.splats.push({ x: tx, y: mine, at: t, r: (hit ? 46 : 18) * u });
            if (hit) { s.them += 1; s.youHitAt = t; room.current?.send({ k: 'hit', id: s.id, who: s.who, n: s.them }); finishIfDone(); }
            return false;
          }
          g.strokeStyle = `rgba(220,70,100,${0.4 + 0.5 * q})`; g.lineWidth = 3; g.beginPath(); g.ellipse(tx, mine + 30 * u, 44 * u * (1.6 - q * 0.6), 14 * u * (1.6 - q * 0.6), 0, 0, 7); g.stroke();
          snow(cx + (b.x + (b.tx - b.x) * q) * u, farY + 40 * u + (mine - farY - 40 * u) * q * q - Math.sin(q * 3.14) * 70 * u, (9 + 26 * q) * u);
          return true;
        });

        s.splats = s.splats.filter((p) => {
          const age = t - p.at;
          if (age > 0.9) return false;
          g.save(); g.globalAlpha = 1 - age / 0.9;
          for (let i = 0; i < 11; i++) { const a = i * 0.571, d = p.r * (0.5 + age * 1.6); snow(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d + age * 30, p.r * 0.28); }
          g.restore();
          return true;
        });

        // me, seen from behind
        const her = s.who === 'her';
        const x = cx + s.x * u + (t - s.youHitAt < 0.5 ? Math.sin(t * 45) * 6 : 0), y = mine;
        box(g, x - 46 * u, y + 46 * u, 92 * u, 70 * u, 30 * u, (her ? HOOD_HER : HOOD_HIS)[0]);
        if (her) box(g, x - 30 * u, y + 24 * u, 60 * u, 48 * u, 20 * u, HER.hair);
        oval(g, x, y + 30 * u, 26 * u, 28 * u, (her ? HER : HIS).hair);
        box(g, x - 28 * u, y + 4 * u, 56 * u, 22 * u, 11 * u, her ? '#d9566f' : '#e8a13d'); oval(g, x, y + 2 * u, 9 * u, 9 * u, '#fff3e4');
        if (s.balls.length < 2) snow(x + 42 * u, y + 34 * u, 19 * u);
        snowfall(g, w, h, t);
      },
    };
  }, []);

  const { state, you, them, peer, lost } = hud;
  const over = state === 'won' || state === 'lost';
  const other = NAME[peer?.who] || 'them';
  let status = 'Waiting. Open Snowball on the other phone.';
  if (lost) status = 'Can’t connect. Check your internet.';
  else if (peer && hud.ready) status = `Waiting for ${other} to tap ready.`;
  else if (peer) status = peer.ready ? `${other === 'her' ? 'She' : 'He'} is ready. Your turn!` : 'Both here! Tap ready.';

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Two player snowball fight. Tap above to throw, drag below to dodge." />
      </div>
      {state === 'play' && <div className="fx-score" role="status"><span>you <b>{you}</b></span><span>first to {GOAL}</span><span>{other} <b>{them}</b></span></div>}
      {!who && (
        <div className="fx-stack">
          <div><button type="button" onClick={() => setWho('her')}>I’m her</button><button type="button" onClick={() => setWho('him')}>I’m him</button></div>
          <button type="button" onClick={onBack}>back</button>
        </div>
      )}
      {who && state !== 'play' && (
        <div className="fx-stack">
          <div>{peer && !hud.ready && <button type="button" onClick={ready}>{over ? 'rematch' : 'ready'}</button>}</div>
          {!over && <button type="button" onClick={() => setWho(null)}>back</button>}
        </div>
      )}
      {state === 'lobby' && <div className="cn-note"><div className="cn-note-text">{who ? status : 'Who’s holding this phone?'}</div></div>}
      {over && (
        <>
          <div className="fx-result">{you} – {them}{hud.ready ? ` · waiting for ${other}` : ''}</div>
          <EndNotes text={text} fallback={state === 'won' ? 'You win!' : `${other === 'her' ? 'She' : 'He'} wins!`} sign={sign || 'us'} />
        </>
      )}
    </div>
  );
}
