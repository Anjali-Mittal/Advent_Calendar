import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { soundEngine } from '../lib/sound';

// Background music for one day. Plays while the day is open. He can mute it.
// Other players dispatch window 'ac-duck' ({detail:true/false}) to lower it.
export function BgAudio({ src }) {
  const ref = useRef(null);
  const [on, setOn] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [host, setHost] = useState(null);
  const duck = useRef(false);

  const vol = () => (duck.current ? 0.05 : 0.4);

  useEffect(() => {
    const a = ref.current;
    if (!a) return undefined;
    a.loop = true; a.volume = 0;
    let raf = 0;
    const fadeTo = (v) => { cancelAnimationFrame(raf); const from = a.volume, t0 = performance.now(); const step = (n) => { const k = Math.min(1, (n - t0) / 900); a.volume = Math.max(0, Math.min(1, from + (v - from) * k)); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
    ref.current.fade = fadeTo;
    if (on) {
      soundEngine.duck(true);
      a.play().then(() => { setBlocked(false); fadeTo(vol()); }).catch(() => setBlocked(true));
    } else { fadeTo(0); setTimeout(() => a.pause(), 950); }
    const onDuck = (e) => { duck.current = !!e.detail; if (on && !a.paused) fadeTo(vol()); };
    window.addEventListener('ac-duck', onDuck);
    return () => { window.removeEventListener('ac-duck', onDuck); cancelAnimationFrame(raf); if (on) soundEngine.duck(false); a.pause(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, src]);

  // the day opens in a top-layer <dialog>; the button must live inside it
  useEffect(() => {
    let n = 0;
    const find = () => { const d = document.querySelector('dialog[open]'); if (d) setHost(d); else if (n++ < 30) setTimeout(find, 100); };
    find();
  }, [src]);

  const btn = (
    <button type="button" className={`bg-audio${on && !blocked ? ' on' : ''}`} onClick={() => { if (blocked) { setBlocked(false); setOn(false); setTimeout(() => setOn(true), 30); } else setOn((o) => !o); }} aria-label={on && !blocked ? 'Mute background music' : 'Play background music'}>
      <span className="bg-audio-eq" aria-hidden="true"><i /><i /><i /></span>
      <span>{blocked ? 'tap for music' : on ? 'music on' : 'music off'}</span>
    </button>
  );
  return (
    <>
      <audio ref={ref} src={src} preload="auto" />
      {host ? createPortal(btn, host) : null}
    </>
  );
}
