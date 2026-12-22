"use client";

import {
  animClock,
  bayer4,
  clamp,
  easeInOut,
  easeInOutInverse,
  hash,
  isPainted,
  reducedMotion,
  type RGB,
  sdRoundRect,
  shapeOf,
  pixelCell,
  toRgb,
} from "@/registry/dither/lib/pixel-shape";

/* ------------------------------------------------------------------ *
 * erodeElement: an element appears or disappears through its REAL
 * shape (its rounded rect, from border-radius), never its bounding box.
 * The element itself is masked, cell by cell (1px): an offset grows on
 * its SDF, from the contour inward, or from the point of interaction
 * outward, and only the front is dithered (Bayer + noise); the inside
 * stays net. A few stray cells leave from the real edge, in the
 * element's own colours. "in" plays it backwards. At the end the mask
 * is removed: net, no residue. Honours slow motion ×4.
 * One erosion per element: a new one takes over from the running one
 * where it stands (a panel reopened while it closes grows back).
 * ------------------------------------------------------------------ */

let lastPointer: { x: number; y: number; t: number } | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", (e) => (lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() }), { capture: true, passive: true });
}

/** The latest press if it was inside `r` less than 1.5 s ago. */
export function recentPress(r: DOMRect) {
  const p = lastPointer;
  if (!p || performance.now() - p.t > 1500) return null;
  return p.x >= r.left - 8 && p.x <= r.right + 8 && p.y >= r.top - 8 && p.y <= r.bottom + 8 ? { x: p.x, y: p.y } : null;
}

export interface ErodeOptions {
  mode: "out" | "in";
  /** ms at normal speed (× slow motion). */
  duration?: number;
  /** The element whose shape counts (default: `el` or its first child if `el` is a bare wrapper). */
  shape?: Element;
  /** Erode from this viewport point (a click) instead of from the contour. "auto": the recent press inside, if any. */
  from?: { x: number; y: number } | "contour" | "auto";
  /** Stray cells (few). */
  strays?: number;
  /** With a point: "eat" makes a hole there that spreads (a delete); "grow" makes the shape
   *  grow out of it and shrink back into it (a panel from its trigger). Default "eat". */
  anchor?: "eat" | "grow";
  /** 0…1 each frame. */
  onProgress?: (t: number) => void;
}

function clearMask(el: HTMLElement) {
  for (const p of ["mask-image", "mask-size", "mask-repeat"]) {
    el.style.removeProperty(p);
    el.style.removeProperty(`-webkit-${p}`);
  }
}

type Stray = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string };

function palette(el: Element): string[] {
  const cs = getComputedStyle(el);
  const pick: string[] = [];
  if (isPainted(cs.backgroundColor)) pick.push(cs.backgroundColor);
  if (isPainted(cs.borderTopColor) && parseFloat(cs.borderTopWidth) > 0) pick.push(cs.borderTopColor);
  pick.push(cs.color || "--foreground");
  if (pick.length < 2) pick.push("--border-strong");
  return pick.map((c) => {
    const [r, g, b]: RGB = toRgb(c, el);
    return `rgb(${r},${g},${b})`;
  });
}

/** The erosion running on an element: how far it is (0 = whole, 1 = gone) and how to stop it. */
const running = new WeakMap<HTMLElement, { gone: () => number; stop: () => void }>();

/** Is an erosion running on this element right now? */
export const isEroding = (el: HTMLElement) => running.has(el);

