import { useRef, useState } from 'react';

// Guided craft game: she hands him a little book and he makes the pages with her.
// Drag the clipping, drag his photo into its frame, drag stickers on, then play her voice note.
const INK = '#2b2118';
const G = (id, a, b) => <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>;
const hl = <path d="M10 14c4-6 10-6 14-3" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55" />;
const star = (id, a, b) => <svg viewBox="0 0 48 48"><defs>{G(id, a, b)}</defs><path d="M24 3l6 14 15 1.4-11.4 10 3.6 15L24 35.6 10.8 43.4l3.6-15L3 18.4 18 17z" fill={`url(#${id})`} strokeLinejoin="round" /><path d="M24 9l4 10M14 20l9 1" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".5" /></svg>;
const STICKERS = {
  starY: star('sy', '#ffe27a', '#f0a830'), starP: star('sp', '#e1a9ca', '#b4709a'), starB: star('sb', '#a9c6f0', '#6f95d0'), starG: star('sg', '#f4efb8', '#cfc680'),
  rainbow: <svg viewBox="0 0 90 56"><g fill="none" strokeWidth="7" strokeLinecap="round"><path d="M10 50a35 35 0 0170 0" stroke="#e8767a" /><path d="M20 50a25 25 0 0150 0" stroke="#f3c75f" /><path d="M30 50a15 15 0 0130 0" stroke="#7fc4a0" /></g><g fill="#f2f8fb" stroke="#b9d3df" strokeWidth="2"><circle cx="12" cy="48" r="9" /><circle cx="78" cy="48" r="9" /></g></svg>,
  candle: <svg viewBox="0 0 24 70"><defs>{G('cn', '#f8a6c2', '#e0709a')}</defs><path d="M12 2c4 6 4 9 0 12-4-3-4-6 0-12z" fill="#ffcf5a" /><rect x="6" y="15" width="12" height="52" rx="4" fill="url(#cn)" /><path d="M6 28l12 8M6 42l12 8M6 56l12 8" stroke="#fff" strokeWidth="4" opacity=".75" /></svg>,
  hat: <svg viewBox="0 0 80 90"><defs>{G('ht', '#b3c8ee', '#7f9bd0')}</defs><path d="M40 4l32 76H8z" fill="url(#ht)" /><path d="M16 62l54 -16M26 80l45 -39M32 30l36 30" stroke="#fff" strokeWidth="6" opacity=".7" /><circle cx="40" cy="6" r="6" fill="#f4eee0" stroke="#bbb" /><rect x="6" y="78" width="68" height="8" rx="4" fill="#d6dcea" /></svg>,
  sealR: <svg viewBox="0 0 64 64"><defs><radialGradient id="wr" cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#d4506a" /><stop offset=".6" stopColor="#a8283f" /><stop offset="1" stopColor="#6d1424" /></radialGradient></defs><path d="M32 3l7 5 9-2 3 8 8 4-3 9 5 8-7 5-1 9-9 1-6 7-7-7-9-1-1-9-7-5 5-8-3-9 8-4 3-8 9 2z" fill="url(#wr)" /><circle cx="32" cy="32" r="17" fill="none" stroke="#e07890" strokeWidth="2" opacity=".6" /><path d="M32 42c-11-8-12-16-5-18 3-1 5 1 5 3 0-2 2-4 5-3 7 2 6 10-5 18z" fill="#c4506a" stroke="#6d1424" strokeWidth="1" /><ellipse cx="22" cy="15" rx="9" ry="4" fill="#fff" opacity=".25" /></svg>,
  sealB: <svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#f3eef0" stroke="#d3c8cd" /><path d="M30 30c-10-12-20-4-14 6 3 5 11 5 14-6zM30 30c10-12 20-4 14 6-3 5-11 5-14-6z" fill="#f0a6c2" /><path d="M30 24v16" stroke="#8a5a70" strokeWidth="2" /><ellipse cx="22" cy="14" rx="9" ry="3.5" fill="#fff" opacity=".7" /></svg>,
  heart: <svg viewBox="0 0 48 44"><defs>{G('hr', '#f0708a', '#c82e50')}</defs><path d="M24 42C6 28 2 16 8 9c5-5 13-3 16 4 3-7 11-9 16-4 6 7 2 19-16 33z" fill="url(#hr)" /><path d="M10 12c3-4 8-3 10 1" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".6" /></svg>,
  balloon: <svg viewBox="0 0 40 70"><defs><radialGradient id="bl" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#f59a9c" /><stop offset="1" stopColor="#c9444c" /></radialGradient></defs><ellipse cx="20" cy="22" rx="16" ry="20" fill="url(#bl)" /><path d="M20 42l-4 6h8z" fill="#c9444c" /><path d="M20 48c-6 8 6 12 0 20" fill="none" stroke="#6b5a4a" strokeWidth="1.5" /><ellipse cx="13" cy="14" rx="4" ry="7" fill="#fff" opacity=".45" /></svg>,
  cake: <svg viewBox="0 0 70 70"><path d="M35 8c4 5 4 8 0 11-4-3-4-6 0-11z" fill="#ffcf5a" /><rect x="33" y="18" width="4" height="12" fill="#f08fb4" /><rect x="10" y="30" width="50" height="14" rx="5" fill="#f6e7c6" /><path d="M10 36c8 8 14-4 25 2s17-4 25 0" fill="#f08fb4" opacity=".9" /><rect x="6" y="44" width="58" height="16" rx="6" fill="#8b5a8c" /><circle cx="22" cy="52" r="2" fill="#fff" /><circle cx="35" cy="52" r="2" fill="#fff" /><circle cx="48" cy="52" r="2" fill="#fff" /><rect x="10" y="46" width="50" height="3" rx="1.5" fill="#fff" opacity=".25" /></svg>,
  gift: <svg viewBox="0 0 60 60"><rect x="8" y="24" width="44" height="32" rx="3" fill="#7d8fe0" /><rect x="5" y="16" width="50" height="12" rx="3" fill="#93a6f2" /><rect x="26" y="16" width="8" height="40" fill="#ffd66b" /><path d="M30 16c-10-14-18-2-8 0zM30 16c10-14 18-2 8 0z" fill="#ffd66b" /><rect x="8" y="26" width="44" height="3" fill="#fff" opacity=".3" /></svg>,
  moon: <svg viewBox="0 0 50 50"><defs>{G('mn', '#fbe99a', '#e3bb4a')}</defs><path d="M34 4a22 22 0 1012 30A18 18 0 0134 4z" fill="url(#mn)" /></svg>,
};
const TRAY = ['starY', 'heart', 'rainbow', 'cake', 'gift', 'balloon', 'candle', 'moon', 'starP', 'starB'];
const RANSOM = [['#2b2118', '#fbeed8', 'Playfair Display'], ['#b8334a', '#fff3d6', 'Abril Fatface'], ['#fff', '#7a4a8a', 'DM Sans'], ['#2b2118', '#f6d3d9', 'Fraunces'], ['#fff', '#d46a7e', 'Playfair Display'], ['#6b2a3a', '#ffe7ad', 'Abril Fatface']];
const ransom = (str, off) => str.split('').map((ch, i) => { const [c, bg, f] = RANSOM[(i + off) % RANSOM.length]; return <span key={i} style={{ color: c, background: bg, fontFamily: `'${f}',serif`, transform: `rotate(${((i * 37 + off * 11) % 9) - 4}deg) translateY(${((i * 13) % 5) - 2}px)` }}>{i % 3 === 1 ? ch.toUpperCase() : ch}</span>; });

