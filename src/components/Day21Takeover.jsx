import { useEffect, useRef, useState } from 'react';
import { launchConfetti } from '../lib/confetti';
import { soundEngine } from '../lib/sound';
import { VoicePlayer } from './VoicePlayer';
import { ReplyBox } from './ReplyBox';
import { useCanvasScene } from './scenes/useCanvasScene';
import { DEFAULT_LOOK } from './scenes/SnowGlobe';
import { BDAY_LINES } from './birthday/lines';
import { cuddleScene, feedScene, giftScene, makePhoto, mouthAt, noseAt, photoScene, smearScene } from './birthday/extras';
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
  const photoRef = useRef(null);
  const [acted, setActed] = useState(false); // the current little moment has happened
  const stopSong = useRef(() => {});
  const stopConfetti = useRef(() => {});
  // start -> walk -> message -> wish -> out -> cheer -> cut -> letter
  const [phase, setPhase] = useState('start');
  const [line, setLine] = useState(0);
  const [cuts, setCuts] = useState(0); // slices served
  const [served, setServed] = useState(false); // slice has landed
  const S = useRef({ phase: 'start', t0: null, hold: 0, holding: false, acted: null, cuts: 0, cutAt: null, down: null, finger: null });
  S.current.cuts = cuts;

  const go = (p) => { Object.assign(S.current, { phase: p, t0: null, acted: null, finger: null, down: null }); setActed(false); setPhase(p); };
  const act = () => { if (S.current.acted !== null) return; S.current.acted = performance.now() / 1000; setActed(true); };
  const actRef = useRef(act);
  actRef.current = act;
  const save = () => {
    const a = document.createElement('a');
    a.href = photoRef.current.toDataURL('image/png'); a.download = 'birthday-polaroid.png'; a.click();
  };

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
    const bokeh = Array.from({ length: 30 }, () => [r() * w, r() * h * 0.75, (6 + r() * 24) * u, r() < 0.6 ? '255,185,100' : '190,130,255', r() * 6]);

    const room = (t, warmth) => {
      g.fillStyle = '#07050c'; g.fillRect(0, 0, w, h);
      glow(g, w / 2, h * 0.52, h * 0.6, '150,70,40', 0.45 * warmth);
      bokeh.forEach(([x, y, s, c, p]) => glow(g, x, y, s, c, warmth * (0.13 + 0.07 * Math.sin(t + p))));
      for (let i = 1; i < 12; i++) {
        const q = i / 12, x = w * q, y = 14 + 150 * u * q * (1 - q);
        const tw = warmth * (0.85 + 0.15 * Math.sin(t * 2 + i * 1.7));
        glow(g, x, y, 22 * u, '255,190,100', 0.55 * tw); oval(g, x, y, 2.4 * u, 3.4 * u, `rgba(255,233,176,${tw})`);
      }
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
    const served = () => S.current.cutAt !== null && performance.now() / 1000 - S.current.cutAt > 1.9;
    const cutting = (t, k) => {
      const s = S.current, n = s.cuts, look = DEFAULT_LOOK.her;
      if (n && s.cutAt === null) s.cutAt = t;
      const c = n ? (reduceMotion ? 9 : t - s.cutAt) : 0;
      room(t, 0.9);
      // she sets the cake down on the table, right in front of him
      const put = reduceMotion ? 1 : ease(k / 1.3);
      const herSc = u * 0.8, ox = w / 2;
      const sc = u * (0.85 + 0.1 * put), oy = h * (0.5 + 0.065 * put);
      const gap = GAPS[n - 1];
      g.save(); g.translate(ox, h * 0.52); g.scale(herSc, herSc);
      drawHer(g, look, 0, t, n > 0 && c > 1.7, 'body', { noArms: true });
      g.restore();
      // table with a scalloped cloth
      const ty = h * 0.445;
      g.fillStyle = '#f3e3ef'; g.fillRect(0, ty, w, h - ty);
      for (let x = 0; x < w + 30; x += 34 * u) oval(g, x, ty, 19 * u, 11 * u, '#f3e3ef');
      const shade = g.createLinearGradient(0, ty, 0, h); shade.addColorStop(0, 'rgba(60,20,70,0)'); shade.addColorStop(1, 'rgba(40,12,50,.78)');
      g.fillStyle = shade; g.fillRect(0, ty, w, h - ty);
      // she rests her hands on the table, then claps when his slice is served
      g.save(); g.translate(ox, h * 0.52); g.scale(herSc, herSc);
      const clap = 7 + Math.abs(Math.sin(t * 7)) * 17;
      [-1, 1].forEach((d) => {
        if (n && c > 1.7) { arm(g, look, d, [d * 135, -72], [d * clap, -142]); oval(g, d * clap, -142, 9, 16, look.skin, d * 0.25); }
        else { arm(g, look, d, [d * 185, -85], [d * 172, -62]); oval(g, d * 168, -52, 13, 11, look.skin); }
      });
      g.restore();
      oval(g, ox, oy + 36 * sc, 128 * sc, 27 * sc, 'rgba(60,20,50,.28)');
      g.save(); g.translate(ox, oy); g.scale(sc, sc);
      const shown = GAPS.slice(0, gap && c > 0.75 ? n : Math.max(0, n - 1));
      if (shown.length) drawCutCake(g, plain, Math.min(...shown.map((v) => v[0])), Math.max(...shown.map((v) => v[1])));
      else plain.draw(g);
      g.restore();
      // served slice
      const tx = gap ? 96 * Math.cos((gap[0] + gap[1]) / 2) : 0;
      const land = [w / 2, h * 0.675];
      if (gap && c > 0.8) {
        const e = ease((c - 0.8) / 1);
        const from = [ox + tx * sc, oy - 22 * sc];
        const x = from[0] + (land[0] - from[0]) * e, y = from[1] + (land[1] - from[1]) * e - Math.sin(e * Math.PI) * 40 * u;
        g.save(); g.translate(x, y); const z = sc * (0.55 + 0.9 * e); g.scale(z, z); drawSlice(g, n + 4); g.restore();
        if (e >= 1) for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + t * 0.4, p = 0.5 + 0.5 * Math.sin(t * 3 + i * 2);
          glow(g, land[0] + Math.cos(a) * 110 * u, land[1] - 10 * u + Math.sin(a) * 60 * u, 9 * u, '255,225,150', 0.8 * p);
        }
      }
      hisHand(n, c, gap, ox, oy, sc);
    };

    // His own hand holds the knife: it follows his finger, cuts, then moves aside.
    const hisHand = (n, c, gap, ox, oy, sc) => {
      const s = S.current, look = DEFAULT_LOOK.his;
      const z = u * 1.25, angle = 2.4, dir = [-Math.sin(angle), Math.cos(angle)];
      const gripFor = ([x, y]) => [x - dir[0] * 95 * z, y - dir[1] * 95 * z];
      const mix = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
      const ready = [w * 0.78, h * 0.73];
      const aside = [w * 0.97, h * 0.9];
      let grip = n ? aside : ready;
      if (gap && c < 1.3) {
        const x = ox + 96 * Math.cos((gap[0] + gap[1]) / 2) * sc;
        const cut = gripFor([x, oy + (-105 + 110 * ease((c - 0.25) / 0.55)) * sc]);
        grip = c < 0.9 ? mix(n > 1 ? aside : ready, cut, ease(c / 0.25)) : mix(cut, aside, ease((c - 0.9) / 0.4));
      }
      const free = !n || (served() && n < notes.length);
      if (free && s.finger) grip = gripFor(s.finger);
      const [gx, gy] = grip;
      g.save(); g.lineCap = 'round';
      const elbow = [Math.max(gx + 70 * u, w * 0.93), Math.max(gy + 110 * u, h * 0.86)];
      g.strokeStyle = '#33546b'; g.lineWidth = 58 * u;
      g.beginPath(); g.moveTo(w * 1.08, h * 1.08); g.quadraticCurveTo(elbow[0], elbow[1], gx + 30 * u, gy + 36 * u); g.stroke();
      g.strokeStyle = look.skin; g.lineWidth = 34 * u;
      g.beginPath(); g.moveTo(gx + 32 * u, gy + 38 * u); g.lineTo(gx + 6 * u, gy + 8 * u); g.stroke();
      g.translate(gx, gy); g.rotate(angle); g.scale(z, z); drawKnife(g, 0, 15, 0);
      g.restore();
      g.save(); g.translate(gx, gy);
      oval(g, 6 * u, 6 * u, 22 * u, 18 * u, look.skin, 0.7);
      for (let i = 0; i < 4; i++) oval(g, (-13 + i * 8) * u, (5 - i * 7) * u, 7 * u, 10 * u, look.skin, -0.8);
      g.restore();
    };

    return {
      frame(t, dt) {
        const s = S.current;
        s.t0 ??= t;
        const k = t - s.t0;
        const moment = { feed: 1, smear: 1, photo: 1, gift: 1, cuddle: 1 }[s.phase];
        if (moment) {
          const env = { g, w, h, u, t };
          const since = s.acted === null ? null : t - s.acted;
          room(t, s.phase === 'gift' ? 0.6 : 0.9);
          if (s.phase === 'feed') feedScene(env, s.finger, since);
          if (s.phase === 'smear') smearScene(env, s.finger, since);
          if (s.phase === 'photo') photoScene(env, photoRef.current, since);
          if (s.phase === 'gift') giftScene(env, since);
          if (s.phase === 'cuddle') cuddleScene(env, k);
          return;
        }
        if (s.phase === 'wish') {
          s.hold = Math.max(0, Math.min(1, s.hold + (s.holding ? dt / 1.6 : -dt)));
          if (s.hold >= 1) { s.holding = false; stopSong.current(); go('out'); }
        }
        if (s.phase === 'cut') cutting(t, k);
        else if (s.phase === 'letter') { room(t, 0.9); cuddleScene({ g, w, h, u, t }, 9); }
        else scene(t, k);
      },
      down(x, y) { if (S.current.phase === 'wish') S.current.holding = true; S.current.down = [x, y]; S.current.finger = [x, y];
        if (S.current.phase === 'smear') { const [nx, ny] = noseAt(w, h, u); if (Math.hypot(x - nx, y - ny) < 60 * u) actRef.current(); }
      },
      up() { S.current.holding = false; S.current.down = null; S.current.finger = null; },
      move(x, y) {
        const s = S.current;
        if (s.down && s.acted === null && (s.phase === 'feed' || s.phase === 'smear')) {
          const [tx, ty] = s.phase === 'feed' ? mouthAt(w, h, u) : noseAt(w, h, u);
          if (Math.hypot(x - tx, y - ty) < 45 * u) actRef.current();
        }
        if (s.down) s.finger = [x, y];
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
              <button type="button" className="bd-btn bd-bottom" onClick={() => go('feed')}>{L.more}</button>
            )}
            {cuts < notes.length && (!cuts || served) && (
              <button type="button" className="bd-hint" onClick={addCut}>{L.swipe}</button>
            )}
          </>
        )}
        {phase === 'feed' && (
          <>
            <div className="bd-top" aria-live="polite"><h2>{acted ? L.fed : L.feed}</h2></div>
            {acted
              ? <button type="button" className="bd-btn bd-bottom" onClick={() => go('smear')}>{L.next}</button>
              : <button type="button" className="bd-hint" onClick={act}>{L.feedSub}</button>}
          </>
        )}
        {phase === 'smear' && (
          <>
            <div className="bd-top" aria-live="polite"><h2>{acted ? L.smeared : L.smear}</h2></div>
            {acted
              ? <button type="button" className="bd-btn bd-bottom" onClick={() => { photoRef.current = makePhoto(L.caption); go('photo'); }}>{L.next}</button>
              : <button type="button" className="bd-hint" onClick={act}>{L.smearSub}</button>}
          </>
        )}
        {phase === 'photo' && (
          <>
            <div className="bd-top"><h2>{L.photo}</h2></div>
            {acted ? (
              <div className="bd-row">
                <button type="button" className="bd-btn" onClick={save}>{L.save}</button>
                <button type="button" className="bd-btn" onClick={() => go('gift')}>{L.next}</button>
              </div>
            ) : <button type="button" className="bd-btn bd-bottom" onClick={act}>{L.snap}</button>}
          </>
        )}
        {phase === 'gift' && (
          <>
            <div className="bd-top" aria-live="polite"><h2>{acted ? L.voice : L.gift}</h2></div>
            {acted ? (
              <div className="bd-row bd-col">
                {gift.audio && <VoicePlayer src={gift.audio} />}
                <button type="button" className="bd-btn" onClick={() => go('cuddle')}>{L.next}</button>
              </div>
            ) : <button type="button" className="bd-btn bd-bottom" onClick={() => { stopSong.current(); act(); }}>{L.unwrap}</button>}
          </>
        )}
        {phase === 'cuddle' && (
          <>
            <div className="bd-top"><h2>{L.cuddle}</h2><p>{L.cuddleSub}</p></div>
            <button type="button" className="bd-btn bd-bottom" onClick={() => go('letter')}>{L.letter}</button>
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
