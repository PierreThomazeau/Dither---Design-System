"use client";

import * as React from "react";
import { Tick02Icon } from "@hugeicons/core-free-icons";

import { gatherDots } from "@/registry/dither/lib/dither-gather";
import { Icon } from "@/registry/dither/lib/icon";
import { motionFactor } from "@/registry/dither/lib/moments";
import { FINE_CELL, FINE_DOT, pixelSweep } from "@/registry/dither/lib/pixel-moments";
import type { SweepFrom } from "@/registry/dither/lib/liquid-glass/glass-sweep";
import { cn } from "@/registry/dither/lib/utils";
import { Spinner } from "@/registry/dither/ui/spinner";

/* ------------------------------------------------------------------ *
 * ActionButton: a label and its icon as two shapes side by side. Press
 * it: the icon's pill breaks into fine dots that fly into the label's
 * pill, the two become one button (the label pill grows by what the
 * icon pill gives up, so nothing around moves), it runs the action
 * (spinner), then lands its success (positive, a check). With `sweep`
 * the page then turns behind the wave from under it (pixelSweep).
 * Change `resetKey` to split it back: the dots fly out and rebuild the
 * icon's pill. Reduced motion: the states change without the flight.
 * ------------------------------------------------------------------ */

type State = "idle" | "merging" | "pending" | "success" | "error";

export interface ActionButtonProps extends Omit<React.ComponentProps<"button">, "onClick" | "children"> {
  children: React.ReactNode;
  /** The icon in the second pill (16px Hugeicons). */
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

const H = { default: 40, lg: 44 } as const;
const GAP = 6;
const EASE = "cubic-bezier(0.77, 0, 0.175, 1)"; // an on-screen move: in-out

function ActionButton({ children, icon, onAction, pendingLabel = "Working", successLabel = "Done", sweep, resetKey, size = "default", className, ...props }: ActionButtonProps) {
  const [state, setState] = React.useState<State>("idle");
  const [merged, setMerged] = React.useState(false);
  const pill = React.useRef<HTMLSpanElement>(null);
  const drop = React.useRef<HTMLSpanElement>(null);
  const [pillWidth, setPillWidth] = React.useState<number | undefined>(undefined);
  const h = H[size];

  // Split back when resetKey changes.
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) { first.current = false; return; }
    const p = pill.current;
    setState("idle");
    setMerged(false);
    setPillWidth(undefined);
    if (!p || motionFactor() === 0) return;
    const r = p.getBoundingClientRect();
    const to = new DOMRect(r.right - h, r.top, h, h);
    // The dots leave the pill's end and rebuild the icon's pill beside it.
    requestAnimationFrame(() => { const d = drop.current?.getBoundingClientRect(); if (d) void gatherDots({ from: to, to: d, colors: ["--primary"], cell: FINE_CELL, dot: FINE_DOT, duration: 520, max: 900 }); });
  }, [resetKey, h]);

  const press = () => {
    if (state !== "idle") return;
    const p = pill.current, d = drop.current;
    const w0 = p ? p.offsetWidth : 0;
    const work = onAction();
    // Dots fly from the icon's pill into the label's pill while the two become one.
    if (p && d && motionFactor() > 0) {
      const from = d.getBoundingClientRect(), r = p.getBoundingClientRect();
      void gatherDots({ from, to: new DOMRect(r.right - 8, r.top, from.width + GAP + 8, r.height), colors: ["--primary"], cell: FINE_CELL, dot: FINE_DOT, duration: 560, max: 900 });
    }
    setState("merging");
    // Pin the pill to its width, then let it grow by what the icon pill gives up.
    setPillWidth(w0 || undefined);
    requestAnimationFrame(() => { setMerged(true); if (w0) setPillWidth(w0 + GAP + h); });
    const settled = work.then(
      () => new Promise<void>((done) => { setState("success"); setTimeout(done, 380); }),
      (e) => { setState("error"); throw e; },
    );
    setTimeout(() => setState((s) => (s === "merging" ? "pending" : s)), 460);
    if (sweep && p) {
      const played = pixelSweep({ control: p, from: sweep.from ?? "center", colors: sweep.colors, work: settled, change: sweep.change });
      if (!played) void settled.then(() => sweep.change());
    }
    settled.catch(() => setTimeout(() => { setState("idle"); setMerged(false); setPillWidth(undefined); }, 1200));
  };

  const busy = state === "merging" || state === "pending";
  const label = state === "success" ? successLabel : busy ? pendingLabel : state === "error" ? "Try again" : children;

  return (
    <button
      type="button"
      data-slot="action-button"
      data-state={state}
      data-sweep-keep=""
      aria-busy={busy || undefined}
      aria-live="polite"
      onClick={press}
      className={cn("group/action inline-flex items-center rounded-control outline-none focus-visible:shadow-focus disabled:opacity-50", className)}
      style={{ gap: merged ? 0 : GAP, transition: `gap 460ms ${EASE}` }}
      {...props}
    >
      <span
        ref={pill}
        className={cn(
          "button-eat relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-control px-5 text-sm font-medium whitespace-nowrap",
          "bg-primary bg-linear-to-b from-white/8 to-white/0 text-primary-foreground shadow-button-primary",
          "group-hover/action:animate-[button-morph_460ms_var(--ease-out-soft)] group-active/action:scale-x-[1.03] group-active/action:scale-y-[0.94]",
          "transition-[background-color,color,scale] duration-300",
          state === "success" && "bg-positive text-positive-foreground",
          state === "error" && "bg-destructive text-destructive-foreground",
        )}
        style={{ height: h, width: pillWidth, transition: `width 460ms ${EASE}, background-color 300ms, color 300ms, scale 460ms var(--ease-liquid)` }}
      >
        {busy ? <Spinner /> : state === "success" ? <Icon icon={Tick02Icon} /> : null}
        {label}
      </span>
      <span
        ref={drop}
        aria-hidden="true"
        className={cn(
          "button-eat relative isolate inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
          "bg-primary bg-linear-to-b from-white/8 to-white/0 text-primary-foreground shadow-button-primary",
          "group-hover/action:animate-[button-morph_460ms_var(--ease-out-soft)]",
        )}
        style={{
          height: h,
          width: merged ? 0 : h,
          opacity: merged ? 0 : 1,
          scale: merged ? "0.6" : "1",
          transition: `width 460ms ${EASE}, opacity 240ms ${merged ? "0ms" : "220ms"}, scale 460ms ${EASE}`,
        }}
      >
        {icon}
      </span>
    </button>
  );
}

export { ActionButton };
