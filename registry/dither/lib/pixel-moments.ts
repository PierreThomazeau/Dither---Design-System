"use client";

import { BAYER_4, DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";
import { sweepFrom, sweepPage, type SweepOptions } from "@/registry/dither/lib/liquid-glass/glass-sweep";

/* ------------------------------------------------------------------ *
 * Pixel moments: the liquid-glass Sweep and Toast (vendored as they
 * are, MIT, see lib/liquid-glass) with the Dither pixel on top.
 *
 *  - pixelSweep: the page turns behind the colour wave; while it runs,
 *    a layer of 2px dots on the 4px grid re-draws the wave above it
 *    (Bayer threshold on its brightness, in its own colours). The layer
 *    reads the wave's canvas each frame and never touches its renderer.
 *  - pixelRipple: a ring of dots that runs out of a point (a toast that
 *    lands), with the page's own ripple under it.
 * Reduced motion: nothing extra plays.
 * ------------------------------------------------------------------ */

/** The system dots (1px on a 2px grid), kept as named exports for the moments. */
export const FINE_CELL = DITHER_CELL, FINE_DOT = DITHER_DOT;

const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let cssDone = false;
function bringCss() {
  if (cssDone || typeof document === "undefined") return;
  cssDone = true;
  const s = document.createElement("style");
  // The dots are a layer of the view transition of their own, between the wave and what was pressed.
  s.textContent = `html[data-sweep] [data-dither-pixels] { view-transition-name: dither-pixels; }
html[data-sweep]::view-transition-group(dither-pixels) { z-index: 2147483646; }
[data-dither-pixels] { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 2147483646; image-rendering: pixelated; }`;
  document.head.appendChild(s);
}

const hex = (c: string): [number, number, number] => { const n = parseInt(c.replace("#", "").slice(0, 6), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/**
 * Re-draws `source` (a canvas covering the viewport) as fine dither dots into `out`. The dots take
 * the wave's own palette at full strength (deep where the wave is dense, vivid at its front), so they
 * read on a light page instead of melting into the pale glow.
 */
function pixelate(source: HTMLCanvasElement, grid: CanvasRenderingContext2D, out: CanvasRenderingContext2D, W: number, H: number, palette: [number, number, number][]) {
  const cell = FINE_CELL, dot = FINE_DOT;
  const gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
  if (grid.canvas.width !== gw || grid.canvas.height !== gh) { grid.canvas.width = gw; grid.canvas.height = gh; }
  grid.clearRect(0, 0, gw, gh);
  grid.drawImage(source, 0, 0, gw, gh);
  const src = grid.getImageData(0, 0, gw, gh).data;
  const img = out.createImageData(W, H);
  const px = new Uint32Array(img.data.buffer);
  const packed = palette.map(([r, g, b]) => (255 << 24) | (b << 16) | (g << 8) | r);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const i = (y * gw + x) * 4;
      const a = src[i + 3] / 255;
      if (a < 0.02) continue;
      const r = src[i], g = src[i + 1], b = src[i + 2];
      // Colour strength: how far from grey (the wave's colour, not the page seen through its lens).
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
      const v = Math.sqrt(a) * Math.min(1, sat * 3);
      if (v < 0.04 + ((BAYER_4[y & 3][x & 3] + 0.5) / 16) * 0.7) continue;
      // Denser colour = deeper ink; the paler front keeps the vivid tones.
      const c = packed[Math.min(packed.length - 1, Math.floor((1 - v) * packed.length * 0.75))];
      const p0 = y * cell * W + x * cell;
      for (let yy = 0; yy < dot; yy++) for (let xx = 0; xx < dot; xx++) px[p0 + yy * W + xx] = c;
    }
  out.putImageData(img, 0, 0);
}

/** Runs the dot layer over the wave for as long as a sweep is on the page. */
function followWave(colors: readonly string[]) {
  const palette = colors.map(hex);
  bringCss();
  const out = document.createElement("canvas");
  out.setAttribute("data-dither-pixels", "");
  out.setAttribute("aria-hidden", "true");
  document.body.appendChild(out);
  const W = innerWidth, H = innerHeight;
  out.width = W; out.height = H;
  const octx = out.getContext("2d")!;
  const grid = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const t0 = performance.now();
  let started = false, endAt = 0;
  const step = () => {
    const band = document.querySelector<HTMLCanvasElement>("canvas[data-sweep-band]");
    const on = document.documentElement.hasAttribute("data-sweep");
    if (on) started = true;
    if (band && band.width) {
      try { pixelate(band, grid, octx, W, H, palette); } catch { /* a lost canvas: the wave plays alone */ }
    }
    // The wave fades out a little after the transition: the dots follow it, then leave.
    if (started && !on && !endAt) endAt = performance.now() + 1400;
    if ((endAt && performance.now() > endAt) || performance.now() - t0 > 15000) { out.remove(); return; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export type PixelSweepOptions = Omit<SweepOptions, "at" | "keep" | "under" | "span" | "above"> & { control: Element };

/**
 * The page turns behind the liquid-glass wave, with the Dither dots on top.
 * `false` when nothing plays (reduced motion, no WebGL2 or view transitions): turn the page yourself.
 */
export function pixelSweep({ control, from = "center", colors = ["#3a3a3a", "#5a5a5a", "#8a8a8a", "#b4b4b4"], ...rest }: PixelSweepOptions): boolean {
  // The wave's WebGL canvas is made on the first sweep. It is asked to keep its picture between
  // frames (preserveDrawingBuffer) so the dot layer can read it; its renderer is left as it is.
  const proto = HTMLCanvasElement.prototype as unknown as { getContext: (type: string, attrs?: Record<string, unknown>) => unknown };
  const original = proto.getContext;
  proto.getContext = function (this: HTMLCanvasElement, type: string, attrs?: Record<string, unknown>) {
    return original.call(this, type, type === "webgl2" ? { ...attrs, preserveDrawingBuffer: true } : attrs);
  };
  let played = false;
  try {
    played = sweepPage({ ...sweepFrom(control, from), colors, ...rest });
  } finally {
    proto.getContext = original;
  }
  if (played && !reduced()) followWave(colors ?? []);
  return played;
}

/**
 * A thin ring of fine dither dots out of a point (a toast that lands), in one ink (default: the
 * page's foreground), fading as it opens: quiet, so the page's own ripple does the talking.
 */
export function pixelRipple(at: { x: number; y: number }, { color, duration = 760, reach = 200 }: { color?: string; duration?: number; reach?: number } = {}) {
  if (reduced() || typeof document === "undefined") return;
  bringCss();
  const out = document.createElement("canvas");
  out.setAttribute("data-dither-pixels", "");
  out.setAttribute("aria-hidden", "true");
  document.body.appendChild(out);
  const W = innerWidth, H = innerHeight;
  out.width = W; out.height = H;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = color ?? (getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim() || "#0b0b0b");
  const cell = FINE_CELL, dot = FINE_DOT;
  const t0 = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    const e = 1 - Math.pow(1 - p, 3); // ease-out: quick out of the toast, soft at the end
    const R = 18 + e * reach, band = 10, fade = (1 - p) * 0.75;
    ctx.clearRect(0, 0, W, H);
    const x0 = Math.max(0, Math.floor((at.x - R - band) / cell)), x1 = Math.min(Math.ceil(W / cell), Math.ceil((at.x + R + band) / cell));
    const y0 = Math.max(0, Math.floor((at.y - R - band) / cell)), y1 = Math.min(Math.ceil(H / cell), Math.ceil((at.y + R + band) / cell));
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
        const d = Math.hypot(cx - at.x, (cy - at.y) * 1.6) - R; // flattened like the page's ripple
        const k = Math.max(0, 1 - Math.abs(d) / band) * fade;
        if (k <= (BAYER_4[y & 3][x & 3] + 0.5) / 16) continue;
        ctx.fillRect(x * cell, y * cell, dot, dot);
      }
    if (p < 1) requestAnimationFrame(step);
    else out.remove();
  };
  requestAnimationFrame(step);
}
