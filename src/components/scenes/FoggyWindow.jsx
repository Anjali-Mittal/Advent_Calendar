import { useRef, useState } from 'react';
import { useNotes, Hint, Finale, rng } from './common';
import { useCanvasScene } from './useCanvasScene';

function paintScene(ctx, w, h, sharp, msg, t = 0) {
  const r = rng(41);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0d1230'); sky.addColorStop(0.6, '#2a2150'); sky.addColorStop(1, '#6a3a56');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // skyline
  for (let layer = 0; layer < 2; layer++) {
    let x = -10;
    while (x < w) {
      const bw = 26 + r() * 40, bh = h * (0.22 + r() * (layer ? 0.18 : 0.3));
      ctx.fillStyle = layer ? '#171a3a' : '#0c0f26';
      ctx.fillRect(x, h * 0.78 - bh, bw, bh + h * 0.3);
      for (let yy = h * 0.78 - bh + 8; yy < h * 0.76; yy += 11) for (let xx = x + 5; xx < x + bw - 6; xx += 9) {
        if (r() > 0.62) { ctx.fillStyle = r() > 0.5 ? 'rgba(255,214,140,0.9)' : 'rgba(255,240,200,0.8)'; ctx.fillRect(xx, yy, 4, 5); }
      }
      x += bw + 2;
    }
  }
  // street lamps and bokeh lights
  for (let i = 0; i < 14; i++) {
    const x = r() * w, y = h * (0.6 + r() * 0.3), rr = sharp ? 3 + r() * 3 : 9 + r() * 12;
    const c = ['255,200,120', '255,120,100', '140,200,255', '255,240,200'][Math.floor(r() * 4)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr * 3);
    g.addColorStop(0, `rgba(${c},0.95)`); g.addColorStop(0.3, `rgba(${c},0.35)`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - rr * 3, y - rr * 3, rr * 6, rr * 6);
  }
  // wet road reflections
  ctx.fillStyle = 'rgba(255,200,120,0.08)'; ctx.fillRect(0, h * 0.86, w, h * 0.14);
  if (sharp) {
    ctx.strokeStyle = 'rgba(200,220,255,0.35)'; ctx.lineWidth = 1;
    const rr = rng(7);
    for (let i = 0; i < 60; i++) { const x = rr() * w, y = rr() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 16); ctx.stroke(); }
    // handwritten message
    ctx.fillStyle = '#fff6e6'; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const size = Math.max(20, Math.min(34, w * 0.1));
    ctx.font = `500 ${size}px Caveat, 'Segoe Script', cursive`;
    const words = (msg || '').split(/\s+/); const lines = []; let cur = '';
    words.forEach((wd) => { const tryL = cur ? `${cur} ${wd}` : wd; if (ctx.measureText(tryL).width > w * 0.78 && cur) { lines.push(cur); cur = wd; } else cur = tryL; });
    if (cur) lines.push(cur);
    lines.forEach((ln, k) => ctx.fillText(ln, w / 2, h * 0.38 + (k - (lines.length - 1) / 2) * size * 1.2));
    ctx.shadowBlur = 0;
  }
}

