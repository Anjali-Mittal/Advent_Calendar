import { useRef } from 'react';
import { useNotes, useFound, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

const SCRIPT = "'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// vertical curtain strip: sharp bright lower edge, long soft fade upward
function makeStrip(top, mid, bright) {
  const c = document.createElement('canvas'); c.width = 1; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, `rgba(${top},0)`); gr.addColorStop(0.35, `rgba(${top},0.16)`); gr.addColorStop(0.7, `rgba(${mid},0.5)`);
  gr.addColorStop(0.93, `rgba(${bright},0.95)`); gr.addColorStop(1, `rgba(${bright},0.15)`);
  g.fillStyle = gr; g.fillRect(0, 0, 1, 256);
  return c;
}

function ridge(w, hz, seed, base, amp, color, rim) {
  const r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  const c = document.createElement('canvas'); c.width = w; c.height = hz;
  const g = c.getContext('2d');
  const y = (x) => base - amp * (0.5 + 0.28 * Math.sin(x * 0.011 + ph[0]) + 0.17 * Math.sin(x * 0.027 + ph[1]) + 0.08 * Math.abs(Math.sin(x * 0.06 + ph[2])) + 0.04 * Math.sin(x * 0.17));
  g.beginPath(); g.moveTo(0, hz);
  for (let x = 0; x <= w; x += 3) g.lineTo(x, y(x));
  g.lineTo(w, hz); g.closePath();
  const gr = g.createLinearGradient(0, base - amp, 0, hz);
  gr.addColorStop(0, rim); gr.addColorStop(0.18, color); gr.addColorStop(1, color);
  g.fillStyle = gr; g.fill();
  return c;
}

function pines(w, hz, seed, side, size, color) {
  const r = rng(seed);
  const c = document.createElement('canvas'); c.width = w; c.height = hz + 60;
  const g = c.getContext('2d'); g.fillStyle = color;
  const n = Math.round(w / 12);
  for (let i = 0; i < n; i++) {
    const t = r();
    const x = side < 0 ? t * w * 0.42 : w - t * w * 0.42;
    const falloff = 1 - t * 0.55;
    const hh = size * (0.5 + r() * 0.9) * falloff, ww = hh * 0.36;
    const yb = hz + 16 + r() * 22;
    g.beginPath(); g.moveTo(x, yb - hh);
    for (let k = 1; k <= 6; k++) {
      const yy = yb - hh + (hh * k) / 6.2, wd = (ww * k) / 6;
      g.lineTo(x + wd, yy - hh * 0.015); g.lineTo(x + wd * 0.55, yy);
    }
    g.lineTo(x + ww * 0.1, yb); g.lineTo(x - ww * 0.1, yb);
    for (let k = 6; k >= 1; k--) {
      const yy = yb - hh + (hh * k) / 6.2, wd = (ww * k) / 6;
      g.lineTo(x - wd * 0.55, yy); g.lineTo(x - wd, yy - hh * 0.015);
    }
    g.closePath(); g.fill();
  }
  return c;
}

