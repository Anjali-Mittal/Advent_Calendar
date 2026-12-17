import { useMemo, useState } from 'react';
import { sfx } from '../../lib/sfx';
import { EndNotes } from './EndNotes';
import { LeaveNote } from './NoteBits';
import { useNotes } from './common';

// Admin notes become the quiz. One note = one question:
//   Where was our first date?      <- line 1: the question
//   Café                           <- line 2: the RIGHT answer (shuffled on screen)
//   The mall                       <- more lines: wrong answers
//   The park
//   note: I still remember what you ordered.   <- optional, shown after answering
// A note starting with "end:" is the closing message instead.
const SAMPLE = [
  { q: 'What do I love most about us?', opts: ['Everything', 'The way we laugh', 'The way we fight', 'The food'], any: true, note: 'Every answer is right. (Add your own questions in Admin.)' },
  { q: 'Who is more likely to fall asleep first on movie night?', opts: ['Me', 'You'], any: true, note: 'Either way, I want you next to me.' },
];

function parse(blocks) {
  const qs = [], ends = [];
  blocks.forEach((b) => {
    if (/^end:/i.test(b)) { ends.push(b.replace(/^end:\s*/i, '').trim()); return; }
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    const noteIdx = lines.findIndex((l) => /^note:/i.test(l));
    const note = noteIdx >= 0 ? lines.slice(noteIdx).join(' ').replace(/^note:\s*/i, '') : '';
    const body = noteIdx >= 0 ? lines.slice(0, noteIdx) : lines;
    if (body.length >= 3) qs.push({ q: body[0], opts: body.slice(1), note });
  });
  return { qs, ends };
}
const shuffle = (a, seed) => { const r = [...a.keys()]; let s = seed || 7; for (let i = r.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };

export function UsQuiz({ text, sign, onWish }) {
  const raw = useNotes(text, 60);
  const { qs, ends } = useMemo(() => parse(raw), [raw]);
  const list = qs.length ? qs : SAMPLE;
  const order = useMemo(() => list.map((q, i) => shuffle(q.opts, 11 + i * 5)), [list]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const done = i >= list.length;
  const q = list[Math.min(i, list.length - 1)];
  const idx = order[Math.min(i, list.length - 1)];

  const choose = (k) => {
    if (pick !== null) return;
    const right = q.any || k === 0;
    setPick(k); if (right) { setScore((s) => s + 1); sfx.chime(); } else sfx.no();
  };
  const next = () => { setPick(null); setI((v) => v + 1); sfx.pick(); };
  const again = () => { setI(0); setPick(null); setScore(0); setRound((r) => r + 1); };

  return (
    <div className="sc-wrap" key={round}>
      <div className="qz" role="group" aria-label="Quiz about us">
        <div className="qz-snow" aria-hidden="true" />
        <div className="qz-card">
          <div className="qz-balls" aria-label={`Score ${score}`}>{list.map((_, n) => <i key={n} className={n < i ? (n < score + (i - score) ? 'seen' : '') : ''} style={{ '--c': ['#d9344c', '#f2b53c', '#4a9fd8', '#59b07a', '#b58adf'][n % 5], opacity: n < i ? 1 : 0.35 }} />)}</div>
          {!done ? (
            <>
              <small className="qz-count">Question {i + 1} of {list.length}</small>
              <h2>{q.q}</h2>
              <div className="qz-opts">
                {idx.map((k) => {
                  const right = q.any || k === 0, shown = pick !== null;
                  const cls = shown ? (right ? ' right' : pick === k ? ' wrong' : ' dim') : '';
                  return <button key={k} type="button" className={`qz-opt${cls}`} onClick={() => choose(k)} disabled={shown}>{q.opts[k]}{shown && right ? ' ✓' : ''}</button>;
                })}
              </div>
              {pick !== null && (
                <div className="qz-after">
                  <p>{q.note || (q.any || pick === 0 ? 'Yes!' : `It was ${q.opts[0]}.`)}</p>
                  <button type="button" className="qz-next" onClick={next}>{i + 1 >= list.length ? 'see my score' : 'next →'}</button>
                </div>
              )}
            </>
          ) : (
            <div className="qz-end">
              <h2>{score} of {list.length}</h2>
              <p>{score === list.length ? 'You know us perfectly.' : score >= list.length / 2 ? 'You know us well.' : 'We have more memories to make.'}</p>
              <button type="button" className="qz-next" onClick={again}>play again</button>
            </div>
          )}
        </div>
      </div>
      {done && <><LeaveNote onWish={onWish} game="the quiz" /><EndNotes text={ends.join('\n---\n')} fallback="Every answer was you." sign={sign || 'me'} /></>}
    </div>
  );
}
