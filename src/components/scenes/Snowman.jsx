import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { box, limb } from './people';
import { bundled, night, pine, snowfall } from './winter';

const SIZES = [64, 48, 38]; // base, middle, head
const AT = [-58, -152, -228];
const NEED = 460; // how far to roll for a full ball
const TABS = ['hat', 'eyes', 'nose', 'scarf', 'arms', 'buttons'];
const COUNT = { hat: 6, eyes: 4, nose: 4, scarf: 4, arms: 4, buttons: 4 };
const NAMES = {
  hat: ['top hat', 'beanie', 'santa hat', 'crown', 'earmuffs', 'no hat'],
  eyes: ['coal', 'googly', 'sleepy', 'glasses'],
  nose: ['carrot', 'button', 'pink', 'long carrot'],
  scarf: ['red', 'green', 'blue', 'rainbow'],
  arms: ['sticks', 'candy canes', 'waving', 'hearts'],
  buttons: ['coal', 'colourful', 'hearts', 'snowflakes'],
};
const SCARF = [['#c8432f', '#f3e6d4'], ['#2f7a4c', '#c8432f'], ['#3b73b5', '#fff'], ['#e8495f', '#ffd36b', '#59b07a', '#4a9fd8']];
const BTN = ['#3b2a2a', '#e8495f', '#4a9fd8', '#f2b53c'];

const rollNote = 'Roll the snow. Drag it around, round and round.';
const WORDS = [rollNote, 'Stack him up. One more ball.', 'Now dress him. Pick anything.', 'Look at our little guy. I love him.'];

function ball(g, r) {
  const f = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  f.addColorStop(0, '#ffffff'); f.addColorStop(0.7, '#e9eefc'); f.addColorStop(1, '#b8c3ea');
  oval(g, 0, 0, r, r, f);
  const q = rng(Math.round(r)); for (let i = 0; i < 18; i++) oval(g, (q() - 0.5) * r * 1.4, (q() - 0.5) * r * 1.4, 1.2, 1, 'rgba(170,185,230,.35)');
}

