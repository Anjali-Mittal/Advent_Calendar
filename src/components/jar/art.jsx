// Drawn pieces for the garden journal.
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

const BLOOMS = ['note', 'voice', 'photo', 'doodle', 'flower'];

function Petals({ n, len, w, c }) {
  return Array.from({ length: n }, (_, i) => <ellipse key={i} cy={-len / 1.6} rx={w} ry={len / 1.6} fill={c} transform={`rotate(${(i * 360) / n})`} />);
}

// Each kind of drop grows its own flower.
function Head({ kind }) {
  if (kind === 'voice') {
    return [[-8, 3], [2, -5], [10, 6]].map(([x, y]) => (
      <path key={x} d={`M${x - 6} ${y + 7} Q${x - 6} ${y - 9} ${x} ${y - 9} Q${x + 6} ${y - 9} ${x + 6} ${y + 7} Q${x} ${y + 2} ${x - 6} ${y + 7}Z`} fill="#8f8fd0" />
    ));
  }
  if (kind === 'photo') return <><Petals n={15} len={15} w={3.2} c="#f2b53c" /><circle r="6" fill="#6b4128" /></>;
  if (kind === 'doodle') return <><Petals n={5} len={13} w={8} c="#d9564c" /><circle r="4" fill="#3b2a2a" /></>;
  if (kind === 'flower') {
    return (
      <>
        <circle r="11" fill="#e58fa0" /><circle r="8" fill="#d9728a" />
        <path d="M-2 0a2 2 0 1 1 3 2a4.5 4.5 0 1 1 -5 -5a7 7 0 0 1 10 4" stroke="#f6c2cc" strokeWidth="1.6" fill="none" />
      </>
    );
  }
  return <><Petals n={11} len={13} w={3.4} c="#fffaf0" /><circle r="4.5" fill="#eeb23f" /></>;
}

const leaf = (d) => `M0 0 Q${d * 10} -12 ${d * 20} -9 Q${d * 12} 3 0 0Z`;

// Where the i-th day grows: 24 plots in four loose rows, filled in a scattered order.
function place(i) {
  const n = (i * 7 + 9) % 24, row = Math.floor(n / 6);
  const x = 24 + (n % 6) * 66 + [0, 30, 10, 22][row] + ((i * 29) % 9) - 4;
  const y = 264 + row * 30 + ((i * 17) % 11) - 5;
  return { x, y, k: 0.72 + (y - 240) / 230, h: 28 + ((i * 37) % 23), bend: ((i * 53) % 17) - 8 };
}

const hill = (y, a) => `M0 390 V${y} C110 ${y - a} 250 ${y + a} 390 ${y - 10} V390Z`;

// One bloom for each day he has added something.
export function Garden({ days, kindOf, selected, onPick }) {
  const plants = days.map((d, i) => ({ d, i, ...place(i) })).sort((a, b) => a.y - b.y);
  return (
    <svg className="jp-garden" viewBox="0 0 390 380" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="jpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f8e3d6" /><stop offset=".55" stopColor="#f3c9b4" /><stop offset="1" stopColor="#d9a7a4" /></linearGradient>
      </defs>
      <rect width="390" height="380" fill="url(#jpSky)" />
      <circle cx="312" cy="128" r="34" fill="#fff3d8" opacity=".5" /><circle cx="312" cy="128" r="24" fill="#fff6e2" />
      <path d={hill(232, 42)} fill="#b6b394" /><path d={hill(268, -30)} fill="#8f9d76" /><path d={hill(305, 24)} fill="#66805a" /><path d={hill(345, -14)} fill="#48634a" />
      {Array.from({ length: 300 }, (_, i) => {
        const x = (i * 97.3) % 390, y = 290 + ((i * 53.7) % 92);
        return <path key={i} d={`M${x} ${y} q2 -7 ${(i % 11) - 5} ${-10 - (i % 8)}`} stroke={['#7d9a63', '#5c7a4e', '#93aa72'][i % 3]} strokeWidth="1.2" fill="none" />;
      })}
      {days.length === 0 && (
        <g transform="translate(195 330)">
          <path d="M0 0 V-18" stroke="#c5e0a8" strokeWidth="3" /><path d={leaf(1)} transform="translate(0 -16)" fill="#b5d694" /><path d={leaf(-1)} transform="translate(0 -16)" fill="#b5d694" />
        </g>
      )}
      {plants.map(({ d, i, x, y, k, h, bend }) => {
        const top = 22 - h * k;
        return (
          <g key={d.key} transform={`translate(${x} ${y})`}>
            <g className="jp-plant" role="button" tabIndex={0} aria-label={`Open ${d.label}`} onClick={() => onPick(d.key)} onKeyDown={(e) => { if (e.key === 'Enter') onPick(d.key); }}>
              {selected === d.key && <circle cy={top} r={24 * k} fill="#fff6c9" opacity=".55" className="jp-bulb" />}
              <path d={`M0 22 Q${bend} ${-h / 3} 0 ${top}`} stroke="#4f7a48" strokeWidth="2.4" fill="none" />
              <path d={leaf(i % 2 ? 1 : -1)} transform={`translate(${bend * 0.3} 8)`} fill="#5f8a55" />
              {d.items.slice(1, 4).map((n, j) => (
                <g key={n.id} transform={`translate(${[-13, 14, -18][j]} ${top + [14, 10, 26][j]}) scale(${k * 0.45})`}><Head kind={kindOf(n)} /></g>
              ))}
              <g transform={`translate(0 ${top}) scale(${k})`}><circle r="20" fill="transparent" /><Head kind={BLOOMS.includes(kindOf(d.items[0])) ? kindOf(d.items[0]) : 'note'} /></g>
            </g>
          </g>
        );
      })}
      {Array.from({ length: 18 }, (_, i) => (
        <g key={i} className="jp-bulb" style={{ animationDelay: `${-i * 0.37}s` }}>
          <circle cx={(i * 141) % 390} cy={160 + ((i * 89) % 190)} r="5" fill="#fff2a8" opacity=".3" /><circle cx={(i * 141) % 390} cy={160 + ((i * 89) % 190)} r="1.6" fill="#fffbe0" />
        </g>
      ))}
    </svg>
  );
}
