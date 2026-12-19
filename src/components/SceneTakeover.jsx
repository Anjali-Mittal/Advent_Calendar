import { Suspense, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';
import { SCENES } from './scenes';

// Full-screen player for a scene gift. No card, no hand-off to a normal page.
export function SceneTakeover({ day = 1, gift, onClose, unlockAll = false, kicker, voice, onVoice, onWish, onDrop, capNotes, free = false }) {
  const dlg = useRef(null);
  const [title, setTitle] = useState(true);
  const Scene = SCENES[gift.type]?.Component;

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    const t = setTimeout(() => setTitle(false), 4200);
    return () => { clearTimeout(t); soundEngine.resetDuck(); };
  }, []);

  return (
    <dialog ref={dlg} id="sceneDialog" className="scene-full" onClose={() => { soundEngine.resetDuck(); onClose(); }}>
      <div className={`sc-full${free ? ' sc-free' : ''}`}>
        {Scene && <Suspense fallback={null}><Scene free={free} text={free ? '' : gift.text} sign={gift.sign} title={gift.title} config={gift.tickets?.[0]} image={gift.image} images={gift.images} noteTimes={gift.noteTimes} unlockAll={unlockAll} day={day} audio={gift.audio} voice={voice} onVoice={onVoice} onWish={free ? undefined : onWish} onDrop={free ? undefined : onDrop} capNotes={capNotes} /></Suspense>}
        <div className={`sc-title ${title ? '' : 'is-gone'}`}>
          <span>{kicker || `December ${day}`}</span>
          <b>{gift.title}</b>
        </div>
        <button type="button" className="sc-close" aria-label="Close" onClick={() => dlg.current?.close()}>×</button>
      </div>
    </dialog>
  );
}
