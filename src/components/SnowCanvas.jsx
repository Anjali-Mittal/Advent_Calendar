import { useEffect, useRef } from 'react';

export function SnowCanvas({ reduceMotion }) {
  const ref = useRef(null);

  useEffect(() => {
    if (reduceMotion) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = 0;
    let H = 0;
    let flakes = [];
    let raf = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(72, Math.max(26, Math.floor(W / 18)));
      while (flakes.length < target) {
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.1 + Math.random() * 2.3,
          vy: 0.35 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2,
          drift: 0.25 + Math.random() * 0.45,
          alpha: 0.28 + Math.random() * 0.5,
        });
      }
      if (flakes.length > target) flakes.length = target;
    }

    resize();
    window.addEventListener('resize', resize);

    function tick() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        for (const f of flakes) {
          f.phase += 0.012;
          f.y += f.vy;
          f.x += Math.sin(f.phase) * f.drift;
          if (f.y > H + 6) {
            f.y = -6;
            f.x = Math.random() * W;
          }
          if (f.x > W + 6) f.x = -6;
          else if (f.x < -6) f.x = W + 6;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 248, 232, ${f.alpha})`;
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduceMotion]);

  return <canvas ref={ref} className="snow-canvas" aria-hidden="true" />;
}