// a thing you pick up from the tray and drop on the page
function Pick({ children, onDrop, className = '' }) {
  const el = useRef(null), st = useRef(null);
  const [d, setD] = useState({ x: 0, y: 0, on: false });
  const down = (e) => { st.current = { sx: e.clientX, sy: e.clientY }; el.current.setPointerCapture(e.pointerId); setD({ x: 0, y: 0, on: true }); e.stopPropagation(); };
  const move = (e) => { if (st.current) setD({ x: e.clientX - st.current.sx, y: e.clientY - st.current.sy, on: true }); };
  const up = (e) => { if (!st.current) return; st.current = null; onDrop?.(e.clientX, e.clientY); setD({ x: 0, y: 0, on: false }); };
  return <div ref={el} className={`bk-pick ${className}${d.on ? ' on' : ''}`} style={{ transform: `translate(${d.x}px,${d.y}px) scale(${d.on ? 1.25 : 1})` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{children}</div>;
}
// a sticker already on a page can still be moved
function Placed({ x, y, w, r, k }) {
  const el = useRef(null), st = useRef(null); const [pos, setPos] = useState({ x, y });
  const down = (e) => { const p = el.current.parentElement.getBoundingClientRect(); st.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, pw: p.width, ph: p.height }; el.current.setPointerCapture(e.pointerId); e.stopPropagation(); };
  const move = (e) => { const s = st.current; if (s) setPos({ x: s.ox + ((e.clientX - s.sx) / s.pw) * 100, y: s.oy + ((e.clientY - s.sy) / s.ph) * 100 }); };
  return <div ref={el} className="bk-st pop" style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: w, '--r': `${r}deg` }} onPointerDown={down} onPointerMove={move} onPointerUp={() => { st.current = null; }}>{STICKERS[k]}</div>;
}
const Tape = ({ x, y, r, w = 80 }) => <i className="bk-tape" style={{ left: `${x}%`, top: `${y}%`, width: w, '--r': `${r}deg` }} />;
const hit = (ref, x, y, pad = 24) => { const r = ref.current?.getBoundingClientRect(); return !!r && x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad; };

