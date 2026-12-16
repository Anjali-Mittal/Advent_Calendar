import { useEffect, useRef, useState } from 'react';
import { uploadGiftMedia } from '../lib/supabase';
import { toWebImage } from '../lib/heic';
import { VoicePlayer } from './VoicePlayer';
import { Flower, Garden, PAPERS } from './jar/art';

// A quiet page where he drops things for her. Stored as replies tagged
// 'jar' or 'jar:<kind>', so no database change is needed.
export const JAR_TAG = 'jar';
export const isJar = (r) => Boolean(r.reaction?.startsWith(JAR_TAG));
export const jarKind = (r) => r.reaction?.split(':')[1] || 'note';

const KINDS = [['note', 'words', '✎'], ['voice', 'voice', '♪'], ['photo', 'photo', '▣'], ['doodle', 'doodle', '〰'], ['flower', 'flower', '✿']];
const TITLES = { note: 'a note', voice: 'your voice', photo: 'a photo', doodle: 'a doodle', flower: 'a flower' };
// Optional starting points, for when he does not know what to write.
const IDEAS = [
  'Something I noticed about you lately…',
  'A moment with you I keep replaying…',
  'You probably don’t know that I…',
  'I was proud of you when…',
  'You made my day easier by…',
  'The thing only you do…',
  'I felt really loved when…',
  'What I never say enough…',
];

const niceDate = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
const today = () => Math.min(24, Math.max(1, new Date().getDate()));

// Shrink camera photos before upload.
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = bmp.width * k; c.height = bmp.height * k;
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
    return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

function DoodlePad({ canvasRef, onInk }) {
  const last = useRef(null);
  const [ink, setInk] = useState('#6b3f8f');
  useEffect(() => {
    const g = canvasRef.current.getContext('2d');
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 600, 480);
  }, []);
  const at = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 600, ((e.clientY - r.top) / r.height) * 480];
  };
  const line = (from, to) => {
    const g = canvasRef.current.getContext('2d');
    g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(...from); g.lineTo(...to); g.stroke();
    onInk();
  };
  return (
    <>
      <canvas
        ref={canvasRef} width="600" height="480" className="jp-pad" aria-label="Drawing pad"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e); line(last.current, last.current); }}
        onPointerMove={(e) => { if (!last.current) return; const p = at(e); line(last.current, p); last.current = p; }}
        onPointerUp={() => { last.current = null; }}
        onPointerCancel={() => { last.current = null; }}
      />
      <div className="jp-inks">
        {['#6b3f8f', '#d9566f', '#2f6f9f', '#3f7d55', '#33222f'].map((c) => (
          <button key={c} type="button" aria-label={`Ink ${c}`} aria-pressed={ink === c} style={{ background: c }} onClick={() => setInk(c)} />
        ))}
      </div>
    </>
  );
}

