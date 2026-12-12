import { useEffect, useRef, useState } from 'react';
import { launchConfetti } from '../lib/confetti';
import { soundEngine } from '../lib/sound';
import { VoicePlayer } from './VoicePlayer';
import { ReplyBox } from './ReplyBox';
import { useCanvasScene } from './scenes/useCanvasScene';
import { DEFAULT_LOOK } from './scenes/SnowGlobe';
import { drawHer, ease, flame, glow, makeSideCake, makeTopCake, oval, rng } from './birthday/draw';

// Admin message: first block is the letter; extra blocks (split by ---) are slice notes.
const DEFAULT_SLICES = [
  'Slice one: I am so glad you were born.',
  'Slice two: your laugh is my favourite sound.',
  'Slice three: every birthday, I want to be there.',
];

// "Happy Birthday to You" melody (public domain), [frequency, beats]
const SONG = [[392, 0.75], [392, 0.25], [440, 1], [392, 1], [523, 1], [494, 2], [392, 0.75], [392, 0.25], [440, 1], [392, 1], [587, 1], [523, 2],
  [392, 0.75], [392, 0.25], [784, 1], [659, 1], [523, 1], [494, 1], [440, 2], [698, 0.75], [698, 0.25], [659, 1], [523, 1], [587, 1], [523, 2.5]];

function playSong() {
  const ctx = soundEngine.ensureCtx?.();
  if (!ctx) return () => {};
  ctx.resume?.();
  soundEngine.duck?.(true);
  const out = ctx.createGain(); out.gain.value = 1; out.connect(ctx.destination);
  let at = ctx.currentTime + 1.2;
  SONG.forEach(([f, beats]) => {
    [[1, 0.09], [2, 0.03], [3, 0.012]].forEach(([m, v]) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + beats * 0.55 + 0.6);
      o.connect(g); g.connect(out); o.start(at); o.stop(at + beats * 0.55 + 0.7);
    });
    at += beats * 0.55;
  });
  return () => { out.disconnect(); soundEngine.duck?.(false); };
}

