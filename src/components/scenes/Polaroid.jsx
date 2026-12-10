import { useRef } from 'react';
import { useNotes, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

const INK = "'Caveat', 'Dancing Script', cursive";
const SCRIPT = "'Dancing Script', 'Brush Script MT', cursive";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (v) => 1 - (1 - clamp(v)) ** 3;
const DEV = 11; // seconds for the picture to come up

// cover-crop an image to a square canvas
function square(img, size) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const g = c.getContext('2d');
  const s = Math.min(img.width, img.height);
  g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
  return c;
}
function blurred(src, tiny, size) {
  const a = document.createElement('canvas'); a.width = tiny; a.height = tiny;
  a.getContext('2d').drawImage(src, 0, 0, tiny, tiny);
  const b = document.createElement('canvas'); b.width = size; b.height = size;
  const g = b.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(a, 0, 0, size, size);
  return b;
}

function backdrop(w, h) {
  const r = rng(9);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#2a1a10'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) {
    g.strokeStyle = `rgba(${r() > 0.5 ? '12,6,3' : '96,62,36'},${0.05 + r() * 0.1})`; g.lineWidth = 0.6 + r() * 1.8;
    const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 20, w * 0.7, y + (r() - 0.5) * 20, w, y + (r() - 0.5) * 14); g.stroke();
  }
  const lamp = g.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
  lamp.addColorStop(0, 'rgba(255,196,120,0.38)'); lamp.addColorStop(0.5, 'rgba(255,170,90,0.1)'); lamp.addColorStop(1, 'rgba(0,0,0,0.78)');
  g.fillStyle = lamp; g.fillRect(0, 0, w, h);
  return c;
}