function hat(g, k) {
  g.save(); g.translate(0, -30);
  if (k === 0) { box(g, -40, -4, 80, 11, 5, '#2b2632'); box(g, -25, -46, 50, 44, 5, '#2b2632'); box(g, -25, -16, 50, 9, 0, '#d9566f'); box(g, -22, -44, 8, 36, 3, 'rgba(255,255,255,.12)'); }
  if (k === 1) { g.beginPath(); g.arc(0, 0, 38, Math.PI, 0); g.fillStyle = '#4a9fd8'; g.fill(); box(g, -40, -8, 80, 14, 7, '#2f78b0'); for (let i = -3; i <= 3; i++) g.fillRect(i * 11 - 1, -8, 2, 14); oval(g, 0, -40, 10, 10, '#fff'); }
  if (k === 2) { g.beginPath(); g.moveTo(-38, 0); g.quadraticCurveTo(-30, -50, 18, -58); g.quadraticCurveTo(50, -54, 52, -26); g.quadraticCurveTo(24, -38, 38, 0); g.closePath(); g.fillStyle = '#d9344c'; g.fill(); box(g, -42, -8, 84, 16, 8, '#fff'); oval(g, 52, -22, 10, 10, '#fff'); }
  if (k === 3) { g.beginPath(); g.moveTo(-30, 4); g.lineTo(-34, -34); g.lineTo(-16, -16); g.lineTo(0, -42); g.lineTo(16, -16); g.lineTo(34, -34); g.lineTo(30, 4); g.closePath(); g.fillStyle = '#f2c14b'; g.fill(); g.strokeStyle = '#b8891f'; g.lineWidth = 2; g.stroke(); [[-34, -36, '#e8495f'], [0, -44, '#4a9fd8'], [34, -36, '#59b07a']].forEach(([x, y, c]) => oval(g, x, y, 4, 4, c)); }
  if (k === 4) { g.strokeStyle = '#6b4a8f'; g.lineWidth = 5; g.beginPath(); g.arc(0, 18, 42, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); [-1, 1].forEach((d) => { oval(g, d * 42, 24, 13, 15, '#ef94b1'); oval(g, d * 42 - d * 3, 21, 5, 6, '#ffc3d6'); }); }
  g.restore();
}
function eyes(g, k, t) {
  if (k === 0) { [-13, 13].forEach((d) => oval(g, d, -6, 4.8, 4.8, '#26222b')); for (let i = 0; i < 5; i++) oval(g, (i - 2) * 7, 17 - Math.abs(i - 2) * 3, 2.6, 2.6, '#26222b'); }
  if (k === 1) { [-13, 13].forEach((d, i) => { oval(g, d, -6, 10, 10, '#fff'); g.strokeStyle = '#555'; g.lineWidth = 1.2; g.beginPath(); g.arc(d, -6, 10, 0, 7); g.stroke(); oval(g, d + Math.sin(t * 2 + i) * 3, -4 + Math.cos(t * 2.4 + i) * 3, 4.6, 4.6, '#222'); }); g.strokeStyle = '#26222b'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, 10, 12, 0.25, Math.PI - 0.25); g.stroke(); }
  if (k === 2) { g.strokeStyle = '#26222b'; g.lineWidth = 3; g.lineCap = 'round'; [-13, 13].forEach((d) => { g.beginPath(); g.arc(d, -6, 7, 0.2, Math.PI - 0.2); g.stroke(); }); oval(g, 0, 18, 5, 4, '#26222b'); }
  if (k === 3) { [-14, 14].forEach((d) => { oval(g, d, -6, 3.6, 3.6, '#26222b'); g.strokeStyle = '#2b2632'; g.lineWidth = 3; g.beginPath(); g.arc(d, -6, 11, 0, 7); g.stroke(); oval(g, d - 4, -10, 3, 2, 'rgba(255,255,255,.7)'); }); g.beginPath(); g.moveTo(-3, -6); g.lineTo(3, -6); g.stroke(); g.beginPath(); g.arc(0, 8, 11, 0.3, Math.PI - 0.3); g.stroke(); }
}
function nose(g, k) {
  if (k === 0) { g.beginPath(); g.moveTo(-3, 0); g.lineTo(32, 5); g.lineTo(-3, 11); g.closePath(); g.fillStyle = '#ee8a2f'; g.fill(); g.strokeStyle = '#c4671a'; g.lineWidth = 1.2; [10, 18, 25].forEach((x) => { g.beginPath(); g.moveTo(x, 3); g.lineTo(x - 1, 9); g.stroke(); }); }
  if (k === 1) { oval(g, 0, 6, 6, 6, '#3b2a2a'); oval(g, -2, 4, 2, 2, 'rgba(255,255,255,.6)'); }
  if (k === 2) { oval(g, 0, 6, 8, 7, '#ff8fa8'); oval(g, -2, 3, 3, 2, '#ffc3d3'); }
  if (k === 3) { g.beginPath(); g.moveTo(-3, 0); g.lineTo(52, 12); g.lineTo(-3, 11); g.closePath(); g.fillStyle = '#f0952f'; g.fill(); oval(g, 40, 10, 2, 2, '#4a8f3a'); }
}
function scarf(g, k) {
  const c = SCARF[k];
  const stripe = (path) => { g.save(); path(); g.clip(); c.forEach((col, i) => { g.fillStyle = col; g.fillRect(-40 + i * (80 / c.length), -20, 80 / c.length + 1, 80); }); g.restore(); };
  if (k === 3) { stripe(() => { g.beginPath(); g.roundRect(-36, -10, 72, 18, 9); }); stripe(() => { g.beginPath(); g.roundRect(12, -2, 17, 46, 6); }); }
  else { box(g, -36, -10, 72, 18, 9, c[0]); box(g, 12, -2, 17, 46, 6, c[0]); g.fillStyle = c[1]; [4, 18, 32].forEach((y) => g.fillRect(12, y, 17, 4)); }
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-30, -8, 60, 3);
}
function arms(g, k, t) {
  const wave = k === 2 ? Math.sin(t * 5) * 0.18 : 0;
  [-1, 1].forEach((d) => {
    g.save();
    if (k === 2 && d === 1) { g.translate(40, 0); g.rotate(-0.7 + wave); g.translate(-40, 0); }
    const col = k === 1 ? '#fff' : '#6b4128';
    limb(g, [[d * 40, 0], [d * 72, -6], [d * 96, -34]], k === 1 ? 9 : 6, col);
    if (k === 1) { g.save(); g.setLineDash([5, 6]); limb(g, [[d * 40, 0], [d * 72, -6], [d * 96, -34]], 9, '#d8364f'); g.restore(); oval(g, d * 100, -40, 7, 7, '#d8364f'); }
    else { limb(g, [[d * 78, -16], [d * 92, -12], [d * 102, -14]], 4, col); }
    if (k === 3 && d === 1) heart(g, 108, -48 + Math.sin(t * 3) * 2, 11, '#ff7f9c');
    g.restore();
  });
}
function buttons(g, k) {
  [-18, 0, 18].forEach((d, i) => {
    const c = k === 0 ? BTN[0] : BTN[(i + 1) % 4];
    if (k === 2) heart(g, 0, d, 7, '#e8495f');
    else if (k === 3) { g.strokeStyle = '#6aa3e0'; g.lineWidth = 2; for (let a = 0; a < 3; a++) { g.save(); g.translate(0, d); g.rotate((a * Math.PI) / 3); g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.stroke(); g.restore(); } }
    else { oval(g, 0, d, 6, 6, c); oval(g, -2, d - 2, 2, 2, 'rgba(255,255,255,.55)'); }
  });
}

