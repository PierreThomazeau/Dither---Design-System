"use client";

import * as React from "react";

import { DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";
import { releaseGrain, renderGrain, type GrainEdge, type RGB } from "@/registry/dither/lib/grain-gl";
import { readInks, type GrainPaletteName } from "@/registry/dither/lib/grain-palettes";
import { runDitherStep, stopDitherStep } from "@/registry/dither/lib/organic-dither";
import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * An abstract image made from a photo. The photo gives the shapes, a
 * palette gives the colours, the system dots give the grain, and part of
 * the shape can be woven in pixel glyphs. One edge can dissolve into the
 * page, and the image can develop out of its dots when first seen.
 *
 * The <img> stays in the page for its alt text and lazy loading. It only
 * shows without WebGL2, blurred.
 * ------------------------------------------------------------------ */

export interface GrainOptions {
  /** The colours that replace those of the photo. */
  palette?: GrainPaletteName;
  /** Closer to the focus: 1 covers the box, 2 shows half of that. One large shape reads best. */
  zoom?: number;
  /** How far the photo is melted into soft shapes, 0 to 1. */
  melt?: number;
  /** Part of the width where the shape is woven in glyphs, 0–1. `null` for none. */
  weave?: [number, number] | null;
  /** Strength of the grain, 0 to 1. */
  grain?: number;
  /** How much of the image has arrived: 0 nothing, 1 every dot, 2 the whole image. */
  density?: number;
  /** The edge that dissolves into the page. */
  dissolve?: GrainEdge;
  /** Share of the box that edge takes, 0–1. */
  reach?: number;
  /** Point of the photo kept in view when it is cropped, 0–1. */
  focus?: [number, number];
}

export interface GrainImageProps extends GrainOptions, Omit<React.ComponentProps<"div">, "children"> {
  /** Same origin, or CORS-enabled. */
  src: string;
  /** Leave empty for a decorative image. */
  alt: string;
  /** Develops out of its dots the first time it comes into view. */
  develop?: boolean;
  /** The dissolving edge drifts slowly. Still under reduced motion. */
  animated?: boolean;
  /** Load now instead of when the image gets close (above the fold). */
  priority?: boolean;
}

const DEVELOP_MS = 900;
const FRAME_MS = 50;

const SOFT_EDGE: Record<GrainEdge, string | undefined> = { none: undefined, top: "to bottom", right: "to left", bottom: "to top", left: "to right" };

let probe: CanvasRenderingContext2D | null = null;
function rgb(color: string): [number, number, number] {
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe || !color) return [0, 0, 0];
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

/** The inks and the lightness of the page, from the tokens. */
function readTheme(el: Element, palette: GrainPaletteName) {
  const cs = getComputedStyle(el);
  const token = (name: string): RGB => rgb(cs.getPropertyValue(name).trim());
  const bg = token("--background");
  return { inks: readInks(palette, token), ground: bg[0] * 0.3 + bg[1] * 0.59 + bg[2] * 0.11 };
}

const defaults = {
  palette: "petal", zoom: 1, melt: 0.3, weave: null, grain: 0.5, density: 2, dissolve: "none", reach: 0.5, focus: [0.5, 0.5],
} satisfies Required<GrainOptions>;

function GrainImage({
  src,
  alt,
  palette = defaults.palette,
  zoom = defaults.zoom,
  melt = defaults.melt,
  weave = defaults.weave,
  grain = defaults.grain,
  density = defaults.density,
  dissolve = defaults.dissolve,
  reach = defaults.reach,
  focus = defaults.focus as [number, number],
  develop = false,
  animated = true,
  priority = false,
  className,
  style,
  ...props
}: GrainImageProps) {
  const imgRef = React.useRef<HTMLImageElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  // "wait": nothing drawn yet · "canvas": the canvas shows · "plain": no WebGL2, the <img> shows.
  const [shown, setShown] = React.useState<"wait" | "canvas" | "plain">("wait");
  const [fx, fy] = focus;
  const [from, to] = weave ?? [0, 0];
  const options = React.useRef({ palette, zoom, melt, weave, grain, density, dissolve, reach, focus, animated, develop });
  const redraw = React.useRef<() => void>(() => {});

  React.useEffect(() => {
    options.current = { palette, zoom, melt, weave: [from, to], grain, density, dissolve, reach, focus: [fx, fy], animated, develop };
    redraw.current();
  }, [palette, zoom, melt, from, to, grain, density, dissolve, reach, fx, fy, animated, develop]);

  React.useEffect(() => {
    const img = imgRef.current, canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!img || !canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let theme: ReturnType<typeof readTheme> | null = null;
    let themed: GrainPaletteName | null = null;
    let w = 0, h = 0, dpr = 1;
    let visible = false, ready = false, running = false;
    let last = 0, developed = 0; // developed: when the image started to develop, 0 = not yet

    const draw = (now: number) => {
      if (!ready || !w || !h) return;
      const o = options.current;
      let arrived = o.density;
      if (o.develop && !reduced) {
        const p = developed ? Math.min(1, (now - developed) / DEVELOP_MS) : 0;
        arrived *= 1 - (1 - p) * (1 - p); // ease-out
      }
      if (!theme || themed !== o.palette) {
        theme = readTheme(canvas, o.palette);
        themed = o.palette;
      }
      const ok = renderGrain(ctx, {
        img, w, h, dpr, cell: DITHER_CELL, dot: DITHER_DOT,
        zoom: o.zoom, melt: o.melt, weave: o.weave, grain: o.grain, density: arrived, dissolve: o.dissolve, reach: o.reach, focus: o.focus,
        ...theme, t: o.animated && !reduced ? now / 1000 : 0,
      });
      setShown(ok ? "canvas" : "plain");
    };
    const step = (now: number) => {
      const o = options.current;
      const developing = o.develop && !reduced && now - developed < DEVELOP_MS + FRAME_MS;
      const drifting = o.animated && !reduced && o.dissolve !== "none";
      running = visible && ready && (developing || drifting);
      if (running && (developing || now - last >= FRAME_MS)) {
        last = now;
        draw(now);
      }
      return running;
    };
    const wake = () => {
      if (!visible || !ready) return;
      if (!developed) developed = performance.now();
      draw(performance.now());
      if (!running) {
        running = true;
        runDitherStep(step);
      }
    };
    redraw.current = wake;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      draw(performance.now());
    };
    const load = () => {
      ready = img.naturalWidth > 0;
      wake();
    };
    const fail = () => setShown("plain");

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      theme = null;
      draw(performance.now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    img.addEventListener("load", load);
    img.addEventListener("error", fail);
    if (img.complete) load();

    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      img.removeEventListener("load", load);
      img.removeEventListener("error", fail);
      stopDitherStep(step);
      releaseGrain(img);
      redraw.current = () => {};
    };
  }, [src]);

  const soft = SOFT_EDGE[dissolve];
  const mask = soft && `linear-gradient(${soft}, transparent, black ${reach * 100}%)`;
  return (
    <div data-slot="grain-image" className={cn("relative overflow-hidden", className)} style={style} {...props}>
      {/* eslint-disable-next-line @next/next/no-img-element -- copied into any React project */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        decoding="async"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        className="absolute inset-0 size-full object-cover"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%`, maskImage: mask, filter: "blur(16px) saturate(1.4)", opacity: shown === "plain" ? 1 : 0 }}
      />
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  );
}

/** A still on a new canvas, to download or upload. `el` gives the theme. Rejects without WebGL2. */
async function renderGrainImage(el: Element, src: string, width: number, height: number, options: GrainOptions = {}) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const { palette = defaults.palette } = options;
  const canvas = document.createElement("canvas");
  // Drawn at 2×, like a Retina screen.
  canvas.width = width;
  canvas.height = height;
  const ok = renderGrain(canvas.getContext("2d")!, {
    ...defaults, ...options, img, w: width / 2, h: height / 2, dpr: 2, cell: DITHER_CELL, dot: DITHER_DOT, ...readTheme(el, palette), t: 0,
  });
  releaseGrain(img);
  if (!ok) throw new Error("WebGL2 is not available");
  return canvas;
}

export { GrainImage, renderGrainImage };
