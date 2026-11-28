"use client";

import { useEffect, useRef, useState } from "react";

interface Tokens {
  card: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  line: string;
  lineSoft: string;
  t1: string;
  t2: string;
  t4: string;
  t5: string;
}

function readTokens(): Tokens {
  const cs = getComputedStyle(document.documentElement);
  const g = (n: string) => cs.getPropertyValue(n).trim();
  return {
    card: g("--card"),
    ink: g("--ink"),
    inkSoft: g("--ink-soft"),
    inkFaint: g("--ink-faint"),
    line: g("--line"),
    lineSoft: g("--line-soft"),
    t1: g("--t1"),
    t2: g("--t2"),
    t4: g("--t4"),
    t5: g("--t5"),
  };
}

function hexToRgba(color: string, alpha: number): string {
  if (!color) return `rgba(128,128,128,${alpha})`;
  const c = color.trim();
  if (c.startsWith("#")) {
    let hex = c.slice(1);
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return c;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function setupCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(300, Math.round(rect.width));
  const h = Math.max(240, Math.round(rect.height));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function drawHoverLabel(
  ctx: CanvasRenderingContext2D,
  T: Tokens,
  x: number,
  y: number,
  text: string,
  canvasW: number,
) {
  ctx.save();
  ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
  const padX = 8;
  const tw = ctx.measureText(text).width;
  const bw = tw + padX * 2;
  const bh = 22;
  const bx = Math.max(10, Math.min(x - bw / 2, canvasW - bw - 10));
  const by = Math.max(10, y - bh);

  ctx.fillStyle = T.card;
  ctx.strokeStyle = T.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = T.ink;
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + padX, by + bh / 2 + 0.5);
  ctx.restore();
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

/* =====================================================================
   FIGURE 1: THE FIVE-MOVEMENT METABOLISM
===================================================================== */
const LOOP_PHASES = [
  { label: "capture", tone: "t1" },
  { label: "accumulation", tone: "t1" },
  { label: "distillation", tone: "t1" },
  { label: "sense-making", tone: "t2" },
  { label: "return", tone: "t1" },
];

const LOOP_TRACES = [
  { sx: 0.06, sy: 0.24, ax: 0.31, ay: 0.33, group: "A", label: "trace", delay: 0.0, star: false },
  { sx: 0.05, sy: 0.48, ax: 0.27, ay: 0.5, group: "A", label: "friction", delay: 0.45, star: false },
  { sx: 0.14, sy: 0.15, ax: 0.39, ay: 0.39, group: "A", label: "draft", delay: 0.85, star: false },
  { sx: 0.09, sy: 0.69, ax: 0.35, ay: 0.57, group: "A", label: "hunch", delay: 1.25, star: false },
  { sx: 0.19, sy: 0.78, ax: 0.19, ay: 0.78, group: "old", label: "prior trace", delay: -1, star: false },
  { sx: 0.54, sy: 0.22, ax: 0.54, ay: 0.22, group: "old", label: "forgotten note", delay: -1, star: true },
  { sx: 0.58, sy: 0.74, ax: 0.58, ay: 0.74, group: "old", label: "decision", delay: -1, star: false },
  { sx: 0.16, sy: 0.26, ax: 0.16, ay: 0.26, group: "old", label: "fragment", delay: -1, star: false },
  { sx: 0.48, sy: 0.58, ax: 0.48, ay: 0.58, group: "old", label: "trace", delay: -1, star: false },
];

export function LoopMetabolismFigure() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let T = readTokens();
    const pointer = { x: -999, y: -999, active: false };
    let lastPhase = -1;
    let rafId = 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const distillCenter = { x: 0.335, y: 0.45 };
    const questionNode = { x: 0.8, y: 0.46 };

    const draw = (cycleT: number) => {
      const { ctx, w, h } = setupCanvas(canvas);
      const CYC = 18.0;
      const t = ((cycleT % CYC) + CYC) % CYC;
      const pIdx = t < 3.6 ? 0 : t < 7.2 ? 1 : t < 11.0 ? 2 : t < 14.8 ? 3 : 4;
      if (pIdx !== lastPhase) {
        lastPhase = pIdx;
        setPhase(pIdx);
      }

      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = hexToRgba(T.lineSoft, 0.55);
      ctx.lineWidth = 1;
      const cx = distillCenter.x * w;
      const cy = distillCenter.y * h;
      [56, 118, 195].forEach((rad) => {
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();

      const pAccum = smoothstep(3.2, 6.8, t);
      const pDistill = smoothstep(7.2, 10.6, t);
      const pSense = smoothstep(11.0, 13.8, t);
      const pReturn = smoothstep(14.8, 17.6, t);
      const fadeOut = 1 - smoothstep(17.1, 18.0, t);

      let hovered: { x: number; y: number; text: string } | null = null;

      const pts = LOOP_TRACES.map((tr, idx) => {
        const breatheX = Math.sin(cycleT * 0.7 + idx * 1.9) * 3.2;
        const breatheY = Math.cos(cycleT * 0.6 + idx * 2.3) * 3.2;
        let x: number;
        let y: number;
        let alpha: number;
        if (tr.group === "old") {
          x = tr.ax * w + breatheX;
          y = tr.ay * h + breatheY;
          alpha = 0.55 + 0.25 * Math.sin(cycleT * 1.4 + idx * 3.1);
        } else {
          const arrive = smoothstep(tr.delay, tr.delay + 2.3, t);
          let tx = lerp(tr.sx, tr.ax, arrive);
          let ty = lerp(tr.sy, tr.ay, arrive);
          const pull = pDistill * 0.14 * fadeOut;
          tx = lerp(tx, distillCenter.x, pull);
          ty = lerp(ty, distillCenter.y, pull);
          x = tx * w + breatheX * 0.8;
          y = ty * h + breatheY * 0.8;
          alpha = smoothstep(tr.delay, tr.delay + 0.6, t) * (0.35 + 0.65 * fadeOut);
        }
        return { x, y, alpha, tr };
      });

      if (pAccum > 0.01) {
        ctx.save();
        const maxD = Math.min(w * 0.22, 165);
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
            if (dist < maxD) {
              ctx.strokeStyle = hexToRgba(T.line, (1 - dist / maxD) * pAccum * 0.42);
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(pts[i].x, pts[i].y);
              ctx.lineTo(pts[j].x, pts[j].y);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }

      const dxC = distillCenter.x * w + Math.sin(cycleT * 0.5) * 2;
      const dyC = distillCenter.y * h + Math.cos(cycleT * 0.5) * 2;
      if (pDistill > 0.01) {
        ctx.save();
        const waveProg = smoothstep(7.2, 9.6, t);
        if (waveProg > 0 && waveProg < 1) {
          ctx.strokeStyle = hexToRgba(T.t1, (1 - waveProg) * 0.5);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(dxC, dyC, 12 + waveProg * 78, 0, Math.PI * 2);
          ctx.stroke();
        }
        pts.forEach((p) => {
          if (p.tr.group === "A") {
            ctx.strokeStyle = hexToRgba(T.t1, pDistill * 0.48 * fadeOut);
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(dxC, dyC);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        });
        ctx.setLineDash([]);
        ctx.restore();
      }

      const qx = lerp(0.95, questionNode.x, pSense) * w;
      const qy = questionNode.y * h + Math.sin(cycleT * 0.8) * 2.5;
      const starPt = pts[5];

      if (pSense > 0.01) {
        const senseAlpha = pSense * fadeOut;
        ctx.save();
        ctx.strokeStyle = hexToRgba(T.t2, senseAlpha * 0.72);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.quadraticCurveTo((qx + dxC) * 0.5, (qy + dyC) * 0.5 - 24, dxC, dyC);
        ctx.stroke();

        const adjProg = smoothstep(11.6, 13.4, t) * fadeOut;
        if (adjProg > 0.01) {
          ctx.strokeStyle = hexToRgba(T.t1, adjProg * 0.85);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(qx, qy);
          ctx.quadraticCurveTo((qx + starPt.x) * 0.52, starPt.y - 16, starPt.x, starPt.y);
          ctx.stroke();

          ctx.strokeStyle = hexToRgba(T.t1, adjProg * 0.42);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(dxC, dyC);
          ctx.lineTo(starPt.x, starPt.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (pReturn > 0.01) {
        const retAlpha = Math.sin(pReturn * Math.PI);
        const rx = lerp(qx, 0.14 * w, pReturn);
        const ry = lerp(qy, 0.84 * h, pReturn) + Math.sin(pReturn * Math.PI) * 34;

        ctx.save();
        ctx.strokeStyle = hexToRgba(T.t1, retAlpha * 0.5);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.quadraticCurveTo(w * 0.52, h * 0.96, rx, ry);
        ctx.stroke();

        ctx.fillStyle = hexToRgba(T.t1, retAlpha * 0.95);
        ctx.beginPath();
        ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      pts.forEach((p) => {
        const isLitStar = p.tr.star && pSense > 0.2;
        let r = isLitStar ? 5.5 : p.tr.group === "A" ? 4.4 : 3.6;
        const col = isLitStar ? T.t1 : p.tr.group === "A" ? T.inkSoft : T.inkFaint;
        const a = isLitStar ? Math.min(1, p.alpha + pSense * 0.55) : p.alpha;

        if (pointer.active && Math.hypot(pointer.x - p.x, pointer.y - p.y) < 18) {
          r *= 1.55;
          hovered = { x: p.x, y: p.y, text: p.tr.label };
        }
        if (isLitStar) {
          ctx.fillStyle = hexToRgba(T.t1, 0.18 * pSense * fadeOut);
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = hexToRgba(col, a);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (pDistill > 0.02) {
        let dr = lerp(2, 8.5, pDistill) * (0.7 + 0.3 * fadeOut);
        if (pointer.active && Math.hypot(pointer.x - dxC, pointer.y - dyC) < 22) {
          dr *= 1.45;
          hovered = { x: dxC, y: dyC, text: "distilled observation" };
        }
        ctx.fillStyle = hexToRgba(T.t1, 0.16 * pDistill * fadeOut);
        ctx.beginPath();
        ctx.arc(dxC, dyC, dr + 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hexToRgba(T.t1, 0.95 * pDistill * fadeOut);
        ctx.beginPath();
        ctx.arc(dxC, dyC, dr, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pSense > 0.02) {
        let qr = 7.5;
        if (pointer.active && Math.hypot(pointer.x - qx, pointer.y - qy) < 22) {
          qr *= 1.45;
          hovered = { x: qx, y: qy, text: "live question" };
        }
        ctx.strokeStyle = hexToRgba(T.t2, pSense * fadeOut);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(qx, qy, qr + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = hexToRgba(T.t2, 0.92 * pSense * fadeOut);
        ctx.beginPath();
        ctx.arc(qx, qy, qr * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      if (hovered) drawHoverLabel(ctx, T, hovered.x, hovered.y - 16, hovered.text, w);
    };

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
      if (reduced) draw(12.8);
    };
    const onLeave = () => {
      pointer.active = false;
      if (reduced) draw(12.8);
    };
    const onTheme = () => {
      T = readTokens();
      if (reduced) draw(12.8);
    };

    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mouseleave", onLeave);
    window.addEventListener("eg-theme-changed", onTheme);

    if (reduced) {
      draw(12.8);
      const onResize = () => draw(12.8);
      window.addEventListener("resize", onResize);
      return () => {
        canvas.removeEventListener("mousemove", onMove);
        canvas.removeEventListener("mouseleave", onLeave);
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
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("eg-theme-changed", onTheme);
    };
  }, []);

  return (
    <figure className="eg-artifact-break" aria-label="Ambient kinetic diagram of the five-movement context gardening loop">
      <div className="eg-artifact-frame">
        <canvas ref={canvasRef} className="eg-artifact-canvas" />
        <div className="eg-artifact-whisper">
          <div className="eg-phase-strip">
            {LOOP_PHASES.map((p, i) => (
              <span
                key={p.label}
                className={`eg-phase-step${phase === i ? " is-active" : ""}`}
                data-tone={p.tone}
              >
                <span className="eg-phase-pip" />
                {p.label}
              </span>
            ))}
          </div>
          <span className="eg-artifact-hint">hover a node to inspect</span>
        </div>
      </div>
    </figure>
  );
}

/* =====================================================================
   FIGURE 2: HYPERGENERATIVITY, ENTROPY, AND REFLECTIVE TENDING
===================================================================== */
const ENTROPY_PHASES = [
  { label: "hypergenerativity", tone: "t4" },
  { label: "reflective sweep", tone: "t1" },
  { label: "legible ground", tone: "t2" },
];

const CORE_NODES = [
  { id: 0, cx: 0.23, cy: 0.42, lx: 0.16, ly: 0.3, role: "bridgeA", born: 0.3, label: "early assumption" },
  { id: 1, cx: 0.72, cy: 0.56, lx: 0.84, ly: 0.34, role: "bridgeB", born: 1.4, label: "contradicting evidence" },
  { id: 2, cx: 0.19, cy: 0.58, lx: 0.13, ly: 0.64, role: "keep", born: 0.6, label: "retained trace" },
  { id: 3, cx: 0.33, cy: 0.36, lx: 0.3, ly: 0.24, role: "keep", born: 0.9, label: "pattern" },
  { id: 4, cx: 0.42, cy: 0.54, lx: 0.38, ly: 0.66, role: "gapAnchor", born: 1.1, label: "open thread" },
  { id: 5, cx: 0.53, cy: 0.41, lx: 0.54, ly: 0.34, role: "gapAnchor", born: 1.6, label: "settled decision" },
  { id: 6, cx: 0.67, cy: 0.68, lx: 0.74, ly: 0.68, role: "gapAnchor", born: 2.0, label: "field observation" },
  { id: 7, cx: 0.81, cy: 0.45, lx: 0.86, ly: 0.64, role: "keep", born: 2.3, label: "fresh trace" },
];

const LEGIBLE_EDGES: Array<[number, number]> = [
  [0, 2], [0, 3], [2, 4], [3, 5], [5, 1], [1, 7], [6, 7],
];

const GAP_SPOT = { x: 0.56, y: 0.6, anchors: [4, 5, 6], label: "unanswered gap" };

export function EntropyTendingFigure() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let T = readTokens();
    const pointer = { x: -999, y: -999, active: false };
    let lastPhase = -1;
    let rafId = 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const rand = mulberry32(7331);
    const chaosNodes = Array.from({ length: 78 }, (_, k) => {
      const angle = rand() * Math.PI * 2;
      const radius = Math.pow(rand(), 0.72);
      const x = Math.max(0.06, Math.min(0.94, 0.5 + Math.cos(angle) * radius * 0.43));
      const y = Math.max(0.1, Math.min(0.9, 0.5 + Math.sin(angle) * radius * 0.39));
      const born = Math.pow(rand(), 0.62) * 6.4;
      const conflict = k % 6 === 0;
      const duplicate = k % 5 === 1;
      return {
        x,
        y,
        shedDx: (rand() - 0.5) * 28,
        shedDy: (rand() - 0.3) * 26,
        twigDx: (rand() - 0.5) * 44,
        twigDy: (rand() - 0.5) * 38,
        hasTwig: k % 2 === 0,
        born,
        conflict,
        duplicate,
        jitterPhase: rand() * Math.PI * 2,
        jitterSpeed: 2.6 + rand() * 3.8,
        label: conflict ? "contradictory drift" : duplicate ? "duplicate branch" : "untended fragment",
      };
    });

    const chaosSparks: Array<[number, number]> = [];
    for (let i = 0; i < chaosNodes.length; i++) {
      if (!chaosNodes[i].conflict) continue;
      let bestJ = -1;
      let bestDist = 999;
      for (let j = 0; j < chaosNodes.length; j++) {
        if (i === j) continue;
        const dd = Math.hypot(chaosNodes[i].x - chaosNodes[j].x, chaosNodes[i].y - chaosNodes[j].y);
        if (dd > 0.03 && dd < 0.14 && dd < bestDist) {
          bestDist = dd;
          bestJ = j;
        }
      }
      if (bestJ !== -1) chaosSparks.push([i, bestJ]);
    }

    const draw = (cycleT: number) => {
      const { ctx, w, h } = setupCanvas(canvas);
      const CYC = 21.0;
      const t = ((cycleT % CYC) + CYC) % CYC;
      const pIdx = t < 7.6 ? 0 : t < 14.2 ? 1 : 2;
      if (pIdx !== lastPhase) {
        lastPhase = pIdx;
        setPhase(pIdx);
      }

      ctx.clearRect(0, 0, w, h);

      const sweepProg = smoothstep(7.6, 13.9, t);
      const sweepX = lerp(-0.08, 1.08, sweepProg) * w;
      const settleGlobal = smoothstep(13.6, 16.2, t);
      const cycleFade = 1 - smoothstep(19.7, 21.0, t);

      const entropyHeat = smoothstep(2.4, 6.8, t) * (1 - smoothstep(8.2, 13.8, t));
      if (entropyHeat > 0.01) {
        const haze = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.48);
        haze.addColorStop(0, hexToRgba(T.t4, 0.075 * entropyHeat));
        haze.addColorStop(0.65, hexToRgba(T.t5, 0.035 * entropyHeat));
        haze.addColorStop(1, hexToRgba(T.card, 0));
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, w, h);
      }

      if (t >= 7.4 && t <= 14.3) {
        const beamAlpha = Math.sin(smoothstep(7.4, 14.3, t) * Math.PI);
        const grad = ctx.createLinearGradient(sweepX - 96, 0, sweepX + 16, 0);
        grad.addColorStop(0, hexToRgba(T.t1, 0));
        grad.addColorStop(0.72, hexToRgba(T.t1, 0.09 * beamAlpha));
        grad.addColorStop(1, hexToRgba(T.t1, 0.28 * beamAlpha));
        ctx.fillStyle = grad;
        ctx.fillRect(sweepX - 96, 0, 112, h);

        ctx.strokeStyle = hexToRgba(T.t1, 0.72 * beamAlpha);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sweepX, 0);
        ctx.lineTo(sweepX, h);
        ctx.stroke();
      }

      let hovered: { x: number; y: number; text: string } | null = null;

      const chaosPos = chaosNodes.map((n) => {
        const appear = smoothstep(n.born, n.born + 0.45, t) * cycleFade;
        const baseX = n.x * w;
        const baseY = n.y * h;
        const swept = t >= 7.6 ? smoothstep(baseX - 18, baseX + 42, sweepX) : 0;
        const agitation = (1 - swept) * (0.55 + 0.75 * smoothstep(2.0, 6.8, t));
        const x = baseX + Math.sin(cycleT * n.jitterSpeed + n.jitterPhase) * (4.8 * agitation) + n.shedDx * swept * 0.45;
        const y = baseY + Math.cos(cycleT * (n.jitterSpeed * 0.85) + n.jitterPhase * 1.4) * (4.8 * agitation) + n.shedDy * swept * 0.45;
        return { x, y, appear, swept, n };
      });

      ctx.save();
      chaosPos.forEach((cp) => {
        if (cp.appear <= 0.02 || !cp.n.hasTwig) return;
        const alive = cp.appear * (1 - cp.swept);
        if (alive <= 0.02) return;
        ctx.strokeStyle = hexToRgba(cp.n.conflict ? T.t5 : T.inkFaint, alive * 0.34);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(cp.x + cp.n.twigDx * alive, cp.y + cp.n.twigDy * alive);
        ctx.stroke();
      });

      chaosSparks.forEach(([ai, bi], idx) => {
        const a = chaosPos[ai];
        const b = chaosPos[bi];
        const alive = Math.min(a.appear, b.appear) * (1 - Math.max(a.swept, b.swept));
        if (alive <= 0.05) return;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(cycleT * 4.4 + idx * 1.7));
        ctx.strokeStyle = hexToRgba(T.t5, alive * 0.55 * pulse);
        ctx.lineWidth = 1.1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();

      chaosPos.forEach((cp) => {
        if (cp.appear <= 0.02) return;
        const alpha = cp.appear * lerp(1.0, 0.06, cp.swept) * lerp(1.0, 0.45, settleGlobal);
        if (alpha <= 0.015) return;

        let r = lerp(cp.n.conflict ? 3.8 : 3.0, 1.5, cp.swept);
        const col = cp.n.conflict ? (cp.swept > 0.4 ? T.inkFaint : T.t5) : cp.n.duplicate ? T.t4 : T.inkFaint;

        const onFrontier = t >= 7.6 && t <= 14.3 ? Math.exp(-Math.pow((cp.x - sweepX) / 18, 2)) : 0;
        if (onFrontier > 0.15) {
          ctx.fillStyle = hexToRgba(T.t1, onFrontier * 0.45);
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, r + 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (pointer.active && alpha > 0.2 && Math.hypot(pointer.x - cp.x, pointer.y - cp.y) < 12) {
          r *= 1.5;
          hovered = { x: cp.x, y: cp.y, text: cp.n.label };
        }
        ctx.fillStyle = hexToRgba(col, alpha * (cp.n.conflict ? 0.85 : 0.62));
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
        ctx.fill();
      });

      const corePts = CORE_NODES.map((n, idx) => {
        const appear = smoothstep(n.born, n.born + 0.5, t) * cycleFade;
        const rawX = n.cx * w;
        const swept = t >= 7.6 ? smoothstep(rawX - 18, rawX + 46, sweepX) : 0;
        const settleAmt = swept * 0.35 + settleGlobal * 0.65;
        const wobble = lerp(2.8, 0.9, swept);
        const x = lerp(n.cx, n.lx, settleAmt) * w + Math.sin(cycleT * 1.1 + idx * 2.1) * wobble;
        const y = lerp(n.cy, n.ly, settleAmt) * h + Math.cos(cycleT * 0.95 + idx * 1.7) * wobble;
        return { x, y, appear, swept, n };
      });

      ctx.save();
      LEGIBLE_EDGES.forEach(([ai, bi]) => {
        const a = corePts[ai];
        const b = corePts[bi];
        const vis = Math.min(a.swept, b.swept) * cycleFade;
        if (vis <= 0.05) return;
        ctx.strokeStyle = hexToRgba(T.line, lerp(0.28, 0.72, settleGlobal) * vis);
        ctx.lineWidth = lerp(1.0, 1.25, settleGlobal);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      const bA = corePts[0];
      const bB = corePts[1];
      if (bB.swept > 0.05) {
        const bVis = bB.swept * cycleFade;
        ctx.strokeStyle = hexToRgba(T.t1, lerp(0.55, 0.92, settleGlobal) * bVis);
        ctx.lineWidth = lerp(1.2, 1.65, settleGlobal);
        ctx.beginPath();
        ctx.moveTo(bA.x, bA.y);
        ctx.quadraticCurveTo(w * 0.5, h * 0.11, bB.x, bB.y);
        ctx.stroke();
      }
      ctx.restore();

      const gx = GAP_SPOT.x * w;
      const gy = GAP_SPOT.y * h;
      const gapVis = smoothstep(11.0, 14.8, t) * cycleFade;
      if (gapVis > 0.03) {
        let gr = 14 * (1 + 0.07 * Math.sin(cycleT * 2.1));
        if (pointer.active && Math.hypot(pointer.x - gx, pointer.y - gy) < 24) {
          gr *= 1.25;
          hovered = { x: gx, y: gy, text: GAP_SPOT.label };
        }
        ctx.save();
        GAP_SPOT.anchors.forEach((anchorIdx) => {
          const ap = corePts[anchorIdx];
          const dx = gx - ap.x;
          const dy = gy - ap.y;
          const dist = Math.hypot(dx, dy) || 1;
          ctx.strokeStyle = hexToRgba(T.t2, gapVis * 0.62);
          ctx.lineWidth = 1.15;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(ap.x, ap.y);
          ctx.lineTo(gx - (dx / dist) * (gr + 4), gy - (dy / dist) * (gr + 4));
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.fillStyle = hexToRgba(T.t2, 0.07 * gapVis);
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(T.t2, gapVis * 0.88);
        ctx.lineWidth = 1.45;
        ctx.setLineDash([3.5, 4]);
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      corePts.forEach((cp) => {
        if (cp.appear <= 0.02) return;
        const isBridge = cp.n.role === "bridgeA" || cp.n.role === "bridgeB";
        const isAnchor = cp.n.role === "gapAnchor";
        let r = isBridge ? lerp(3.8, 6.4, cp.swept) : lerp(3.4, 5.0, cp.swept);
        const col = isBridge
          ? cp.swept > 0.35
            ? T.t1
            : T.t4
          : isAnchor && settleGlobal > 0.3
            ? T.t2
            : cp.swept > 0.35
              ? T.inkSoft
              : T.inkFaint;
        const alpha = cp.appear * lerp(0.55, 0.96, cp.swept);

        if (pointer.active && Math.hypot(pointer.x - cp.x, pointer.y - cp.y) < 18) {
          r *= 1.5;
          hovered = { x: cp.x, y: cp.y, text: cp.n.label };
        }
        if (isBridge && cp.swept > 0.3) {
          ctx.fillStyle = hexToRgba(T.t1, 0.16 * cp.swept * cycleFade);
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, r + 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = hexToRgba(col, alpha);
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (hovered) drawHoverLabel(ctx, T, hovered.x, hovered.y - 18, hovered.text, w);
    };

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
      if (reduced) draw(17.2);
    };
    const onLeave = () => {
      pointer.active = false;
      if (reduced) draw(17.2);
    };
    const onTheme = () => {
      T = readTokens();
      if (reduced) draw(17.2);
    };

    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mouseleave", onLeave);
    window.addEventListener("eg-theme-changed", onTheme);

    if (reduced) {
      draw(17.2);
      const onResize = () => draw(17.2);
      window.addEventListener("resize", onResize);
      return () => {
        canvas.removeEventListener("mousemove", onMove);
        canvas.removeEventListener("mouseleave", onLeave);
        window.removeEventListener("eg-theme-changed", onTheme);
        window.removeEventListener("resize", onResize);
      };
    }

    const start = performance.now();
    const tick = (now: number) => {
      draw((now - start) / 1000 + 1.2);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("eg-theme-changed", onTheme);
    };
  }, []);

  return (
    <figure className="eg-artifact-break" aria-label="Ambient kinetic diagram of cognitive entropy and reflective tending">
      <div className="eg-artifact-frame">
        <canvas ref={canvasRef} className="eg-artifact-canvas" />
        <div className="eg-artifact-whisper">
          <div className="eg-phase-strip">
            {ENTROPY_PHASES.map((p, i) => (
              <span
                key={p.label}
                className={`eg-phase-step${phase === i ? " is-active" : ""}`}
                data-tone={p.tone}
              >
                <span className="eg-phase-pip" />
                {p.label}
              </span>
            ))}
          </div>
          <span className="eg-artifact-hint">hover a node to inspect</span>
        </div>
      </div>
    </figure>
  );
}
