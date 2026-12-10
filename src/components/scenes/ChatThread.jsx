import { useEffect, useRef, useState } from 'react';
import { useNotes } from './common';

const now = new Date();
const stamp = (mins = 0) => new Date(now.getTime() + mins * 60000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

// A late-night thread: each note is typed into the box, then sent.
export function ChatThread({ text, sign, config }) {
  const notes = useNotes(text);
  const list = notes.length ? notes : ['things I never said'];
  const [sent, setSent] = useState([]);
  const [typing, setTyping] = useState('');
  const [done, setDone] = useState(false);
  const [react, setReact] = useState(false);
  const body = useRef(null);
  const skip = useRef(null);
  const name = config?.name || 'my favourite person';

  useEffect(() => {
    let dead = false; let timer = null; let i = 0; let c = 0;
    const later = (fn, ms) => { timer = setTimeout(() => { if (!dead) fn(); }, ms); };
    const send = () => {
      const msg = list[i];
      setSent((s) => [...s, msg]); setTyping(''); c = 0; i += 1; skip.current = null;
      if (i >= list.length) { later(() => setDone(true), 1600); later(() => setReact(true), 3200); return; }
      later(type, 1500);
    };
    const type = () => {
      const msg = list[i];
      skip.current = () => { clearTimeout(timer); send(); };
      const step = () => {
        c += 1; setTyping(msg.slice(0, c));
        if (c >= msg.length) { later(send, 650); return; }
        later(step, /[,.!?]/.test(msg[c - 1]) ? 260 : 30 + Math.random() * 38);
      };
      step();
    };
    later(type, 1400);
    return () => { dead = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight, behavior: 'smooth' }); }, [sent, done, react]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame ct-frame" onClick={() => skip.current?.()}>
        <div className="ct-head">
          <div className="ct-av">♥</div>
          <b>{name}</b>
          <small>{typing ? '' : done ? 'online' : 'last seen just now'}</small>
        </div>
        <div className="ct-body" ref={body}>
          <div className="ct-day">Today {stamp(-12)}</div>
          {sent.map((m, k) => (
            <div className={`ct-row ${k === sent.length - 1 ? 'is-last' : ''}`} key={k}>
              <div className="ct-bub">{m}</div>
              {k === sent.length - 1 && react && <span className="ct-react">❤️</span>}
            </div>
          ))}
          {sent.length > 0 && <div className="ct-status">{react ? `Read ${stamp(2)}` : 'Delivered'}</div>}
          {done && sign && <div className="ct-sign">— {sign}</div>}
        </div>
        <div className="ct-bar">
          <div className={`ct-input ${typing ? 'has' : ''}`}>{typing || 'Message'}{typing && <i className="ct-caret" />}</div>
          <span className={`ct-send ${typing ? 'on' : ''}`}>↑</span>
        </div>
      </div>
    </div>
  );
}
