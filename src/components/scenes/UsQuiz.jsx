import { useMemo, useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { LeaveNote } from './NoteBits';
import { useNotes } from './common';
import { box } from './people';
import { standing } from './figures';

// Admin notes become the quiz. One note = one question:
//   Where was our first date?      <- line 1: the question
//   Café                           <- line 2: the RIGHT answer (shuffled on screen)
//   The mall                       <- more lines: wrong answers
//   note: I still remember what you ordered.   <- optional, shown after answering
// A note starting with "end:" is the closing message instead.
const TRIVIA = [
  { q: 'Which country is the Christmas tree tradition most linked to?', opts: ['Germany', 'Brazil', 'Japan', 'Egypt'], note: 'Germany. Trees came indoors there in the 1500s.' },
  { q: 'How many reindeer pull the sleigh in the classic poem, before Rudolph?', opts: ['Eight', 'Six', 'Nine', 'Twelve'], note: 'Eight. Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner and Blitzen.' },
  { q: 'What do you hang so people have to kiss under it?', opts: ['Mistletoe', 'Holly', 'Ivy', 'Tinsel'], note: 'Mistletoe. Obviously.' },
  { q: 'What is given on the first day of Christmas?', opts: ['A partridge in a pear tree', 'Two turtle doves', 'Five gold rings', 'A drummer'], note: 'One partridge, in one pear tree.' },
  { q: 'Which film has the line “You’ll shoot your eye out”?', opts: ['A Christmas Story', 'Home Alone', 'Elf', 'The Polar Express'], note: 'A Christmas Story, 1983.' },
  { q: 'Which red flower is nicknamed the Christmas flower?', opts: ['Poinsettia', 'Rose', 'Tulip', 'Daisy'], note: 'Poinsettia. It comes from Mexico.' },
  { q: 'What shape is a candy cane said to copy?', opts: ['A shepherd’s crook', 'A star', 'A bell', 'A heart'], note: 'A shepherd’s crook. Or a J for Jesus.' },
];

function parse(blocks) {
  const qs = [], ends = [];
  blocks.forEach((b) => {
    if (/^end:/i.test(b)) { ends.push(b.replace(/^end:\s*/i, '').trim()); return; }
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    const ni = lines.findIndex((l) => /^note:/i.test(l));
    const note = ni >= 0 ? lines.slice(ni).join(' ').replace(/^note:\s*/i, '') : '';
    const body = ni >= 0 ? lines.slice(0, ni) : lines;
    if (body.length >= 3) qs.push({ q: body[0], opts: body.slice(1), note });
  });
  return { qs, ends };
}
const shuffle = (n, seed) => { const r = [...Array(n).keys()]; let s = seed || 7; for (let i = r.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const COLS = ['#d9344c', '#f2b53c', '#4a9fd8', '#59b07a', '#b58adf', '#ff8fa8', '#f08a3c'];
const isLand = (w, h) => w >= 760 && w >= h * 1.1;

export function UsQuiz({ text, sign, onWish, free }) {
  const raw = useNotes(text, 60);
  const { qs, ends } = useMemo(() => parse(raw), [raw]);
  const list = qs.length ? qs : TRIVIA;
  const order = useMemo(() => list.map((q, i) => shuffle(q.opts.length, 11 + i * 5)), [list]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const S = useRef({ lit: 0, total: list.length, react: null, t: 0 });
  S.current.total = list.length; S.current.lit = score;
  const done = i >= list.length;
  const qi = Math.min(i, list.length - 1), q = list[qi], idx = order[qi];

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const land = isLand(w, h), u = Math.min(1.5, Math.min(w / 390, h / 700)) * (land ? 1.1 : 1);
    const FY = land ? h * 0.8 : h * 0.84;
    const tree = land ? { x: w * 0.86, base: FY + 6 * u, hh: h * 0.62, tw: 112 * u } : { x: w * 0.8, base: FY + 4 * u, hh: h * 0.34, tw: 66 * u };
    const fp = land ? { x: w * 0.045, w: 230 * u } : { x: -20 * u, w: 160 * u };
    const mantel = FY - 175 * u;
    const rs = rng(31);
    const orn = Array.from({ length: 12 }, () => [rs(), rs()]);
    const W = { rock: 0 };
    return {
      down() {}, move() {}, up() {},
      frame(t, dt) {
        const s = S.current; s.t = t;
        const flick = 0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3);
        // wall
        const wl = g.createLinearGradient(0, 0, 0, FY); wl.addColorStop(0, '#2a2152'); wl.addColorStop(1, '#4a2d58'); g.fillStyle = wl; g.fillRect(0, 0, w, FY);
        g.strokeStyle = 'rgba(255,220,170,.06)'; g.lineWidth = 1.4; for (let x = 0; x < w + 60; x += 56 * u) for (let y = 0; y < FY + 60; y += 56 * u) { g.beginPath(); g.moveTo(x, y + 28 * u); g.lineTo(x + 28 * u, y); g.lineTo(x + 56 * u, y + 28 * u); g.lineTo(x + 28 * u, y + 56 * u); g.closePath(); g.stroke(); }
        for (let i = 0; i < 40; i++) oval(g, (i * 97) % w, ((i * 53) % (FY * 0.5)), 1, 1, `rgba(255,255,255,${0.12 + 0.12 * Math.sin(t * 1.4 + i)})`);
        // garland across the top
        g.strokeStyle = '#2f7a52'; g.lineWidth = 8 * u; g.beginPath(); g.moveTo(0, 14 * u); g.quadraticCurveTo(w / 2, 64 * u, w, 14 * u); g.stroke();
        for (let i = 0; i < 16; i++) { const q = (i + 0.5) / 16, x = q * w, y = 14 * u + (1 - (2 * q - 1) ** 2) * 25 * u + 10 * u; glow(g, x, y, 20 * u, '255,200,120', 0.35 + 0.2 * Math.sin(t * 2 + i)); oval(g, x, y, 3.4 * u, 3.4 * u, COLS[i % 7]); }
        // wainscot + floor
        box(g, 0, FY - 64 * u, w, 64 * u, 0, '#3a2347'); g.fillStyle = 'rgba(255,230,190,.14)'; g.fillRect(0, FY - 66 * u, w, 4 * u);
        const fl = g.createLinearGradient(0, FY, 0, h); fl.addColorStop(0, '#6e4029'); fl.addColorStop(1, '#2e1810'); g.fillStyle = fl; g.fillRect(0, FY, w, h - FY);
        g.strokeStyle = 'rgba(20,8,2,.35)'; g.lineWidth = 2; for (let y = FY + 22 * u; y < h; y += 30 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        // fireplace
        box(g, fp.x, mantel, fp.w, FY - mantel, 0, '#8d7e6c'); for (let yy = mantel, r = 0; yy < FY; yy += 24 * u, r++) for (let xx = fp.x - (r % 2) * 22 * u; xx < fp.x + fp.w; xx += 44 * u) { const sx = Math.max(fp.x, xx), ex = Math.min(fp.x + fp.w, xx + 44 * u); if (ex - sx > 3) { g.strokeStyle = 'rgba(30,20,12,.45)'; g.lineWidth = 1.5; g.strokeRect(sx, yy, ex - sx, 24 * u); } }
        const bw = fp.w * 0.6, bx = fp.x + (fp.w - bw) / 2, bt = mantel + 44 * u, bb = FY - 6 * u;
        g.beginPath(); g.moveTo(bx, bb); g.lineTo(bx, bt + bw * 0.3); g.quadraticCurveTo(bx, bt, bx + bw / 2, bt); g.quadraticCurveTo(bx + bw, bt, bx + bw, bt + bw * 0.3); g.lineTo(bx + bw, bb); g.closePath(); g.fillStyle = '#120806'; g.fill();
        g.save(); g.clip(); const fcx = bx + bw / 2; glow(g, fcx, bb - 20 * u, bw * 1.1, '255,140,50', 0.6 + 0.2 * flick);
        for (let k = 0; k < 4; k++) { const sw = Math.sin(t * 6 + k * 1.9) * 3, bwid = bw * 0.3 * (1 - k * 0.2), fh = (bw * 0.72 - k * bw * 0.13) + Math.sin(t * 8 + k * 2.3) * 5; g.beginPath(); g.moveTo(fcx - bwid, bb - 8 * u); g.quadraticCurveTo(fcx - bwid * 0.9 + sw, bb - fh * 0.55, fcx + sw * 1.4, bb - fh); g.quadraticCurveTo(fcx + bwid * 0.9 + sw, bb - fh * 0.55, fcx + bwid, bb - 8 * u); g.closePath(); g.fillStyle = ['#d93a22', '#ff7a26', '#ffb23e', '#fff0a6'][k]; g.fill(); }
        g.restore();
        box(g, fp.x - 14 * u, mantel - 12 * u, fp.w + 28 * u, 18 * u, 5, '#6b3f26'); box(g, fp.x - 14 * u, mantel - 12 * u, fp.w + 28 * u, 5 * u, 3, '#a56d44');
        [0.2, 0.5, 0.8].forEach((p, k) => { const sx = fp.x + fp.w * p; g.beginPath(); g.moveTo(sx - 10 * u, mantel + 6 * u); g.lineTo(sx + 10 * u, mantel + 6 * u); g.lineTo(sx + 8 * u, mantel + 40 * u); g.quadraticCurveTo(sx + 8 * u, mantel + 52 * u, sx - 6 * u, mantel + 50 * u); g.lineTo(sx - 10 * u, mantel + 40 * u); g.closePath(); g.fillStyle = ['#c9354c', '#2f7a52', '#c9354c'][k]; g.fill(); box(g, sx - 11 * u, mantel + 4 * u, 22 * u, 8 * u, 3, '#fff3d6'); });
        g.save(); g.translate(fp.x + fp.w / 2, FY + 24 * u); g.scale(1, 0.35); glow(g, 0, 0, fp.w, '255,150,60', 0.4 + 0.1 * flick); g.restore();
        // tree
        const { x: tx, base, hh, tw } = tree;
        oval(g, tx, base, tw * 1.05, 11 * u, 'rgba(0,0,0,.35)'); box(g, tx - 6 * u, base - 30 * u, 12 * u, 32 * u, 2, '#5a3322');
        const topY = base - hh;
        for (let k = 4; k >= 0; k--) {
          const ay = topY + k * hh * 0.19, by = ay + hh * 0.36, hw = tw * (0.34 + 0.66 * (k / 4));
          g.beginPath(); g.moveTo(tx, ay); g.lineTo(tx + hw, by - 6 * u); for (let q = 0; q < 4; q++) g.quadraticCurveTo(tx + hw - (q + 0.5) * (hw / 2), by + 10 * u, tx + hw - (q + 1) * (hw / 2), by - 6 * u); g.closePath();
          const tg = g.createLinearGradient(tx - hw, 0, tx + hw, 0); tg.addColorStop(0, '#154731'); tg.addColorStop(0.5, '#2c7a50'); tg.addColorStop(1, '#123e2b'); g.fillStyle = tg; g.fill();
        }
        const star = s.lit >= s.total && s.total > 0;
        g.save(); g.translate(tx, topY - 2 * u); g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, d = (k % 2 ? 6 : 14) * u; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fillStyle = star ? '#ffe27a' : '#6b6a52'; g.fill(); if (star) glow(g, 0, 0, 50 * u, '255,226,122', 0.6 + 0.2 * Math.sin(t * 4)); g.restore();
        for (let k = 0; k < s.total; k++) {
          const [a, b] = orn[k % 12], yy = topY + hh * (0.2 + 0.68 * ((k + 0.5) / s.total)), span = tw * (0.2 + 0.7 * ((yy - topY) / hh)), xx = tx + (a * 2 - 1) * span * 0.8;
          const on = k < s.lit, age = on ? Math.min(1, (t - (s['at' + k] ?? (s['at' + k] = t))) / 0.5) : 0;
          if (!on) { s['at' + k] = undefined; oval(g, xx, yy, 5 * u, 5 * u, 'rgba(255,255,255,.18)'); continue; }
          glow(g, xx, yy, 24 * u * ease(age), '255,220,150', 0.6); oval(g, xx, yy, 6 * u * (0.6 + 0.4 * ease(age)), 6 * u * (0.6 + 0.4 * ease(age)), COLS[k % 7]); oval(g, xx - 2 * u, yy - 2 * u, 1.8 * u, 1.8 * u, 'rgba(255,255,255,.8)');
        }
        // us, by the fire
        const re = s.react, rk = re ? Math.max(0, 1 - (t - re.at) / 1.2) : 0, ux = land ? w * 0.17 : w * 0.44;
        const bob = re?.kind === 'good' ? -Math.abs(Math.sin((t - re.at) * 9)) * 22 * u * rk : 0, shake = re?.kind === 'bad' ? Math.sin((t - re.at) * 28) * 4 * u * rk : 0;
        oval(g, ux, FY + 22 * u, 120 * u, 16 * u, 'rgba(0,0,0,.3)'); oval(g, ux, FY + 18 * u, 112 * u, 12 * u, '#8f3045');
        standing(g, 'her', ux - 24 * u + shake, FY + 14 * u + bob, 0.3 * u, t, { happy: rk > 0 && re?.kind === 'good' });
        standing(g, 'him', ux + 30 * u - shake, FY + 14 * u + (re?.kind === 'good' ? bob * 0.7 : 0), 0.3 * u, t, { happy: rk > 0 && re?.kind === 'good' });
        if (re?.kind === 'good' && rk > 0) for (let k = 0; k < 7; k++) { const q = (t - re.at) / 1.2; g.save(); g.globalAlpha = 1 - q; heart(g, ux + Math.sin(k * 2.1) * 50 * u, FY - 60 * u - q * 120 * u - k * 6, (5 + (k % 3) * 2) * u, k % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        if (star) for (let k = 0; k < 14; k++) { const q = (t * 0.25 + k / 14) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, tx + Math.sin(k * 2.3 + t) * 100 * u, topY + q * hh, 6 * u, k % 2 ? '#ffe27a' : '#ff9db0'); g.restore(); }
        // snowfall
        for (let i = 0; i < 40; i++) oval(g, ((i * 83 + Math.sin(t * 0.7 + i) * 18) % w + w) % w, ((i * 61 + t * (18 + (i % 5) * 6)) % h), 1.4, 1.4, 'rgba(255,255,255,.55)');
        void dt; void W;
      },
    };
  }, [round]);

  const choose = (k) => {
    if (pick !== null) return;
    const right = k === 0;
    setPick(k);
    S.current.react = { kind: right ? 'good' : 'bad', at: S.current.t };
    if (right) { setScore((v) => v + 1); sfx.chime(); } else sfx.no();
  };
  const next = () => { setPick(null); setI((v) => v + 1); sfx.pick(); };
  const again = () => { setI(0); setPick(null); setScore(0); setRound((r) => r + 1); S.current.react = null; };

  return (
    <div className="sc-wrap" key={round}>
      <div className="sc-frame rl-frame"><canvas ref={ref} className="rl-canvas" aria-hidden="true" /></div>
      <div className="qz2" role="group" aria-label="Christmas quiz">
        <div className={`qz2-card${pick === 0 ? ' is-right' : pick !== null ? ' is-wrong' : ''}`} key={i}>
          <div className="qz2-seal" aria-hidden="true">{done ? '★' : '?'}</div>
          <svg className="qz2-holly l" viewBox="0 0 60 60" aria-hidden="true"><path d="M8 34c10-4 18-14 20-26 8 8 8 20 0 28-6 6-14 6-20-2z" fill="#2f7a52" /><path d="M30 30c8-8 18-10 28-6-2 10-10 18-22 18-4-2-6-6-6-12z" fill="#3f9b62" /><circle cx="22" cy="40" r="5" fill="#d9344c" /><circle cx="30" cy="44" r="5" fill="#c9283e" /><circle cx="26" cy="36" r="1.4" fill="#fff8" /></svg>
          <svg className="qz2-holly r" viewBox="0 0 60 60" aria-hidden="true"><path d="M8 34c10-4 18-14 20-26 8 8 8 20 0 28-6 6-14 6-20-2z" fill="#2f7a52" /><path d="M30 30c8-8 18-10 28-6-2 10-10 18-22 18-4-2-6-6-6-12z" fill="#3f9b62" /><circle cx="22" cy="40" r="5" fill="#d9344c" /><circle cx="30" cy="44" r="5" fill="#c9283e" /><circle cx="26" cy="36" r="1.4" fill="#fff8" /></svg>
          {!done ? (
            <>
              <div className="qz2-lights" aria-label={`Question ${i + 1} of ${list.length}`}>{list.map((_, n) => <i key={n} className={n < i ? 'seen' : n === i ? 'now' : ''} style={{ '--c': COLS[n % 7] }} />)}</div>
              <h2>{q.q}</h2>
              <div className="qz2-opts">
                {idx.map((k, n) => {
                  const shown = pick !== null, right = k === 0;
                  return (
                    <button key={k} type="button" className={`qz2-tag${shown ? (right ? ' right' : pick === k ? ' wrong' : ' dim') : ''}`} style={{ '--tilt': `${(n % 2 ? 0.6 : -0.6)}deg` }} onClick={() => choose(k)} disabled={shown}>
                      <b aria-hidden="true" />{q.opts[k]}{shown && right ? <em>✓</em> : null}
                    </button>
                  );
                })}
              </div>
              {pick !== null && (
                <div className="qz2-after">
                  <p>{q.note || (pick === 0 ? 'Yes!' : `It was ${q.opts[0]}.`)}</p>
                  <button type="button" className="qz2-next" onClick={next}>{i + 1 >= list.length ? 'see my score' : 'next question'}</button>
                </div>
              )}
            </>
          ) : (
            <div className="qz2-end">
              <h2>{score} of {list.length}</h2>
              <p>{score === list.length ? 'Perfect. The star is lit.' : score >= list.length / 2 ? 'Nicely done. The tree is glowing.' : 'Warm cocoa and another go?'}</p>
              <button type="button" className="qz2-next" onClick={again}>play again</button>
            </div>
          )}
        </div>
      </div>
      {done && !free && <><LeaveNote onWish={onWish} game="the quiz" /><EndNotes text={ends.join('\n---\n')} fallback="Every answer was you." sign={sign || 'me'} /></>}
    </div>
  );
}
