// The two of us, dressed for the tree and for the stars.
import { oval } from '../birthday/draw';
import { HER, HIS, box, herHead, hisHead, limb } from './people';

function band(g, y, half, color) {
  g.beginPath();
  for (let i = 0; i <= 10; i++) g.lineTo(-half + (i * half) / 5, y + (i % 2 ? -9 : 9));
  g.strokeStyle = color; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
  for (let i = -2; i <= 2; i++) oval(g, (i * half) / 2.6, y + 30, 5, 5, color);
}

// Christmas jumpers. (x, feet) is the floor under them; reach is where one hand goes, in screen units.
// outfit: { main, shade, legs, pattern: 'band'|'buttons'|'puff'|'stripes', trim, hat: 'santa'|'beanie'|'earmuffs'|'bobble'|'none', hatColor, scarf }
export const OUTFITS = {
  her: [
    { main: '#c8354c', shade: '#a5273d', pattern: 'band', hat: 'santa' },
    { main: '#2e5f8f', shade: '#22496f', legs: '#2c2f45', pattern: 'buttons', trim: '#f3e6d4', hat: 'beanie', hatColor: '#f3e6d4', scarf: '#c8354c' },
    { main: '#f2d98a', shade: '#d9b95e', legs: '#4a3a58', pattern: 'puff', hat: 'earmuffs', hatColor: '#e0597a', scarf: '#ffffff' },
    { main: '#7a4bb0', shade: '#5f3790', legs: '#2c2f45', pattern: 'stripes', trim: '#ffd1e0', hat: 'bobble', hatColor: '#ffd1e0', scarf: '#ffd1e0' },
  ],
  him: [
    { main: '#2f6b55', shade: '#245443', pattern: 'band', hat: 'none' },
    { main: '#8a3a2c', shade: '#6d2d22', legs: '#2f3a4a', pattern: 'buttons', trim: '#e8cfa0', hat: 'beanie', hatColor: '#2f3a4a', scarf: '#e8cfa0' },
    { main: '#3d7fa8', shade: '#2e6384', legs: '#2f3236', pattern: 'puff', hat: 'earmuffs', hatColor: '#2f3236', scarf: '#f2b53c' },
    { main: '#d9d4c8', shade: '#b9b3a4', legs: '#34517a', pattern: 'stripes', trim: '#c8354c', hat: 'bobble', hatColor: '#c8354c', scarf: '#c8354c' },
  ],
};

