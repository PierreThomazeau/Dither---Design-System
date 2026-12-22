/* ------------------------------------------------------------------ *
 * Pixel shape: the one vocabulary every pixel animation shares.
 *
 * A shape is a signed distance field (SDF, negative inside), never a
 * bounding box. Pixels only ever exist inside the field: a cell is lit
 * when 0.5 − (d + noise) / band passes the Bayer 4×4 threshold, so the
 * edge is crisp where the grain is 0 and breaks into dither where the
 * grain rises (only where something happens: a junction, a front).
 * Same cell (1px, Pierre), same Bayer matrix, same timing words
 * (spring, easeInOut, easeIn) everywhere. At rest: antialiased, net.
 *
 * Slow motion: `<html data-slowmo>` divides every clock here by 4
 * (showcase toggle, to read a contour frame by frame).
 * ------------------------------------------------------------------ */

/** Cell size in CSS px (Pierre: 1px). */
export const SHAPE_CELL = 1;

let cellCache = { v: SHAPE_CELL, at: -1e9 };
/**
 * The live pixel size, from the `--pixel-cell` token (1 or 2 px; `<html data-pixel="2">` sets 2).
 * Read at most every 250 ms, so a toggle applies on the next frames.
 */
export function pixelCell() {
  if (typeof document === "undefined") return SHAPE_CELL;
  const now = performance.now();
  if (now - cellCache.at > 250) {
    const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pixel-cell"));
    cellCache = { v: v === 2 ? 2 : 1, at: now };
  }
  return cellCache.v;
}

export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer4 = (cx: number, cy: number) => BAYER4[(cy & 3) * 4 + (cx & 3)];

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of t through [a, b], clamped. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** The time at which easeInOut reaches `v`: to turn an animation around where it stands. */
export const easeInOutInverse = (v: number) => (v < 0.5 ? Math.cbrt(v / 4) : 1 - Math.cbrt(2 * (1 - v)) / 2);
export const easeIn = (t: number) => t * t * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
/** Overshoots a little, settles: 1 − e^(−6t)·cos(11t). */
export const spring = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-6 * t) * Math.cos(11 * t));

export function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* ---------------- fields ---------------- */

export interface RoundRect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Corner radius, clamped to half the short side (a pill / a circle). */
  r: number;
}

