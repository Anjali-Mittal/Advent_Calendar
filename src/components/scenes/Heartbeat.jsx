import { useEffect, useRef } from 'react';
import { useNotes, rng } from './common';
import { useCanvasScene } from './useCanvasScene';
import { soundEngine } from '../../lib/sound';

const SCRIPT = "'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const g2 = (x, c, s) => Math.exp(-(((x - c) / s) ** 2));

const pulseAt = (ph) => g2(ph, 0.03, 0.045) + 0.6 * g2(ph, 0.3, 0.045);
const ecgAt = (ph) => 0.1 * g2(ph, 0.86, 0.035) - 0.16 * g2(ph, 0.985, 0.008) + 1 * g2(ph, 0.012, 0.007) - 0.28 * g2(ph, 0.04, 0.009) + 0.2 * g2(ph, 0.2, 0.04);

// A glowing love heart, drawn once into a sprite. Half-width is 1.2u.
function makeHeart(u, dpr, tone) {
  const s = u * 0.075, pad = u * 0.7;
  const W = 32 * s + pad * 2, H = 31 * s + pad * 2;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const ox = W / 2, oy = 13 * s + pad;
  g.translate(ox, oy);
  const path = () => {
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      if (i === 0) g.moveTo(x * s, y * s); else g.lineTo(x * s, y * s);
    }
    g.closePath();
  };
  path();
  g.save(); g.shadowColor = `rgba(${tone.glow},0.85)`; g.shadowBlur = u * 0.5;
  const hg = g.createRadialGradient(-4 * s, -6 * s, 1 * s, 0, 0, 18 * s);
  hg.addColorStop(0, tone.c0); hg.addColorStop(0.35, tone.c1); hg.addColorStop(0.8, tone.c2); hg.addColorStop(1, tone.c3);
  g.fillStyle = hg; g.fill(); g.restore();
  g.save(); path(); g.clip();
  const il = g.createRadialGradient(0, 1 * s, 0, 0, 1 * s, 12 * s);
  il.addColorStop(0, `rgba(${tone.lit},0.42)`); il.addColorStop(1, `rgba(${tone.lit},0)`);
  g.fillStyle = il; g.fillRect(-20 * s, -20 * s, 40 * s, 40 * s);
  const dk = g.createLinearGradient(0, -12 * s, 0, 17 * s);
  dk.addColorStop(0, 'rgba(0,0,0,0)'); dk.addColorStop(1, 'rgba(30,0,10,0.45)');
  g.fillStyle = dk; g.fillRect(-20 * s, -20 * s, 40 * s, 40 * s);
  g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(-7.5 * s, -8.5 * s, 3.8 * s, 1.7 * s, -0.6, 0, 7); g.fill();
  g.restore();
  return { cv, ox, oy, W, H };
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
  { c0: '#ff8aa4', c1: '#e0305c', c2: '#8c0f33', c3: '#4a0518', glow: '255,50,100', lit: '255,150,170' },
  { c0: '#ffb58f', c1: '#f0603f', c2: '#9c2a1c', c3: '#4f0f0a', glow: '255,120,60', lit: '255,190,150' },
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
    const cy = h * 0.46;
    const hearts = [
      { x: w * 0.255, rot: 0, flip: 1, spr: makeHeart(u, dpr, TONES[0]), glow: '255,70,105', lastLub: false, lastDub: false, ph: 0, rings: [] },
      { x: w * 0.745, rot: 0, flip: 1, spr: makeHeart(u, dpr, TONES[1]), glow: '255,150,90', lastLub: false, lastDub: false, ph: 0, rings: [] },
    ];
    const motes = Array.from({ length: 46 }, () => ({ x: r() * w, y: r() * h, s: 0.6 + r() * 1.6, v: 5 + r() * 12, p: r() * 6 }));
    const trA = new Array(Math.ceil(w)).fill(0), trB = new Array(Math.ceil(w)).fill(0);
    let phase = 0, offset = 0.36, synced = false, syncAt = 0, bpm = 56, ecgAcc = 0, taps = [], floats = [], lastFloat = 0, floatSide = 0;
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
        // resting heart, until you start tapping: the faster the taps, the faster both hearts beat
        taps = taps.filter((q) => t - q < 2.4);
        const target = 56 + Math.min(taps.length, 9) * 13;
        bpm += (target - bpm) * Math.min(1, dt * (target > bpm ? 4 : 1.2));
        phase += (dt * bpm) / 60;
        if (!synced) { offset *= Math.exp(-dt / 8.5); if (offset < 0.012) { offset = 0; synced = true; syncAt = t; for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, sp = 40 + Math.random() * 90; sparks.push({ x: w / 2, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, l: 1.2 }); } } }
        hearts[0].ph = phase % 1; hearts[1].ph = (phase + offset) % 1;
        const pulses = hearts.map((hh, k) => {
          const lub = hh.ph < 0.2, dub = hh.ph >= 0.26 && hh.ph < 0.5;
          const mute = k === 1 && offset < 0.02;      // in sync they share one sound
          if (lub && !hh.lastLub) {
            if (!mute) thump.current?.(true, synced ? 0 : (k ? 0.6 : -0.6));
            if (k === 0) { try { navigator.vibrate?.([55, 70, 28]); } catch { /* optional */ } }
            hh.rings.push({ t0: t });
            if (!(k === 1 && offset < 0.02) && floats.length < 12 && t - lastFloat > 0.28) {
              lastFloat = t; const src = offset < 0.02 ? hearts[floatSide++ % 2] : hh;
              floats.push({ x: src.x + (Math.random() - 0.5) * 44, y: cy - u * 1.15, t0: t, dx: (Math.random() - 0.5) * 50 });
            }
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
            ctx.beginPath(); ctx.arc(hh.x, cy, u * (1.3 + age * 3), 0, 7); ctx.stroke();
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

        // "I love you" drifts up from the hearts on every beat
        floats = floats.filter((f) => t - f.t0 < 2.6);
        ctx.save(); ctx.textAlign = 'center';
        floats.forEach((f) => {
          const a = (t - f.t0) / 2.6, al = a < 0.15 ? a / 0.15 : 1 - (a - 0.15) / 0.85;
          ctx.globalAlpha = Math.max(0, al) * 0.95;
          ctx.font = `500 ${bpm > 90 ? 17 : 21}px ${SCRIPT}`;
          ctx.shadowColor = 'rgba(255,90,130,0.9)'; ctx.shadowBlur = 10; ctx.fillStyle = '#ffe4ea';
          ctx.fillText('I love you', f.x + f.dx * a, f.y - a * u * 1.9);
        });
        ctx.restore();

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
        const status = bpm > 90 ? 'racing for you ♥' : synced ? 'in sync ♥' : offset > 0.18 ? 'two hearts, two rhythms' : 'slowly finding each other…';
        const sa = bpm > 90 ? 0.9 : synced ? clamp((t - syncAt) / 1.4) * 0.9 : 0.5;
        ctx.fillStyle = `rgba(255,214,222,${sa})`; if (synced || bpm > 90) { ctx.shadowColor = 'rgba(255,120,150,0.9)'; ctx.shadowBlur = 12; }
        ctx.fillText(status, w / 2, h - 34); ctx.restore();

        sparks = sparks.filter((s) => s.l > 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach((s) => { s.l -= dt; s.vy += 20 * dt; s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillStyle = `rgba(255,170,150,${Math.max(0, s.l) * 0.7})`; ctx.beginPath(); ctx.arc(s.x, s.y, 1.6, 0, 7); ctx.fill(); });
        ctx.restore();
      },
      down(x, y) {
        const now = performance.now() / 1000;
        const onHeart = hearts.some((hh) => Math.hypot(x - hh.x, y - cy) < u * 1.7);
        if (onHeart) {
          taps.push(now);
          if (phase % 1 > 0.4) phase = Math.floor(phase) + 1;      // each tap is a beat
          if (!synced) offset *= 0.7;
          for (let k = 0; k < 8; k++) { const a = Math.random() * 6.283, sp = 30 + Math.random() * 60; sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0.8 }); }
        } else {
          const nts = notesRef.current;
          if (idx < nts.length - 1 && now - at > 2.2) { idx += 1; at = now; }
        }
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#10040a' }}><canvas ref={ref} className="rl-canvas" aria-label="Two hearts beating" /></div>
    </div>
  );
}
