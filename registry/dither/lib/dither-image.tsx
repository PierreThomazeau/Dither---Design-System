"use client";

import * as React from "react";

import { DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";
import { runDitherStep, stopDitherStep } from "@/registry/dither/lib/organic-dither";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * Dither images: a library of abstract compositions (soft, blurred
 * colour bands and glows, painted from the design tokens), or any image
 * you pass as `src`, rendered through the Dither grid.
 *
 *  - "dots":  one 2px dot per 4px cell, coloured by the image and
 *             thresholded (Bayer 4×4) by its brightness: dark areas thin
 *             out to nothing, bright colour packs dense.
 *  - "pixel": contiguous 2px pixels (each one system dot), same threshold,
 *             colours posterised (6 levels, ordered dither): a crisp print.
 * Every dot is the system dot (2px, DITHER_DOT), like the organic tile.
 *
 * The source is painted at grid resolution (one sample per cell), so it
 * is cheap enough to drift slowly; rendering shares the dither rAF loop,
 * pauses off-screen and stays still under reduced motion.
 * ------------------------------------------------------------------ */

export type DitherImageMode = "dots" | "pixel";
/** "auto" follows the theme (dark ground in dark mode, light in light mode). */
export type DitherImageGround = "dark" | "light" | "auto";

type Band = {
  /** CSS custom property of the colour. */
  color: string;
  /** Position across the composition, 0–1. */
  at: number;
  /** Thickness and blur, as a share of the diagonal. */
  width: number;
  blur: number;
  /** Wave amplitude (share of the diagonal) and frequency. */
  amp?: number;
  freq?: number;
  phase?: number;
  alpha?: number;
};

type Glow = { color: string; x: number; y: number; r: number; alpha?: number };

export type AbstractPreset = {
  label: string;
  /** Rotation of the bands, radians (0 = horizontal). */
  angle: number;
  bands: Band[];
  glows?: Glow[];
  /** Flat image colour behind the composition (the empty cells), never a neutral. */
  ground?: string;
};

/* Only five image colours (`--image-*`), combined differently in each preset (dominant colour, partners,
   proportions and shape), so the library reads as one palette with eight moods. */
export const abstractPresets = {
  // ember dominant, orchid and a thin sky edge.
  ember: {
    label: "Ember",
    ground: "--image-indigo",
    angle: -0.52,
    bands: [
      { color: "--image-ember", at: 0.46, width: 0.24, blur: 0.1, amp: 0.025, freq: 1.2 },
      { color: "--image-orchid", at: 0.66, width: 0.16, blur: 0.09, amp: 0.03, freq: 1.6, phase: 2.1, alpha: 0.85 },
      { color: "--image-sky", at: 0.8, width: 0.06, blur: 0.05, amp: 0.02, freq: 1.4, phase: 1.3, alpha: 0.8 },
    ],
    glows: [{ color: "--image-ember", x: 0.15, y: 0.25, r: 0.3, alpha: 0.5 }],
  },
  // teal deep, sky light, indigo underneath.
  lagoon: {
    label: "Lagoon",
    ground: "--image-orchid",
    angle: 0.32,
    bands: [
      { color: "--image-teal", at: 0.4, width: 0.26, blur: 0.12, amp: 0.04, freq: 1.1 },
      { color: "--image-sky", at: 0.58, width: 0.12, blur: 0.07, amp: 0.03, freq: 1.5, phase: 0.8 },
      { color: "--image-indigo", at: 0.78, width: 0.22, blur: 0.11, amp: 0.03, freq: 0.9, phase: 2 },
    ],
  },
  // indigo night, orchid haze, a low ember horizon.
  dusk: {
    label: "Dusk",
    ground: "--image-teal",
    angle: -0.08,
    bands: [
      { color: "--image-indigo", at: 0.34, width: 0.3, blur: 0.14, amp: 0.025, freq: 0.9 },
      { color: "--image-orchid", at: 0.6, width: 0.16, blur: 0.1, amp: 0.03, freq: 1.2, phase: 1.1 },
      { color: "--image-ember", at: 0.76, width: 0.07, blur: 0.06, amp: 0.02, freq: 1.4, phase: 2.4, alpha: 0.9 },
    ],
  },
  // Tall curtains: sky and teal waving, a orchid crest.
  aurora: {
    label: "Aurora",
    ground: "--image-indigo",
    angle: 0.05,
    bands: [
      { color: "--image-sky", at: 0.34, width: 0.1, blur: 0.07, amp: 0.08, freq: 1.8, alpha: 0.9 },
      { color: "--image-teal", at: 0.44, width: 0.16, blur: 0.09, amp: 0.07, freq: 1.5, phase: 0.6 },
      { color: "--image-orchid", at: 0.58, width: 0.08, blur: 0.07, amp: 0.08, freq: 1.3, phase: 1.9, alpha: 0.85 },
    ],
  },
  // All five as thin parallel stripes, in order.
  prism: {
    label: "Prism",
    ground: "--image-teal",
    angle: -0.82,
    bands: [
      { color: "--image-sky", at: 0.36, width: 0.08, blur: 0.04, amp: 0.015, freq: 1.2 },
      { color: "--image-indigo", at: 0.45, width: 0.08, blur: 0.04, amp: 0.015, freq: 1.2, phase: 0.4 },
      { color: "--image-orchid", at: 0.54, width: 0.08, blur: 0.04, amp: 0.015, freq: 1.2, phase: 0.8 },
      { color: "--image-ember", at: 0.63, width: 0.08, blur: 0.04, amp: 0.015, freq: 1.2, phase: 1.2 },
      { color: "--image-teal", at: 0.72, width: 0.08, blur: 0.04, amp: 0.015, freq: 1.2, phase: 1.6 },
    ],
  },
  // Clouds, not bands: orchid and indigo glows, a small sky star.
  nebula: {
    label: "Nebula",
    ground: "--image-teal",
    angle: 0,
    bands: [{ color: "--image-indigo", at: 0.64, width: 0.3, blur: 0.15, amp: 0.05, freq: 0.8, alpha: 0.6 }],
    glows: [
      { color: "--image-orchid", x: 0.32, y: 0.42, r: 0.32 },
      { color: "--image-indigo", x: 0.66, y: 0.58, r: 0.38 },
      { color: "--image-sky", x: 0.78, y: 0.28, r: 0.16, alpha: 0.85 },
    ],
  },
  // Duotone, near vertical: sky against ember.
  tide: {
    label: "Tide",
    ground: "--image-indigo",
    angle: 1.32,
    bands: [
      { color: "--image-sky", at: 0.36, width: 0.24, blur: 0.11, amp: 0.05, freq: 1.2 },
      { color: "--image-ember", at: 0.66, width: 0.18, blur: 0.09, amp: 0.05, freq: 1.4, phase: 1 },
    ],
  },
  // A ember sun with a orchid halo over a teal ground.
  flare: {
    label: "Flare",
    ground: "--image-indigo",
    angle: -0.3,
    bands: [{ color: "--image-teal", at: 0.8, width: 0.14, blur: 0.08, amp: 0.03, freq: 1.2, alpha: 0.8 }],
    glows: [
      { color: "--image-orchid", x: 0.46, y: 0.56, r: 0.5, alpha: 0.45 },
      { color: "--image-ember", x: 0.42, y: 0.58, r: 0.34 },
      { color: "--image-sky", x: 0.86, y: 0.22, r: 0.14, alpha: 0.6 },
    ],
  },
} satisfies Record<string, AbstractPreset>;

export type AbstractPresetName = keyof typeof abstractPresets;
export const abstractPresetNames = Object.keys(abstractPresets) as AbstractPresetName[];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

type Palette = { ground: string; mode: "dark" | "light"; colors: Map<string, string>; fill?: [number, number, number] };

/** Reads the token colours from the element (so light / dark follow) and picks the ground. */
function readPalette(el: Element, preset: AbstractPreset | null, ground: DitherImageGround): Palette {
  const cs = getComputedStyle(el);
  const colors = new Map<string, string>();
  for (const b of [...(preset?.bands ?? []), ...(preset?.glows ?? [])]) {
    if (!colors.has(b.color)) colors.set(b.color, cs.getPropertyValue(b.color).trim() || "#888");
  }
  // The darkest / lightest neutral of the current theme, whichever mode the page is in.
  const bg = cs.getPropertyValue("--background").trim();
  const fg = cs.getPropertyValue("--foreground").trim();
  const lum = (c: string) => {
    const m = /^#([0-9a-f]{6})$/i.exec(c);
    if (!m) return 0.5;
    const n = parseInt(m[1], 16);
    return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255;
  };
  const [dark, light] = lum(bg) < lum(fg) ? [bg, fg] : [fg, bg];
  const mode = ground === "auto" ? (lum(bg) < 0.5 ? "dark" : "light") : ground;
  const neutral = parseColor((mode === "dark" ? dark : light) || (mode === "dark" ? "#0b0b0b" : "#fafafa"));
  // The ground is never plain black or white: the neutral tinted with the composition's own colours
  // (a deep ink in dark, a pale wash in light), so the empty cells belong to the image.
  const tones = [...colors.values()].map(parseColor);
  const avg = tones.length ? ([0, 1, 2].map((k) => tones.reduce((a, c) => a + c[k], 0) / tones.length) as [number, number, number]) : neutral;
  const k = mode === "dark" ? 0.2 : 0.14;
  const tint = neutral.map((n, i) => Math.round(n + (avg[i] - n) * k));
  const fillRaw = preset?.ground ? cs.getPropertyValue(preset.ground).trim() : "";
  return { ground: `rgb(${tint.join(",")})`, mode, colors, fill: fillRaw ? parseColor(fillRaw) : undefined };
}

/** Paints the abstract composition at grid resolution (gw × gh), time `t` in seconds. */
function paintPreset(ctx: CanvasRenderingContext2D, gw: number, gh: number, preset: AbstractPreset, pal: Palette, t: number, seed: number) {
  const D = Math.hypot(gw, gh);
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 0, gw, gh);
  // Dark: colours add up like light. Light: plain overlap (multiply muddied overlapping colours to grey-black).
  ctx.globalCompositeOperation = pal.mode === "dark" ? "lighter" : "source-over";
  ctx.translate(gw / 2, gh / 2);
  ctx.rotate(preset.angle);
  ctx.lineCap = "round";
  for (const [i, b] of preset.bands.entries()) {
    const ph = (b.phase ?? 0) + seed * 1.7 + i * 0.3;
    ctx.globalAlpha = b.alpha ?? 1;
    ctx.strokeStyle = pal.colors.get(b.color)!;
    ctx.lineWidth = b.width * D;
    ctx.filter = `blur(${Math.max(1, b.blur * D)}px)`;
    ctx.beginPath();
    const y0 = (b.at - 0.5) * D;
    for (let x = -D * 0.75; x <= D * 0.75; x += Math.max(2, D / 120)) {
      const u = (x / D) * Math.PI * 2;
      const y = y0 + Math.sin(u * (b.freq ?? 1) + ph + t * 0.25) * (b.amp ?? 0) * D + Math.sin(u * (b.freq ?? 1) * 2.3 + ph * 1.6 - t * 0.17) * (b.amp ?? 0) * 0.4 * D;
      if (x === -D * 0.75) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = "none";
  for (const [i, g] of (preset.glows ?? []).entries()) {
    const x = (g.x + Math.sin(t * 0.13 + i * 2 + seed) * 0.03) * gw;
    const y = (g.y + Math.cos(t * 0.11 + i * 1.3 + seed) * 0.03) * gh;
    const r = g.r * D;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, pal.colors.get(g.color)!);
    grad.addColorStop(1, "transparent");
    ctx.globalAlpha = g.alpha ?? 1;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, gw, gh);
  }
  ctx.restore();
}

