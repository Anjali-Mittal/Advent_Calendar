import { useNotes, useFound, Note, Hint, Finale } from './common';

const PAL = [['#e58aa0', '#fbd5dc'], ['#e8b04a', '#fbe7b0'], ['#9b7fd1', '#e2d6f7'], ['#e0644f', '#f9cfc6'], ['#6fa8c8', '#d3e8f3'], ['#e58aa0', '#fff'], ['#e8b04a', '#fff3cf'], ['#9b7fd1', '#fff']];
const AT = [[22, 24, -12], [64, 20, 10], [40, 48, 6], [78, 52, -8], [18, 68, 14], [56, 78, -6], [84, 82, 12], [34, 88, -14]];

function Flower({ c, k }) {
  const n = 5 + (k % 3);
  return (
    <svg viewBox="-30 -50 60 100" className="pf-svg" aria-hidden="true">
      <path d="M0 0 Q-4 25 0 48" stroke="#4f7a4a" strokeWidth="2.4" fill="none" />
      <path d="M0 26 Q-14 14 -18 22 Q-8 30 0 26Z" fill="#6c9a63" />
      {Array.from({ length: n }, (_, p) => <ellipse key={p} cx="0" cy="-13" rx="6.5" ry="13" fill={c[0]} transform={`rotate(${(360 / n) * p})`} opacity=".92" />)}
      <circle r="5.5" fill={c[1]} stroke="#c29a56" strokeWidth="1" />
    </svg>
  );
}

export function PressedFlowers({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, sel, tap } = useFound();
  return (
    <div className="sc-wrap">
      <div className="sc-frame pf-page">
        <div className="pf-title">pressed for you</div>
        {AT.slice(0, n).map((p, i) => (
          <button key={i} type="button" aria-label={`Flower ${i + 1}`} className={`pf-flower ${found.includes(i) ? 'is-seen' : ''} ${sel === i ? 'is-sel' : ''}`}
            style={{ left: `${p[0]}%`, top: `${p[1]}%`, '--r': `${p[2]}deg` }} onClick={() => tap(i)}>
            <Flower c={PAL[i]} k={i} /><span className="pf-tape" />
          </button>
        ))}
      </div>
      {sel === null ? <Hint>tap a flower</Hint> : <Note k={sel} head={`flower ${sel + 1} of ${n}`} text={notes[sel]} />}
      <Finale show={found.length >= n} sign={sign}>a whole garden, kept forever ♥</Finale>
    </div>
  );
}
