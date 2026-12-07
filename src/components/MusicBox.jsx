import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

// Brahms' Lullaby (public domain), simple music-box rendering
const TUNE = [
  329.63, 329.63, 392.0, 329.63, 329.63, 392.0, 329.63, 392.0, 523.25, 493.88, 440.0, 440.0, 392.0,
  293.66, 329.63, 349.23, 293.66, 349.23, 293.66, 349.23, 493.88, 440.0, 392.0, 0,
];
const STEP_MS = 430;

function pluck(ctx, freq) {
  if (!freq) return;
  const t = ctx.currentTime;
  [[1, 0.09, 1.7], [2, 0.035, 0.9], [3.01, 0.018, 0.5]].forEach(([mult, peak, decay]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + decay + 0.05);
  });
}

export function MusicBox({ src = '', text = '', sign = '' }) {
  const [open, setOpen] = useState(false);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const stepRef = useRef(0);
  const hasNote = Boolean((text || '').trim() || (sign || '').trim());

  const stopTune = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    const a = audioRef.current;
    if (a && !a.paused) a.pause();
    soundEngine.duck(false);
  };

  const startTune = () => {
    soundEngine.duck(true);
    const a = audioRef.current;
    if (src && a) {
      a.currentTime = 0;
      a.play().catch(() => {});
      return;
    }
    const ctx = soundEngine.ensureCtx?.();
    if (!ctx) return;
    stepRef.current = 0;
    const tick = () => {
      pluck(ctx, TUNE[stepRef.current % TUNE.length]);
      stepRef.current += 1;
      timerRef.current = setTimeout(tick, STEP_MS);
    };
    tick();
  };

  useEffect(() => () => stopTune(), []);

  const toggle = () => {
    if (open) {
      stopTune();
      setOpen(false);
    } else {
      setOpen(true);
      startTune();
    }
  };

  return (
    <div className={`mb-wrap ${open ? 'is-open' : ''}`}>
      {src && <audio ref={audioRef} src={src} preload="auto" onEnded={() => soundEngine.duck(false)} />}
      <button type="button" className="mb-stage" onClick={toggle} aria-pressed={open} aria-label={open ? 'Close the music box' : 'Open the music box'}>
        <span className="mb-shadow" />
        <span className="mb-scene">
          <span className="mb-box">
            <span className="mb-face mb-front"><span className="mb-inlay" /><span className="mb-clasp" /></span>
            <span className="mb-face mb-back" />
            <span className="mb-face mb-left" />
            <span className="mb-face mb-right" />
            <span className="mb-face mb-velvet" />
            <span className="mb-dancer">
              <svg viewBox="0 0 40 70" aria-hidden="true">
                <circle cx="20" cy="9" r="5.2" fill="#f1d9c0" />
                <path d="M16 5 Q20 -1 24 5 Q24 3 20 2 Q16 3 16 5Z" fill="#5a3a2a" />
                <path d="M17 14 L23 14 L22 30 L18 30Z" fill="#f7efe2" />
                <path d="M6 44 Q20 26 34 44 Q20 50 6 44Z" fill="#f7e6e6" stroke="#e3c6c6" strokeWidth=".8" />
                <path d="M9 42 Q20 31 31 42" fill="none" stroke="#e8b9bf" strokeWidth="1.2" />
                <path d="M17 16 Q8 12 6 6" stroke="#f1d9c0" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M23 16 Q32 12 34 6" stroke="#f1d9c0" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M18 46 L17 66 M22 46 L24 62 L29 56" stroke="#f1d9c0" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              </svg>
            </span>
            <span className="mb-lid">
              <span className="mb-lid-out"><span className="mb-lid-inlay" /></span>
              <span className="mb-lid-in" />
            </span>
          </span>
        </span>
        <span className="mb-notes" aria-hidden="true">
          <i>♪</i><i>♫</i><i>♪</i>
        </span>
      </button>
      {hasNote && (
        <div className="mb-note-wrap">
          <div className="mb-note-clip">
            <div className="mb-note">
              <div className="mb-note-text">{text}</div>
              {sign && <div className="mb-note-sign">— {sign}</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
