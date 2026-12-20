"use client";

import { readColors } from "@/registry/dither/lib/moment-sweep";
import { motionFactor, SIGNATURE_STOPS } from "@/registry/dither/lib/moments";
import { animClock, sdRoundRect, SHAPE_CELL, shapeOf, spring } from "@/registry/dither/lib/pixel-shape";

/* ------------------------------------------------------------------ *
 * gatherDots: the "100 %" moment. The dots of a finished progress
 * (or any source area) take off, fly in soft arcs and settle on the
 * 4px grid of a target (a thumbnail, a card, a table), coloured along
 * the signature. They hold for a beat as a dense dither block, then
 * the promise resolves: reveal the content there (DitherDevelop).
 * A fixed overlay canvas, so source and target can be anywhere.
 * Reduced motion: resolves at once.
 * ------------------------------------------------------------------ */

type P = { sx: number; sy: number; tx: number; ty: number; cx: number; cy: number; delay: number; color: string };

export interface GatherOptions {
  /** Colours of the dots: CSS custom properties or colours (default: the signature stops). */
  colors?: readonly string[];
  /** Grid cell and dot size in px (default: the shape cell, 1px / 1px). */
  cell?: number;
  dot?: number;
  /** Where the dots start (a progress bar…). */
  from: DOMRect;
  /** Where they settle. */
  to: DOMRect;
  /** The target element: the dots only land inside its real shape (border-radius), not its box. */
  toElement?: Element;
  /** Element to read the theme from (default: document.body). */
  themeFrom?: Element;
  /** ms at normal motion. */
  duration?: number;
  /** Max particles (the target grid is sampled above this). */
  max?: number;
}


export function gatherDots({ from, to, toElement, themeFrom, duration = 900, max = 1400, colors: tones, cell: cellSize = SHAPE_CELL, dot: dotSize = SHAPE_CELL }: GatherOptions): Promise<void> {
  const factor = motionFactor();
  if (factor === 0 || typeof document === "undefined" || !to.width || !to.height) return Promise.resolve();
  return new Promise((resolve) => {
    const pad = 60;
    const left = Math.min(from.left, to.left) - pad;
    const top = Math.min(from.top, to.top) - pad * 2;
    const right = Math.max(from.right, to.right) + pad;
    const bottom = Math.max(from.bottom, to.bottom) + pad;
    const W = right - left, H = bottom - top;
    const canvas = document.createElement("canvas");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    Object.assign(canvas.style, { position: "fixed", left: `${left}px`, top: `${top}px`, width: `${W}px`, height: `${H}px`, pointerEvents: "none", zIndex: "90" });
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);

    const colors = readColors(themeFrom ?? document.body, tones ?? SIGNATURE_STOPS);
    const cell = cellSize, o = (cell - dotSize) / 2;
    const targets: [number, number][] = [];
    const shape = toElement ? shapeOf(toElement) : null;
    for (let y = to.top; y < to.bottom - 1; y += cell)
      for (let x = to.left; x < to.right - 1; x += cell) if (!shape || sdRoundRect(x + cell / 2, y + cell / 2, shape) < -0.5) targets.push([x + o, y + o]);
    // Sample down to `max` (shuffled picks, so a dense 1px grid still fills evenly).
    const step = Math.max(1, targets.length / max);
    if (step > 1) for (let i = targets.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [targets[i], targets[j]] = [targets[j], targets[i]]; }
    const parts: P[] = [];
    for (let i = 0; i < targets.length; i += step) {
      const [tx, ty] = targets[Math.floor(i)];
      const sx = from.left + Math.random() * from.width;
      const sy = from.top + Math.random() * Math.max(2, from.height);
      const u = (tx - to.left) / to.width;
      const c = colors[Math.min(colors.length - 1, Math.floor(u * colors.length))];
      parts.push({
        sx,
        sy,
        tx,
        ty,
        // Arc: lift above the straight path, more for longer trips.
        cx: (sx + tx) / 2 + (Math.random() - 0.5) * 60,
        cy: Math.min(sy, ty) - 30 - Math.random() * Math.hypot(tx - sx, ty - sy) * 0.35,
        delay: Math.random() * 0.35 + u * 0.15,
        color: `rgb(${c.join(",")})`,
      });
    }

    const total = duration * factor;
    const hold = 180 * factor;
    const clock = animClock(); // honours slow motion
    const frame = (now: number) => {
      const el = clock(now);
      ctx.clearRect(left, top, W, H);
      const flight = Math.min(1, el / total);
      const settle = Math.max(0, (el - total) / hold);
      for (const pt of parts) {
        const local = Math.min(1, Math.max(0, (flight - pt.delay) / (1 - pt.delay)));
        const e = spring(local * 1.15); // the system's spring: a small overshoot, then it settles
        const a = 1 - e;
        // Quadratic bezier from source to target through the lifted control point.
        const x = a * a * pt.sx + 2 * a * e * pt.cx + e * e * pt.tx;
        const y = a * a * pt.sy + 2 * a * e * pt.cy + e * e * pt.ty;
        ctx.globalAlpha = (local === 0 ? 0.35 : 1) * (1 - settle);
        ctx.fillStyle = pt.color;
        ctx.fillRect(x, y, dotSize, dotSize);
      }
      ctx.globalAlpha = 1;
      if (el < total + hold) requestAnimationFrame(frame);
      else {
        canvas.remove();
        resolve();
      }
    };
    requestAnimationFrame(frame);
    // Resolve slightly before the dots fade, so the reveal overlaps the settle.
  });
}