function News({ L, age }) {
  return (
    <div className="news-flat">
      <div className="nw">
        <div className="sb-the">{L.sbThe}</div>
        <h1 className="sb-mast">{L.sbMast}</h1>
        <div className="sb-tag">{L.sbTag}</div>
        <div className="sb-rule"><span>VOL {age}</span><span>{L.sbEd}</span><span>{L.sbDate}</span></div>
        <h2 className="sb-big">{L.sbHead}</h2>
        <div className="sb-cols">
          <div className="sb-left">
            <p className="sb-quote">{L.sbQuote}</p>
            <svg className="sb-art" viewBox="0 0 200 190" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="194" height="184" /><path d="M10 18l180 18" /><g fill="#d3b878"><path d="M24 20l16 30 14-27zM62 24l14 28 14-26zM100 28l14 26 14-25zM140 32l12 24 14-22z" /></g>
              <g><path d="M30 190V150M170 190V150" /><ellipse cx="30" cy="140" rx="9" ry="13" /><ellipse cx="170" cy="136" rx="9" ry="13" /><path d="M30 153v10M170 149v10" /></g>
              <path d="M52 168v-24c0-8 96-8 96 0v24c0 8-96 8-96 0z" fill="#e6d1a4" /><path d="M52 150c24 8 72 8 96 0" /><path d="M100 138v-18" /><path d="M100 104c4 6 4 8 0 11-4-3-4-5 0-11z" fill="#d9a441" />
              <circle cx="100" cy="76" r="15" fill="#e6d1a4" /><path d="M84 66c4-14 28-14 32 0" fill={INK} /><path d="M72 120c2-22 12-30 28-30s26 8 28 30" /><path d="M94 80h3M104 80h3M96 86q4 3 8 0" strokeWidth="1.6" />
            </svg>
          </div>
          <div className="sb-right">
            <div className="sb-num"><b>{age}</b></div>
            <div className="sb-cap">{L.sbNumCap}</div>
            <div className="sb-break"><span>{L.sbBreak}</span></div>
            <p className="sb-body">{L.sbBody}</p>
            <div className="sb-foot">{L.sbFoot}</div>
          </div>
        </div>
        <div className="sb-box"><span className="sb-env">✉</span><p>{L.sbBox}</p></div>
      </div>
    </div>
  );
}

