import { useEffect, useState } from 'react';
import { soundEngine } from '../lib/sound';
import { getUnlockDate } from '../lib/time';
import { SceneTakeover } from './SceneTakeover';

const night = (date) => date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long' });

// Tuck-in for every night, with each goodnight he records kept under its date.
export function GoodnightTab({ notes, gifts, now, onVoice, onRefresh }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => { onRefresh?.(); return () => soundEngine.duck(false); }, []);

  const recordings = notes.filter((n) => n.reaction === 'jar:voice:tuck').reverse();
  const nights = new Map();
  recordings.forEach((n) => {
    const key = night(new Date(n.created_at));
    nights.set(key, [...(nights.get(key) || []), n]);
  });
  const door = Object.keys(gifts).map(Number).find((d) => gifts[d]?.type === 'tuckin' && now >= getUnlockDate(d, gifts[d]));

  return (
    <section className="goodnight" aria-label="Goodnight">
      <button type="button" className="game-card" onClick={() => setPlaying(true)}>
        <span aria-hidden="true">🌙</span>
        <b>Tuck me in</b>
        <small>Every night. Leave your goodnight.</small>
      </button>
      {nights.size === 0 && <p className="goodnight-empty">No goodnights saved yet.</p>}
      {[...nights].map(([date, list]) => (
        <article key={date} className="goodnight-night">
          <h3>{date}</h3>
          {list.map((n) => (
            <audio key={n.id || n.created_at} src={n.message} controls preload="metadata"
              onPlay={() => soundEngine.duck(true)} onPause={() => soundEngine.duck(false)} onEnded={() => soundEngine.duck(false)} />
          ))}
        </article>
      ))}
      {playing && (
        <SceneTakeover
          day={Math.min(24, now.getDate())}
          kicker="Goodnight"
          gift={{ sign: '', ...(door ? gifts[door] : {}), type: 'tuckin', title: 'Tuck me in' }}
          voice={recordings[0]?.message}
          onVoice={onVoice}
          onClose={() => setPlaying(false)}
        />
      )}
    </section>
  );
}
