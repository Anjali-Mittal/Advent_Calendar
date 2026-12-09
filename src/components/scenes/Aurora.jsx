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
    const strips = [makeStrip('122,92,255', '44,255,156', '206,255,230'), makeStrip('74,123,255', '39,224,192', '200,255,246'), makeStrip('255,79,163', '83,255,176', '255,224,240')];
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

    let boost = 0, cur = null, doneAt = null, shoot = { t0: 4 };
    let sparks = [];
    const zone = { top: h * 0.14, bot: hz * 0.7 };

    const prepare = (msg) => {
      let size = 40, lines = [];
      for (; size >= 20; size -= 2) {
        ctx.font = `500 ${size}px ${SCRIPT}`;
        lines = wrapLines(ctx, msg, w - 64);
        if (lines.length * size * 1.25 <= zone.bot - zone.top) break;
      }
      ctx.font = `500 ${size}px ${SCRIPT}`;
      const lh = size * 1.25, total = lines.reduce((a, l) => a + l.length, 0);
      const startY = (zone.top + zone.bot) / 2 - (lines.length * lh) / 2 + size * 0.85;
      const info = lines.map((ln, i) => ({ ln, wd: ctx.measureText(ln).width, y: startY + i * lh }));
      return { size, lh, total, info };
    };

    const aurora = (t) => {
      ag.clearRect(0, 0, aw, ah);
      ag.globalCompositeOperation = 'lighter';
      for (let L = 0; L < 3; L++) {
        for (let cx = 0; cx < aw; cx++) {
          const x = cx * 2;
          const sp = 0.12 + L * 0.05;
          const base = hz * (0.52 + L * 0.07) + Math.sin(x * 0.006 + t * sp + L * 2) * hz * 0.08 + Math.sin(x * 0.019 + t * 0.3 + L) * hz * 0.025;
          const body = hz * (0.34 + L * 0.08) * (0.55 + 0.45 * Math.sin(x * 0.011 - t * 0.18 + L * 1.7));
          const ray = 0.72 + 0.28 * Math.sin(x * 0.09 + t * 0.9 + L) * Math.sin(x * 0.037 - t * 0.4);
          const gap = sstep(-0.35, 0.25, Math.sin(x * 0.0052 + L * 3 + t * 0.05));
          const a = (0.32 + 0.4 * (0.5 + 0.5 * Math.sin(x * 0.05 + t * 0.55 + L)) * (0.5 + 0.5 * Math.sin(x * 0.016 + t * 0.1 + L * 2))) * gap * (1 + boost * 1.6) * (L === 2 ? 0.7 : 1);
          if (a < 0.02) continue;
          const hh = Math.max(4, body * ray * (1 + boost * 0.5));
          ag.globalAlpha = Math.min(1, a);
          ag.drawImage(strips[L], 0, 0, 1, 256, cx, (base - hh) / 2, 1.8, hh / 2);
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

        // the ribbon of light and the writing
        const fnd = foundRef.current;
        if (cur) {
          const el = t - cur.at;
          const first = cur.lay.info[0];
          const startX = (w - first.wd) / 2, startY = first.y - cur.lay.size * 0.3;
          // ribbon swoops from the tap into the sky and curls to the first letter
          const rp = clamp(el / 0.9);
          if (rp < 1 || el < 1.4) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            const e = 1 - (1 - rp) ** 2;
            const steps = 38;
            for (let pass = 0; pass < 3; pass++) {
              ctx.strokeStyle = pass === 0 ? 'rgba(80,255,170,0.18)' : pass === 1 ? 'rgba(140,255,210,0.4)' : 'rgba(240,255,250,0.9)';
              ctx.lineWidth = pass === 0 ? 14 : pass === 1 ? 6 : 1.6;
              ctx.beginPath();
              for (let k = 0; k <= steps * e; k++) {
                const u = k / steps;
                const x = cur.x + (startX - cur.x) * u + Math.sin(u * 7 + t * 4) * 18 * (1 - u) * Math.sin(u * Math.PI);
                const y = cur.y + (startY - cur.y) * u - Math.sin(u * Math.PI) * h * 0.1;
                if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
              }
              ctx.globalAlpha = el > 1 ? clamp(1 - (el - 1) / 0.4) : 1;
              ctx.stroke();
            }
            ctx.restore();
          }
          // writing
          const P = clamp((el - 0.9) / cur.dur);
          const fade = clamp(1 - (el - 0.9 - cur.dur - 7) / 2.5);
          if (el > 0.9 && fade > 0) {
            let done = 0; const tot = cur.lay.total;
            ctx.save(); ctx.font = `500 ${cur.lay.size}px ${SCRIPT}`; ctx.textAlign = 'left'; ctx.globalAlpha = fade;
            cur.lay.info.forEach((ln) => {
              const f = clamp((P * tot - done) / ln.ln.length); done += ln.ln.length;
              if (f <= 0) return;
              const x0 = (w - ln.wd) / 2, reveal = ln.wd * f;
              ctx.save(); ctx.beginPath(); ctx.rect(x0 - 8, ln.y - cur.lay.size, reveal + 8 + (f >= 1 ? 12 : 0), cur.lay.size * 1.5); ctx.clip();
              ctx.shadowColor = 'rgba(90,255,185,0.95)'; ctx.shadowBlur = 16; ctx.fillStyle = 'rgba(160,255,215,0.55)'; ctx.fillText(ln.ln, x0, ln.y);
              ctx.shadowBlur = 5; ctx.fillStyle = '#f1fff8'; ctx.fillText(ln.ln, x0, ln.y);
              ctx.restore();
              if (f < 1) {
                const hx = x0 + reveal, hy = ln.y - cur.lay.size * 0.3;
                ctx.save(); ctx.globalCompositeOperation = 'lighter';
                const hgl = ctx.createRadialGradient(hx, hy, 0, hx, hy, 22);
                hgl.addColorStop(0, 'rgba(255,255,255,0.95)'); hgl.addColorStop(0.3, 'rgba(120,255,200,0.5)'); hgl.addColorStop(1, 'rgba(60,255,160,0)');
                ctx.fillStyle = hgl; ctx.fillRect(hx - 22, hy - 22, 44, 44); ctx.restore();
                if (Math.random() < 0.6) sparks.push({ x: hx, y: hy + (Math.random() - 0.2) * 10, vx: (Math.random() - 0.5) * 20, vy: 10 + Math.random() * 24, l: 0.9 });
              }
            });
            ctx.restore();
          }
        }
        sparks = sparks.filter((s) => s.l > 0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        sparks.forEach((s) => { s.l -= dt * 1.1; s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillStyle = `rgba(170,255,220,${Math.max(0, s.l) * 0.8})`; ctx.beginPath(); ctx.arc(s.x, s.y, 1.2, 0, 7); ctx.fill(); });
        ctx.restore();

        const done = fnd.length >= n;
        const writing = cur && (t - cur.at) < 0.9 + cur.dur + 9.5;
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
        cur = { idx, at: performance.now() / 1000, x, y, lay, dur: Math.max(2.2, lay.total * 0.07) };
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
