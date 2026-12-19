import { useEffect, useMemo, useState } from 'react';
import { sfx } from '../../lib/sfx';
import { useNotes } from './common';

// A brass-and-glass time capsule for December 2027. Her wishes come from the notes,
// his are written here. Sealed until the 24th of December next year.
const OPEN = new Date(2027, 11, 24).getTime();
const TAG = 'cap27';
const MAX = 7;
const RIB = ['#d9344c', '#2f7d5b', '#ffd34e', '#4a9fd8'];

function Scroll({ i, x, y, rot, hers }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}><g className="tc-roll" style={{ animationDelay: `${i * 0.35}s` }}>
      <rect x="-34" y="-9" width="68" height="18" rx="9" fill="url(#tcpaper)" stroke="#9c7a45" strokeWidth="1.6" />
      <ellipse cx="-34" cy="0" rx="5" ry="9" fill="#ecd59a" stroke="#9c7a45" strokeWidth="1.6" />
      <ellipse cx="34" cy="0" rx="5" ry="9" fill="#f6e7c1" stroke="#9c7a45" strokeWidth="1.6" />
      <rect x="-4" y="-10" width="8" height="20" fill={hers ? '#ffd34e' : RIB[i % 4]} stroke="rgba(0,0,0,.25)" strokeWidth="1" />
    </g></g>
  );
}

function Tile({ v, l }) {
  return <div className="tc-tile"><b>{String(v).padStart(2, '0')}</b><small>{l}</small></div>;
}

