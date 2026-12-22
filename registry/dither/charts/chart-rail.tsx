"use client";

import * as React from "react";

import { cn } from "@/registry/dither/lib/utils";

/* ------------------------------------------------------------------ *
 * ChartRail: handles under a plot, on its own x axis. Drag one and the
 * chart answers while it moves. Each handle is a real slider: arrows
 * move it by one step, Page Up / Down by ten, Home / End to the ends.
 * ------------------------------------------------------------------ */

export interface RailItem {
  id: string;
  value: number;
  /** Accessible name, e.g. "Release 4.2". */
  label: string;
}

export interface ChartRailProps extends Omit<React.ComponentProps<"div">, "onChange" | "onSelect"> {
  items: RailItem[];
  min: number;
  max: number;
  step?: number;
  format?: (n: number) => string;
  selected?: string;
  onSelect?: (id: string) => void;
  onValueChange: (id: string, value: number) => void;
  /** Delete / Backspace on a handle. */
  onRemove?: (id: string) => void;
}

export function ChartRail({ items, min, max, step = 1, format = (n) => `${n}`, selected, onSelect, onValueChange, onRemove, className, ...props }: ChartRailProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const grab = React.useRef(0);
  const snap = (v: number) => Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step));
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const valueAt = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return min + ((clientX - r.left) / r.width) * (max - min);
  };

  return (
    <div ref={ref} data-slot="chart-rail" className={cn("relative h-10 border-t border-border-strong", className)} {...props}>
      {items.map((item) => {
        const on = item.id === selected;
        return (
          <div
            key={item.id}
            role="slider"
            tabIndex={0}
            aria-label={item.label}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={item.value}
            aria-valuetext={format(item.value)}
            data-selected={on || undefined}
            data-dragging={dragging === item.id || undefined}
            onFocus={() => onSelect?.(item.id)}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              grab.current = valueAt(e.clientX) - item.value;
              setDragging(item.id);
              onSelect?.(item.id);
            }}
            onPointerMove={(e) => {
              if (dragging === item.id) onValueChange(item.id, snap(valueAt(e.clientX) - grab.current));
            }}
            onPointerUp={() => setDragging(null)}
            onPointerCancel={() => setDragging(null)}
            onKeyDown={(e) => {
              const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key];
              if (by) onValueChange(item.id, snap(item.value + by));
              else if (e.key === "Home") onValueChange(item.id, min);
              else if (e.key === "End") onValueChange(item.id, max);
              else if ((e.key === "Delete" || e.key === "Backspace") && onRemove) onRemove(item.id);
              else return;
              e.preventDefault();
            }}
            className="group/handle absolute -top-4 flex h-14 w-8 -translate-x-1/2 cursor-grab touch-none flex-col items-center outline-none select-none data-dragging:cursor-grabbing data-selected:z-10"
            style={{ left: `${pct(item.value)}%` }}
          >
            <span className="mt-1.5 size-5 shrink-0 rounded-full border bg-surface p-[5px] shadow-xs transition-[scale] duration-(--duration-liquid) ease-(--ease-liquid) group-hover/handle:scale-110 group-focus-visible/handle:shadow-focus group-data-dragging/handle:scale-125">
              <span className={cn("block size-full rounded-full", on ? "bg-chart-1" : "bg-foreground")} />
            </span>
            <span className={cn("mt-1 font-mono text-[11px] leading-4 whitespace-nowrap tabular", on ? "text-chart-1-ink" : "text-muted-foreground opacity-0 group-hover/handle:opacity-100")}>
              {format(item.value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Pointer position over a plot as a 0…1 fraction of its width (null when away). Spread `handlers` on the plot. */
export function usePlotHover() {
  const [at, setAt] = React.useState<number | null>(null);
  return {
    at,
    handlers: {
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        setAt(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
      },
      onPointerLeave: () => setAt(null),
    },
  };
}

/** Hairline, point and a floating card that follow the pointer on a curve. `u` and `v` are fractions of the plot (v up). */
export function PlotReadout({ u, v, children }: { u: number; v?: number; children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
      <span className="absolute inset-y-0 border-l border-border-strong" style={{ left: `${u * 100}%` }} />
      {v !== undefined ? <span className="absolute size-2 -translate-x-1/2 translate-y-1/2 rounded-full border-[1.5px] border-surface bg-foreground" style={{ left: `${u * 100}%`, bottom: `${v * 100}%` }} /> : null}
      <div className="absolute top-0" style={u > 0.55 ? { right: `calc(${(1 - u) * 100}% + 10px)` } : { left: `calc(${u * 100}% + 10px)` }}>
        {children}
      </div>
    </div>
  );
}
