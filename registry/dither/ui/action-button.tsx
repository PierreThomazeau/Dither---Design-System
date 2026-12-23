"use client";

import * as React from "react";
import { Tick02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { pixelSweep } from "@/registry/dither/lib/pixel-moments";
import { hoverTarget, hoverTokens, onPointer, pointer, reachable, smoothHover, startPixelHover } from "@/registry/dither/lib/pixel-hover";
import {
  animClock,
  bayer4,
  clamp,
  drawField,
  easeIn,
  easeInOut,
  flush,
  lerp,
  makeRaster,
  mixRgb,
  pack,
  plotCell,
  reducedMotion,
  type RGB,
  sdCircle,
  sdRoundRect,
  seg,
  smin,
  spring,
  toRgb,
  type FieldRaster,
} from "@/registry/dither/lib/pixel-shape";
import type { SweepFrom } from "@/registry/dither/lib/liquid-glass/glass-sweep";
import { cn } from "@/registry/dither/lib/utils";
import { Spinner } from "@/registry/dither/ui/spinner";

/* ------------------------------------------------------------------ *
 * ActionButton (pixel merge): a label pill and a round icon button
 * share ONE liquid field. Press it: the round leans in, a liquid bridge
 * grows between them (smooth min, k up to 34px and back), the pill
 * reaches out with a spring and the round drains into it while ~70
 * stray cells fly across. The edge is dithered only at the junction;
 * everywhere else it stays net. It spins while the work runs, then the
 * success colour sweeps in through the same Bayer front, right to left
 * (where the pixels landed). `resetKey` plays it backwards: the round
 * buds out of the pill again. Canvas only while it moves; at rest the
 * two pills are plain DOM. Reduced motion: states swap with a fade.
 * ------------------------------------------------------------------ */

type State = "idle" | "merging" | "pending" | "success" | "error";

export interface ActionButtonProps extends Omit<React.ComponentProps<"button">, "onClick" | "children"> {
  children: React.ReactNode;
  /** The icon in the round button (16px Hugeicons). */
  icon: React.ReactNode;
  /** The work: the button merges and spins until it settles. */
  onAction: () => Promise<unknown>;
  pendingLabel?: React.ReactNode;
  successLabel?: React.ReactNode;
  /** Turn the page behind the wave once the work is done. */
  sweep?: { change: () => unknown; from?: SweepFrom; colors?: readonly string[] };
  /** Change it to hand the button back (split again). */
  resetKey?: unknown;
  size?: "default" | "lg";
}

const HEIGHT = { default: 40, lg: 44 } as const;
const GAP = 8;
const PAD_X = 36, PAD_Y = 28; // room for the overshoot and the strays
const MERGE = 950, WIPE = 650, UNWIPE = 420;

type Stray = { x: number; y: number; tx: number; ty: number; delay: number; dur: number; arc: number };
type Phase = "idle" | "merge" | "hold" | "wipe" | "done" | "split";

interface Geo {
  h: number;
  R: number;
  L: number;
  CY: number;
  R0: number;
  R1: number;
  C0: number;
}

/** Everything about the merge at p ∈ [0, 1] (the prototype's shapeAt). */
function shapeAt(p: number, g: Geo) {
  const pull = easeInOut(seg(p, 0, 0.35)); // the round leans toward the pill
  const grow = spring(seg(p, 0.18, 1) * 1.15); // the pill reaches out, overshoots, settles
  const absorb = easeIn(seg(p, 0.3, 0.75)); // the round drains into the pill
  return {
    right: lerp(g.R0, g.R1, grow),
    cx: g.C0 - 9 * pull * (1 - absorb) - 6 * absorb,
    r: g.R * (1 - absorb) * (1 - 0.08 * pull),
    k: 34 * Math.sin(Math.PI * seg(p, 0, 0.9)),
    grain: Math.sin(Math.PI * seg(p, 0, 1)) ** 0.7,
  };
}

function strays(g: Geo, inward: boolean): Stray[] {
  const out: Stray[] = [];
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, rr = g.R * Math.sqrt(Math.random()) * 1.1;
    const inRound = { x: g.C0 + Math.cos(a) * rr, y: g.CY + Math.sin(a) * rr };
    const inPill = { x: lerp(g.R0 - 10, g.R1 - 14, Math.random()), y: g.CY + (Math.random() - 0.5) * g.h * 0.7 };
    const [s, t] = inward ? [inPill, inRound] : [inRound, inPill];
    out.push({ x: s.x, y: s.y, tx: t.x, ty: t.y, delay: Math.random() * 0.35, dur: 0.35 + Math.random() * 0.3, arc: (Math.random() - 0.5) * 26 });
  }
  return out;
}

