import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

// A real mixtape: her voice sings a bit, then the actual song plays.
const duckBg = (on) => window.dispatchEvent(new CustomEvent('ac-duck', { detail: on }));

export function Mixtape({ tracks = [], text = '', sign = '' }) {
  const list = tracks.filter((t) => t && (t.title || t.song || t.voice || t.note));
  const [cur, setCur] = useState(-1);
  const [stage, setStage] = useState('idle'); // voice | song | idle
  const [prog, setProg] = useState(0);
  const [seen, setSeen] = useState(1);
  const au = useRef(null), raf = useRef(0), ducked = useRef(false);

  const stop = () => {
    cancelAnimationFrame(raf.current);
    if (au.current) { au.current.pause(); au.current.onended = null; au.current.ontimeupdate = null; au.current = null; }
    if (ducked.current) { ducked.current = false; duckBg(false); soundEngine.duck(false); }
  };
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const playSrc = (src, kind, onDone, fade) => {
    const a = new Audio(src); au.current = a; a.volume = fade ? 0 : 1;
    a.ontimeupdate = () => a.duration && setProg(a.currentTime / a.duration);
    a.onended = onDone; a.onerror = onDone;
    setStage(kind); setProg(0);
    a.play().then(() => { if (fade) { const t0 = performance.now(); const f = (n) => { const k = Math.max(0, Math.min(1, (n - t0) / 1000)); a.volume = k; if (k < 1 && au.current === a) raf.current = requestAnimationFrame(f); }; raf.current = requestAnimationFrame(f); } }).catch(onDone);
  };
  const finish = (i) => { stop(); setStage('idle'); setProg(0); setSeen((s) => Math.max(s, i + 2)); };
  const play = (i) => {
    const t = list[i]; if (!t || i >= seen) return;
    if (cur === i && stage !== 'idle') { stop(); setStage('idle'); return; }
    stop(); setCur(i); ducked.current = true; duckBg(true); soundEngine.duck(true);
    const song = () => (t.song ? playSrc(t.song, 'song', () => finish(i), true) : finish(i));
    if (t.voice) playSrc(t.voice, 'voice', song, false); else song();
    setSeen((s) => Math.max(s, i + 2));
  };

  return (
    <div className="mx">
      {text && <p className="mx-intro">{text}</p>}
      <ol className="mx-list">
        {list.map((t, i) => {
          const on = cur === i && stage !== 'idle', locked = i >= seen;
          return (
            <li key={i} className={`mx-card${on ? ' on' : ''}${locked ? ' locked' : ''}`}>
              <button type="button" className="mx-tape" onClick={() => play(i)} disabled={locked} aria-label={on ? 'Pause' : `Play track ${i + 1}`}>
                <svg viewBox="0 0 120 76" aria-hidden="true">
                  <rect x="2" y="2" width="116" height="72" rx="8" fill="#f3e3c3" stroke="#6b3a1c" strokeWidth="3" />
                  <rect x="10" y="9" width="100" height="32" rx="4" fill="#fffaf0" stroke="#6b3a1c" strokeWidth="2" />
                  <text x="60" y="30" textAnchor="middle" className="mx-svgt">{(t.title || `Track ${i + 1}`).slice(0, 16)}</text>
                  <rect x="26" y="48" width="68" height="20" rx="10" fill="#3a2418" />
                  <g className={on ? 'mx-reel spin' : 'mx-reel'}><circle cx="42" cy="58" r="8" fill="#f3e3c3" /><path d="M42 51v14M35 58h14M37 53l10 10M47 53l-10 10" stroke="#3a2418" strokeWidth="1.5" /></g>
                  <g className={on ? 'mx-reel spin' : 'mx-reel'}><circle cx="78" cy="58" r="8" fill="#f3e3c3" /><path d="M78 51v14M71 58h14M73 53l10 10M83 53l-10 10" stroke="#3a2418" strokeWidth="1.5" /></g>
                </svg>
                <span className="mx-play">{locked ? '🔒' : on ? '❚❚' : '▶'}</span>
              </button>
              <div className="mx-meta">
                <b>{i + 1}. {t.title || 'Untitled'}</b>
                {t.artist && <small>{t.artist}</small>}
                {on && <span className="mx-stage">{stage === 'voice' ? 'Listen. This is me singing…' : 'Now the real song'}</span>}
                {on && <span className="mx-bar"><i style={{ width: `${prog * 100}%` }} /></span>}
                {!locked && t.note && (on || seen > i + 1) && <p className="mx-note">{t.note}</p>}
                {locked && <small>Play track {i} first</small>}
                {!locked && !on && !t.voice && !t.song && t.note && <small>(no audio on this one)</small>}
              </div>
            </li>
          );
        })}
      </ol>
      {sign && <p className="mx-sign">— {sign}</p>}
    </div>
  );
}
