import { useEffect, useRef } from 'react';
import { soundEngine } from '../../lib/sound';
import { rng } from './common';
import { useCanvasScene } from './useCanvasScene';

export const DEFAULT_LOOK = {
  his: { skin: '#d8a27a', hair: '#26262c', coat: '#efe6d3', pants: '#3a5d8c', glasses: '#14141a', crest: '#1d2646' },
  her: { skin: '#c98f66', hair: '#1c1310', dress: '#d9789b', sash: '#d4aa62', glasses: '#f1e6e6', bindi: '#2a1410', shawlA: '#8c4a38', shawlB: '#2f6b6a', shawlC: '#b5457c', long: false },
};

// ---- soft music-box waltz (original, 3/4) ----
const N = { G2: 98, D2: 73.42, B3: 246.94, D4: 293.66, 'F#4': 369.99, A3: 220, 'C#4': 277.18, 'F#5': 739.99, A5: 880, G5: 783.99, 'C#5': 554.37, B4: 493.88, D5: 587.33, E5: 659.25, A4: 440, 'F#3': 185 };
const BAR_A = [['G2', 0], [['B3', 'D4', 'F#4'], 1], [['B3', 'D4', 'F#4'], 2]];
const BAR_B = [['D2', 0], [['A3', 'C#4', 'F#4'], 1], [['A3', 'C#4', 'F#4'], 2]];
const MELODY = [null, null, ['F#5', 0], ['A5', 0], ['G5', 1], ['F#5', 2], ['C#5', 0], ['B4', 2], ['C#5', 0], ['D5', 1], ['E5', 2], ['D5', 0], ['A4', 0], ['B4', 1]];
function pluck(ctx, f, vol = 0.07, when = 0) {
  const t = ctx.currentTime + when;
  [[1, vol, 1.8], [2, vol * 0.4, 1.0], [3.01, vol * 0.18, 0.5]].forEach(([m, pk, dec]) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f * m;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dec + 0.05);
  });
}

function useWaltz() {
  const timer = useRef(null);
  useEffect(() => {
    const ctx = soundEngine.ensureCtx?.();
    if (!ctx) return undefined;
    soundEngine.duck?.(true);
    const beat = 0.78;
    let bar = 0;
    const play = () => {
      if (ctx.state === 'suspended') ctx.resume?.();
      const lh = bar % 2 === 0 ? BAR_A : BAR_B;
      lh.forEach(([n, b]) => (Array.isArray(n) ? n.forEach((x) => pluck(ctx, N[x], 0.03, b * beat)) : pluck(ctx, N[n], 0.06, b * beat)));
      const mel = MELODY[bar % MELODY.length];
      if (mel) pluck(ctx, N[mel[0]], 0.07, mel[1] * beat);
      if (bar % MELODY.length >= 3 && MELODY[bar % MELODY.length]) { /* single melody note per bar keeps it very soft */ }
      bar += 1;
    };
    play();
    timer.current = setInterval(play, beat * 3 * 1000);
    const wake = () => ctx.state === 'suspended' && ctx.resume?.();
    window.addEventListener('pointerdown', wake);
    return () => { clearInterval(timer.current); window.removeEventListener('pointerdown', wake); soundEngine.duck?.(false); };
  }, []);
}

