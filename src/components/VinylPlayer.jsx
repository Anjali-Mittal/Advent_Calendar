import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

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
    };
  }, [src]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!src || !audio) {
      setPlaying(p => !p);
      return;
    }
    if (hasError) return;
    if (audio.paused) audio.play().catch(() => setHasError(true));
    else audio.pause();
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
          }}
          onPause={() => {
            setPlaying(false);
            soundEngine.duck(false);
          }}
          onEnded={() => {
            setPlaying(false);
            soundEngine.duck(false);
          }}
          onError={() => setHasError(true)}
        />
      )}
      <button
        type="button"
        className="vinyl-deck"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? 'Lift the needle' : 'Drop the needle'}
      >
        <span className="vinyl-platter">
          <span className="vinyl-disc">
            <span className="vinyl-label">
              <span className="vinyl-label-text">{title}</span>
              <span className="vinyl-hole" />
            </span>
          </span>
        </span>
        <span className="vinyl-arm" aria-hidden="true">
          <span className="vinyl-arm-pivot" />
          <span className="vinyl-arm-bar" />
          <span className="vinyl-arm-head" />
        </span>
      </button>
      <p className="vinyl-hint">
        {hasError
          ? 'Song file could not be loaded.'
          : playing
            ? 'Now spinning · tap to lift the needle'
            : 'Tap the record to drop the needle'}
      </p>
    </div>
  );
}
