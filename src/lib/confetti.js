export function launchConfetti(containerEl, reduceMotion = false) {
  if (reduceMotion || !containerEl) return () => {};

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  containerEl.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const colors = ['#ffd95e', '#ff5a63', '#d62738', '#17784b', '#fff3c4', '#ff76b7', '#67c9ff', '#e2a734'];
  const parts = [];
  const add = (x, y, vx, vy) => parts.push({
    x, y, vx, vy,
    w: 6 + Math.random() * 7,
    h: 9 + Math.random() * 9,
    r: Math.random() * 6.28,
    vr: (Math.random() - 0.5) * 0.35,
    c: colors[(Math.random() * colors.length) | 0],
    shape: Math.random() < 0.25 ? 'dot' : 'rect',
    tilt: Math.random() * 6.28,
  });

  for (let i = 0; i < 90; i++) {
    const a = (-60 - Math.random() * 30) * Math.PI / 180;
    const s = 13 + Math.random() * 12;
    add(0, H, Math.cos(a) * s, Math.sin(a) * s);
    const a2 = (-120 + Math.random() * 30) * Math.PI / 180;
    add(W, H, Math.cos(a2) * s, Math.sin(a2) * s);
  }

  const rainStart = performance.now() + 450;
  let rained = 0;
  const t0 = performance.now();
  const DURATION = 6500;
  let raf = 0;
  let stopped = false;

  const stop = () => {
    stopped = true;
    cancelAnimationFrame(raf);
    canvas.remove();
  };

  const tick = now => {
    if (stopped) return;
    const el = now - t0;
    if (now > rainStart && el < 3800 && rained < 140) {
      for (let i = 0; i < 3; i++) {
        add(Math.random() * W, -20, (Math.random() - 0.5) * 3, 2 + Math.random() * 3);
        rained++;
      }
    }
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += 0.32;
      p.vx *= 0.992;
      p.vy *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      p.tilt += 0.12;
      if (p.y > H + 40) {
        parts.splice(i, 1);
        continue;
      }
      const fade = el > DURATION - 1200 ? Math.max(0, (DURATION - el) / 1200) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.shape === 'dot') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, 6.28);
        ctx.fill();
      } else {
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (el < DURATION && parts.length) raf = requestAnimationFrame(tick);
    else stop();
  };

  raf = requestAnimationFrame(tick);
  return stop;
}
