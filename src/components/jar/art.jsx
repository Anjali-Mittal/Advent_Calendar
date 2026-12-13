// Drawn pieces for the jar page.
export const PAPERS = ['#fbeac4', '#f8cdd3', '#d5dcf8', '#d6ecd2', '#ecd9f5', '#ffd9bd'];

export function Flower({ x = 0, y = 0, s = 1, c = '#e98ba0', r = 0, stem = false }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {stem && <path d="M0 0 Q6 22 -2 46" stroke="#6f9a6a" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {stem && <path d="M2 26 q16 -10 22 -2 q-10 12 -22 2Z" fill="#8cb585" />}
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-11" rx="8.5" ry="11.5" fill={c} stroke="#fff" strokeOpacity=".55" transform={`rotate(${a})`} />)}
      <circle r="6" fill="#ffd35c" />
      <circle cx="-2" cy="-2" r="2" fill="#fff3c4" />
    </g>
  );
}

const heart = 'M0 7C-13 -2 -7 -12 0 -5C7 -12 13 -2 0 7Z';

// One dropped thing as it rests in the jar (about 46 wide, centred on 0,0).
export function Keepsake({ kind, i }) {
  const paper = PAPERS[i % PAPERS.length];
  if (kind === 'voice') {
    return (
      <g>
        <rect x="-24" y="-15" width="48" height="30" rx="5" fill="#c9566b" />
        <rect x="-19" y="-11" width="38" height="14" rx="3" fill="#fff3df" />
        <circle cx="-9" cy="-4" r="4" fill="#5a3340" /><circle cx="9" cy="-4" r="4" fill="#5a3340" />
        <path d="M-12 15 L-8 6 H8 L12 15Z" fill="#a83f56" />
      </g>
    );
  }
  if (kind === 'photo') {
    return (
      <g>
        <rect x="-20" y="-24" width="40" height="48" rx="2" fill="#fffaf0" />
        <rect x="-16" y="-20" width="32" height="32" fill="#8fb4d9" />
        <circle cx="7" cy="-10" r="5" fill="#ffe28a" />
        <path d="M-16 12 L-4 -4 L6 8 L11 2 L16 12Z" fill="#5f8a6a" />
      </g>
    );
  }
  if (kind === 'doodle') {
    return (
      <g>
        <rect x="-22" y="-18" width="44" height="36" rx="3" fill="#fffdf6" />
        <path d="M-14 6 q6 -22 12 -6 t12 -2 q6 -10 6 4" stroke="#6b55b0" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d={heart} transform="translate(12 -9) scale(.6)" fill="#e0607a" />
      </g>
    );
  }
  if (kind === 'flower') return <Flower s={1.25} c={['#e98ba0', '#a993e0', '#ff9f6b', '#7fb6e8'][i % 4]} stem />;
  return (
    <g>
      <path d="M-23 -15 H11 L23 -4 V15 H-23Z" fill={paper} />
      <path d="M11 -15 V-4 H23Z" fill="#00000018" />
      <path d="M-23 0 H23" stroke="#00000018" />
      <path d={heart} fill="#d9566f" transform="translate(0 2) scale(.75)" />
    </g>
  );
}

// Where the n-th keepsake rests: stacked from the bottom, slightly untidy.
export function spot(i, total) {
  const k = total > 70 ? 0.55 : total > 40 ? 0.7 : total > 18 ? 0.85 : 1;
  const per = Math.floor(190 / (46 * k));
  const row = Math.floor(i / per), col = i % per;
  const x = 200 - ((per - 1) * 44 * k) / 2 + col * 44 * k + (row % 2 ? 12 : -6) * k + (((i * 37) % 9) - 4);
  const y = 452 - row * 33 * k + (((i * 29) % 7) - 3);
  return { x, y: Math.max(y, 232), r: ((i * 53) % 40) - 20, k };
}

const JAR = 'M135 196 C135 212 90 218 90 262 L90 440 C90 478 112 488 140 488 L260 488 C288 488 310 478 310 440 L310 262 C310 218 265 212 265 196 Z';

