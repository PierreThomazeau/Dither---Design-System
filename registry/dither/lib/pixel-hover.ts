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
 * - Off while the element is disabled, `aria-busy`, or `data-pixel-busy`; off under reduced motion.
 * - Tokens (motion.css): --pixel-hover-reach 56px, --pixel-hover-radius 24px, --pixel-hover-bulge 5px.
 */

import { animClock, bayer4, clamp, hash, isPainted, reducedMotion, sdRoundRect, toRgb, type RGB, type RoundRect } from "@/registry/dither/lib/pixel-shape";

export const HOVER_REACH = 56;
export const HOVER_RADIUS = 24;
export const HOVER_BULGE = 5;

const PAD = 10;

interface Live {
  el: HTMLElement;
  hov: number;
  canvas: HTMLCanvasElement;
  mask: HTMLCanvasElement;
}

const live = new Map<HTMLElement, Live>();
const mouse = { x: -1e4, y: -1e4, on: false };
let candidates: HTMLElement[] = [];
let scanned = 0;
let raf = 0;
let last = 0;
let clock: (now: number) => number = () => 0;
let started = false;
let tokens = { reach: HOVER_REACH, radius: HOVER_RADIUS, bulge: HOVER_BULGE };

function readTokens() {
  const cs = getComputedStyle(document.documentElement);
  const n = (name: string, d: number) => parseFloat(cs.getPropertyValue(name)) || d;
  tokens = { reach: n("--pixel-hover-reach", HOVER_REACH), radius: n("--pixel-hover-radius", HOVER_RADIUS), bulge: n("--pixel-hover-bulge", HOVER_BULGE) };
}

const inactive = (el: HTMLElement) =>
  !el.isConnected ||
  el.closest(':disabled, [aria-disabled="true"], [aria-busy="true"], [data-pixel-busy]') !== null;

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
  canvas.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000";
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
  for (let cy = y0; cy < y1; cy++) {
    const y = cy + 0.5;
    for (let cx = x0; cx < x1; cx++) {
      const x = cx + 0.5;
      const dx = x - mx, dy = y - my;
      const hg = l.hov * Math.exp(-(dx * dx + dy * dy) / R2);
      if (hg < 0.03) continue;
      const d0 = sdRoundRect(x, y, box);
      const d = d0 - bulge * hg;
      const band = 1 + 7 * hg, jitter = 4.5 * hg;
      if (d > band + jitter + 1 || d0 < -(band + jitter + 1)) continue;
      const n = (hash(cx, cy, seed) - 0.5) * 2 * jitter;
      const lit = 0.5 - (d + n) / band > bayer4(cx, cy);
      if (lit && d0 > 0) ctx.fillRect(cx, cy, 1, 1);
      else if (!lit && d0 <= 0) {
        buf[cy * W + cx] = 0;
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
    const off = inactive(el);
    let target = 0;
    let s: RoundRect | null = null;
    if (!off && mouse.on) {
      s = shape(el);
      if (mouse.x > s.x - reach && mouse.x < s.x + s.w + reach && mouse.y > s.y - reach && mouse.y < s.y + s.h + reach) {
        const dc = sdRoundRect(mouse.x, mouse.y, s);
        target = dc < 0 ? 0.55 : (1 - clamp(dc / reach)) ** 2;
      }
    }
    if (!l && target <= 0.01) continue;
    l ??= open(el);
    if (off) l.hov = 0;
    else l.hov += (target - l.hov) * (1 - Math.exp(-dt / (target > l.hov ? 90 : 220)));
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
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () => {
    mouse.on = false;
    wake();
  });
  window.addEventListener("blur", () => {
    mouse.on = false;
  });
}
