import { useMemo } from 'react';

const SWAGS = [0, 400, 800];
const BULB_COLORS = ['#ffcf6b', '#ff7a66', '#fff1c9', '#ffb04a', '#ffd98a'];
const BALL_COLORS = ['#c8323c', '#f0c05a', '#c8323c', '#f7ecd0'];

const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};
const dbez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return 3 * u * u * (p1 - p0) + 6 * u * t * (p2 - p1) + 3 * t * t * (p3 - p2);
};

export function Garland() {
  const parts = useMemo(() => {
    const paths = [];
    const needles = [];
    const bulbs = [];
    const balls = [];
    const bells = [];
    SWAGS.forEach((x0, si) => {
      const P = [[x0, 6], [x0 + 90, 84], [x0 + 310, 84], [x0 + 400, 6]];
      paths.push(`M${P[0][0]} ${P[0][1]} C${P[1][0]} ${P[1][1]} ${P[2][0]} ${P[2][1]} ${P[3][0]} ${P[3][1]}`);
      for (let t = 0.02; t < 1; t += 0.035) {
        const x = bez(P[0][0], P[1][0], P[2][0], P[3][0], t);
        const y = bez(P[0][1], P[1][1], P[2][1], P[3][1], t);
        const dx = dbez(P[0][0], P[1][0], P[2][0], P[3][0], t);
        const dy = dbez(P[0][1], P[1][1], P[2][1], P[3][1], t);
        const a = Math.atan2(dy, dx);
        for (const s of [-1, 1]) {
          const ang = a + s * 0.95;
          needles.push({ x, y, x2: x + Math.cos(ang) * 9, y2: y + Math.sin(ang) * 9 });
        }
      }
      [0.07, 0.22, 0.36, 0.64, 0.78, 0.93].forEach((t, bi) => {
        const x = bez(P[0][0], P[1][0], P[2][0], P[3][0], t);
        const y = bez(P[0][1], P[1][1], P[2][1], P[3][1], t);
        bulbs.push({ x, y: y + 5, c: BULB_COLORS[(si * 3 + bi) % BULB_COLORS.length] });
      });
    });
    SWAGS.forEach((x0, si) => {
      const P = [[x0, 6], [x0 + 90, 84], [x0 + 310, 84], [x0 + 400, 6]];
      [0.15, 0.5, 0.85].forEach((t, bi) => {
        balls.push({ x: bez(P[0][0], P[1][0], P[2][0], P[3][0], t), y: bez(P[0][1], P[1][1], P[2][1], P[3][1], t) + 6, c: BALL_COLORS[(si + bi) % BALL_COLORS.length] });
      });
      [0.29, 0.71].forEach(t => {
        bells.push({ x: bez(P[0][0], P[1][0], P[2][0], P[3][0], t), y: bez(P[0][1], P[1][1], P[2][1], P[3][1], t) + 5 });
      });
    });
    return { paths, needles, bulbs, balls, bells };
  }, []);

  return (
    <div className="garland" aria-hidden="true">
      <svg viewBox="0 0 1200 96" preserveAspectRatio="xMidYMin slice">
        {parts.paths.map((d, i) => (
          <g key={i}>
            <path className="rope" d={d} />
            <path className="rope-hi" d={d} />
          </g>
        ))}
        {parts.needles.map((n, i) => (
          <line key={i} className="needle" x1={n.x} y1={n.y} x2={n.x2} y2={n.y2} />
        ))}
        {parts.bulbs.map((b, i) => (
          <g key={i} className="bulb" color={b.c}>
            <line className="wire" x1={b.x} y1={b.y - 4} x2={b.x} y2={b.y + 2} />
            <rect x={b.x - 2.5} y={b.y + 1} width="5" height="4" rx="1" fill="#2a2a2a" />
            <ellipse cx={b.x} cy={b.y + 10} rx="5" ry="7" fill={b.c} />
            <ellipse cx={b.x - 1.6} cy={b.y + 8} rx="1.3" ry="2.2" fill="#fff" opacity=".6" />
          </g>
        ))}
        {parts.balls.map((b, i) => (
          <g key={`ball${i}`}>
            <line className="wire" x1={b.x} y1={b.y - 2} x2={b.x} y2={b.y + 4} />
            <rect className="gold" x={b.x - 3} y={b.y + 2} width="6" height="4" rx="1" />
            <circle cx={b.x} cy={b.y + 14} r="9" fill={b.c} stroke="#00000055" strokeWidth="1" />
            <ellipse className="ball-shine" cx={b.x - 3} cy={b.y + 10} rx="2.6" ry="3.6" />
          </g>
        ))}
        {parts.bells.map((b, i) => (
          <g key={`bell${i}`}>
            <line className="wire" x1={b.x} y1={b.y - 2} x2={b.x} y2={b.y + 3} />
            <path className="gold" d={`M${b.x - 7} ${b.y + 17} Q${b.x - 7} ${b.y + 4} ${b.x} ${b.y + 4} Q${b.x + 7} ${b.y + 4} ${b.x + 7} ${b.y + 17} Z`} />
            <circle className="gold" cx={b.x} cy={b.y + 19} r="2.6" />
            <ellipse className="ball-shine" cx={b.x - 2.5} cy={b.y + 10} rx="1.4" ry="3.5" />
          </g>
        ))}
        {[0, 400, 800, 1200].map(x => (
          <g key={x}>
            <circle className="berry" cx={x - 9} cy="11" r="4" />
            <circle className="berry" cx={x + 9} cy="11" r="4" />
            <circle className="berry" cx={x} cy="16" r="4.5" />
            <ellipse className="bow-red" cx={x - 12} cy="2" rx="12" ry="6" transform={`rotate(-22 ${x - 12} 2)`} />
            <ellipse className="bow-red" cx={x + 12} cy="2" rx="12" ry="6" transform={`rotate(22 ${x + 12} 2)`} />
            <circle className="bow-knot" cx={x} cy="4" r="5" />
          </g>
        ))}
      </svg>
    </div>
  );
}
