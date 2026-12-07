import { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../lib/sound';

const objs = items => (Array.isArray(items) ? items.filter(i => i && typeof i === 'object') : []);
const strs = items => (Array.isArray(items) ? items.filter(i => typeof i === 'string' && i.trim()) : []);

/* ---------- Scratch-off ---------- */
export function ScratchCard({ text = '', image = '' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const state = useRef({ drawing: false, last: null, moves: 0, w: 0, h: 0, dpr: 1 });
  const [done, setDone] = useState(false);

  const paintFoil = () => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    const st = state.current;
    st.w = w; st.h = h; st.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#e6c982');
    g.addColorStop(0.35, '#c9a45a');
    g.addColorStop(0.62, '#f0dba0');
    g.addColorStop(1, '#b58a48');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1100; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.28})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
    }
    ctx.fillStyle = '#7a5a1e';
    ctx.font = "700 30px 'Caveat', cursive";
    ctx.textAlign = 'center';
    ctx.fillText('scratch me ♥', w / 2, h / 2 + 10);
  };

  useEffect(() => {
    const t = setTimeout(paintFoil, 60);
    return () => clearTimeout(t);
  }, [image]);

  const pos = e => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const check = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let clear = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 64) {
      total++;
      if (data[i] < 16) clear++;
    }
    if (total && clear / total > 0.5) {
      setDone(true);
      soundEngine.playTone?.(660, 0.2);
    }
  };

  const scratch = e => {
    const st = state.current;
    if (!st.drawing || done) return;
    const ctx = canvasRef.current.getContext('2d');
    const p = pos(e);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 38;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(st.last.x, st.last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    st.last = p;
    st.moves += 1;
    if (st.moves % 8 === 0) check();
  };

  return (
    <div className={`scratch-wrap ${done ? 'is-done' : ''}`} ref={wrapRef}>
      <div className="scratch-under">
        {image && <img src={image} alt="" />}
        {text && <p className="scratch-text">{text}</p>}
      </div>
      <canvas
        ref={canvasRef}
        className="scratch-canvas"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          state.current.drawing = true;
          state.current.last = pos(e);
          scratch(e);
        }}
        onPointerMove={scratch}
        onPointerUp={() => { state.current.drawing = false; check(); }}
        onPointerCancel={() => { state.current.drawing = false; }}
      />
      {!done && (
        <button type="button" className="scratch-skip" onClick={() => setDone(true)}>
          or just reveal it
        </button>
      )}
    </div>
  );
}

