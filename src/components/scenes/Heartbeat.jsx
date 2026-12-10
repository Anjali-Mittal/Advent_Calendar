import { useEffect, useRef } from 'react';
import { useNotes, rng } from './common';
import { useCanvasScene } from './useCanvasScene';
import { soundEngine } from '../../lib/sound';

const SCRIPT = "'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const g2 = (x, c, s) => Math.exp(-(((x - c) / s) ** 2));

// one heartbeat: lub (strong) then dub (softer), phase 0..1
const pulseAt = (ph) => g2(ph, 0.03, 0.045) + 0.6 * g2(ph, 0.3, 0.045);
// a believable ECG trace over the same phase
const ecgAt = (ph) => 0.1 * g2(ph, 0.86, 0.035) - 0.16 * g2(ph, 0.985, 0.008) + 1 * g2(ph, 0.012, 0.007) - 0.28 * g2(ph, 0.04, 0.009) + 0.2 * g2(ph, 0.2, 0.04);

function heartPath(g, s) {
  g.beginPath();
  for (let i = 0; i <= 90; i++) {
    const t = (i / 90) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    if (i === 0) g.moveTo(x * s, y * s); else g.lineTo(x * s, y * s);
  }
  g.closePath();
}

function useThump() {
  const fn = useRef(null);
  useEffect(() => {
    const ctx = soundEngine.ensureCtx?.();
    if (!ctx) return undefined;
    soundEngine.duck?.(true);
    fn.current = (strong) => {
      try {
        if (ctx.state === 'suspended') ctx.resume?.();
        const now = ctx.currentTime;
        const o = ctx.createOscillator(); const gn = ctx.createGain(); const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 180;
        o.type = 'sine'; o.frequency.setValueAtTime(strong ? 78 : 66, now); o.frequency.exponentialRampToValueAtTime(38, now + 0.16);
        gn.gain.setValueAtTime(0.0001, now); gn.gain.exponentialRampToValueAtTime(strong ? 0.55 : 0.3, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        o.connect(lp); lp.connect(gn); gn.connect(ctx.destination); o.start(now); o.stop(now + 0.3);
      } catch { /* sound is optional */ }
    };
    return () => { fn.current = null; soundEngine.duck?.(false); };
  }, []);
  return fn;
}

export function Heartbeat({ text, sign }) {
  const notes = useNotes(text);
  const list = notes.length ? notes : ['this is you, to me.'];
  const notesRef = useRef(list); notesRef.current = list;
  const signRef = useRef(sign); signRef.current = sign;
  const thump = useThump();

  const ref = useCanvasScene(({ ctx, w, h }) => {
    try { document.fonts?.load(`500 30px ${SCRIPT}`); } catch { /* optional */ }
    const r = rng(5);
    const cx = w / 2, cy = h * 0.47;
    const S = Math.min(w * 0.0225, h * 0.0125);
    const motes = Array.from({ length: 46 }, () => ({ x: r() * w, y: r() * h, s: 0.6 + r() * 1.6, v: 5 + r() * 12, p: r() * 6 }));
    const rings = [];
    const trace = new Array(Math.ceil(w)).fill(0);
    let phase = 0, excite = 0, ecgAcc = 0, lastLub = false, lastDub = false;
    let idx = 0, at = 0, started = false;
    let sparks = [];

    const dur = (m) => 4.6 + m.split(/\s+/).length * 0.32;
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
        const base = 60 / 64;
        excite *= Math.exp(-dt * 0.8);
        const P = base / (1 + 0.45 * excite);
        phase += dt / P;
        const ph = phase % 1;
        const lub = ph < 0.2, dub = ph >= 0.26 && ph < 0.5;
        if (lub && !lastLub) { thump.current?.(true); try { navigator.vibrate?.([55, 70, 28]); } catch { /* optional */ } rings.push({ t0: t }); }
        if (dub && !lastDub) thump.current?.(false);
        lastLub = lub; lastDub = dub;
        const pulse = clamp(pulseAt(ph), 0, 1.2);

        // background: deep wine, warmed by every beat
        const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.8);
        bg.addColorStop(0, `rgb(${34 + pulse * 22},${6 + pulse * 3},${14 + pulse * 6})`); bg.addColorStop(0.6, '#10040a'); bg.addColorStop(1, '#050104');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

        // embers drifting up
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        motes.forEach((m) => {
          m.y -= m.v * dt; m.x += Math.sin(t * 0.5 + m.p) * 6 * dt; if (m.y < -4) { m.y = h + 4; m.x = Math.random() * w; }
          ctx.fillStyle = `rgba(255,120,150,${0.14 + 0.2 * Math.sin(t + m.p) ** 2 + pulse * 0.08})`; ctx.beginPath(); ctx.arc(m.x, m.y, m.s, 0, 7); ctx.fill();
        });
        // rings of warmth spreading from each beat
        for (let k = rings.length - 1; k >= 0; k--) {
          const age = (t - rings[k].t0) / 2.4;
          if (age > 1) { rings.splice(k, 1); continue; }
          ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = `rgba(255,95,135,${(1 - age) ** 2 * 0.32})`; ctx.lineWidth = 1.5 + (1 - age) * 2;
          heartPath(ctx, S * (1.05 + age * 1.5)); ctx.stroke(); ctx.restore();
        }
        // bloom
        const bl = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 40);
        bl.addColorStop(0, `rgba(255,70,110,${0.18 + pulse * 0.2})`); bl.addColorStop(1, 'rgba(255,70,110,0)');
        ctx.fillStyle = bl; ctx.fillRect(0, 0, w, h);
        ctx.restore();

        // the heart: a glowing, living thing
        const sc = S * (1 + 0.075 * pulse);
        ctx.save(); ctx.translate(cx, cy);
        ctx.shadowColor = `rgba(255,50,100,${0.55 + pulse * 0.35})`; ctx.shadowBlur = 30 + pulse * 26;
        heartPath(ctx, sc);
        const hg = ctx.createRadialGradient(-sc * 4, -sc * 6, sc * 1, 0, 0, sc * 18);
        hg.addColorStop(0, '#ff8aa4'); hg.addColorStop(0.35, '#e0305c'); hg.addColorStop(0.8, '#8c0f33'); hg.addColorStop(1, '#4a0518');
        ctx.fillStyle = hg; ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.save(); heartPath(ctx, sc); ctx.clip();
        // soft inner light and depth
        const il = ctx.createRadialGradient(0, sc * 1, 0, 0, sc * 1, sc * 12);
        il.addColorStop(0, `rgba(255,150,170,${0.3 + pulse * 0.25})`); il.addColorStop(1, 'rgba(255,150,170,0)');
        ctx.fillStyle = il; ctx.fillRect(-sc * 20, -sc * 20, sc * 40, sc * 40);
        const dk = ctx.createLinearGradient(0, -sc * 12, 0, sc * 16);
        dk.addColorStop(0, 'rgba(0,0,0,0)'); dk.addColorStop(1, 'rgba(30,0,10,0.45)');
        ctx.fillStyle = dk; ctx.fillRect(-sc * 20, -sc * 20, sc * 40, sc * 40);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath(); ctx.ellipse(-sc * 7.5, -sc * 8.5, sc * 3.8, sc * 1.7, -0.6, 0, 7); ctx.fill();
        ctx.restore();
        ctx.restore();

        // ECG line scrolling beneath
        const sp = 70;
        ecgAcc += dt * sp;
        while (ecgAcc >= 1) { ecgAcc -= 1; trace.shift(); trace.push(ecgAt(ph)); }
        const ey = h * 0.78, amp = h * 0.07;
        ctx.save(); ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(255,80,120,0.9)'; ctx.shadowBlur = 10;
        const lgx = ctx.createLinearGradient(0, 0, w, 0);
        lgx.addColorStop(0, 'rgba(255,110,150,0)'); lgx.addColorStop(0.55, 'rgba(255,120,155,0.55)'); lgx.addColorStop(1, 'rgba(255,200,215,0.95)');
        ctx.strokeStyle = lgx; ctx.lineWidth = 1.8; ctx.beginPath();
        trace.forEach((v, i) => { const y = ey - v * amp; if (i === 0) ctx.moveTo(i, y); else ctx.lineTo(i, y); });
        ctx.stroke(); ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,230,238,0.95)'; ctx.beginPath(); ctx.arc(w - 2, ey - trace[trace.length - 1] * amp, 2.6, 0, 7); ctx.fill();
        ctx.restore();

        // the words
        const nts = notesRef.current;
        const msg = nts[Math.min(idx, nts.length - 1)];
        const last = idx >= nts.length - 1;
        const el = t - at, d = dur(msg);
        if (!last && el > d) { idx += 1; at = t; }
        if (layFor !== idx) { lay = layoutText(nts[Math.min(idx, nts.length - 1)]); layFor = idx; }
        const a = clamp(el / 1.6) * (last ? 1 : clamp((d - el) / 1.4));
        ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 ${lay.size}px ${SCRIPT}`;
        ctx.globalAlpha = a; ctx.shadowColor = 'rgba(255,90,130,0.7)'; ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffe9ee';
        const y0 = h * 0.17 - ((lay.lines.length - 1) * lay.size * 1.25) / 2 + (1 - a) * 8;
        lay.lines.forEach((ln, k) => ctx.fillText(ln, w / 2, y0 + k * lay.size * 1.25));
        if (last && signRef.current) { ctx.font = `500 ${Math.min(26, w * 0.065)}px ${SCRIPT}`; ctx.globalAlpha = clamp((el - 2.2) / 1.6); ctx.fillText(`— ${signRef.current}`, w / 2, y0 + lay.lines.length * lay.size * 1.25 + 6); }
        ctx.restore();
        if (idx === 0 && el < 3.5) {
          ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 20px ${SCRIPT}`; ctx.fillStyle = `rgba(255,205,218,${clamp((el - 1.5) / 1.2) * 0.6})`;
          ctx.fillText('hold your phone close', w / 2, h - 36); ctx.restore();
        } else if (!last) {
          ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 18px ${SCRIPT}`; ctx.fillStyle = 'rgba(255,205,218,0.35)';
          ctx.fillText('tap to make it race', w / 2, h - 36); ctx.restore();
        }
        sparks = sparks.filter((s) => s.l > 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach((s) => { s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillStyle = `rgba(255,140,170,${s.l * 0.7})`; ctx.beginPath(); ctx.arc(s.x, s.y, 1.5, 0, 7); ctx.fill(); });
        ctx.restore();
      },
      down() {
        excite = 1;
        const nts = notesRef.current;
        if (idx < nts.length - 1 && performance.now() / 1000 - at > 2.2) { idx += 1; at = performance.now() / 1000; }
        for (let k = 0; k < 18; k++) { const a = Math.random() * 6.283, sp = 30 + Math.random() * 70; sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0.9 }); }
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#10040a' }}><canvas ref={ref} className="rl-canvas" aria-label="A heart beating" /></div>
    </div>
  );
}