export function BdayBook({ L, age, gift, audio, onNext }) {
  const photos = [gift.image, ...(gift.images || [])].filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 2);
  const [step, setStep] = useState(0); // 0 cover, 1 clipping, 2 photos, 3 stickers, 4 voice
  const [newsOn, setNewsOn] = useState(false); const [ph, setPh] = useState([]); const [placed, setPlaced] = useState([]);
  const [say, setSay] = useState(L.bkSay0); const idn = useRef(0);
  const newsSlot = useRef(null), pageB = useRef(null), slot0 = useRef(null), slot1 = useRef(null);
  const page = step <= 1 ? 0 : step <= 3 ? 1 : 2;
  const titles = [L.bkT0, L.bkT1, L.bkT2, L.bkT3, L.bkT4], hints = [L.bkH0, L.bkH1, L.bkH2, L.bkH3, L.bkH4];
  const cheer = (to, next) => { setSay(L.bkYay); setTimeout(() => { setStep(to); setSay(next); }, 1100); };
  const dropNews = (x, y) => { if (!newsOn && hit(newsSlot, x, y, 40)) { setNewsOn(true); cheer(photos.length ? 2 : 3, photos.length ? L.bkSay2 : L.bkSay3); } };
  const dropPhoto = (i) => (x, y) => { const ok = hit(i === 0 ? slot0 : slot1, x, y, 40) || (i === 1 && !ph.includes(0) ? false : false); if (!ok || ph.includes(i)) return; const n = [...ph, i]; setPh(n); if (n.length >= photos.length) cheer(3, L.bkSay3); else setSay(L.bkYay); };
  const dropSticker = (k) => (x, y) => { const r = pageB.current?.getBoundingClientRect(); if (!r || !(x > r.left && x < r.right && y > r.top && y < r.bottom)) return; const px = ((x - r.left) / r.width) * 100 - 9, py = ((y - r.top) / r.height) * 100 - 7; const n = [...placed, { id: ++idn.current, k, x: px, y: py, r: Math.random() * 30 - 15 }]; setPlaced(n); if (n.length === 3 && step === 3) cheer(4, L.bkSay4); };
  const cls = (i) => (i === page ? 'on' : i < page ? 'past' : 'next');
  return (
    <div className="bk">
      <div className="bd-top"><h2>{titles[step]}</h2><p>{hints[step]}</p></div>
      <div className="bk-say" key={say}>{say}</div>
      <div className={`bk-book${step > 0 ? ' open' : ''}`}>
        <div className="bk-shadow" />
        <div className="bk-pages">
          <section className={`bk-page ${cls(0)}`}>
            <div ref={newsSlot} className={`bk-slot news${newsOn ? ' done' : ''}`}>
              {newsOn ? <><News L={L} age={age} /><Tape x={6} y={-1} r={-30} /><Tape x={80} y={-1} r={30} /></> : <span>{L.bkSlot1}</span>}
            </div>
            {newsOn && <Placed k="starY" x={78} y={86} w="15%" r={12} />}
          </section>
          <section className={`bk-page ${cls(1)}`} ref={pageB}>
            <div className="bk-ransom top">{ransom(L.sbHappy || 'happy', 0)}</div>
            {photos[0] && (
              <div ref={slot0} className={`bk-frame f0${ph.includes(0) ? ' done' : ''}`}>
                {ph.includes(0) ? <><img src={photos[0]} alt="" draggable="false" /><Tape x={34} y={-5} r={-4} w={70} /></> : <span>♥</span>}
              </div>
            )}
            {photos[1] && (
              <div ref={slot1} className={`bk-frame f1${ph.includes(1) ? ' done' : ''}`}>
                {ph.includes(1) ? <><img src={photos[1]} alt="" draggable="false" /><Tape x={34} y={-6} r={5} w={60} /></> : <span>♥</span>}
              </div>
            )}
            {!photos.length && <div className="bk-note">{L.sbSticky}</div>}
            <div className="bk-hat">{STICKERS.hat}</div>
            <div className="bk-ransom bot">{ransom(L.sbBirthday || 'birthday', 3)}</div>
            {placed.map((s) => <Placed key={s.id} k={s.k} x={s.x} y={s.y} w="18%" r={s.r} />)}
          </section>
          <section className={`bk-page ${cls(2)}`}>
            <div className="bk-card">
              <div className="bk-ch">{L.voice}</div>
              <div className="bk-cp">{audio || <p className="bk-cn">{gift.title}</p>}</div>
              <div className="bk-cs">{gift.title}{gift.sign ? <small> — {gift.sign}</small> : null}</div>
            </div>
            <div className="bk-big">{STICKERS.heart}</div>
          </section>
        </div>
        <button type="button" className="bk-cover" onClick={() => { if (step === 0) { setStep(1); setSay(L.bkSay1); } }} aria-label="Open the book">
          <span className="bk-gold">{L.sbCoverTop}</span><b>{L.sbCover}</b><span className="bk-gold">{L.sbCoverSub}</span>
          <i className="bk-clasp">{STICKERS.heart}</i><i className="bk-rib" />
        </button>
      </div>
      <div className="bk-tray">
        {step === 1 && !newsOn && <Pick onDrop={dropNews}><div className="bk-clip"><b>{L.sbMast}</b><small>{L.sbHead}</small></div></Pick>}
        {step === 2 && photos.map((src, i) => !ph.includes(i) && <Pick key={i} onDrop={dropPhoto(i)}><div className="bk-thumb"><img src={src} alt="" draggable="false" /></div></Pick>)}
        {step === 3 && TRAY.map((k) => <Pick key={k} onDrop={dropSticker(k)}><div className="bk-tt">{STICKERS[k]}</div></Pick>)}
        {step === 4 && <button type="button" className="bd-btn" onClick={onNext}>{L.next}</button>}
        {step === 0 && <span className="bk-tap">{L.sbTap}</span>}
      </div>
    </div>
  );
}
