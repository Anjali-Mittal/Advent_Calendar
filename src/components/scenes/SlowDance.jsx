import { useEffect, useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { soundEngine } from '../../lib/sound';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HER, HIS, HOOD_HER, HOOD_HIS, JOGGERS_HER, JOGGERS_HIS, box, herHead, hisHead, hoodie, limb } from './people';

const LINES = [
  'Dance with me? Drag side to side.',
  'Slowly. Like we have all night.',
  'Closer…',
  'I never want this song to end.',
];
// An original lilting waltz for this scene: [melody, bass], one entry per beat.
// An audio file uploaded for the day plays instead.
const WALTZ = [
  [587.3, 146.8], [0, 220], [740, 220], [880, 146.8], [784, 220], [740, 220],
  [659.3, 110], [0, 164.8], [554.4, 164.8], [659.3, 110], [0, 164.8], [0, 164.8],
  [784, 196], [0, 246.9], [740, 246.9], [659.3, 196], [587.3, 246.9], [659.3, 246.9],
  [740, 146.8], [0, 220], [587.3, 220], [440, 146.8], [0, 220], [0, 220],
  [587.3, 146.8], [659.3, 220], [740, 220], [987.8, 196], [0, 246.9], [880, 246.9],
  [740, 146.8], [0, 220], [587.3, 220], [659.3, 110], [0, 164.8], [554.4, 164.8],
  [587.3, 146.8], [0, 220], [0, 220], [0, 146.8], [0, 0], [0, 0],
];

function useWaltz() {
  const ac = useRef(null), timer = useRef(null);
  useEffect(() => () => { clearInterval(timer.current); ac.current?.close(); soundEngine.duck(false); }, []);
  return () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (ac.current) { ac.current.resume(); return; }
    const c = new AC();
    ac.current = c;
    c.resume();
    const tone = (f, len, vol, type) => {
      if (!f) return;
      const o = c.createOscillator(), a = c.createGain();
      o.type = type; o.frequency.value = f; o.connect(a); a.connect(c.destination);
      a.gain.setValueAtTime(0, c.currentTime); a.gain.linearRampToValueAtTime(vol, c.currentTime + 0.03); a.gain.exponentialRampToValueAtTime(0.001, c.currentTime + len);
      o.start(); o.stop(c.currentTime + len);
    };
    let i = 0;
    const beat = () => {
      if (c.state !== 'running') return;
      const [melody, bass] = WALTZ[i % WALTZ.length];
      tone(melody, 1.1, 0.2, 'triangle');
      tone(melody * 2, 0.5, 0.03, 'sine');
      tone(bass, i % 3 === 0 ? 1.2 : 0.45, i % 3 === 0 ? 0.16 : 0.07, 'sine');
      i += 1;
    };
    timer.current = setInterval(beat, 390);
  };
}

// Joggers and fluffy socks.
function leg(g, x, top, bottom, width, color) {
  limb(g, [[x, top], [x, (top + bottom) / 2], [x, bottom - 16]], width, color);
  box(g, x - width / 2 + 3, bottom - 26, width - 6, 34, 12, '#f6eee4');
  oval(g, x, bottom + 10, 27, 15, '#f6eee4');
}