/** Rounded rectangle (border-radius included). */
export function sdRoundRect(px: number, py: number, b: RoundRect) {
  const hw = b.w / 2, hh = b.h / 2;
  const r = Math.min(b.r, hw, hh);
  const qx = Math.abs(px - (b.x + hw)) - (hw - r);
  const qy = Math.abs(py - (b.y + hh)) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

export const sdCircle = (px: number, py: number, cx: number, cy: number, r: number) => Math.hypot(px - cx, py - cy) - r;

/** Polynomial smooth min: the liquid bridge between two fields (k = 0: plain union). */
export function smin(a: number, b: number, k: number) {
  if (k <= 0) return Math.min(a, b);
  const h = clamp(0.5 + (0.5 * (b - a)) / k);
  return lerp(b, a, h) - k * h * (1 - h);
}

/** An element's real shape in viewport px: its box and its border-radius (top-left corner). */
export function shapeOf(el: Element): RoundRect {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const rad = parseFloat(cs.borderTopLeftRadius) || 0;
  return { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(rad, r.width / 2, r.height / 2) };
}

/* ---------------- clock, motion ---------------- */

export function reducedMotion() {
  return typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 4 under the showcase's slow-motion toggle, else 1. */
export function slowFactor() {
  if (typeof document === "undefined") return 1;
  const v = document.documentElement.getAttribute("data-slowmo");
  if (v === null) return 1;
  return Number(v) > 1 ? Number(v) : 4; // a number for QA captures, else ×4
}

/** ms of animation time elapsed since start, honouring slow motion live. */
export function animClock() {
  let last = performance.now();
  let t = 0;
  return (now: number) => {
    t += Math.min(64, now - last) / slowFactor();
    last = now;
    return t;
  };
}

/* ---------------- colour ---------------- */

export type RGB = [number, number, number];
const probe = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d", { willReadFrequently: true }) : null;

/** Any CSS colour, `var(--x)` or `--x` (read on `host`) → rgb. */
export function toRgb(value: string, host: Element = typeof document !== "undefined" ? document.documentElement : (null as never)): RGB {
  let v = value.trim();
  if (v.startsWith("--")) v = `var(${v})`;
  if (v.startsWith("var(")) {
    const name = v.slice(4, -1).split(",")[0].trim();
    v = getComputedStyle(host).getPropertyValue(name).trim() || "#808080";
  }
  const [r, g, b] = toRgba(v);
  return [r, g, b];
}

export type RGBA = [number, number, number, number];
const parsed = new Map<string, RGBA>();
/** Any CSS colour (oklab, color-mix results, translucent…) as r, g, b (0–255) and alpha (0–1), by painting it. */
export function toRgba(css: string): RGBA {
  if (!probe) return [128, 128, 128, 1];
  const known = parsed.get(css);
  if (known) return known;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#808080";
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  const out: RGBA = [r, g, b, a / 255];
  if (parsed.size > 500) parsed.clear();
  parsed.set(css, out);
  return out;
}

export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Packed ABGR for a Uint32 view of ImageData (little endian). */
export const pack = (c: RGB, a = 1) => (((a * 255) & 255) << 24) | ((c[2] & 255) << 16) | ((c[1] & 255) << 8) | (c[0] & 255);

/** Is this computed colour visible at all? */
export const isPainted = (c: string) => !!c && c !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(c);

/* ---------------- raster ---------------- */

export interface FieldRaster {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  img: ImageData;
  buf: Uint32Array;
  dpr: number;
  /** CSS size. */
  w: number;
  h: number;
}

export function makeRaster(canvas: HTMLCanvasElement, w: number, h: number, dpr = Math.min(2, window.devicePixelRatio || 1)): FieldRaster {
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(canvas.width, canvas.height);
  return { canvas, ctx, img, buf: new Uint32Array(img.data.buffer), dpr, w, h };
}

/**
 * Draws one field. `sdf(x, y)` in the raster's CSS px. `grain(x, y)` 0…1 (0 = net). When `net`
 * the field is drawn per device pixel with antialiasing; otherwise per pixelCell() with the Bayer
 * edge (band 1 + 7·grain px, noise 4.5·grain px, reseeded every 70 ms of `clock`).
 * `color(x, y, cx, cy)` returns a packed colour (alpha ignored, coverage wins).
 */
export function drawField(
  r: FieldRaster,
  o: {
    sdf: (x: number, y: number) => number;
    grain: (x: number, y: number) => number;
    color: (x: number, y: number, cx: number, cy: number) => number;
    net: boolean;
    clock: number;
    /** Rows to scan, CSS px (default all). */
    y0?: number;
    y1?: number;
    clear?: boolean;
  },
) {
  const { buf, dpr } = r;
  const PW = r.canvas.width, PH = r.canvas.height;
  if (o.clear !== false) buf.fill(0);
  const seed = Math.floor(o.clock / 70);
  const py0 = Math.max(0, Math.floor((o.y0 ?? 0) * dpr)), py1 = Math.min(PH, Math.ceil((o.y1 ?? r.h) * dpr));
  if (o.net) {
    for (let py = py0; py < py1; py++) {
      const y = (py + 0.5) / dpr;
      const row = py * PW;
      for (let px = 0; px < PW; px++) {
        const x = (px + 0.5) / dpr;
        const d = o.sdf(x, y);
        if (d > 1) continue;
        const a = clamp(0.5 - d * dpr);
        if (a <= 0) continue;
        buf[row + px] = (o.color(x, y, x, y) & 0xffffff) | (((a * 255) & 255) << 24);
      }
    }
    return;
  }
  const cell = pixelCell(), cd = cell * dpr;
  const cy0 = Math.floor(py0 / cd), cy1 = Math.ceil(py1 / cd), cols = Math.ceil(PW / cd);
  for (let cy = cy0; cy < cy1; cy++) {
    const y = (cy + 0.5) * cell;
    for (let cx = 0; cx < cols; cx++) {
      const x = (cx + 0.5) * cell;
      const d = o.sdf(x, y);
      if (d > 26) continue;
      const g = o.grain(x, y);
      // 1px cells: a tighter band than the 3px prototype (1 + 12g / 8g), or the edge reads as fuzz.
      const band = 1 + 7 * g, jitter = 4.5 * g;
      const n = (hash(cx, cy, seed) - 0.5) * 2 * jitter;
      if (0.5 - (d + n) / band <= bayer4(cx, cy)) continue;
      const c = o.color(x, y, cx, cy) | (255 << 24);
      const X0 = Math.round(cx * cd), Y0 = Math.round(cy * cd), X1 = Math.min(PW, Math.round((cx + 1) * cd)), Y1 = Math.min(PH, Math.round((cy + 1) * cd));
      for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) buf[Y * PW + X] = c;
    }
  }
}

/** One stray cell, only where the field left the raster empty. */
export function plotCell(r: FieldRaster, x: number, y: number, color: number) {
  const cell = pixelCell(), cd = cell * r.dpr, PW = r.canvas.width, PH = r.canvas.height;
  const X0 = Math.round(Math.floor(x / cell) * cd), Y0 = Math.round(Math.floor(y / cell) * cd);
  for (let Y = Y0; Y < Y0 + cd; Y++)
    for (let X = X0; X < X0 + cd; X++) if (X >= 0 && X < PW && Y >= 0 && Y < PH && !(r.buf[Y * PW + X] >>> 24)) r.buf[Y * PW + X] = color | (255 << 24);
}

export const flush = (r: FieldRaster) => r.ctx.putImageData(r.img, 0, 0);
