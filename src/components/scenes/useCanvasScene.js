import { useEffect, useRef } from 'react';

/**
 * Runs a canvas scene. `setup({ctx,w,h,dpr})` returns { frame(t,dt), down(x,y), move(x,y), up() }.
 * Re-runs setup on resize. Pauses when offscreen / tab hidden.
 */
export function useCanvasScene(setup, deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    let raf = 0;
    let scene = null;
    let last = 0;
    let visible = true;
    let alive = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const build = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = setup({ ctx, w, h, dpr, canvas: cv });
    };
    const loop = (ms) => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (!scene || !visible || document.hidden) { last = ms; return; }
      const dt = Math.min(0.05, (ms - last) / 1000 || 0.016);
      last = ms;
      scene.frame(ms / 1000, dt);
    };
    build();
    raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => build());
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(cv);

    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const onDown = (e) => { cv.setPointerCapture?.(e.pointerId); scene?.down?.(...pos(e)); };
    const onMove = (e) => scene?.move?.(...pos(e));
    const onUp = () => scene?.up?.();
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
