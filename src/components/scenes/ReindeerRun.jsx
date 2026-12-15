import { useRef, useState } from 'react';
import { ease, glow, oval, rng } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { sfx } from '../../lib/sfx';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { box, herHead, hisHead, limb } from './people';

const LIVES = 3;
const TRACK = 11000; // world units to the cabin
const SPEED = 330;
const GRAV = 2300;
const HANG = 1050;

// Pre-lay the whole track: obstacles with fair gaps, and star arcs above some of them.
function lay(seed) {
  const r = rng(seed), obs = [], stars = [];
  let x = 1100;
  while (x < TRACK - 900) {
    const kind = Math.floor(r() * 3), w = [58, 84, 50][kind], h = [46, 34, 96][kind];
    obs.push({ x, kind, w, h, hit: false });
    if (r() > 0.35) for (let n = 0; n < 5; n++) stars.push({ x: x - 120 + n * 60, y: 70 + Math.sin((n / 4) * Math.PI) * 120 + (kind === 2 ? 40 : 0), got: false });
    else if (r() > 0.5) for (let n = 0; n < 4; n++) stars.push({ x: x + 360 + n * 55, y: 34, got: false });
    x += 620 + r() * 420;
  }
  return { obs, stars };
}

function pine(g, x, y, k, c1, c2) {
  g.save(); g.translate(x, y); g.scale(k, k);
  box(g, -6, -14, 12, 16, 2, '#4a2f22');
  [[44, -14, -60], [36, -48, -96], [26, -82, -128]].forEach(([half, lo, hi], i) => { g.beginPath(); g.moveTo(0, hi); g.lineTo(half, lo); g.lineTo(-half, lo); g.closePath(); g.fillStyle = i % 2 ? c1 : c2; g.fill(); g.beginPath(); g.moveTo(0, hi); g.lineTo(half * 0.5, lo - 6); g.lineTo(-half * 0.2, lo - 4); g.closePath(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(); });
  g.restore();
}

// Side view gallop. (x, y) is the ground under the front hooves; ph is the run phase.
function deer(g, x, y, ph, air, t) {
  g.save(); g.translate(x, y);
  const stride = (i, lift) => { const a = ph + i * 1.57 + (i > 1 ? 0.8 : 0); return air ? [Math.sin(0.4 + i * 0.2) * 14 - 4, -22 - lift] : [Math.sin(a) * 22, -Math.max(0, Math.cos(a)) * 22 * lift]; };
  const bob = air ? -2 : Math.abs(Math.sin(ph)) * 4;
  const leg = (hip, i, col) => { const [dx, dy] = stride(i, 1); limb(g, [[hip, -58 + bob], [hip + dx * 0.55, -34 + dy * 0.4], [hip + dx, -4 + dy]], 10, col); oval(g, hip + dx + 3, -3 + dy, 7, 4, '#2a1712'); };
  leg(-44, 2, '#7a4a2d'); leg(30, 0, '#7a4a2d');
  g.save(); g.translate(0, bob);
  oval(g, -4, -70, 58, 28, '#b27a4f'); oval(g, -4, -60, 46, 16, '#d9a679'); oval(g, -56, -78, 9, 9, '#fff3e4');
  limb(g, [[34, -78], [54, -98], [60, -124 + Math.sin(ph) * 3]], 24, '#b27a4f');
  oval(g, 72, -128 + Math.sin(ph) * 3, 24, 18, '#b27a4f'); oval(g, 90, -121 + Math.sin(ph) * 3, 8, 7, '#e0364f'); oval(g, 76, -135, 3.4, 3.8, '#2a1712');
  glow(g, 90, -121, 16, '255,70,90', 0.5);
  g.fillStyle = '#9a6640'; g.beginPath(); g.ellipse(52, -146, 5, 12, -0.6, 0, 7); g.fill();
  g.strokeStyle = '#6d4429'; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round';
  [0, 1].forEach((i) => { const a = 56 + i * 12, b = -142 + i * 2; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 8, b - 30); g.lineTo(a - 20, b - 46); g.moveTo(a - 8, b - 30); g.lineTo(a + 6, b - 44); g.moveTo(a - 14, b - 38); g.lineTo(a - 24, b - 32); g.stroke(); });
  // harness and bells
  g.strokeStyle = '#c8354c'; g.lineWidth = 8; g.beginPath(); g.moveTo(34, -96); g.quadraticCurveTo(10, -50, -14, -92); g.stroke();
  g.strokeStyle = '#e6c25a'; g.lineWidth = 2; g.beginPath(); g.moveTo(34, -96); g.quadraticCurveTo(10, -50, -14, -92); g.stroke();
  for (let i = 0; i < 4; i++) oval(g, 24 - i * 12, -74 - Math.sin(i * 1.4) * -2 + Math.sin(ph * 2 + i) * 1.5, 4.4, 4.6, '#ffd36b');
  g.restore();
  leg(-26, 3, '#96633d'); leg(46, 1, '#96633d');
  void t; g.restore();
}

