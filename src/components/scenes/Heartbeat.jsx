import { useEffect, useRef } from 'react';
import { useNotes, rng } from './common';
import { useCanvasScene } from './useCanvasScene';
import { soundEngine } from '../../lib/sound';

const SCRIPT = "'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const g2 = (x, c, s) => Math.exp(-(((x - c) / s) ** 2));

const pulseAt = (ph) => g2(ph, 0.03, 0.045) + 0.6 * g2(ph, 0.3, 0.045);
const ecgAt = (ph) => 0.1 * g2(ph, 0.86, 0.035) - 0.16 * g2(ph, 0.985, 0.008) + 1 * g2(ph, 0.012, 0.007) - 0.28 * g2(ph, 0.04, 0.009) + 0.2 * g2(ph, 0.2, 0.04);

// tube-like vessel with shading, in heart units
function tube(g, d, wd, base, shade, hi) {
  const p = new Path2D(d);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = shade; g.lineWidth = wd * 1.14; g.stroke(p);
  g.strokeStyle = base; g.lineWidth = wd; g.stroke(p);
  g.save(); g.translate(-wd * 0.12, -wd * 0.06);
  g.strokeStyle = hi; g.globalAlpha = 0.55; g.lineWidth = wd * 0.3; g.stroke(p); g.restore();
}

