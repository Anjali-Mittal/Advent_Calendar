import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

const HEARTS = [
  { left: '34%', delay: '0s', size: 14 },
  { left: '52%', delay: '1.1s', size: 18 },
  { left: '66%', delay: '2.2s', size: 12 },
  { left: '44%', delay: '3.1s', size: 16 },
  { left: '58%', delay: '4s', size: 13 },
];

export function VinylPlayer({ src = '', title = 'A song for us' }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setHasError(false);
    const audio = audioRef.current;
    return () => {
      if (audio && !audio.paused) audio.pause();
      soundEngine.duck(false);
      soundEngine.stopCrackle();
    };
  }, [src]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!src || !audio) {
      if (playing) {
        setPlaying(false);
        soundEngine.stopCrackle();
      } else {
        setPlaying(true);
        soundEngine.startCrackle(1);
      }
      return;
    }
    if (hasError) return;
    if (audio.paused) audio.play().catch(() => setHasError(true));
    else audio.pause();
  };

  const stopAll = () => {
    setPlaying(false);
    soundEngine.duck(false);
    soundEngine.stopCrackle();
  };

  return (
    <div className={`vinyl-wrap ${playing ? 'is-playing' : ''}`}>
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onPlay={() => {
            setPlaying(true);
            soundEngine.duck(true);
            soundEngine.startCrackle(0.5);
          }}
          onPause={stopAll}
          onEnded={stopAll}
          onError={() => setHasError(true)}
        />
      )}
      <button
        type="button"
        className="vinyl-deck"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? 'Lift the needle' : 'Put the record on'}
      >
        <span className="vinyl-glow" aria-hidden="true" />
        <span className="vinyl-sleeve" aria-hidden="true">
          <span className="vinyl-sleeve-text">{title}</span>
        </span>
        <span className="vinyl-platter">
          <span className="vinyl-disc">
            <span className="vinyl-label">
              <span className="vinyl-label-text">for you ♥</span>
              <span className="vinyl-hole" />
            </span>
          </span>
        </span>
        <span className="vinyl-arm" aria-hidden="true">
          <span className="vinyl-arm-pivot" />
          <span className="vinyl-arm-bar" />
          <span className="vinyl-arm-head" />
        </span>
        {HEARTS.map((h, i) => (
          <span
            key={i}
            className="vinyl-heart"
            aria-hidden="true"
            style={{ left: h.left, animationDelay: h.delay, fontSize: h.size }}
          >
            ♥
          </span>
        ))}
      </button>
      <p className="vinyl-hint">
        {hasError
          ? 'Song file could not be loaded.'
          : playing
            ? 'Playing just for you · tap to stop'
            : 'Tap to put our record on'}
      </p>
    </div>
  );
}