function sleigh(g, x, y, ph, t, happy) {
  g.save(); g.translate(x, y);
  // runners
  g.strokeStyle = '#d8b25a'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-66, -6); g.quadraticCurveTo(-82, -4, -80, -26); g.moveTo(-66, -6); g.lineTo(60, -6); g.quadraticCurveTo(80, -6, 76, -24); g.stroke();
  g.strokeStyle = '#a07a38'; g.lineWidth = 4; [-40, 30].forEach((px) => { g.beginPath(); g.moveTo(px, -6); g.lineTo(px, -26); g.stroke(); });
  // body
  g.beginPath(); g.moveTo(-76, -34); g.lineTo(-76, -66); g.quadraticCurveTo(-70, -92, -48, -92); g.lineTo(52, -92); g.quadraticCurveTo(76, -88, 76, -66); g.quadraticCurveTo(72, -34, 40, -28); g.lineTo(-48, -28); g.quadraticCurveTo(-76, -28, -76, -34); g.closePath();
  const bg = g.createLinearGradient(0, -92, 0, -28); bg.addColorStop(0, '#d9425a'); bg.addColorStop(1, '#a5233f'); g.fillStyle = bg; g.fill();
  g.strokeStyle = '#e6c25a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-72, -54); g.lineTo(70, -54); g.stroke();
  // us
  [[-26, 'him'], [24, 'her']].forEach(([dx, who]) => {
    g.save(); g.translate(dx, -92); g.scale(0.4, 0.4);
    box(g, -42, 20, 84, 60, [30, 30, 0, 0], who === 'her' ? '#e6a93a' : '#2f6b55');
    if (who === 'her') herHead(g, happy, t); else hisHead(g, happy, t);
    g.beginPath(); g.moveTo(-60, -34); g.bezierCurveTo(-56, -98, 56, -98, 60, -34); g.closePath(); g.fillStyle = who === 'her' ? '#d9566f' : '#e8a13d'; g.fill(); box(g, -62, -46, 124, 20, 10, '#fff3e4'); oval(g, 0, -92, 15, 15, '#fff3e4');
    g.restore();
  });
  box(g, -78, -66, 156, 10, 5, '#c8354c');
  // blanket
  g.beginPath(); g.moveTo(-70, -62); g.quadraticCurveTo(0, -48, 70, -62); g.lineTo(70, -40); g.quadraticCurveTo(0, -30, -70, -40); g.closePath(); g.fillStyle = '#2f5d7a'; g.fill();
  // gift sack behind
  g.beginPath(); g.moveTo(-76, -60); g.quadraticCurveTo(-120, -80, -108, -118); g.quadraticCurveTo(-82, -128, -62, -92); g.closePath(); g.fillStyle = '#8a5a3a'; g.fill(); box(g, -112, -122, 32, 8, 4, '#c8354c');
  g.restore();
  void ph;
}

const fresh = () => ({ state: 'ready', dist: 0, y: 0, vy: 0, holding: false, jumped: false, stars: 0, lives: LIVES, hurt: -9, track: lay(1 + Math.floor(Math.random() * 90)), hist: [], sparks: [], pops: [], ph: 0, bell: 0, end: 0, t: 0 });

