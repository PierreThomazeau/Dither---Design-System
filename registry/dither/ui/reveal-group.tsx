"use client";

import * as React from "react";
import type { VariantProps } from "class-variance-authority";

import { startPixelHover } from "@/registry/dither/lib/pixel-hover";
import {
  animClock,
  bayer4,
  clamp,
  drawField,
  easeInOut,
  flush,
  hash,
  lerp,
  makeRaster,
  pack,
  pixelCell,
  reducedMotion,
  sdRoundRect,
  toRgba,
  type FieldRaster,
} from "@/registry/dither/lib/pixel-shape";
import { cn } from "@/registry/dither/lib/utils";
import { buttonGroupVariants } from "@/registry/dither/ui/button-group";

/* ------------------------------------------------------------------ *
 * RevealGroup: a button group where one title is open at a time. Point
 * at an icon (or focus it): its title opens and the other one closes.
 *
 * - Every open item is as wide as the longest title, and the widths
 *   always add up to the same total. So the bar never changes size, and
 *   the item under the pointer never slides away from it.
 * - The highlight is one liquid shape (pixel-shape.ts): its front edge
 *   leaves first, its tail follows and breaks into pixels.
 * - Titles come and go through the same Bayer edge, and a few pixels
 *   cross from the old title to the new one.
 * - The canvas is live only while something moves; at rest it is plain
 *   DOM. Reduced motion: the titles swap at once.
 * ------------------------------------------------------------------ */

export interface RevealGroupItem {
  id: string;
  /** The title, also the button's accessible name. */
  label: string;
  /** 16px Hugeicons. */
  icon: React.ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  /** Wraps the button, for example in a menu trigger with `asChild`. */
  render?: (button: React.ReactElement) => React.ReactNode;
}

export interface RevealGroupProps
  extends Omit<React.ComponentProps<"div">, "children">,
    Pick<VariantProps<typeof buttonGroupVariants>, "variant" | "size"> {
  items: RevealGroupItem[];
  /** The title open at first (default: the first item). The last one pointed at stays open. */
  defaultOpen?: string;
}

const HIGHLIGHT = {
  outline: "bg-hover",
  secondary: "bg-surface",
  default: "bg-primary-foreground/15",
  frost: "bg-foreground/10",
} as const;
const PADDING = { xs: "px-2 text-xs", sm: "px-3 text-sm", default: "px-3 text-sm", lg: "px-4 text-sm" } as const;

/** Width of the pixel edge that crosses a title, px. */
const BAND = 24;
const STRAYS = 44;
const FLIGHT = 460;

interface Spring {
  x: number;
  v: number;
}
interface Stray {
  from: number;
  to: number;
  x: number;
  y: number;
  arc: number;
  delay: number;
}
interface Engine {
  /** How open each item is; always adds up to 1. */
  open: Spring[];
  left: Spring;
  right: Spring;
  raf: number;
}

