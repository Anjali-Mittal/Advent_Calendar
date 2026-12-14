// Snowy night pieces shared by the winter scenes.
import { glow, oval, rng } from '../birthday/draw';
import { HER, HIS, HOOD_HER, HOOD_HIS, JOGGERS_HER, JOGGERS_HIS, box, herHead, hisHead, hoodie, limb } from './people';

export function night(g, w, h, t, ground) {
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#121a3d'); sky.addColorStop(0.7, '#3f4b7d'); sky.addColorStop(1, '#6b6f99');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const r = rng(4); for (let i = 0; i < 60; i++) oval(g, r() * w, r() * h * 0.5, 1.3, 1.3, `rgba(255,248,220,${0.3 + 0.6 * Math.abs(Math.sin(t + i))})`);
  oval(g, w * 0.82, h * 0.12, 22, 22, '#fff1cf'); glow(g, w * 0.82, h * 0.12, 90, '255,235,180', 0.4);
  [['#c3cbe6', 0], ['#dfe5f6', 0.07]].forEach(([c, d], i) => {
    g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * (ground + d)); g.bezierCurveTo(w * 0.3, h * (ground + d - 0.07), w * 0.65, h * (ground + d + 0.05), w, h * (ground + d - 0.02 * i)); g.lineTo(w, h); g.fillStyle = c; g.fill();
  });
}

export function pine(g, x, y, s) {
  box(g, x - 4 * s, y - 10 * s, 8 * s, 20 * s, 2, '#4a3226');
  [[0, 36], [26, 30], [50, 22]].forEach(([dy, half]) => {
    g.beginPath(); g.moveTo(x - half * s, y - dy * s); g.lineTo(x, y - (dy + 46) * s); g.lineTo(x + half * s, y - dy * s); g.closePath(); g.fillStyle = '#24483f'; g.fill();
  });
}

export function snowfall(g, w, h, t) {
  const r = rng(8);
  for (let i = 0; i < 70; i++) {
    const speed = 16 + r() * 30, x = r() * w + Math.sin(t + i) * 9, y = (r() * h + t * speed) % h;
    oval(g, x, y, 1.2 + r() * 2.2, 1.2 + r() * 2.2, 'rgba(255,255,255,.8)');
  }
}

// One of us bundled up. (x, y) is the middle of the face; feet are about 390 units below.
export function bundled(g, who, x, y, s, t, happy, tilt = 0, wave = 0) {
  const her = who === 'her';
  const look = her ? HER : HIS, coat = her ? HOOD_HER : HOOD_HIS, legs = her ? JOGGERS_HER : JOGGERS_HIS;
  const scarf = her ? '#d9566f' : '#e8a13d';
  g.save(); g.translate(x, y); g.scale(s, s);
  [-1, 1].forEach((d) => {
    limb(g, [[d * 30, 230], [d * 32, 300], [d * 34, 370]], 46, legs);
    box(g, d * 34 - 30, 355, 60, 38, 16, '#5a3a2c');
  });
  box(g, -16, 40, 32, 34, 10, look.skin);
  hoodie(g, 0, 62, 150, 195, coat);
  [-1, 1].forEach((d) => {
    const up = d > 0 ? wave : 0;
    const hand = [d * (96 + up * 16), 215 - up * 160 + (up ? Math.sin(t * 9) * 12 : 0)];
    limb(g, [[d * 62, 96], [d * 100, 150 - up * 20], hand], 32, coat[1]);
    oval(g, hand[0], hand[1], 18, 17, scarf);
  });
  g.save(); g.rotate(tilt);
  if (her) herHead(g, happy, t); else hisHead(g, happy, t);
  g.beginPath(); g.moveTo(-60, -34); g.bezierCurveTo(-56, -98, 56, -98, 60, -34); g.closePath(); g.fillStyle = scarf; g.fill();
  box(g, -63, -44, 126, 18, 9, '#fff3e4'); oval(g, 0, -86, 15, 15, '#fff3e4');
  g.restore();
  box(g, -46, 56, 92, 24, 12, scarf); box(g, 14, 66, 24, 70, 9, scarf);
  g.restore();
}
