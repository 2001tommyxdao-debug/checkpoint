import { useEffect, useRef } from "react";

type PulseFn = (x: number, y: number) => void;

let pulseImpl: PulseFn | null = null;

export function gridPulse(x: number, y: number) {
  if (pulseImpl) pulseImpl(x, y);
}

export function GridBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const SPACING = 46;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let mx = -9999;
    let my = -9999;
    let lastMx = mx;
    let lastMy = my;

    type Pulse = { x: number; y: number; start: number };
    const pulses: Pulse[] = [];

    pulseImpl = (x: number, y: number) => {
      pulses.push({ x, y, start: performance.now() });
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirty = true;
    };

    let resizeTimer: number | undefined;
    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const onLeave = () => {
      mx = -9999;
      my = -9999;
    };

    let dirty = true;

    const draw = () => {
      const now = performance.now();
      // prune expired pulses
      for (let i = pulses.length - 1; i >= 0; i--) {
        if (now - pulses[i].start > 900) pulses.splice(i, 1);
      }
      const moved = mx !== lastMx || my !== lastMy;
      const active = pulses.length > 0;
      if (!moved && !active && !dirty) {
        return;
      }
      lastMx = mx;
      lastMy = my;
      dirty = false;

      ctx.clearRect(0, 0, width, height);

      for (let x = SPACING / 2; x < width; x += SPACING) {
        for (let y = SPACING / 2; y < height; y += SPACING) {
          const dx = x - mx;
          const dy = y - my;
          const d = Math.hypot(dx, dy);
          const pull = Math.max(0, 1 - d / 220);

          // pulse boost
          let boost = 0;
          for (const p of pulses) {
            const age = now - p.start;
            const ringR = age * 0.85;
            const weight = 1 - age / 900;
            const dp = Math.hypot(x - p.x, y - p.y);
            if (Math.abs(dp - ringR) < 70) {
              const near = 1 - Math.abs(dp - ringR) / 70;
              boost = Math.max(boost, near * weight);
            }
          }

          const px = x + dx * pull * -0.12;
          const py = y + dy * pull * -0.12;
          const r = 1 + pull * 1.2;

          if (boost > pull * 0.35) {
            ctx.fillStyle = `rgba(155,196,154,${0.05 + boost})`;
          } else {
            ctx.fillStyle = `rgba(240,168,103,${0.05 + pull * 0.35})`;
          }
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    let raf = 0;
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };

    resize();
    loop();

    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      pulseImpl = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100dvh",
        zIndex: 0,
        opacity: 0.5,
        pointerEvents: "none",
      }}
    />
  );
}