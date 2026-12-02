import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

const BAR_HEIGHTS = [38, 64, 48, 86, 56, 94, 44, 76, 62, 90, 50, 74, 84, 46, 68, 52, 78, 42];

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function VoicePlayer({ src }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
    setHasError(false);
    const audio = audioRef.current;
    return () => {
      if (audio && !audio.paused) {
        audio.pause();
        soundEngine.duck(false);
      }
    };
  }, [src]);

  const pct = duration ? (current / duration) * 100 : 0;
  const litCount = Math.round((pct / 100) * BAR_HEIGHTS.length);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  const handleSeek = e => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const nextTime = (Number(e.target.value) / 100) * duration;
    audio.currentTime = nextTime;
    setCurrent(nextTime);
  };

  return (
    <div className={`voice-player ${playing ? 'playing' : ''}`}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={e => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={e => setCurrent(e.currentTarget.currentTime || 0)}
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
          setCurrent(0);
          soundEngine.duck(false);
        }}
        onError={() => setHasError(true)}
      />
      <button
        type="button"
        className="vp-btn"
        onClick={togglePlay}
        disabled={hasError}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
      >
        {playing ? '❚❚' : '▶'}
      </button>
      <div className="vp-main">
        <div className="vp-top">
          <span>Voice note</span>
          <span className="vp-time">{formatTime(current)} / {formatTime(duration)}</span>
        </div>
        <div className="vp-wave" aria-hidden="true">
          {BAR_HEIGHTS.map((h, i) => (
            <i key={i} className={i < litCount ? 'lit' : ''} style={{ '--h': `${h}%` }} />
          ))}
        </div>
        <input
          className="vp-range"
          type="range"
          min="0"
          max="100"
          value={pct}
          onChange={handleSeek}
          aria-label="Voice note progress"
        />
        {hasError && <div className="vp-error">Audio file could not be loaded.</div>}
      </div>
    </div>
  );
}