function Composer({ kind, idea, onClose, onDrop }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [recording, setRecording] = useState(false);
  const [inked, setInked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const recorder = useRef(null);
  const pad = useRef(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (recorder.current?.state === 'recording') recorder.current.stop();
    };
  }, []);

  const choose = async (raw) => {
    let f = raw;
    try { f = await toWebImage(raw); } catch { setError('Could not read that photo.'); return; }
    setFile(f); setPreview(URL.createObjectURL(f));
  };

  const record = async () => {
    if (recording) { recorder.current.stop(); return; }
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        setRecording(false);
        const type = rec.mimeType || 'audio/webm';
        choose(new File(chunks, `voice.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type }));
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError('Allow the microphone, or pick an audio file below.');
    }
  };

  const ready = kind === 'note' ? text.trim() : kind === 'doodle' ? inked : kind === 'flower' ? true : file;

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      let message = text.trim() || 'a flower, just because';
      if (idea) message = `${idea}\n${message}`;
      if (kind === 'voice') message = await uploadGiftMedia(today(), file, 'jar-voice');
      if (kind === 'photo') message = await uploadGiftMedia(today(), await shrink(file), 'jar-photo');
      if (kind === 'doodle') {
        const blob = await new Promise((res) => pad.current.toBlob(res, 'image/png'));
        message = await uploadGiftMedia(today(), new File([blob], 'doodle.png', { type: 'image/png' }), 'jar-doodle');
      }
      await onDrop(message, kind === 'note' ? JAR_TAG : `${JAR_TAG}:${kind}`);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not drop it. Try again.');
      setBusy(false);
    }
  };

  return (
    <div className="jp-veil" role="dialog" aria-label={TITLES[kind]}>
      <div className="jp-card">
        <svg className="jp-corner" viewBox="-30 -30 90 90" aria-hidden="true"><Flower s={1.3} c="#f3a6b8" /><Flower x={30} y={4} s={0.8} c="#a993e0" /><Flower x={2} y={30} s={0.7} c="#ff9f6b" /></svg>
        <h3>{idea || TITLES[kind]}</h3>

        {kind === 'note' && <textarea rows={6} autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label="Your note" />}

        {kind === 'voice' && (
          <>
            <button type="button" className={`jp-mic ${recording ? 'on' : ''}`} onClick={record} aria-label={recording ? 'Stop recording' : 'Start recording'}>
              <span />
            </button>
            <p>{recording ? 'listening… tap to stop' : preview ? 'tap to record again' : 'tap and talk'}</p>
            {preview && !recording && <audio src={preview} controls />}
            <label className="jp-file">or choose audio<input type="file" accept="audio/*" onChange={(e) => e.target.files[0] && choose(e.target.files[0])} /></label>
          </>
        )}

        {kind === 'photo' && (
          <>
            {preview && <img src={preview} alt="Your pick" />}
            <label className="jp-file big">{preview ? 'choose another' : 'choose a photo'}<input type="file" accept="image/*,.heic,.heif" onChange={(e) => e.target.files[0] && choose(e.target.files[0])} /></label>
          </>
        )}

        {kind === 'doodle' && <DoodlePad canvasRef={pad} onInk={() => setInked(true)} />}

        {kind === 'flower' && (
          <>
            <svg viewBox="-40 -40 80 100" className="jp-bigflower" aria-hidden="true"><Flower s={2} c="#e98ba0" stem /></svg>
            <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} aria-label="Words with the flower" />
          </>
        )}

        {error && <p role="alert">{error}</p>}
        <div className="jp-actions">
          <button type="button" className="jp-ghost" onClick={onClose}>not now</button>
          <button type="button" className="jp-go" disabled={!ready || busy || recording} onClick={submit}>{busy ? 'planting…' : 'plant it'}</button>
        </div>
      </div>
    </div>
  );
}

// Group everything he dropped by the day he dropped it, oldest first.
function byDay(notes) {
  const map = new Map();
  [...notes].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach((n) => {
    const key = new Date(n.created_at).toDateString();
    if (!map.has(key)) map.set(key, { key, label: niceDate(n.created_at), items: [] });
    map.get(key).items.push(n);
  });
  return [...map.values()];
}

function Entry({ n, i }) {
  const kind = jarKind(n);
  if (kind === 'voice') return <div className="jp-sticky"><span>hear me say it</span><VoicePlayer src={n.message} /></div>;
  if (kind === 'photo' || kind === 'doodle') {
    return (
      <figure className="jp-pol" style={{ rotate: `${i % 2 ? 3 : -3}deg` }}>
        <img src={n.message} alt={kind === 'photo' ? 'A photo from him' : 'A doodle from him'} />
      </figure>
    );
  }
  const [first, ...rest] = n.message.split('\n');
  const prompted = IDEAS.includes(first) && rest.length > 0;
  return (
    <div className="jp-words">
      {kind === 'flower' && <svg viewBox="-24 -24 48 76" aria-hidden="true"><Flower s={1.2} c={['#e98ba0', '#a993e0', '#ff9f6b', '#7fb6e8'][i % 4]} stem /></svg>}
      {prompted && <em>{first}</em>}
      <p>{prompted ? rest.join('\n') : n.message}</p>
    </div>
  );
}

export function JarTab({ notes, onDrop, onRefresh, onClose }) {
  const [compose, setCompose] = useState(null);
  const [picked, setPicked] = useState(null);
  const book = useRef(null);
  const days = byDay(notes);
  const found = days.findIndex((d) => d.key === picked);
  const at = found < 0 ? days.length - 1 : found;
  const day = days[at];

  // New things show up by themselves while the page is open.
  useEffect(() => {
    onRefresh?.();
    const id = setInterval(() => onRefresh?.(), 15000);
    document.body.style.overflow = 'hidden';
    return () => { clearInterval(id); document.body.style.overflow = ''; };
  }, []);

  const pick = (key) => {
    setPicked(key);
    book.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <section className="jp">
      <div className="jp-scroll">
        <button type="button" className="jp-back" onClick={onClose}>← calendar</button>
        <header>
          <h2>what you grew for me</h2>
          <p>{days.length === 0 ? 'nothing planted yet' : days.length === 1 ? 'the first bloom ♡' : `${days.length} days, ${days.length} blooms`}</p>
        </header>
        <Garden days={days} kindOf={jarKind} selected={day?.key} onPick={pick} />

        <article className="jp-book" ref={book} aria-live="polite">
          <i className="jp-tape" />
          {day ? (
            <>
              <div className="jp-date"><span>{day.label}</span><span>no. {at + 1}</span></div>
              {day.items.map((n, i) => <Entry key={n.id} n={n} i={i} />)}
              {days.length > 1 && (
                <nav className="jp-flip" aria-label="Turn pages">
                  <button type="button" disabled={at === 0} onClick={() => setPicked(days[at - 1].key)}>← earlier</button>
                  <button type="button" disabled={at === days.length - 1} onClick={() => setPicked(days[at + 1].key)}>later →</button>
                </nav>
              )}
            </>
          ) : (
            <div className="jp-words"><p>The first page is waiting.</p></div>
          )}
        </article>

        <h3 className="jp-head">not sure what to write?</h3>
        <p className="jp-sub">pick a page</p>
        <ul className="jp-ideas">
          {IDEAS.map((idea) => (
            <li key={idea}><button type="button" onClick={() => setCompose({ kind: 'note', idea })}>{idea}</button></li>
          ))}
        </ul>
      </div>

      <div className="jp-tray" role="group" aria-label="Plant something">
        {KINDS.map(([k, label, icon]) => (
          <button key={k} type="button" onClick={() => setCompose({ kind: k })}><b aria-hidden="true">{icon}</b>{label}</button>
        ))}
      </div>

      {compose && <Composer {...compose} onClose={() => setCompose(null)} onDrop={async (...args) => { await onDrop(...args); setPicked(null); }} />}
    </section>
  );
}