// An anatomical heart, drawn once into a sprite. Coordinates are in "heart units" (1 unit ~ half the body width).
function makeHeart(u, dpr, tone, seed) {
  const r = rng(seed);
  const W = 3.3 * u, H = 3.5 * u;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.translate(1.65 * u, 2.1 * u); g.scale(u, u);
  const { hi, mid, lo, deep, vess, vessShade, vessHi } = tone;

  // vessels behind the body
  tube(g, 'M-0.55 -0.6 C-0.57 -1.0 -0.6 -1.3 -0.62 -1.62', 0.34, vess, vessShade, vessHi); // superior vena cava
  tube(g, 'M0.02 -0.7 C-0.12 -1.3 0.3 -1.62 0.72 -1.34 C0.98 -1.14 0.95 -0.78 0.9 -0.5', 0.42, vess, vessShade, vessHi); // aortic arch
  tube(g, 'M0.1 -1.3 C0.1 -1.5 0.08 -1.62 0.06 -1.74', 0.15, vess, vessShade, vessHi);
  tube(g, 'M0.34 -1.38 C0.38 -1.55 0.4 -1.66 0.42 -1.76', 0.14, vess, vessShade, vessHi);
  // right atrium (left of the picture)
  const ra = new Path2D('M-0.55 -0.7 C-0.95 -0.78 -1.12 -0.42 -1.0 -0.12 C-0.9 0.1 -0.7 0.0 -0.55 -0.1 Z');
  const rag = g.createRadialGradient(-0.85, -0.45, 0.02, -0.8, -0.35, 0.7);
  rag.addColorStop(0, mid); rag.addColorStop(1, deep);
  g.fillStyle = rag; g.fill(ra); g.strokeStyle = 'rgba(40,0,8,0.5)'; g.lineWidth = 0.02; g.stroke(ra);

  // the ventricular body
  const body = new Path2D('M-0.95 -0.35 C-1.08 0.4 -0.72 0.98 -0.2 1.22 C0.36 1.02 0.98 0.5 0.98 -0.2 C0.94 -0.7 0.2 -0.86 -0.2 -0.76 C-0.6 -0.86 -0.95 -0.72 -0.95 -0.35 Z');
  g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 0.16; g.shadowOffsetY = 0.06;
  g.fillStyle = deep; g.fill(body); g.restore();
  g.save(); g.clip(body);
  const bg = g.createRadialGradient(-0.4, -0.3, 0.05, -0.1, 0.1, 1.7);
  bg.addColorStop(0, hi); bg.addColorStop(0.35, mid); bg.addColorStop(0.72, lo); bg.addColorStop(1, deep);
  g.fillStyle = bg; g.fillRect(-1.3, -1, 2.6, 2.5);
  // right ventricle a touch lighter, left a touch deeper
  const lr = g.createLinearGradient(-1, 0, 1, 0);
  lr.addColorStop(0, 'rgba(255,150,130,0.16)'); lr.addColorStop(0.5, 'rgba(0,0,0,0)'); lr.addColorStop(1, 'rgba(30,0,10,0.34)');
  g.fillStyle = lr; g.fillRect(-1.3, -1, 2.6, 2.5);
  // muscle fibres sweeping down to the apex
  for (let k = 0; k < 110; k++) {
    const x0 = -0.95 + r() * 1.95, y0 = -0.8 + r() * 0.3;
    const ex = -0.2 + (x0 + 0.2) * 0.28 + (r() - 0.5) * 0.25, ey = 0.7 + r() * 0.55;
    g.strokeStyle = r() > 0.5 ? `rgba(60,4,16,${0.08 + r() * 0.1})` : `rgba(255,150,130,${0.04 + r() * 0.07})`;
    g.lineWidth = 0.008 + r() * 0.014;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (r() - 0.5) * 0.4 + (x0 > -0.2 ? 0.25 : -0.25), (y0 + ey) / 2, ex, ey); g.stroke();
  }
  // fat in the grooves, then the coronary vessels over it
  const groove = new Path2D('M0.02 -0.78 C0.3 -0.2 0.2 0.5 -0.2 1.2');
  g.strokeStyle = 'rgba(30,0,8,0.55)'; g.lineWidth = 0.07; g.lineCap = 'round'; g.stroke(groove);
  for (let k = 0; k < 40; k++) {
    const t = k / 39;
    const x = 0.02 + 0.5 * Math.sin(t * 2.6) * (1 - t * 0.2) - t * 0.22 + (r() - 0.5) * 0.06, y = -0.78 + t * 1.95 + (r() - 0.5) * 0.05;
    g.fillStyle = `rgba(${236 - (r() * 20) | 0},${188 - (r() * 24) | 0},${108 - (r() * 20) | 0},${0.5 + r() * 0.3})`;
    g.beginPath(); g.arc(x, y, 0.035 + r() * 0.04, 0, 7); g.fill();
  }
  const sulc = new Path2D('M-0.95 -0.55 C-0.5 -0.62 0.3 -0.58 0.95 -0.45');
  g.strokeStyle = 'rgba(40,0,8,0.4)'; g.lineWidth = 0.06; g.stroke(sulc);
  for (let k = 0; k < 34; k++) {
    const t = k / 33; g.fillStyle = `rgba(232,184,106,${0.4 + r() * 0.3})`;
    g.beginPath(); g.arc(-0.95 + t * 1.9, -0.55 + Math.sin(t * 3.1) * 0.05 + (r() - 0.5) * 0.04, 0.035 + r() * 0.03, 0, 7); g.fill();
  }
  g.lineCap = 'round';
  const artery = (d, wd) => { g.strokeStyle = '#a81a24'; g.lineWidth = wd; g.stroke(new Path2D(d)); g.strokeStyle = 'rgba(255,120,110,0.55)'; g.lineWidth = wd * 0.35; g.stroke(new Path2D(d)); };
  artery('M0.0 -0.7 C0.28 -0.2 0.18 0.5 -0.2 1.1', 0.035);
  artery('M0.14 -0.4 C0.4 -0.3 0.6 -0.1 0.78 0.1', 0.022); artery('M0.2 0.0 C0.45 0.1 0.62 0.3 0.7 0.5', 0.02); artery('M0.12 0.4 C0.3 0.5 0.42 0.62 0.46 0.8', 0.018);
  artery('M-0.7 -0.58 C-0.95 -0.2 -0.95 0.35 -0.6 0.85', 0.028);
  g.strokeStyle = 'rgba(96,52,110,0.55)'; g.lineWidth = 0.02; g.stroke(new Path2D('M0.1 -0.7 C0.36 -0.1 0.3 0.55 -0.08 1.12'));
  // depth: edges and apex fall into shadow
  const vg = g.createRadialGradient(-0.2, -0.1, 0.6, -0.2, 0.1, 1.4);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,0,6,0.5)');
  g.fillStyle = vg; g.fillRect(-1.3, -1, 2.6, 2.6);
  // wet shine
  g.save(); g.rotate(-0.7);
  const sh = g.createRadialGradient(0, 0, 0, 0, 0, 0.4);
  sh.addColorStop(0, 'rgba(255,255,255,0.5)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.scale(1, 0.42); g.translate(-0.15, 0.55); g.beginPath(); g.arc(0, 0, 0.4, 0, 7); g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,235,225,0.4)'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.58, -0.62); g.quadraticCurveTo(0.9, -0.55, 0.93, -0.12); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-0.52, -0.38, 0.07, 0.035, -0.6, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(35,0,8,0.5)'; g.lineWidth = 0.022; g.stroke(body);
  // pulmonary trunk and left atrial appendage in front
  const laa = new Path2D('M0.55 -0.7 C0.8 -0.95 1.12 -0.82 1.08 -0.5 C1.04 -0.3 0.86 -0.4 0.74 -0.5 Z');
  const lg = g.createRadialGradient(0.9, -0.7, 0.02, 0.9, -0.6, 0.45); lg.addColorStop(0, mid); lg.addColorStop(1, deep);
  g.fillStyle = lg; g.fill(laa); g.strokeStyle = 'rgba(40,0,8,0.5)'; g.lineWidth = 0.02; g.stroke(laa);
  tube(g, 'M0.24 -0.66 C0.3 -0.88 0.48 -0.96 0.7 -0.9', 0.3, vess, vessShade, vessHi);
  return { cv, ox: 1.65 * u, oy: 2.1 * u, W, H };
}

