// Shared drawing pieces for the two of them. Faces match the birthday scene.
import { DEFAULT_LOOK } from './SnowGlobe';
import { oval } from '../birthday/draw';

export const HIS = DEFAULT_LOOK.his, HER = DEFAULT_LOOK.her;
export const PINK = '#efa9b8', PINK_DARK = '#d98a9c', BLACK = '#1d1a20', JEANS = '#4a6d99', JEANS_DARK = '#34517a';

export function box(g, x, y, w, h, r, f) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); }
export function limb(g, pts, width, color) {
  g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]);
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.stroke();
}

// Same face as the birthday scene. Origin = middle of the face.
export function face(g, look, happy, t, lashes) {
  oval(g, 0, 0, 50, 57, look.skin);
  oval(g, -29, 20, 12, 7, 'rgba(226,90,100,.3)'); oval(g, 29, 20, 12, 7, 'rgba(226,90,100,.3)');
  g.strokeStyle = '#2a1712'; g.lineCap = 'round'; g.lineWidth = lashes ? 3 : 3.5;
  [-20, 20].forEach((x) => { g.beginPath(); g.moveTo(x - 10, -16); g.quadraticCurveTo(x, lashes ? -23 : -19, x + 10, -16); g.stroke(); });
  const blink = happy || t % 3.6 > 3.46;
  [-20, 20].forEach((x) => {
    if (blink) { g.lineWidth = 3; g.beginPath(); g.arc(x, 5, 8, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else { oval(g, x, 0, 5.4, 6.6, '#2a1712'); oval(g, x - 1.7, -2.4, 1.8, 1.8, '#fff'); }
  });
  g.strokeStyle = look.glasses; g.lineWidth = 2.2;
  [-20, 20].forEach((x) => { g.beginPath(); g.roundRect(x - 15.5, -11.5, 31, 25, 8); g.stroke(); });
  g.beginPath(); g.moveTo(-5, -2); g.quadraticCurveTo(0, -6, 5, -2); g.stroke();
  g.beginPath(); g.moveTo(-15, 29); g.quadraticCurveTo(0, happy ? 52 : 44, 15, 29); g.quadraticCurveTo(0, 35, -15, 29); g.fillStyle = '#8c2f42'; g.fill();
  g.beginPath(); g.moveTo(-11, 30.5); g.quadraticCurveTo(0, 36, 11, 30.5); g.quadraticCurveTo(0, 33, -11, 30.5); g.fillStyle = '#fff6ee'; g.fill();
}

// Her head with short hair. Origin = middle of the face.
export function herHead(g, happy, t) {
  oval(g, 0, -4, 62, 62, HER.hair);
  [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(d * 60, -8); g.bezierCurveTo(d * 74, 34, d * 68, 62, d * 40, 66); g.lineTo(d * 30, 20); g.closePath(); g.fillStyle = HER.hair; g.fill(); });
  face(g, HER, happy, t, true);
  [-1, 1].forEach((d) => {
    g.beginPath(); g.moveTo(0, -57); g.bezierCurveTo(d * 40, -67, d * 66, -37, d * 57, 12); g.bezierCurveTo(d * 62, 36, d * 64, 52, d * 52, 62);
    g.bezierCurveTo(d * 44, 42, d * 48, 22, d * 48, 4); g.bezierCurveTo(d * 46, -18, d * 22, -34, 0, -57); g.fillStyle = HER.hair; g.fill();
  });
}

export function hisHead(g, happy, t) {
  oval(g, -50, 4, 9, 13, HIS.skin); oval(g, 50, 4, 9, 13, HIS.skin);
  face(g, HIS, happy, t + 1.7, false);
  g.beginPath(); g.moveTo(-52, 2); g.bezierCurveTo(-66, -70, -20, -82, 10, -72); g.bezierCurveTo(52, -78, 66, -36, 51, 2); g.bezierCurveTo(46, -26, 36, -38, 24, -40); g.bezierCurveTo(0, -24, -30, -34, -42, -28); g.closePath(); g.fillStyle = HIS.hair; g.fill();
}

// Notes typed in Admin (split by ---) replace the default lines one by one.
export function useLines(text, defaults) {
  const custom = (text || '').split(/\n\s*---+\s*\n/).map((s) => s.trim()).filter(Boolean);
  return defaults.map((l, i) => custom[i] || l);
}

// Stay-in clothes: her lilac hoodie, his sage one.
export const HOOD_HER = ['#b9a0d6', '#9a7fbd'], HOOD_HIS = ['#8fa98a', '#728c6e'], JOGGERS_HER = '#8b8894', JOGGERS_HIS = '#45454f';

// Oversized hoodie, neck at (x, y).
export function hoodie(g, x, y, width, height, [main, shade]) {
  const half = width / 2;
  oval(g, x, y + 10, half * 0.58, 26, shade);
  box(g, x - half, y, width, height, [52, 52, 24, 24], main);
  box(g, x - half + 5, y + height - 20, width - 10, 20, 10, shade);
  g.beginPath(); g.moveTo(x - 34, y); g.quadraticCurveTo(x, y + 44, x + 34, y); g.strokeStyle = shade; g.lineWidth = 11; g.lineCap = 'round'; g.stroke();
  g.strokeStyle = '#fff6ea'; g.lineWidth = 3;
  [-11, 11].forEach((d) => { g.beginPath(); g.moveTo(x + d, y + 22); g.lineTo(x + d * 1.2, y + 66); g.stroke(); oval(g, x + d * 1.2, y + 69, 3.5, 5, '#fff6ea'); });
  g.beginPath(); g.moveTo(x - half * 0.56, y + height - 22); g.lineTo(x - half * 0.38, y + height - 74); g.lineTo(x + half * 0.38, y + height - 74); g.lineTo(x + half * 0.56, y + height - 22); g.strokeStyle = shade; g.lineWidth = 4; g.stroke();
}
