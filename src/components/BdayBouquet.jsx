import { useRef, useState } from 'react';

// Photo bouquets wrapped in paper. Tap to unwrap, swipe through three, then a card.
const PICS = [
  { src: '/bq/rh.jpg', key: 'bq1', ratio: '16 / 9' },
  { src: '/bq/pe.jpg', key: 'bq2', ratio: '3 / 4' },
  { src: '/bq/hy.jpg', key: 'bq3', ratio: '3 / 4' },
];

export function BdayBouquet({ L, gift, audio, onNext }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [seen, setSeen] = useState([0]);
  const sx = useRef(null);
  const go = (n) => { const k = (n + PICS.length) % PICS.length; setI(k); setSeen((s) => (s.includes(k) ? s : [...s, k])); };
  const all = seen.length >= PICS.length;
  const p = PICS[i];
  return (
    <div className="bq" onPointerDown={(e) => { sx.current = e.clientX; }} onPointerUp={(e) => { if (open && sx.current != null && Math.abs(e.clientX - sx.current) > 50) go(i + (e.clientX < sx.current ? 1 : -1)); sx.current = null; }}>
      <div className="bq-top">
        {open ? <h2 className="bq-type" key={i}>{L[p.key]}</h2> : <><h2>{L.bqT1}</h2><p>{L.bqH1}</p></>}
      </div>
      <div className={`bq-frame${open ? ' open' : ''}${open && all ? ' up' : ''}`} style={{ aspectRatio: p.ratio }} onClick={() => !open && setOpen(true)}>
        {PICS.map((q, n) => <img key={q.src} src={q.src} alt="" className={n === i ? 'on' : ''} draggable={false} />)}
        <div className="bq-wrap"><i /><i /><i /><i /><span className="bq-knot">{L.bqTap}</span></div>
      </div>
      {open && (
        <div className="bq-dots">{PICS.map((q, n) => <button key={q.src} type="button" aria-label={`Bouquet ${n + 1}`} className={n === i ? 'on' : ''} onClick={() => go(n)} />)}</div>
      )}
      {open && all && (
        <div className="bq-card">
          <p>{L.bqCard}</p>
          {audio}
          {gift.sign && <b>— {gift.sign}</b>}
          <button type="button" className="bd-btn" onClick={onNext}>{L.next}</button>
        </div>
      )}
      {open && !all && <p className="bq-swipe">{L.bqSwipe}</p>}
    </div>
  );
}