export function TimeCapsule({ text, sign, onDrop, capNotes = [] }) {
  const hers = useNotes(text);
  const saved = useMemo(() => capNotes.filter((r) => r.reaction === TAG).map((r) => r.message), [capNotes]);
  const sealedSaved = capNotes.some((r) => r.reaction === `${TAG}:sealed`);
  const [local, setLocal] = useState([]);
  const [sealedNow, setSealedNow] = useState(false);
  const [val, setVal] = useState('');
  const [fly, setFly] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const mine = [...saved, ...local.filter((w) => !saved.includes(w))];
  const sealed = sealedSaved || sealedNow;
  const open = now >= OPEN;
  const ms = Math.max(0, OPEN - now);
  const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  const items = [...hers.map((_, i) => ({ hers: true, i })), ...mine.map((_, i) => ({ hers: false, i }))].slice(0, 12);

  const add = () => {
    const w = val.trim(); if (!w || mine.length >= MAX) return;
    sfx.pop?.(); sfx.chime?.(); setLocal((l) => [...l, w]); setVal(''); setFly((f) => f + 1);
    onDrop?.(w, TAG);
  };
  const seal = () => { sfx.thud?.(); setTimeout(() => sfx.jingle?.(), 250); setSealedNow(true); onDrop?.('sealed', `${TAG}:sealed`); };

  return (
    <div className="tc">
      <div className="tc-sky" aria-hidden="true">
        <i className="tc-aur a" /><i className="tc-aur b" />
        {[...Array(26)].map((_, i) => <b key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 60}%`, animationDelay: `${(i % 7) * 0.5}s`, '--s': `${1 + (i % 3)}px` }} />)}
        {[...Array(16)].map((_, i) => <u key={i} style={{ left: `${(i * 61) % 100}%`, animationDelay: `${(i * 0.7) % 9}s`, animationDuration: `${7 + (i % 5)}s` }} />)}
        <span className="tc-ground" />
      </div>
      <div className="tc-wrap">
        <div className="tc-head">
          <span>{open ? 'Time to open' : sealed ? 'Safely sealed' : 'For next December'}</span>
          <h2>{open ? 'Our 2027 wishes' : 'Our 2027 capsule'}</h2>
        </div>

        <div className={`tc-stage${sealed ? ' sealed' : ''}`}>
          <i className="tc-halo" />
          <svg viewBox="0 0 220 400" className="tc-svg" aria-hidden="true">
            <defs>
              <linearGradient id="tcglass" x1="0" x2="1"><stop offset="0" stopColor="#cfe6ff" stopOpacity=".5" /><stop offset=".35" stopColor="#fff" stopOpacity=".12" /><stop offset=".7" stopColor="#a8c9ff" stopOpacity=".14" /><stop offset="1" stopColor="#cfe6ff" stopOpacity=".5" /></linearGradient>
              <linearGradient id="tcbrass" x1="0" x2="1"><stop offset="0" stopColor="#8e5f22" /><stop offset=".3" stopColor="#f1cf84" /><stop offset=".55" stopColor="#c98b34" /><stop offset="1" stopColor="#6e4616" /></linearGradient>
              <linearGradient id="tcpaper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3d4" /><stop offset="1" stopColor="#e8cf98" /></linearGradient>
              <radialGradient id="tcin" cx=".5" cy=".6" r=".6"><stop offset="0" stopColor="#ffd98a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
            </defs>
            <ellipse cx="110" cy="386" rx="86" ry="11" fill="#000" opacity=".4" />
            <path d="M40 384 L52 356 H168 L180 384Z" fill="url(#tcbrass)" stroke="#5a3a10" strokeWidth="3" />
            <rect x="58" y="76" width="104" height="282" rx="10" fill="#0d1230" opacity=".5" />
            <rect x="58" y="76" width="104" height="282" rx="10" fill="url(#tcin)" />
            {items.map((it, k) => <Scroll key={k} i={k} hers={it.hers} x={110 + ((k % 2) ? 6 : -6)} y={336 - k * 21} rot={((k * 53) % 17) - 8} />)}
            <rect x="58" y="76" width="104" height="282" rx="10" fill="url(#tcglass)" stroke="#e8f1ff" strokeOpacity=".55" strokeWidth="2" />
            <rect x="68" y="88" width="9" height="250" rx="4.5" fill="#fff" opacity=".35" />
            <g>
              <path d="M44 360 H176 V344 Q176 338 170 338 H50 Q44 338 44 344Z" fill="url(#tcbrass)" stroke="#5a3a10" strokeWidth="3" />
              {[56, 110, 164].map((x) => <circle key={x} cx={x} cy="349" r="3.5" fill="#fff0c0" stroke="#5a3a10" strokeWidth="1.5" />)}
            </g>
            <g className="tc-lid">
              <path d="M44 74 H176 V84 Q176 90 170 90 H50 Q44 90 44 84Z" fill="url(#tcbrass)" stroke="#5a3a10" strokeWidth="3" />
              <path d="M58 74 Q58 22 110 22 Q162 22 162 74Z" fill="url(#tcbrass)" stroke="#5a3a10" strokeWidth="3" />
              <path d="M70 70 Q72 38 100 32" fill="none" stroke="#fff6d8" strokeWidth="5" strokeLinecap="round" opacity=".55" />
              <circle cx="110" cy="16" r="8" fill="url(#tcbrass)" stroke="#5a3a10" strokeWidth="3" />
              {[56, 110, 164].map((x) => <circle key={x} cx={x} cy="82" r="3.5" fill="#fff0c0" stroke="#5a3a10" strokeWidth="1.5" />)}
            </g>
            <g transform="translate(110 207)">
              <rect x="-48" y="-18" width="96" height="36" rx="5" fill="url(#tcbrass)" stroke="#5a3a10" strokeWidth="2.5" />
              <text y="-2" textAnchor="middle" className="tc-plate">OPEN</text><text y="12" textAnchor="middle" className="tc-plate s">24 · 12 · 2027</text>
            </g>
          </svg>
          {fly > 0 && <span className="tc-fly" key={fly} />}
          {sealed && <span className="tc-wax" aria-hidden="true"><b>♥</b></span>}
          {[...Array(10)].map((_, i) => <em key={i} className="tc-spark" style={{ left: `${30 + (i * 17) % 40}%`, top: `${20 + (i * 29) % 55}%`, animationDelay: `${i * 0.4}s` }} />)}
        </div>

        {!sealed && (
          <div className="tc-form">
            <p className="tc-lead">{hers.length ? `${hers.length} of my wishes are already inside.` : 'The capsule is empty.'} Add yours.</p>
            {mine.length < MAX ? (
              <div className="tc-paper">
                <span className="tc-quill" aria-hidden="true">✒</span>
                <input value={val} maxLength={140} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="A wish for us in 2027…" aria-label="Your wish" />
                <button type="button" onClick={add} disabled={!val.trim()}>Roll it up</button>
              </div>
            ) : <p className="tc-lead">That is the most it can hold.</p>}
            <ul className="tc-list">{mine.map((w, i) => <li key={i}><b>{i + 1}</b>{w}</li>)}</ul>
            <small className="tc-count">{mine.length} / {MAX} wishes</small>
            {mine.length > 0 && <button type="button" className="tc-seal" onClick={seal}><span>Seal it</span></button>}
          </div>
        )}

        {sealed && !open && (
          <div className="tc-done">
            <p>Sealed with love. Opens on <b>24 December 2027</b>.</p>
            <div className="tc-tiles"><Tile v={d} l="days" /><Tile v={h} l="hours" /><Tile v={m} l="min" /><Tile v={s} l="sec" /></div>
            <small>{mine.length} of yours · {hers.length} of mine</small>
            {sign && <em>— {sign}</em>}
          </div>
        )}
        {sealed && open && (
          <div className="tc-open">
            <div className="tc-card"><h3>From me</h3><ul>{hers.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
            <div className="tc-card"><h3>From you</h3><ul>{mine.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
          </div>
        )}
      </div>
    </div>
  );
}
