import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

const ARM_REST = -12;
const ARM_START = 20;
const ARM_END = 34;
const DROP_MS = 1100;

export function SongCollage({ src = '', text = '', sign = '', images = [] }) {
  const audioRef = useRef(null);
  const discRef = useRef(null);
  const animRef = useRef(null);
  const rampRef = useRef(0);
  const timersRef = useRef([]);
  const [down, setDown] = useState(false);
  const [moving, setMoving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [open, setOpen] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const pics = (images || []).filter(Boolean).slice(0, 2);
  const hasLetter = Boolean((text || '').trim());

  const later = (fn, ms) => {
    timersRef.current.push(setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => {
    const disc = discRef.current;
    if (!disc || !disc.animate) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const anim = disc.animate(
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
      { duration: reduce ? 14000 : 3600, iterations: Infinity },
    );
    anim.pause();
    animRef.current = anim;
    return () => {
      cancelAnimationFrame(rampRef.current);
      anim.cancel();
    };
  }, []);

  useEffect(() => {
    const anim = animRef.current;
    if (!anim) return;
    cancelAnimationFrame(rampRef.current);
    const from = anim.playbackRate || 0;
    const to = down ? 1 : 0;
    if (down) anim.play();
    const start = performance.now();
    const dur = down ? 1400 : 1800;
    const tick = now => {
      const t = Math.min(1, (now - start) / dur);
      anim.playbackRate = from + (to - from) * (1 - Math.pow(1 - t, 3));
      if (t < 1) rampRef.current = requestAnimationFrame(tick);
      else if (!down) anim.pause();
    };
    rampRef.current = requestAnimationFrame(tick);
  }, [down]);

  const lift = () => {
    clearTimers();
    const audio = audioRef.current;
    if (audio && !audio.paused) audio.pause();
    setDown(false);
    setMoving(true);
    later(() => setMoving(false), DROP_MS);
    soundEngine.stopCrackle();
    soundEngine.duck(false);
  };

  useEffect(() => {
    setDown(false);
    setProgress(0);
    setHasError(false);
    return () => {
      clearTimers();
      const audio = audioRef.current;
      if (audio && !audio.paused) audio.pause();
      soundEngine.stopCrackle();
      soundEngine.duck(false);
    };
  }, [src]);

  const drop = () => {
    setDown(true);
    setMoving(true);
    later(() => setMoving(false), DROP_MS);
    soundEngine.duck(true);
    soundEngine.startCrackle(src ? 0.6 : 1);
    const audio = audioRef.current;
    if (!src || !audio) return;
    later(() => {
      audio.volume = 0;
      audio.play().then(() => {
        const t0 = performance.now();
        const fade = now => {
          const k = Math.min(1, (now - t0) / 1200);
          audio.volume = k;
          if (k < 1 && !audio.paused) requestAnimationFrame(fade);
        };
        requestAnimationFrame(fade);
      }).catch(() => {
        setHasError(true);
        lift();
      });
    }, DROP_MS - 200);
  };

  const toggle = () => {
    if (hasError && src) return;
    if (down) lift();
    else drop();
  };

  const arm = down ? ARM_START + (ARM_END - ARM_START) * progress : ARM_REST;

  return (
    <div className={`sc-wrap ${down ? 'is-playing' : ''} ${open ? 'letter-open' : ''}`}>
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="auto"
          onTimeUpdate={e => {
            const a = e.currentTarget;
            if (a.duration) setProgress(a.currentTime / a.duration);
          }}
          onEnded={() => {
            setProgress(0);
            lift();
          }}
          onError={() => setHasError(true)}
        />
      )}
      <div className={`sc-stage ${pics[0] ? 'has-card' : ''}`}>
        <button
          type="button"
          className="sc-vinyl"
          onClick={toggle}
          aria-pressed={down}
          aria-label={down ? 'Lift the needle' : 'Drop the needle'}
        >
          <span className="sc-disc" ref={discRef}>
            <span className="sc-label">
              <span className="sc-hole" />
            </span>
          </span>
        </button>

        <span
          className="sc-arm"
          aria-hidden="true"
          style={{
            transform: `rotate(${arm}deg)`,
            transition: moving
              ? `transform ${DROP_MS}ms cubic-bezier(.4,0,.2,1)`
              : 'transform .6s linear',
          }}
        >
          <span className="sc-arm-pivot" />
          <span className="sc-arm-bar" />
          <span className="sc-arm-head" />
        </span>

        {hasLetter && (
          <div className="sc-letter" onClick={() => setOpen(o => !o)}>
            <div className="sc-letter-body">{text}</div>
            {sign && <div className="sc-letter-sign">— {sign}</div>}
          </div>
        )}
        {(hasLetter || pics[0]) && (
          <button
            type="button"
            className="sc-envelope"
            onClick={() => hasLetter && setOpen(o => !o)}
            aria-label={hasLetter ? (open ? 'Tuck the letter back' : 'Open the letter') : 'Envelope'}
            tabIndex={hasLetter ? 0 : -1}
          />
        )}

        {pics[0] && (
          <div
            className={`sc-postcard ${flipped ? 'is-flipped' : ''}`}
            role="button"
            tabIndex={0}
            aria-label="Flip the postcard"
            onClick={() => pics[1] && setFlipped(f => !f)}
            onKeyDown={e => {
              if ((e.key === 'Enter' || e.key === ' ') && pics[1]) {
                e.preventDefault();
                setFlipped(f => !f);
              }
            }}
          >
            <div className="sc-postcard-inner">
              <div className="sc-postcard-face">
                <img src={pics[0]} alt="" />
              </div>
              {pics[1] && (
                <div className="sc-postcard-face sc-postcard-back">
                  <img src={pics[1]} alt="" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {hasError && src && <p className="sc-error">Song file could not be loaded.</p>}
    </div>
  );
}
