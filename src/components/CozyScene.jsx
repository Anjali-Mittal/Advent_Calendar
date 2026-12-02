const TREE_ORNAMENTS = [
  [700, 100, '#c8323c'], [748, 112, '#f0c05a'], [690, 160, '#f7ecd0'], [742, 150, '#c8323c'], [780, 176, '#f0c05a'],
  [672, 214, '#c8323c'], [724, 206, '#f0c05a'], [768, 230, '#f7ecd0'], [808, 242, '#c8323c'], [648, 250, '#f0c05a'],
  [700, 262, '#c8323c'], [756, 268, '#f0c05a'], [630, 276, '#f7ecd0'], [812, 276, '#f0c05a'],
];
const TREE_LIGHTS = [
  [704, 124, '#ffcf6b'], [746, 122, '#ff7a66'], [690, 176, '#fff1c9'], [760, 184, '#ffcf6b'], [716, 186, '#ff7a66'],
  [668, 234, '#ffcf6b'], [740, 244, '#fff1c9'], [790, 236, '#ff7a66'], [816, 262, '#ffcf6b'], [640, 262, '#ff7a66'],
  [724, 282, '#ffcf6b'], [676, 284, '#fff1c9'], [776, 286, '#ff7a66'], [726, 70, '#fff1c9'], [704, 84, '#ffcf6b'], [748, 82, '#ff7a66'],
];

function Stocking({ x, body, cuff, trim }) {
  return (
    <g transform={`translate(${x},138)`}>
      <g className="stocking">
        <path d="M-11 10 H11 V42 C11 53 25 55 25 68 C25 81 8 85 -3 79 C-15 73 -11 62 -11 50Z" fill={body} stroke="#00000044" />
        <path d="M-11 66 C-6 74 8 78 17 72 C21 75 18 80 8 84 C-3 87 -14 76 -11 66Z" fill={trim} opacity=".95" />
        <rect x="-14" y="0" width="28" height="12" rx="4" fill={cuff} stroke="#00000033" />
        <circle cx="-6" cy="6" r="1.8" fill="#00000026" />
        <circle cx="2" cy="6" r="1.8" fill="#00000026" />
        <circle cx="9" cy="6" r="1.8" fill="#00000026" />
        <path d="M0 0 V-6" stroke="#f0c05a" strokeWidth="2" />
      </g>
    </g>
  );
}

function Present({ x, y, w, h, wrap, rib, dots }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={w} height={h} rx="2" fill={wrap} stroke="#00000044" />
      {dots && <rect width={w} height={h} rx="2" fill="url(#dots)" opacity=".5" />}
      <rect x={w / 2 - 4} y="0" width="8" height={h} fill={rib} />
      <rect x="0" y={h / 2 - 3.5} width={w} height="7" fill={rib} />
      <ellipse cx={w / 2 - 6} cy="-3" rx="6" ry="4" fill={rib} stroke="#00000044" transform={`rotate(-20 ${w / 2 - 6} -3)`} />
      <ellipse cx={w / 2 + 6} cy="-3" rx="6" ry="4" fill={rib} stroke="#00000044" transform={`rotate(20 ${w / 2 + 6} -3)`} />
      <circle cx={w / 2} cy="-2" r="3" fill={rib} stroke="#00000055" />
    </g>
  );
}