export function erodeElement(el: HTMLElement, o: ErodeOptions): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  const shapeEl = o.shape ?? (el.firstElementChild && getComputedStyle(el).backgroundColor === "rgba(0, 0, 0, 0)" ? el.firstElementChild : el);
  const box = el.getBoundingClientRect();
  // Take over from the erosion in progress, if any: start from where it stands.
  const previous = running.get(el);
  const from = previous ? previous.gone() : o.mode === "out" ? 0 : 1;
  previous?.stop();
  if (!box.width || !box.height) {
    // Nothing to play: never leave a mask behind.
    clearMask(el);
    el.style.opacity = o.mode === "out" ? "0" : "";
    return Promise.resolve();
  }
  if (reducedMotion()) {
    clearMask(el);
    return new Promise((done) => {
      const a = el.animate(o.mode === "out" ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: "forwards" });
      // Kept after an "out": the next "in" has to lift the opacity it holds.
      running.set(el, { gone: () => (o.mode === "out" ? 1 : 0), stop: () => { running.delete(el); a.cancel(); done(); } });
      a.onfinish = () => {
        if (o.mode === "in") {
          running.delete(el);
          a.cancel();
        }
        o.onProgress?.(1);
        done();
      };
    });
  }

  const s = shapeOf(shapeEl);
  // Shape in the element's local px.
  const shape = { x: s.x - box.left, y: s.y - box.top, w: s.w, h: s.h, r: s.r };
  const W = Math.ceil(box.width), H = Math.ceil(box.height);
  const point = o.from === "contour" ? null : o.from && o.from !== "auto" ? o.from : recentPress(box);
  const origin = point ? { x: point.x - box.left, y: point.y - box.top } : null;
  const inner = Math.min(shape.w, shape.h) / 2; // deepest point from the contour
  const far = origin ? Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - origin.x, y - origin.y))) : 0;

  // Mask canvas at CSS px (cell 1px).
  const mask = document.createElement("canvas");
  mask.width = W;
  mask.height = H;
  const mctx = mask.getContext("2d")!;
  const img = mctx.createImageData(W, H);
  const a32 = new Uint32Array(img.data.buffer);
  el.style.maskSize = `${W}px ${H}px`;
  el.style.maskRepeat = "no-repeat";
  el.style.webkitMaskSize = `${W}px ${H}px`;
  el.style.webkitMaskRepeat = "no-repeat";

  // Strays: a fixed canvas on <body>, so they outlive the element.
  const pad = 90;
  const fx = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  fx.width = (W + pad * 2) * dpr;
  fx.height = (H + pad * 2) * dpr;
  fx.setAttribute("aria-hidden", "true");
  Object.assign(fx.style, { position: "fixed", left: `${box.left - pad}px`, top: `${box.top - pad}px`, width: `${W + pad * 2}px`, height: `${H + pad * 2}px`, pointerEvents: "none", zIndex: "90" });
  document.body.appendChild(fx);
  const fctx = fx.getContext("2d")!;
  fctx.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
  const colors = palette(shapeEl);
  const budget = o.strays ?? Math.round(Math.min(60, 18 + (W + H) / 12));
  let spawned = 0;
  const strays: Stray[] = [];

  const total = o.duration ?? 900;
  const clock = animClock();
  const start = (o.mode === "out" ? easeInOutInverse(from) : easeInOutInverse(1 - from)) * total;
  let gone = from;

  /** The eroding field at time T (0 = whole, 1 = gone). Negative = still there. */
  const field = (x: number, y: number, T: number) => {
    const d = sdRoundRect(x, y, shape);
    if (!origin) return d + T * inner * 1.2;
    const dist = Math.hypot(x - origin.x, y - origin.y);
    return o.anchor === "grow"
      ? Math.max(d + T * inner * 0.35, dist - (1 - T) * far * 1.05)
      : Math.max(d + T * inner * 0.35, T * far * 1.05 - dist);
  };

  // Coming in: hidden until the first frame paints its mask (a take-over keeps the mask it has).
  if (o.mode === "in") {
    if (!previous) {
      el.style.maskImage = "linear-gradient(transparent, transparent)";
      el.style.webkitMaskImage = "linear-gradient(transparent, transparent)";
    }
    el.style.opacity = "";
  }

  return new Promise((done) => {
    let last = 0;
    let handed = false;
    let raf = 0;
    const me = {
      gone: () => gone,
      stop: () => {
        running.delete(el);
        cancelAnimationFrame(raf);
        fx.remove();
        done();
      },
    };
    running.set(el, me);
    const frame = (now: number) => {
      const t = start + clock(now);
      const k = clamp(t / total);
      const T = o.mode === "out" ? easeInOut(k) : 1 - easeInOut(k);
      gone = T;
      const seed = Math.floor(t / 70);
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;

      if (k < 1) {
        a32.fill(0);
        // Big panels (a full-width drawer…) step 2px: a quarter of the work, still on the grid.
        const cell = Math.max(pixelCell(), W * H > 280000 ? 2 : 1);
        for (let cy = 0; cy < H; cy += cell) {
          for (let cx = 0; cx < W; cx += cell) {
            const x = cx + cell / 2, y = cy + cell / 2;
            const e = field(x, y, T);
            if (e > 6) continue;
            // Grain only on the front: band and noise vanish a few px inside.
            const g = clamp(1 - Math.abs(e) / 10) * Math.sin(Math.PI * clamp(T * 1.15));
            const band = 1 + 7 * g, jitter = 4.5 * g;
            const n = (hash(cx, cy, seed) - 0.5) * 2 * jitter;
            if (0.5 - (e + n) / band <= bayer4(cx / cell, cy / cell)) continue;
            a32[cy * W + cx] = 0xffffffff;
            if (cell > 1) {
              if (cx + 1 < W) a32[cy * W + cx + 1] = 0xffffffff;
              if (cy + 1 < H) {
                a32[(cy + 1) * W + cx] = 0xffffffff;
                if (cx + 1 < W) a32[(cy + 1) * W + cx + 1] = 0xffffffff;
              }
            }
          }
        }
        mctx.putImageData(img, 0, 0);
        const url = `url(${mask.toDataURL()})`;
        el.style.maskImage = url;
        el.style.webkitMaskImage = url;

        // A few strays from the real edge, on the front.
        const want = Math.round(budget * k);
        for (let tries = 0; spawned < want && tries < 60; tries++) {
          const x = Math.random() * W, y = Math.random() * H;
          const d = sdRoundRect(x, y, shape);
          const e = field(x, y, T);
          if (d > 0 || Math.abs(e) > 1.5) continue;
          // Outward: away from the press, or along the contour's normal.
          let nx: number, ny: number;
          if (origin) { nx = x - origin.x; ny = y - origin.y; }
          else { nx = sdRoundRect(x + 1, y, shape) - sdRoundRect(x - 1, y, shape); ny = sdRoundRect(x, y + 1, shape) - sdRoundRect(x, y - 1, shape); }
          const len = Math.hypot(nx, ny) || 1;
          const v = 30 + Math.random() * 50;
          const sign = o.mode === "out" ? 1 : -1;
          strays.push({
            x: o.mode === "out" ? x : x + (nx / len) * 26,
            y: o.mode === "out" ? y : y + (ny / len) * 26,
            vx: (sign * nx * v) / len,
            vy: (sign * ny * v) / len,
            life: 0,
            max: 0.45 + Math.random() * 0.4,
            color: colors[Math.floor(Math.random() * colors.length)],
          });
          spawned++;
        }
        o.onProgress?.(k);
      }

      fctx.clearRect(-pad, -pad, W + pad * 2, H + pad * 2);
      for (let i = strays.length - 1; i >= 0; i--) {
        const p = strays[i];
        p.life += dt;
        if (p.life >= p.max) { strays.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (o.mode === "out") p.vy += 70 * dt; // a little weight
        fctx.globalAlpha = o.mode === "out" ? 1 - p.life / p.max : Math.min(1, (p.life / p.max) * 2);
        fctx.fillStyle = p.color;
        fctx.fillRect(Math.round(p.x), Math.round(p.y), pixelCell(), pixelCell());
      }
      fctx.globalAlpha = 1;

      if (k >= 1) {
        // Net at the end: no mask left (not even the "hidden" one a caller set before the first frame).
        // Once only: while the last strays finish, the element may already belong to another erosion.
        if (!handed) {
          if (running.get(el) === me) running.delete(el);
          clearMask(el);
          if (o.mode === "out") el.style.opacity = "0";
        }
        if (strays.length === 0) {
          fx.remove();
          if (!handed) o.onProgress?.(1);
          done();
          return;
        }
        // Erosion done: hand back now, let the last strays finish on their own.
        if (!handed) {
          handed = true;
          o.onProgress?.(1);
          done();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}
