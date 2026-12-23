"use client";

import * as React from "react";

import { DITHER_CELL, DITHER_DOT, hash } from "@/registry/dither/lib/dither-tile";
import { runDitherStep, stopDitherStep } from "@/registry/dither/lib/organic-dither";
import { valueNoise } from "@/registry/dither/lib/organic-field";
import { cn } from "@/registry/dither/lib/utils";
import { pack, type RGB, toRgb, toRgba } from "@/registry/dither/lib/pixel-shape";

/* ------------------------------------------------------------------ *
 * DensityPlot: data drawn as dither density, the one scale every curve
 * shares. 0 = nothing, 0 → 1 = more and more dots, 1 → 2 = the dots
 * join until the surface is solid. So "how much is left", "how sure"
 * and "how recent" always read the same way: solid is all there, dots
 * are what remains.
 * ------------------------------------------------------------------ */

/* A Bayer matrix prints a visible weave and steps on a slow gradient. Curves use blue noise instead:
 * same dots, same grid, but scattered evenly, so a density fades without bands (void and cluster, Ulichney). */
const GRAIN = 64;
/** Dots across a cell once it is full. */
const GAPS = DITHER_CELL / DITHER_DOT;
let ranks: Float32Array | null = null;

function blueNoise() {
  const n = GRAIN * GRAIN, reach = 6;
  const order = new Float32Array(n), energy = new Float32Array(n), taken = new Uint8Array(n);
  const kernel: number[] = [];
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) kernel.push(Math.exp(-(x * x + y * y) / 4.5));
  // A trace of white noise decides the ties, so no lattice appears.
  for (let i = 0; i < n; i++) energy[i] = hash(i % GRAIN, (i / GRAIN) | 0, 7) * 0.02;
  for (let k = 0; k < n; k++) {
    let at = -1, low = Infinity;
    for (let i = 0; i < n; i++) {
      if (!taken[i] && energy[i] < low) {
        low = energy[i];
        at = i;
      }
    }
    taken[at] = 1;
    order[at] = (k + 0.5) / n;
    const cx = at % GRAIN, cy = (at / GRAIN) | 0;
    let q = 0;
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++) energy[((cy + y + GRAIN) % GRAIN) * GRAIN + ((cx + x + GRAIN) % GRAIN)] += kernel[q++];
  }
  return order;
}

/** Threshold of a cell in [0, 1): it is lit when its density is above. Tiles every 64 cells. */
export function grainAt(col: number, row: number) {
  ranks ??= blueNoise();
  return ranks[(row & (GRAIN - 1)) * GRAIN + (col & (GRAIN - 1))];
}

/** What a cell holds: set `d` (density, 0…2) and `c` (index in `colors`). Reused between calls: always set both. */
export interface Cell {
  d: number;
  c: number;
}

/** x from the left, y from the BOTTOM, both in px. */
export type Shade = (x: number, y: number, out: Cell, size: { w: number; h: number }) => void;

export interface DensityPlotProps extends Omit<React.ComponentProps<"canvas">, "children" | "color"> {
  shade: Shade;
  /** Custom properties ("--chart-1"), CSS colours or "currentColor". */
  colors: readonly string[];
  /** How much the grain breathes, 0 = still. */
  grain?: number;
}

function readColor(el: Element, name: string): RGB {
  if (name === "currentColor") {
    const [r, g, b] = toRgba(getComputedStyle(el).color);
    return [r, g, b];
  }
  return toRgb(name, el);
}

