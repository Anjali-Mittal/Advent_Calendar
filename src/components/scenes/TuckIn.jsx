import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../lib/sound';
import { uploadGiftMedia } from '../../lib/supabase';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { HIS, HOOD_HIS, box, herHead, hisHead, hoodie, limb } from './people';

const LINES = [
  'I’m sleepy. Pull my blanket up?',
  'Now switch off the lamp.',
  'Goodnight kiss? Tap my forehead.',
  'Goodnight. Dream of us.',
];

// He records what he says while tucking her in.
function Recorder({ day, onVoice }) {
  const [state, setState] = useState('idle'); // idle | recording | ready | sending | sent
  const [take, setTake] = useState(null);
  const [error, setError] = useState('');
  const rec = useRef(null), alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; if (rec.current?.state === 'recording') rec.current.stop(); soundEngine.duck(false); };
  }, []);

  const start = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream), chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        soundEngine.duck(false);
        if (!alive.current) return;
        const type = r.mimeType || 'audio/webm';
        const file = new File(chunks, `goodnight.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type });
        setTake({ file, url: URL.createObjectURL(file) });
        setState('ready');
      };
      rec.current = r;
      soundEngine.duck(true);
      r.start();
      setState('recording');
    } catch {
      setError('Allow the microphone to record.');
    }
  };

  const send = async () => {
    setState('sending');
    setError('');
    try {
      await onVoice(await uploadGiftMedia(day, take.file, 'jar-voice'));
      setState('sent');
    } catch (err) {
      setError(err?.message || 'Could not send it. Try again.');
      setState('ready');
    }
  };

  return (
    <div className="fx-rec">
      {state === 'ready' && <audio src={take.url} controls />}
      {error && <p role="alert">{error}</p>}
      <div>
        {state === 'idle' && <button type="button" onClick={start}>● record your goodnight</button>}
        {state === 'recording' && <button type="button" className="on" onClick={() => rec.current.stop()}>■ stop</button>}
        {state === 'ready' && <><button type="button" onClick={start}>again</button><button type="button" onClick={send}>send it to me</button></>}
        {state === 'sending' && <button type="button" disabled>sending…</button>}
        {state === 'sent' && <span>saved. I’ll hear you ♡</span>}
      </div>
    </div>
  );
}

export function TuckIn({ text, sign, day, voice, onVoice }) {
  const spoken = useRef(null);
  const hear = () => { const a = spoken.current; if (!a) return; a.currentTime = 0; soundEngine.duck(true); a.play().catch(() => soundEngine.duck(false)); };
  const lines = LINES;
  const [step, setStep] = useState(0);
  const S = useRef({ step: 0, since: null, pull: 0, hold: false });
  const go = (n) => { S.current.step = n; S.current.since = null; setStep(n); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2;
    const headY = h * 0.39, low = h * 0.67, high = headY + 66 * u;
    const lamp = [cx + 142 * u, h * 0.3];
    const drag = (y) => {
      const s = S.current;
      s.pull = Math.max(s.pull, Math.min(1, (low - y) / (low - high)));
      if (s.pull > 0.93) { s.pull = 1; s.hold = false; go(1); }
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.step === 0 && y > headY) s.hold = true;
        else if (s.step === 1 && Math.hypot(x - lamp[0], y - lamp[1]) < 70 * u) go(2);
        else if (s.step === 2 && Math.hypot(x - cx, y - headY) < 90 * u) { hear(); go(3); }
      },
      move(x, y) { if (S.current.hold) drag(y); },
      up() { S.current.hold = false; },
      frame(t) {
        const s = S.current;
        if (s.since === null) s.since = t;
        const k = t - s.since;
        const dark = s.step < 2 ? 0 : s.step === 2 ? ease(k / 0.9) : 1;
        g.fillStyle = '#6d5a78'; g.fillRect(0, 0, w, h);
        // window
        box(g, cx - 180 * u, h * 0.09, 120 * u, 130 * u, [60 * u, 60 * u, 6, 6], '#141a40');
        const r = rng(6); for (let i = 0; i < 18; i++) oval(g, cx - 172 * u + r() * 104 * u, h * 0.11 + r() * 100 * u, 1.3, 1.3, `rgba(255,248,220,${0.4 + 0.5 * Math.abs(Math.sin(t * 1.3 + i))})`);
        oval(g, cx - 92 * u, h * 0.13, 14 * u, 14 * u, '#fff1cf');
        box(g, cx - 160 * u, headY - 100 * u, 320 * u, 220 * u, [80 * u, 80 * u, 0, 0], '#5c3424');
        box(g, cx - 150 * u, headY - 20 * u, 300 * u, h, 30 * u, '#f3e6dc');
        box(g, cx - 108 * u, headY - 66 * u, 216 * u, 136 * u, 56 * u, '#fffaf3');
        // nightstand and lamp
        box(g, lamp[0] - 30 * u, h * 0.36, 66 * u, 90 * u, 8, '#7a4a32');
        box(g, lamp[0] - 3 * u, lamp[1], 6 * u, h * 0.36 - lamp[1], 2, '#d9b66a');
        g.beginPath(); g.moveTo(lamp[0] - 32 * u, lamp[1] + 6 * u); g.lineTo(lamp[0] - 18 * u, lamp[1] - 34 * u); g.lineTo(lamp[0] + 18 * u, lamp[1] - 34 * u); g.lineTo(lamp[0] + 32 * u, lamp[1] + 6 * u); g.closePath(); g.fillStyle = dark > 0.5 ? '#8d7a68' : '#ffe2a8'; g.fill();
        // her, resting
        box(g, cx - 60 * u, headY + 54 * u, 120 * u, 160 * u, 40 * u, '#2f5d63');
        const m = rng(12); for (let i = 0; i < 16; i++) oval(g, cx - 50 * u + m() * 100 * u, headY + 70 * u + m() * 110 * u, 3 * u, 3 * u, '#ffe9a8');
        g.save(); g.translate(cx, headY + Math.sin(t * 1.4) * 2); g.rotate(-0.08); g.scale(1.05 * u, 1.05 * u);
        herHead(g, s.step >= 2 || t % 5 > 3.6, t);
        g.restore();
        // blanket
        const top = low + (high - low) * s.pull + (s.pull === 1 ? Math.sin(t * 1.4) * 2 : 0);
        g.beginPath(); g.moveTo(cx - 162 * u, top + 16 * u); g.quadraticCurveTo(cx - 60 * u, top - 14 * u, cx, top + 4 * u); g.quadraticCurveTo(cx + 70 * u, top + 20 * u, cx + 162 * u, top); g.lineTo(cx + 176 * u, h); g.lineTo(cx - 176 * u, h); g.closePath(); g.fillStyle = '#c2566b'; g.fill();
        g.save(); g.clip(); g.fillStyle = 'rgba(255,230,220,.16)'; for (let x = cx - 190 * u; x < cx + 190 * u; x += 52 * u) g.fillRect(x, 0, 14 * u, h); for (let y = top + 40 * u; y < h; y += 52 * u) g.fillRect(0, y, w, 14 * u); g.restore();
        g.strokeStyle = '#fff1e4'; g.lineWidth = 16 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 158 * u, top + 18 * u); g.quadraticCurveTo(cx - 60 * u, top - 12 * u, cx, top + 6 * u); g.quadraticCurveTo(cx + 70 * u, top + 22 * u, cx + 158 * u, top + 2 * u); g.stroke();
        if (s.step === 0) { const hx = cx - 92 * u, hy = top + 6 * u; limb(g, [[-40, hy + 190 * u], [hx - 70 * u, hy + 90 * u], [hx, hy]], 34 * u, HOOD_HIS[0]); oval(g, hx + 6 * u, hy, 19 * u, 15 * u, HIS.skin); if (!s.hold) { g.save(); g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 4); g.fillStyle = '#fff'; g.font = `${34 * u}px serif`; g.textAlign = 'center'; g.fillText('↑', cx, top - 4 * u + Math.sin(t * 4) * 6); g.restore(); } }
        // night falls
        g.fillStyle = `rgba(12,10,40,${0.62 * dark})`; g.fillRect(0, 0, w, h);
        glow(g, lamp[0], lamp[1], 250 * u, '255,190,110', 0.4 * (1 - dark));
        glow(g, cx - 92 * u, h * 0.13, 230 * u, '150,170,255', 0.25 * dark);
        if (s.step === 1) { g.strokeStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 4)})`; g.lineWidth = 3; g.beginPath(); g.arc(lamp[0], lamp[1] - 12 * u, 46 * u, 0, 7); g.stroke(); }
        if (s.step === 3) {
          // he leans in, kisses her forehead, and stays
          const lean = k < 2.6 ? ease(k / 1.2) : 1 - 0.12 * ease((k - 2.6) / 1.5);
          const x = cx - (270 - 214 * lean) * u, y = headY - 62 * u - (1 - lean) * 40 * u;
          g.save(); g.translate(x, y); g.rotate(0.45 * lean); g.scale(u, u); hoodie(g, 0, 46, 150, 250, HOOD_HIS); hisHead(g, true, t); g.restore();
          if (k > 1.1) for (let i = 0; i < 9; i++) { const q = ((k - 1.1) * 0.3 + i / 9) % 1; g.save(); g.globalAlpha = (1 - q) * 0.9; heart(g, cx + Math.sin(i * 2.4 + t) * 60 * u, headY - 50 * u - q * 160 * u, (6 + (i % 3) * 2) * u, '#ff9fb4'); g.restore(); }
          g.fillStyle = '#e8ddff'; g.textAlign = 'center';
          for (let i = 0; i < 3; i++) { const q = (t * 0.3 + i / 3) % 1; g.globalAlpha = 1 - q; g.font = `${(16 + q * 18) * u}px serif`; g.fillText('z', cx + (60 + q * 40) * u, headY - (20 + q * 100) * u); }
          g.globalAlpha = 1;
        }
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Tuck her in" />
      </div>
      {voice && <audio ref={spoken} src={voice} preload="auto" onEnded={() => soundEngine.duck(false)} />}
      {step === 3 && (
        <div className="fx-stack">
          {voice && <button type="button" onClick={hear}>▶ hear his goodnight</button>}
          {onVoice && <Recorder day={day} onVoice={onVoice} />}
        </div>
      )}
      {step === 3
        ? <EndNotes text={text} fallback={lines[3]} sign={sign || 'me'} />
        : <div className="cn-note" key={step}><div className="cn-note-text">{lines[step]}</div></div>}
    </div>
  );
}