export function Polaroid({ text, sign, image, images }) {
  const notes = useNotes(text);
  const pics = (Array.isArray(images) ? images : []).map((u, i) => ({ u, i })).filter((p) => p.u);
  if (!pics.length && image) pics.push({ u: image, i: 0 });
  const count = Math.max(1, Math.min(4, pics.length || notes.length));
  const key = pics.map((p) => p.u).join('|');
  const notesRef = useRef(notes); notesRef.current = notes;
  const signRef = useRef(sign); signRef.current = sign;

  const ref = useCanvasScene(({ ctx, w, h, dpr }) => {
    try { document.fonts?.load(`600 28px ${INK}`); } catch { /* optional */ }
    const bg = backdrop(w, h);
    const pw = Math.min(w * 0.8, 330), ph = pw * 1.2, m = pw * 0.07, win = pw - m * 2;
    const cardCx = w / 2, cardCy = h * 0.47;
    const SQ = Math.round(win * dpr);
    const grain = document.createElement('canvas'); grain.width = 128; grain.height = 128;
    { const g = grain.getContext('2d'); const r = rng(3); const id = g.createImageData(128, 128); for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 26; } g.putImageData(id, 0, 0); }

    const slots = Array.from({ length: count }, (_, i) => ({ i, ready: !pics[i], sharp: null, b1: null, b2: null, failed: false }));
    pics.slice(0, count).forEach((p, i) => {
      const im = new Image();
      im.onload = () => { const sq = square(im, SQ); slots[i].sharp = sq; slots[i].b1 = blurred(sq, 10, SQ); slots[i].b2 = blurred(sq, 26, SQ); slots[i].ready = true; };
      im.onerror = () => { slots[i].failed = true; slots[i].ready = true; };
      im.src = p.u;
    });

    const pile = [];
    let cur = 0, t0 = null, flashAt = null, leaving = null, finished = false;

    const caption = (i) => (notesRef.current[i] || '').trim();

    // draws one card at its own origin (top-left), p = develop progress, cp = caption progress
    const drawCard = (g, slot, p, cp, capText) => {
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
      const paper = g.createLinearGradient(0, 0, pw, ph);
      paper.addColorStop(0, '#fbf7ee'); paper.addColorStop(1, '#ede5d3');
      g.fillStyle = paper; g.beginPath(); g.roundRect(0, 0, pw, ph, 5); g.fill();
      g.restore();
      g.save(); g.globalAlpha = 0.5; g.fillStyle = g.createPattern(grain, 'repeat'); g.beginPath(); g.roundRect(0, 0, pw, ph, 5); g.fill(); g.restore();
      // photo window
      g.save(); g.beginPath(); g.rect(m, m, win, win); g.clip();
      g.fillStyle = '#1a1a1a'; g.fillRect(m, m, win, win);
      if (slot.sharp) {
        const a1 = 1 - sstep(0.28, 0.6, p), a2 = sstep(0.18, 0.5, p) * (1 - sstep(0.5, 0.92, p)), a3 = sstep(0.42, 1, p);
        g.drawImage(slot.b1, m, m, win, win);
        g.globalAlpha = 1 - a1 * 0; g.drawImage(slot.b2, m, m, win, win);
        g.globalAlpha = a3; g.drawImage(slot.sharp, m, m, win, win);
        g.globalAlpha = 1; void a2;
      } else {
        const pg = g.createLinearGradient(m, m, m + win, m + win);
        pg.addColorStop(0, '#d89aa8'); pg.addColorStop(1, '#8a5a74'); g.fillStyle = pg; g.fillRect(m, m, win, win);
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = `500 ${win * 0.09}px ${SCRIPT}`; g.textAlign = 'center'; g.fillText(slot.failed ? 'photo not found' : 'add a photo in admin', m + win / 2, m + win / 2); g.textAlign = 'left';
      }
      // chemistry: milky blue-grey haze lifting, colour and contrast blooming
      const haze = 1 - sstep(0, 0.88, p);
      g.fillStyle = `rgba(198,212,210,${haze * 0.96})`; g.fillRect(m, m, win, win);
      g.fillStyle = `rgba(70,110,130,${(1 - sstep(0.15, 0.85, p)) * 0.28 * (1 - haze * 0.6)})`; g.fillRect(m, m, win, win);
      const vg = g.createRadialGradient(m + win / 2, m + win / 2, win * 0.35, m + win / 2, m + win / 2, win * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,0,0.32)'); g.fillStyle = vg; g.fillRect(m, m, win, win);
      g.globalAlpha = 0.55; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(m, m, win, win); g.globalAlpha = 1;
      const gl = g.createLinearGradient(m, m, m + win * 0.8, m + win * 0.8);
      gl.addColorStop(0, 'rgba(255,255,255,0.14)'); gl.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(m, m, win, win);
      g.restore();
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1; g.strokeRect(m, m, win, win);
      // handwriting, blue-black ballpoint
      if (capText && cp > 0) {
        const area = ph - m - win - m * 0.2;
        let size = 30, lines = [];
        for (; size >= 15; size -= 2) {
          g.font = `600 ${size}px ${INK}`;
          const words = capText.split(/\s+/); lines = []; let c = '';
          words.forEach((wd) => { const t2 = c ? `${c} ${wd}` : wd; if (g.measureText(t2).width > pw - m * 2.4 && c) { lines.push(c); c = wd; } else c = t2; });
          if (c) lines.push(c);
          if (lines.length * size * 1.05 <= area - 4) break;
        }
        g.font = `600 ${size}px ${INK}`; g.fillStyle = '#24304f'; g.textAlign = 'left';
        const total = lines.reduce((a, l) => a + l.length, 0);
        let done = 0; const y0 = m + win + (ph - m - win) / 2 - ((lines.length - 1) * size * 1.05) / 2 + size * 0.3;
        lines.forEach((ln, k) => {
          const w0 = g.measureText(ln).width, x0 = (pw - w0) / 2;
          for (let q = 0; q < ln.length; q++, done++) {
            const a = clamp(cp * total - done);
            if (a <= 0) break;
            g.globalAlpha = Math.min(1, a * 1.4);
            g.fillText(ln[q], x0 + g.measureText(ln.slice(0, q)).width, y0 + k * size * 1.05 + (1 - a) * 1.5);
          }
        });
        g.globalAlpha = 1;
      }
    };

    const startNext = (t) => { t0 = t; flashAt = t; };

    return {
      frame(t, dt) {
        ctx.drawImage(bg, 0, 0, w, h);
        const slot = slots[cur];
        if (t0 === null && slot.ready) startNext(t);
        // photos already taken, scattered on the table
        pile.forEach((q) => {
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.scale(0.9, 0.9);
          ctx.drawImage(q.cv, -q.cw / 2, -q.ch / 2, q.cw, q.ch); ctx.restore();
        });
        if (t0 !== null) {
          const el = t - t0;
          const slide = ease(el / 1.3);
          const p = clamp((el - 1.1) / DEV), pe = p * p * (3 - 2 * p);
          const cp = clamp((el - 1.1 - DEV * 0.92) / Math.max(2.2, caption(cur).length * 0.07));
          let x = cardCx, y = cardCy + (1 - slide) * h * 0.7, rot = -0.045 + (1 - slide) * 0.12 + Math.sin(t * 0.5) * 0.004, alpha = 1;
          if (leaving) {
            const u = ease((t - leaving.t) / 0.9);
            x += u * w * 0.1 * leaving.dir; y += u * 40; rot += u * 0.08 * leaving.dir;
            if (u >= 1) { pile.push({ cv: leaving.cv, cw: pw + 60, ch: ph + 60, x: w * (0.5 + leaving.dir * 0.08) + (pile.length % 2 ? 8 : -8), y: h * 0.5 + 40 + pile.length * 6, rot: rot - 0.04 * leaving.dir }); leaving = null; cur += 1; t0 = null; slots[cur].ready && startNext(t); return; }
            alpha = 1 - u * 0.05;
          }
          ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.translate(-pw / 2, -ph / 2); ctx.globalAlpha = alpha;
          drawCard(ctx, slot, pe, cp, caption(cur));
          ctx.restore();
          const doneAll = cp >= 1 && cur >= count - 1;
          if (doneAll && !finished) finished = t;
          if (doneAll) {
            ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 ${Math.min(30, w * 0.075)}px ${SCRIPT}`; ctx.fillStyle = `rgba(255,232,205,${clamp((t - finished) / 1.6)})`; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8;
            if (signRef.current) ctx.fillText(`— ${signRef.current}`, w / 2, cardCy + ph / 2 + 54);
            ctx.restore();
          } else if (cp >= 1 && cur < count - 1 && !leaving) {
            ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 22px ${SCRIPT}`; ctx.fillStyle = `rgba(255,232,205,${0.45 + 0.3 * Math.sin(t * 2)})`; ctx.fillText('tap for the next one', w / 2, h - 36); ctx.restore();
          } else if (el < 1.1) {
            // quiet
          } else if (p < 1) {
            ctx.save(); ctx.textAlign = 'center'; ctx.font = `500 20px ${SCRIPT}`; ctx.fillStyle = 'rgba(255,232,205,0.45)'; ctx.fillText('give it a moment…', w / 2, h - 36); ctx.restore();
          }
        }
        // camera flash
        if (flashAt !== null) {
          const f = 1 - clamp((t - flashAt) / 0.7);
          if (f > 0) { ctx.fillStyle = `rgba(255,252,240,${f * f * 0.75})`; ctx.fillRect(0, 0, w, h); }
        }
        void dt;
      },
      down() {
        if (t0 === null || leaving) return;
        const t = performance.now() / 1000;
        if (t - t0 < 1.1 + DEV * 0.92 + 1 || cur >= count - 1) return;
        // snapshot the finished card for the pile
        const cv = document.createElement('canvas'); const pad = 30;
        cv.width = (pw + pad * 2) * dpr; cv.height = (ph + pad * 2) * dpr;
        const g = cv.getContext('2d'); g.scale(dpr, dpr); g.translate(pad, pad);
        drawCard(g, slots[cur], 1, 1, caption(cur));
        leaving = { t, dir: cur % 2 ? -1 : 1, cv };
      },
    };
  }, [key, count]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#2a1a10' }}><canvas ref={ref} className="rl-canvas" aria-label="A polaroid developing" /></div>
    </div>
  );
}
