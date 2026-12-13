// Canvas art for the Day 21 birthday takeover.
const TAU = Math.PI * 2;

export function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
export const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

export function oval(g, x, y, a, b, f, rot = 0) { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fillStyle = f; g.fill(); }
function lin(g, x0, y0, x1, y1, stops) { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q; }
function rad(g, x, y, r0, r1, stops) { const q = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q; }
export function glow(g, x, y, R, rgb, a) {
  if (a <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  oval(g, x, y, R, R, rad(g, x, y, 0, R, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.3})`, `rgba(${rgb},0)`]));
  g.restore();
}

export function berry(g, x, y, R, r) {
  oval(g, x + R * 0.25, y + R * 0.5, R, R * 0.6, 'rgba(15,4,30,.4)');
  oval(g, x, y, R, R * 0.95, rad(g, x - R * 0.35, y - R * 0.4, R * 0.05, R * 1.25, ['#8f9fd6', '#47508f', '#252454', '#120f2e']));
  const cx = x + (r() - 0.5) * R * 0.6, cy = y - R * 0.35;
  g.beginPath();
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12, q = i % 2 ? R * 0.17 : R * 0.34; g.lineTo(cx + q * Math.cos(a), cy + q * 0.6 * Math.sin(a)); }
  g.fillStyle = '#0e0b26'; g.fill();
  oval(g, x - R * 0.45, y - R * 0.12, R * 0.1, R * 0.17, 'rgba(255,255,255,.7)');
}

export function flame(g, x, y, k, lean, t, i) {
  const f = 1 + Math.sin(t * 11 + i * 2.1) * 0.07 + Math.sin(t * 23 + i) * 0.04;
  glow(g, x, y - 10 * k, 70 * k, '255,160,60', 0.22);
  glow(g, x, y - 10 * k, 22 * k, '255,200,110', 0.55);
  g.save(); g.translate(x, y); g.transform(1, 0, -lean, f, 0, 0);
  g.beginPath(); g.moveTo(0, -28 * k);
  g.bezierCurveTo(4 * k, -18 * k, 8 * k, -10 * k, 5 * k, -4 * k); g.quadraticCurveTo(0, 2 * k, -5 * k, -4 * k); g.bezierCurveTo(-8 * k, -11 * k, -2 * k, -18 * k, 0, -28 * k);
  g.fillStyle = lin(g, 0, -28 * k, 0, 0, ['rgba(255,120,30,.75)', '#ffc04d', '#fff6cf', '#7d8cff']); g.fill();
  oval(g, 0, -8 * k, 2.4 * k, 6 * k, '#fffdf0');
  g.restore();
}

export const CANDLES = [[-62, -10, 36], [-31, -19, 44], [0, -23, 50], [31, -19, 43], [62, -10, 37]];

// Side view cake, plate centre at (0,0), about 200 wide. Cached once.
export function makeSideCake(candles = true) {
  const S = 3, c = document.createElement('canvas'); c.width = 300 * S; c.height = 220 * S;
  const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, 150 * S, 160 * S);
  const r = rng(11), R = 96, e = 24, by = 0, top = -86;
  oval(g, 0, 16, R * 1.26, e * 1.2, lin(g, -R, 0, R, 0, ['#7a5a26', '#ffe7a8', '#c39a4f', '#62461a']));
  oval(g, 0, 12, R * 1.2, e * 1.1, rad(g, 0, 0, 30, R * 1.3, ['#fff1c9', '#c9a25a']));
  const band = (a, b, f) => { g.beginPath(); g.moveTo(-R, a); g.ellipse(0, a, R, e, 0, Math.PI, 0, true); g.lineTo(R, b); g.ellipse(0, b, R, e, 0, 0, Math.PI); g.closePath(); g.fillStyle = f; g.fill(); };
  const side = (cs) => lin(g, -R, 0, R, 0, cs);
  band(top, by, side(['#8a4f26', '#e3a85e', '#f6c67d', '#d8964f', '#7a421f']));
  g.save(); g.clip();
  for (let i = 0; i < 800; i++) oval(g, -R + r() * 2 * R, top + r() * 110, 0.4 + r(), 0.4 + r() * 0.8, r() < 0.5 ? 'rgba(105,52,18,.25)' : 'rgba(255,232,180,.3)');
  g.restore();
  const cream = side(['#b09a9a', '#fff3e4', '#fffaf0', '#eeddd0', '#9a8288']), jam = side(['#1f0d33', '#5b2a78', '#6d3590', '#48206a', '#1a0a2c']);
  [[top + 27, cream, 8], [top + 31, jam, 4], [top + 55, cream, 8], [top + 59, jam, 4], [by - 3, cream, 5]].forEach(([y, f, h]) => band(y, y + h, f));
  g.beginPath(); g.moveTo(-R - 1.5, top); g.ellipse(0, top, R + 1.5, e + 1.5, 0, Math.PI, 0);
  const N = 14, p = [];
  for (let i = 0; i <= N; i++) { const a = (i * Math.PI) / N; p.push([(R + 1.5) * Math.cos(a), top + (e + 1.5) * Math.sin(a)]); }
  const drips = [];
  for (let i = 0; i < N; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[i + 1], mx = (x0 + x1) / 2, my = (y0 + y1) / 2, d = 8 + r() * 24, w = Math.abs(x1 - x0);
    g.bezierCurveTo(x0 - w * 0.25, y0 + 6, mx + w * 0.3, my + 2, mx + w * 0.22, my + d);
    g.bezierCurveTo(mx + w * 0.2, my + d + w * 0.34, mx - w * 0.3, my + d + w * 0.34, mx - w * 0.22, my + d);
    g.bezierCurveTo(mx - w * 0.3, my + 2, x1 + w * 0.25, y1 + 6, x1, y1);
    drips.push([mx - w * 0.08, my + 5, my + d]);
  }
  g.fillStyle = side(['#24103f', '#6b3a9c', '#8a54bb', '#5d2e8a', '#1e0c35']); g.fill();
  g.strokeStyle = 'rgba(225,200,255,.45)'; g.lineWidth = 1.6; g.lineCap = 'round';
  drips.forEach(([x, a, b]) => { g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.stroke(); });
  oval(g, 0, top, R, e, rad(g, -30, top - 8, 4, R * 1.2, ['#9a62cc', '#562684', '#2b124a']));
  (candles ? CANDLES : []).forEach(([x, dy, len]) => {
    const y = top + dy;
    g.fillStyle = lin(g, x - 3, 0, x + 3, 0, ['#b9a58c', '#fff5df', '#c7ae8e']); g.fillRect(x - 3, y - len, 6, len);
    g.strokeStyle = '#c99a45'; g.lineWidth = 1.3;
    for (let k = y - len + 7; k < y - 4; k += 9) { g.beginPath(); g.moveTo(x - 3, k + 3); g.lineTo(x + 3, k); g.stroke(); }
    g.strokeStyle = '#2a1a10'; g.beginPath(); g.moveTo(x, y - len); g.lineTo(x + 0.6, y - len - 5); g.stroke();
  });
  const B = [];
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 0.25 + Math.sqrt(r()) * 0.62, x = Math.cos(a) * d * R, y = top + Math.sin(a) * d * e; if (y > top - 10) B.push([x, y - r() * 5, 7 + r() * 5]); }
  B.sort((a, b) => a[1] - b[1]).forEach(([x, y, s]) => berry(g, x, y, s, r));
  for (let i = 0; i < 13; i++) { const a = (Math.PI * (i + 0.5)) / 13; berry(g, Math.cos(a) * R * 1.07, by + Math.sin(a) * e * 1.07 + 2, 6 + (i % 3) * 1.6, r); }
  return { img: c, draw: (ctx) => ctx.drawImage(c, -150, -160, 300, 220), tips: CANDLES.map(([x, dy, len]) => [x + 0.6, top + dy - len - 3]) };
}

// Her, facing him, in a chunky winter sweater. Origin = cake plate centre.
const KNIT = '#efe3cf', KNIT_SHADE = '#cdb99c', KNIT_LINE = 'rgba(150,120,90,.35)';

// A long sweater sleeve from the shoulder to a ribbed cuff at the wrist.
export function arm(g, look, d, elbow, wrist) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); g.moveTo(d * 72, -130); g.quadraticCurveTo(elbow[0], elbow[1], wrist[0], wrist[1]); };
  g.strokeStyle = KNIT_SHADE; g.lineWidth = 46; path(); g.stroke();
  g.strokeStyle = KNIT; g.lineWidth = 40; path(); g.stroke();
  const a = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]);
  g.save(); g.translate(wrist[0], wrist[1]); g.rotate(a);
  g.fillStyle = KNIT_SHADE; g.beginPath(); g.roundRect(-8, -20, 22, 40, 8); g.fill();
  g.strokeStyle = KNIT_LINE; g.lineWidth = 2;
  [-12, -4, 4, 12].forEach((y) => { g.beginPath(); g.moveTo(-6, y); g.lineTo(12, y); g.stroke(); });
  g.restore();
}

function cable(g, x, y0, y1) {
  g.strokeStyle = KNIT_LINE; g.lineWidth = 2.5; g.lineCap = 'round';
  for (let y = y0; y < y1; y += 18) {
    g.beginPath(); g.moveTo(x - 7, y); g.bezierCurveTo(x - 7, y + 9, x + 7, y + 9, x + 7, y + 18); g.stroke();
    g.beginPath(); g.moveTo(x + 7, y); g.bezierCurveTo(x + 7, y + 9, x - 7, y + 9, x - 7, y + 18); g.stroke();
  }
}

export function drawHer(g, look, lit, t, cheer, part, face = {}) {
  const skin = look.skin, hair = look.hair;
  if (part === 'body') {
    oval(g, 0, -272, 60, 58, hair);
    g.fillStyle = skin; g.fillRect(-17, -215, 34, 34);
    g.beginPath(); g.moveTo(-58, -268);
    g.bezierCurveTo(-92, -250, -76, -196, -96, -150); g.bezierCurveTo(-70, -132, -40, -150, -30, -176);
    g.lineTo(30, -176); g.bezierCurveTo(40, -150, 70, -132, 96, -150); g.bezierCurveTo(76, -196, 92, -250, 58, -268);
    g.fillStyle = hair; g.fill();
    // plaid pyjama bottoms
    g.fillStyle = '#7a3b46'; g.fillRect(-92, 90, 184, 530);
    g.fillStyle = 'rgba(255,235,220,.18)';
    for (let x = -80; x < 90; x += 34) g.fillRect(x, 90, 9, 530);
    for (let y = 120; y < 620; y += 34) g.fillRect(-92, y, 184, 9);
    // oversized cable-knit sweater
    const body = () => {
      g.beginPath(); g.moveTo(-28, -182); g.bezierCurveTo(-70, -172, -96, -160, -98, -112);
      g.bezierCurveTo(-92, -40, -110, 40, -106, 118); g.quadraticCurveTo(0, 138, 106, 118);
      g.bezierCurveTo(110, 40, 92, -40, 98, -112); g.bezierCurveTo(96, -160, 70, -172, 28, -182); g.closePath();
    };
    body(); g.fillStyle = lin(g, -100, -170, 100, 130, ['#f8efdf', KNIT, KNIT_SHADE]); g.fill();
    g.save(); body(); g.clip(); [-58, -28, 28, 58].forEach((x) => cable(g, x, -160, 110));
    g.fillStyle = KNIT_SHADE; g.fillRect(-120, 104, 240, 40);
    g.strokeStyle = KNIT_LINE; g.lineWidth = 2; for (let x = -105; x < 110; x += 10) { g.beginPath(); g.moveTo(x, 104); g.lineTo(x, 140); g.stroke(); }
    g.restore();
    // folded turtleneck
    g.fillStyle = KNIT_SHADE; g.beginPath(); g.roundRect(-36, -196, 72, 26, 12); g.fill();
    g.strokeStyle = KNIT_LINE; g.lineWidth = 2; for (let x = -28; x <= 28; x += 8) { g.beginPath(); g.moveTo(x, -192); g.lineTo(x, -174); g.stroke(); }
    if (!face.noArms) [-1, 1].forEach((d) => arm(g, look, d, [d * 170, -30], [d * 118, 28]));
    g.save(); g.translate(0, -254); g.rotate(Math.sin(t * 1.3) * 0.03 - 0.05);
    g.beginPath(); g.moveTo(-50, -12); g.bezierCurveTo(-52, 36, -22, 58, 0, 58); g.bezierCurveTo(22, 58, 52, 36, 50, -12); g.bezierCurveTo(50, -68, -50, -68, -50, -12);
    g.fillStyle = skin; g.fill();
    oval(g, -30, 20, 13, 8, 'rgba(226,90,100,.35)'); oval(g, 30, 20, 13, 8, 'rgba(226,90,100,.35)');
    g.strokeStyle = '#2a1712'; g.lineCap = 'round';
    g.lineWidth = 3; [-21, 21].forEach((x) => { g.beginPath(); g.moveTo(x - 11, -16); g.quadraticCurveTo(x, -23, x + 11, -16); g.stroke(); });
    const blink = cheer || (t % 3.6) > 3.46;
    [-21, 21].forEach((x) => {
      if (blink) { g.lineWidth = 3; g.beginPath(); g.arc(x, 5, 8, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
      else { oval(g, x, 0, 5.6, 7, '#2a1712'); oval(g, x - 1.8, -2.6, 2, 2, '#fff'); }
    });
    g.strokeStyle = look.glasses; g.lineWidth = 2;
    [-21, 21].forEach((x) => { g.beginPath(); g.roundRect(x - 16, -12, 32, 26, 9); g.stroke(); });
    g.beginPath(); g.moveTo(-5, -2); g.quadraticCurveTo(0, -6, 5, -2); g.stroke();
    g.strokeStyle = 'rgba(150,80,60,.55)'; g.beginPath(); g.moveTo(1, 6); g.quadraticCurveTo(6, 17, -2, 19); g.stroke();
    if (face.open) { oval(g, 0, 37, 13, 14, '#7a2638'); oval(g, 0, 44, 8, 5, '#e0788a'); }
    else { g.beginPath(); g.moveTo(-17, 29); g.quadraticCurveTo(0, cheer ? 56 : 46, 17, 29); g.quadraticCurveTo(0, 35, -17, 29); g.fillStyle = '#8c2f42'; g.fill();
    g.beginPath(); g.moveTo(-13, 30.5); g.quadraticCurveTo(0, 37, 13, 30.5); g.quadraticCurveTo(0, 33, -13, 30.5); g.fillStyle = '#fff6ee'; g.fill(); }
    if (face.cream) { oval(g, 3, 17, 11, 8, '#fffaf2'); oval(g, -4, 14, 6, 5, '#fffaf2'); oval(g, 9, 13, 5, 6, '#fff'); oval(g, 27, 22, 7, 5, '#fffaf2'); }
    [-1, 1].forEach((d) => {
      g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(d * 40, -66, d * 66, -36, d * 58, 14); g.bezierCurveTo(d * 62, 36, d * 66, 50, d * 76, 62);
      g.bezierCurveTo(d * 52, 58, d * 46, 34, d * 48, 6); g.bezierCurveTo(d * 46, -18, d * 22, -34, 0, -56); g.fillStyle = hair; g.fill();
    });
    g.restore();
    glow(g, 0, -150, 150, '255,170,110', 0.07 * lit);
  } else {
    [-1, 1].forEach((d) => {
      g.save(); g.translate(d * 118, 28); g.rotate(d > 0 ? 2.75 : 0.4); g.fillStyle = KNIT_SHADE; g.beginPath(); g.roundRect(-8, -20, 24, 40, 8); g.fill(); g.restore();
      for (let i = 0; i < 4; i++) oval(g, d * (96 - i * 12), 34 + Math.abs(i - 1.5) * 1.5, 6.5, 11, skin, d * 0.25);
    });
  }
}

// Angle ranges removed from the front of the cake, in order (PI / 2 faces him).
export const GAPS = [[1.36, 1.78], [1.78, 2.2], [0.94, 1.36], [2.2, 2.62], [0.52, 0.94]];

const rim = (a, y) => [96 * Math.cos(a), y + 24 * Math.sin(a)];

// Draws the cake with the sector a0..a1 cut out, showing the layered inside.
export function drawCutCake(g, cake, a0, a1) {
  const arc = (y, from, to) => { for (let i = 0; i <= 16; i++) g.lineTo(...rim(from + ((to - from) * i) / 16, y)); };
  const hole = () => { g.moveTo(0, -90); arc(-87, a0, a1); arc(2, a1, a0); g.lineTo(...rim(a0, -87)); g.closePath(); };
  g.save(); g.beginPath(); g.rect(-160, -170, 320, 240); hole(); g.clip('evenodd'); cake.draw(g); g.restore();
  // plate showing through, with crumbs
  g.beginPath(); g.moveTo(0, 0); arc(0, a0, a1); g.closePath(); g.fillStyle = '#e8cf93'; g.fill();
  const r = rng(8);
  for (let i = 0; i < 16; i++) { const a = a0 + r() * (a1 - a0), d = 0.3 + r() * 0.65; oval(g, 96 * d * Math.cos(a), 24 * d * Math.sin(a), 1 + r() * 2, 0.8 + r(), '#c98f4c'); }
  // the two inner walls
  [a0, a1].forEach((a) => {
    const [x, dy] = rim(a, 0);
    const strip = (from, to, color) => { g.beginPath(); g.moveTo(0, -86 + from); g.lineTo(x, -86 + dy + from); g.lineTo(x, -86 + dy + to); g.lineTo(0, -86 + to); g.closePath(); g.fillStyle = color; g.fill(); };
    strip(0, 86, '#f2c078');
    [[0, 7, '#6b3a9c'], [27, 35, '#fff5e8'], [35, 39, '#6d3590'], [55, 63, '#fff5e8'], [63, 67, '#6d3590'], [82, 86, '#fff5e8']].forEach(([from, to, c]) => strip(from, to, c));
    if (Math.cos(a) < 0) strip(0, 86, 'rgba(70,30,25,.22)');
    g.strokeStyle = 'rgba(70,25,40,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -86); g.lineTo(0, 0); g.moveTo(x, -86 + dy); g.lineTo(x, dy); g.stroke();
  });
}

// One slice on a little plate, centred at (0,0), with a fork.
export function drawSlice(g, seed) {
  const r = rng(seed);
  oval(g, 0, 34, 66, 17, 'rgba(0,0,0,.35)');
  oval(g, 0, 28, 64, 17, '#fff7ee'); oval(g, 0, 27, 50, 12, '#eadbd2');
  const face = (x0, x1, lift, shade) => {
    const band = (a, b, c) => { g.beginPath(); g.moveTo(x0, a); g.lineTo(x1, a + lift); g.lineTo(x1, b + lift); g.lineTo(x0, b); g.closePath(); g.fillStyle = c; g.fill(); };
    band(-26, 26, '#efbd74'); band(-10, -3, '#fff5e8'); band(-3, 2, '#6d3590'); band(10, 17, '#fff5e8'); band(17, 21, '#6d3590');
    if (shade) band(-26, 26, 'rgba(80,35,20,.28)');
  };
  face(-34, 16, 4, false); face(16, 40, -12, true);
  g.beginPath(); g.moveTo(-34, -26); g.lineTo(16, -22); g.lineTo(40, -34); g.closePath(); g.fillStyle = '#7b46ab'; g.fill();
  g.strokeStyle = '#6b3a9c'; g.lineWidth = 6; g.lineCap = 'round';
  [[-34, -26], [-18, -25], [2, -23], [16, -22]].forEach(([x, y], i) => { g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 1, y + 6 + (i % 2) * 9); g.stroke(); });
  g.beginPath(); g.moveTo(-34, -26); g.lineTo(16, -22); g.stroke();
  berry(g, 6, -35, 10, r); berry(g, 24, -35, 8, r); berry(g, -10, -31, 7, r);
  g.strokeStyle = '#d9b66a'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(50, 36); g.lineTo(72, 14); g.stroke();
  g.lineWidth = 1.8; [-4, 0, 4].forEach((o) => { g.beginPath(); g.moveTo(50 + o * 0.7, 36 + o * 0.7); g.lineTo(41 + o, 45 + o * 0.2); g.stroke(); });
}

export function drawKnife(g, x, y, tilt) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  g.beginPath(); g.moveTo(-4, 0); g.lineTo(5, 0); g.lineTo(5, 66); g.quadraticCurveTo(1, 80, -4, 70); g.closePath();
  g.fillStyle = lin(g, -4, 0, 5, 0, ['#8f97a8', '#ffffff', '#c2c9d6']); g.fill();
  g.fillStyle = '#ff7f9c'; g.beginPath(); g.roundRect(-6, -30, 13, 31, 5); g.fill();
  g.restore();
}
