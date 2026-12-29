import { useEffect, useRef, useState } from 'react';
import { rng, useNotes } from './common';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { openRoom } from '../../lib/room';

// Saand Dash: a dusk field, a very dramatic bull. Drag to dodge the saand, catch the hearts.
// Each heart reveals one note. Catch them all and the saand melts.
const TAU = Math.PI * 2;
const SCRIPT = "'Dancing Script', 'Caveat', 'Brush Script MT', cursive";
const DEFAULTS = [
  'You charge into my days like a saand. I would never dodge you.',
  'Big, loud and somehow my safest place.',
  'I will always catch the hearts you throw.',
  'Even when you bonk into things, I love you.',
  'Merry Christmas Eve, my saand.',
];
const CHARS = [
  { n: 'Beanie', e: '🧢', kind: 'beanie', jacket: '#4f6fb8', cape: '#d63a4a', hat: '#f2c14e', hair: '#3a2a22', skin: '#e6b88e' },
  { n: 'Bow', e: '🎀', kind: 'bow', jacket: '#d9688f', cape: '#8e5ad6', hat: '#ff8fb3', hair: '#2a1a1a', skin: '#e9bf9a' },
  { n: 'Cap', e: '🧑', kind: 'cap', jacket: '#3f9a6a', cape: '#ee8a2c', hat: '#3a6fd0', hair: '#5a3a22', skin: '#d9a47a' },
  { n: 'Anjali', e: '🌸', kind: 'long', jacket: '#e0709a', cape: '#f2c14e', hat: '#ff9ac0', hair: '#1f1416', skin: '#e9bf9a' },
  { n: 'Satwik', e: '🧔', kind: 'cap', jacket: '#2f3f6a', cape: '#5ab08a', hat: '#23232e', hair: '#1a1210', skin: '#d9a47a' },
  { n: 'Bunny', e: '🐰', kind: 'bunny', jacket: '#f2ecf6', cape: '#6fb6e8', hat: '#f2ecf6', hair: '#6a4a3a', skin: '#f0c8a6' },
];
const PAL = { norm: ['#b87244', '#6a3720', '#c98350', '#8d4e2c'], fast: ['#4a3a4a', '#1c1420', '#5a4660', '#2a1c30'], zig: ['#d6a64e', '#8a6420', '#e4b863', '#a87a30'], herd: ['#a06a4a', '#5a3020', '#b27850', '#7a4a2a'] };
const SPM = { norm: 1, zig: 1, fast: 1.55, herd: 0.9 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ez = (d) => d ** 1.5;
let AC = null;
function tone(freqs, dur = 0.5, gain = 0.05, type = 'sine') {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    freqs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.07; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* audio blocked */ }
}
const thump = () => tone([110, 70], 0.35, 0.12, 'triangle');
const snort = () => tone([140, 120], 0.3, 0.05, 'sawtooth');
function glowDot(ctx, x, y, r, c, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.4); c.bezierCurveTo(x - s * 1.15, y - s * 0.3, x - s * 0.6, y - s * 1.05, x, y - s * 0.42); c.bezierCurveTo(x + s * 0.6, y - s * 1.05, x + s * 1.15, y - s * 0.3, x, y + s * 0.4); c.closePath(); }
function wrapText(ctx, msg, maxW) {
  const words = msg.split(/\s+/), lines = []; let cur = '';
  words.forEach((wd) => { const t = cur ? `${cur} ${wd}` : wd; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; });
  if (cur) lines.push(cur); return lines;
}
const noteAt = (got, goal, n) => { for (let k = 0; k < n; k++) if (Math.ceil(((k + 1) * goal) / n) === got) return k; return -1; };
const fresh = (state, ch = 0, role = 'host', lives = 3) => ({ goal: lives > 3 ? 20 : 14, lives, maxL: lives, ch, role, lastS: 0, sentS: 0, nid: 1, state, got: 0, bonks: 0, scroll: 0, bulls: [], hearts: [], nb: 1.8, nh: 0.5, pl: { wx: 0, tx: 0 }, stun: 0, shake: 0, msg: null, flash: null, friend: state === 'ready' ? { wx: 0.1, d: 0.6, mood: 'angry' } : null, wonAt: 0, endShown: false, fx: [] });