function useThump() {
  const fn = useRef(null);
  useEffect(() => {
    const ctx = soundEngine.ensureCtx?.();
    if (!ctx) return undefined;
    soundEngine.duck?.(true);
    fn.current = (strong, pan = 0) => {
      try {
        if (ctx.state === 'suspended') ctx.resume?.();
        const now = ctx.currentTime;
        const o = ctx.createOscillator(); const gn = ctx.createGain(); const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 180;
        o.type = 'sine'; o.frequency.setValueAtTime(strong ? 78 : 66, now); o.frequency.exponentialRampToValueAtTime(38, now + 0.16);
        gn.gain.setValueAtTime(0.0001, now); gn.gain.exponentialRampToValueAtTime(strong ? 0.5 : 0.28, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        o.connect(lp); lp.connect(gn);
        if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = pan; gn.connect(pn); pn.connect(ctx.destination); } else gn.connect(ctx.destination);
        o.start(now); o.stop(now + 0.32);
      } catch { /* sound is optional */ }
    };
    return () => { fn.current = null; soundEngine.duck?.(false); };
  }, []);
  return fn;
}

const TONES = [
  { hi: '#e8736c', mid: '#c1404a', lo: '#8a1f2c', deep: '#3f0a14', vess: '#b8454e', vessShade: '#5b1520', vessHi: '#f2928c' },
  { hi: '#dd6258', mid: '#b02f3a', lo: '#74141f', deep: '#37070f', vess: '#a83c47', vessShade: '#511019', vessHi: '#e98480' },
];

