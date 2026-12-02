import { useMemo } from 'react';

const COLORS = ['#ffb347', '#ff6b4a', '#ffd98a', '#e0414d', '#fff1c9', '#7fd8a0'];

function makeLights(n) {
  let seed = 12251225;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    left: `${(rnd() * 100).toFixed(1)}%`,
    top: `${(rnd() * 100).toFixed(1)}%`,
    s: `${Math.round(26 + rnd() * 80)}px`,
    c: COLORS[Math.floor(rnd() * COLORS.length)],
    o: (0.1 + rnd() * 0.17).toFixed(2),
    d: `${(9 + rnd() * 9).toFixed(1)}s`,
    dl: `${(-rnd() * 10).toFixed(1)}s`,
  }));
}

export function Bokeh({ reduceMotion }) {
  const lights = useMemo(() => makeLights(22), []);
  return (
    <div className="sky" aria-hidden="true">
      {lights.map(l => (
        <i
          key={l.id}
          className="bokeh"
          style={{
            left: l.left,
            top: l.top,
            '--s': l.s,
            '--c': l.c,
            '--o': l.o,
            '--d': l.d,
            '--dl': l.dl,
            animation: reduceMotion ? 'none' : undefined,
          }}
        />
      ))}
    </div>
  );
}
