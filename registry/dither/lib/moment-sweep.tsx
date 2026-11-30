"use client";

import * as React from "react";

import { BAYER_4, DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";
import { valueNoise } from "@/registry/dither/lib/organic-field";
import { motionFactor, SIGNATURE_STOPS } from "@/registry/dither/lib/moments";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * The success signature: an aurora in the chart colours with a dither
 * edge (2px dots) that travels once across a surface (up for areas,
 * right for buttons and toasts). Shared by MomentSweep, DitherDevelop
 * and FileDrop.
 * ------------------------------------------------------------------ */

export type SweepDirection = "up" | "right";
type RGB = [number, number, number];

const norm = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;

/** Reads CSS custom properties (or colours) from `el` as RGB triples. */
export function readColors(el: Element, names: readonly string[]): RGB[] {
  const cs = getComputedStyle(el);
  return names.map((n) => {
    const raw = n.startsWith("--") ? cs.getPropertyValue(n).trim() : n;
    if (!norm) return [128, 128, 128];
    norm.fillStyle = "#808080";
    if (raw) norm.fillStyle = raw;
    const hex = String(norm.fillStyle);
    const m = /^#([0-9a-f]{6})$/i.exec(hex);
    if (m) {
      const v = parseInt(m[1], 16);
      return [v >> 16, (v >> 8) & 255, v & 255];
    }
    const r = /rgba?\(([^)]+)\)/.exec(hex);
    return r ? (r[1].split(",").slice(0, 3).map(Number) as RGB) : [128, 128, 128];
  });
}

function mix(p: RGB[], u: number): RGB {
  const x = (((u % 1) + 1) % 1) * (p.length - 1);
  const i = Math.floor(x), f = x - i;
  const a = p[i], b = p[Math.min(p.length - 1, i + 1)];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * One frame of the signature at progress `p` (0 → 1), in CSS px.
 *  1. Aurora: soft glows in the chart colours riding a curved, slowly waving front.
 *  2. Dither edge: 2px dots on the 4px grid packed on the front, thinning out ahead of it
 *     (Bayer threshold + a little noise, so the edge is organic, not a ruler line).
 *  3. Optional grey skeleton ahead of the front (DitherDevelop); behind it, clear.
 * Everything fades out over the last quarter. Returns the mean front position (px from the start edge).
 */
export function drawSweep(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  { dir = "up", colors, skeleton, band }: { dir?: SweepDirection; colors: RGB[]; skeleton?: string; band?: number },
) {
  ctx.clearRect(0, 0, w, h);
  const up = dir === "up";
  const L = up ? h : w; // travel length
  const S = up ? w : h; // span across
  const B = band ?? Math.max(up ? 40 : 22, L * (up ? 0.42 : 0.3));
  const q = Math.min(1, Math.max(0, p));
  // Smooth start and landing over 88 % of the time; the last part is the glow fading out.
  const base = -B + (L + 2.2 * B) * easeInOut(Math.min(1, q / 0.88));
  const fade = 1 - smoothstep(0.72, 1, q);
  const appear = smoothstep(0, 0.1, q);
  const front = (u: number) => base + (Math.sin(u * Math.PI * 1.5 + q * 3.2) * 0.2 + Math.sin(u * Math.PI * 3.3 - q * 2.1) * 0.08) * B;
  // Map (t along travel, s across) to canvas x / y.
  const X = (t: number, s: number) => (up ? s : t);
  const Y = (t: number, s: number) => (up ? h - t : s);

  // 1. Aurora glows.
  const glowA = 0.42 * fade * appear;
  if (glowA > 0.01) {
    const K = Math.max(3, Math.round(S / 90));
    for (let i = 0; i < K; i++) {
      const u = (i + 0.5) / K + Math.sin(q * 2 + i) * 0.04;
      const c = mix(colors, u * 0.9 + q * 0.35);
      const t = front(u) - B * 0.15;
      const cx = X(t, u * S), cy = Y(t, u * S);
      const r = Math.max(S / K, B) * 1.35;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, rgba(c, glowA));
      g.addColorStop(0.45, rgba(c, glowA * 0.45));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.save();
      // Stretch the glow along the front (an ellipse lying on the wave).
      ctx.translate(cx, cy);
      ctx.scale(up ? 1.35 : 0.7, up ? 0.7 : 1.35);
      ctx.translate(-cx, -cy);
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
    }
  }

  // 2 + 3. Dots.
  const cell = DITHER_CELL, dot = DITHER_DOT, o = (cell - dot) / 2;
  const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  const ahead = B * 0.7, behind = B * 0.22;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cell, y = r * cell;
      const t = up ? h - y : x;
      const u = up ? x / w : y / h;
      const d = t - front(u); // > 0: ahead of the front, < 0: already crossed
      const th = (BAYER_4[r & 3][c & 3] + 0.5) / 16;
      let k = d < 0 ? 1 + d / behind : 1 - d / ahead;
      if (k > 0) {
        k = Math.pow(k, 1.4) * (0.72 + valueNoise(c * 0.23, r * 0.23 + q * 5, 5) * 0.5);
        if (k > th) {
          ctx.fillStyle = rgba(mix(colors, u * 0.9 + q * 0.35 + d / (B * 8)), fade);
          ctx.fillRect(x + o, y + o, dot, dot);
          continue;
        }
      }
      if (skeleton && d > 0 && valueNoise(c * 0.09, r * 0.09, 3) * 0.6 + 0.2 > th) {
        // The skeleton thins out right before the front: it is being eaten, not cut.
        if (d < ahead * 1.3 && valueNoise(c * 0.4, r * 0.4 + q * 8, 11) > d / (ahead * 1.3)) continue;
        ctx.fillStyle = skeleton;
        ctx.fillRect(x + o, y + o, dot, dot);
      }
    }
  }
  return base;
}

/** Sizes a canvas to its box at device pixel ratio; returns CSS size. */
export function fitCanvas(canvas: HTMLCanvasElement) {
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(r.width * dpr));
  canvas.height = Math.max(1, Math.round(r.height * dpr));
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: r.width, h: r.height };
}

export interface MomentSweepProps extends Omit<React.ComponentProps<"canvas">, "children"> {
  /** Plays the sweep each time this value changes to something truthy (a counter, a status, true). */
  play: unknown;
  direction?: SweepDirection;
  /** Duration in ms at normal motion (scaled by the viewer's motion intensity). 650 for everyday actions; ~1100 for milestones (payment, sign in, import). */
  duration?: number;
  onDone?: () => void;
}

/** Overlay for any `relative overflow-hidden` surface: plays the signature sweep once per `play` change. */
function MomentSweep({ play, direction = "right", duration = 650, onDone, className, ...props }: MomentSweepProps) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const done = React.useRef(onDone);
  React.useEffect(() => {
    done.current = onDone;
  });

  React.useEffect(() => {
    const canvas = ref.current;
    if (!play || !canvas) return;
    const factor = motionFactor();
    if (factor === 0) {
      done.current?.();
      return;
    }
    const { ctx, w, h } = fitCanvas(canvas);
    const colors = readColors(canvas, SIGNATURE_STOPS);
    const total = duration * factor;
    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const p = (now - t0) / total;
      drawSweep(ctx, w, h, p, { dir: direction, colors });
      if (p < 1) raf = requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, w, h);
        done.current?.();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [play, direction, duration]);

  return <canvas ref={ref} aria-hidden="true" data-slot="moment-sweep" className={cn("pointer-events-none absolute inset-0 z-10 size-full", className)} {...props} />;
}

export { MomentSweep };
