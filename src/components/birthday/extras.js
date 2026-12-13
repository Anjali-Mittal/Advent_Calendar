// The little moments after the cake is cut: feeding, cream, polaroid, gift, cuddle.
import { DEFAULT_LOOK } from '../scenes/SnowGlobe';
import { arm, berry, drawHer, drawSlice, ease, glow, oval, rng } from './draw';

const HIS = DEFAULT_LOOK.his, HER = DEFAULT_LOOK.her, SHIRT = '#33546b';

export function heart(g, x, y, s, c) {
  g.beginPath(); g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.4);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  g.fillStyle = c; g.fill();
}

function hearts(g, x, y, u, t, n = 9) {
  for (let i = 0; i < n; i++) {
    const p = (t * 0.45 + i / n) % 1;
    g.save(); g.globalAlpha = 1 - p;
    heart(g, x + Math.sin(i * 2.4 + t) * (30 + 90 * p) * u, y - p * 170 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffb3c6');
    g.restore();
  }
}

// Him, head and shoulders. Origin = middle of the face.
function drawHim(g, happy) {
  g.fillStyle = SHIRT; g.beginPath(); g.moveTo(-30, 48); g.bezierCurveTo(-100, 56, -108, 110, -112, 260); g.lineTo(112, 260); g.bezierCurveTo(108, 110, 100, 56, 30, 48); g.fill();
  g.fillStyle = HIS.skin; g.fillRect(-19, 40, 38, 28);
  oval(g, -50, 4, 9, 13, HIS.skin); oval(g, 50, 4, 9, 13, HIS.skin);
  oval(g, 0, 0, 50, 58, HIS.skin);
  g.beginPath(); g.moveTo(-52, 2); g.bezierCurveTo(-66, -70, -20, -82, 10, -72); g.bezierCurveTo(52, -78, 66, -36, 51, 2); g.bezierCurveTo(46, -26, 36, -38, 24, -40); g.bezierCurveTo(0, -24, -30, -34, -42, -28); g.closePath(); g.fillStyle = HIS.hair; g.fill();
  g.strokeStyle = HIS.hair; g.lineCap = 'round'; g.lineWidth = 3.5;
  [-20, 20].forEach((x) => { g.beginPath(); g.moveTo(x - 10, -15); g.lineTo(x + 10, -16); g.stroke(); });
  [-20, 20].forEach((x) => {
    if (happy) { g.beginPath(); g.arc(x, 4, 8, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } else oval(g, x, 0, 5, 6, '#22160f');
  });
  g.strokeStyle = HIS.glasses; g.lineWidth = 2.5;
  [-20, 20].forEach((x) => { g.beginPath(); g.roundRect(x - 15, -11, 30, 24, 7); g.stroke(); });
  g.beginPath(); g.moveTo(-5, -2); g.lineTo(5, -2); g.stroke();
  g.beginPath(); g.moveTo(-15, 28); g.quadraticCurveTo(0, 45, 15, 28); g.closePath(); g.fillStyle = '#7a2b34'; g.fill();
  g.fillStyle = '#fff6ee'; g.fillRect(-9, 29, 18, 4);
  oval(g, -28, 18, 10, 6, 'rgba(220,90,80,.28)'); oval(g, 28, 18, 10, 6, 'rgba(220,90,80,.28)');
}

export const portrait = (w, h, u) => ({ x: w / 2, y: h * 0.68, sc: u * 1.2 });
export const mouthAt = (w, h, u) => { const p = portrait(w, h, u); return [p.x, p.y - 217 * p.sc]; };
export const noseAt = (w, h, u) => { const p = portrait(w, h, u); return [p.x, p.y - 240 * p.sc]; };

// Her, close up, leaning in.
function herClose(env, face, happy, dy = 0) {
  const { g, w, h, u, t } = env, p = portrait(w, h, u);
  g.save(); g.translate(p.x, p.y + dy); g.scale(p.sc, p.sc);
  drawHer(g, HER, 0, t, happy, 'body', { ...face, noArms: true });
  [-1, 1].forEach((d) => { arm(g, HER, d, [d * 140, -20], [d * 70, 40]); oval(g, d * 54, 40, 15, 12, HER.skin); });
  g.restore();
}

function forkHand(g, x, y, u, loaded) {
  g.save(); g.lineCap = 'round';
  g.strokeStyle = SHIRT; g.lineWidth = 54 * u; g.beginPath(); g.moveTo(x + 210 * u, y + 330 * u); g.lineTo(x + 66 * u, y + 96 * u); g.stroke();
  g.strokeStyle = '#d9b66a'; g.lineWidth = 6 * u; g.beginPath(); g.moveTo(x + 6 * u, y + 8 * u); g.lineTo(x + 52 * u, y + 76 * u); g.stroke();
  oval(g, x + 56 * u, y + 84 * u, 20 * u, 17 * u, HIS.skin, 0.9);
  if (loaded) {
    g.fillStyle = '#efbd74'; g.beginPath(); g.roundRect(x - 17 * u, y - 13 * u, 34 * u, 26 * u, 5 * u); g.fill();
    g.fillStyle = '#fff5e8'; g.fillRect(x - 17 * u, y - 3 * u, 34 * u, 5 * u);
    g.fillStyle = '#7b46ab'; g.fillRect(x - 17 * u, y - 13 * u, 34 * u, 7 * u);
    berry(g, x, y - 17 * u, 9 * u, rng(4));
  }
  g.restore();
}

export function feedScene(env, finger, eatenFor) {
  const { g, w, h, u, t } = env, eaten = eatenFor !== null;
  const [mx, my] = mouthAt(w, h, u);
  const rest = [w * 0.6, h * 0.66];
  const at = eaten ? [mx, my] : finger || [rest[0], rest[1] + Math.sin(t * 2) * 5 * u];
  const near = Math.hypot(at[0] - mx, at[1] - my) < 120 * u;
  herClose(env, { open: !eaten && near }, eaten, eaten ? Math.abs(Math.sin(eatenFor * 9)) * -5 * u : 0);
  if (!eaten) forkHand(g, at[0], at[1], u, true);
  else {
    const e = ease(eatenFor / 0.6);
    forkHand(g, mx + (rest[0] - mx) * e, my + (rest[1] - my) * e, u, false);
    hearts(g, w / 2, my, u, eatenFor);
  }
}

export function smearScene(env, finger, smearedFor) {
  const { g, w, h, u } = env, done = smearedFor !== null;
  const [nx, ny] = noseAt(w, h, u);
  const giggle = done && smearedFor < 2.2 ? Math.sin(smearedFor * 26) * 4 * u : 0;
  g.save(); g.translate(giggle, 0); herClose(env, { cream: done }, done); g.restore();
  if (done) { hearts(g, w / 2, ny, u, smearedFor, 5); return; }
  const [x, y] = finger || [w * 0.74, h * 0.68];
  g.save(); g.lineCap = 'round';
  g.strokeStyle = SHIRT; g.lineWidth = 52 * u; g.beginPath(); g.moveTo(x + 200 * u, y + 320 * u); g.lineTo(x + 50 * u, y + 72 * u); g.stroke();
  g.strokeStyle = HIS.skin; g.lineWidth = 19 * u; g.beginPath(); g.moveTo(x + 36 * u, y + 54 * u); g.lineTo(x + 5 * u, y + 8 * u); g.stroke();
  oval(g, x + 42 * u, y + 62 * u, 27 * u, 23 * u, HIS.skin, 0.9);
  oval(g, x, y, 14 * u, 12 * u, '#fffaf2'); oval(g, x - 4 * u, y - 7 * u, 7 * u, 9 * u, '#fff');
  g.restore();
  glow(g, nx, ny, 26 * u, '255,255,255', 0.25 + 0.2 * Math.sin(env.t * 4));
}

// The photo itself, drawn once; also what he downloads.
export function makePhoto(caption) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 780;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, 640, 780);
  g.save(); g.beginPath(); g.rect(34, 34, 572, 600); g.clip();
  g.fillStyle = '#2a1524'; g.fillRect(34, 34, 572, 600);
  glow(g, 320, 420, 420, '190,110,70', 0.6);
  for (let i = 1; i < 11; i++) { const q = i / 11, x = 34 + 572 * q, y = 62 + 220 * q * (1 - q); glow(g, x, y, 40, '255,190,100', 0.7); oval(g, x, y, 5, 7, '#ffe9b0'); }
  g.save(); g.translate(430, 362); g.rotate(-0.05); g.scale(1.75, 1.75); drawHim(g, true); g.restore();
  g.save(); g.translate(225, 852); g.scale(1.75, 1.75); drawHer(g, HER, 0, 1, true, 'body', { cream: true }); g.restore();
  g.save(); g.translate(320, 604); g.scale(1.6, 1.6); drawSlice(g, 6); g.restore();
  g.restore();
  g.fillStyle = '#4a2a50'; g.textAlign = 'center'; g.font = "italic 40px 'Playfair Display', Georgia, serif"; g.fillText(caption, 320, 722, 570);
  return c;
}

