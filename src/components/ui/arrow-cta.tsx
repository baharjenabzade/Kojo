"use client";

/* A link that a dashed, hand-drawn arrow points at from wherever the mouse is.
   Adapted from an arrow-overlay CTA. Mouse only: it follows the pointer, it never moves on its own. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function ArrowCta({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef<HTMLAnchorElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const canvas = canvasRef.current, target = targetRef.current;
    const ctx = canvas?.getContext("2d");
    if (!mounted || !canvas || !target || !ctx) return;
    if (!matchMedia("(any-pointer: fine)").matches) return;

    const dpr = Math.min(devicePixelRatio || 1, 2);
    const size = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    addEventListener("resize", size);

    const mouse = { x: 0, y: 0, in: false };
    const move = (e: MouseEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; };
    const leave = () => { mouse.in = false; };
    addEventListener("mousemove", move);
    document.addEventListener("mouseleave", leave);

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const rect = target.getBoundingClientRect();
      const onScreen = rect.bottom > 0 && rect.top < innerHeight;
      if (mouse.in && onScreen) {
        const { x: x0, y: y0 } = mouse;
        const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
        const a = Math.atan2(cy - y0, cx - x0);
        const x1 = cx - Math.cos(a) * (rect.width / 2 + 12), y1 = cy - Math.sin(a) * (rect.height / 2 + 12);
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        const bend = Math.min(200, Math.hypot(x1 - x0, y1 - y0) * 0.5) * Math.max(-1, Math.min(1, (y0 - y1) / 200));
        const qx = mx, qy = my + bend;
        // Fades out only when the pointer is right next to the button.
        const opacity = Math.min(0.9, (Math.hypot(x1 - x0, y1 - y0) - 20) / 120);
        if (opacity > 0) {
          ctx.strokeStyle = `rgba(242,101,63,${opacity})`;
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.setLineDash([12, 7]);
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(qx, qy, x1, y1); ctx.stroke();
          ctx.setLineDash([]);
          const ang = Math.atan2(y1 - qy, x1 - qx), h = 14;
          ctx.beginPath();
          ctx.moveTo(x1 - h * Math.cos(ang - Math.PI / 6), y1 - h * Math.sin(ang - Math.PI / 6));
          ctx.lineTo(x1, y1);
          ctx.lineTo(x1 - h * Math.cos(ang + Math.PI / 6), y1 - h * Math.sin(ang + Math.PI / 6));
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      removeEventListener("mousemove", move);
      document.removeEventListener("mouseleave", leave);
    };
  }, [mounted]);

  return (
    <>
      <Link ref={targetRef} href={href} className={className}>{children}</Link>
      {/* On <body>: an animated ancestor (transform) would otherwise trap a fixed canvas inside it. */}
      {mounted && createPortal(<canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[900] h-screen w-screen" aria-hidden="true" />, document.body)}
    </>
  );
}
