import { useRef, useState } from 'react';

// A cheerful chef who talks you through each step and reacts.
export function useChef() {
  const [c, setC] = useState({ mood: 'idle', line: '', k: 0 });
  const tm = useRef(0);
  const speak = (line, mood = 'cheer', ms = 1600) => {
    clearTimeout(tm.current); setC({ mood, line, k: Math.random() });
    tm.current = setTimeout(() => setC((o) => ({ ...o, mood: 'idle', line: '' })), ms);
  };
  return [c, speak];
}

function Face({ mood, who }) {
  const mouth = mood === 'oops' ? <path d="M-9 8 Q0 1 9 8" stroke="#7a2a2a" strokeWidth="3" fill="none" strokeLinecap="round" />
    : mood === 'cheer' ? <path d="M-11 3 Q0 20 11 3Z" fill="#7a2a2a" stroke="#7a2a2a" strokeWidth="2" strokeLinejoin="round" />
      : <path d="M-9 4 Q0 14 9 4" stroke="#7a2a2a" strokeWidth="3" fill="none" strokeLinecap="round" />;
  return (
    <g>
      {mood === 'cheer' ? <g stroke="#3a2418" strokeWidth="3.2" fill="none" strokeLinecap="round"><path d="M-22 -8 q6 -8 12 0" /><path d="M10 -8 q6 -8 12 0" /></g>
        : <g className="chef-eyes"><ellipse cx="-16" cy="-6" rx="4.4" ry={mood === 'oops' ? 5.4 : 5} fill="#3a2418" /><ellipse cx="16" cy="-6" rx="4.4" ry={mood === 'oops' ? 5.4 : 5} fill="#3a2418" /><circle cx="-17.5" cy="-8" r="1.6" fill="#fff" /><circle cx="14.5" cy="-8" r="1.6" fill="#fff" /></g>}
      {mood === 'oops' && <path d="M-24 -18 l12 3 M24 -18 l-12 3" stroke="#3a2418" strokeWidth="2.6" strokeLinecap="round" />}
      <ellipse cx="-26" cy="6" rx="7" ry="4.5" fill="#ff8fa0" opacity=".55" /><ellipse cx="26" cy="6" rx="7" ry="4.5" fill="#ff8fa0" opacity=".55" />
      <g transform="translate(0 10)">{mouth}</g>
      {who === 'him' && <g fill="none" stroke="#3a2418" strokeWidth="2.4"><circle cx="-16" cy="-6" r="10" /><circle cx="16" cy="-6" r="10" /><path d="M-6 -6 h12" /></g>}
    </g>
  );
}

export function Chef({ chef, idle, who = 'her', className = '' }) {
  const her = who === 'her';
  const skin = her ? '#e8b48d' : '#d9a37a', hair = her ? '#2a1a14' : '#33241c', apron = her ? '#d9344c' : '#2f7d5b';
  const mood = chef.mood, say = chef.line || idle;
  return (
    <div className={`ck3-chef ${className} ${mood}`} aria-hidden="true">
      {say && <div className="ck3-say" key={chef.k + say}>{say}</div>}
      <svg viewBox="-70 -92 140 200" className="ck3-chefsvg">
        <g className="chef-bob">
          <ellipse cx="0" cy="104" rx="42" ry="6" fill="#000" opacity=".16" />
          <path d="M-36 100 Q-40 30 -26 22 H26 Q40 30 36 100Z" fill="#fff" stroke="#6b3a1c" strokeWidth="3" />
          <path d="M-24 28 H24 L30 100 H-30Z" fill={apron} stroke="#6b3a1c" strokeWidth="3" /><rect x="-12" y="56" width="24" height="18" rx="5" fill="#fff" opacity=".35" />
          <g className="chef-arm-l"><path d="M-30 34 Q-52 50 -48 72" stroke={skin} strokeWidth="11" strokeLinecap="round" fill="none" /><path d="M-30 34 Q-52 50 -48 72" stroke="#6b3a1c" strokeWidth="1.5" fill="none" opacity=".35" /></g>
          <g className="chef-arm-r"><path d="M30 34 Q52 20 52 -2" stroke={skin} strokeWidth="11" strokeLinecap="round" fill="none" /></g>
          <circle r="40" cy="-2" fill={skin} stroke="#6b3a1c" strokeWidth="3" />
          <path d={her ? 'M-40 -6 Q-44 -46 0 -48 Q44 -46 40 -6 Q36 -30 0 -32 Q-36 -30 -40 -6Z' : 'M-38 -8 Q-40 -44 0 -46 Q40 -44 38 -8 Q30 -30 0 -30 Q-30 -30 -38 -8Z'} fill={hair} />
          <g transform="translate(0 4)"><Face mood={mood} who={who} /></g>
          <g className="chef-hat"><path d="M-30 -42 Q-50 -52 -38 -70 Q-30 -88 -10 -80 Q0 -96 14 -82 Q38 -88 40 -66 Q52 -50 30 -42Z" fill="#fff" stroke="#6b3a1c" strokeWidth="3" strokeLinejoin="round" /><rect x="-30" y="-46" width="60" height="12" rx="4" fill="#fff" stroke="#6b3a1c" strokeWidth="3" /><path d="M-20 -72 q6 -6 12 0 M6 -78 q6 -6 12 0" stroke="#d9cdb8" strokeWidth="2.5" fill="none" strokeLinecap="round" /></g>
        </g>
      </svg>
    </div>
  );
}