export function FoggyWindow({ text, sign }) {
  const notes = useNotes(text, 1);
  const [clear, setClear] = useState(false);
  const msg = notes[0] || '…';
  const sharpRef = useRef(null);
  const fogRef = useRef(null);

  // sharp scene (bottom)
  const bottomRef = useCanvasScene(({ ctx, w, h }) => {
    paintScene(ctx, w, h, true, msg);
    return { frame() {} };
  }, [msg]);

  // fog (top): blurred scene + condensation, erase by wiping
  const topRef = useCanvasScene(({ ctx, w, h, canvas }) => {
    const r = rng(55);
    const small = document.createElement('canvas');
    small.width = Math.ceil(w / 9); small.height = Math.ceil(h / 9);
    const sctx = small.getContext('2d');
    sctx.scale(1 / 9, 1 / 9); paintScene(sctx, w, h, false, '');
    sctx.setTransform(1, 0, 0, 1, 0, 0);

    const base = document.createElement('canvas');
    base.width = canvas.width; base.height = canvas.height;
    const b = base.getContext('2d');
    const dpr = canvas.width / w;
    b.scale(dpr, dpr);
    b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high';
    // stepwise upscale gives a smooth blur (no blocky pixels)
    let cur = small;
    while (cur.width * 2 < w) {
      const nx = document.createElement('canvas'); nx.width = Math.min(w, cur.width * 2); nx.height = Math.min(h, cur.height * 2);
      const nc = nx.getContext('2d'); nc.imageSmoothingQuality = 'high'; nc.drawImage(cur, 0, 0, nx.width, nx.height); cur = nx;
    }
    b.drawImage(cur, 0, 0, w, h);
    b.save(); b.globalAlpha = 0.5; b.filter = 'blur(6px)'; b.drawImage(cur, 0, 0, w, h); b.restore();
    b.fillStyle = 'rgba(225,235,240,0.62)'; b.fillRect(0, 0, w, h);
    // fine condensation droplets
    for (let i = 0; i < 1400; i++) {
      const x = r() * w, y = r() * h, rr = 0.5 + r() * 1.4;
      b.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.25})`; b.beginPath(); b.arc(x, y, rr, 0, 7); b.fill();
      b.fillStyle = 'rgba(40,60,90,0.12)'; b.beginPath(); b.arc(x + 0.6, y + 0.8, rr * 0.8, 0, 7); b.fill();
    }
    // larger beads
    for (let i = 0; i < 40; i++) {
      const x = r() * w, y = r() * h, rr = 2 + r() * 3;
      const g = b.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 0, x, y, rr);
      g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(180,200,220,0.25)');
      b.fillStyle = g; b.beginPath(); b.arc(x, y, rr, 0, 7); b.fill();
    }
    const fogTex = document.createElement('canvas');
    fogTex.width = base.width; fogTex.height = base.height; fogTex.getContext('2d').drawImage(base, 0, 0);
    let refog = 0, age = 0;
    const drops = Array.from({ length: 8 }, (_, i) => ({ x: w * (0.08 + i * 0.12 + r() * 0.05), y: -10 - i * 70 - r() * 80, v: 20 + r() * 20, r: 2.4 + r() * 2.2, hold: 0, phase: r() * 6 }));
    let drawing = false, lx = 0, ly = 0, wiped = 0, done = false;

    const erase = (x, y) => {
      b.save(); b.globalCompositeOperation = 'destination-out';
      const g = b.createRadialGradient(x, y, 4, x, y, 26);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      b.fillStyle = g; b.beginPath(); b.arc(x, y, 26, 0, 7); b.fill(); b.restore();
      // beads along the wiped edge
      for (let k = 0; k < 2; k++) {
        const a = r() * 6.283, d = 26 + r() * 4, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, rr = 1.2 + r() * 1.8;
        b.fillStyle = 'rgba(255,255,255,0.7)'; b.beginPath(); b.arc(px, py, rr, 0, 7); b.fill();
      }
      wiped += 1;
      if (!done && wiped > 420) { done = true; setClear(true); }
    };

    return {
      frame(t, dt) {
        age += dt; refog += dt;
        if (refog > 0.12) { refog = 0; b.save(); b.globalAlpha = 0.012; b.drawImage(fogTex, 0, 0, w, h); b.restore(); }
        ctx.clearRect(0, 0, w, h);
        ctx.globalAlpha = Math.min(1, age / 1.8);
        ctx.drawImage(base, 0, 0, w, h);
        ctx.globalAlpha = 1;
        drops.forEach((d) => {
          if (d.hold > 0) d.hold -= dt;
          else {
            d.y += d.v * dt * (0.5 + 0.9 * Math.abs(Math.sin(t * 0.7 + d.phase)));
            if (Math.random() < dt * 0.6) d.hold = 0.3 + Math.random() * 0.8;
          }
          if (d.y > h + 10) { d.y = -10; d.x = r() * w; d.v = 20 + r() * 20; }
          if (d.y > 0) {
            const wob = Math.sin(d.y * 0.05 + d.phase) * 0.6;
            b.save(); b.globalCompositeOperation = 'destination-out'; b.fillStyle = 'rgba(0,0,0,0.6)';
            b.beginPath(); b.ellipse(d.x + wob, d.y - 4, 1.6 + d.r * 0.25, 6, 0, 0, 7); b.fill(); b.restore();
            const g = ctx.createRadialGradient(d.x + wob - d.r * 0.3, d.y - d.r * 0.4, 0, d.x + wob, d.y, d.r * 1.4);
            g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.6, 'rgba(190,210,235,0.45)'); g.addColorStop(1, 'rgba(120,150,190,0.2)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(d.x + wob, d.y, d.r * 0.85, d.r * 1.3, 0, 0, 7); ctx.fill();
          }
        });
      },
      down(x, y) { drawing = true; lx = x; ly = y; erase(x, y); },
      move(x, y) {
        if (!drawing) return;
        const d = Math.hypot(x - lx, y - ly); const steps = Math.max(1, Math.ceil(d / 6));
        for (let s = 1; s <= steps; s++) erase(lx + ((x - lx) * s) / steps, ly + ((y - ly) * s) / steps);
        lx = x; ly = y;
      },
      up() { drawing = false; },
    };
  }, [msg]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ aspectRatio: '1/1.1', background: '#0d1230' }}>
        <canvas ref={bottomRef} className="rl-canvas" style={{ pointerEvents: 'none' }} aria-hidden="true" />
        <canvas ref={topRef} className={`rl-canvas fw-top ${clear ? 'is-clear' : ''}`} style={{ touchAction: 'none', cursor: 'grab' }} aria-label="Fogged window, wipe it with your finger" />
        <div className="fw-sill" />
      </div>
      {clear ? <Finale show sign={sign}>some things only show up when you wipe the fog ♥</Finale> : <Hint>wipe the glass with your finger</Hint>}
    </div>
  );
}