export function Day21Takeover({ day = 21, gift, replies, isPreviewOnly = false, onClose, onSubmitReply, reduceMotion }) {
  const blocks = (gift.text || '').split(/\n\s*---+\s*\n/).map((s) => s.trim()).filter(Boolean);
  const letter = blocks[0] || '';
  const notes = blocks.length > 1 ? blocks.slice(1, 7) : DEFAULT_SLICES;
  const lines = letter.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()) || [];

  const dialogRef = useRef(null);
  const stopSong = useRef(() => {});
  const stopConfetti = useRef(() => {});
  // start -> walk -> message -> wish -> out -> cheer -> cut -> letter
  const [phase, setPhase] = useState('start');
  const [line, setLine] = useState(0);
  const [cuts, setCuts] = useState([]); // wedge angles
  const S = useRef({ phase: 'start', t0: null, hold: 0, holding: false, cuts: [], down: null });
  S.current.cuts = cuts;

  const go = (p) => { S.current.phase = p; S.current.t0 = null; setPhase(p); };

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
    return () => { stopSong.current(); stopConfetti.current(); soundEngine.resetDuck(); };
  }, []);

  useEffect(() => {
    let id;
    if (phase === 'walk') id = setTimeout(() => go('message'), reduceMotion ? 50 : 6200);
    if (phase === 'message') {
      if (line < lines.length) id = setTimeout(() => setLine((n) => n + 1), line === 0 ? 300 : 2400);
      else id = setTimeout(() => go('wish'), 1800);
    }
    if (phase === 'out') id = setTimeout(() => { go('cheer'); stopConfetti.current = launchConfetti(dialogRef.current, reduceMotion); }, 2200);
    return () => clearTimeout(id);
  }, [phase, line]);

  const begin = () => { stopSong.current(); stopSong.current = playSong(); setLine(0); setCuts([]); S.current.hold = 0; go('walk'); };

  const addCut = (a) => {
    const step = (Math.PI * 2) / Math.max(notes.length + 1, 5);
    setCuts((prev) => {
      if (prev.length >= notes.length) return prev;
      let i = Math.round(a / step); const n = Math.round((Math.PI * 2) / step);
      i = ((i % n) + n) % n;
      while (prev.some((c) => c.i === i)) i = (i + 1) % n;
      return [...prev, { i, a: i * step, step }];
    });
  };

  const ref = useCanvasScene(({ ctx: g, w, h, dpr }) => {
    const r = rng(5);
    const u = Math.min(w / 390, h / 780);
    const side = makeSideCake();
    const R = Math.min(w * 0.38, h * 0.2);
    const top = makeTopCake(R, dpr);
    const center = [w / 2, h * 0.43];
    const bokeh = Array.from({ length: 30 }, () => [r() * w, r() * h * 0.75, (6 + r() * 24) * u, r() < 0.6 ? '255,185,100' : '190,130,255', r() * 6]);
    const born = {};

    const room = (t, warmth) => {
      g.fillStyle = '#07050c'; g.fillRect(0, 0, w, h);
      glow(g, w / 2, h * 0.52, h * 0.6, '150,70,40', 0.45 * warmth);
      bokeh.forEach(([x, y, s, c, p]) => glow(g, x, y, s, c, warmth * (0.13 + 0.07 * Math.sin(t + p))));
      for (let i = 1; i < 12; i++) {
        const q = i / 12, x = w * q, y = 14 + 150 * u * q * (1 - q);
        glow(g, x, y, 22 * u, '255,190,100', 0.55 * warmth); oval(g, x, y, 2.4 * u, 3.4 * u, `rgba(255,233,176,${warmth})`);
      }
    };

    const scene = (t, k, pop) => {
      const s = S.current, ph = s.phase;
      const walking = ph === 'walk';
      const p = walking ? ease((k - 1.1) / 4.8) : ph === 'start' ? 0 : 1;
      const lit = ph === 'out' || ph === 'cheer' ? 0 : 1;
      room(t, ph === 'cheer' ? 1 : ph === 'out' ? 0.04 : ph === 'walk' ? 0.1 + 0.4 * p : ph === 'start' ? 0 : 0.5 - s.hold * 0.3);
      // door with hallway light
      const open = ph === 'walk' ? ease(k / 1.4) : 0;
      if (ph === 'walk') {
        const dw = 150 * u, dh = 340 * u, dx = w / 2 - dw / 2, dy = h * 0.53 - dh / 2;
        const a = 1 - ease((k - 3.6) / 2);
        g.save(); g.globalAlpha = a;
        g.fillStyle = '#ffd59a'; g.fillRect(dx + dw * (1 - open) / 2, dy, dw * open, dh);
        glow(g, w / 2, h * 0.53, 260 * u, '255,190,110', 0.45 * open * a);
        g.restore();
      }
      if (ph === 'start') return;
      const step = walking && p < 1 ? Math.abs(Math.sin(k * 5.2)) * 9 * u : Math.sin(t * 1.7) * 2.5 * u;
      const sc = u * (0.34 + 0.84 * p);
      g.save();
      g.globalAlpha = walking ? ease((k - 0.7) / 0.8) : 1;
      g.translate(w / 2 + (walking ? Math.sin(k * 2.6) * 8 * u * (1 - p) : 0), h * (0.55 + 0.14 * p) - step);
      g.scale(sc, sc);
      drawHer(g, DEFAULT_LOOK.her, lit, t, ph === 'cheer', 'body');
      side.draw(g);
      side.tips.forEach(([x, y], i) => {
        if (lit && !(s.hold > 0.35 + i * 0.13)) flame(g, x, y, 0.95, s.hold * 0.9 + Math.sin(t * 2 + i) * 0.04 + (walking && p < 1 ? 0.18 : 0), t, i);
        if (ph === 'out' || (ph === 'wish' && s.hold > 0.35 + i * 0.13)) {
          g.strokeStyle = 'rgba(220,210,240,.3)'; g.lineWidth = 3; g.lineCap = 'round';
          const d = Math.min(1, ph === 'out' ? k / 2 : 0.4);
          g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 14, y - 30 * d, x + 18, y - 48 * d, x - 4, y - 80 * d); g.stroke();
        }
      });
      drawHer(g, DEFAULT_LOOK.her, lit, t, ph === 'cheer', 'arms');
      g.restore();
      if (ph === 'out') { g.fillStyle = `rgba(5,3,10,${0.55 * ease(k)})`; g.fillRect(0, 0, w, h); }
    };

    const table = (t, k) => {
      const s = S.current, [cx, cy] = center;
      g.fillStyle = '#2a1420'; g.fillRect(0, 0, w, h);
      glow(g, cx, cy, h * 0.65, '190,110,80', 0.5);
      bokeh.forEach(([x, y, sz, c, p]) => glow(g, x, y, sz, c, 0.08 + 0.05 * Math.sin(t + p)));
      const z = 0.8 + 0.2 * ease(k / 0.9);
      g.save(); g.translate(cx, cy); g.scale(z, z);
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40; g.shadowOffsetY = 24;
      oval(g, 0, 0, R * 1.19, R * 1.19, '#c79c52'); g.shadowColor = 'transparent';
      oval(g, 0, 0, R * 1.12, R * 1.12, '#f1e4cd');
      const full = () => g.drawImage(top.img, -top.size / 2, -top.size / 2, top.size, top.size);
      const wedge = (c, rad = R * 1.1) => { g.moveTo(0, 0); g.arc(0, 0, rad, c.a - c.step / 2, c.a + c.step / 2); g.closePath(); };
      g.save(); g.beginPath(); g.rect(-R * 2, -R * 2, R * 4, R * 4); s.cuts.forEach((c) => wedge(c)); g.clip('evenodd'); full(); g.restore();
      // cut faces show the layers
      s.cuts.forEach((c) => [-1, 1].forEach((d) => {
        g.save(); g.rotate(c.a + (d * c.step) / 2);
        [['#f0bc72', 0, 7], ['#fff5e8', 7, 4], ['#552373', 11, 3], ['#f0bc72', 14, 7]].forEach(([col, o, wd]) => { g.fillStyle = col; g.fillRect(6, d < 0 ? -o - wd : o, R - 14, wd); });
        g.restore();
      }));
      s.cuts.forEach((c, n) => {
        born[c.i] ??= t;
        const e = ease((t - born[c.i]) / 0.7), d = R * 0.34 * e;
        g.save(); g.translate(Math.cos(c.a) * d, Math.sin(c.a) * d);
        g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18; g.shadowOffsetY = 12;
        g.beginPath(); wedge(c, R); g.fillStyle = '#54247f'; g.fill(); g.shadowColor = 'transparent';
        g.beginPath(); wedge(c, R * 1.02); g.clip(); full(); g.restore();
      });
      // little candles stay on the uncut part
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3, x = Math.cos(a) * R * 0.3, y = Math.sin(a) * R * 0.3;
        if (s.cuts.some((c) => Math.abs(Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a))) < c.step / 2)) continue;
        oval(g, x, y, 5, 5, ['#f3d27c', '#e9b9c8', '#aebee8'][i % 3]); oval(g, x, y, 1.6, 1.6, '#2a1a10'); flame(g, x, y - 1, 0.6, 0, t, i);
      }
      g.restore();
    };

    return {
      frame(t, dt) {
        const s = S.current;
        s.t0 ??= t;
        const k = t - s.t0;
        if (s.phase === 'wish') {
          s.hold = Math.max(0, Math.min(1, s.hold + (s.holding ? dt / 1.6 : -dt)));
          if (s.hold >= 1) { s.holding = false; stopSong.current(); go('out'); }
        }
        if (s.phase === 'cut' || s.phase === 'letter') table(t, s.phase === 'cut' ? k : 9);
        else scene(t, k);
      },
      down(x, y) { if (S.current.phase === 'wish') S.current.holding = true; S.current.down = [x, y]; },
      up() { S.current.holding = false; S.current.down = null; },
      move(x, y) {
        const s = S.current;
        if (s.phase !== 'cut' || !s.down || Math.hypot(x - s.down[0], y - s.down[1]) < 50) return;
        addCut(Math.atan2(y - center[1], x - center[0])); s.down = null;
      },
    };
  }, []);

  const lastNote = cuts.length ? notes[cuts.length - 1] : '';

  return (
    <dialog ref={dialogRef} id="sceneDialog" className="scene-full bd" onClose={() => { stopSong.current(); stopConfetti.current(); soundEngine.resetDuck(); onClose(); }}>
      <div className="sc-full">
        <canvas ref={ref} className="bd-canvas" aria-label="A birthday cake being carried to you" />

        {phase === 'start' && (
          <div className="bd-mid">
            <p className="bd-soft">December {day}</p>
            <p>close your eyes…</p>
            <button type="button" className="bd-btn" onClick={begin}>okay, open them</button>
          </div>
        )}
        {(phase === 'message' || phase === 'wish') && (
          <div className="bd-top" aria-live="polite">
            <h2>{gift.title}</h2>
            {phase === 'message' && line > 0 && <p key={line}>{lines[line - 1]}</p>}
            {phase === 'wish' && <p>make a wish, my love</p>}
          </div>
        )}
        {phase === 'message' && <button type="button" className="bd-skip" onClick={() => go('wish')}>skip</button>}
        {phase === 'wish' && (
          <button
            type="button" className="bd-btn bd-bottom"
            onPointerDown={() => { S.current.holding = true; }}
            onPointerUp={() => { S.current.holding = false; }}
            onPointerLeave={() => { S.current.holding = false; }}
            onKeyDown={(e) => { if (e.key === 'Enter') { stopSong.current(); go('out'); } }}
          >
            hold to blow
          </button>
        )}
        {phase === 'cheer' && (
          <>
            <div className="bd-top"><h2>yayyy!</h2><p>I hope it comes true.</p></div>
            <button type="button" className="bd-btn bd-bottom" onClick={() => { stopConfetti.current(); go('cut'); }}>cut the cake</button>
          </>
        )}
        {phase === 'cut' && (
          <>
            <div className="bd-top"><h2>first slice is yours</h2></div>
            {lastNote && <div className="bd-note" key={cuts.length}>{lastNote}</div>}
            {cuts.length < notes.length ? (
              <button type="button" className="bd-hint" onClick={() => addCut(Math.PI / 2 - cuts.length * 2.2)}>swipe the cake to cut</button>
            ) : (
              <button type="button" className="bd-btn bd-bottom" onClick={() => go('letter')}>one more thing…</button>
            )}
          </>
        )}
        {phase === 'letter' && (
          <div className="bd-sheet">
            <div className="bd-paper">
              <h2>{gift.title}</h2>
              {gift.image && <img src={gift.image} alt="Birthday memory" />}
              {gift.video && <video src={gift.video} controls playsInline preload="metadata" />}
              {gift.audio && <VoicePlayer src={gift.audio} />}
              <p>{letter}</p>
              {gift.sign && <p className="bd-sign">— {gift.sign}</p>}
              {gift.link?.url && <a href={gift.link.url} target="_blank" rel="noopener noreferrer">{gift.link.label || 'Open'}</a>}
              <button type="button" className="bd-btn" onClick={begin}>again, from the top</button>
              {!isPreviewOnly && <ReplyBox day={day} replies={replies} onSubmitReply={onSubmitReply} />}
            </div>
          </div>
        )}
        <button type="button" className="sc-close" aria-label="Close" onClick={() => dialogRef.current?.close()}>×</button>
      </div>
    </dialog>
  );
}