function ActionButton({ children, icon, onAction, pendingLabel = "Working", successLabel = "Done", sweep, resetKey, size = "default", className, ...props }: ActionButtonProps) {
  const [state, setState] = React.useState<State>("idle");
  const [live, setLive] = React.useState(false); // canvas owns the shapes
  const [frozenW, setFrozenW] = React.useState<number | undefined>(undefined);
  const [label, setLabel] = React.useState<"idle" | "pending" | "success" | "error">("idle");
  const rootRef = React.useRef<HTMLButtonElement>(null);
  const pillRef = React.useRef<HTMLSpanElement>(null);
  const roundRef = React.useRef<HTMLSpanElement>(null);
  const iconRef = React.useRef<HTMLSpanElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const h = HEIGHT[size];

  // The engine lives outside React's render: one rAF loop, refs only.
  const engine = React.useRef<{
    phase: Phase;
    t0: number;
    clock: (now: number) => number;
    now: number;
    geo: Geo;
    raster: FieldRaster | null;
    dark: [RGB, RGB];
    target: [RGB, RGB];
    strays: Stray[];
    raf: number;
    wipe: number;
    settled: "success" | "error" | null;
    /** Proximity hover while Paying / Paid (the canvas is the button then). */
    hov: number;
    last: number;
  } | null>(null);

  const stop = () => {
    const e = engine.current;
    if (e?.raf) cancelAnimationFrame(e.raf);
    if (e) e.raf = 0;
  };
  React.useEffect(() => stop, []);
  React.useEffect(() => startPixelHover(), []);

  const tones = (name: string): [RGB, RGB] => {
    const host = rootRef.current ?? document.documentElement;
    const base = toRgb(`--${name}`, host);
    return [base, base]; // flat, like the DOM pills
  };

  const frame = (now: number) => {
    const e = engine.current, pill = pillRef.current, ic = iconRef.current;
    if (!e || !e.raster || !pill) return;
    const t = e.clock(now) - e.t0;
    const g = e.geo, still = reducedMotion();
    let p = 1, wipe = e.phase === "wipe" || e.phase === "done" ? 1 : 0, extra = 0;
    let keep = true;

    if (e.phase === "merge") {
      p = still ? 1 : clamp(t / MERGE);
      if (p >= 1) { e.phase = e.settled ? "wipe" : "hold"; e.t0 = e.clock(now); }
    } else if (e.phase === "wipe") {
      wipe = still ? 1 : clamp(t / WIPE);
      extra = Math.sin(Math.PI * wipe) * 0.55;
      if (wipe >= 1) { e.phase = "done"; }
    } else if (e.phase === "split") {
      // Colour back first (left → right), then the round buds out of the pill.
      wipe = still ? 0 : 1 - clamp(t / UNWIPE);
      extra = Math.sin(Math.PI * wipe) * 0.55;
      p = still ? 0 : 1 - clamp((t - UNWIPE * 0.5) / MERGE);
      if (p <= 0) {
        stop();
        e.phase = "idle";
        setLive(false);
        setFrozenW(undefined);
        pill.style.width = "";
        if (ic) { ic.style.opacity = ""; ic.style.transform = ""; ic.style.left = ""; }
        return;
      }
    }
    const s = shapeAt(p, g);
    const pillBox = { x: g.L, y: g.CY - g.R, w: s.right - g.L, h: g.h, r: g.R };
    const shapeD = (x: number, y: number) => {
      let d = sdRoundRect(x, y, pillBox);
      if (s.r > 0.3) d = smin(d, sdCircle(x, y, s.cx, g.CY, s.r), s.k);
      return d;
    };

    // Proximity hover, only in the stable states (Paying, Paid), as on the DOM pills at rest.
    const stable = e.phase === "hold" || e.phase === "done";
    const dt = e.last ? Math.min(64, now - e.last) : 16;
    e.last = now;
    let mx = -1e4, my = -1e4;
    if (stable && !still) {
      const ptr = pointer(), box = e.raster.canvas.getBoundingClientRect();
      mx = ptr.x - box.left;
      my = ptr.y - box.top;
      const target = ptr.on ? hoverTarget(shapeD(mx, my)) : 0;
      const host = e.raster.canvas.parentElement;
      // Covered by a panel: no hover, as on the DOM pills.
      const free = target > 0.01 && !!host && reachable(host, { ...pillBox, x: box.left + pillBox.x, y: box.top + pillBox.y });
      e.hov = smoothHover(e.hov, free ? target : 0, dt);
    } else e.hov = 0;
    const { radius, bulge } = hoverTokens();
    const R2 = radius * radius;
    const hg = (x: number, y: number) => {
      if (e.hov < 0.01) return 0;
      const dx = x - mx, dy = y - my;
      return e.hov * Math.exp(-(dx * dx + dy * dy) / R2);
    };
    // Stable states run only while the hover moves; a pointer move wakes them again.
    if (stable) keep = e.hov > 0.01;
    if (e.phase === "merge" && p > 0.22) setLabel((l) => (l === "idle" ? "pending" : l));
    if (e.phase === "wipe" && wipe > 0.45 && e.settled) setLabel(e.settled);
    if (e.phase === "split" && wipe < 0.5) setLabel("idle");

    // Labels ride the shapes.
    pill.style.width = `${s.right - g.L}px`;
    if (ic) {
      ic.style.left = `${s.cx - g.C0}px`;
      const q = clamp(p / 0.2);
      ic.style.opacity = String(clamp(1 - p / 0.12));
      ic.style.transform = `translateX(${-14 * q}px) scale(${1 - 0.4 * q})`;
    }

    // The field.
    const wipeX = lerp(g.R1 + 30, g.L - 30, easeInOut(wipe));
    const merging = e.phase === "merge" || e.phase === "split";
    const grainK = Math.max(merging ? s.grain : 0, extra);
    const jx = extra > s.grain || !merging ? wipeX : (g.R0 + Math.max(g.R0, s.cx - s.r)) / 2 + 6;
    const jw = extra > s.grain || !merging ? 30 : 30 + 26 * p;
    const net = grainK < 0.02 && e.hov < 0.01;
    const colorOf = (x: number, y: number, cx: number, cy: number) => {
      const ty = clamp((y - (g.CY - g.R)) / g.h);
      let on = wipe >= 1 ? 1 : 0;
      if (wipe > 0 && wipe < 1) on = 0.5 + (x - wipeX) / 22 > bayer4(cx, cy) ? 1 : 0;
      const C = on ? e.target : e.dark;
      return pack(mixRgb(C[0], C[1], ty));
    };
    drawField(e.raster, {
      sdf: (x, y) => shapeD(x, y) - bulge * hg(x, y), // the edge swells toward the pointer
      grain: (x, y) => {
        const fx = (x - jx) / jw;
        return Math.max(grainK * (0.05 + 0.95 * Math.exp(-fx * fx)), hg(x, y)); // the junction only, plus the hover patch
      },
      color: colorOf,
      net,
      clock: e.clock(now),
      y0: g.CY - g.R - 30,
      y1: g.CY + g.R + 30,
    });
    // Stray cells crossing over (only into empty space).
    if (merging && !still) {
      const ink = pack(e.dark[1]);
      for (const q of e.strays) {
        const u = clamp((p - q.delay) / q.dur);
        if (u <= 0 || u >= 1) continue;
        const k = easeInOut(u);
        plotCell(e.raster, lerp(q.x, q.tx, k), lerp(q.y, q.ty, k) + Math.sin(Math.PI * k) * q.arc, ink);
      }
    }
    flush(e.raster);
    e.raf = keep ? requestAnimationFrame(frame) : 0;
  };

  // Wake the canvas on pointer moves while it holds Paying / Paid.
  React.useEffect(
    () =>
      onPointer(() => {
        const e = engine.current;
        if (e && !e.raf && (e.phase === "hold" || e.phase === "done")) e.raf = requestAnimationFrame(frame);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const run = (phase: Phase) => {
    const e = engine.current;
    if (!e) return;
    e.phase = phase;
    e.t0 = e.clock(performance.now());
    if (!e.raf) e.raf = requestAnimationFrame(frame);
  };

  const press = () => {
    if (state !== "idle") return;
    const pill = pillRef.current, canvas = canvasRef.current;
    if (!pill || !canvas) return;
    const w0 = pill.offsetWidth;
    const R = h / 2, L = PAD_X, CY = PAD_Y + R;
    const geo: Geo = { h, R, L, CY, R0: L + w0, R1: L + w0 + GAP + h, C0: L + w0 + GAP + R };
    engine.current = {
      phase: "merge",
      t0: 0,
      clock: animClock(),
      now: 0,
      geo,
      raster: makeRaster(canvas, w0 + GAP + h + PAD_X * 2, h + PAD_Y * 2),
      dark: tones("primary"),
      target: tones("positive"),
      strays: strays(geo, false),
      raf: 0,
      wipe: 0,
      settled: null,
      hov: 0,
      last: 0,
    };
    const work = onAction();
    setFrozenW(w0 + GAP + h);
    setState("merging");
    setLabel("idle");
    setLive(true);
    run("merge");
    window.setTimeout(() => setState((s) => (s === "merging" ? "pending" : s)), MERGE);
    const settled = work.then(
      () => {
        const e = engine.current;
        if (e) {
          e.settled = "success";
          e.target = tones("positive");
          if (e.phase === "hold") run("wipe");
        }
        setState("success");
        return new Promise<void>((done) => setTimeout(done, 380));
      },
      (err) => {
        const e = engine.current;
        if (e) {
          e.settled = "error";
          e.target = tones("destructive");
          if (e.phase === "hold") run("wipe");
        }
        setState("error");
        throw err;
      },
    );
    if (sweep) {
      const played = pixelSweep({ control: pill, from: sweep.from ?? "center", colors: sweep.colors, work: settled, change: sweep.change });
      if (!played) void settled.then(() => sweep.change());
    }
    settled.catch(() => setTimeout(() => split(), 1200));
  };

  const split = () => {
    const e = engine.current;
    if (!e || e.phase === "idle") {
      setState("idle");
      return;
    }
    e.strays = strays(e.geo, true);
    setState("idle");
    run("split");
  };

  // Hand the button back when resetKey changes.
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) { first.current = false; return; }
    split();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const busy = state === "merging" || state === "pending";
  const text = label === "success" ? successLabel : label === "pending" ? pendingLabel : label === "error" ? "Try again" : children;
  const lead = label === "pending" ? <Spinner /> : label === "success" ? <Icon icon={Tick02Icon} /> : null;
  const fg = label === "success" ? "text-positive-foreground" : label === "error" ? "text-destructive-foreground" : "text-primary-foreground";
  const solid = "bg-primary";

  return (
    <button
      ref={rootRef}
      type="button"
      data-slot="action-button"
      data-state={state}
      data-sweep-keep=""
      aria-busy={busy || undefined}
      aria-live="polite"
      onClick={press}
      className={cn("group/action relative isolate inline-flex items-center rounded-control outline-none focus-visible:shadow-focus disabled:opacity-50", className)}
      style={{ gap: GAP, width: frozenW }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn("pointer-events-none absolute -z-10", !live && "invisible")}
        style={{ left: -PAD_X, top: -PAD_Y }}
      />
      <span
        ref={pillRef}
        data-pixel-hover={live ? undefined : ""}
        className={cn(
          "relative isolate inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden rounded-control px-5 text-sm font-medium whitespace-nowrap",
          fg,
          live ? "bg-transparent" : cn(solid, "group-active/action:scale-x-[1.03] group-active/action:scale-y-[0.94] transition-[scale] duration-300"),
        )}
        style={{ height: h }}
      >
        <span key={label} className="inline-flex items-center gap-2 animate-in fade-in-0 duration-200">
          {lead}
          {text}
        </span>
      </span>
      <span
        ref={roundRef}
        data-pixel-hover={live ? undefined : ""}
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full text-primary-foreground",
          live ? "absolute top-0 right-0" : "relative",
          live ? "bg-transparent" : solid,
        )}
        style={{ width: h, height: h }}
      >
        <span ref={iconRef} className={cn("inline-flex", live && "absolute top-1/2 -translate-y-1/2")} style={live ? { width: h, justifyContent: "center" } : undefined}>
          {icon}
        </span>
      </span>
    </button>
  );
}

export { ActionButton };