function parseColor(c: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (m) {
    const n = parseInt(m[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  const r = /rgba?\(([^)]+)\)/.exec(c);
  if (r) {
    const [a, b, d] = r[1].split(/[\s,/]+/).map(Number);
    return [a, b, d];
  }
  return [11, 11, 11];
}

/**
 * Renders the grid samples (`src`, gw × gh RGBA) into `out` (w × h pixels, RGBA) as dots or pixels.
 * Writing pixels directly keeps tens of thousands of cells cheap.
 */
function rasterize(src: Uint8ClampedArray, gw: number, gh: number, out: ImageData, cell: number, mode: DitherImageMode, ground: "dark" | "light", groundRgb: [number, number, number], dot: [number, number], palette: [number, number, number][] = [], fill?: [number, number, number]) {
  const { width: w, height: h, data } = out;
  const px = new Uint32Array(data.buffer);
  const pack = (r: number, g: number, b: number) => (255 << 24) | (b << 16) | (g << 8) | r;
  // Between the dots, a soft wash of the composition over the tinted ground (not a flat fill).
  const wash = ground === "dark" ? 0.32 : 0.36;
  const [gr, gg, gb] = groundRgb;
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const i = (gy * gw + gx) * 4;
      let r = src[i], g = src[i + 1], b = src[i + 2];
      let bg = pack((gr + (r - gr) * wash) | 0, (gg + (g - gg) * wash) | 0, (gb + (b - gb) * wash) | 0);
      if (palette.length) {
        // Presets: flat, saturated colour. Each cell takes the nearest token colour at full strength
        // (no blended, greyed mixes); its strength sets how solid the field is and where dots go.
        const t = Math.min(1, (ground === "dark" ? Math.max(r, g, b) - Math.max(gr, gg, gb) : Math.max(gr, gg, gb) - Math.min(r, g, b)) / 170);
        let best = palette[0], bd = Infinity, second = palette[0], bd2 = Infinity;
        for (const c of palette) {
          const d = (gr + (c[0] - gr) * t - r) ** 2 + (gg + (c[1] - gg) * t - g) ** 2 + (gb + (c[2] - gb) * t - b) ** 2;
          if (d < bd) (bd2 = bd), (second = best), (bd = d), (best = c);
          else if (d < bd2) (bd2 = d), (second = c);
        }
        // Where two colours meet, the edge is dithered (Bayer) instead of a staircase.
        const near = Math.sqrt(bd) / Math.max(1, Math.sqrt(bd) + Math.sqrt(bd2));
        const e = Math.min(1, Math.max(0, (near - 0.3) / 0.2));
        if ((BAYER[(gy & 3) * 4 + (gx & 3)] + 0.5) / 16 < e * e * (3 - 2 * e) * 0.5) best = second;
        const f = Math.min(1, Math.max(0, (t - 0.18) / 0.5));
        const solid = f * f * (3 - 2 * f);
        if (fill) {
          // A flat ground: each cell is either the ground or the field colour,
          // dithered at the boundary (never a blend of the two).
          const c = (BAYER[(gy & 3) * 4 + (gx & 3)] + 0.5) / 16 < solid ? best : fill;
          bg = pack(c[0], c[1], c[2]);
        } else bg = pack((gr + (best[0] - gr) * solid) | 0, (gg + (best[1] - gg) * solid) | 0, (gb + (best[2] - gb) * solid) | 0);
        // Dots: the same colour, lighter on dark grounds, deeper on light ones (a print, not a wash).
        const th = (BAYER[(gy & 3) * 4 + (gx & 3)] + 0.5) / 16;
        for (let y = gy * cell; y < (gy + 1) * cell && y < h; y++) {
          const row = y * w;
          for (let x = gx * cell; x < (gx + 1) * cell && x < w; x++) px[row + x] = bg;
        }
        if (t < 0.06 + th * 0.85) continue;
        const k = ground === "dark" ? 0.45 : -0.38;
        const shade = (c: number) => (k > 0 ? c + (255 - c) * k : c * (1 + k));
        let dr = shade(best[0]), dg = shade(best[1]), db = shade(best[2]);
        if (mode === "pixel") {
          const q = (c: number) => Math.min(255, Math.round(Math.floor((c / 255) * 5 + th) * 51));
          (dr = q(dr)), (dg = q(dg)), (db = q(db));
        }
        const color = pack(dr | 0, dg | 0, db | 0);
        const size = mode === "dots" ? dot[0] : cell;
        const ox = gx * cell + ((cell - size) >> 1), oy = gy * cell + ((cell - size) >> 1);
        for (let y = oy; y < oy + size && y < h; y++) {
          const row = y * w;
          for (let x = ox; x < ox + size && x < w; x++) px[row + x] = color;
        }
        continue;
      }
      for (let y = gy * cell; y < (gy + 1) * cell && y < h; y++) {
        const row = y * w;
        for (let x = gx * cell; x < (gx + 1) * cell && x < w; x++) px[row + x] = bg;
      }
      const th = (BAYER[(gy & 3) * 4 + (gx & 3)] + 0.5) / 16;
      const v = ground === "dark" ? Math.max(r, g, b) / 255 : 1 - Math.min(r, g, b) / 255;
      if (v < 0.04 + th * 0.9) continue;
      // Dots grow with brightness; pixels fill the whole cell (blocks merge into a crisp print).
      const size = mode === "dots" ? Math.round(dot[0] + (dot[1] - dot[0]) * Math.min(1, v)) : cell;
      if (ground === "dark") {
        // Brighten so colour reads on the dark ground.
        const k = (255 * (0.62 + 0.38 * v)) / Math.max(1, r, g, b);
        r = Math.min(255, r * k);
        g = Math.min(255, g * k);
        b = Math.min(255, b * k);
      } else {
        // Light ground: the ink is the colour itself, a little deeper so 2px dots read on the pale wash.
        r = Math.max(0, gr + (r - gr) * 1.18);
        g = Math.max(0, gg + (g - gg) * 1.18);
        b = Math.max(0, gb + (b - gb) * 1.18);
      }
      if (mode === "pixel") {
        // Posterise to 6 levels per channel, ordered-dithered.
        const q = (c: number) => Math.min(255, Math.round(Math.floor((c / 255) * 5 + th) * 51));
        r = q(r);
        g = q(g);
        b = q(b);
      }
      const color = pack(r | 0, g | 0, b | 0);
      const ox = gx * cell + ((cell - size) >> 1);
      const oy = gy * cell + ((cell - size) >> 1);
      for (let y = oy; y < oy + size && y < h; y++) {
        const row = y * w;
        for (let x = ox; x < ox + size && x < w; x++) px[row + x] = color;
      }
    }
  }
}

