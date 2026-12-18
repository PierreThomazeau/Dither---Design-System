"use client";

import * as React from "react";

import { bayer, DITHER_CELL, DITHER_DOT } from "@/registry/dither/lib/dither-tile";

export type VoiceGlowState = "off" | "listening" | "working";

export interface VoiceGlowProps {
  state: VoiceGlowState;
  /** The button the band grows out of (and shrinks back into). Defaults to the centre. */
  origin?: React.RefObject<HTMLElement | null>;
  /** Live input level 0…1 (e.g. from an AnalyserNode). Simulated when left out. */
  level?: number;
  /** CSS colours, left → right. Default: the five chart tokens. */
  colors?: string[];
  /** Band height in px (the canvas; the dots rarely use all of it). */
  height?: number;
  className?: string;
}

const DEFAULT_COLORS = ["--chart-5", "--chart-1", "--chart-2", "--chart-3", "--chart-4"];

/** Cheap 1D value noise, smooth, periodic enough for a band. */
function hash(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}
function noise1(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
}
function noise2(x: number, y: number) {
  return noise1(x + Math.floor(y) * 57.3) * (1 - (y - Math.floor(y))) + noise1(x + (Math.floor(y) + 1) * 57.3) * (y - Math.floor(y));
}

function readColors(el: HTMLElement, list: string[]): [number, number, number][] {
  const probe = document.createElement("span");
  el.appendChild(probe);
  const out = list.map((c) => {
    probe.style.color = c.startsWith("--") ? `var(${c})` : c;
    const m = getComputedStyle(probe).color.match(/[\d.]+/g)?.map(Number) ?? [128, 128, 128];
    return [m[0], m[1], m[2]] as [number, number, number];
  });
  probe.remove();
  return out;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface Spark {
  x: number;
  y: number;
  vy: number;
  life: number;
  max: number;
}

/**
 * A band of coloured dither dots along the bottom edge of a surface (after Jakub Antalik's voice input
 * glow). It grows out of `origin` when the state leaves "off", rises and shimmers with the voice while
 * "listening" (the pointer pulls a fountain of dots up), settles into a travelling wave while "working",
 * and shrinks back into `origin` when "off". Parent: `relative overflow-hidden`. Fine dots (1px on 2px),
 * colours franches (each dot is one palette colour, Bayer-mixed where two meet). Reduced motion: still band.
 */
export function VoiceGlow({ state, origin, level, colors = DEFAULT_COLORS, height = 56, className }: VoiceGlowProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const live = React.useRef({ state, level });
  React.useEffect(() => {
    live.current = { state, level };
  }, [state, level]);
  const colorKey = colors.join("|");

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let palette = readColors(host, colorKey.split("|"));
    const themeObserver = new MutationObserver(() => (palette = readColors(host, colorKey.split("|"))));
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Pointer over the host: x in band px, and how close it is to the band (0…1).
    const pointer = { x: 0, y: 0, in: false, k: 0 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.in = true;
    };
    const onLeave = () => (pointer.in = false);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);

    const sparks: Spark[] = [];
    let presence = 0; // 0 → 1 grow out of origin
    let working = 0; // 0 listening shape → 1 wave
    let simLevel = 0.5;
    let last = performance.now();
    let raf = 0;
    const still = reducedMotion();

    const originX = () => {
      const o = origin?.current;
      if (!o) return w / 2;
      const a = o.getBoundingClientRect();
      const b = canvas.getBoundingClientRect();
      return a.left + a.width / 2 - b.left;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const { state: s, level: lv } = live.current;
      const on = s !== "off";
      // Grow 700 ms ease-out, shrink 450 ms.
      presence = still ? (on ? 1 : 0) : Math.max(0, Math.min(1, presence + (on ? dt / 0.7 : -dt / 0.45)));
      working += ((s === "working" ? 1 : 0) - working) * Math.min(1, dt * 3);
      pointer.k += ((pointer.in && s === "listening" ? 1 : 0) - pointer.k) * Math.min(1, dt * 6);
      const target = lv ?? 0.35 + 0.65 * noise1(t * 2.3) * noise1(t * 0.7 + 9);
      simLevel += (target - simLevel) * Math.min(1, dt * 10);

      ctx.clearRect(0, 0, w, h);
      if (presence <= 0 && sparks.length === 0) {
        raf = 0;
        return;
      }
      const ease = presence < 1 ? 1 - Math.pow(1 - presence, 3) : 1;
      const ox = originX();
      const reach = ease * Math.max(ox, w - ox) * 1.15;
      const cols = Math.ceil(w / DITHER_CELL);
      const rows = Math.ceil(h / DITHER_CELL);
      const tt = still ? 0 : t;

      for (let c = 0; c < cols; c++) {
        const x = c * DITHER_CELL;
        const dx = Math.abs(x - ox);
        if (dx > reach) continue;
        const grow = Math.min(1, (reach - dx) / 40); // soft front
        const u = x / w;
        const edge = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.7);
        // Listening: shimmering hills driven by the voice. Working: a calm travelling wave.
        const hills = 0.25 + 0.55 * simLevel * noise2(u * 6 + tt * 0.9, tt * 1.4) + 0.15 * noise1(u * 23 - tt * 2);
        const wave = 0.34 + 0.16 * Math.sin(u * 14 - tt * 3.2) + 0.08 * Math.sin(u * 5 + tt * 1.1);
        let amp = hills * (1 - working) + wave * working;
        const bump = Math.exp(-(((x - pointer.x) / 34) ** 2));
        amp += 0.55 * pointer.k * bump;
        const H = amp * edge * grow * rows;
        // Colour along x, drifting slowly.
        const pos = (((u * 1.1 + tt * 0.04) % 1) + 1) % 1;
        const f = pos * palette.length; // cyclic: the last colour blends back into the first
        const i0 = Math.floor(f) % palette.length;
        const mixK = f - Math.floor(f);
        for (let r = 0; r < H + 2 && r < rows; r++) {
          const d = 1 - r / Math.max(1, H); // dense at the bottom, thinning up
          const shimmer = still ? 0 : 0.18 * (noise2(c * 0.7 + tt * 5, r * 0.9) - 0.5);
          if (d + shimmer <= bayer(c, r)) continue;
          const col = palette[bayer(c + 3, r + 5) < mixK ? (i0 + 1) % palette.length : i0];
          ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.55 + 0.45 * Math.min(1, d * 1.6)})`;
          ctx.fillRect(x, h - (r + 1) * DITHER_CELL, DITHER_DOT, DITHER_DOT);
        }
      }

      // Fountain under the pointer while listening.
      if (!still && pointer.k > 0.3 && presence > 0.8 && Math.random() < pointer.k * 0.9) {
        for (let n = 0; n < 2; n++) {
          sparks.push({ x: pointer.x + (Math.random() - 0.5) * 22, y: h - 6, vy: -(30 + Math.random() * 60), life: 0, max: 0.5 + Math.random() * 0.5 });
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt;
        p.y += p.vy * dt;
        p.vy *= 0.985;
        if (p.life > p.max || p.y < 0) {
          sparks.splice(i, 1);
          continue;
        }
        const col = palette[Math.floor((p.x / Math.max(1, w)) * palette.length) % palette.length] ?? palette[0];
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${1 - p.life / p.max})`;
        ctx.fillRect(Math.round(p.x / DITHER_CELL) * DITHER_CELL, Math.round(p.y / DITHER_CELL) * DITHER_CELL, DITHER_DOT, DITHER_DOT);
      }
      raf = still && presence >= 1 ? 0 : requestAnimationFrame(frame);
    };

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);
    // Wake up when the state changes.
    const wake = window.setInterval(() => {
      if (!raf && visible && (live.current.state !== "off" || presence > 0)) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }, 100);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(wake);
      io.disconnect();
      ro.disconnect();
      themeObserver.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [colorKey, origin]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-slot="voice-glow"
      className={className ?? "pointer-events-none absolute inset-x-0 bottom-0 w-full"}
      style={{ height }}
    />
  );
}
