"use client";

/**
 * Proximity hover: as the pointer approaches an element marked `data-pixel-hover`, the edge
 * nearest to it breaks into dithered pixels and swells toward it, before contact. The rest of the
 * element stays crisp. Same vocabulary as the pixel merge (pixel-shape.ts): the element's real
 * shape as an SDF (border-radius included), Bayer 4×4, noise reseeded every 70 ms, 1px cells.
 *
 * - One window `pointermove` listener for the whole page (touch ignored), started on first use.
 * - Per element: an overlay canvas (fixed, padded) draws the cells that swell OUTSIDE the contour,
 *   and a 1px mask on the element removes the cells the dither leaves empty INSIDE it.
 * - Off as soon as something covers the element or the pointer is on a panel above it (Dialog, menu…),
 *   and while the panel that holds it appears or disappears. The overlay sits at the element's own
 *   z-index, never over what is above it.
 * - Off while the element is disabled, `aria-busy`, or `data-pixel-busy`; off under reduced motion.
 * - Tokens (motion.css): --pixel-hover-reach 56px, --pixel-hover-radius 24px, --pixel-hover-bulge 5px.
 */

import { animClock, bayer4, clamp, hash, isPainted, pixelCell, reducedMotion, sdRoundRect, toRgb, type RGB, type RoundRect } from "@/registry/dither/lib/pixel-shape";

export const HOVER_REACH = 56;
export const HOVER_RADIUS = 24;
export const HOVER_BULGE = 5;
/** Inside the shape: low, so only the edge nearest to the pointer breaks (whole contour at 0.55). */
export const HOVER_INSIDE = 0.3;

const PAD = 10;

interface Live {
  el: HTMLElement;
  hov: number;
  canvas: HTMLCanvasElement;
  mask: HTMLCanvasElement;
}

/** Hover strength for a pointer at signed distance `dc` from the edge (inside < 0). */
export function hoverTarget(dc: number) {
  return dc < 0 ? tokens.inside : (1 - clamp(dc / tokens.reach)) ** 2;
}

/** Eases `cur` toward `target`: 90 ms up, 220 ms down. */
export function smoothHover(cur: number, target: number, dt: number) {
  return cur + (target - cur) * (1 - Math.exp(-dt / (target > cur ? 90 : 220)));
}

export const hoverTokens = () => tokens;

const listeners = new Set<() => void>();
/** The page pointer (viewport px) for engines that draw their own hover (Action Button). */
export function pointer() {
  return { x: mouse.x, y: mouse.y, on: mouse.on };
}
/** Called on every pointer move / leave. Returns the unsubscribe. */
export function onPointer(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

const live = new Map<HTMLElement, Live>();
const mouse = { x: -1e4, y: -1e4, on: false };
let candidates: HTMLElement[] = [];
let scanned = 0;
let raf = 0;
let last = 0;
let clock: (now: number) => number = () => 0;
let started = false;
let tokens = { reach: HOVER_REACH, radius: HOVER_RADIUS, bulge: HOVER_BULGE, inside: HOVER_INSIDE };

function readTokens() {
  const cs = getComputedStyle(document.documentElement);
  const n = (name: string, d: number) => parseFloat(cs.getPropertyValue(name)) || d;
  tokens = { reach: n("--pixel-hover-reach", HOVER_REACH), radius: n("--pixel-hover-radius", HOVER_RADIUS), bulge: n("--pixel-hover-bulge", HOVER_BULGE), inside: n("--pixel-hover-inside", HOVER_INSIDE) };
}

const inactive = (el: HTMLElement) =>
  !el.isConnected ||
  el.closest(':disabled, [aria-disabled="true"], [aria-busy="true"], [data-pixel-busy]') !== null;

const LAYER = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-slot="toast"]';