export function photoScene(env, photo, shotFor) {
  const { g, w, h, u, t } = env;
  if (shotFor === null) {
    g.strokeStyle = 'rgba(255,240,215,.85)'; g.lineWidth = 3; g.lineCap = 'round';
    const x0 = w * 0.08, x1 = w * 0.92, y0 = h * 0.2, y1 = h * 0.76, l = 30 * u;
    g.save(); g.translate(w * 0.62, h * 0.47); g.scale(u * 0.95, u * 0.95); drawHim(g, true); g.restore();
    g.save(); g.translate(w * 0.37, h * 0.5 + 254 * u * 0.95 + Math.sin(t * 2) * 3); g.scale(u * 0.95, u * 0.95); drawHer(g, HER, 0, t, false, 'body', { cream: true }); g.restore();
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, a, b]) => { g.beginPath(); g.moveTo(x + a * l, y); g.lineTo(x, y); g.lineTo(x, y + b * l); g.stroke(); });
    return;
  }
  const e = ease(shotFor / 1.1), pw = Math.min(w * 0.8, h * 0.45), ph = pw * (780 / 640);
  g.save(); g.translate(w / 2, h * 0.46 - (1 - e) * h * 0.8); g.rotate(-0.05 + (1 - e) * 0.4);
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; g.shadowOffsetY = 16;
  g.drawImage(photo, -pw / 2, -ph / 2, pw, ph);
  g.restore();
  if (shotFor < 0.5) { g.fillStyle = `rgba(255,255,255,${1 - shotFor * 2})`; g.fillRect(0, 0, w, h); }
}

