import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sfx';
import { useNotes } from './common';

// Old-school photo booth. Step in, four flashes, a real strip prints. Save it as a picture.
const THEMES = [['cream', '#fbf4e4', '#5a2230'], ['red', '#c9354c', '#fff3e0'], ['green', '#2f7d5b', '#fff3e0'], ['navy', '#23365e', '#ffe9b0']];
const FRAMES = 4;

export function PhotoBooth({ text, sign, image, images }) {
  const notes = useNotes(text);
  const pics = (Array.isArray(images) ? images : []).filter(Boolean);
  if (!pics.length && image) pics.push(image);
  const shots = Array.from({ length: FRAMES }, (_, i) => (pics.length ? pics[i % pics.length] : ''));
  const [phase, setPhase] = useState('door'); // door | shoot | result
  const [n, setN] = useState(0);        // current shot 0..3
  const [count, setCount] = useState(3);
  const [flash, setFlash] = useState(false);
  const [theme, setTheme] = useState(0);
  const [sel, setSel] = useState(-1);
  const [msg, setMsg] = useState('');
  const tm = useRef([]);
  const later = (f, ms) => { tm.current.push(setTimeout(f, ms)); };
  useEffect(() => () => tm.current.forEach(clearTimeout), []);

  const start = () => {
    sfx.whoosh?.(); setPhase('shoot'); setN(0);
    const run = (i) => {
      setN(i); setCount(3);
      later(() => { setCount(2); sfx.pick?.(); }, 800);
      later(() => { setCount(1); sfx.pick?.(); }, 1600);
      later(() => { setFlash(true); sfx.pop?.(); sfx.bell?.(); }, 2400);
      later(() => setFlash(false), 2650);
      later(() => { if (i < FRAMES - 1) run(i + 1); else { sfx.whoosh?.(); sfx.chime?.(); setPhase('result'); } }, 3100);
    };
    later(() => run(0), 900);
  };

  const save = async () => {
    try {
      const W = 600, B = 40, G = 26, S = W - B * 2, H = B + FRAMES * (S + G) + 120;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); const [, paper, ink] = THEMES[theme];
      g.fillStyle = paper; g.fillRect(0, 0, W, H);
      const load = (u) => new Promise((res) => { if (!u) return res(null); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = u; });
      const ims = await Promise.all(shots.map(load));
      ims.forEach((im, i) => {
        const y = B + i * (S + G);
        if (im) { const s = Math.min(im.width, im.height); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, B, y, S, S); } else { g.fillStyle = '#00000022'; g.fillRect(B, y, S, S); }
      });
      g.fillStyle = ink; g.textAlign = 'center'; g.font = "700 54px 'Caveat', cursive";
      g.fillText(sign ? `${sign} ♥ us` : 'us ♥', W / 2, H - 58); g.font = "600 28px 'DM Sans', sans-serif"; g.fillText('24 · 12 · 2026', W / 2, H - 20);
      const url = c.toDataURL('image/png');
      const a = document.createElement('a'); a.href = url; a.download = 'our-photo-strip.png'; document.body.appendChild(a); a.click(); a.remove();
      setMsg('Saved to your downloads.');
    } catch { setMsg('Could not save here. Take a screenshot of the strip instead.'); }
    later(() => setMsg(''), 3500);
  };

  const [, paper, ink] = THEMES[theme];
  return (
    <div className="pb">
      <div className="pb-stars" aria-hidden="true" />
      {phase !== 'result' && (
        <div className="pb-booth">
          <div className="pb-sign"><span>PHOTO BOOTH</span><small>4 pictures · 1 love</small>{[...Array(12)].map((_, i) => <i key={i} style={{ '--i': i }} />)}</div>
          <div className={`pb-room ${phase}`}>
            <div className="pb-inside">
              {phase === 'shoot' && (
                <>
                  <div className="pb-mon">{shots[n] ? <img key={n} src={shots[n]} alt="" /> : <span>♥</span>}</div>
                  <div className="pb-count" key={`${n}-${count}`}>{count}</div>
                  <div className="pb-dots">{Array.from({ length: FRAMES }, (_, i) => <i key={i} className={i < n || (i === n && flash) ? 'on' : ''} />)}</div>
                </>
              )}
            </div>
            <div className="pb-curtain l" /><div className="pb-curtain r" />
          </div>
          {phase === 'door' && <button type="button" className="pb-go" onClick={start}>Step inside</button>}
          <div className="pb-slot"><i /></div>
        </div>
      )}
      {phase === 'result' && (
        <div className="pb-res">
          <div className="pb-strip" style={{ background: paper, color: ink }}>
            {shots.map((s, i) => (
              <button type="button" key={i} className={`pb-frame${sel === i ? ' on' : ''}`} style={{ '--d': `${i * 0.7}s` }} onClick={() => { sfx.pick?.(); setSel(i); }}>
                {s ? <img src={s} alt="" crossOrigin="anonymous" /> : <span>♥</span>}
              </button>
            ))}
            <p className="pb-cap">{sign ? `${sign} ♥ us` : 'us ♥'}<small>24 · 12 · 2026</small></p>
          </div>
          <div className="pb-side">
            <p className="pb-note">{sel >= 0 && notes[sel] ? notes[sel] : notes.length ? 'Tap a picture.' : ''}</p>
            <div className="pb-themes">{THEMES.map(([k, p], i) => <button type="button" key={k} className={i === theme ? 'on' : ''} style={{ background: p }} onClick={() => { sfx.pick?.(); setTheme(i); }} aria-label={`${k} strip`} />)}</div>
            <button type="button" className="pb-go sm" onClick={save}>Save my strip</button>
            <button type="button" className="pb-again" onClick={() => { setPhase('door'); setSel(-1); }}>again</button>
            {msg && <small className="pb-msg">{msg}</small>}
          </div>
        </div>
      )}
      <div className={`pb-flash${flash ? ' on' : ''}`} />
    </div>
  );
}