const step = (s: Spring, target: number, k: number, c: number, dt: number) => {
  s.v += (k * (target - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
};

/** Cuts a title along the pixel edge: 0 = nothing left, 1 = whole. */
function maskTitle(el: HTMLElement, scratch: HTMLCanvasElement, open: number, clock: number) {
  if (open >= 0.995) {
    el.style.maskImage = "";
    el.style.visibility = "";
    return;
  }
  if (open <= 0.02) {
    el.style.maskImage = "";
    el.style.visibility = "hidden";
    return;
  }
  el.style.visibility = "";
  const w = Math.max(1, Math.ceil(el.offsetWidth)), h = Math.max(1, Math.ceil(el.offsetHeight));
  scratch.width = w;
  scratch.height = h;
  const ctx = scratch.getContext("2d")!;
  const cell = pixelCell(), seed = Math.floor(clock / 70);
  const front = open * open * (w + BAND);
  for (let cy = 0; cy * cell < h; cy++)
    for (let cx = 0; cx * cell < w; cx++) {
      const density = (front - (cx + 0.5) * cell) / BAND + (hash(cx, cy, seed) - 0.5) * 0.25;
      if (density > bayer4(cx, cy)) ctx.fillRect(cx * cell, cy * cell, cell, cell);
    }
  el.style.maskImage = `url(${scratch.toDataURL()})`;
  el.style.maskSize = `${w}px ${h}px`;
  el.style.maskRepeat = "no-repeat";
}

function RevealGroup({ items, defaultOpen, variant, size, className, ...props }: RevealGroupProps) {
  const [openId, setOpenId] = React.useState(defaultOpen);
  const found = items.findIndex((item) => item.id === openId);
  const open = Math.max(0, found);
  const look = variant ?? "outline";

  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const engineRef = React.useRef<Engine | null>(null);
  const shownRef = React.useRef(open);

  React.useEffect(() => startPixelHover(), []);
  React.useEffect(
    () => () => {
      if (engineRef.current) cancelAnimationFrame(engineRef.current.raf);
      engineRef.current = null;
    },
    [],
  );

  React.useLayoutEffect(() => {
    const root = rootRef.current, canvas = canvasRef.current;
    const from = shownRef.current;
    shownRef.current = open;
    if (!root || !canvas || from === open) return;

    const buttons = Array.from(root.querySelectorAll<HTMLElement>('[data-slot="reveal-group-item"]'));
    const slots = buttons.map((b) => b.querySelector<HTMLElement>("[data-title-slot]")!);
    const titles = slots.map((s) => s.firstElementChild as HTMLElement);
    const boxOf = (i: number) => {
      const r = buttons[i].getBoundingClientRect(), o = root.getBoundingClientRect();
      const x = r.left - o.left - root.clientLeft;
      return { l: x, r: x + r.width, y: r.top - o.top - root.clientTop, h: r.height };
    };
    const rest = () => {
      delete root.dataset.live;
      canvas.style.visibility = "hidden";
      buttons.forEach((b) => {
        b.style.width = "";
        b.style.backgroundColor = "";
      });
      slots.forEach((s) => (s.style.width = ""));
      titles.forEach((t) => {
        t.style.maskImage = "";
        t.style.visibility = "";
      });
    };

    const running = engineRef.current;
    if (running) cancelAnimationFrame(running.raf);
    rest();
    if (reducedMotion() || !buttons[from] || !buttons[open]) {
      engineRef.current = null;
      return;
    }

    // Sizes at rest, in the new state (this runs before the paint).
    const wide = buttons[open].getBoundingClientRect().width;
    const narrow = buttons[open === 0 ? 1 : 0].getBoundingClientRect().width;
    const titleW = titles.map((t) => t.offsetWidth);
    const style = getComputedStyle(buttons[open]);
    const [r, g, b, alpha] = toRgba(style.backgroundColor);
    const [ir, ig, ib] = toRgba(style.color);
    const fill = pack([r, g, b]), ink = pack([ir, ig, ib]);
    const radius = parseFloat(style.borderTopLeftRadius) || 0;

    const springs = running?.open.length === items.length ? running.open : items.map((_, i) => ({ x: i === from ? 1 : 0, v: 0 }));
    const layout = () => {
      springs.forEach((s, i) => {
        buttons[i].style.width = `${lerp(narrow, wide, s.x)}px`;
        slots[i].style.width = `${titleW[i] * clamp(s.x)}px`;
      });
    };
    root.dataset.live = "";
    buttons.forEach((el) => (el.style.backgroundColor = "transparent"));
    layout();

    const start = boxOf(from);
    const engine: Engine = {
      open: springs,
      left: running?.left ?? { x: start.l, v: 0 },
      right: running?.right ?? { x: start.r, v: 0 },
      raf: 0,
    };
    engineRef.current = engine;
    const raster: FieldRaster = makeRaster(canvas, root.clientWidth, root.clientHeight);
    canvas.style.visibility = "visible";
    const scratch = document.createElement("canvas");
    const clock = animClock();
    const strays: Stray[] = Array.from({ length: STRAYS }, () => ({
      from: Math.random(),
      to: Math.random(),
      x: 0,
      y: start.y + start.h * (0.25 + 0.5 * Math.random()),
      arc: (Math.random() - 0.5) * start.h * 0.7,
      delay: Math.random() * 0.4,
    }));
    strays.forEach((s) => (s.x = lerp(start.l + narrow * 0.7, start.r, s.from)));
    let before = 0;

    const frame = (now: number) => {
      const t = clock(now);
      let dt = (t - before) / 1000;
      before = t;
      const goal = boxOf(open);
      const forward = goal.l + goal.r > engine.left.x + engine.right.x;
      // The front edge is quick, the tail is lazy: the highlight stretches, then catches up.
      while (dt > 1e-5) {
        const d = Math.min(dt, 0.004);
        springs.forEach((s, i) => step(s, i === open ? 1 : 0, 300, 27, d));
        step(engine.left, goal.l, forward ? 210 : 560, forward ? 27 : 42, d);
        step(engine.right, goal.r, forward ? 560 : 210, forward ? 42 : 27, d);
        dt -= d;
      }
      layout();
      titles.forEach((el, i) => maskTitle(el, scratch, springs[i].x, t));

      const to = boxOf(open);
      const settled =
        t > FLIGHT &&
        springs.every((s, i) => Math.abs(s.x - (i === open ? 1 : 0)) < 0.004 && Math.abs(s.v) < 0.05) &&
        Math.abs(engine.left.x - to.l) < 0.3 &&
        Math.abs(engine.right.x - to.r) < 0.3;
      if (settled) {
        engineRef.current = null;
        rest();
        return;
      }

      const l = engine.left.x, w = Math.max(to.h, engine.right.x - l);
      const thin = 0.16 * clamp(w / wide - 1); // stretched = thinner, like a drop
      const box = { x: l, y: to.y + (to.h * thin) / 2, w, h: to.h * (1 - thin), r: radius };
      const tail = forward ? l : l + w;
      const late = clamp(Math.abs(forward ? to.l - l : engine.right.x - to.r) / 28);
      drawField(raster, {
        sdf: (x, y) => sdRoundRect(x, y, box),
        grain: (x) => late * Math.exp(-(((x - tail) / (w * 0.4)) ** 2)),
        color: () => fill,
        net: late < 0.02,
        clock: t,
      });
      const { buf, canvas: cv, dpr } = raster;
      if (alpha < 1) for (let i = 0; i < buf.length; i++) if (buf[i]) buf[i] = ((buf[i] & 0xffffff) | (((buf[i] >>> 24) * alpha) << 24)) >>> 0;
      // Pixels crossing from the old title to the new one.
      const cell = pixelCell(), px = Math.max(1, Math.round(cell * dpr));
      for (const s of strays) {
        const u = clamp((t / FLIGHT - s.delay) / 0.6);
        if (u <= 0 || u >= 1) continue;
        const k = easeInOut(u);
        const x = lerp(s.x, lerp(to.l + narrow * 0.7, to.r - narrow * 0.3, s.to), k);
        const y = s.y + Math.sin(Math.PI * k) * s.arc;
        const X = Math.floor(x / cell) * px, Y = Math.floor(y / cell) * px;
        for (let yy = Y; yy < Y + px; yy++) for (let xx = X; xx < X + px; xx++) if (xx >= 0 && xx < cv.width && yy >= 0 && yy < cv.height) buf[yy * cv.width + xx] = ink;
      }
      flush(raster);
      engine.raf = requestAnimationFrame(frame);
    };
    engine.raf = requestAnimationFrame(frame);
    // The highlight must not blink before the first frame.
    drawField(raster, { sdf: (x, y) => sdRoundRect(x, y, { x: engine.left.x, y: start.y, w: engine.right.x - engine.left.x, h: start.h, r: radius }), grain: () => 0, color: () => fill, net: true, clock: 0 });
    if (alpha < 1) for (let i = 0; i < raster.buf.length; i++) if (raster.buf[i]) raster.buf[i] = ((raster.buf[i] & 0xffffff) | (((raster.buf[i] >>> 24) * alpha) << 24)) >>> 0;
    titles.forEach((el, i) => maskTitle(el, scratch, springs[i].x, 0));
    flush(raster);
  }, [open, items]);

  return (
    <div
      ref={rootRef}
      role="group"
      data-slot="reveal-group"
      data-variant={look}
      data-pixel-hover=""
      className={cn(buttonGroupVariants({ variant, size }), "group/button-group group/reveal relative isolate", className)}
      {...props}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 -z-10" />
      {items.map((item, i) => {
        const isOpen = i === open;
        const button = (
          <button
            type="button"
            data-slot="reveal-group-item"
            data-open={isOpen || undefined}
            aria-label={item.label}
            disabled={item.disabled}
            onPointerEnter={(e) => {
              if (e.pointerType !== "touch") setOpenId(item.id);
            }}
            onPointerDown={() => setOpenId(item.id)}
            onFocus={() => setOpenId(item.id)}
            onClick={() => {
              setOpenId(item.id);
              item.onSelect?.();
            }}
            className={cn(
              "inline-grid h-full shrink-0 cursor-pointer place-items-center overflow-hidden rounded-[calc(var(--radius-control)-3px)] font-medium whitespace-nowrap outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50",
              PADDING[size ?? "default"],
              isOpen && HIGHLIGHT[look],
            )}
          >
            {/* Reserves the longest title, so the bar keeps one width whichever item is open. */}
            {isOpen &&
              items.map((other) => (
                <span key={other.id} aria-hidden="true" className="invisible col-start-1 row-start-1 h-0 pl-6 group-data-live/reveal:hidden">
                  {other.label}
                </span>
              ))}
            <span aria-hidden="true" className="col-start-1 row-start-1 inline-flex items-center">
              <span className="inline-flex size-4 shrink-0 items-center justify-center">{item.icon}</span>
              <span data-title-slot="" className={cn("inline-flex overflow-hidden", !isOpen && "w-0")}>
                <span className="shrink-0 pl-2">{item.label}</span>
              </span>
            </span>
          </button>
        );
        return (
          <React.Fragment key={item.id}>
            {i > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  "h-4 w-px shrink-0 bg-border transition-opacity duration-200",
                  look === "default" && "bg-primary-foreground/20",
                  look === "frost" && "bg-foreground/20",
                  (isOpen || i - 1 === open) && "opacity-0",
                )}
              />
            )}
            {item.render ? item.render(button) : button}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export { RevealGroup };