/* ---------- Open when envelopes ---------- */
export function OpenWhen({ items = [] }) {
  const list = objs(items).filter(i => i.label || i.text);
  const [open, setOpen] = useState(-1);
  return (
    <div className="ow-list">
      {list.map((it, i) => (
        <div key={i} className={`ow-item ${open === i ? 'is-open' : ''}`}>
          <button
            type="button"
            className="ow-env"
            aria-expanded={open === i}
            onClick={() => setOpen(o => (o === i ? -1 : i))}
          >
            <span className="ow-flap" aria-hidden="true" />
            <span className="ow-seal" aria-hidden="true">♥</span>
            <span className="ow-label">{it.label || 'Open when…'}</span>
          </button>
          <div className="ow-letter-wrap">
            <div className="ow-letter-clip">
              <div className="ow-letter">{it.text}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Reasons jar ---------- */
const shuffle = n => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function ReasonsJar({ items = [] }) {
  const reasons = useMemo(() => strs(items), [items]);
  const [queue, setQueue] = useState(() => shuffle(reasons.length));
  const [current, setCurrent] = useState(-1);
  const [shown, setShown] = useState(0);
  const [pop, setPop] = useState(0);

  if (!reasons.length) return null;
  const finished = shown >= reasons.length;

  const pick = () => {
    if (finished) {
      setQueue(shuffle(reasons.length));
      setCurrent(-1);
      setShown(0);
      return;
    }
    const [next, ...rest] = queue;
    setQueue(rest);
    setCurrent(next);
    setShown(s => s + 1);
    setPop(p => p + 1);
  };

  return (
    <div className="jar-wrap">
      <button type="button" className="jar-btn" onClick={pick} aria-label="Pick a reason from the jar">
        <svg viewBox="0 0 160 190" className="jar-svg" aria-hidden="true">
          <defs>
            <linearGradient id="jarGlass" x1="0" x2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".7" />
              <stop offset=".5" stopColor="#f4e9d6" stopOpacity=".35" />
              <stop offset="1" stopColor="#fff" stopOpacity=".6" />
            </linearGradient>
          </defs>
          <g>
            {[
              [38, 120, -18], [62, 132, 12], [88, 126, -8], [112, 134, 20], [50, 100, 24],
              [78, 106, -22], [104, 108, 10], [66, 84, 16], [92, 88, -14], [58, 148, -6], [100, 150, 8],
            ].map(([x, y, r], i) => (
              <rect
                key={i}
                x={x - 13}
                y={y - 8}
                width="26"
                height="16"
                rx="2"
                transform={`rotate(${r} ${x} ${y})`}
                fill={['#f5e8d5', '#f0d7d0', '#efe2c0'][i % 3]}
                stroke="#c9a45a"
                strokeWidth=".8"
              />
            ))}
          </g>
          <path
            d="M32 40 Q24 52 24 74 L24 160 Q24 178 44 178 L116 178 Q136 178 136 160 L136 74 Q136 52 128 40 Z"
            fill="url(#jarGlass)"
            stroke="#b99a62"
            strokeWidth="2.5"
          />
          <rect x="30" y="22" width="100" height="20" rx="6" fill="#b5222f" />
          <rect x="30" y="22" width="100" height="6" rx="3" fill="#d94452" opacity=".7" />
          <path d="M44 62 Q40 110 44 150" stroke="#fff" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" fill="none" />
        </svg>
      </button>
      <p className="jar-count">
        {current < 0 ? 'Tap the jar' : `${shown} of ${reasons.length}`}
      </p>
      {current >= 0 && (
        <div className="jar-slip" key={pop}>
          {reasons[current]}
        </div>
      )}
      <button type="button" className="jar-action" onClick={pick}>
        {current < 0 ? 'Pick a reason' : finished ? 'Start again' : 'Another one'}
      </button>
    </div>
  );
}

/* ---------- Love quiz ---------- */
export function LoveQuiz({ items = [], result = '' }) {
  const qs = objs(items).filter(q => q.q && Array.isArray(q.options) && q.options.some(Boolean));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(-1);
  const [score, setScore] = useState(0);
  const finished = i >= qs.length;

  if (!qs.length) return null;

  if (finished) {
    return (
      <div className="quiz-card quiz-result">
        <div className="quiz-score">{score} / {qs.length}</div>
        {result && <p className="quiz-result-text">{result}</p>}
        <button type="button" className="quiz-next" onClick={() => { setI(0); setPicked(-1); setScore(0); }}>
          Play again
        </button>
      </div>
    );
  }

  const q = qs[i];
  const options = q.options.filter(Boolean);
  const answered = picked >= 0;
  const answer = Number.isInteger(q.answer) ? q.answer : 0;

  return (
    <div className="quiz-card">
      <div className="quiz-step">Question {i + 1} of {qs.length}</div>
      <h3 className="quiz-q">{q.q}</h3>
      <div className="quiz-options">
        {options.map((o, idx) => {
          let cls = 'quiz-opt';
          if (answered && idx === answer) cls += ' right';
          else if (answered && idx === picked) cls += ' wrong';
          return (
            <button
              key={idx}
              type="button"
              className={cls}
              disabled={answered}
              onClick={() => {
                setPicked(idx);
                if (idx === answer) setScore(s => s + 1);
              }}
            >
              {o}
            </button>
          );
        })}
      </div>
      {answered && (
        <>
          <p className="quiz-note">{picked === answer ? 'Yes. You know me.' : 'Close. But now you know.'}</p>
          <button type="button" className="quiz-next" onClick={() => { setI(n => n + 1); setPicked(-1); }}>
            {i + 1 >= qs.length ? 'See result' : 'Next'}
          </button>
        </>
      )}
    </div>
  );
}

/* ---------- Video frame ---------- */
export function VideoFrame({ src }) {
  return (
    <div className="film-frame">
      <div className="film-holes" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <span key={i} />)}</div>
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        onPlay={() => soundEngine.duck(true)}
        onPause={() => soundEngine.duck(false)}
        onEnded={() => soundEngine.duck(false)}
      />
      <div className="film-holes" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <span key={i} />)}</div>
    </div>
  );
}
