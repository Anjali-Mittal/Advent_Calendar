import { useState } from 'react';
import { soundEngine } from '../lib/sound';

export function MessageBottle({ text = '', sign = '' }) {
  const [open, setOpen] = useState(false);
  const toggle = () => {
    setOpen((o) => !o);
    try {
      const ctx = soundEngine.ensureCtx?.();
      if (ctx && !open) {
        [196, 261.63, 329.63].forEach((f, i) => soundEngine.playTone?.(f, 0.25, 0.05, i * 0.05));
      }
    } catch {}
  };
  return (
    <div className={`mbt-wrap ${open ? 'is-open' : ''}`}>
      <button type="button" className="mbt-stage" onClick={toggle} aria-pressed={open} aria-label={open ? 'Roll the letter back up' : 'Pull the cork'}>
        <span className="mbt-sky" />
        <span className="mbt-sun" />
        <span className="mbt-sea">
          <i className="mbt-wave w1" /><i className="mbt-wave w2" /><i className="mbt-wave w3" />
        </span>
        <span className="mbt-bottle">
          <svg viewBox="0 0 100 190" aria-hidden="true">
            <defs>
              <linearGradient id="mbtg" x1="0" x2="1">
                <stop offset="0" stopColor="#9fd1c0" stopOpacity=".75" />
                <stop offset=".45" stopColor="#e6f6ee" stopOpacity=".9" />
                <stop offset="1" stopColor="#7fb7a4" stopOpacity=".8" />
              </linearGradient>
            </defs>
            <path d="M40 30 H60 V58 C60 70 88 78 88 108 V168 Q88 182 74 182 H26 Q12 182 12 168 V108 C12 78 40 70 40 58Z" fill="url(#mbtg)" stroke="#5d9a87" strokeWidth="1.6" />
            <path d="M22 112 V164" stroke="#fff" strokeOpacity=".8" strokeWidth="4" strokeLinecap="round" />
            <rect x="37" y="26" width="26" height="8" rx="2" fill="none" stroke="#5d9a87" strokeWidth="1.6" />
          </svg>
          <span className="mbt-scroll"><i /></span>
          <span className="mbt-cork" />
        </span>
        <span className="mbt-hint">{open ? '' : 'pull the cork'}</span>
      </button>
      <div className="mbt-letter-wrap">
        <div className="mbt-letter-clip">
          <div className="mbt-letter">
            <div className="mbt-text">{text || '…'}</div>
            {sign && <div className="mbt-sign">— {sign}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