export function standing(g, who, x, feet, s, t, { happy = false, reach = null, arms = true, outfit = null } = {}) {
  const her = who === 'her';
  const look = her ? HER : HIS;
  const O = outfit || {};
  const [main, shade] = [O.main || (her ? '#c8354c' : '#2f6b55'), O.shade || (her ? '#a5273d' : '#245443')];
  const legs = O.legs || (her ? '#39405f' : '#3a3438');
  const pattern = O.pattern || 'band', hat = O.hat || (her ? 'santa' : 'none');
  const y = feet - 390 * s; // middle of the face
  const side = reach && reach[0] < x ? -1 : 1;
  g.save(); g.translate(x, y); g.scale(s, s);
  [-1, 1].forEach((d) => {
    limb(g, [[d * 30, 225], [d * 32, 300], [d * 32, 368]], 48, legs);
    box(g, d * 32 - 30, 354, 60, 38, 17, her ? '#f3e6d4' : '#5a3a2c');
  });
  box(g, -16, 40, 32, 34, 10, look.skin);
  box(g, -72, 62, 144, 190, [50, 50, 22, 22], main);
  box(g, -68, 232, 136, 20, 10, shade);
  if (pattern === 'band') band(g, 140, 68, '#fff3e4');
  if (pattern === 'buttons') { g.beginPath(); g.moveTo(-26, 62); g.lineTo(0, 110); g.lineTo(26, 62); g.strokeStyle = O.trim; g.lineWidth = 10; g.lineJoin = 'round'; g.stroke(); box(g, -3, 110, 6, 140, 2, shade); [130, 170, 210].forEach((yy) => oval(g, 0, yy, 7, 7, O.trim)); }
  if (pattern === 'puff') { g.strokeStyle = shade; g.lineWidth = 5; [112, 150, 188, 226].forEach((yy) => { g.beginPath(); g.moveTo(-70, yy); g.quadraticCurveTo(0, yy + 8, 70, yy); g.stroke(); }); }
  if (pattern === 'stripes') { g.fillStyle = O.trim; [110, 150, 190].forEach((yy) => g.fillRect(-72, yy, 144, 14)); }
  if (arms) [-1, 1].forEach((d) => {
    const up = reach && d === side;
    const hand = up ? [(reach[0] - x) / s, (reach[1] - y) / s] : [d * 96, 218];
    const elbow = up ? [d * 118, Math.min(140, (hand[1] + 100) / 2 + 30)] : [d * 102, 150];
    limb(g, [[d * 58, 98], elbow, hand], 32, shade);
    oval(g, hand[0], hand[1], 17, 16, look.skin);
  });
  box(g, -30, 56, 60, 20, 10, shade);
  if (O.scarf) { box(g, -48, 54, 96, 26, 13, O.scarf); box(g, 14, 66, 28, 84, 12, O.scarf); }
  (her ? herHead : hisHead)(g, happy, t);
  const hc = O.hatColor || '#c8354c';
  if (hat === 'santa') { g.beginPath(); g.moveTo(-60, -36); g.bezierCurveTo(-40, -112, 40, -112, 84, -52); g.lineTo(58, -40); g.closePath(); g.fillStyle = '#c8354c'; g.fill(); box(g, -64, -46, 128, 20, 10, '#fff3e4'); oval(g, 86, -50, 14, 14, '#fff3e4'); }
  if (hat === 'chef') { g.fillStyle = '#fff'; g.strokeStyle = '#e3d8c6'; g.lineWidth = 4; [[-46, -84, 40], [0, -108, 46], [46, -84, 40]].forEach(([cx, cy, r]) => { g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill(); g.stroke(); }); box(g, -62, -84, 124, 50, 6, '#fff'); box(g, -64, -50, 128, 22, 10, O.trim || '#e3d8c6'); }
  if (hat === 'beanie' || hat === 'bobble') { g.beginPath(); g.moveTo(-64, -32); g.bezierCurveTo(-66, -128, 66, -128, 64, -32); g.closePath(); g.fillStyle = hc; g.fill(); box(g, -68, -48, 136, 24, 11, hat === 'bobble' ? '#ffffff' : shade); if (hat === 'bobble') { g.strokeStyle = hc; g.lineWidth = 6; [-36, -12, 12, 36].forEach((xx) => { g.beginPath(); g.moveTo(xx, -44); g.lineTo(xx, -28); g.stroke(); }); } oval(g, 0, -116, 17, 17, hat === 'bobble' ? '#ffffff' : O.trim || '#fff3e4'); }
  if (hat === 'earmuffs') { g.beginPath(); g.arc(0, -6, 66, Math.PI * 1.02, Math.PI * 1.98); g.strokeStyle = '#8a8a96'; g.lineWidth = 8; g.stroke(); [-1, 1].forEach((d) => { oval(g, d * 66, 8, 22, 26, hc); oval(g, d * 66, 8, 14, 18, 'rgba(255,255,255,.35)'); }); }
  g.restore();
}

// Sat side by side under one blanket. (x, y) is the middle between their faces.
export function sitting(g, x, y, s, t, happy) {
  g.save(); g.translate(x, y); g.scale(s, s);
  [['#20305e', 64], ['#e6a93a', -64]].forEach(([c, dx]) => {
    box(g, dx - 15, 40, 30, 34, 10, (dx < 0 ? HER : HIS).skin);
    box(g, dx - 68, 60, 136, 130, [52, 52, 10, 10], c);
    box(g, dx - 26, 52, 52, 24, 12, c);
  });
  g.save(); g.translate(62, 0); g.rotate(-0.09); hisHead(g, happy, t); g.restore();
  g.save(); g.translate(-58, 8); g.rotate(0.17); herHead(g, happy, t);
  g.beginPath(); g.arc(0, -8, 66, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = '#fff3e4'; g.lineWidth = 8; g.stroke();
  [-1, 1].forEach((d) => oval(g, d * 62, -18, 17, 20, '#fff3e4'));
  g.restore();
  g.beginPath(); g.moveTo(-160, 250); g.bezierCurveTo(-158, 130, -110, 112, -60, 122); g.quadraticCurveTo(0, 150, 60, 122);
  g.bezierCurveTo(110, 112, 158, 130, 160, 250); g.closePath(); g.fillStyle = '#a63d52'; g.fill();
  g.save(); g.clip();
  g.strokeStyle = 'rgba(255,240,220,.22)'; g.lineWidth = 12;
  for (let i = -150; i <= 150; i += 60) { g.beginPath(); g.moveTo(i, 100); g.lineTo(i, 260); g.stroke(); }
  [150, 205].forEach((v) => { g.beginPath(); g.moveTo(-170, v); g.lineTo(170, v); g.stroke(); });
  g.restore();
  g.restore();
}