export function giftScene(env, openFor) {
  const { g, w, h, u, t } = env, open = openFor !== null, e = open ? ease(openFor / 0.8) : 0;
  const x = w / 2, y = h * 0.6, s = u * 1.3;
  g.fillStyle = '#4a2a36'; g.fillRect(0, y + 82 * s, w, h);
  if (open) glow(g, x, y - 20 * s, 210 * u, '255,210,130', 0.75 * e);
  g.save(); g.translate(x, y); g.scale(s, s);
  if (!open) g.rotate(Math.sin(t * 9) * 0.035 * Math.max(0, Math.sin(t * 1.7)));
  oval(g, 0, 84, 92, 13, 'rgba(0,0,0,.4)');
  g.fillStyle = '#7d8fe0'; g.beginPath(); g.roundRect(-70, -16, 140, 100, 8); g.fill();
  g.fillStyle = '#ffd66b'; g.fillRect(-13, -16, 26, 100);
  g.save(); g.translate(e * 60, -e * 130); g.rotate(e * 0.5);
  g.fillStyle = '#93a6f2'; g.beginPath(); g.roundRect(-80, -42, 160, 32, 6); g.fill();
  g.fillStyle = '#ffd66b'; g.fillRect(-13, -42, 26, 32);
  [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, -42); g.bezierCurveTo(d * 66, -96, d * 60, -28, 0, -42); g.fill(); });
  g.restore(); g.restore();
  if (open) hearts(g, x, y - 20 * s, u, openFor, 7);
}

// Both of them on the couch under one blanket.
export function cuddleScene(env, forSec) {
  const { g, w, h, u, t } = env;
  const x = w / 2, y = h * 0.6, breathe = Math.sin(t * 1.5) * 2.5;
  g.save(); g.globalAlpha = ease(forSec / 1.2);
  g.translate(x, y); g.scale(u, u);
  g.fillStyle = '#6d3f55'; g.beginPath(); g.roundRect(-205, -130, 410, 260, 60); g.fill();
  g.fillStyle = '#7d4a63'; g.beginPath(); g.roundRect(-192, -115, 186, 200, 40); g.fill(); g.beginPath(); g.roundRect(6, -115, 186, 200, 40); g.fill();
  g.save(); g.translate(52, -92 + breathe); g.scale(1.02, 1.02); drawHim(g, true); g.restore();
  // she leans her head on his shoulder
  g.save(); g.translate(-44, 40 + breathe); g.rotate(0.22); g.translate(0, 0); g.scale(0.92, 0.92);
  g.translate(0, 162); g.beginPath(); g.rect(-200, -520, 400, 560); g.clip(); drawHer(g, HER, 0, 1, true, 'body', {}); g.restore();
  // blanket
  const blanket = () => { g.beginPath(); g.moveTo(-200, 56); g.bezierCurveTo(-110, 20, -40, 80, 20, 56); g.bezierCurveTo(90, 30, 140, 70, 200, 48); g.lineTo(215, 250); g.quadraticCurveTo(0, 280, -215, 250); g.closePath(); };
  blanket(); g.fillStyle = '#b8535f'; g.fill();
  g.save(); blanket(); g.clip(); g.fillStyle = 'rgba(255,232,215,.2)';
  for (let i = -210; i < 220; i += 46) g.fillRect(i, 0, 12, 300);
  for (let j = 60; j < 290; j += 46) g.fillRect(-220, j, 440, 12);
  g.restore();
  g.fillStyle = '#5d3447'; [-222, 176].forEach((ax) => { g.beginPath(); g.roundRect(ax, 40, 46, 230, 22); g.fill(); });
  g.save(); g.translate(8, 96); g.scale(1.1, 1.1); drawSlice(g, 2); g.restore();
  oval(g, -26, 120, 15, 12, HER.skin); oval(g, 46, 122, 16, 13, HIS.skin);
  g.restore();
  hearts(g, x + 4 * u, y - 140 * u, u, t * 0.55, 5);
}
