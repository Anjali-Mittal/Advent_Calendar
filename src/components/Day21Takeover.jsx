import { useEffect, useRef, useState } from 'react';
import { launchConfetti } from '../lib/confetti';
import { soundEngine } from '../lib/sound';
import { VoicePlayer } from './VoicePlayer';
import { ReplyBox } from './ReplyBox';
import { useCanvasScene } from './scenes/useCanvasScene';
import { DEFAULT_LOOK } from './scenes/SnowGlobe';
import { BDAY_LINES } from './birthday/lines';
import { GAPS, arm, drawCutCake, drawHer, drawKnife, drawSlice, ease, flame, glow, makeSideCake, oval, rng } from './birthday/draw';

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
  const saved = typeof gift.tickets?.[0] === 'object' ? gift.tickets[0] : {};
  const L = Object.fromEntries(BDAY_LINES.map(([key, , def]) => [key, saved[key]?.trim() || def]));
  const notes = ['note1', 'note2', 'note3', 'note4', 'note5'].map((key) => L[key]).filter(Boolean);
  const letter = (gift.text || '').trim();
  const lines = letter.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()) || [];

  const dialogRef = useRef(null);
  const stopSong = useRef(() => {});
  const stopConfetti = useRef(() => {});
  // start -> walk -> message -> wish -> out -> cheer -> cut -> letter
  const [phase, setPhase] = useState('start');
  const [line, setLine] = useState(0);
  const [cuts, setCuts] = useState(0); // slices served
  const [served, setServed] = useState(false); // slice has landed
  const S = useRef({ phase: 'start', t0: null, hold: 0, holding: false, cuts: 0, cutAt: null, down: null });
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

  const begin = () => { stopSong.current(); stopSong.current = playSong(); setLine(0); setCuts(0); setServed(false); S.current.hold = 0; go('walk'); };

  const addCut = () => {
    if (S.current.cuts >= notes.length || (S.current.cuts && !served)) return;
    S.current.cutAt = null;
    setServed(false);
    setCuts((n) => n + 1);
  };
  useEffect(() => {
    if (!cuts) return undefined;
    const id = setTimeout(() => setServed(true), reduceMotion ? 50 : 1900);
    return () => clearTimeout(id);
  }, [cuts]);

  const addCutRef = useRef(addCut);
  addCutRef.current = addCut;

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const r = rng(5);
    const u = Math.min(w / 390, h / 780);
    const side = makeSideCake();
    const plain = makeSideCake(false);
    const bokeh = Array.from({ length: 30 }, () => [r() * w, r() * h * 0.75, (6 + r() * 24) * u, r() < 0.5 ? '255,160,190' : '140,170,255', r() * 6]);
    const balloons = [[0.08, 0.3, '#ff7f9c'], [0.92, 0.24, '#7d8fe0'], [0.13, 0.5, '#ffd66b'], [0.89, 0.46, '#b98ae0'], [0.04, 0.68, '#7fd1b9'], [0.96, 0.66, '#ff9f6b']];
    const FLAGS = ['#ff7f9c', '#ffd66b', '#7d8fe0', '#7fd1b9', '#b98ae0'];

    const room = (t, warmth) => {
      g.fillStyle = '#07050c'; g.fillRect(0, 0, w, h);
      glow(g, w / 2, h * 0.52, h * 0.6, '150,70,40', 0.45 * warmth);
      bokeh.forEach(([x, y, s, c, p]) => glow(g, x, y, s, c, warmth * (0.13 + 0.07 * Math.sin(t + p))));
      g.save(); g.globalAlpha = Math.min(1, warmth * 1.3);
      g.strokeStyle = '#8f86b5'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(w / 2, 90 * u, w, 6); g.stroke();
      for (let i = 0; i < 11; i++) {
        const q = (i + 0.5) / 11, x = w * q, y = (1 - q) * (1 - q) * 6 + 2 * q * (1 - q) * 90 * u + q * q * 6, fw = w / 27;
        g.beginPath(); g.moveTo(x - fw, y); g.lineTo(x + fw, y); g.lineTo(x, y + 30 * u); g.closePath(); g.fillStyle = FLAGS[i % 5]; g.fill();
      }
      balloons.forEach(([bx, by, c], i) => {
        const x = w * bx + Math.sin(t * 0.8 + i) * 4 * u, y = h * by + Math.sin(t * 1.1 + i * 2) * 7 * u;
        g.strokeStyle = 'rgba(230,220,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 36 * u); g.bezierCurveTo(x - 14 * u, y + 70 * u, x + 14 * u, y + 95 * u, x - 4 * u, y + 130 * u); g.stroke();
        oval(g, x, y, 28 * u, 35 * u, c); oval(g, x - 10 * u, y - 13 * u, 5 * u, 10 * u, 'rgba(255,255,255,.5)', 0.5);
      });
      g.restore();
    };

    const scene = (t, k) => {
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
      const sc = u * (0.34 + 0.7 * p);
      g.save();
      g.globalAlpha = walking ? ease((k - 0.7) / 0.8) : 1;
      g.translate(w / 2 + (walking ? Math.sin(k * 2.6) * 8 * u * (1 - p) : 0), h * (0.55 + 0.18 * p) - step);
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

    // She cuts; each slice comes out of the cake and is set down in front of him.
    const cutting = (t, k) => {
      const s = S.current, n = s.cuts, look = DEFAULT_LOOK.her;
      if (n && s.cutAt === null) s.cutAt = t;
      const c = n ? (reduceMotion ? 9 : t - s.cutAt) : 0;
      room(t, 0.9);
      const sc = u * 0.8, ox = w / 2, oy = h * 0.55;
      const gap = GAPS[n - 1];
      g.save(); g.translate(ox, oy); g.scale(sc, sc);
      drawHer(g, look, 0, t, n > 0 && c > 1.7, 'body');
      g.restore();
      // table with a scalloped cloth
      const ty = oy + 20 * sc;
      g.fillStyle = '#f3e3ef'; g.fillRect(0, ty, w, h - ty);
      for (let x = 0; x < w + 30; x += 34 * u) oval(g, x, ty, 19 * u, 11 * u, '#f3e3ef');
      const shade = g.createLinearGradient(0, ty, 0, h); shade.addColorStop(0, 'rgba(60,20,70,0)'); shade.addColorStop(1, 'rgba(40,12,50,.78)');
      g.fillStyle = shade; g.fillRect(0, ty, w, h - ty);
      g.save(); g.translate(ox, oy); g.scale(sc, sc);
      const shown = GAPS.slice(0, gap && c > 0.75 ? n : Math.max(0, n - 1));
      if (shown.length) drawCutCake(g, plain, Math.min(...shown.map((v) => v[0])), Math.max(...shown.map((v) => v[1])));
      else plain.draw(g);
      // her arms: one steadies the stand, one works the knife
      const down = gap ? ease(c / 0.7) : 0, away = gap ? ease((c - 0.75) / 0.45) : 1;
      const rest = [150, -58];
      const tx = gap ? 96 * Math.cos((gap[0] + gap[1]) / 2) : 0;
      const kx = gap ? tx + (rest[0] - tx) * away : rest[0];
      const ky = gap ? (-155 + 75 * down) + (rest[1] + 155 - 75 * down) * away : rest[1];
      arm(g, look, -1, [-160, -50], [-112, 6]); oval(g, -110, 8, 14, 11, look.skin);
      drawKnife(g, kx, ky, gap ? 0.5 * (1 - down) * (1 - away) + 0.35 * away : 0.35);
      arm(g, look, 1, [165, -70], [kx + 4, ky - 16]); oval(g, kx + 2, ky - 15, 13, 12, look.skin);
      g.restore();
      // served slice
      const land = [w / 2, h * 0.675];
      if (gap && c > 0.8) {
        const e = ease((c - 0.8) / 1);
        const from = [ox + tx * sc, oy - 22 * sc];
        const x = from[0] + (land[0] - from[0]) * e, y = from[1] + (land[1] - from[1]) * e - Math.sin(e * Math.PI) * 40 * u;
        g.save(); g.translate(x, y); const z = sc * (0.6 + 1.25 * e); g.scale(z, z); drawSlice(g, n + 4); g.restore();
        if (e >= 1) for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + t * 0.4, p = 0.5 + 0.5 * Math.sin(t * 3 + i * 2);
          glow(g, land[0] + Math.cos(a) * 110 * u, land[1] - 10 * u + Math.sin(a) * 60 * u, 9 * u, '255,225,150', 0.8 * p);
        }
      }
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
        if (s.phase === 'cut' || s.phase === 'letter') cutting(t, k);
        else scene(t, k);
      },
      down(x, y) { if (S.current.phase === 'wish') S.current.holding = true; S.current.down = [x, y]; },
      up() { S.current.holding = false; S.current.down = null; },
      move(x, y) {
        const s = S.current;
        if (s.phase !== 'cut' || !s.down || Math.hypot(x - s.down[0], y - s.down[1]) < 50) return;
        s.down = null; addCutRef.current();
      },
    };
  }, []);

  const lastNote = cuts && served ? notes[cuts - 1] : '';

  return (
    <dialog ref={dialogRef} id="sceneDialog" className="scene-full bd" onClose={() => { stopSong.current(); stopConfetti.current(); soundEngine.resetDuck(); onClose(); }}>
      <div className="sc-full">
        <canvas ref={ref} className="bd-canvas" aria-label="A birthday cake being carried to you" />

        {phase === 'start' && (
          <div className="bd-mid">
            <p className="bd-soft">December {day}</p>
            <p>{L.intro}</p>
            <button type="button" className="bd-btn" onClick={begin}>{L.open}</button>
          </div>
        )}
        {(phase === 'message' || phase === 'wish') && (
          <div className="bd-top" aria-live="polite">
            <h2>{gift.title}</h2>
            {phase === 'message' && line > 0 && <p key={line}>{lines[line - 1]}</p>}
            {phase === 'wish' && <p>{L.wish}</p>}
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
            {L.blow}
          </button>
        )}
        {phase === 'cheer' && (
          <>
            <div className="bd-top"><h2>{L.cheer}</h2><p>{L.cheerSub}</p></div>
            <button type="button" className="bd-btn bd-bottom" onClick={() => { stopConfetti.current(); go('cut'); }}>{L.cut}</button>
          </>
        )}
        {phase === 'cut' && (
          <>
            <div className="bd-top"><h2>{L.slices}</h2></div>
            {lastNote && <div className="bd-note" key={cuts}>{lastNote}</div>}
            {cuts >= notes.length && served && (
              <button type="button" className="bd-btn bd-bottom" onClick={() => go('letter')}>{L.more}</button>
            )}
            {cuts < notes.length && (!cuts || served) && (
              <button type="button" className="bd-hint" onClick={addCut}>{L.swipe}</button>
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
              <button type="button" className="bd-btn" onClick={begin}>{L.again}</button>
              {!isPreviewOnly && <ReplyBox day={day} replies={replies} onSubmitReply={onSubmitReply} />}
            </div>
          </div>
        )}
        <button type="button" className="sc-close" aria-label="Close" onClick={() => dialogRef.current?.close()}>×</button>
      </div>
    </dialog>
  );
}