export function ReindeerRun({ text, sign }) {
  const [hud, setHud] = useState({ state: 'ready', pct: 0, stars: 0, lives: LIVES });
  const S = useRef(fresh());
  const sync = () => { const s = S.current; setHud({ state: s.state, pct: Math.min(100, Math.round((s.dist / TRACK) * 100)), stars: s.stars, lives: s.lives }); };
  const begin = () => { const t = S.current.t; S.current = { ...fresh(), state: 'play', t, end: 0 }; sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), ground = h * 0.66, rx = w * 0.47;
    const r = rng(5);
    const peaks = Array.from({ length: 14 }, (_, i) => [i * 150 + r() * 60, 70 + r() * 90]);
    const trees = Array.from({ length: 40 }, (_, i) => [i * 105 + r() * 50, 0.5 + r() * 0.7, r()]);
    const flakes = Array.from({ length: 70 }, () => [r() * 600, r() * 900, 1 + r() * 2.4, 25 + r() * 60]);
    const lag = 0.45; // the sleigh follows the reindeer
    return {
      down() { const s = S.current; if (s.state !== 'play') return; s.holding = true; if (s.y === 0) { s.vy = 760; s.jumped = true; sfx.whoosh(); } },
      move() {},
      up() { S.current.holding = false; },
      frame(t, dt) {
        const s = S.current;
        s.t = t;
        if (import.meta.env.DEV) window.__rr = s;
        const playing = s.state === 'play';
        const going = playing || s.state === 'won';
        const slow = t - s.hurt < 0.6 ? 0.45 : 1;
        const speed = s.state === 'won' ? Math.max(0, 1 - (s.dist - TRACK) / 560) * SPEED * 0.6 : SPEED * slow * (1 + Math.min(0.28, s.dist / TRACK * 0.28));
        if (going && (playing || s.dist < TRACK + 560)) s.dist += speed * dt;
        if (playing && s.dist >= TRACK) { s.state = 'won'; sfx.jingle(); sync(); }
        if (playing) s.ph += dt * (11 + speed / 90);

        // physics: hold to float higher
        if (s.y > 0 || s.vy > 0) { s.vy -= (s.holding && s.vy > 0 ? HANG : GRAV) * dt; s.y += s.vy * dt; if (s.y <= 0) { s.y = 0; s.vy = 0; if (s.jumped) { s.jumped = false; for (let i = 0; i < 8; i++) s.sparks.push({ x: rx, y: ground, vx: -60 - Math.random() * 120, vy: -40 - Math.random() * 90, at: t }); sfx.thud(); } } }
        s.hist.push([t, s.y]); while (s.hist.length > 90 && s.hist[0][0] < t - 1.5) s.hist.shift();
        const past = (back) => { for (let i = s.hist.length - 1; i >= 0; i--) if (s.hist[i][0] <= t - back) return s.hist[i][1]; return 0; };
        const sleighY = past(lag);
        if (playing && s.y === 0) { s.bell += dt; if (s.bell > 0.17) { s.bell = 0; sfx.bell(); } }

        // sky and aurora
        const sky = g.createLinearGradient(0, 0, 0, ground); sky.addColorStop(0, '#0a1238'); sky.addColorStop(0.6, '#26356e'); sky.addColorStop(1, '#6b5a9a'); g.fillStyle = sky; g.fillRect(0, 0, w, ground);
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, h * 0.2); for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, h * (0.16 + i * 0.03) + Math.sin(x * 0.012 + t * 0.4 + i) * 26 * u); g.lineTo(w + 20, h * 0.4); g.lineTo(0, h * 0.4); g.closePath(); const ag = g.createLinearGradient(0, h * 0.14, 0, h * 0.4); ag.addColorStop(0, `rgba(${[ '90,255,190', '130,170,255', '200,130,255'][i]},.22)`); ag.addColorStop(1, 'rgba(90,255,190,0)'); g.fillStyle = ag; g.fill(); }
        glow(g, w * 0.8, h * 0.13, 70 * u, '255,240,200', 0.4); oval(g, w * 0.8, h * 0.13, 15 * u, 15 * u, '#fff3d2');
        const rs = rng(3); for (let i = 0; i < 50; i++) oval(g, rs() * w, rs() * h * 0.4, 0.7 + rs() * 1.2, 0.7 + rs() * 1.2, `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t + i))})`);
        // parallax: far peaks, near hills, pines
        const par = (f, sp) => -((s.dist * f) % sp);
        g.fillStyle = '#3f4b86'; g.beginPath(); g.moveTo(-200, ground); for (let rep = 0; rep < 2; rep++) peaks.forEach(([px, ph2]) => { const x = (px + par(0.06, 2100) + rep * 2100) * u; g.lineTo(x - 80 * u, ground - 20 * u); g.lineTo(x, ground - ph2 * u * 1.4); g.lineTo(x + 80 * u, ground - 20 * u); }); g.lineTo(w + 300, ground); g.fill();
        g.fillStyle = '#5a67a5'; g.beginPath(); g.moveTo(0, ground); g.lineTo(0, ground - 50 * u); for (let x = 0; x <= w + 10; x += 12) g.lineTo(x, ground - (46 + Math.sin((x + s.dist * 0.15) * 0.011) * 22 + Math.sin((x + s.dist * 0.15) * 0.027) * 8) * u); g.lineTo(w, ground); g.fill();
        trees.forEach(([px, k, c]) => { const x = ((px + par(0.3, 4200)) % 4200 + 4200) % 4200 * u - 60 * u; if (x < -80 * u || x > w + 80 * u) return; pine(g, x, ground - 4 * u, k * 0.7 * u, c > 0.5 ? '#244b49' : '#2c5a54', '#1c3d44'); });
        // snow ground with layered drifts
        const gg = g.createLinearGradient(0, ground, 0, h); gg.addColorStop(0, '#f4f2fb'); gg.addColorStop(1, '#bcc4e6'); g.fillStyle = gg; g.fillRect(0, ground - 6 * u, w, h);
        g.fillStyle = '#dfe4f6'; g.beginPath(); g.moveTo(0, ground + 30 * u); for (let x = 0; x <= w + 10; x += 10) g.lineTo(x, ground + (26 + Math.sin((x + s.dist * 0.6) * 0.02) * 6) * u); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        // track marks
        g.strokeStyle = 'rgba(120,130,190,.45)'; g.lineWidth = 3 * u; [8, 22].forEach((d) => { g.beginPath(); g.moveTo(0, ground + d * u); g.lineTo(w, ground + d * u); g.stroke(); });
        // the cabin, lit, at the end
        const cabinX = rx + (TRACK + 400 - s.dist) * u;
        if (cabinX < w + 260 * u) {
          g.save(); g.translate(cabinX, ground); g.scale(1.25 * u, 1.25 * u);
          glow(g, 0, -60, 180, '255,190,100', 0.4);
          box(g, -90, -110, 180, 112, 6, '#7a4a2e'); g.strokeStyle = 'rgba(40,18,6,.4)'; g.lineWidth = 2; for (let n = 1; n < 7; n++) { g.beginPath(); g.moveTo(-90, -110 + n * 16); g.lineTo(90, -110 + n * 16); g.stroke(); }
          g.beginPath(); g.moveTo(-108, -104); g.lineTo(0, -178); g.lineTo(108, -104); g.closePath(); g.fillStyle = '#e9edf8'; g.fill(); g.beginPath(); g.moveTo(-108, -104); g.lineTo(0, -178); g.lineTo(108, -104); g.lineTo(96, -100); g.lineTo(0, -168); g.lineTo(-96, -100); g.closePath(); g.fillStyle = '#9fa9cf'; g.fill();
          box(g, 50, -176, 24, 52, 2, '#6a3e26');
          [[-52, -76], [52, -76]].forEach(([wx, wy]) => { box(g, wx - 20, wy - 18, 40, 38, 5, '#ffd98a'); g.strokeStyle = '#4a2a18'; g.lineWidth = 3; g.strokeRect(wx - 20, wy - 18, 40, 38); g.beginPath(); g.moveTo(wx, wy - 18); g.lineTo(wx, wy + 20); g.moveTo(wx - 20, wy); g.lineTo(wx + 20, wy); g.stroke(); });
          box(g, -20, -62, 40, 62, [20, 20, 0, 0], '#4a2a18'); box(g, -15, -56, 30, 56, [15, 15, 0, 0], '#f0b256'); oval(g, 9, -28, 3, 3, '#fff3d2');
          for (let n = 0; n < 14; n++) { const x = -100 + n * 15.4; glow(g, x, -104 + Math.abs(x) * 0.5 * -0.72 * -1 + 0, 9, ['255,120,140', '255,205,100', '130,215,160', '150,190,255'][n % 4], 0.6 + 0.3 * Math.sin(t * 4 + n)); }
          g.restore();
        }

        // stars
        s.track.stars.forEach((st) => {
          if (st.got) return;
          const sx = rx + (st.x - s.dist) * u, sy = ground - (st.y + 18) * u;
          if (sx < -30 || sx > w + 40) return;
          if (playing && Math.abs(sx - (rx + 30 * u)) < 36 * u && Math.abs(sy - (ground - (s.y + 60) * u)) < 56 * u) { st.got = true; s.stars += 1; s.pops.push({ x: sx, y: sy, at: t }); sfx.coin(); sync(); return; }
          glow(g, sx, sy, 20 * u, '255,226,120', 0.4 + 0.2 * Math.sin(t * 6 + st.x));
          g.save(); g.translate(sx, sy + Math.sin(t * 3 + st.x) * 2 * u); g.rotate(Math.sin(t * 2 + st.x) * 0.2); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = (i % 2 ? 5 : 12) * u; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fillStyle = '#ffe27a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke(); g.restore();
        });

        // obstacles, with the same collision for the reindeer and the sleigh
        s.track.obs.forEach((o) => {
          const sx = rx + (o.x - s.dist) * u;
          if (sx < -140 * u || sx > w + 140 * u) return;
          g.save(); g.translate(sx, ground + 4 * u); g.scale(u, u);
          oval(g, 0, 0, o.w * 0.7, 7, 'rgba(60,60,110,.25)');
          if (o.kind === 0) { // fallen log with ring and snow cap
            box(g, -o.w / 2, -o.h * 0.75, o.w, o.h * 0.75, 14, '#6e4128'); oval(g, -o.w / 2, -o.h * 0.38, 9, o.h * 0.38, '#c99a6e'); oval(g, -o.w / 2, -o.h * 0.38, 4, o.h * 0.2, '#a97a4c'); g.strokeStyle = 'rgba(40,18,6,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -o.h * 0.6); g.lineTo(18, -o.h * 0.58); g.moveTo(-8, -o.h * 0.3); g.lineTo(22, -o.h * 0.28); g.stroke();
            g.beginPath(); g.ellipse(2, -o.h * 0.74, o.w * 0.42, 9, 0, Math.PI, 0); g.fillStyle = '#f4f2fb'; g.fill();
          }
          if (o.kind === 1) { g.beginPath(); g.moveTo(-o.w / 2, 0); g.bezierCurveTo(-o.w * 0.35, -o.h * 1.5, o.w * 0.35, -o.h * 1.5, o.w / 2, 0); g.closePath(); const dg = g.createLinearGradient(0, -o.h, 0, 0); dg.addColorStop(0, '#ffffff'); dg.addColorStop(1, '#c7cff0'); g.fillStyle = dg; g.fill(); g.fillStyle = 'rgba(120,130,200,.3)'; g.beginPath(); g.ellipse(10, -6, o.w * 0.3, 6, 0, 0, 7); g.fill(); }
          if (o.kind === 2) { // snowman, the tall one
            oval(g, 0, -20, 28, 22, '#fff'); oval(g, 0, -52, 21, 18, '#fff'); oval(g, 0, -80, 15, 14, '#fff'); oval(g, 6, -18, 12, 6, 'rgba(150,160,220,.3)');
            [[-5, -83], [5, -83]].forEach(([a, b]) => oval(g, a, b, 1.8, 1.8, '#222')); g.beginPath(); g.moveTo(1, -80); g.lineTo(14, -78); g.lineTo(1, -76); g.fillStyle = '#f08a2c'; g.fill();
            [-54, -42, -30].forEach((yy) => oval(g, 0, yy, 2, 2, '#333')); box(g, -17, -93, 34, 7, 3, '#333'); box(g, -11, -112, 22, 20, 3, '#333'); box(g, -11, -99, 22, 5, 0, '#c8354c');
            g.strokeStyle = '#5a3a22'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-18, -54); g.lineTo(-40, -70); g.moveTo(18, -54); g.lineTo(40, -66); g.stroke();
          }
          g.restore();
          if (playing && !o.hit) {
            const front = Math.abs(sx - (rx + 34 * u)) < (o.w * 0.5 + 24) * u && s.y < o.h * 0.9;
            const back = Math.abs(sx - (rx - 128 * u)) < (o.w * 0.5 + 40) * u && sleighY < o.h * 0.9;
            if (front || back) { o.hit = true; s.hurt = t; s.lives -= 1; sfx.thud(); sfx.no(); for (let i = 0; i < 14; i++) s.sparks.push({ x: sx, y: ground - 20 * u, vx: -150 + Math.random() * 300, vy: -60 - Math.random() * 200, at: t }); if (s.lives <= 0) { s.state = 'lost'; } sync(); }
          }
        });

        // reindeer and sleigh, with a rope between
        const blink = playing && t - s.hurt < 0.9 && Math.floor(t * 16) % 2;
        const air = s.y > 4;
        oval(g, rx + 10 * u, ground + 6 * u, 70 * u * (1 - Math.min(0.5, s.y / 330)), 8 * u, 'rgba(50,55,110,.28)'); oval(g, rx - 128 * u, ground + 6 * u, 70 * u * (1 - Math.min(0.5, sleighY / 330)), 8 * u, 'rgba(50,55,110,.28)');
        if (!blink) {
          g.save(); g.scale(u, u);
          g.strokeStyle = '#6d4429'; g.lineWidth = 3; g.beginPath(); g.moveTo(rx / u - 40, ground / u - 72 - s.y); g.quadraticCurveTo(rx / u - 70, ground / u - 56 - (s.y + sleighY) / 2, rx / u - 70, ground / u - 40 - sleighY); g.stroke();
          sleigh(g, rx / u - 128, ground / u - sleighY + 0, s.ph, t, s.state === 'won' || air);
          deer(g, rx / u + 40, ground / u - s.y, s.ph, air, t);
          g.restore();
        }
        // snow thrown up by the runners
        s.sparks = s.sparks.filter((p) => { const age = t - p.at; if (age > 0.6) return false; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; oval(g, p.x, p.y, 3.2 * u * (1 - age / 0.6), 3.2 * u * (1 - age / 0.6), '#fff'); return true; });
        if (playing && s.y === 0 && Math.random() < 0.6) s.sparks.push({ x: rx + 10 * u, y: ground, vx: -140 - Math.random() * 90, vy: -30 - Math.random() * 40, at: t });
        s.pops = s.pops.filter((p) => { const age = t - p.at; if (age > 0.7) return false; g.save(); g.globalAlpha = 1 - age / 0.7; g.fillStyle = '#ffe9b0'; g.font = `700 ${20 * u}px 'Caveat',cursive`; g.textAlign = 'center'; g.fillText('+1', p.x, p.y - age * 40 * u); g.restore(); return true; });
        if (s.state === 'won') for (let i = 0; i < 12; i++) { const q = (t * 0.2 + i / 12) % 1; g.save(); g.globalAlpha = 1 - q; heart(g, w / 2 + Math.sin(i * 2.4 + t) * 120 * u, ground - 90 * u - q * 320 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
        // speed and snowfall
        g.fillStyle = 'rgba(255,255,255,.85)'; flakes.forEach(([fx, fy, fr, fs]) => { const x = ((fx - s.dist * 0.5 * fr * 0.3 - t * 12) % (w + 40) + w + 40) % (w + 40), y = (fy + t * fs) % h; oval(g, x, y, fr * 0.8, fr * 0.8, 'rgba(255,255,255,.8)'); });
        if (going && speed > SPEED * 0.8) { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = ground - (20 + i * 38) * u, x = ((i * 91 - s.dist * 1.4) % (w + 80) + w + 80) % (w + 80) - 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 * u, y); g.stroke(); } }
        const shade = g.createRadialGradient(w / 2, h * 0.5, h * 0.3, w / 2, h * 0.5, h * 0.85); shade.addColorStop(0, 'rgba(8,4,24,0)'); shade.addColorStop(1, 'rgba(8,4,24,.4)'); g.fillStyle = shade; g.fillRect(0, 0, w, h);
        void ease;
      },
    };
  }, []);

  const { state, pct, stars, lives } = hud;
  const over = state === 'won' || state === 'lost';
  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Reindeer run. Tap to jump, hold to float." />
      </div>
      {state === 'play' && <div className="fx-score" role="status"><span>home {pct}%</span><span>★ {stars}</span><span>{'♥'.repeat(lives)}{'♡'.repeat(LIVES - lives)}</span></div>}
      {state !== 'play' && !over && <button type="button" className="fx-btn" onClick={begin}>go</button>}
      {over && <button type="button" className="fx-btn" onClick={begin}>again</button>}
      {state === 'ready' && <div className="cn-note"><div className="cn-note-text">Take me home for Christmas. Tap to jump. Hold to float. Grab the stars.</div></div>}
      {over && <EndNotes text={text} fallback={state === 'won' ? `Home. ${stars} stars caught. Warm hands next.` : 'We tumbled in the snow. Worth it. Again?'} sign={sign || 'me'} />}
    </div>
  );
}