// One whole snowman. (x, y) is the snow under him.
function man(g, x, y, k, look, parts, t, squash = {}, hop = 0) {
  g.save(); g.translate(x, y + hop * k); g.scale(k, k);
  const sq = (n) => { const a = squash[n]; return a === undefined ? 1 : 1 + Math.sin(Math.min(1, (t - a) / 0.35) * Math.PI) * 0.12 * (t - a < 0.35 ? 1 : 0); };
  if (parts > 2) { g.save(); g.translate(0, -160); arms(g, look.arms, t); g.restore(); }
  [0, 1, 2].forEach((i) => { if (parts <= i) return; g.save(); g.translate(0, AT[i]); g.scale(sq('b' + i), 2 - sq('b' + i)); ball(g, SIZES[i]); g.restore(); });
  if (parts > 2) {
    const dress = (n, fn, at) => { if (look[n] === undefined) return; g.save(); g.translate(0, at); const s = sq(n); g.scale(s, 2 - s); fn(); g.restore(); };
    dress('buttons', () => buttons(g, look.buttons), -152); dress('scarf', () => scarf(g, look.scarf), -192);
    dress('eyes', () => eyes(g, look.eyes, t), -236); dress('nose', () => nose(g, look.nose), -236);
    if (look.hat !== undefined && look.hat < 5) dress('hat', () => hat(g, look.hat), -228);
  }
  g.restore();
}

function tabIcon(g, tab, k, x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (tab === 'hat') { g.translate(0, 20); if (k < 5) hat(g, k); }
  if (tab === 'eyes') { g.translate(0, 4); eyes(g, k, t); }
  if (tab === 'nose') { g.translate(-10, -4); nose(g, k); }
  if (tab === 'scarf') { g.translate(0, 4); scarf(g, k); }
  if (tab === 'arms') { g.scale(0.55, 0.55); g.translate(-24, 14); arms(g, k, t); }
  if (tab === 'buttons') { buttons(g, k); }
  g.restore();
}

const fresh = () => ({ balls: 0, look: { arms: 0, buttons: 0, scarf: 0, eyes: 0, nose: 0 }, tab: 'hat', roll: null, trail: [], squash: {}, done: null, sparks: [], t: 0, spin: 0 });

