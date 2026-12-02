export function Wreath() {
  const leaves = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    return { x: 50 + Math.cos(a) * 31, y: 50 + Math.sin(a) * 31, r: (a * 180) / Math.PI + 90, k: i };
  });
  const berries = [[24, 32], [70, 24], [78, 62], [36, 78], [18, 58], [58, 17], [82, 40]];
  return (
    <svg className="wreath" viewBox="0 0 100 108" aria-hidden="true">
      <circle cx="50" cy="50" r="31" fill="none" stroke="#0f3a2a" strokeWidth="17" />
      {leaves.map(l => (
        <ellipse
          key={l.k}
          cx={l.x}
          cy={l.y}
          rx="4.2"
          ry="10"
          fill={l.k % 2 ? '#2f8a5c' : '#24734b'}
          transform={`rotate(${l.r + (l.k % 2 ? 24 : -24)} ${l.x} ${l.y})`}
        />
      ))}
      {berries.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="3.1" fill="#d3303c" stroke="#7d1722" strokeWidth=".7" />
          <circle cx={x - 1} cy={y - 1} r=".9" fill="#fff" opacity=".7" />
        </g>
      ))}
      <ellipse cx="35" cy="86" rx="14" ry="7" fill="#c8323c" stroke="#7d1722" strokeWidth="1" transform="rotate(24 35 86)" />
      <ellipse cx="65" cy="86" rx="14" ry="7" fill="#c8323c" stroke="#7d1722" strokeWidth="1" transform="rotate(-24 65 86)" />
      <path d="M44 90 L36 106 L44 102 L50 108 L50 92Z M56 90 L64 106 L56 102 L50 108 L50 92Z" fill="#b5222f" stroke="#7d1722" strokeWidth="1" />
      <circle cx="50" cy="88" r="6" fill="#e24a55" stroke="#7d1722" strokeWidth="1" />
      <circle cx="48" cy="86" r="1.6" fill="#fff" opacity=".6" />
    </svg>
  );
}