export function Heartbeat({ text, sign }) {
  const notes = useNotes(text);
  const list = notes.length ? notes : ['this is you, to me.'];
  const notesRef = useRef(list); notesRef.current = list;
  const signRef = useRef(sign); signRef.current = sign;
  const thump = useThump();

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    try { document.fonts?.load(`500 30px ${SCRIPT}`); } catch { /* optional */ }
    const r = rng(5);
    const u = Math.min(w * 0.138, h * 0.07);
    const cy = h * 0.5;
    const hearts = [
      { x: w * 0.255, rot: 0.1, flip: 1, spr: makeHeart(u, dpr, TONES[0], 3), glow: '255,70,105', lastLub: false, lastDub: false, ph: 0, rings: [] },
      { x: w * 0.745, rot: -0.1, flip: -1, spr: makeHeart(u, dpr, TONES[1], 8), glow: '255,150,90', lastLub: false, lastDub: false, ph: 0, rings: [] },
    ];
    const motes = Array.from({ length: 46 }, () => ({ x: r() * w, y: r() * h, s: 0.6 + r() * 1.6, v: 5 + r() * 12, p: r() * 6 }));
    const trA = new Array(Math.ceil(w)).fill(0), trB = new Array(Math.ceil(w)).fill(0);
    let phase = 0, offset = 0.36, synced = false, syncAt = 0, excite = 0, ecgAcc = 0;
    let idx = 0, at = 0, started = false, sparks = [];

    const dur = (m) => 4.8 + m.split(/\s+/).length * 0.34;
    const layoutText = (msg) => {
      let size = 40, lines = [];
      for (; size >= 20; size -= 2) {
        ctx.font = `500 ${size}px ${SCRIPT}`;
        const words = msg.split(/\s+/); lines = []; let cur = '';
        words.forEach((wd) => { const t2 = cur ? `${cur} ${wd}` : wd; if (ctx.measureText(t2).width > w - 64 && cur) { lines.push(cur); cur = wd; } else cur = t2; });
        if (cur) lines.push(cur);
        if (lines.length * size * 1.25 <= h * 0.2) break;
      }
      return { size, lines };
    };
    let lay = null, layFor = -1;

    return {
      frame(t, dt) {
        if (!started) { started = true; at = t; }
        const base = 60 / 56;                        // a slow, resting heart
        excite *= Math.exp(-dt * 0.8);
        const P = base / (1 + 0.4 * excite);
        phase += dt / P;
        if (!synced) { offset *= Math.exp(-dt / 8.5); if (offset < 0.012) { offset = 0; synced = true; syncAt = t; for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, sp = 40 + Math.random() * 90; sparks.push({ x: w / 2, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, l: 1.2 }); } } }
        hearts[0].ph = phase % 1; hearts[1].ph = (phase + offset) % 1;
        const pulses = hearts.map((hh, k) => {
          const lub = hh.ph < 0.2, dub = hh.ph >= 0.26 && hh.ph < 0.5;
          const mute = k === 1 && offset < 0.02;      // in sync they share one sound
          if (lub && !hh.lastLub) {
            if (!mute) thump.current?.(true, synced ? 0 : (k ? 0.6 : -0.6));
            if (k === 0) { try { navigator.vibrate?.([55, 70, 28]); } catch { /* optional */ } }
            hh.rings.push({ t0: t });
          }
          if (dub && !hh.lastDub && !mute) thump.current?.(false, synced ? 0 : (k ? 0.6 : -0.6));
          hh.lastLub = lub; hh.lastDub = dub;
          return clamp(pulseAt(hh.ph), 0, 1.2);
        });
        const pm = Math.max(...pulses);

        const bg = ctx.createRadialGradient(w / 2, cy, 10, w / 2, cy, Math.max(w, h) * 0.8);
        bg.addColorStop(0, `rgb(${32 + pm * 20},${6 + pm * 3},${14 + pm * 6})`); bg.addColorStop(0.6, '#10040a'); bg.addColorStop(1, '#050104');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        motes.forEach((m) => {
          m.y -= m.v * dt; m.x += Math.sin(t * 0.5 + m.p) * 6 * dt; if (m.y < -4) { m.y = h + 4; m.x = Math.random() * w; }
          ctx.fillStyle = `rgba(255,120,150,${0.14 + 0.2 * Math.sin(t + m.p) ** 2 + pm * 0.08})`; ctx.beginPath(); ctx.arc(m.x, m.y, m.s, 0, 7); ctx.fill();
        });
        hearts.forEach((hh, k) => {
          for (let q = hh.rings.length - 1; q >= 0; q--) {
            const age = (t - hh.rings[q].t0) / 2.6;
            if (age > 1) { hh.rings.splice(q, 1); continue; }
            ctx.strokeStyle = `rgba(${hh.glow},${(1 - age) ** 2 * 0.3})`; ctx.lineWidth = 1.4 + (1 - age) * 2;
            ctx.beginPath(); ctx.arc(hh.x, cy, u * (1.4 + age * 3.2), 0, 7); ctx.stroke();
          }
          const bl = ctx.createRadialGradient(hh.x, cy, 0, hh.x, cy, u * 3);
          bl.addColorStop(0, `rgba(${hh.glow},${0.16 + pulses[k] * 0.2})`); bl.addColorStop(1, `rgba(${hh.glow},0)`);
          ctx.fillStyle = bl; ctx.fillRect(hh.x - u * 3, cy - u * 3, u * 6, u * 6);
        });
        // a thread of light grows between the two hearts as they come together
        const close = 1 - clamp(offset / 0.36);
        if (close > 0.05) {
          const mx = w / 2, my = cy - u * (0.7 + 0.3 * Math.sin(t * 1.2));
          const x1 = hearts[0].x + u * 1.15, x2 = hearts[1].x - u * 1.15;
          const lgx = ctx.createLinearGradient(x1, 0, x2, 0);
          lgx.addColorStop(0, 'rgba(255,90,125,0.9)'); lgx.addColorStop(1, 'rgba(255,170,100,0.9)');
          ctx.strokeStyle = lgx; ctx.lineCap = 'round';
          [[9, 0.07], [3.5, 0.2], [1.2, 0.8]].forEach(([lw, al]) => {
            ctx.globalAlpha = close * al * (0.7 + 0.3 * pm); ctx.lineWidth = lw;
            ctx.beginPath(); ctx.moveTo(x1, cy - u * 0.2); ctx.quadraticCurveTo(mx, my - u * 0.5, x2, cy - u * 0.2); ctx.stroke();
          });
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // the two hearts
        hearts.forEach((hh, k) => {
          const sc = 1 + 0.07 * pulses[k];
          ctx.save(); ctx.translate(hh.x, cy); ctx.rotate(hh.rot); ctx.scale(hh.flip * sc, sc);
          ctx.drawImage(hh.spr.cv, -hh.spr.ox, -hh.spr.oy, hh.spr.W, hh.spr.H);
          ctx.restore();
        });

        // ECG: both rhythms, which merge into one line when they sync
        ecgAcc += dt * 70;
        while (ecgAcc >= 1) { ecgAcc -= 1; trA.shift(); trA.push(ecgAt(hearts[0].ph)); trB.shift(); trB.push(ecgAt(hearts[1].ph)); }
        const ey = h * 0.8, amp = h * 0.06;
        [[trB, '255,190,120'], [trA, '255,110,150']].forEach(([tr, col], k) => {
          ctx.save(); ctx.lineJoin = 'round'; ctx.shadowColor = `rgba(${col},0.9)`; ctx.shadowBlur = 9;
          const lgx = ctx.createLinearGradient(0, 0, w, 0);
          lgx.addColorStop(0, `rgba(${col},0)`); lgx.addColorStop(0.55, `rgba(${col},0.5)`); lgx.addColorStop(1, `rgba(${col},0.95)`);
          ctx.strokeStyle = lgx; ctx.lineWidth = k ? 1.8 : 1.5; ctx.beginPath();
          tr.forEach((v, i) => { const y = ey - v * amp; if (i === 0) ctx.moveTo(i, y); else ctx.lineTo(i, y); });
          ctx.stroke(); ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255,235,240,0.95)'; ctx.beginPath(); ctx.arc(w - 2, ey - tr[tr.length - 1] * amp, 2.4, 0, 7); ctx.fill();
          ctx.restore();
        });

        // words
        const nts = notesRef.current;
        const msg = nts[Math.min(idx, nts.length - 1)];
        const last = idx >= nts.length - 1;
        const el = t - at, d = dur(msg);
        if (!last && el > d) { idx += 1; at = t; }
        if (layFor !== idx) { lay = layoutText(nts[Math.min(idx, nts.length - 1)]); layFor = idx; }
        const a = clamp(el / 1.6) * (last ? 1 : clamp((d - el) / 1.4));
        ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 ${lay.size}px ${SCRIPT}`;
        ctx.globalAlpha = a; ctx.shadowColor = 'rgba(255,90,130,0.7)'; ctx.shadowBlur = 14; ctx.fillStyle = '#ffe9ee';
        const y0 = h * 0.15 - ((lay.lines.length - 1) * lay.size * 1.25) / 2 + (1 - a) * 8;
        lay.lines.forEach((ln, k) => ctx.fillText(ln, w / 2, y0 + k * lay.size * 1.25));
        if (last && signRef.current) { ctx.font = `500 ${Math.min(26, w * 0.065)}px ${SCRIPT}`; ctx.globalAlpha = clamp((el - 2.2) / 1.6); ctx.fillText(`— ${signRef.current}`, w / 2, y0 + lay.lines.length * lay.size * 1.25 + 6); }
        ctx.restore();
        // status under the ECG
        ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 21px ${SCRIPT}`;
        const status = synced ? 'in sync ♥' : offset > 0.18 ? 'two hearts, two rhythms' : 'slowly finding each other…';
        const sa = synced ? clamp((t - syncAt) / 1.4) * 0.9 : 0.5;
        ctx.fillStyle = `rgba(255,214,222,${sa})`; if (synced) { ctx.shadowColor = 'rgba(255,120,150,0.9)'; ctx.shadowBlur = 12; }
        ctx.fillText(status, w / 2, h - 34); ctx.restore();

        sparks = sparks.filter((s) => s.l > 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach((s) => { s.l -= dt; s.vy += 20 * dt; s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillStyle = `rgba(255,170,150,${Math.max(0, s.l) * 0.7})`; ctx.beginPath(); ctx.arc(s.x, s.y, 1.6, 0, 7); ctx.fill(); });
        ctx.restore();
      },
      down() {
        excite = 1;
        if (!synced) offset *= 0.6;                  // a touch brings them closer
        const nts = notesRef.current;
        if (idx < nts.length - 1 && performance.now() / 1000 - at > 2.2) { idx += 1; at = performance.now() / 1000; }
        for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, sp = 30 + Math.random() * 60; sparks.push({ x: w / 2, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0.9 }); }
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#10040a' }}><canvas ref={ref} className="rl-canvas" aria-label="Two hearts beating" /></div>
    </div>
  );
}
