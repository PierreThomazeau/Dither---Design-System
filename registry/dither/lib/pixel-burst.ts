"use client";

import * as React from "react";

import { reducedMotion, sdRoundRect, shapeOf, type RoundRect } from "@/registry/dither/lib/pixel-shape";
import { erodeElement, isEroding } from "@/registry/dither/lib/shape-erode";


/* ------------------------------------------------------------------ *
 * Pixel burst (after "Pixel-burst select" by George / vanjek): an
 * overlay is born from its trigger and goes back into it as a spray of
 * pixels. Opening, pixels jet out of the trigger and land on the panel
 * while it resolves through the dither masks (top first); closing, the
 * panel dissolves (bottom first) and its pixels fly back up into the
 * trigger. The pixels take the tone of the chosen item (`--tone` on
 * the checked item, or on the panel), in shades from deep to pale.
 * Fine pixels (1–2px). Reduced motion: nothing but the panel's fade.
 * ------------------------------------------------------------------ */

type RGB = [number, number, number];
const probe = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
function rgb(css: string): RGB {
  if (!probe) return [128, 128, 128];
  probe.fillStyle = "#808080";
  probe.fillStyle = css;
  const v = String(probe.fillStyle);
  const m = /^#([0-9a-f]{6})$/i.exec(v);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  const r = /rgba?\(([^)]+)\)/.exec(v);
  return r ? (r[1].split(",").slice(0, 3).map(Number) as RGB) : [128, 128, 128];
}
const mixc = (a: RGB, b: RGB, t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

/** Four shades of the panel's tone, deep → pale (over the page's surface). */
function shadesOf(panel: HTMLElement): string[] {
  const host = panel.querySelector<HTMLElement>("[data-state=checked][style*='--tone']") ?? panel;
  const cs = getComputedStyle(host);
  const tone = rgb(cs.getPropertyValue("--tone").trim() || getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim());
  const surface = rgb(getComputedStyle(document.documentElement).getPropertyValue("--surface").trim() || "#fff");
  const ink: RGB = [tone[0] * 0.55, tone[1] * 0.55, tone[2] * 0.55];
  return [mixc(ink, tone, 0.5), mixc(tone, tone, 0), mixc(tone, surface, 0.45), mixc(tone, surface, 0.75)];
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Particle = { sx: number; sy: number; tx: number; ty: number; cx: number; cy: number; delay: number; size: number; color: string };

/** Same scale as moments' motionFactor (reduced 0, calm 0.7, normal 1, expressive 1.35), kept local so
 *  overlays don't pull the whole moments lib. */
function motionFactor(): number {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  const m = document.documentElement.dataset.motion;
  return m === "calm" ? 0.7 : m === "expressive" ? 1.35 : 1;
}

/** Plays one burst between two rects (viewport px). `open`: trigger → panel; `close`: panel → trigger. Returns a stop. */
export function pixelBurst({ trigger, panel, shape, colors, mode, duration = mode === "open" ? 420 : 380 }: { trigger: DOMRect; panel: DOMRect; shape?: RoundRect; colors: string[]; mode: "open" | "close"; duration?: number }) {
  const factor = motionFactor();
  if (factor === 0 || typeof document === "undefined") return;
  const pad = 40;
  const left = Math.min(trigger.left, panel.left) - pad, top = Math.min(trigger.top, panel.top) - pad;
  const W = Math.max(trigger.right, panel.right) + pad - left, H = Math.max(trigger.bottom, panel.bottom) + pad - top;
  const canvas = document.createElement("canvas");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", left: `${left}px`, top: `${top}px`, width: `${W}px`, height: `${H}px`, pointerEvents: "none", zIndex: "60" });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);

  // The mouth of the trigger: its bottom edge (top edge if the panel opens above).
  const below = panel.top >= trigger.top;
  const mouthY = below ? trigger.bottom - 2 : trigger.top + 2;
  const n = Math.min(900, Math.round((panel.width * panel.height) / 40));
  const parts: Particle[] = [];
  for (let i = 0; i < n; i++) {
    const mx = trigger.left + trigger.width * (0.2 + Math.random() * 0.6), my = mouthY;
    // Land on a 2px grid inside the panel.
    // Land on the 1px grid INSIDE the panel's real shape (its rounded corners), never its box.
    let px = 0, py = 0;
    for (let tries = 0; tries < 6; tries++) {
      px = Math.round(panel.left + Math.random() * panel.width);
      py = Math.round(panel.top + Math.random() * panel.height);
      if (!shape || sdRoundRect(px + 0.5, py + 0.5, shape) < -0.5) break;
    }
    const depth = below ? (py - panel.top) / panel.height : (panel.bottom - py) / panel.height; // 0 near the trigger
    // A fan: control point pushed outward and away from the trigger, so pixels arc like a spray.
    const spread = (px - (trigger.left + trigger.width / 2)) * 0.9;
    const cx = (mx + px) / 2 + spread * 0.6, cy = (my + py) / 2 + (below ? -1 : 1) * 18 * Math.random();
    const size = 1; // Pierre: 1px
    const shade = Math.min(colors.length - 1, Math.floor(Math.pow(Math.random(), 0.8) * colors.length));
    if (mode === "open") parts.push({ sx: mx, sy: my, tx: px, ty: py, cx, cy, delay: depth * 0.35 + Math.random() * 0.08, size, color: colors[shade] });
    else parts.push({ sx: px, sy: py, tx: mx, ty: my, cx, cy: cy + (below ? 1 : -1) * 24, delay: (1 - depth) * 0.3 + Math.random() * 0.08, size, color: colors[shade] });
  }
  const total = duration * factor;
  const t0 = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const k = (now - t0) / total;
    ctx.clearRect(left, top, W, H);
    for (const p of parts) {
      const local = Math.min(1, Math.max(0, (k - p.delay) / (1 - 0.43)));
      if (local <= 0 && mode === "open") continue;
      const e = mode === "open" ? easeOut(local) : easeInOut(local);
      const u = 1 - e;
      const x = u * u * p.sx + 2 * u * e * p.cx + e * e * p.tx;
      const y = u * u * p.sy + 2 * u * e * p.cy + e * e * p.ty;
      // Opening: pixels fade as they land (the panel resolves under them). Closing: they fade into the trigger.
      ctx.globalAlpha = mode === "open" ? (local < 0.75 ? 1 : 1 - (local - 0.75) / 0.25) : local < 0.7 ? 1 : 1 - (local - 0.7) / 0.3;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(x), Math.round(y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    if (k < 1) raf = requestAnimationFrame(frame);
    else canvas.remove();
  };
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    canvas.remove();
  };
}

function setRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as React.RefObject<T | null>).current = value;
}

