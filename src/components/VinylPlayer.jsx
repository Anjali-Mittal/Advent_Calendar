import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

const ARM_REST = -2;
const ARM_START = 10;
const ARM_END = 29;
const DROP_MS = 1100;

export function VinylPlayer({ src = '' }) {
  const audioRef = useRef(null);
  const discRef = useRef(null);
  const animRef = useRef(null);
  const rampRef = useRef(0);
  const timersRef = useRef([]);
  const [down, setDown] = useState(false);
  const [moving, setMoving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hasError, setHasError] = useState(false);

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  // Spin the disc with a real wind-up and wind-down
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
      const eased = 1 - Math.pow(1 - t, 3);
      anim.playbackRate = from + (to - from) * eased;
      if (t < 1) rampRef.current = requestAnimationFrame(tick);
      else if (!down) anim.pause();
    };
    rampRef.current = requestAnimationFrame(tick);
  }, [down]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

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
    // Song starts the moment the needle lands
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
    <div className={`vinyl-wrap ${down ? 'is-playing' : ''}`}>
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
      <button
        type="button"
        className="vinyl-deck"
        onClick={toggle}
        aria-pressed={down}
        aria-label={down ? 'Lift the needle' : 'Drop the needle'}
      >
        <span className="vinyl-glow" aria-hidden="true" />
        <span className="vinyl-platter">
          <span className="vinyl-disc" ref={discRef}>
            <span className="vinyl-label">
              <span className="vinyl-play" />
              <span className="vinyl-hole" />
            </span>
          </span>
        </span>
        <span
          className="vinyl-arm"
          aria-hidden="true"
          style={{
            transform: `rotate(${arm}deg)`,
            transition: moving
              ? `transform ${DROP_MS}ms cubic-bezier(.4,.1,.2,1)`
              : 'transform .6s linear',
          }}
        >
          <span className="vinyl-arm-pivot" />
          <span className="vinyl-arm-bar" />
          <span className="vinyl-arm-head" />
        </span>
      </button>
      {hasError && src && <p className="vinyl-error">Song file could not be loaded.</p>}
    </div>
  );
}
