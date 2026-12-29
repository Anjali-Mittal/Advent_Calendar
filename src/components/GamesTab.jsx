import { useState } from 'react';
import { getUnlockDate } from '../lib/time';
import { SceneTakeover } from './SceneTakeover';

const GAMES = [
  ['snowball', '❄️', 'Snowball Fight', 'Solo, or two phones.'],
  ['pizza', '🍕', 'Make Our Pizza', 'Sauce, cheese, toppings, bake.'],
  ['snowman', '⛄', 'Build a Snowman', 'Roll him. Dress him up.'],
  ['decorate', '🛋️', 'Decorate Our Home', 'Tree, stockings, lights, us.'],
  ['gingerbread', '🏠', 'Gingerbread House', 'Build it. Decorate it.'],
  ['cocoa', '☕', 'Hot Cocoa Rush', 'Fill orders. Beat clock.'],
  ['reindeer', '🦌', 'Reindeer Run', 'Tap to jump.'],
  ['golf', '⛳', 'Mini Golf', '5 holes. Fewest strokes wins.'],
  ['bumper', '🚗', 'Bumper Cars', 'Shove them off the arena.'],
  ['hockey', '🏒', 'Air Hockey', 'Two players. First to 7.'],
  ['football', '⚽', 'Football', 'Two players. First to 5.'],
  ['saand', '🐂', 'Saand Dash', 'Dodge the bull. Catch hearts.'],
  ['skate', '⛸️', 'Ice Skating', 'Skate together. Collect notes.'],
  ['cookies', '🍪', 'Bake Cookies', 'Mix, cut, bake, ice.'],
  ['wrap', '🎁', 'Wrap the Gifts', 'Paper, tape, bow, tag.'],
  ['quiz', '❓', 'How Well Do You Know Us', 'Questions only we know.'],
  ['dance', '🎶', 'Slow Dance', 'Just us and music.'],
];

export function GamesTab({ gifts, now, onWish }) {
  const [playing, setPlaying] = useState(null);

  // A game saved on a door stays a surprise until that door opens.
  const cards = GAMES.map(([type, icon, name, hint]) => {
    const days = Object.keys(gifts).map(Number).filter((d) => gifts[d]?.type === type).sort((a, b) => a - b);
    const open = days.find((d) => now >= getUnlockDate(d, gifts[d]));
    const locked = days.length > 0 && open === undefined;
    return { type, icon, name, hint, locked, opens: days[0], day: open };
  });

  return (
    <section className="games" aria-label="Games">
      {cards.map((c) => (
        <button key={c.type} type="button" className="game-card" disabled={c.locked} onClick={() => setPlaying(c)}>
          <span aria-hidden="true">{c.locked ? '🔒' : c.icon}</span>
          <b>{c.name}</b>
          <small>{c.locked ? `opens December ${c.opens}` : c.hint}</small>
        </button>
      ))}
      {playing && (
        <SceneTakeover
          day={playing.day || 1}
          kicker="Play"
          free
          gift={{ sign: '', ...(playing.day ? gifts[playing.day] : {}), type: playing.type, title: playing.name }}
          onClose={() => setPlaying(null)}
          onWish={onWish}
        />
      )}
    </section>
  );
}