/** Can the pointer reach the element from here: nothing over its nearest edge, no panel in between, its own panel at rest? */
export function reachable(el: HTMLElement, s: RoundRect = shape(el)) {
  const { x, y } = mouse;
  // The point of the shape nearest to the pointer, 3px inside.
  const d = sdRoundRect(x, y, s) + 3;
  let px = x, py = y;
  if (d > 0) {
    const gx = sdRoundRect(x + 0.5, y, s) - sdRoundRect(x - 0.5, y, s), gy = sdRoundRect(x, y + 0.5, s) - sdRoundRect(x, y - 0.5, s);
    const len = Math.hypot(gx, gy) || 1;
    px -= (gx / len) * d;
    py -= (gy / len) * d;
  }
  const top = document.elementFromPoint(px, py);
  if (!top || !el.contains(top)) return false;
  const over = document.elementFromPoint(x, y)?.closest(LAYER);
  if (over && !over.contains(el)) return false;
  // Its panel (or row) is eroding, or closed and on its way out.
  if (el.parentElement?.closest(LAYER)?.getAttribute("data-state") === "closed") return false;
  for (let p = el.parentElement; p; p = p.parentElement) if (p.style.maskImage) return false;
  return true;
}

/** The z-index of the outermost layer that holds the element (0 in the page itself). */
function layerZ(el: HTMLElement) {
  let z = "0";
  for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) {
    const v = getComputedStyle(p).zIndex;
    if (v !== "auto") z = v;
  }
  return z;
}

/** The element's paint: its background, or its border when it is an outline. */
function paintOf(el: HTMLElement): RGB | null {
  const cs = getComputedStyle(el);
  const bw = parseFloat(cs.borderTopWidth) || 0;
  if (bw > 0 && isPainted(cs.borderTopColor)) return toRgb(cs.borderTopColor);
  if (isPainted(cs.backgroundColor)) return toRgb(cs.backgroundColor);
  return null;
}

function shape(el: HTMLElement): RoundRect {
  const r = el.getBoundingClientRect();
  const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  return { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(rad, r.width / 2, r.height / 2) };
}

function open(el: HTMLElement): Live {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.pixelHover = "overlay";
  canvas.style.cssText = "position:fixed;left:0;top:0;pointer-events:none";
  canvas.style.zIndex = layerZ(el);
  document.body.appendChild(canvas);
  const l: Live = { el, hov: 0, canvas, mask: document.createElement("canvas") };
  live.set(el, l);
  return l;
}

function close(l: Live) {
  l.canvas.remove();
  for (const k of ["maskImage", "webkitMaskImage", "maskSize", "webkitMaskSize", "maskPosition", "webkitMaskPosition", "maskRepeat", "webkitMaskRepeat", "maskClip", "webkitMaskClip"] as const)
    (l.el.style as unknown as Record<string, string>)[k] = "";
  live.delete(l.el);
}