const HIDDEN = "linear-gradient(transparent, transparent)";

interface Panel {
  watch: () => void;
  unwatch: () => void;
}
const panels = new WeakMap<HTMLElement, Panel>();

/**
 * One panel. Opening: hidden at once, then it grows out of the trigger's mouth through its real
 * shape (erodeElement "in", from that point) while the pixels jet out of the trigger onto it.
 * Closing (Radix sets data-state="closed" and waits for the `pixel-overlay` hold): it erodes back
 * toward the mouth and the pixels fly home. No trigger: from its contour. Turned around half way
 * (closed while opening, reopened while closing): the same erosion goes back from where it stands.
 */
function panelOf(el: HTMLElement): Panel {
  const known = panels.get(el);
  if (known) return known;

  // Radix links the trigger to the panel only while open: remember it for the way back.
  let trigger: HTMLElement | null = null;
  const triggerRect = () => {
    const linked = el.id ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(el.id)}"], [aria-describedby~="${CSS.escape(el.id)}"]`) : null;
    trigger = linked ?? trigger;
    const r = trigger?.isConnected ? trigger.getBoundingClientRect() : null;
    return r && r.width && r.height ? r : null;
  };
  const mouth = (t: DOMRect, r: DOMRect) => ({
    x: Math.min(r.right - 1, Math.max(r.left + 1, t.left + t.width / 2)),
    y: r.top >= t.top + t.height / 2 ? r.top : r.bottom,
  });
  const isOpen = () => el.getAttribute("data-state") !== "closed";

  let open = false; // the last state played
  let entering = 0; // hidden, waiting for the frame that starts the entrance
  let stopBurst: (() => void) | undefined;

  const play = (mode: "in" | "out") => {
    const turned = isEroding(el);
    const t = triggerRect();
    const r = el.getBoundingClientRect();
    stopBurst?.();
    stopBurst = undefined;
    void erodeElement(el, { mode, duration: mode === "in" ? 380 : 340, from: t ? mouth(t, r) : "contour", anchor: "grow", strays: 0, shape: el });
    if (t && !turned) stopBurst = pixelBurst({ trigger: t, panel: r, shape: shapeOf(el), colors: shadesOf(el), mode: mode === "in" ? "open" : "close" });
  };

  const sync = () => {
    if (isOpen() === open) return;
    open = !open;
    if (!open) {
      // Closed before its first frame: it was never seen, it stays hidden.
      if (entering) {
        cancelAnimationFrame(entering);
        entering = 0;
      } else play("out");
      return;
    }
    triggerRect();
    if (isEroding(el)) return play("in");
    if (!reducedMotion()) {
      el.style.maskImage = HIDDEN;
      el.style.webkitMaskImage = HIDDEN;
    }
    entering = requestAnimationFrame(() => {
      entering = 0;
      play("in");
    });
  };

  // A closing panel is still on screen but no longer answers: a double click must not choose twice.
  const swallow = (e: Event) => {
    if (isOpen()) return;
    if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ") return;
    if (e.type === "pointerup" && !(e.target as Element).closest("[role^=menuitem], [role=option]")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  for (const type of ["click", "pointerup", "keydown"]) el.addEventListener(type, swallow, true);

  const mo = new MutationObserver(sync);
  const panel: Panel = {
    // Refs can detach and attach again on a render: nothing replays unless the state changed.
    watch: () => {
      mo.observe(el, { attributes: true, attributeFilter: ["data-state"] });
      sync();
    },
    unwatch: () => mo.disconnect(),
  };
  panels.set(el, panel);
  return panel;
}

/**
 * Ref for a Radix overlay panel (Select, Dropdown Menu, Popover content): bursts out of its trigger
 * when it opens, back into it when it closes. The panel grows / erodes through its real shape (lib
 * shape-erode); the `pixel-overlay` class only holds it on screen while it erodes, so Radix waits.
 * `own`: a second ref to the panel, for the component itself.
 */
export function usePixelBurst<T extends HTMLElement>(forwarded?: React.Ref<T>, own?: React.RefObject<T | null>) {
  const watched = React.useRef<Panel | null>(null);
  return React.useCallback(
    (el: T | null) => {
      setRef(forwarded, el);
      setRef(own, el);
      watched.current?.unwatch();
      watched.current = el ? panelOf(el) : null;
      watched.current?.watch();
    },
    [forwarded, own],
  );
}

/**
 * For onPointerDownOutside of a menu that opens on pointerdown (Dropdown Menu, Select). Pressing the
 * trigger while the panel is still closing reopens it, then the same press reaches the panel as a
 * press outside and would close it again: keep it open.
 */
export function keepReopened(event: { target: EventTarget | null; preventDefault: () => void }, panel: HTMLElement | null) {
  const trigger = event.target instanceof Element ? event.target.closest("[aria-controls]") : null;
  if (panel?.id && trigger?.getAttribute("aria-controls") === panel.id) event.preventDefault();
}