export function SnowGlobe({ title, config }) {
  useWaltz();
  const look = {
    his: { ...DEFAULT_LOOK.his, ...(config?.his || {}) },
    her: { ...DEFAULT_LOOK.her, ...(config?.her || {}) },
  };
  const lookKey = JSON.stringify(look);

  const ref = useCanvasScene(({ ctx, w, h }) => {
    const r = rng(23);
    const R = Math.min(w * 0.44, h * 0.3);
    const cx = w / 2, cy = h * 0.45;
    const flakes = Array.from({ length: 190 }, () => {
      const a = r() * 6.283, d = Math.sqrt(r()) * R * 0.96;
      return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, z: 0.3 + r() * 0.9, vx: 0, vy: 0, ph: r() * 6 };
    });
    const bokeh = Array.from({ length: 14 }, () => ({ x: r() * w, y: r() * h * 0.7, r: 14 + r() * 40, a: 0.03 + r() * 0.06, p: r() * 6, c: r() > 0.5 ? '255,190,130' : '150,170,255' }));
    const trees = Array.from({ length: 9 }, (_, i) => ({ x: cx + (i / 8 - 0.5) * R * 1.7 + (r() - 0.5) * 20, s: 0.5 + r() * 0.7 }));
    let energy = 0, lastX = null, lastY = null;
    let drag = false;

    const shake = (amt, px, py) => { energy = Math.min(1, energy + amt); flakes.forEach((f) => { f.vx += (r() - 0.5) * 120 * amt; f.vy -= (80 + r() * 160) * amt; }); };

    const person = (g, k) => g; // placeholder to keep lints quiet

    const drawCouple = (t) => {
      const s = R * 0.0125; // 100 units ≈ 1.25 R
      const turn = t * 0.8;
      const sx = 0.82 + 0.18 * Math.cos(turn);
      const bob = Math.sin(t * 1.6) * 0.5;
      ctx.save();
      ctx.translate(cx, cy + R * 0.69);
      // soft contact shadow
      ctx.fillStyle = 'rgba(40,60,100,0.28)'; ctx.beginPath(); ctx.ellipse(2 * s, 0.5 * s, 26 * s, 4.2 * s, 0, 0, 7); ctx.fill();
      ctx.scale(s * sx, s);
      ctx.translate(0, bob * 0.3);
      const sway = Math.sin(turn);
      const { his, her } = look;

      // -- his legs (jeans)
      ctx.fillStyle = his.pants;
      ctx.beginPath(); ctx.roundRect(-9, -40, 7.5, 38, 3); ctx.fill();
      ctx.beginPath(); ctx.roundRect(2, -40, 7.5, 38, 3); ctx.fill();
      ctx.fillStyle = '#0c0f18';
      ctx.beginPath(); ctx.ellipse(-5.5, -1.5, 6.5, 3, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6, -1.5, 6.5, 3, 0, 0, 7); ctx.fill();

      // -- her long hair, streaming behind them
      ctx.fillStyle = her.hair;
      ctx.beginPath();
      if (her.long) {
        ctx.moveTo(-24, -86);
        ctx.bezierCurveTo(-42 - sway * 5, -78, -46 - sway * 8, -56, -38 - sway * 10, -42 + sway * 2);
        ctx.bezierCurveTo(-30 - sway * 6, -56, -26, -68, -16, -76);
      } else {
        // shoulder-length, wavy, swept back by the motion
        ctx.moveTo(-22, -92);
        ctx.bezierCurveTo(-36 - sway * 3, -90, -40 - sway * 4, -76, -38 - sway * 5, -70);
        ctx.bezierCurveTo(-42 - sway * 4, -66, -34 - sway * 5, -62, -33 - sway * 5, -60 + sway);
        ctx.bezierCurveTo(-27, -64, -24, -70, -16, -76);
      }
      ctx.closePath(); ctx.fill();

      // -- his coat (turned slightly toward her)
      const cg = ctx.createLinearGradient(-14, -80, 14, -34);
      cg.addColorStop(0, shade(his.coat, 12)); cg.addColorStop(1, shade(his.coat, -18));
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.moveTo(-14, -78); ctx.quadraticCurveTo(0, -84, 14, -78); ctx.lineTo(15, -48); ctx.quadraticCurveTo(14, -34, 15, -30); ctx.lineTo(-15, -30); ctx.quadraticCurveTo(-14, -34, -15, -48); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shade(his.coat, -34); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-3, -78); ctx.lineTo(-3, -32); ctx.stroke();

      // -- his head, bent toward her, scarf
      ctx.strokeStyle = shade(his.coat, -12); ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-8, -83.5); ctx.quadraticCurveTo(1, -80, 9, -83.5); ctx.stroke();
      ctx.save(); ctx.translate(-2, -91); ctx.rotate(-0.22);
      ctx.fillStyle = his.skin; ctx.beginPath(); ctx.arc(0, 0, 8.6, 0, 7); ctx.fill();
      // light stubble
      ctx.fillStyle = 'rgba(40,30,28,0.16)'; ctx.beginPath(); ctx.ellipse(-0.6, 5.2, 6.2, 3.6, 0, 0, Math.PI); ctx.fill();
      // thick tousled wavy hair, swept forward
      ctx.fillStyle = his.hair;
      ctx.beginPath(); ctx.moveTo(-10, 3);
      ctx.bezierCurveTo(-15, -3, -14.5, -10, -9, -13);
      ctx.bezierCurveTo(-8, -17, -2, -16, -0.5, -14.4);
      ctx.bezierCurveTo(1, -17.4, 7, -16.6, 8, -13.6);
      ctx.bezierCurveTo(13.6, -12, 15, -5, 11.4, 1.4);
      ctx.bezierCurveTo(9.6, -2.4, 6, -5.6, 2, -6.4);
      ctx.bezierCurveTo(-2, -4.6, -4, -6, -6.6, -4.4);
      ctx.bezierCurveTo(-8, -3.4, -9.4, -1, -10, 3); ctx.fill();
      ctx.strokeStyle = shade(his.hair, 30); ctx.lineWidth = 0.6;
      [[-6, -12, -2, -8], [0, -14, 3, -9], [5, -12, 7, -7]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 - 1, (b + d) / 2, c, d); ctx.stroke(); });
      // eyes behind round black glasses
      ctx.fillStyle = '#3a2a24'; ctx.beginPath(); ctx.arc(-4, 1.8, 0.9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(2.6, 1.8, 0.9, 0, 7); ctx.fill();
      ctx.strokeStyle = his.glasses; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-4, 1.8, 3.1, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(2.6, 1.8, 3.1, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.9, 1.6); ctx.lineTo(-0.5, 1.6); ctx.stroke();
      ctx.strokeStyle = '#a06a58'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(-0.6, 5, 2.2, 0.2, 2.9); ctx.stroke();
      ctx.restore();

      // -- her gown, lying across his arms: skirt drapes below, hem flowing
      const hem = (a) => Math.sin(t * 2.2 + a) * 2.2;
      const dg = ctx.createLinearGradient(-20, -80, 36, -28);
      dg.addColorStop(0, shade(her.dress, 8)); dg.addColorStop(1, shade(her.dress, -30));
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.moveTo(-26, -78);
      ctx.bezierCurveTo(-18, -86, -6, -78, 2, -72);                       // shoulder to waist (upper edge)
      ctx.bezierCurveTo(14, -70, 28, -64, 40 + sway * 3, -56);            // legs line, feet up
      ctx.bezierCurveTo(38 + sway * 4, -42, 32 + sway * 5, -32 + hem(0), 22 + sway * 4, -26 + hem(1)); // hem outer
      ctx.bezierCurveTo(12, -22 + hem(2), 2, -26 + hem(3), -6, -30 + hem(4));
      ctx.bezierCurveTo(-12, -40, -14, -50, -16, -60);                    // under her back
      ctx.bezierCurveTo(-24, -64, -30, -72, -26, -78);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shade(her.dress, -40) + '88'; ctx.lineWidth = 0.9;
      [[4, -66, 2, -28], [14, -64, 16, -26], [24, -62, 28 + sway * 3, -32], [-6, -66, -8, -32]].forEach(([x0, y0, x1, y1]) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 2, (y0 + y1) / 2, x1, y1 + hem(x0)); ctx.stroke(); });
      // waist sash
      ctx.strokeStyle = her.sash; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-3, -74); ctx.quadraticCurveTo(-1, -66, -10, -60); ctx.stroke();
      // paisley shawl draped over her shoulder
      const shg = ctx.createLinearGradient(-26, -82, 6, -58);
      shg.addColorStop(0, her.shawlA); shg.addColorStop(0.5, her.shawlB); shg.addColorStop(1, her.shawlC);
      ctx.fillStyle = shg;
      ctx.beginPath(); ctx.moveTo(-27, -80); ctx.bezierCurveTo(-18, -88, -8, -80, -2, -74); ctx.lineTo(4, -60 + sway); ctx.bezierCurveTo(-4, -64, -14, -62, -18, -68); ctx.bezierCurveTo(-24, -70, -28, -74, -27, -80); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,140,0.7)'; [[-20, -76], [-12, -72], [-4, -68], [-16, -66]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 0.8, 0, 7); ctx.fill(); });
      // her shoes at the far end
      ctx.fillStyle = '#7a3a38'; ctx.beginPath(); ctx.ellipse(41 + sway * 3, -55, 3.6, 2.2, -0.9, 0, 7); ctx.fill();

      // -- her head, resting near his shoulder, face turned up to him
      ctx.save(); ctx.translate(-23, -86); ctx.rotate(-0.5 + sway * 0.05);
      ctx.fillStyle = her.skin; ctx.beginPath(); ctx.arc(0, 0, 7.4, 0, 7); ctx.fill();
      ctx.fillStyle = her.hair; ctx.beginPath(); ctx.moveTo(-8.4, 3); ctx.bezierCurveTo(-11, -8, -7, -13, 0, -12.5); ctx.bezierCurveTo(8, -13, 11.4, -6, 8.6, 3); ctx.bezierCurveTo(7, -4, 2, -7, -1, -6.4); ctx.bezierCurveTo(-4, -6, -7, -3, -8.4, 3); ctx.fill();
      ctx.fillStyle = her.bindi; ctx.beginPath(); ctx.arc(0.2, -4.6, 0.9, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a2a24'; ctx.beginPath(); ctx.arc(-2.6, 0.8, 0.8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(2.8, 0.8, 0.8, 0, 7); ctx.fill();
      ctx.strokeStyle = her.glasses; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.roundRect(-5.6, -1.6, 5.2, 4.6, 1.2); ctx.stroke(); ctx.beginPath(); ctx.roundRect(0.4, -1.6, 5.2, 4.6, 1.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.4, -0.2); ctx.lineTo(0.4, -0.2); ctx.stroke();
      ctx.strokeStyle = '#b57a68'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0.1, 2.8, 2, 0.2, 2.9); ctx.stroke();
      ctx.fillStyle = 'rgba(240,140,140,0.35)'; ctx.beginPath(); ctx.arc(-4.6, 3, 1.8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(5, 3, 1.8, 0, 7); ctx.fill();
      ctx.restore();

      // -- her arm around his neck
      ctx.lineCap = 'round';
      ctx.strokeStyle = her.dress; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(-16, -77); ctx.quadraticCurveTo(-8, -88, 0, -82); ctx.stroke();
      ctx.strokeStyle = her.skin; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3, -83.6); ctx.lineTo(3, -80.6); ctx.stroke();

      // -- his arms: one under her back, one under her knees (sleeve in front of the skirt)
      ctx.strokeStyle = shade(his.coat, -4); ctx.lineWidth = 6.4;
      ctx.beginPath(); ctx.moveTo(-13, -75); ctx.quadraticCurveTo(-22, -64, -12, -56); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -77); ctx.quadraticCurveTo(26, -64, 16, -50); ctx.stroke();
      ctx.fillStyle = his.skin; ctx.beginPath(); ctx.arc(-11, -55, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(14.5, -48.5, 3, 0, 7); ctx.fill();
      // snow piled around the shoes so they are planted, not floating
      const mg = ctx.createLinearGradient(0, -2, 0, 4);
      mg.addColorStop(0, '#f4f8ff'); mg.addColorStop(1, '#cfdbee');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(-0.5, 1.2, 17, 3.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffffcc'; ctx.beginPath(); ctx.ellipse(-8, 0.2, 5, 1.6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, 0.4, 5, 1.6, 0, 0, 7); ctx.fill();
      ctx.restore();
    };

    function shade(hex, amt) {
      const n = parseInt(hex.slice(1), 16);
      const c = (v) => Math.max(0, Math.min(255, v + amt));
      return `#${[c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    }

    return {
      frame(t, dt) {
        // room
        const bg = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, h * 0.9);
        bg.addColorStop(0, '#2a3a4a'); bg.addColorStop(0.6, '#121a26'); bg.addColorStop(1, '#06080f');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        bokeh.forEach((b) => { const a = b.a * (0.7 + 0.3 * Math.sin(t * 0.6 + b.p)); const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); g.addColorStop(0, `rgba(${b.c},${a})`); g.addColorStop(1, `rgba(${b.c},0)`); ctx.fillStyle = g; ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); });

        // table + base
        const baseTop = cy + R * 0.9, baseH = R * 0.32;
        const tg = ctx.createLinearGradient(0, baseTop + baseH * 0.7, 0, h);
        tg.addColorStop(0, '#3b2618'); tg.addColorStop(1, '#150c07');
        ctx.fillStyle = tg; ctx.fillRect(0, baseTop + baseH * 0.7, w, h);
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(cx, baseTop + baseH * 0.78, R * 0.95, R * 0.07, 0, 0, 7); ctx.fill();
        const bg2 = ctx.createLinearGradient(cx - R * 0.8, 0, cx + R * 0.8, 0);
        bg2.addColorStop(0, '#2c1a10'); bg2.addColorStop(0.35, '#6a4226'); bg2.addColorStop(0.6, '#4c2d1a'); bg2.addColorStop(1, '#1d110a');
        ctx.fillStyle = bg2;
        ctx.beginPath(); ctx.moveTo(cx - R * 0.78, baseTop + baseH); ctx.lineTo(cx - R * 0.6, baseTop - R * 0.02); ctx.lineTo(cx + R * 0.6, baseTop - R * 0.02); ctx.lineTo(cx + R * 0.78, baseTop + baseH); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#8a5a34'; ctx.fillRect(cx - R * 0.82, baseTop + baseH - 4, R * 1.64, 6);
        // brass plate
        const pg = ctx.createLinearGradient(0, baseTop + baseH * 0.3, 0, baseTop + baseH * 0.75);
        pg.addColorStop(0, '#f2d68e'); pg.addColorStop(1, '#a8803a');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(cx - R * 0.38, baseTop + baseH * 0.3, R * 0.76, baseH * 0.42, 4); ctx.fill();
        ctx.fillStyle = '#5a3d12'; ctx.font = `italic ${Math.max(11, R * 0.11)}px 'Playfair Display', Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(title || 'us', cx, baseTop + baseH * 0.51);

        // inside of globe
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
        const ig = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.3, R * 0.1, cx, cy, R * 1.05);
        ig.addColorStop(0, '#6f8fb4'); ig.addColorStop(0.5, '#314e78'); ig.addColorStop(1, '#16253f');
        ctx.fillStyle = ig; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        // soft warm lamp glow
        const lx = cx - R * 0.55, ly = cy + R * 0.18;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, R * 0.7); lg.addColorStop(0, 'rgba(255,190,110,0.5)'); lg.addColorStop(1, 'rgba(255,170,90,0)');
        ctx.fillStyle = lg; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); ctx.restore();
        // far hills + trees
        ctx.fillStyle = '#1f3452'; ctx.beginPath(); ctx.moveTo(cx - R, cy + R * 0.45); ctx.quadraticCurveTo(cx - R * 0.3, cy + R * 0.2, cx + R * 0.1, cy + R * 0.42); ctx.quadraticCurveTo(cx + R * 0.6, cy + R * 0.25, cx + R, cy + R * 0.45); ctx.lineTo(cx + R, cy + R); ctx.lineTo(cx - R, cy + R); ctx.fill();
        trees.forEach((tr) => {
          const th = R * 0.5 * tr.s, ty = cy + R * 0.62;
          ctx.fillStyle = '#10261f';
          for (let k = 0; k < 3; k++) { const yy = ty - th * (0.28 * k); const ww = th * (0.34 - 0.07 * k); ctx.beginPath(); ctx.moveTo(tr.x, yy - th * 0.42); ctx.lineTo(tr.x + ww, yy); ctx.lineTo(tr.x - ww, yy); ctx.closePath(); ctx.fill(); }
          ctx.fillStyle = 'rgba(235,242,255,0.85)';
          for (let k = 0; k < 3; k++) { const yy = ty - th * (0.28 * k); const ww = th * (0.34 - 0.07 * k); ctx.beginPath(); ctx.moveTo(tr.x, yy - th * 0.42); ctx.lineTo(tr.x + ww * 0.55, yy - th * 0.2); ctx.lineTo(tr.x - ww * 0.55, yy - th * 0.2); ctx.closePath(); ctx.fill(); }
        });
        // lamp post
        ctx.fillStyle = '#10151f'; ctx.fillRect(lx - 1.5, ly, 3, R * 0.5);
        ctx.fillStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, 7); ctx.fill();
        // snowy ground
        const gg = ctx.createLinearGradient(0, cy + R * 0.55, 0, cy + R);
        gg.addColorStop(0, '#f4f8ff'); gg.addColorStop(1, '#b9c9e0');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(cx - R, cy + R * 0.62); ctx.quadraticCurveTo(cx - R * 0.4, cy + R * 0.52, cx, cy + R * 0.6); ctx.quadraticCurveTo(cx + R * 0.5, cy + R * 0.7, cx + R, cy + R * 0.58); ctx.lineTo(cx + R, cy + R); ctx.lineTo(cx - R, cy + R); ctx.fill();
        // warm light pool on snow
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(lx, cy + R * 0.66); ctx.scale(1, 0.3);
        const wp = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.6); wp.addColorStop(0, 'rgba(255,200,120,0.35)'); wp.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = wp; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.restore();

        drawCouple(t);

        // snow
        const e = energy;
        flakes.forEach((f) => {
          f.vy += (22 * f.z + 6) * dt * 1.6; f.vx += Math.sin(t * 0.9 + f.ph) * 10 * dt;
          f.vx *= 0.985 - 0.05 * (1 - e) * 0; f.vy *= 0.975;
          f.x += f.vx * dt; f.y += f.vy * dt;
          const dx = f.x - cx, dy = f.y - cy;
          if (dx * dx + dy * dy > R * R * 0.94 || f.y > cy + R * 0.78) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2; const d = R * (0.3 + r() * 0.62); f.x = cx + Math.cos(a) * d; f.y = cy + Math.sin(a) * d * 0.95; f.vx = 0; f.vy = 8; }
          ctx.fillStyle = `rgba(255,255,255,${0.45 + 0.5 * f.z / 1.2})`;
          ctx.beginPath(); ctx.arc(f.x, f.y, 0.8 + f.z * 1.5, 0, 7); ctx.fill();
        });
        energy *= 0.985;
        ctx.restore();

        // glass: rim, reflections
        ctx.strokeStyle = 'rgba(210,230,255,0.35)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
        const sh = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.02, cx - R * 0.35, cy - R * 0.45, R * 0.6);
        sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, Math.PI * 1.08, Math.PI * 1.3); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, Math.PI * 0.12, Math.PI * 0.28); ctx.stroke();
        const eg = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.02);
        eg.addColorStop(0, 'rgba(255,255,255,0)'); eg.addColorStop(1, 'rgba(180,210,255,0.22)');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(cx, cy, R * 1.02, 0, 7); ctx.fill();
      },
      down(x, y) { drag = true; lastX = x; lastY = y; shake(0.5); },
      move(x, y) { if (!drag) return; const d = Math.hypot(x - lastX, y - lastY); if (d > 4) { shake(Math.min(0.15, d / 400)); lastX = x; lastY = y; } },
      up() { drag = false; },
    };
  }, [lookKey, title]);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame" style={{ background: '#06080f' }}>
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="A snow globe with a couple dancing" />
      </div>
    </div>
  );
}