export function CozyScene() {
  return (
    <div className="scene" aria-hidden="true">
      <svg viewBox="0 0 1000 360">
        <defs>
          <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6a3b22" />
            <stop offset="1" stopColor="#35190e" />
          </linearGradient>
          <linearGradient id="woodG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a5530" />
            <stop offset="1" stopColor="#5a3420" />
          </linearGradient>
          <linearGradient id="treeG" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0e4a2d" />
            <stop offset=".5" stopColor="#23824f" />
            <stop offset="1" stopColor="#0e4a2d" />
          </linearGradient>
          <radialGradient id="fireG" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#ffb25a" stopOpacity=".85" />
            <stop offset=".6" stopColor="#ff7a2a" stopOpacity=".28" />
            <stop offset="1" stopColor="#ff7a2a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="warmG" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#ffe3a0" stopOpacity=".7" />
            <stop offset="1" stopColor="#ffe3a0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fadeG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".55" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <mask id="fadeTop" maskUnits="userSpaceOnUse" x="190" y="0" width="310" height="130">
            <rect x="190" y="0" width="310" height="130" fill="url(#fadeG)" />
          </mask>
          <pattern id="brick" width="46" height="18" patternUnits="userSpaceOnUse">
            <rect width="46" height="18" fill="#7d3527" />
            <path d="M0 .5H46M0 9.5H46M0 0V9M23 9V18" stroke="#4a1d14" strokeWidth="1.2" />
            <rect x="2" y="2" width="19" height="6" fill="#ffffff0d" />
          </pattern>
          <pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="#fff" />
            <circle cx="6" cy="6" r="1" fill="#fff" />
          </pattern>
        </defs>

        {/* floor + baseboard + rug */}
        <rect x="-1200" y="286" width="3400" height="200" fill="url(#floorG)" />
        <rect x="-1200" y="276" width="3400" height="12" fill="#2a160d" />
        <rect x="-1200" y="276" width="3400" height="3" fill="#ffffff1a" />
        {[304, 322, 340].map(y => <line key={y} x1="-1200" y1={y} x2="2200" y2={y} stroke="#1f0f08" strokeOpacity=".55" />)}
        {[120, 330, 560, 790, 40, 250, 470, 700, 910].map((x, i) => (
          <line key={x} x1={x} y1={i < 4 ? 288 : 306} x2={x} y2={i < 4 ? 304 : 322} stroke="#1f0f08" strokeOpacity=".45" />
        ))}
        <ellipse cx="500" cy="334" rx="330" ry="24" fill="#8d2630" />
        <ellipse cx="500" cy="334" rx="300" ry="19" fill="none" stroke="#f0c05a" strokeWidth="2" strokeDasharray="10 6" />
        <ellipse cx="500" cy="334" rx="250" ry="14" fill="none" stroke="#fff1d6" strokeOpacity=".5" strokeWidth="1.5" />

        {/* fireplace */}
        <rect x="200" y="0" width="290" height="124" fill="url(#brick)" mask="url(#fadeTop)" />
        <rect x="170" y="124" width="350" height="154" fill="url(#brick)" />
        <rect x="170" y="124" width="350" height="154" fill="#00000022" />
        <path d="M228 278 V196 Q228 164 262 164 H428 Q462 164 462 196 V278Z" fill="#120806" />
        <ellipse className="fire-glow" cx="345" cy="262" rx="150" ry="70" fill="url(#fireG)" />
        <rect x="268" y="258" width="154" height="17" rx="8" fill="#3a2014" stroke="#1f0f08" />
        <rect x="290" y="246" width="110" height="15" rx="7" fill="#4a2a1a" stroke="#1f0f08" transform="rotate(-5 345 253)" />
        <path className="flame" d="M345 258 C318 248 314 222 332 200 C334 216 344 220 350 206 C364 224 376 240 362 258Z" fill="#ff7a2a" />
        <path className="flame" d="M310 258 C300 244 306 228 318 218 C318 232 326 238 332 232 C338 244 334 252 330 258Z" fill="#ff8f33" />
        <path className="flame" d="M384 258 C372 246 376 230 388 218 C390 232 398 238 402 230 C410 244 404 252 400 258Z" fill="#ff8f33" />
        <path className="flame" d="M345 258 C330 250 328 232 340 218 C342 230 350 232 354 224 C362 238 366 250 358 258Z" fill="#ffb43a" />
        <path className="flame" d="M345 258 C336 252 336 240 344 232 C348 240 354 244 354 252 C354 256 350 258 345 258Z" fill="#fff2a8" />
        <rect x="160" y="276" width="370" height="14" rx="3" fill="#9a7a62" />
        <rect x="160" y="276" width="370" height="4" fill="#ffffff2a" />
        <ellipse cx="345" cy="292" rx="210" ry="16" fill="url(#fireG)" opacity=".6" className="fire-glow" />

        {/* mantel + garland + candles */}
        <rect x="146" y="116" width="398" height="20" rx="3" fill="url(#woodG)" stroke="#2a160d" />
        <rect x="146" y="116" width="398" height="4" rx="2" fill="#ffffff30" />
        <path d="M150 116 Q345 150 540 116" fill="none" stroke="#0f3a2a" strokeWidth="12" strokeLinecap="round" />
        <path d="M150 116 Q345 150 540 116" fill="none" stroke="#2f8a5c" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 5" />
        {[[200, 128], [258, 138], [345, 141], [430, 138], [490, 128]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="4.2" fill="#d3303c" stroke="#7d1722" />
        ))}
        {[[229, 134, '#ffcf6b'], [301, 141, '#ff7a66'], [389, 141, '#ffcf6b'], [461, 134, '#ff7a66']].map(([x, y, c], i) => (
          <circle key={i} className="tree-light" cx={x} cy={y} r="3.4" fill={c} style={{ filter: `drop-shadow(0 0 5px ${c})` }} />
        ))}
        <g>
          <circle cx="188" cy="86" r="26" fill="url(#warmG)" />
          <rect x="182" y="90" width="12" height="26" rx="2" fill="#fff1d6" stroke="#00000033" />
          <path className="candle-flame" d="M188 70 C183 78 184 86 188 88 C192 86 193 78 188 70Z" fill="#ffc94a" />
          <circle cx="502" cy="86" r="26" fill="url(#warmG)" />
          <rect x="496" y="90" width="12" height="26" rx="2" fill="#fff1d6" stroke="#00000033" />
          <path className="candle-flame" d="M502 70 C497 78 498 86 502 88 C506 86 507 78 502 70Z" fill="#ffc94a" />
        </g>

        {/* wreath over the fireplace */}
        <g transform="translate(345,58)">
          <circle r="36" fill="none" stroke="#0f3a2a" strokeWidth="17" />
          <circle r="36" fill="none" stroke="#2f8a5c" strokeWidth="9" strokeDasharray="2 6" />
          {[[-26, -20], [24, -24], [34, 6], [-34, 8], [8, -38], [-12, 36], [22, 30]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.6" fill="#d3303c" stroke="#7d1722" />
          ))}
          <ellipse cx="-13" cy="38" rx="15" ry="7.5" fill="#c8323c" stroke="#7d1722" transform="rotate(26 -13 38)" />
          <ellipse cx="13" cy="38" rx="15" ry="7.5" fill="#c8323c" stroke="#7d1722" transform="rotate(-26 13 38)" />
          <circle cx="0" cy="36" r="6" fill="#e24a55" stroke="#7d1722" />
        </g>

        {/* stockings */}
        <Stocking x={232} body="#c8323c" cuff="#fff6e4" trim="#f0c05a" />
        <Stocking x={345} body="#1d6a45" cuff="#fff6e4" trim="#c8323c" />
        <Stocking x={458} body="#c8323c" cuff="#1d6a45" trim="#fff6e4" />

        {/* christmas tree */}
        <ellipse cx="724" cy="214" rx="190" ry="130" fill="url(#warmG)" opacity=".28" />
        <rect x="714" y="262" width="22" height="26" fill="#4a2a1a" stroke="#2a160d" />
        <polygon points="725,186 852,282 598,282" fill="url(#treeG)" stroke="#06261a" />
        <polygon points="725,134 826,252 624,252" fill="url(#treeG)" stroke="#06261a" />
        <polygon points="725,84 800,190 650,190" fill="url(#treeG)" stroke="#06261a" />
        <polygon points="725,38 780,122 670,122" fill="url(#treeG)" stroke="#06261a" />
        <g fill="none" stroke="#f0c05a" strokeWidth="3" strokeLinecap="round">
          <path d="M684 108 Q725 126 766 108" />
          <path d="M668 170 Q725 194 782 170" />
          <path d="M646 234 Q725 262 804 234" />
          <path d="M624 276 Q725 300 826 276" />
        </g>
        {TREE_ORNAMENTS.map(([x, y, c], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="7" fill={c} stroke="#00000055" />
            <ellipse cx={x - 2.2} cy={y - 2.6} rx="1.8" ry="2.4" fill="#fff" opacity=".6" />
          </g>
        ))}
        {TREE_LIGHTS.map(([x, y, c], i) => (
          <circle key={i} className="tree-light" cx={x} cy={y} r="3" fill={c} style={{ filter: `drop-shadow(0 0 5px ${c})` }} />
        ))}
        <g transform="translate(725,34)">
          <circle className="star-glow" r="26" fill="url(#warmG)" />
          <polygon
            className="star-glow"
            points="0,-16 4.7,-5.4 16,-5 7,2.6 9.8,13.8 0,7.4 -9.8,13.8 -7,2.6 -16,-5 -4.7,-5.4"
            fill="#ffd45a"
            stroke="#b8861f"
            strokeWidth="1.2"
          />
        </g>
        <ellipse cx="725" cy="288" rx="140" ry="15" fill="#b5222f" stroke="#7d1722" />
        <ellipse cx="725" cy="286" rx="132" ry="11" fill="none" stroke="#fff6e4" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />

        {/* presents under the tree */}
        <Present x={606} y={264} w={46} h={34} wrap="#b5222f" rib="#f0c05a" dots />
        <Present x={786} y={270} w={42} h={30} wrap="#1d6a45" rib="#c8323c" />
        <Present x={686} y={282} w={38} h={24} wrap="#f0c05a" rib="#b5222f" />
        <Present x={838} y={284} w={30} h={22} wrap="#f7ecd0" rib="#1d6a45" />
        <Present x={560} y={286} w={32} h={22} wrap="#1d6a45" rib="#f0c05a" dots />
      </svg>
    </div>
  );
}