export function Snowman({ text, sign }) {
  const [hud, setHud] = useState({ stage: 0, tab: 'hat', done: false, made: 0 });
  const S = useRef({ ...fresh(), family: [] });
  const sync = () => { const s = S.current; setHud({ stage: s.balls < 3 ? s.balls : s.done === null ? 3 : 4, tab: s.tab, done: s.done !== null, made: s.family.length }); };
  const finish = () => { const s = S.current; s.done = s.t; s.family.push({ ...s.look }); sfx.jingle(); sync(); };
  const again = () => { const family = S.current.family.slice(-3), t = S.current.t; S.current = { ...fresh(), family, t }; sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, floor = h * 0.55, tabsY = h * 0.615, optsY = h * 0.615 + 78 * u;
    const optX = (i, n) => w / 2 + (i - (n - 1) / 2) * 58 * u;
    const tabX = (i) => w / 2 + (i - 2.5) * 62 * u;
    const burst = (x, y, n = 12, c = '#fff') => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; S.current.sparks.push({ x, y, vx: Math.cos(a) * (50 + Math.random() * 60), vy: Math.sin(a) * (50 + Math.random() * 60) - 40, at: S.current.t, c }); } };
    const place = () => {
      const s = S.current, i = s.balls;
      s.squash['b' + i] = s.t; s.balls += 1; s.roll = null; s.trail = [];
      sfx.thud(); burst(cx, floor + AT[i] * u, 14);
      if (s.balls === 3) setTimeout(() => sfx.chime(), 300);
      sync();
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.done !== null) return;
        if (s.balls < 3) { if (y > h * 0.62) s.roll = { x, y, len: 0, sx: x }; return; }
        if (Math.abs(y - tabsY) < 20 * u) { const i = TABS.findIndex((_, n) => Math.abs(x - tabX(n)) < 30 * u); if (i >= 0) { s.tab = TABS[i]; sfx.pick(); sync(); } return; }
        if (Math.abs(y - optsY) < 34 * u) {
          const n = COUNT[s.tab], i = Array.from({ length: n }, (_, q) => q).find((q) => Math.abs(x - optX(q, n)) < 28 * u);
          if (i !== undefined) { s.look[s.tab] = i; s.squash[s.tab] = s.t; sfx.pop(); burst(cx, floor + (s.tab === 'hat' ? -262 : s.tab === 'scarf' ? -192 : s.tab === 'arms' || s.tab === 'buttons' ? -152 : -236) * u, 9, '#fff7c9'); }
        }
      },
      move(x, y) {
        const r = S.current.roll;
        if (!r) return;
        const d = Math.hypot(x - r.x, y - r.y);
        r.len += d; r.x = x; r.y = Math.max(h * 0.62, Math.min(h * 0.93, y));
        S.current.trail.push([x, r.y]); if (S.current.trail.length > 60) S.current.trail.shift();
        r.beat = (r.beat || 0) + d; if (r.beat > 26) { r.beat = 0; sfx.pipe(); }
      },
      up() {
        const s = S.current, r = s.roll;
        if (!r) return;
        if (r.len >= NEED * 0.7 || r.len < 14) place(); else { s.roll = null; s.trail = []; sfx.no(); }
      },
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        night(g, w, h, t, 0.55);
        const au = g.createLinearGradient(0, h * 0.05, 0, h * 0.35); au.addColorStop(0, 'rgba(120,255,200,.0)'); au.addColorStop(0.5, 'rgba(120,230,210,.12)'); au.addColorStop(1, 'rgba(120,255,200,0)'); g.fillStyle = au; g.fillRect(0, h * 0.05, w, h * 0.3);
        pine(g, w * 0.08, h * 0.55, 1.2 * u); pine(g, w * 0.93, h * 0.57, 1.4 * u);
        // ground snow in front
        const sn = g.createLinearGradient(0, floor - 30 * u, 0, h); sn.addColorStop(0, '#e8ecfa'); sn.addColorStop(1, '#aab6df'); g.fillStyle = sn; g.beginPath(); g.moveTo(0, floor - 12 * u); for (let x = 0; x <= w + 10; x += 12) g.lineTo(x, floor - 12 * u + Math.sin(x * 0.02) * 6 * u); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        // snowmen we finished earlier stand behind
        s.family.forEach((look, i) => { const side = i % 2 ? 1 : -1, x = cx + side * (118 + Math.floor(i / 2) * 58) * u; man(g, x, floor - 16 * u - Math.floor(i / 2) * 6 * u, 0.36 * u, look, 3, t, {}, -Math.abs(Math.sin(t * 2 + i)) * 4); });
        const all = s.done !== null, join = all ? ease((t - s.done) / 1.4) : 0;
        if (all) { bundled(g, 'him', cx - (260 - 130 * join) * u, floor - 190 * u, 0.5 * u, t, true, 0.1); bundled(g, 'her', cx + (260 - 130 * join) * u, floor - 180 * u, 0.48 * u, t, true, -0.1, join); }
        oval(g, cx, floor + 4 * u, 90 * u, 14 * u, 'rgba(90,100,150,.3)');
        if (!s.balls && !s.roll) { g.setLineDash([7, 9]); g.strokeStyle = 'rgba(70,80,140,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, floor + AT[0] * u, 64 * u, 0, 7); g.stroke(); g.setLineDash([]); }
        else if (s.balls < 3) { g.setLineDash([7, 9]); g.strokeStyle = 'rgba(70,80,140,.55)'; g.beginPath(); g.arc(cx, floor + AT[s.balls] * u, SIZES[s.balls] * u, 0, 7); g.stroke(); g.setLineDash([]); }
        man(g, cx, floor, u, s.look, s.balls, t, s.squash, all ? -Math.abs(Math.sin(t * 3)) * 7 : 0);
        // the ball being rolled leaves a trail through the snow
        if (s.roll) {
          const r = s.roll, k = Math.min(1, 0.3 + (r.len / NEED) * 0.7), R = SIZES[s.balls] * u * k;
          g.strokeStyle = 'rgba(120,135,190,.22)'; g.lineWidth = R * 0.8; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); s.trail.forEach(([x, y], i) => (i ? g.lineTo(x, y + R * 0.5) : g.moveTo(x, y + R * 0.5))); g.stroke();
          g.save(); g.translate(r.x, r.y); g.rotate(r.len * 0.03); ball(g, R); g.restore();
          if (k >= 1) { g.fillStyle = '#fff1d6'; g.font = `600 ${18 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText('big enough, let go', r.x, r.y - R - 12 * u); }
        } else if (s.balls < 3) {
          const R = SIZES[s.balls] * 0.5 * u, y = h * 0.8 + Math.sin(t * 2.4) * 4 * u;
          oval(g, cx, y + R * 0.9, R * 1.1, R * 0.28, 'rgba(70,80,140,.28)'); g.save(); g.translate(cx, y); ball(g, R); g.restore();
        }
        // dressing tray
        if (s.balls >= 3 && !all) {
          box(g, w / 2 - 188 * u, tabsY - 26 * u, 376 * u, 134 * u, 22 * u, 'rgba(24,26,64,.5)');
          TABS.forEach((n, i) => { const on = s.tab === n; box(g, tabX(i) - 28 * u, tabsY - 14 * u, 56 * u, 28 * u, 14 * u, on ? '#fff1de' : 'rgba(255,255,255,.14)'); g.fillStyle = on ? '#5a2630' : '#fff1de'; g.font = `600 ${12.5 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, tabX(i), tabsY + 1); g.textBaseline = 'alphabetic'; });
          const n = COUNT[s.tab];
          for (let i = 0; i < n; i++) {
            const on = s.look[s.tab] === i, x = optX(i, n);
            oval(g, x, optsY, 27 * u, 27 * u, on ? '#fff1de' : 'rgba(255,255,255,.2)'); if (on) { g.strokeStyle = '#ffd36b'; g.lineWidth = 3; g.beginPath(); g.arc(x, optsY, 29 * u, 0, 7); g.stroke(); }
            g.save(); g.beginPath(); g.arc(x, optsY, 26 * u, 0, 7); g.clip(); tabIcon(g, s.tab, i, x, optsY, 0.52 * u, t); g.restore();
            if (s.tab === 'hat' && i === 5) { g.fillStyle = '#5a2630'; g.font = `600 ${11 * u}px 'DM Sans',sans-serif`; g.textAlign = 'center'; g.fillText('none', x, optsY + 4 * u); }
          }
          g.fillStyle = '#ffe9d6'; g.font = `600 ${17 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText(NAMES[s.tab][s.look[s.tab]] || 'no hat', w / 2, tabsY + 36 * u);
        }
        s.sparks = s.sparks.filter((p) => { const age = t - p.at; if (age > 0.6) return false; p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; oval(g, p.x, p.y, 3 * u * (1 - age / 0.6), 3 * u * (1 - age / 0.6), p.c); return true; });
        if (all) for (let i = 0; i < 12; i++) { const q = (t * 0.22 + i / 12) % 1; g.save(); g.globalAlpha = (1 - q) * join; heart(g, cx + Math.sin(i * 2.4 + t) * 110 * u, floor - 120 * u - q * 260 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        glow(g, cx, floor - 150 * u, 130 * u, '200,215,255', 0.08);
        snowfall(g, w, h, t);
      },
    };
  }, []);

  const { stage, done, made } = hud;
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Build a snowman. Drag in the snow to roll each ball, then dress him." />
      </div>
      {stage === 3 && !done && <button type="button" className="fx-btn" onClick={finish}>ta-da!</button>}
      {done && <button type="button" className="fx-btn" onClick={again}>{made >= 3 ? 'build another' : 'build another (' + made + ' so far)'}</button>}
      {done
        ? <EndNotes text={text} fallback={WORDS[3]} sign={sign || 'us'} />
        : <div className="cn-note" key={stage}><div className="cn-note-text">{WORDS[Math.min(stage, 2)]}</div></div>}
    </div>
  );
}