/** Fills its `relative` parent. Redraws when `shade` changes; the grain breathes slowly on the shared loop (still under reduced motion). */
export function DensityPlot({ shade, colors, grain = 0.16, className, ...props }: DensityPlotProps) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const live = React.useRef({ shade, draw: () => {} });
  const colorKey = colors.join("|");

  React.useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, last = 0, t = 0;
    let img: ImageData | null = null;
    let buf = new Uint32Array(0);
    let paint: number[] = [];
    const out: Cell = { d: 0, c: 0 };

    const readColors = () => (paint = colorKey.split("|").map((c) => pack(readColor(canvas, c))));

    const draw = () => {
      if (!img || !w || !h) return;
      buf.fill(0);
      const size = { w, h }, PW = canvas.width, PH = canvas.height;
      const cols = Math.ceil(w / DITHER_CELL), rows = Math.ceil(h / DITHER_CELL);
      const cell = DITHER_CELL * dpr, dot = DITHER_DOT * dpr;
      for (let r = 0; r < rows; r++) {
        const y = (r + 0.5) * DITHER_CELL;
        const Y0 = Math.round(PH - (r + 1) * cell);
        for (let c = 0; c < cols; c++) {
          live.current.shade((c + 0.5) * DITHER_CELL, y, out, size);
          if (out.d <= 0) continue;
          // The grain fades where the surface is nearly solid or nearly empty: clean ends, living middle.
          const d = out.d + (grain ? grain * Math.min(1, out.d * 2) * (valueNoise(c * 0.16 + t * 0.22, r * 0.16 - t * 0.1, 5) - 0.5) : 0);
          const th = grainAt(c, r);
          if (d <= th) continue;
          const X0 = Math.round(c * cell);
          const color = paint[out.c] ?? paint[0];
          // Past 1, the gaps between the dots fill one dot at a time, so the surface closes as finely as it opened.
          for (let gy = 0; gy < GAPS; gy++) {
            for (let gx = 0; gx < GAPS; gx++) {
              if ((gx || gy) && d - 1 <= grainAt(c * GAPS + gx, r * GAPS + gy)) continue;
              const Xa = X0 + gx * dot, Ya = Y0 + gy * dot;
              for (let Y = Math.max(0, Ya); Y < Math.min(PH, Ya + dot); Y++)
                for (let X = Xa; X < Math.min(PW, Xa + dot); X++) buf[Y * PW + X] = color;
            }
          }
        }
      }
      ctx.putImageData(img, 0, 0);
    };
    live.current.draw = draw;

    const resize = () => {
      dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      img = ctx.createImageData(canvas.width, canvas.height);
      buf = new Uint32Array(img.data.buffer);
      draw();
    };
    readColors();
    resize();

    const loop = (now: number) => {
      if (now - last > 80) {
        t += Math.min(0.2, (now - last) / 1000);
        last = now;
        draw();
      }
      return true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !still && grain) runDitherStep(loop);
      else stopDitherStep(loop);
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      readColors();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => {
      stopDitherStep(loop);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  }, [colorKey, grain]);

  React.useEffect(() => {
    live.current.shade = shade;
    live.current.draw();
  }, [shade]);

  return <canvas ref={ref} aria-hidden="true" data-slot="density-plot" className={cn("pointer-events-none absolute inset-0 size-full", className)} {...props} />;
}

/** Smooth curve through points (x ascending) that never overshoots them: monotone cubic. Clamped at both ends. */
export function monotone(points: readonly (readonly [number, number])[]): (x: number) => number {
  const n = points.length;
  if (n === 0) return () => 0;
  if (n === 1) return () => points[0][1];
  const slope = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0] || 1));
  const m = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    const a = slope[i - 1], b = slope[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid][0] <= x) lo = mid;
      else hi = mid;
    }
    const h = points[hi][0] - points[lo][0], t = (x - points[lo][0]) / h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * points[lo][1] + (t3 - 2 * t2 + t) * h * m[lo] + (3 * t2 - 2 * t3) * points[hi][1] + (t3 - t2) * h * m[hi];
  };
}

/** SVG path of a function over a 100 × 100 box (y up). Use with `preserveAspectRatio="none"` and a non-scaling stroke. */
export function curvePath(f: (u: number) => number, from = 0, to = 1, steps = 96) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const u = from + ((to - from) * i) / steps;
    d += `${i ? "L" : "M"}${(u * 100).toFixed(2)},${(100 - f(u) * 100).toFixed(2)}`;
  }
  return d;
}