function draw(l: Live, s: RoundRect, color: RGB, t: number) {
  const { radius, bulge } = tokens;
  const W = Math.ceil(s.w) + PAD * 2, H = Math.ceil(s.h) + PAD * 2;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = l.canvas;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
  }
  c.style.transform = `translate(${s.x - PAD}px, ${s.y - PAD}px)`;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`;

  const m = l.mask;
  if (m.width !== W || m.height !== H) {
    m.width = W;
    m.height = H;
  }
  const mctx = m.getContext("2d")!;
  const img = mctx.createImageData(W, H);
  const buf = new Uint32Array(img.data.buffer);
  buf.fill(0xffffffff);

  const seed = Math.floor(t / 70);
  const R2 = radius * radius;
  // Local box around the pointer: hg < 0.03 beyond ~1.9 radius.
  const mx = mouse.x - (s.x - PAD), my = mouse.y - (s.y - PAD);
  const reach = radius * 2;
  const x0 = Math.max(0, Math.floor(mx - reach)), x1 = Math.min(W, Math.ceil(mx + reach));
  const y0 = Math.max(0, Math.floor(my - reach)), y1 = Math.min(H, Math.ceil(my + reach));
  const box: RoundRect = { x: PAD, y: PAD, w: s.w, h: s.h, r: s.r };
  let holes = false;
  const cell = pixelCell();
  for (let cy = y0 - (y0 % cell); cy < y1; cy += cell) {
    const y = cy + cell / 2;
    for (let cx = x0 - (x0 % cell); cx < x1; cx += cell) {
      const x = cx + cell / 2;
      const dx = x - mx, dy = y - my;
      const hg = l.hov * Math.exp(-(dx * dx + dy * dy) / R2);
      if (hg < 0.03) continue;
      const d0 = sdRoundRect(x, y, box);
      const d = d0 - bulge * hg;
      const band = 1 + 7 * hg, jitter = 4.5 * hg;
      if (d > band + jitter + 1 || d0 < -(band + jitter + 1)) continue;
      const n = (hash(cx, cy, seed) - 0.5) * 2 * jitter;
      const lit = 0.5 - (d + n) / band > bayer4(cx / cell, cy / cell);
      if (lit && d0 > 0) ctx.fillRect(cx, cy, cell, cell);
      else if (!lit && d0 <= 0) {
        for (let yy = cy; yy < Math.min(H, cy + cell); yy++) for (let xx = cx; xx < Math.min(W, cx + cell); xx++) buf[yy * W + xx] = 0;
        holes = true;
      }
    }
  }
  const st = l.el.style as unknown as Record<string, string>;
  if (!holes) {
    st.maskImage = st.webkitMaskImage = "";
    return;
  }
  mctx.putImageData(img, 0, 0);
  const url = `url(${m.toDataURL()})`;
  st.maskImage = st.webkitMaskImage = url;
  st.maskSize = st.webkitMaskSize = `${W}px ${H}px`;
  st.maskPosition = st.webkitMaskPosition = `${-PAD}px ${-PAD}px`;
  st.maskRepeat = st.webkitMaskRepeat = "no-repeat";
  st.maskClip = st.webkitMaskClip = "no-clip"; // keep the focus ring and shadows outside the box
}

function frame(now: number) {
  const dt = last ? Math.min(64, now - last) : 16;
  last = now;
  const t = clock(now);
  if (now - scanned > 500) {
    candidates = Array.from(document.querySelectorAll<HTMLElement>("[data-pixel-hover]:not(canvas)"));
    scanned = now;
  }
  const { reach } = tokens;
  for (const el of candidates) {
    let l = live.get(el);
    let off = inactive(el);
    let target = 0;
    let s: RoundRect | null = null;
    if (!off && mouse.on) {
      s = shape(el);
      if (mouse.x > s.x - reach && mouse.x < s.x + s.w + reach && mouse.y > s.y - reach && mouse.y < s.y + s.h + reach) {
        const dc = sdRoundRect(mouse.x, mouse.y, s);
        if (dc < reach && !reachable(el, s)) off = true;
        else target = hoverTarget(dc);
      }
    }
    if (!l && target <= 0.01) continue;
    l ??= open(el);
    if (off) l.hov = 0;
    else l.hov = smoothHover(l.hov, target, dt);
    const color = paintOf(el);
    if (!color || (l.hov <= 0.01 && target <= 0.01)) {
      close(l);
      continue;
    }
    draw(l, s ?? shape(el), color, t);
  }
  for (const l of live.values()) if (!candidates.includes(l.el)) close(l);
  // Runs while an element is near (shimmer); otherwise only on pointer moves.
  raf = live.size ? requestAnimationFrame(frame) : 0;
}

function wake() {
  if (!raf) {
    last = 0;
    raf = requestAnimationFrame(frame);
  }
}

/** Starts the page-wide listener once (no-op on the server, on touch-only use and under reduced motion). */
export function startPixelHover() {
  if (started || typeof window === "undefined" || reducedMotion()) return;
  started = true;
  clock = animClock();
  readTokens();
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") {
        mouse.on = false;
        return;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.on = true;
      wake();
      listeners.forEach((f) => f());
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () => {
    mouse.on = false;
    wake();
    listeners.forEach((f) => f());
  });
  window.addEventListener("blur", () => {
    mouse.on = false;
  });
}
