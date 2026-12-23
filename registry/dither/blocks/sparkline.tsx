"use client";

import * as React from "react";

import { curvePath, DensityPlot, monotone, type Shade } from "@/registry/dither/lib/density-plot";
import { cn } from "@/registry/dither/lib/utils";

export interface SparklineProps extends Omit<React.ComponentProps<"div">, "children"> {
  data: number[];
  /** Dither under the line, in its colour: sparse in the past, dense now. */
  area?: boolean;
  /** @deprecated The line only ever carries one layer of dither: use `area`. */
  dither?: boolean;
  /** Accessible summary, e.g. "Revenue, up 12% over 30 days". */
  label?: string;
}

const H = 32;
const pad = 2;

/**
 * Tiny trend line that stretches to its container. Colour follows `currentColor`,
 * so set it with a text utility (`text-positive-ink`, `text-chart-1`…). Under it, density = how recent.
 */
function Sparkline({ data, area = true, dither, label, className, ...props }: SparklineProps) {
  const heights = React.useMemo(() => {
    const lo = Math.min(...data);
    const hi = Math.max(...data);
    // Keep a minimum vertical range (25% of the mean) so near-flat series stay flat instead of zigzagging.
    const mean = data.reduce((a, b) => a + b, 0) / data.length;
    const span = Math.max(hi - lo, Math.abs(mean) * 0.25) || 1;
    const min = (lo + hi) / 2 - span / 2;
    return data.map((v) => (pad + ((v - min) / span) * (H - pad * 2)) / H);
  }, [data]);
  const f = React.useMemo(() => monotone(heights.map((v, i) => [heights.length > 1 ? i / (heights.length - 1) : 0, v] as const)), [heights]);
  const shade = React.useMemo<Shade>(
    () => (x, y, out, { w, h }) => {
      const top = f(x / w) * h;
      const recent = x / w;
      out.c = 0;
      out.d = y > top ? 0 : (0.12 + 0.9 * recent ** 1.6) * (0.35 + 0.65 * (y / Math.max(1, top)));
    },
    [f],
  );

  return (
    <div
      data-slot="sparkline"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative h-8 w-full overflow-hidden text-chart-1", className)}
      {...props}
    >
      {area || dither ? <DensityPlot shade={shade} colors={["currentColor"]} /> : null}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="relative size-full overflow-visible">
        <path d={curvePath(f)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

export { Sparkline };