/** Draws an image into the grid canvas with object-fit: cover. */
function paintImage(ctx: CanvasRenderingContext2D, gw: number, gh: number, img: HTMLImageElement, pal: Palette) {
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 0, gw, gh);
  const s = Math.max(gw / img.naturalWidth, gh / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.drawImage(img, (gw - w) / 2, (gh - h) / 2, w, h);
}

export interface DitherImageOptions {
  preset?: AbstractPresetName;
  /** Your own image instead of a preset (same origin, or CORS-enabled). */
  src?: string;
  mode?: DitherImageMode;
  ground?: DitherImageGround;
  /** Grid cell in px. */
  cell?: number;
  /** Dot size range in px ("dots" mode). */
  dot?: [number, number];
  seed?: number;
}

/**
 * Renders a still to a new canvas (e.g. to download it). `el` gives the theme to read tokens from.
 * Returns a promise because `src` images have to load first.
 */
export async function renderDitherImage(el: Element, width: number, height: number, opts: DitherImageOptions & { time?: number } = {}) {
  const { preset = "ember", src, mode = "dots", ground = "auto", cell = DITHER_CELL, dot = [DITHER_DOT, DITHER_DOT], seed = 0, time = 0 } = opts;
  const p = src ? null : abstractPresets[preset];
  const pal = readPalette(el, p, ground);
  // Pixel mode: contiguous 2px pixels (one system dot each); dots mode: one dot per grid cell.
  const pitch = mode === "pixel" ? dot[1] : cell;
  const gw = Math.ceil(width / pitch), gh = Math.ceil(height / pitch);
  const grid = document.createElement("canvas");
  grid.width = gw;
  grid.height = gh;
  const g = grid.getContext("2d", { willReadFrequently: true })!;
  if (src) paintImage(g, gw, gh, await loadImage(src), pal);
  else paintPreset(g, gw, gh, p!, pal, time, seed);
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const o = out.getContext("2d")!;
  const img = o.createImageData(width, height);
  rasterize(g.getImageData(0, 0, gw, gh).data, gw, gh, img, pitch, mode, pal.mode, parseColor(pal.ground), dot, src ? [] : [...pal.colors.values()].map(parseColor), src ? undefined : pal.fill);
  o.putImageData(img, 0, 0);
  return out;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export interface DitherImageProps extends DitherImageOptions, Omit<React.ComponentProps<"div">, "children"> {
  /** Slow drift of the composition (presets only). Still under reduced motion. */
  animated?: boolean;
}

/** An abstract image (or your `src`) through the Dither grid. Fills its box; give it a size or an aspect ratio. */
function DitherImage({
  preset = "ember",
  src,
  mode = "dots",
  ground = "auto",
  cell = DITHER_CELL,
  dot = [DITHER_DOT, DITHER_DOT],
  seed = 0,
  animated = true,
  className,
  style,
  ...props
}: DitherImageProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [dotMin, dotMax] = dot;

  React.useEffect(() => {
    const host = hostRef.current, canvas = canvasRef.current;
    if (!host || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const p = src ? null : abstractPresets[preset];
    const pitch = mode === "pixel" ? dotMax : cell;
    const grid = document.createElement("canvas");
    const g = grid.getContext("2d", { willReadFrequently: true })!;
    const ctx = canvas.getContext("2d")!;
    let pal = readPalette(host, p, ground);
    let img: HTMLImageElement | null = null;
    let out: ImageData | null = null;
    let gw = 0, gh = 0;
    let visible = false;
    let last = 0;
    const t0 = performance.now();

    const draw = (now: number) => {
      if (!out || (!p && !img)) return;
      if (img) paintImage(g, gw, gh, img, pal);
      else paintPreset(g, gw, gh, p!, pal, animated && !reduced ? (now - t0) / 1000 : 0, seed);
      rasterize(g.getImageData(0, 0, gw, gh).data, gw, gh, out, pitch, mode, pal.mode, parseColor(pal.ground), [dotMin, dotMax], img ? [] : [...pal.colors.values()].map(parseColor), img ? undefined : pal.fill);
      ctx.putImageData(out, 0, 0);
    };

    const resize = () => {
      const r = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      canvas.width = w;
      canvas.height = h;
      gw = Math.ceil(w / pitch);
      gh = Math.ceil(h / pitch);
      grid.width = gw;
      grid.height = gh;
      out = ctx.createImageData(w, h);
      draw(performance.now());
    };

    // ~24 fps drift on the shared dither loop, only while visible.
    const step = (now: number) => {
      if (!visible) return false;
      if (now - last > 42) {
        last = now;
        draw(now);
      }
      return true;
    };
    const live = animated && !reduced && !src;

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && live) runDitherStep(step);
    });
    io.observe(host);
    // Theme switch: re-read the tokens.
    const mo = new MutationObserver(() => {
      pal = readPalette(host, p, ground);
      draw(performance.now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });

    if (src) {
      loadImage(src)
        .then((i) => {
          img = i;
          draw(performance.now());
        })
        .catch(() => {});
    }
    resize();

    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      stopDitherStep(step);
    };
  }, [preset, src, mode, ground, cell, dotMin, dotMax, seed, animated]);

  const label = src ? "Dithered image" : `${abstractPresets[preset].label} abstract image`;
  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={label}
      data-slot="dither-image"
      className={cn("relative overflow-hidden", className)}
      style={style}
      {...props}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full [image-rendering:pixelated]" />
    </div>
  );
}

export { DitherImage };