export function SlowDance({ text, sign, audio }) {
  const lines = LINES;
  const [step, setStep] = useState(0);
  const S = useRef({ amount: 0, last: null, lean: 0, target: 0 });
  const song = useRef(null);
  const waltz = useWaltz();
  const play = () => {
    soundEngine.duck(true);
    if (audio) song.current?.play().catch(() => {});
    else waltz();
  };
  useEffect(() => () => soundEngine.duck(false), []);

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, floor = h * 0.77;
    return {
      down(x) { S.current.last = x; play(); },
      move(x) {
        const s = S.current;
        if (s.last === null) return;
        s.amount = Math.min(1, s.amount + Math.abs(x - s.last) / (w * 7));
        s.target = Math.max(-1, Math.min(1, (x - cx) / (w * 0.35)));
        s.last = x;
        setStep(s.amount >= 1 ? 3 : s.amount > 0.6 ? 2 : s.amount > 0.2 ? 1 : 0);
      },
      up() { S.current.last = null; },
      frame(t) {
        const s = S.current, p = ease(s.amount);
        if (s.last === null) s.target = Math.sin(t * 1.4) * 0.25 * Math.min(1, s.amount * 4);
        s.lean += (s.target - s.lean) * 0.05;
        const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#171437'); bg.addColorStop(1, '#4a2448'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
        // night window
        box(g, cx - 130 * u, h * 0.14, 260 * u, h * 0.4, [130 * u, 130 * u, 6, 6], '#0d1230');
        const r = rng(3); for (let i = 0; i < 46; i++) oval(g, cx - 120 * u + r() * 240 * u, h * 0.17 + r() * h * 0.33, 1.4, 1.4, `rgba(255,248,220,${0.35 + 0.5 * Math.abs(Math.sin(t + i))})`);
        oval(g, cx + 70 * u, h * 0.22, 24 * u, 24 * u, '#fff1cf'); glow(g, cx + 70 * u, h * 0.22, 80 * u, '255,230,170', 0.4);
        g.strokeStyle = '#d9b48c'; g.lineWidth = 7 * u; g.strokeRect(cx - 130 * u, h * 0.33, 260 * u, 0); g.beginPath(); g.moveTo(cx, h * 0.14); g.lineTo(cx, h * 0.54); g.stroke();
        for (let i = 0; i <= 14; i++) { const q = i / 14, x = w * q, y = h * 0.09 + Math.sin(q * Math.PI * 3) * 14 * u; glow(g, x, y, (18 + 14 * p) * u, '255,190,100', 0.55 + 0.25 * Math.sin(t * 2 + i)); oval(g, x, y, 2.6 * u, 3.6 * u, '#ffe9b0'); }
        g.fillStyle = '#2c1622'; g.fillRect(0, floor, w, h);
        glow(g, cx, floor + 8 * u, 190 * u, '255,180,120', 0.2 + 0.3 * p);
        const sway = s.lean * 0.09, gap = (62 - 16 * p) * u, k = 0.78 * u;
        g.save(); g.translate(cx + s.lean * 34 * u, floor - 8 * u); g.rotate(sway); g.scale(k, k);
        const hx = -gap / k, sx = gap / k, hy = -505, sy = -462;
        // him
        leg(g, hx - 28, hy + 250, -18, 50, JOGGERS_HIS); leg(g, hx + 28, hy + 250, -18, 50, JOGGERS_HIS);
        box(g, hx - 20, hy + 38, 40, 36, 10, HIS.skin);
        hoodie(g, hx, hy + 62, 164, 212, HOOD_HIS);
        // her
        leg(g, sx - 24, sy + 212, -18, 44, JOGGERS_HER); leg(g, sx + 24, sy + 212, -18, 44, JOGGERS_HER);
        box(g, sx - 15, sy + 40, 30, 36, 10, HER.skin);
        hoodie(g, sx, sy + 62, 140, 180, HOOD_HER);
        // outer hands held between them
        const mx = (hx + sx) / 2, my = sy + 128;
        limb(g, [[hx - 66, hy + 90], [hx - 96, my + 70], [mx - 8, my]], 34, HOOD_HIS[1]);
        limb(g, [[sx + 52, sy + 90], [sx + 82, my + 70], [mx + 8, my]], 30, HOOD_HER[1]);
        oval(g, mx - 8, my, 14, 13, HIS.skin); oval(g, mx + 8, my + 2, 13, 12, HER.skin);
        // his arm around her waist, her hand on his shoulder
        limb(g, [[hx + 62, hy + 96], [mx + 10, sy + 220], [sx + 34, sy + 190]], 34, HOOD_HIS[1]); oval(g, sx + 36, sy + 190, 15, 13, HIS.skin);
        limb(g, [[sx - 52, sy + 92], [mx + 10, sy + 108], [hx + 50, hy + 92]], 28, HOOD_HER[1]); oval(g, hx + 48, hy + 90, 12, 11, HER.skin);
        g.save(); g.translate(hx, hy); g.rotate(0.04 + 0.2 * p); hisHead(g, p > 0.6, t); g.restore();
        g.save(); g.translate(sx, sy); g.rotate(-0.04 - 0.24 * p); herHead(g, p > 0.3, t); g.restore();
        g.restore();
        for (let i = 0; i < Math.floor(p * 18); i++) { const q = (t * 0.18 + i / 18) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, cx + Math.sin(i * 2.4 + t) * (40 + q * 110) * u, floor - 200 * u - q * 330 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
      },
    };
  }, [audio]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Slow dance. Drag side to side." />
      </div>
      {audio && <audio ref={song} src={audio} loop preload="auto" />}
      {step === 3
        ? <EndNotes text={text} fallback={lines[3]} sign={sign || 'us'} />
        : <div className="cn-note" key={step}><div className="cn-note-text">{lines[step]}</div></div>}
    </div>
  );
}
