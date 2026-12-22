"use client";

import * as React from "react";

import { ChartRail, PlotReadout, usePlotHover } from "@/registry/dither/charts/chart-rail";
import { ChartTag, HtmlPlot, niceScale } from "@/registry/dither/charts/chart-kit";
import { ChartTooltipContent } from "@/registry/dither/charts/chart-tooltip";
import { curvePath, DensityPlot, monotone, type Shade } from "@/registry/dither/lib/density-plot";
import { cn } from "@/registry/dither/lib/utils";

export interface ResponseCurveProps {
  /** Points of the curve, x ascending. */
  data: { x: number; y: number }[];
  /** Saturation zone start (x): a line with a tag. */
  saturation?: number;
  /** Current point (dot + label). */
  current?: { x: number; label?: string };
  /** Makes the current point draggable, on a rail under the plot. */
  onCurrentChange?: (x: number) => void;
  /** Step of the rail. */
  step?: number;
  /** Accessible name of the handle. */
  currentLabel?: string;
  formatX?: (n: number) => string;
  formatY?: (n: number) => string;
  height?: number;
  className?: string;
}

/** Density under the curve = its slope there, against the steepest part. */
function gainShade(f: (x: number) => number, x0: number, x1: number, max: number): Shade {
  const span = x1 - x0, e = span / 200;
  const gain = (x: number) => Math.max(0, (f(Math.min(x1, x + e)) - f(Math.max(x0, x - e))) / (Math.min(x1, x + e) - Math.max(x0, x - e)));
  let best = 0;
  for (let i = 0; i <= 50; i++) best = Math.max(best, gain(x0 + (span * i) / 50));
  let last = -1, top = 0, d = 0;
  return (x, y, out, { w, h }) => {
    if (x !== last) {
      last = x;
      const at = x0 + (x / w) * span;
      top = (f(at) / max) * h;
      d = 0.14 + 1.5 * (gain(at) / (best || 1)) ** 1.1;
    }
    out.d = y <= top ? d : 0;
    out.c = 0;
  };
}

/**
 * Diminishing-returns curve in chart-1. Under it, density = what one more unit still brings: solid where
 * it pays, dissolving into dither towards saturation. With `onCurrentChange`, drag the current point.
 */
export function ResponseCurve({
  data,
  saturation,
  current,
  onCurrentChange,
  step = 1,
  currentLabel = "Current value",
  formatX = (n) => `${n}`,
  formatY = (n) => `${n}`,
  height = 220,
  className,
}: ResponseCurveProps) {
  const hover = usePlotHover();
  const x0 = data[0]?.x ?? 0;
  const x1 = data[data.length - 1]?.x ?? 1;
  const f = React.useMemo(() => monotone(data.map((p) => [p.x, p.y] as const)), [data]);
  const { max, ticks } = niceScale(Math.max(...data.map((p) => p.y)));
  const u = (x: number) => (x - x0) / (x1 - x0);
  const X = (at: number) => x0 + at * (x1 - x0);

  const shade = React.useMemo(() => gainShade(f, x0, x1, max), [f, x0, x1, max]);

  const labels = Array.from({ length: 5 }, (_, i) => X(i / 4));
  const at = hover.at === null ? null : X(hover.at);
  const cu = current ? u(current.x) : 0;
  return (
    <div data-slot="response-curve" className={cn("flex flex-col", className)}>
      <HtmlPlot ticks={ticks} max={max} height={height} format={formatY}>
        <div className="absolute inset-0" {...hover.handlers}>
          <DensityPlot shade={shade} colors={["--chart-1"]} />
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <path d={curvePath((v) => f(X(v)) / max)} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {saturation !== undefined ? (
            <span aria-hidden="true" className="absolute inset-y-0 border-l border-dashed border-foreground" style={{ left: `${u(saturation) * 100}%` }}>
              <ChartTag className="absolute bottom-2 left-2">Saturation {formatX(saturation)}</ChartTag>
            </span>
          ) : null}
          {current ? (
            <span className="absolute z-10 size-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-surface bg-foreground" style={{ left: `${cu * 100}%`, bottom: `${(f(current.x) / max) * 100}%` }}>
              {current.label ? <ChartTag className={cn("absolute bottom-full mb-1.5", cu > 0.4 ? "right-0" : "left-0")}>{current.label}</ChartTag> : null}
            </span>
          ) : null}
          {at !== null ? (
            <PlotReadout u={hover.at!} v={f(at) / max}>
              <ChartTooltipContent active label={formatX(Math.round(at * 10) / 10)} format={(v) => formatY(Number(v))} payload={[{ name: "Response", value: Math.round(f(at)), color: "var(--chart-1)" }]} />
            </PlotReadout>
          ) : null}
        </div>
      </HtmlPlot>
      <div className="ml-10">
        {current && onCurrentChange ? (
          <ChartRail items={[{ id: "current", value: current.x, label: currentLabel }]} min={x0} max={x1} step={step} format={formatX} onValueChange={(_, x) => onCurrentChange(x)} selected="current" />
        ) : null}
        <div className="relative mt-1.5 h-4 font-mono text-[11px] text-muted-foreground">
          {labels.map((x, i) => (
            <span key={i} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${u(x) * 100}%` }}>
              {formatX(Math.round(x))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
