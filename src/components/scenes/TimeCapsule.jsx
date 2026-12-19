import { useMemo, useState } from 'react';
import { sfx } from '../../lib/sfx';
import { useNotes } from './common';

// A glass capsule for December 2027. Her wishes sit in the notes, his are written here.
// Sealed until the 24th of December next year.
const OPEN = new Date(2027, 11, 24).getTime();
const TAG = 'cap27';
const MAX = 7;

export function TimeCapsule({ text, sign, onDrop, capNotes = [] }) {
  const hers = useNotes(text);
  const saved = useMemo(() => capNotes.filter((r) => r.reaction === TAG).map((r) => r.message), [capNotes]);
  const sealedSaved = capNotes.some((r) => r.reaction === `${TAG}:sealed`);
  const [local, setLocal] = useState([]);
  const [sealedNow, setSealedNow] = useState(false);
  const [val, setVal] = useState('');
  const [fly, setFly] = useState(0);
  const mine = [...saved, ...local.filter((w) => !saved.includes(w))];
  const sealed = sealedSaved || sealedNow;
  const open = Date.now() >= OPEN;
  const days = Math.max(0, Math.ceil((OPEN - Date.now()) / 86400000));
  const total = mine.length + hers.length;

  const add = () => {
    const w = val.trim(); if (!w || mine.length >= MAX) return;
    sfx.pop?.(); sfx.chime?.(); setLocal((l) => [...l, w]); setVal(''); setFly((f) => f + 1);
    onDrop?.(w, TAG);
  };
  const seal = () => { sfx.thud?.(); sfx.jingle?.(); setSealedNow(true); onDrop?.('sealed', `${TAG}:sealed`); };

  return (
    <div className="tc">
      <div className="tc-sky" aria-hidden="true" />
      <div className="tc-wrap">
        <h2 className="tc-h">{open ? 'Our 2027 wishes' : 'Our 2027 capsule'}</h2>
        <div className={`tc-cap${sealed ? ' sealed' : ''}`}>
          <svg viewBox="0 0 160 300" aria-hidden="true">
            <defs><linearGradient id="tcg" x1="0" x2="1"><stop offset="0" stopColor="#bfe3ff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity=".2" /><stop offset="1" stopColor="#bfe3ff" stopOpacity=".5" /></linearGradient></defs>
            <rect x="30" y="8" width="100" height="284" rx="50" fill="url(#tcg)" stroke="#e6c27c" strokeWidth="4" />
            <rect x="26" y="130" width="108" height="14" rx="6" fill="#c98b4e" stroke="#6b3a1c" strokeWidth="2" />
            {Array.from({ length: Math.min(total, 10) }, (_, i) => <g key={i} transform={`translate(${60 + (i % 3) * 22} ${230 - Math.floor(i / 3) * 34}) rotate(${(i * 37) % 50 - 25})`} className="tc-roll"><rect x="-16" y="-7" width="32" height="14" rx="7" fill="#f6e7c1" stroke="#b9975c" strokeWidth="1.5" /><circle cx="-16" cy="0" r="5" fill="#ecd59a" stroke="#b9975c" strokeWidth="1.5" /><path d="M-6 0h14" stroke="#d9344c" strokeWidth="2" /></g>)}
            <rect x="48" y="26" width="10" height="90" rx="5" fill="#fff" opacity=".5" />
          </svg>
          {fly > 0 && <span className="tc-fly" key={fly} />}
          {sealed && <span className="tc-wax"><b>♥</b></span>}
          <i className="tc-glow" />
        </div>

        {!sealed && (
          <div className="tc-form">
            <p>{hers.length ? `${hers.length} wishes from me are already inside.` : ''} Write yours.</p>
            {mine.length < MAX && (
              <div className="tc-row"><input value={val} maxLength={140} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="A wish for us in 2027…" /><button type="button" onClick={add} disabled={!val.trim()}>add</button></div>
            )}
            <ul className="tc-list">{mine.map((w, i) => <li key={i}>{w}</li>)}</ul>
            {mine.length > 0 && <button type="button" className="tc-seal" onClick={seal}>Seal the capsule</button>}
            <small>{mine.length}/{MAX} wishes</small>
          </div>
        )}

        {sealed && !open && (
          <div className="tc-done"><b>Sealed.</b><span>Opens on 24 December 2027</span><small>{days} days to go. {mine.length} of yours · {hers.length} of mine</small>{sign && <em>— {sign}</em>}</div>
        )}
        {sealed && open && (
          <div className="tc-open">
            <div><h3>From me</h3><ul>{hers.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
            <div><h3>From you</h3><ul>{mine.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
          </div>
        )}
      </div>
    </div>
  );
}