function wrapLines(ctx, msg, maxW) {
  const words = msg.split(/\s+/); const lines = []; let cur = '';
  words.forEach((wd) => { const t2 = cur ? `${cur} ${wd}` : wd; if (ctx.measureText(t2).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t2; });
  if (cur) lines.push(cur);
  return lines;
}

export function Aurora({ text, sign }) {
  const notes = useNotes(text);
  const n = Math.max(notes.length, 1);
  const { found, tap } = useFound();
  const tapRef = useRef(tap); tapRef.current = tap;
  const foundRef = useRef(found); foundRef.current = found;
  const notesRef = useRef(notes); notesRef.current = notes;
  const signRef = useRef(sign); signRef.current = sign;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    try { document.fonts?.load(`500 30px ${SCRIPT}`); } catch { /* optional */ }
    const hz = Math.round(h * 0.62);
    const ws = Math.min(dpr, 1.5);
    const r = rng(11);
    // layers
    const world = document.createElement('canvas'); world.width = Math.round(w * ws); world.height = Math.round(hz * ws);
    const wg = world.getContext('2d'); wg.scale(ws, ws);
    const aw = Math.ceil(w / 2), ah = Math.ceil(hz / 2);
    const aur = document.createElement('canvas'); aur.width = aw; aur.height = ah;
    const ag = aur.getContext('2d');
    const strips = [makeStrip('122,92,255', '44,255,156', '206,255,230'), makeStrip('74,123,255', '39,224,192', '200,255,246'), makeStrip('255,79,163', '83,255,176', '255,224,240'), makeStrip('120,80,255', '70,200,255', '220,240,255')];
    // static sky
    const sky = document.createElement('canvas'); sky.width = w; sky.height = hz;
    const sg = sky.getContext('2d');
    const bgG = sg.createLinearGradient(0, 0, 0, hz);
    bgG.addColorStop(0, '#01030b'); bgG.addColorStop(0.55, '#04101f'); bgG.addColorStop(1, '#0b2a33');
    sg.fillStyle = bgG; sg.fillRect(0, 0, w, hz);
    const stars = Array.from({ length: Math.round((w * hz) / 650) }, () => ({ x: r() * w, y: r() * hz * 0.92, s: 0.3 + r() * (r() > 0.96 ? 1.5 : 0.7), a: 0.3 + r() * 0.7, f: 0.6 + r() * 2, p: r() * 6 }));
    stars.forEach((s) => { sg.fillStyle = `rgba(235,244,255,${s.a * 0.7})`; sg.beginPath(); sg.arc(s.x, s.y, s.s, 0, 7); sg.fill(); });
    const twinkle = stars.filter((s) => s.s > 0.8).slice(0, 40);
    // mountains, shore, cabin
    const far = ridge(w, hz, 5, hz * 0.8, hz * 0.2, '#0a1a2c', 'rgba(110,170,190,0.55)');
    const mid = ridge(w, hz, 9, hz * 0.9, hz * 0.17, '#071322', 'rgba(70,120,140,0.4)');
    const near = ridge(w, hz, 14, hz * 0.99, hz * 0.07, '#040a14', 'rgba(40,70,90,0.3)');
    const treesL = pines(w, hz, 31, -1, h * 0.13, '#02060d');
    const treesR = pines(w, hz, 47, 1, h * 0.11, '#02060d');
    const cabin = { x: w * 0.7, y: hz - 3, s: Math.max(0.7, w / 420) };
    // lake + foreground
    const ice = document.createElement('canvas'); ice.width = w; ice.height = h - hz;
    const ig = ice.getContext('2d');
    const lg = ig.createLinearGradient(0, 0, 0, h - hz);
    lg.addColorStop(0, 'rgba(10,38,48,0.22)'); lg.addColorStop(1, 'rgba(2,10,18,0.7)');
    ig.fillStyle = lg; ig.fillRect(0, 0, w, h - hz);
    for (let i = 0; i < 26; i++) {
      let x = r() * w, y = r() * (h - hz) * 0.9;
      ig.strokeStyle = `rgba(200,240,255,${0.02 + r() * 0.05})`; ig.lineWidth = 0.4 + r() * 0.4;
      ig.beginPath(); ig.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (r() - 0.4) * 60; y += (r() - 0.3) * 30; ig.lineTo(x, y); }
      ig.stroke();
    }
    const snow = document.createElement('canvas'); snow.width = w; snow.height = h - hz;
    const sn = snow.getContext('2d');
    const lakeBot = h * 0.9 - hz;
    sn.fillStyle = '#c9dce8'; sn.beginPath(); sn.moveTo(0, h - hz);
    for (let x = 0; x <= w; x += 4) sn.lineTo(x, lakeBot + 10 + 9 * Math.sin(x * 0.02) + 5 * Math.sin(x * 0.07 + 1));
    sn.lineTo(w, h - hz); sn.closePath();
    const sgr = sn.createLinearGradient(0, lakeBot, 0, h - hz);
    sgr.addColorStop(0, '#6f8fa6'); sgr.addColorStop(1, '#10202e');
    sn.fillStyle = sgr; sn.fill();
    const glints = Array.from({ length: 34 }, () => ({ x: r() * w, y: hz + 6 + r() * (lakeBot - 8), p: r() * 6, f: 0.8 + r() * 2 }));

    const flakes = Array.from({ length: 46 }, () => ({ x: r() * w, y: r() * h, s: 0.6 + r() * 1.3, v: 8 + r() * 16, p: r() * 6 }));
    let boost = 0, cur = null, doneAt = null, shoot = { t0: 4 };
    let sparks = [];
    const zone = { top: h * 0.14, bot: hz * 0.7 };

    const prepare = (msg) => {
      let size = 34, lines = [];
      for (; size >= 20; size -= 2) {
        ctx.font = `500 ${size}px ${SCRIPT}`;
        lines = wrapLines(ctx, msg, w - 72);
        if (lines.length * size * 1.25 <= zone.bot - zone.top) break;
      }
      ctx.font = `500 ${size}px ${SCRIPT}`;
      const lh = size * 1.25, total = lines.reduce((a, l) => a + l.length, 0);
      const startY = (zone.top + zone.bot) / 2 - (lines.length * lh) / 2 + size * 0.85;
      const info = lines.map((ln, i) => ({ ln, wd: ctx.measureText(ln).width, y: startY + i * lh, xs: Array.from({ length: ln.length + 1 }, (_, k) => ctx.measureText(ln.slice(0, k)).width) }));
      return { size, lh, total, info };
    };

    const aurora = (t) => {
      ag.clearRect(0, 0, aw, ah);
      ag.globalCompositeOperation = 'lighter';
      for (let L = 0; L < 4; L++) {
        for (let cx = 0; cx < aw; cx++) {
          const x = cx * 2;
          const sp = 0.11 + L * 0.045;
          // drapery: several slow waves at different scales fold the curtain
          const fold = Math.sin(x * 0.006 + t * sp + L * 2) * 0.08 + Math.sin(x * 0.017 - t * 0.21 + L) * 0.03 + Math.sin(x * 0.041 + t * 0.35 + L * 3) * 0.008;
          const base = hz * (0.5 + L * 0.055 + fold);
          const body = hz * (0.3 + L * 0.07) * (0.55 + 0.45 * Math.sin(x * 0.011 - t * 0.17 + L * 1.7)) * (0.9 + 0.1 * Math.sin(t * 0.8 + L));
          const ray = 0.7 + 0.3 * Math.sin(x * 0.09 + t * 0.8 + L) * Math.sin(x * 0.037 - t * 0.4 + L);
          const gap = sstep(-0.4, 0.25, Math.sin(x * 0.0052 + L * 3 + t * 0.05));
          const pulse = 0.78 + 0.22 * Math.sin(t * (0.7 + L * 0.2) + x * 0.004 + L);
          const a = (0.3 + 0.38 * (0.5 + 0.5 * Math.sin(x * 0.05 + t * 0.5 + L)) * (0.5 + 0.5 * Math.sin(x * 0.016 + t * 0.1 + L * 2))) * gap * pulse * (1 + boost * 1.5) * (L > 1 ? 0.62 : 1);
          if (a < 0.02) continue;
          const hh = Math.max(4, body * ray * (1 + boost * 0.45));
          // colour drifts along the sky: blend this layer's strip with its neighbour
          const mixB = 0.5 + 0.5 * Math.sin(x * 0.0045 + t * 0.04 + L * 1.3);
          ag.globalAlpha = Math.min(1, a * (1 - mixB * 0.6));
          ag.drawImage(strips[L], 0, 0, 1, 256, cx, (base - hh) / 2, 2.2, hh / 2);
          ag.globalAlpha = Math.min(1, a * mixB * 0.8);
          ag.drawImage(strips[(L + 1) % 4], 0, 0, 1, 256, cx, (base - hh) / 2, 2.2, hh / 2);
        }
      }
      ag.globalAlpha = 1; ag.globalCompositeOperation = 'source-over';
    };

    return {
      frame(t, dt) {
        boost *= Math.exp(-dt * 0.9);
        aurora(t);
        // world: sky, aurora, ridge, trees, cabin
        wg.drawImage(sky, 0, 0, w, hz);
        twinkle.forEach((s) => { wg.fillStyle = `rgba(255,255,255,${0.25 + 0.4 * Math.sin(t * s.f + s.p)})`; wg.fillRect(s.x - 0.6, s.y - 0.6, 1.4, 1.4); });
        wg.imageSmoothingEnabled = true; wg.imageSmoothingQuality = 'high';
        wg.drawImage(aur, 0, 0, w, hz);
        // soft haze: the whole sky takes on the colour of the lights
        wg.save(); wg.globalCompositeOperation = 'lighter';
        const hz2 = wg.createRadialGradient(w * 0.5, hz * 0.55, 10, w * 0.5, hz * 0.55, w * 0.85);
        hz2.addColorStop(0, `rgba(60,255,170,${0.05 + boost * 0.06})`); hz2.addColorStop(0.6, 'rgba(90,120,255,0.02)'); hz2.addColorStop(1, 'rgba(60,255,170,0)');
        wg.fillStyle = hz2; wg.fillRect(0, 0, w, hz); wg.restore();
        // faint green airglow low on the horizon
        const hg = wg.createLinearGradient(0, hz * 0.7, 0, hz);
        hg.addColorStop(0, 'rgba(50,255,170,0)'); hg.addColorStop(1, `rgba(50,255,170,${0.07 + boost * 0.07})`);
        wg.fillStyle = hg; wg.fillRect(0, hz * 0.7, w, hz * 0.3);
        // shooting star
        if (t > shoot.t0) {
          const p = (t - shoot.t0) / 0.9;
          if (p < 1) {
            const x = shoot.x + p * 150, y = shoot.y + p * 70;
            const sgr = wg.createLinearGradient(x - 60, y - 28, x, y);
            sgr.addColorStop(0, 'rgba(255,255,255,0)'); sgr.addColorStop(1, `rgba(255,255,255,${0.8 * (1 - p)})`);
            wg.strokeStyle = sgr; wg.lineWidth = 1.2; wg.beginPath(); wg.moveTo(x - 60, y - 28); wg.lineTo(x, y); wg.stroke();
          } else shoot = { t0: t + 6 + Math.random() * 8, x: w * (0.1 + Math.random() * 0.6), y: hz * (0.05 + Math.random() * 0.25) };
        }
        if (shoot.x === undefined) shoot = { t0: 4, x: w * 0.3, y: hz * 0.12 };
        wg.drawImage(far, 0, 0); wg.drawImage(mid, 0, 0); wg.drawImage(near, 0, 0);
        wg.drawImage(treesL, 0, 0); wg.drawImage(treesR, 0, 0);
        // cabin with a warm window
        wg.save(); wg.translate(cabin.x, cabin.y); wg.scale(cabin.s, cabin.s);
        wg.fillStyle = '#03070e'; wg.fillRect(-16, -14, 32, 14);
        wg.beginPath(); wg.moveTo(-20, -14); wg.lineTo(0, -28); wg.lineTo(20, -14); wg.closePath(); wg.fill();
        wg.fillRect(8, -30, 5, 10);
        const flick = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1);
        const wgl = wg.createRadialGradient(-4, -8, 1, -4, -8, 22);
        wgl.addColorStop(0, `rgba(255,190,90,${0.55 * flick})`); wgl.addColorStop(1, 'rgba(255,170,70,0)');
        wg.fillStyle = wgl; wg.fillRect(-30, -30, 50, 40);
        wg.fillStyle = `rgba(255,205,120,${0.95 * flick})`; wg.fillRect(-8, -12, 8, 6);
        wg.restore();

        ctx.drawImage(world, 0, 0, w, hz);
        // lake: distorted mirror of the world
        const lakeH = h * 0.9 - hz;
        for (let y = 0; y < lakeH; y += 3) {
          const src = hz - (y + 2) * 1.1;
          if (src < 0) break;
          const dx = Math.sin(y * 0.16 + t * 0.9) * (0.6 + y * 0.012) + Math.sin(y * 0.05 - t * 0.4) * 1.2;
          ctx.globalAlpha = 0.85 * (1 - y / lakeH * 0.5);
          ctx.drawImage(world, 0, src * ws, world.width, 3.3 * ws, dx, hz + y, w, 3);
        }
        ctx.globalAlpha = 1;
        ctx.drawImage(ice, 0, hz);
        // soft sheen on the ice and glints
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const sh = ctx.createLinearGradient(0, hz, 0, hz + lakeH);
        sh.addColorStop(0, `rgba(90,255,190,${0.06 + boost * 0.06})`); sh.addColorStop(1, 'rgba(90,255,190,0)');
        ctx.fillStyle = sh; ctx.fillRect(0, hz, w, lakeH);
        const wl = ctx.createRadialGradient(cabin.x - 4, hz + 14, 2, cabin.x - 4, hz + 14, 60);
        wl.addColorStop(0, 'rgba(255,180,80,0.25)'); wl.addColorStop(1, 'rgba(255,170,70,0)');
        ctx.fillStyle = wl; ctx.fillRect(cabin.x - 70, hz, 140, 90);
        glints.forEach((gl) => {
          const a = Math.max(0, Math.sin(t * gl.f + gl.p)) ** 6;
          if (a < 0.05) return;
          ctx.fillStyle = `rgba(210,255,240,${a * 0.6})`; ctx.beginPath(); ctx.ellipse(gl.x, gl.y, 3 + a * 3, 0.7, 0, 0, 7); ctx.fill();
        });
        ctx.restore();
        ctx.drawImage(snow, 0, hz);

        ctx.fillStyle = 'rgba(235,248,255,0.55)';
        flakes.forEach((f) => { f.y += f.v * dt; f.x += Math.sin(t * 0.6 + f.p) * 6 * dt; if (f.y > h) { f.y = -4; f.x = Math.random() * w; } ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 7); ctx.fill(); });
        // a drifting light writes the note, letter by letter
        const fnd = foundRef.current;
        if (cur) {
          const el = t - cur.at, L = cur.lay, ST = cur.stagger;
          const t0 = cur.lead;                       // orb travels to the first letter
          const writeEnd = t0 + L.total * ST + 0.7;
          const fadeStart = writeEnd + 7;
          const ease = (v) => 1 - (1 - clamp(v)) ** 3;
          // letters
          ctx.save(); ctx.font = `500 ${L.size}px ${SCRIPT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          let gi = 0, orbX = null, orbY = null;
          L.info.forEach((ln) => {
            const x0 = (w - ln.wd) / 2;
            for (let k = 0; k < ln.ln.length; k++, gi++) {
              const ch = ln.ln[k];
              const ts = t0 + gi * ST;
              const inA = ease((el - ts) / 0.8);
              const outA = clamp((el - (fadeStart + gi * 0.03)) / 1.8);
              const a = inA * (1 - outA);
              const cxp = x0 + ln.xs[k] + (ln.xs[k + 1] - ln.xs[k]) / 2;
              if (el >= ts && el < ts + ST * 1.6 && orbX === null) { orbX = cxp; orbY = ln.y - L.size * 0.32; }
              if (a <= 0.01 || ch === ' ') continue;
              const dy = (1 - inA) * 7 - outA * 16, dx = outA * (gi % 2 ? 4 : -4);
              ctx.globalAlpha = a;
              ctx.shadowColor = 'rgba(90,255,185,0.95)'; ctx.shadowBlur = 8 + (1 - inA) * 20;
              ctx.fillStyle = 'rgba(150,255,210,0.5)'; ctx.fillText(ch, x0 + ln.xs[k] + dx, ln.y + dy);
              ctx.shadowBlur = 3; ctx.fillStyle = `rgb(${236 + 19 * (1 - inA)},255,${246 + 9 * (1 - inA)})`; ctx.fillText(ch, x0 + ln.xs[k] + dx, ln.y + dy);
              if (outA > 0.05 && outA < 0.7 && Math.random() < 0.05) sparks.push({ x: cxp, y: ln.y - L.size * 0.3, vx: (Math.random() - 0.5) * 16, vy: -12 - Math.random() * 18, l: 0.8 });
            }
          });
          ctx.restore();
          // the orb: gently arcs up from the tap, then travels along the writing
          let ox, oy, oa = 1;
          if (el < t0) {
            const u = ease(el / t0), f = L.info[0], tx = (w - f.wd) / 2, ty = f.y - L.size * 0.32;
            const mx = (cur.x + tx) / 2 + Math.sin(cur.idx * 2.1) * 70, my = Math.min(cur.y, ty) - h * 0.12;
            ox = (1 - u) * (1 - u) * cur.x + 2 * (1 - u) * u * mx + u * u * tx;
            oy = (1 - u) * (1 - u) * cur.y + 2 * (1 - u) * u * my + u * u * ty;
          } else if (orbX !== null && el < writeEnd) { ox = orbX; oy = orbY + Math.sin(t * 9) * 1.5; }
          else if (el >= writeEnd && el < writeEnd + 1.6) {
            const lastLn = L.info[L.info.length - 1], u = (el - writeEnd) / 1.6;
            ox = (w + lastLn.wd) / 2 + u * 30; oy = lastLn.y - L.size * 0.32 - u * 60 - Math.sin(u * 6) * 6; oa = 1 - u;
          } else oa = 0;
          if (oa > 0 && ox !== undefined) {
            cur.trail.push({ x: ox, y: oy, l: 1 });
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const pr = 15 + Math.sin(t * 6) * 2.5;
            const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, pr * 2.4);
            og.addColorStop(0, `rgba(255,255,255,${0.95 * oa})`); og.addColorStop(0.18, `rgba(190,255,230,${0.7 * oa})`); og.addColorStop(0.5, `rgba(70,255,170,${0.22 * oa})`); og.addColorStop(1, 'rgba(40,255,150,0)');
            ctx.fillStyle = og; ctx.beginPath(); ctx.arc(ox, oy, pr * 2.4, 0, 7); ctx.fill();
            ctx.restore();
            if (Math.random() < 0.7) sparks.push({ x: ox + (Math.random() - 0.5) * 6, y: oy + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 14, vy: 6 + Math.random() * 18, l: 0.9 });
          }
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          cur.trail = cur.trail.filter((q) => q.l > 0);
          cur.trail.forEach((q) => { q.l -= dt * 1.7; ctx.fillStyle = `rgba(140,255,210,${q.l * 0.22})`; ctx.beginPath(); ctx.arc(q.x, q.y, 2 + q.l * 6, 0, 7); ctx.fill(); });
          ctx.restore();
        }
        sparks = sparks.filter((s) => s.l > 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach((s) => { s.l -= dt * 1.1; s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillStyle = `rgba(170,255,220,${Math.max(0, s.l) * 0.8})`; ctx.beginPath(); ctx.arc(s.x, s.y, 1.2, 0, 7); ctx.fill(); });
        ctx.restore();

        const done = fnd.length >= n;
        const writing = cur && (t - cur.at) < cur.end;
        if (done && doneAt === null && !writing) doneAt = t;
        if (!writing) {
          ctx.textAlign = 'center';
          if (done && doneAt !== null) {
            const a = clamp((t - doneAt) / 2);
            ctx.font = `500 ${Math.min(30, w * 0.08)}px ${SCRIPT}`; ctx.shadowColor = 'rgba(90,255,185,0.8)'; ctx.shadowBlur = 14;
            ctx.fillStyle = `rgba(230,255,244,${a})`; ctx.fillText('a whole sky of lights, for you ♥', w / 2, h * 0.2);
            if (signRef.current) { ctx.font = `500 ${Math.min(24, w * 0.06)}px ${SCRIPT}`; ctx.fillText(`— ${signRef.current}`, w / 2, h * 0.2 + 36); }
            ctx.shadowBlur = 0;
            ctx.font = `500 20px ${SCRIPT}`; ctx.fillStyle = `rgba(210,240,255,${0.4 + 0.25 * Math.sin(t * 2)})`; ctx.fillText('tap to read them again', w / 2, h - 30);
          } else {
            ctx.font = `500 26px ${SCRIPT}`; ctx.fillStyle = `rgba(225,250,255,${0.55 + 0.35 * Math.sin(t * 2)})`; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8;
            ctx.fillText('tap the sky', w / 2, h - 30); ctx.shadowBlur = 0;
          }
        }
      },
      down(x, y) {
        const fnd = foundRef.current;
        const nts = notesRef.current;
        let idx = [...Array(nts.length || 1).keys()].find((i) => !fnd.includes(i));
        if (idx === undefined) idx = ((cur ? cur.idx : -1) + 1) % Math.max(nts.length, 1);
        const msg = nts[idx] || '';
        if (!msg) return;
        const lay = prepare(msg);
        cur = { idx, at: performance.now() / 1000, x, y, lay, stagger: 0.085, lead: 1.1, trail: [], end: 1.1 + lay.total * 0.085 + 0.7 + 7 + lay.total * 0.03 + 1.8 };
        boost = 1;
        doneAt = null;
        tapRef.current(idx);
        for (let k = 0; k < 24; k++) { const a = Math.random() * 6.283, s = 20 + Math.random() * 60; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, l: 1 }); }
      },
    };
  }, [n]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#01030b' }}><canvas ref={ref} className="rl-canvas" aria-label="Northern lights over a frozen lake" /></div>
    </div>
  );
}