export function SaandRun({ text, sign }) {
  const parsed = useNotes(text, 6);
  const notes = parsed.length ? parsed : DEFAULTS;
  const notesRef = useRef(notes); notesRef.current = notes;
  const G = useRef(fresh('ready'));
  const keys = useRef({ l: false, r: false });
  const [hud, setHud] = useState({ state: 'ready', got: 0, bonks: 0, lives: 3, maxL: 3, goal: 14 });
  const [ch, setCh] = useState(0);
  const [together, setTogether] = useState(false);
  const [peerOn, setPeerOn] = useState(false);
  const net = useRef({ id: Math.random().toString(36).slice(2, 8), room: null, together: false });
  const peer = useRef({ id: null, ch: 1, wx: 0, x: 0, stun: false, seen: -99, stunUntil: 0 });
  const inbox = useRef([]);
  const peerOnRef = useRef(false); peerOnRef.current = peerOn;
  const choose = (i) => { setCh(i); G.current.ch = i; tone([523 + i * 60], 0.25, 0.04); };
  const hudRef = useRef(setHud); hudRef.current = setHud;
  const sync = () => { const g = G.current; hudRef.current({ state: g.state, got: g.got, bonks: g.bonks, lives: g.lives, maxL: g.maxL, goal: g.goal }); };
  const begin = () => {
    if (net.current.together && !peerOnRef.current) return; G.current = fresh('play', G.current.ch, 'host', net.current.together && peerOnRef.current ? 5 : 3); sync(); tone([392, 523], 0.4, 0.04); if (net.current.together) net.current.room?.send({ k: 'go', id: net.current.id }); };
  useEffect(() => {
    const dn = (e) => { if (/^(ArrowLeft|a|A)$/.test(e.key)) keys.current.l = true; if (/^(ArrowRight|d|D)$/.test(e.key)) keys.current.r = true; };
    const up = (e) => { if (/^(ArrowLeft|a|A)$/.test(e.key)) keys.current.l = false; if (/^(ArrowRight|d|D)$/.test(e.key)) keys.current.r = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);
  useEffect(() => {
    const nt = net.current; nt.together = together;
    if (!together) return undefined;
    nt.room = openRoom('saand-duo', (m) => {
      if (!m || m.id === nt.id) return;
      const now = performance.now() / 1000, P = peer.current;
      if (m.k === 'p') { if (now - P.seen > 3.5) P.x = m.wx; P.wx = m.wx; P.ch = m.ch; P.stun = !!m.stun; P.id = m.id; P.seen = now; }
      else inbox.current.push(m);
    });
    const iv = setInterval(() => setPeerOn(performance.now() / 1000 - peer.current.seen < 3.5), 500);
    return () => { clearInterval(iv); nt.room?.close(); nt.room = null; nt.together = false; setPeerOn(false); };
  }, [together]);
  if (import.meta.env.DEV) window.__saand = G;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    const r = rng(17), u = Math.min(w / 390, h / 700);
    const hy = h * 0.37, py = h * 0.8, cx = w / 2, W0 = Math.min(w * 0.44, h * 0.62);
    const dmax = ((h - hy) / (py - hy)) ** (1 / 1.5);
    const Y = (d) => hy + (py - hy) * ez(d);
    const SC = (d) => 0.1 + 0.9 * ez(d);
    const B = Math.min(w * 0.3, h * 0.25), PH = Math.min(h * 0.19, w * 0.42);
    const layer = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); return [cv, c]; };
    const [bgCv, bc] = layer();
    const sk = bc.createLinearGradient(0, 0, 0, hy); sk.addColorStop(0, '#241a46'); sk.addColorStop(0.5, '#6e3a68'); sk.addColorStop(1, '#f2a87a'); bc.fillStyle = sk; bc.fillRect(0, 0, w, hy + 2);
    for (let i = 0; i < 40; i++) { bc.fillStyle = `rgba(255,245,225,${0.2 + r() * 0.6})`; bc.beginPath(); bc.arc(r() * w, r() * hy * 0.55, 0.5 + r() * 1.1, 0, TAU); bc.fill(); }
    glowDot(bc, cx, hy, Math.max(w, h) * 0.55, '255,170,100', 0.55); bc.fillStyle = '#ffd9a0'; bc.beginPath(); bc.arc(cx + w * 0.12, hy - 6 * u, 26 * u, Math.PI, 0); bc.fill();
    [['#3a2a58', 0.1, 0.9], ['#2b2048', 0.06, 1.7]].forEach(([c0, amp, ph], k) => { bc.fillStyle = c0; bc.beginPath(); bc.moveTo(0, hy + 2); for (let x = 0; x <= w; x += 6) bc.lineTo(x, hy - (14 + k * -6 + Math.sin(x * 0.013 * ph + k * 2) * amp * h * 0.4 + Math.sin(x * 0.04 + k) * 5) * u); bc.lineTo(w, hy + 2); bc.fill(); });
    bc.fillStyle = '#1b1636'; for (let i = 0; i < 26; i++) { const tx = r() * w, th = (14 + r() * 22) * u; bc.beginPath(); bc.moveTo(tx - 7 * u, hy + 2); bc.lineTo(tx, hy - th); bc.lineTo(tx + 7 * u, hy + 2); bc.fill(); }
    const [grainCv, gc] = layer();
    for (let i = 0; i < 5000; i++) { gc.fillStyle = `rgba(255,255,255,${r() * 0.05})`; gc.fillRect(r() * w, r() * h, 1.2, 1.2); gc.fillStyle = `rgba(0,0,0,${r() * 0.08})`; gc.fillRect(r() * w, r() * h, 1.2, 1.2); }
    const vig = ctx.createRadialGradient(cx, h * 0.55, Math.min(w, h) * 0.35, cx, h * 0.55, Math.max(w, h) * 0.8); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.55)');
    const flowers = Array.from({ length: 70 }, () => ({ wx: (r() - 0.5) * 3.4, d0: r() * dmax, c: ['#ffe27a', '#ffb3c8', '#ffffff', '#c9b6ff'][(r() * 4) | 0] }));
    const flies = Array.from({ length: 28 }, () => ({ x: r() * w, y: hy + r() * (h - hy), p: r() * 6, s: 0.8 + r() * 1.6 }));

    const drawBull = (x, y, k, t, mood, ph, type = 'norm') => {
      const PL = PAL[type] || PAL.norm, b = B * k, bob = Math.sin(t * 13 + ph) * b * 0.035 * (mood === 'angry' ? 1 : 0.2);
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, b * 1.05, b * 0.17, 0, 0, TAU); ctx.fill();
      const leg = (lx, sw, big) => { const ly = -b * (big ? 0.05 : 0.18) + sw; ctx.fillStyle = '#5a2e18'; ctx.beginPath(); ctx.roundRect(lx - b * 0.14, ly - b * 0.46, b * 0.28, b * 0.5, b * 0.08); ctx.fill(); ctx.fillStyle = '#2a1810'; ctx.fillRect(lx - b * 0.14, ly - b * 0.04, b * 0.28, b * 0.06); };
      leg(-b * 0.58, Math.sin(t * 13 + ph) * b * 0.05, false); leg(b * 0.58, -Math.sin(t * 13 + ph) * b * 0.05, false);
      const bg = ctx.createRadialGradient(-b * 0.3, -b * 0.95, b * 0.1, 0, -b * 0.62, b); bg.addColorStop(0, PL[0]); bg.addColorStop(1, PL[1]); ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, -b * 0.62 + bob, b * 0.98, b * 0.7, 0, 0, TAU); ctx.fill();
      leg(-b * 0.4, -Math.sin(t * 13 + ph) * b * 0.06, true); leg(b * 0.4, Math.sin(t * 13 + ph) * b * 0.06, true);
      // ears and horns
      [-1, 1].forEach((s) => {
        ctx.save(); ctx.translate(s * b * 0.74, -b * 1.0 + bob); ctx.rotate(s * 0.55); ctx.fillStyle = '#8a4a2a'; ctx.beginPath(); ctx.ellipse(0, 0, b * 0.22, b * 0.12, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8a0a0'; ctx.beginPath(); ctx.ellipse(0, 0, b * 0.14, b * 0.07, 0, 0, TAU); ctx.fill(); ctx.restore();
        ctx.lineCap = 'round'; ctx.strokeStyle = '#f2e6c8'; ctx.lineWidth = b * 0.2; ctx.beginPath(); ctx.moveTo(s * b * 0.42, -b * 1.1 + bob); ctx.bezierCurveTo(s * b * 0.95, -b * 1.12 + bob, s * b * 1.12, -b * 1.35 + bob, s * b * 1.0, -b * 1.72 + bob); ctx.stroke();
        ctx.strokeStyle = '#b9a47a'; ctx.lineWidth = b * 0.1; ctx.beginPath(); ctx.moveTo(s * b * 1.04, -b * 1.5 + bob); ctx.quadraticCurveTo(s * b * 1.12, -b * 1.62 + bob, s * b * 1.0, -b * 1.72 + bob); ctx.stroke();
      });
      // head
      const hg = ctx.createRadialGradient(-b * 0.2, -b * 1.0, b * 0.05, 0, -b * 0.78, b * 0.7); hg.addColorStop(0, PL[2]); hg.addColorStop(1, PL[3]); ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, -b * 0.76 + bob, b * 0.62, b * 0.58, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4e6cc'; ctx.beginPath(); ctx.ellipse(0, -b * 0.98 + bob, b * 0.1, b * 0.22, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a2412'; [[-0.12, -1.28], [0, -1.32], [0.12, -1.28], [-0.06, -1.22], [0.06, -1.22]].forEach(([tx, ty]) => { ctx.beginPath(); ctx.arc(tx * b, ty * b + bob, b * 0.09, 0, TAU); ctx.fill(); });
      // muzzle
      ctx.fillStyle = '#f0b8b0'; ctx.beginPath(); ctx.ellipse(0, -b * 0.5 + bob, b * 0.38, b * 0.25, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#7a3a3a'; [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(s * b * 0.13, -b * 0.52 + bob, b * 0.045, b * 0.07, s * 0.3, 0, TAU); ctx.fill(); });
      ctx.strokeStyle = '#e2b84a'; ctx.lineWidth = b * 0.04; ctx.beginPath(); ctx.arc(0, -b * 0.4 + bob, b * 0.09, 0.15, Math.PI - 0.15); ctx.stroke();
      // eyes
      [-1, 1].forEach((s) => {
        const ex = s * b * 0.27, ey = -b * 0.84 + bob;
        if (mood === 'love') { ctx.fillStyle = '#ff5f8a'; heartPath(ctx, ex, ey, b * 0.13); ctx.fill(); ctx.fillStyle = 'rgba(255,120,150,.45)'; ctx.beginPath(); ctx.ellipse(s * b * 0.4, -b * 0.62 + bob, b * 0.1, b * 0.06, 0, 0, TAU); ctx.fill(); }
        else { ctx.fillStyle = type === 'fast' ? '#ff4a3a' : '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, b * 0.12, b * 0.1, 0, 0, TAU); ctx.fill(); ctx.fillStyle = type === 'fast' ? '#2a0000' : '#1a0e08'; ctx.beginPath(); ctx.arc(ex + s * b * -0.01, ey + b * 0.02, b * 0.055, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a1a0c'; ctx.lineWidth = b * 0.06; ctx.beginPath(); ctx.moveTo(s * b * 0.42, ey - b * 0.17); ctx.lineTo(s * b * 0.1, ey - b * 0.07); ctx.stroke(); }
      });
      if (mood === 'love') { ctx.strokeStyle = '#7a3a3a'; ctx.lineWidth = b * 0.035; ctx.beginPath(); ctx.arc(0, -b * 0.46 + bob, b * 0.12, 0.2, Math.PI - 0.2); ctx.stroke(); }
      else { [-1, 1].forEach((s) => { for (let i = 0; i < 2; i++) { const q = (t * 1.3 + i * 0.5 + (s > 0 ? 0.25 : 0)) % 1; ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - q)})`; ctx.beginPath(); ctx.arc(s * b * (0.15 + q * 0.2), -b * (0.45 + q * 0.3) + bob, b * (0.05 + q * 0.1), 0, TAU); ctx.fill(); } }); }
      ctx.restore();
    };
    const drawHeart = (x, y, k, t, ph) => {
      const s = u * 17 * k, bob = Math.sin(t * 4 + ph) * s * 0.25;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, y - s * 1.2 + bob, s * 2.6, '255,120,160', 0.5); ctx.restore();
      ctx.save(); ctx.translate(x, y - s * 1.2 + bob); ctx.rotate(Math.sin(t * 3 + ph) * 0.12); const g = ctx.createLinearGradient(0, -s, 0, s); g.addColorStop(0, '#ff9ab5'); g.addColorStop(1, '#e03a70'); ctx.fillStyle = g; ctx.shadowColor = 'rgba(255,90,140,.7)'; ctx.shadowBlur = s * 0.8; heartPath(ctx, 0, 0, s); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-s * 0.4, -s * 0.5, s * 0.18, s * 0.1, -0.6, 0, TAU); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.8, s * 0.2, 0, 0, TAU); ctx.fill();
    };
    const drawPlayer = (x, y, t, g) => {
      const hh = PH, wob = g.stun > 0 ? Math.sin(t * 22) * 0.12 : Math.sin(t * 11) * 0.025, run = Math.sin(t * 13) * hh * 0.035;
      ctx.save(); ctx.translate(x, y); ctx.rotate(wob);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, hh * 0.3, hh * 0.07, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2d2438'; [-1, 1].forEach((s) => { ctx.beginPath(); ctx.roundRect(s * hh * 0.075 - hh * 0.05, -hh * 0.25 + s * run, hh * 0.1, hh * 0.25, hh * 0.04); ctx.fill(); });
      // red cape
      const wave = Math.sin(t * 9) * hh * 0.05;
      const C = CHARS[g.ch] || CHARS[0];
      ctx.fillStyle = C.cape; ctx.beginPath(); ctx.moveTo(-hh * 0.2, -hh * 0.62); ctx.lineTo(hh * 0.2, -hh * 0.62); for (let i = 0; i <= 6; i++) ctx.lineTo(hh * (0.28 - i * 0.093) + (i % 2 ? wave : -wave) * 0.4, -hh * 0.14 + Math.sin(t * 8 + i) * hh * 0.025); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,10,30,.35)'; ctx.lineWidth = 1.5; [-0.1, 0, 0.1].forEach((q) => { ctx.beginPath(); ctx.moveTo(hh * q * 0.6, -hh * 0.6); ctx.lineTo(hh * q * 1.4 + wave * 0.4, -hh * 0.2); ctx.stroke(); });
      // jacket
      ctx.fillStyle = C.jacket; ctx.beginPath(); ctx.roundRect(-hh * 0.17, -hh * 0.64, hh * 0.34, hh * 0.4, hh * 0.08); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-hh * 0.17, -hh * 0.64, hh * 0.34, hh * 0.05);
      // head from behind, beanie with pompom
      if (C.kind === 'bunny') { ctx.fillStyle = C.hat; [-1, 1].forEach((q) => { ctx.save(); ctx.translate(q * hh * 0.07, -hh * 0.9); ctx.rotate(q * 0.18 + Math.sin(t * 6 + q) * 0.05); ctx.beginPath(); ctx.ellipse(0, -hh * 0.14, hh * 0.05, hh * 0.15, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f2a8c0'; ctx.beginPath(); ctx.ellipse(0, -hh * 0.14, hh * 0.022, hh * 0.1, 0, 0, TAU); ctx.fill(); ctx.fillStyle = C.hat; ctx.restore(); }); }
      ctx.fillStyle = C.skin; ctx.beginPath(); ctx.arc(0, -hh * 0.76, hh * 0.14, 0, TAU); ctx.fill();
      ctx.fillStyle = C.hair; ctx.beginPath(); ctx.arc(0, -hh * 0.74, hh * 0.145, 0.1, Math.PI - 0.1); ctx.fill();
      if (C.kind === 'long') { ctx.beginPath(); ctx.roundRect(-hh * 0.15, -hh * 0.78, hh * 0.3, hh * 0.3, hh * 0.1); ctx.fill(); ctx.fillStyle = C.hair; ctx.beginPath(); ctx.arc(0, -hh * 0.8, hh * 0.145, Math.PI, 0); ctx.fill(); ctx.fillStyle = C.hat; for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; ctx.beginPath(); ctx.arc(hh * 0.09 + Math.cos(a) * hh * 0.035, -hh * 0.88 + Math.sin(a) * hh * 0.035, hh * 0.03, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(hh * 0.09, -hh * 0.88, hh * 0.018, 0, TAU); ctx.fill(); }
      else if (C.kind === 'bow') { ctx.beginPath(); ctx.roundRect(-hh * 0.15, -hh * 0.78, hh * 0.3, hh * 0.3, hh * 0.1); ctx.fill(); ctx.fillStyle = C.hair; ctx.beginPath(); ctx.arc(0, -hh * 0.8, hh * 0.145, Math.PI, 0); ctx.fill(); ctx.fillStyle = C.hat; [-1, 1].forEach((q) => { ctx.beginPath(); ctx.ellipse(q * hh * 0.07, -hh * 0.9, hh * 0.07, hh * 0.045, q * 0.4, 0, TAU); ctx.fill(); }); ctx.beginPath(); ctx.arc(0, -hh * 0.9, hh * 0.028, 0, TAU); ctx.fill(); }
      else if (C.kind === 'beanie') { ctx.fillStyle = C.hat; ctx.beginPath(); ctx.arc(0, -hh * 0.79, hh * 0.145, Math.PI, 0); ctx.fill(); ctx.fillRect(-hh * 0.145, -hh * 0.8, hh * 0.29, hh * 0.04); ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(0, -hh * 0.96, hh * 0.05, 0, TAU); ctx.fill(); }
      else if (C.kind === 'cap') { ctx.fillStyle = C.hat; ctx.beginPath(); ctx.arc(0, -hh * 0.79, hh * 0.145, Math.PI, 0); ctx.fill(); ctx.fillRect(-hh * 0.15, -hh * 0.8, hh * 0.3, hh * 0.035); }
      else { ctx.fillStyle = C.hair; ctx.beginPath(); ctx.arc(0, -hh * 0.79, hh * 0.145, Math.PI, 0); ctx.fill(); }
      if (g.stun > 0) for (let i = 0; i < 4; i++) { const a = t * 6 + (i * TAU) / 4; ctx.fillStyle = '#ffe27a'; ctx.font = `${hh * 0.14}px serif`; ctx.textAlign = 'center'; ctx.fillText('★', Math.cos(a) * hh * 0.24, -hh * 1.02 + Math.sin(a) * hh * 0.06); }
      ctx.restore();
    };
    const burst = (g, x, y, n, kind) => { for (let i = 0; i < n; i++) g.fx.push({ x, y, vx: (r() - 0.5) * 340 * u, vy: (-60 - r() * 260) * u, age: 0, life: 0.9 + r() * 0.9, s: (6 + r() * 9) * u, kind, rot: r() * TAU }); };
    const win = (g, t) => { g.state = 'won'; g.wonAt = t; g.friend = { wx: 0, d: 0.58, mood: 'love' }; g.hearts = []; g.bulls = []; tone([523, 659, 784, 1047], 1.6, 0.05); for (let i = 0; i < 40; i++) burst(g, cx + (r() - 0.5) * w * 0.8, h * 0.5, 1, 'heart'); sync(); };
    const lose = (g, t) => { g.state = 'lost'; g.friend = { wx: 0, d: 0.62, mood: 'angry' }; g.bulls = []; g.hearts = []; g.wonAt = t; tone([196, 147, 110], 1.2, 0.07, 'sawtooth'); sync(); };
    const hurt = (g, t, x) => { g.shake = 0.45; thump(); burst(g, x, py - PH * 0.8, 14, 'star'); g.flash = { text: 'bonk!', t }; };
    const pick = (avoid) => { for (let k = 0; k < 8; k++) { const v = (r() - 0.5) * 1.7; if (avoid == null || Math.abs(v - avoid) > 0.4) return v; } return (r() - 0.5) * 1.7; };
    let tNow = 0, dragging = false;
    return {
      frame(t, dtRaw) {
        tNow = t; const dt = Math.min(dtRaw, 0.05), nts = notesRef.current; let g = G.current;
        const nt = net.current, P = peer.current, now = performance.now() / 1000; P.x += (P.wx - P.x) * Math.min(1, dt * 10); const peerOn2 = nt.together && now - P.seen < 3.5;
        for (const m of inbox.current.splice(0)) {
          if (m.k === 'go') { if (g.state === 'play' && g.role === 'host' && nt.id < m.id) continue; G.current = fresh('play', g.ch, 'guest'); g = G.current; g.lastS = now; sync(); tone([392, 523], 0.4, 0.04); }
          else if (m.k === 's') {
            if (g.state === 'ready') { G.current = fresh('play', g.ch, 'guest'); g = G.current; sync(); }
            if (g.role === 'guest' && g.state === 'play') { g.lastS = now; const ch2 = g.got !== m.got || g.bonks !== m.bonks || g.lives !== m.lv || g.maxL !== m.ml; g.got = m.got; g.bonks = m.bonks; g.scroll = m.sc; g.lives = m.lv; g.goal = m.gl; g.maxL = m.ml; g.bulls = m.b.map(([id, wx, d, ph, tp]) => ({ id, wx, d, ph, tp, hit: true, hitP: true })); g.hearts = m.h.map(([id, wx, d, ph]) => ({ id, wx, d, ph })); if (ch2) sync(); }
          } else if (m.k === 'catch' && g.role === 'guest' && g.state === 'play') { tone([[523, 659], [587, 740], [659, 831], [698, 880], [784, 988], [880, 1109]][m.g % 6], 0.8, 0.05); burst(g, cx + m.wx * W0, py - PH * 0.9, 16, 'heart'); if (m.i >= 0) g.msg = { text: nts[m.i], t }; }
          else if (m.k === 'bonk' && m.to === nt.id && g.state === 'play') { g.stun = 1.1; hurt(g, t, cx + g.pl.wx * W0); }
          else if (m.k === 'won' && g.role === 'guest' && g.state === 'play') win(g, t);
          else if (m.k === 'lost' && g.role === 'guest' && g.state === 'play') lose(g, t);
        }
        const spd = 0.4 + Math.min(g.got, 12) * 0.02, playing = g.state === 'play';
        g.scroll += (g.state === 'ready' ? 0.05 : spd) * dt;
        if (keys.current.l) g.pl.tx -= dt * 1.9; if (keys.current.r) g.pl.tx += dt * 1.9; g.pl.tx = clamp(g.pl.tx, -1, 1);
        if (g.stun > 0) g.stun -= dt; else g.pl.wx += (g.pl.tx - g.pl.wx) * Math.min(1, dt * 9);
        g.shake = Math.max(0, g.shake - dt);
        const px = cx + g.pl.wx * W0;
        if (playing && g.role === 'host') {
          const two = peerOn2; g.nb -= dt; g.nh -= dt;
          if (g.nb <= 0 && g.bulls.filter((b) => b.d < 1.3).length < (two ? 2 : 1)) {
            const q = r(), tp = g.got >= 3 && q < 0.22 ? 'herd' : g.got >= 2 && q < 0.5 ? 'fast' : g.got >= 1 && q < 0.75 ? 'zig' : 'norm';
            if (tp === 'herd') { const lanes = [-0.9, -0.3, 0.3, 0.9], gap = (r() * 4) | 0; lanes.forEach((wx, i) => { if (i !== gap) g.bulls.push({ id: g.nid++, wx, d: 0, hit: false, hitP: false, ph: r() * 6, tp }); }); g.flash = { text: 'HERD!', t }; }
            else g.bulls.push({ id: g.nid++, wx: pick(), d: 0, hit: false, hitP: false, ph: r() * 6, tp });
            g.nb = Math.max(1.0, 2.5 - g.got * 0.22) * (two ? 0.8 : 1); snort();
          }
          if (g.nh <= 0 && g.hearts.length < (two ? 4 : 3)) { const near = g.bulls.find((b) => b.d < 0.7); g.hearts.push({ id: g.nid++, wx: pick(near?.wx), d: 0, ph: r() * 6 }); g.nh = 0.9 + r() * 0.8; }
          g.bulls.forEach((b) => {
            b.d += spd * 1.55 * dt * (SPM[b.tp] || 1);
            if (b.tp === 'zig' && b.d < 0.85) b.wx = clamp(b.wx + Math.sin(t * 4.5 + b.ph) * dt * 1.5, -1.05, 1.05);
            if ((b.tp || 'norm') !== 'herd' && b.tp !== 'zig' && b.d < 0.6) { const tg = two && Math.abs(P.x - b.wx) < Math.abs(g.pl.wx - b.wx) ? P.x : g.pl.wx; b.wx += (tg - b.wx) * dt * 0.95; }
            if (!b.hit && b.d > 0.92 && b.d < 1.08 && Math.abs(b.wx - g.pl.wx) < 0.3) { b.hit = true; g.stun = 1.1; g.bonks += 1; g.lives -= 1; hurt(g, t, px); if (g.lives <= 0) { lose(g, t); if (nt.together) nt.room?.send({ k: 'lost', id: nt.id }); } sync(); }
            else if (!b.hit && !b.near && b.d > 1.08 && Math.abs(b.wx - g.pl.wx) < 0.62) { b.near = true; if (g.stun <= 0) { g.flash = { text: 'close one!', t }; tone([880, 1175], 0.2, 0.03); } }
            if (two && !b.hitP && b.d > 0.92 && b.d < 1.08 && now > P.stunUntil && Math.abs(b.wx - P.x) < 0.3) { b.hitP = true; P.stunUntil = now + 1.1; g.bonks += 1; g.lives -= 1; nt.room?.send({ k: 'bonk', id: nt.id, to: P.id }); if (g.lives <= 0) { lose(g, t); nt.room?.send({ k: 'lost', id: nt.id }); } sync(); }
          });
          g.bulls = g.bulls.filter((b) => b.d < 1.5);
          g.hearts.forEach((hh) => {
            hh.d += spd * dt;
            if (hh.got || hh.d < 0.9 || hh.d > 1.1) return;
            const mine = g.stun <= 0 && Math.abs(hh.wx - g.pl.wx) < 0.22, theirs = two && !P.stun && now > P.stunUntil && Math.abs(hh.wx - P.x) < 0.22;
            if (!mine && !theirs) return;
            hh.got = true; g.got += 1; const ni = noteAt(g.got, g.goal, nts.length); tone([[523, 659], [587, 740], [659, 831], [698, 880], [784, 988], [880, 1109]][(g.got - 1) % 6], 0.8, 0.05);
            burst(g, cx + hh.wx * W0, py - PH * 0.9, 16, 'heart'); if (ni >= 0) g.msg = { text: nts[ni], t };
            if (nt.together) nt.room?.send({ k: 'catch', id: nt.id, i: ni, g: g.got - 1, wx: hh.wx });
            if (g.got >= g.goal) { win(g, t); if (nt.together) nt.room?.send({ k: 'won', id: nt.id }); }
            sync();
          });
          g.hearts = g.hearts.filter((hh) => !hh.got && hh.d < 1.3);
          if (two && t - g.sentS > 0.07) { g.sentS = t; nt.room?.send({ k: 's', id: nt.id, got: g.got, bonks: g.bonks, sc: g.scroll, lv: g.lives, gl: g.goal, ml: g.maxL, b: g.bulls.map((b) => [b.id, +b.wx.toFixed(3), +b.d.toFixed(3), b.ph, b.tp || 'norm']), h: g.hearts.map((q) => [q.id, +q.wx.toFixed(3), +q.d.toFixed(3), q.ph]) }); }
        } else if (playing) {
          g.bulls.forEach((b) => { b.d += spd * 1.55 * dt * (SPM[b.tp] || 1); }); g.hearts.forEach((q) => { q.d += spd * dt; });
          g.bulls = g.bulls.filter((b) => b.d < 1.5); g.hearts = g.hearts.filter((q) => q.d < 1.3);
          if (now - g.lastS > 3) { g.role = 'host'; g.nb = 1; g.nh = 0.5; }
        }
        if (nt.together && t - (nt.sentP || 0) > 0.07) { nt.sentP = t; nt.room?.send({ k: 'p', id: nt.id, ch: g.ch, wx: +g.pl.wx.toFixed(3), stun: g.stun > 0 }); }
        if (g.state === 'won' && !g.endShown && t - g.wonAt > 1.3) { g.endShown = true; sync(); }
        if (g.state === 'won' && r() < dt * 6) g.fx.push({ x: r() * w, y: -10, vx: (r() - 0.5) * 30, vy: 60 + r() * 60, age: 0, life: 6, s: (8 + r() * 8) * u, kind: 'heart', rot: r() * TAU });

        // ---- draw
        ctx.save(); if (g.shake > 0) ctx.translate((r() - 0.5) * 14 * g.shake * 2, (r() - 0.5) * 10 * g.shake * 2);
        ctx.drawImage(bgCv, 0, 0, w, h);
        // ground
        const gg = ctx.createLinearGradient(0, hy, 0, h); gg.addColorStop(0, '#6f7a4a'); gg.addColorStop(0.25, '#3f7a47'); gg.addColorStop(1, '#25492f'); ctx.fillStyle = gg; ctx.fillRect(0, hy, w, h - hy);
        const phase = g.scroll * 14, fr = phase % 1, bi = Math.floor(phase);
        for (let i = 0; i < 40; i++) { const d1 = (i - fr) / 14, d2 = (i + 1 - fr) / 14; if (d1 > dmax) break; if (((i + bi) & 1) === 0) { const y1 = Y(Math.max(0, d1)), y2 = Y(Math.min(dmax, d2)); ctx.fillStyle = 'rgba(0,0,0,.09)'; ctx.fillRect(0, y1, w, y2 - y1 + 1); } }
        // flowers and grass
        flowers.forEach((f) => { const d = (f.d0 + g.scroll * 1.0) % dmax; if (d < 0.04) return; const k = SC(d), fx = cx + f.wx * W0 * k, fy = Y(d); if (fx < -10 || fx > w + 10) return; ctx.strokeStyle = 'rgba(30,70,40,.8)'; ctx.lineWidth = Math.max(1, 1.6 * k); ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 9 * u * k); ctx.stroke(); ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(fx, fy - 10 * u * k, 2.8 * u * k, 0, TAU); ctx.fill(); });
        const fog = ctx.createLinearGradient(0, hy - 4, 0, hy + h * 0.16); fog.addColorStop(0, 'rgba(255,190,140,.55)'); fog.addColorStop(1, 'rgba(255,190,140,0)'); ctx.fillStyle = fog; ctx.fillRect(0, hy - 4, w, h * 0.16 + 4);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; flies.forEach((f) => glowDot(ctx, f.x + Math.sin(t * 0.7 + f.p) * 14, f.y + Math.cos(t * 0.9 + f.p) * 10, (5 + f.s * 3) * u, '255,230,140', 0.45 + 0.4 * Math.sin(t * 3 + f.p))); ctx.restore();
        // entities far to near
        const ents = [];
        g.hearts.forEach((e) => ents.push({ d: e.d, k: 'h', e })); g.bulls.forEach((e) => ents.push({ d: e.d, k: 'b', e })); if (g.friend) ents.push({ d: g.friend.d, k: 'f', e: g.friend });
        ents.sort((a, b) => a.d - b.d);
        let playerDone = false;
        const drawP = () => {
          if (peerOn2) { const qx = cx + P.x * W0; drawPlayer(qx, py, t, { ch: P.ch, stun: P.stun ? 1 : 0 }); ctx.save(); ctx.font = `600 ${Math.max(13, 15 * u)}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4dc'; ctx.shadowColor = 'rgba(30,10,30,.9)'; ctx.shadowBlur = 6; ctx.fillText((CHARS[P.ch] || CHARS[0]).n, qx, py + 20 * u); ctx.restore(); }
          drawPlayer(px, py, t, g); playerDone = true;
        };
        ents.forEach((en) => {
          if (!playerDone && en.d > 1.0) drawP();
          const sc = SC(Math.min(en.d, 1.4)), x = cx + en.e.wx * W0 * sc, y = Y(en.d);
          if (en.k === 'b') { const b = en.e; if (b.d > 0.6 && b.d < 0.95) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x, y - B * sc * 0.8, B * sc * 1.2, '255,60,40', 0.35 + 0.2 * Math.sin(t * 30)); ctx.restore(); } drawBull(x, y, sc, t, 'angry', b.ph, b.tp); }
          else if (en.k === 'f') drawBull(x, y, sc, t, en.e.mood, 0);
          else drawHeart(x, y, sc, t, en.e.ph);
        });
        if (!playerDone) drawP();
        // particles
        for (let j = g.fx.length - 1; j >= 0; j--) { const p = g.fx[j]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * u * dt * (p.kind === 'heart' && g.state === 'won' && p.y < h ? 0.1 : 1); p.rot += dt * 3; if (p.age > p.life || p.y > h + 40) { g.fx.splice(j, 1); continue; } const a = clamp(1 - p.age / p.life, 0, 1); ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot * 0.3); if (p.kind === 'heart') { ctx.fillStyle = '#ff7a9c'; ctx.shadowColor = 'rgba(255,120,160,.8)'; ctx.shadowBlur = 8; heartPath(ctx, 0, 0, p.s * 0.7); ctx.fill(); } else { ctx.fillStyle = '#ffe27a'; ctx.font = `${p.s * 1.6}px serif`; ctx.textAlign = 'center'; ctx.fillText('★', 0, 0); } ctx.restore(); }
        // message and flash
        const showMsg = (txt, y0, size, a) => { ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.font = `600 ${size}px ${SCRIPT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const lines = wrapText(ctx, txt, w * 0.84), lh = size * 1.15, ys = y0 - ((lines.length - 1) * lh) / 2; ctx.shadowColor = 'rgba(40,10,40,.9)'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff4dc'; lines.forEach((ln, i) => ctx.fillText(ln, w / 2, ys + i * lh)); ctx.restore(); };
        if (g.msg) { const q = t - g.msg.t; if (q < 4.2) { const sg = ctx.createRadialGradient(cx, h * 0.13, 10, cx, h * 0.13, w * 0.6); sg.addColorStop(0, `rgba(20,8,30,${0.55 * clamp(Math.min(q / 0.4, (4.2 - q) / 0.6), 0, 1)})`); sg.addColorStop(1, 'rgba(20,8,30,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h * 0.32); showMsg(g.msg.text, h * 0.13, Math.max(24, Math.min(40, w * 0.082)), Math.min(q / 0.4, (4.2 - q) / 0.6)); } }
        if (g.state === 'lost') showMsg('the saand won this round', h * 0.15, Math.max(28, Math.min(46, w * 0.09)), 1);
        if (g.flash) { const q = t - g.flash.t; if (q < 0.9) showMsg(g.flash.text, h * 0.34 - q * 30, Math.max(34, Math.min(56, w * 0.11)), 1 - q / 0.9); }
        ctx.restore();
        ctx.drawImage(grainCv, 0, 0, w, h); ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
        if (g.shake > 0.05) { ctx.fillStyle = `rgba(255,30,30,${Math.min(0.35, g.shake * 0.8)})`; ctx.fillRect(0, 0, w, h); }
      },
      down(x) { dragging = true; G.current.pl.tx = clamp((x - cx) / W0, -1, 1); },
      move(x) { if (dragging || tNow >= 0) G.current.pl.tx = clamp((x - cx) / W0, -1, 1); },
      up() { dragging = false; },
    };
  }, []);

  const over = hud.state === 'won' || hud.state === 'lost';
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#241a46' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Saand dash. Drag left and right to dodge the bull and catch the hearts." />
      </div>
      {hud.state === 'play' && <div className="sd-hud" role="status"><div className="sd-bar" aria-label={`${hud.got} of ${hud.goal} hearts`}><i style={{ width: `${Math.min(100, (hud.got / hud.goal) * 100)}%` }} /><b>♥ {hud.got}<small>/{hud.goal}</small></b></div><div className="sd-lives">{Array.from({ length: hud.maxL }, (_, i) => <span key={i} className={i < hud.lives ? 'on' : ''}>{i < hud.lives ? '❤' : '♡'}</span>)}</div></div>}
      {hud.state === 'ready' && <div className="sd-mode"><button type="button" className={!together ? 'on' : ''} onClick={() => setTogether(false)}>Solo</button><button type="button" className={together ? 'on' : ''} onClick={() => setTogether(true)}>Together</button>{together && <i>{peerOn ? 'partner is here ♥' : 'waiting for partner… open this on their phone'}</i>}</div>}
      {hud.state === 'ready' && <div className="sd-pick" role="radiogroup" aria-label="Choose your character">{CHARS.map((c, i) => <button type="button" key={c.n} role="radio" aria-checked={ch === i} className={`sd-ch${ch === i ? ' on' : ''}`} onClick={() => choose(i)}><span>{c.e}</span><b>{c.n}</b></button>)}</div>}
            {hud.state === 'ready' && <div className="sd-intro"><h3>Saand Dash</h3><div className="sd-rules"><span>👆 drag to dodge</span><span>♥ catch hearts</span><span>🐂 {together && peerOn ? '5' : '3'} lives</span></div><p>Fast black bulls, golden zig-zaggers and herds.</p><button type="button" className="fx-btn sd-go sd-in" disabled={together && !peerOn} onClick={begin}>{together && !peerOn ? 'Waiting for partner…' : "Let's go"}</button></div>}
      {over && <button type="button" className="fx-btn sd-go" onClick={begin}>Play again</button>}
      {hud.state === 'won' && G.current.endShown && <EndNotes text={text} fallback={`${hud.bonks ? `Bonked ${hud.bonks} time${hud.bonks > 1 ? 's' : ''}` : 'Not one bonk'}. Every heart caught.`} sign={sign || 'me'} />}
    </div>
  );
}
