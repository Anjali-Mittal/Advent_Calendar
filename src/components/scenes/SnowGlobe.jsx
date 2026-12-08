import { useState, useMemo } from 'react';
import { useNotes, Note, Hint, Finale, rng } from './common';

export function SnowGlobe({ text, sign }) {
  const notes = useNotes(text);
  const [i, setI] = useState(-1);
  const [shake, setShake] = useState(0);
  const flakes = useMemo(() => { const r = rng(3); return Array.from({ length: 36 }, () => ({ x: r() * 100, d: r() * 3, t: 3 + r() * 3, s: 2 + r() * 3 })); }, []);
  const go = () => { setShake((s) => s + 1); setI((v) => Math.min(v + 1, notes.length - 1)); };
  return (
    <div className="sc-wrap">
      <button type="button" className="sg-btn" onClick={go} aria-label="Shake the snow globe">
        <div className={`sg-globe ${shake ? 'is-shaking' : ''}`} key={shake}>
          <div className="sg-glass">
            <div className="sg-bg" />
            <svg className="sg-scene" viewBox="0 0 200 120">
              <path d="M0 98 Q60 80 110 92 T200 88 V120 H0Z" fill="#fff" />
              <g transform="translate(46 54)"><path d="M0 40 L24 10 L48 40Z" fill="#a8232f" /><rect x="6" y="40" width="36" height="22" fill="#f3e1bd" /><rect x="19" y="46" width="10" height="16" fill="#7a4a2a" /><rect x="10" y="44" width="7" height="7" fill="#ffd98a" /><rect x="31" y="44" width="7" height="7" fill="#ffd98a" /></g>
              <g transform="translate(130 50)"><path d="M16 0 L32 26 H0Z" fill="#1d5a40" /><path d="M16 14 L36 44 H-4Z" fill="#256b4b" /><rect x="13" y="44" width="6" height="12" fill="#5a3a22" /></g>
              <g transform="translate(104 78)" fill="#2f2a27"><circle cx="0" cy="-6" r="3.4" /><rect x="-2.5" y="-3" width="5" height="12" rx="2" /><circle cx="10" cy="-5" r="3.4" /><rect x="7.5" y="-2" width="5" height="11" rx="2" /><path d="M5 -8 q-2 -4 -5 -1 q-3 -3 -5 0" fill="none" stroke="#a8232f" strokeWidth="0" /></g>
              <text x="108" y="56" textAnchor="middle" fontSize="14" fill="#a8232f">♥</text>
            </svg>
            {flakes.map((f, k) => <i key={k} className="sg-flake" style={{ left: `${f.x}%`, width: f.s, height: f.s, animationDuration: `${f.t}s`, animationDelay: `-${f.d}s` }} />)}
          </div>
          <div className="sg-base"><span>us</span></div>
        </div>
      </button>
      {i < 0 ? <Hint>shake the globe</Hint> : <Note k={i} head={`shake ${i + 1} of ${notes.length}`} text={notes[i]} />}
      <Finale show={i >= notes.length - 1 && i >= 0} sign={sign}>our little world ♥</Finale>
    </div>
  );
}
