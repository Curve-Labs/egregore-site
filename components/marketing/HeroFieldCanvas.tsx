"use client";

import { useEffect, useRef } from "react";

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const g = (n: string) => cs.getPropertyValue(n).trim();
  return {
    line: g("--line"),
    t1: g("--t1"),
    t2: g("--t2"),
    inkFaint: g("--ink-faint"),
  };
}

function hexRgba(color: string, alpha: number) {
  const c = (color || "").trim();
  if (c.startsWith("#")) {
    let hex = c.slice(1);
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return `rgba(128,128,128,${alpha})`;
}

function mulberry32(seed: number) {
  let s = seed;
  return () => {
    s += 0x6d2b79f5;
    let a = Math.imul(s ^ (s >>> 15), s | 1);
    a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}

export function HeroFieldCanvas() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let T = readPalette();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let rafId = 0;

    // Sparse ambient field kept mostly toward the flanks so the center typography breathes
    const rand = mulberry32(1909);
    const nodes = Array.from({ length: 30 }, (_, i) => {
      const side = i % 2 === 0 ? 0 : 1;
      const x = side === 0 ? 0.04 + rand() * 0.34 : 0.62 + rand() * 0.34;
      const y = 0.08 + rand() * 0.84;
      return {
        x,
        y,
        phase: rand() * Math.PI * 2,
        speed: 0.25 + rand() * 0.35,
        accent: i % 5 === 0,
        r: i % 5 === 0 ? 3.2 : 2.1,
      };
    });

    const draw = (t: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(320, Math.round(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const pts = nodes.map((n) => ({
        x: n.x * w + Math.sin(t * n.speed + n.phase) * 9,
        y: n.y * h + Math.cos(t * n.speed * 0.85 + n.phase) * 9,
        n,
      }));

      const maxD = Math.min(w * 0.16, 175);
      ctx.save();
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < maxD) {
            const a = (1 - d / maxD) * 0.32;
            const lit = pts[i].n.accent || pts[j].n.accent;
            ctx.strokeStyle = hexRgba(lit ? T.t1 : T.line, lit ? a * 1.1 : a);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      pts.forEach((p, idx) => {
        const flicker = 0.45 + 0.35 * Math.sin(t * 1.1 + idx * 2.1);
        ctx.fillStyle = hexRgba(p.n.accent ? T.t1 : T.inkFaint, p.n.accent ? flicker * 0.85 : flicker * 0.55);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.n.r, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const onTheme = () => {
      T = readPalette();
      if (reduced) draw(2.0);
    };
    window.addEventListener("eg-theme-changed", onTheme);

    if (reduced) {
      draw(2.0);
      const onResize = () => draw(2.0);
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("eg-theme-changed", onTheme);
        window.removeEventListener("resize", onResize);
      };
    }

    const start = performance.now();
    const tick = (now: number) => {
      draw((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("eg-theme-changed", onTheme);
    };
  }, []);

  return <canvas ref={ref} className="mkt-hero-canvas" aria-hidden="true" />;
}
