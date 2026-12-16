import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { box, herHead, hisHead } from './people';

export const TABS = [['tree', '🎄', 'Tree'], ['mantle', '🧦', 'Mantel'], ['walls', '🖼️', 'Walls'], ['floor', '🎁', 'Floor']];
export const ITEMS = {
  tree: ['bauble red', 'bauble gold', 'bauble blue', 'star', 'candy cane', 'bow'],
  mantle: ['stocking red', 'stocking green', 'candle', 'snow globe', 'garland'],
  walls: ['wreath', 'bunting', 'fairy lights', 'photo of us', 'mistletoe', 'paper star'],
  floor: ['big gift', 'small gift', 'cushion', 'cocoa', 'rug', 'sleepy cat'],
};
export const LIT = new Set(['star', 'candle', 'fairy lights', 'paper star', 'bauble gold']);
export const RADIUS = { star: 22, garland: 58, bunting: 58, 'fairy lights': 64, rug: 72, wreath: 30 };
export const SWAY = new Set(['stocking red', 'stocking green', 'wreath', 'photo of us', 'paper star', 'mistletoe']);
const COLOURS = ['#d9344c', '#f2b53c', '#4a9fd8', '#59b07a', '#b58adf'];

const shade = (g, x, y, rx, ry) => oval(g, x, y, rx, ry, 'rgba(40,18,6,.28)');