export function JarScene({ items, kindOf, onOpen }) {
  const warm = Math.min(1, 0.35 + items.length / 30);
  return (
    <svg className="jp-scene" viewBox="0 0 400 540" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="jpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c2a62" /><stop offset=".6" stopColor="#7a538c" /><stop offset="1" stopColor="#f0a58a" /></linearGradient>
        <linearGradient id="jpWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c98a5b" /><stop offset=".12" stopColor="#9a5f3c" /><stop offset="1" stopColor="#5c3422" /></linearGradient>
        <linearGradient id="jpGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".18" stopColor="#fff" stopOpacity=".08" /><stop offset=".8" stopColor="#fff" stopOpacity=".06" /><stop offset="1" stopColor="#fff" stopOpacity=".32" /></linearGradient>
        <radialGradient id="jpGlow"><stop offset="0" stopColor="#ffd58a" stopOpacity=".95" /><stop offset=".5" stopColor="#ffb56b" stopOpacity=".3" /><stop offset="1" stopColor="#ffb56b" stopOpacity="0" /></radialGradient>
      </defs>

      {/* window at dusk */}
      <path d="M40 470 V170 Q40 40 200 40 Q360 40 360 170 V470Z" fill="url(#jpSky)" />
      <circle cx="304" cy="120" r="22" fill="#fff1cf" /><circle cx="314" cy="112" r="20" fill="#3d3570" />
      <path d="M40 430 L95 372 L130 415 L175 360 L235 430 L290 378 L360 440 V470 H40Z" fill="#4c3a68" />
      {Array.from({ length: 38 }, (_, i) => (
        <circle key={i} className="jp-snow" cx={52 + ((i * 83) % 296)} cy={70} r={1 + (i % 3) * 0.7} fill="#fff" style={{ animationDelay: `${-(i * 0.73)}s`, animationDuration: `${8 + (i % 5) * 2}s` }} />
      ))}
      <path d="M40 470 V170 Q40 40 200 40 Q360 40 360 170 V470 M200 40 V470 M40 250 H360" stroke="#f4e3cd" strokeWidth="11" fill="none" />

      {/* curtains */}
      <path d="M-10 20 H86 C70 130 30 220 52 300 C24 370 20 430 34 478 H-10Z" fill="#b8475f" />
      <path d="M410 20 H314 C330 130 370 220 348 300 C376 370 380 430 366 478 H410Z" fill="#b8475f" />
      <path d="M22 30 Q36 170 14 290 M62 34 Q48 150 34 230 M378 30 Q364 170 386 290 M338 34 Q352 150 366 230" stroke="#8f3248" strokeWidth="5" fill="none" />
      <ellipse cx="44" cy="300" rx="16" ry="7" fill="#f0c46a" /><ellipse cx="356" cy="300" rx="16" ry="7" fill="#f0c46a" />

      {/* fairy lights */}
      <path d="M-10 36 Q70 96 140 52 Q205 108 270 52 Q340 98 410 36" stroke="#3f2f3f" strokeWidth="1.5" fill="none" />
      {[[22, 56], [60, 72], [100, 70], [172, 76], [205, 81], [238, 76], [305, 74], [345, 70], [382, 55]].map(([x, y], i) => (
        <g key={x} className="jp-bulb" style={{ animationDelay: `${i * 0.3}s` }}>
          <circle cx={x} cy={y} r="14" fill="url(#jpGlow)" /><ellipse cx={x} cy={y} rx="3.5" ry="5" fill="#fff0bd" />
        </g>
      ))}

      {/* sill */}
      <rect x="-200" y="470" width="800" height="400" fill="url(#jpWood)" />
      <rect x="-200" y="468" width="800" height="5" fill="#e8b98c" />

      {/* vase of flowers */}
      <Flower x={46} y={352} s={1.25} c="#f3a6b8" r={-14} stem /><Flower x={74} y={326} s={1.1} c="#fff1df" r={8} stem /><Flower x={30} y={392} s={1} c="#a993e0" r={-22} stem /><Flower x={78} y={380} s={0.9} c="#ff9f6b" r={20} stem />
      <path d="M38 402 H76 L70 422 C92 440 86 488 58 490 C28 488 22 440 44 422Z" fill="#7fa8c9" />
      <path d="M36 446 Q58 456 80 446" stroke="#fff" strokeWidth="3" fill="none" />

      {/* candles */}
      {[[336, 430, 24], [366, 450, 20]].map(([x, y, wd], i) => (
        <g key={x}>
          <circle cx={x} cy={y - 14} r="46" fill="url(#jpGlow)" className="jp-bulb" style={{ animationDelay: `${i * 0.7}s` }} />
          <rect x={x - wd / 2} y={y} width={wd} height={488 - y} rx="4" fill="#fbeedb" />
          <ellipse cx={x} cy={y} rx={wd / 2} ry="4" fill="#fff8ea" />
          <path className="jp-flame" d={`M${x} ${y - 24} q9 14 0 21 q-9 -7 0 -21Z`} fill="#ffc25c" />
        </g>
      ))}

      {/* jar */}
      <ellipse cx="200" cy="490" rx="128" ry="11" fill="#000" opacity=".25" />
      <circle cx="200" cy="385" r={150} fill="url(#jpGlow)" opacity={warm * 0.7} />
      <path d={JAR} fill="#ffffff14" />
      {items.map((n, i) => {
        const p = spot(i, items.length);
        return (
          <g key={n.id} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.k})`}>
            <g className="jp-item" role="button" tabIndex={0} aria-label="Open this one" onClick={() => onOpen(n, i)} onKeyDown={(e) => { if (e.key === 'Enter') onOpen(n, i); }}>
              <Keepsake kind={kindOf(n)} i={i} />
            </g>
          </g>
        );
      })}
      <g pointerEvents="none">
        <path d={JAR} fill="url(#jpGlass)" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" />
        <path d="M108 268 C104 330 104 400 110 444" stroke="#fff" strokeOpacity=".65" strokeWidth="7" fill="none" strokeLinecap="round" />
        <rect x="128" y="182" width="144" height="18" rx="7" fill="#fff" opacity=".28" stroke="#fff" />
        <rect x="140" y="158" width="120" height="26" rx="6" fill="#c9965f" /><path d="M150 166 h16 M190 172 h22 M232 164 h14" stroke="#a5764a" strokeWidth="3" strokeLinecap="round" />
        <path d="M134 206 Q200 220 266 206" stroke="#d9566f" strokeWidth="9" fill="none" />
        <g transform="translate(200 214)">
          <path d="M0 0 C-42 -28 -46 16 0 0 C46 16 42 -28 0 0Z" fill="#e8708a" />
          <path d="M-3 2 L-20 34 L-9 30 L-4 38Z M3 2 L20 34 L9 30 L4 38Z" fill="#d9566f" />
          <circle r="6" fill="#c2415c" />
        </g>
      </g>
    </svg>
  );
}
