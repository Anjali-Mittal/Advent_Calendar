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
export function makeSideCake() {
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
  CANDLES.forEach(([x, dy, len]) => {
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

// Her, facing him, holding the cake. Origin = cake plate centre.
export function drawHer(g, look, lit, t, cheer, part) {
  const skin = look.skin, hair = look.hair, dress = look.dress;
  if (part === 'body') {
    // neck and hair behind
    oval(g, 0, -272, 60, 58, hair);
    g.fillStyle = skin; g.fillRect(-17, -215, 34, 30);
    g.beginPath(); g.moveTo(-58, -268);
    g.bezierCurveTo(-92, -250, -76, -196, -96, -150); g.bezierCurveTo(-70, -132, -40, -150, -30, -176);
    g.lineTo(30, -176); g.bezierCurveTo(40, -150, 70, -132, 96, -150); g.bezierCurveTo(76, -196, 92, -250, 58, -268);
    g.fillStyle = hair; g.fill();
    // dress
    g.beginPath(); g.moveTo(-26, -176); g.bezierCurveTo(-94, -166, -100, -90, -92, 0); g.lineTo(-138, 620); g.lineTo(138, 620); g.lineTo(92, 0);
    g.bezierCurveTo(100, -90, 94, -166, 26, -176); g.closePath();
    g.fillStyle = lin(g, -110, -170, 110, 200, [dress, '#b45578', '#6d2c4c']); g.fill();
    g.fillStyle = skin; g.beginPath(); g.moveTo(-18, -196); g.lineTo(18, -196); g.lineTo(26, -172); g.quadraticCurveTo(0, -146, -26, -172); g.fill();
    g.strokeStyle = look.sash; g.lineWidth = 3; g.beginPath(); g.moveTo(-28, -173); g.quadraticCurveTo(0, -143, 28, -173); g.stroke();
    // head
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
    g.strokeStyle = 'rgba(150,80,60,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, 6); g.quadraticCurveTo(6, 17, -2, 19); g.stroke();
    // smile
    g.beginPath(); g.moveTo(-17, 29); g.quadraticCurveTo(0, cheer ? 56 : 46, 17, 29); g.quadraticCurveTo(0, 35, -17, 29); g.fillStyle = '#8c2f42'; g.fill();
    g.beginPath(); g.moveTo(-13, 30.5); g.quadraticCurveTo(0, 37, 13, 30.5); g.quadraticCurveTo(0, 33, -13, 30.5); g.fillStyle = '#fff6ee'; g.fill();
    oval(g, 0, -30, 3.2, 3.2, look.bindi);
    // fringe, centre parting
    [-1, 1].forEach((d) => {
      g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(d * 40, -66, d * 66, -36, d * 58, 14); g.bezierCurveTo(d * 62, 36, d * 66, 50, d * 76, 62);
      g.bezierCurveTo(d * 52, 58, d * 46, 34, d * 48, 6); g.bezierCurveTo(d * 46, -18, d * 22, -34, 0, -56); g.fillStyle = hair; g.fill();
      oval(g, d * 52, 24, 4, 4, look.sash); oval(g, d * 52, 36, 6, 8, look.sash);
    });
    g.strokeStyle = 'rgba(255,200,160,.18)'; g.lineWidth = 3; g.beginPath(); g.arc(-10, -24, 36, 3.6, 4.5); g.stroke();
    g.restore();
    // warm candlelight from below
    glow(g, 0, -150, 150, '255,150,70', 0.2 * lit);
  } else {
    // arms and hands in front of the plate
    g.lineCap = 'round'; g.lineJoin = 'round';
    [-1, 1].forEach((d) => {
      g.strokeStyle = dress; g.lineWidth = 34; g.beginPath(); g.moveTo(d * 68, -138); g.quadraticCurveTo(d * 150, -50, d * 130, 8); g.stroke();
      g.strokeStyle = skin; g.lineWidth = 21; g.beginPath(); g.moveTo(d * 130, 8); g.quadraticCurveTo(d * 118, 48, d * 82, 36); g.stroke();
      g.strokeStyle = look.sash; g.lineWidth = 3; [0, 6].forEach((o) => { g.beginPath(); g.moveTo(d * (112 - o), 28 + o); g.lineTo(d * (124 - o), 46 + o * 0.5); g.stroke(); });
      for (let i = 0; i < 4; i++) oval(g, d * (80 - i * 12), 33 + Math.abs(i - 1.5) * 1.5, 6.5, 11, skin, d * 0.25);
    });
  }
}

// Top-down cake, radius R, centred in a square sprite.
export function makeTopCake(R, dpr) {
  const S = R * 2.3, c = document.createElement('canvas'); c.width = c.height = Math.ceil(S * dpr);
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, (S * dpr) / 2, (S * dpr) / 2);
  const r = rng(31), k = R / 150;
  oval(g, 0, 0, R, R, rad(g, -50 * k, -60 * k, 10, R * 1.5, ['#9a62cc', '#54247f', '#2c124b']));
  for (let i = 0; i < 34; i++) {
    const a = (i * TAU) / 34, x = Math.cos(a) * (R - 9 * k), y = Math.sin(a) * (R - 9 * k);
    oval(g, x, y, 11 * k, 11 * k, rad(g, x - 3 * k, y - 3 * k, 1, 13 * k, ['#fffdf8', '#d9c3c0']));
  }
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU + r() * 0.2, d = R * (0.55 + r() * 0.27);
    if (i % 7 === 0) { g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a + 1); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(16 * k, -14 * k, 32 * k, 0); g.quadraticCurveTo(16 * k, 14 * k, 0, 0); g.fillStyle = '#5d9060'; g.fill(); g.restore(); }
    berry(g, Math.cos(a) * d, Math.sin(a) * d, (8 + r() * 8) * k, r);
  }
  for (let i = 0; i < 160; i++) oval(g, (r() - 0.5) * R * 1.5, (r() - 0.5) * R * 1.5, 0.8, 0.8, 'rgba(255,255,255,.75)');
  return { img: c, size: S };
}