export function draw(g, name, t, lit, seed = 0, px = 1) {
  const c = COLOURS[seed % COLOURS.length];
  if (name.startsWith('bauble')) {
    const [a, b] = name.endsWith('red') ? ['#ff7d8f', '#b9213f'] : name.endsWith('gold') ? ['#ffe27a', '#c98a1f'] : ['#8fc7ff', '#2f6fb0'];
    g.strokeStyle = '#d8b25a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, -12); g.stroke(); box(g, -4, -14, 8, 5, 2, '#d8b25a');
    const f = g.createRadialGradient(-4, -4, 1, 0, 0, 14); f.addColorStop(0, a); f.addColorStop(1, b); oval(g, 0, 0, 11.5, 11.5, f);
    oval(g, -4, -5, 3.4, 2.2, 'rgba(255,255,255,.8)'); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 1, 7, 0.4, 2.4); g.stroke();
    if (lit && name.endsWith('gold')) glow(g, 0, 0, 26, '255,220,120', 0.5 + 0.3 * Math.sin(t * 3 + seed));
  }
  if (name === 'star') {
    if (lit) glow(g, 0, 0, 44, '255,226,120', 0.65 + 0.2 * Math.sin(t * 3));
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 8 : 19; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fillStyle = '#ffd95e'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = '#fff3b8'; g.lineWidth = 2; g.stroke();
  }
  if (name === 'candy cane') { g.lineCap = 'round'; const hook = () => { g.beginPath(); g.moveTo(6, 20); g.lineTo(6, -6); g.arc(-1, -6, 7, 0, Math.PI, true); g.stroke(); }; g.strokeStyle = '#fff'; g.lineWidth = 7; hook(); g.strokeStyle = '#d8364f'; g.setLineDash([4, 5]); hook(); g.setLineDash([]); }
  if (name === 'bow') { [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d * 20, -16, d * 22, 2); g.quadraticCurveTo(d * 18, 14, 0, 0); g.fillStyle = '#d9344c'; g.fill(); }); oval(g, 0, 0, 5, 5, '#a5233f'); g.fillStyle = '#d9344c'; g.fillRect(-4, 2, 3, 14); g.fillRect(2, 2, 3, 12); }
  if (name.startsWith('stocking')) {
    const [m, d] = name.endsWith('red') ? ['#d9344c', '#a5233f'] : ['#2f7a4c', '#1f5a38'];
    g.beginPath(); g.moveTo(-14, -26); g.lineTo(14, -26); g.lineTo(14, 4); g.quadraticCurveTo(16, 22, 32, 24); g.quadraticCurveTo(36, 40, 12, 38); g.quadraticCurveTo(-14, 36, -14, 10); g.closePath(); g.fillStyle = m; g.fill();
    g.fillStyle = d; g.beginPath(); g.ellipse(24, 30, 10, 8, 0, 0, 7); g.fill(); box(g, -17, -34, 34, 14, 7, '#fff'); oval(g, -4, -30, 5, 2.5, 'rgba(255,255,255,.9)'); oval(g, 2, 0, 5, 5, '#fff3d2'); g.strokeStyle = '#d8b25a'; g.lineWidth = 2; g.beginPath(); g.arc(12, -38, 5, 0, 7); g.stroke();
  }
  if (name === 'candle') {
    shade(g, 1, 3, 12, 3); box(g, -7, -34, 14, 36, 3, '#f6ead4'); box(g, -7, -34, 5, 36, 3, 'rgba(255,255,255,.6)');
    box(g, -11, 0, 22, 5, 2, '#d8b25a');
    const fl = lit ? 1 : 0.55; glow(g, 0, -46, (lit ? 54 : 26), '255,190,90', 0.45 * fl + 0.15 * Math.sin(t * 9 + seed));
    g.beginPath(); g.moveTo(0, -56 - Math.sin(t * 10) * 2); g.quadraticCurveTo(8, -44, 0, -36); g.quadraticCurveTo(-8, -44, 0, -56 - Math.sin(t * 10) * 2); g.fillStyle = '#ffd56a'; g.fill(); oval(g, 0, -42, 2.4, 4, '#fff6d0');
  }
  if (name === 'snow globe') {
    shade(g, 0, 3, 20, 4); box(g, -18, -6, 36, 10, 4, '#7a4a2e');
    const f = g.createRadialGradient(-6, -26, 2, 0, -22, 26); f.addColorStop(0, 'rgba(255,255,255,.55)'); f.addColorStop(1, 'rgba(160,200,255,.28)'); g.beginPath(); g.arc(0, -20, 22, 0, 7); g.fillStyle = f; g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.moveTo(0, -38); g.lineTo(9, -14); g.lineTo(-9, -14); g.closePath(); g.fillStyle = '#2f7a4c'; g.fill(); oval(g, 0, -10, 14, 3, '#fff');
    for (let i = 0; i < 7; i++) oval(g, Math.sin(i * 2.3 + t) * 14, -20 + ((t * 8 + i * 9) % 30) - 14, 1.2, 1.2, '#fff');
  }
  if (name === 'garland') {
    g.lineCap = 'round'; g.strokeStyle = '#25623f'; g.lineWidth = 14; g.beginPath(); g.moveTo(-56, -8); g.quadraticCurveTo(0, 22, 56, -8); g.stroke();
    g.strokeStyle = '#3d8b5c'; g.lineWidth = 8; g.beginPath(); g.moveTo(-56, -9); g.quadraticCurveTo(0, 20, 56, -9); g.stroke();
    for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6, x = -56 + q * 112, y = -8 + Math.sin(q * Math.PI) * 15; oval(g, x, y + 4, 3.4, 3.4, '#d9344c'); }
    [-56, 56].forEach((x) => { box(g, x - 7, -16, 14, 12, 3, '#d9344c'); }); if (lit) for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6; glow(g, -56 + q * 112, -4 + Math.sin(q * Math.PI) * 15, 12, '255,220,140', 0.5 + 0.3 * Math.sin(t * 3 + i)); }
  }
  if (name === 'wreath') {
    g.lineWidth = 12; g.strokeStyle = '#25623f'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#3d8b5c'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke();
    for (let i = 0; i < 7; i++) oval(g, Math.cos(i * 0.9) * 22, Math.sin(i * 0.9) * 22, 2.8, 2.8, '#d9344c');
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, 22); g.quadraticCurveTo(d * 18, 12, d * 20, 30); g.quadraticCurveTo(d * 10, 28, 0, 22); g.fillStyle = '#d9344c'; g.fill(); }); oval(g, 0, 22, 4, 4, '#a5233f');
  }
  if (name === 'bunting') {
    g.strokeStyle = '#8a6a44'; g.lineWidth = 2; g.beginPath(); g.moveTo(-56, -8); g.quadraticCurveTo(0, 12, 56, -8); g.stroke();
    for (let i = 0; i < 7; i++) { const q = (i + 0.5) / 7, x = -56 + q * 112, y = -8 + Math.sin(q * Math.PI) * 10; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.lineTo(x, y + 18); g.closePath(); g.fillStyle = ['#d9344c', '#fff1de', '#2f7a4c'][i % 3]; g.fill(); }
  }
  if (name === 'fairy lights') {
    g.strokeStyle = '#2a3a2e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-62, -6); g.quadraticCurveTo(0, 18, 62, -6); g.stroke();
    for (let i = 0; i < 9; i++) { const q = (i + 0.5) / 9, x = -62 + q * 124, y = -6 + Math.sin(q * Math.PI) * 12 + 4, col = ['255,120,140', '255,205,100', '130,215,160', '150,190,255'][i % 4]; glow(g, x, y, lit ? 26 : 13, col, (lit ? 0.6 : 0.25) + 0.25 * Math.sin(t * 3 + i * 1.7)); oval(g, x, y, 3.2, 4.6, `rgb(${col})`); }
  }
  if (name === 'photo of us') {
    g.save(); g.rotate(-0.04); box(g, -26, -32, 52, 62, 3, '#d8b25a'); box(g, -22, -28, 44, 54, 2, '#3a2a48');
    g.save(); g.beginPath(); g.rect(-22, -28, 44, 54); g.clip(); g.translate(-8, 4); g.scale(0.17, 0.17); herHead(g, true, t); g.restore();
    g.save(); g.beginPath(); g.rect(-22, -28, 44, 54); g.clip(); g.translate(9, 6); g.scale(0.17, 0.17); hisHead(g, true, t); g.restore(); heart(g, 0, 20, 6, '#ff7f9c'); g.restore();
  }
  if (name === 'mistletoe') {
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(d * 14, -22, d * 22, -10); g.quadraticCurveTo(d * 14, 2, 0, -4); g.fillStyle = '#3d8b5c'; g.fill(); }); [[-4, 2], [4, 2], [0, 7]].forEach(([x, y]) => { oval(g, x, y, 3.6, 3.6, '#f6f0e4'); oval(g, x - 1, y - 1, 1, 1, '#fff'); });
    box(g, -3, -8, 6, 4, 1, '#d9344c'); g.fillStyle = '#d9344c'; g.fillRect(-5, -6, 4, 16); g.fillRect(1, -6, 4, 14);
  }
  if (name === 'paper star') {
    if (lit) glow(g, 0, 8, 34, '255,226,150', 0.55 + 0.2 * Math.sin(t * 2));
    g.strokeStyle = '#d8b25a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -12); g.stroke();
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 8, d = i % 2 ? 9 : 20; g.lineTo(Math.cos(a) * d, 8 + Math.sin(a) * d); } g.closePath(); g.fillStyle = lit ? '#ffe9a8' : '#e8d9a8'; g.fill(); g.strokeStyle = 'rgba(160,120,30,.4)'; g.lineWidth = 1; g.stroke();
  }
  if (name.endsWith('gift')) {
    const big = name.startsWith('big'), s = big ? 1 : 0.7, col = [['#d9344c', '#fff1de'], ['#2f7a4c', '#f2b53c'], ['#4a9fd8', '#fff1de'], ['#b58adf', '#ffe27a']][seed % 4];
    g.save(); g.scale(s, s); shade(g, 2, 3, 30, 5); box(g, -26, -42, 52, 44, 4, col[0]); box(g, -26, -42, 52, 11, 4, 'rgba(255,255,255,.16)'); box(g, -4, -42, 8, 44, 0, col[1]); box(g, -26, -22, 52, 7, 0, col[1]);
    [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(d * 20, -62, d * 16, -44); g.closePath(); g.fillStyle = col[1]; g.fill(); }); g.restore();
  }
  if (name === 'cushion') { shade(g, 0, 3, 26, 5); g.beginPath(); g.moveTo(-26, -30); g.quadraticCurveTo(0, -38, 26, -30); g.quadraticCurveTo(32, -14, 26, 2); g.quadraticCurveTo(0, 10, -26, 2); g.quadraticCurveTo(-32, -14, -26, -30); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); heart(g, 0, -14, 8, '#fff1de'); }
  if (name === 'cocoa') { shade(g, 0, 2, 16, 3.4); box(g, -11, -22, 22, 22, [3, 3, 9, 9], '#d8364f'); g.strokeStyle = '#d8364f'; g.lineWidth = 4; g.beginPath(); g.arc(13, -11, 6, -1.3, 1.3); g.stroke(); oval(g, 0, -22, 10, 3, '#5a2f1c'); for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; oval(g, -5 + i * 5 + Math.sin(t * 2 + i) * 2, -28 - q * 16, 2.6, 4, `rgba(255,255,255,${0.4 * (1 - q)})`); } }
  if (name === 'rug') { oval(g, 0, 0, 78, 22, '#8f2438'); oval(g, 0, 0, 68, 18, '#b9364f'); oval(g, 0, 0, 52, 13, '#f3e6d4'); oval(g, 0, 0, 44, 10, '#c8354c'); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28; oval(g, Math.cos(a) * 76, Math.sin(a) * 21, 2.5, 2.5, '#f3e6d4'); } }
  if (name === 'sleepy cat') { shade(g, 0, 3, 28, 5); oval(g, 0, -12, 26, 14, '#e8a13d'); oval(g, -14, -20, 12, 11, '#e8a13d'); [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(-14 + d * 6, -27); g.lineTo(-14 + d * 10, -36); g.lineTo(-14 + d * 1, -29); g.fillStyle = '#e8a13d'; g.fill(); }); g.strokeStyle = '#a5651f'; g.lineWidth = 2; g.beginPath(); g.arc(-19, -20, 3, 0.2, Math.PI - 0.2); g.moveTo(-9, -20); g.arc(-9, -20, 3, 0.2, Math.PI - 0.2); g.stroke(); [-8, 2, 12].forEach((x) => { g.beginPath(); g.moveTo(x, -25); g.quadraticCurveTo(x + 3, -12, x - 1, -2); g.stroke(); }); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#e8a13d'; g.beginPath(); g.moveTo(22, -6); g.quadraticCurveTo(36, -10, 28, -22 + Math.sin(t * 2) * 2); g.stroke(); const zq = (t * 0.4) % 1; g.globalAlpha = 1 - zq; g.fillStyle = '#fff1de'; g.font = "700 12px 'Caveat',cursive"; g.fillText('z', -28 - zq * 6, -34 - zq * 14); g.globalAlpha = 1; }
  void px; void rng; void ease;
}
