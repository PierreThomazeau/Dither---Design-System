"use client";

import * as React from "react";

import { DensityPlot, type Shade } from "@/registry/dither/lib/density-plot";
import { DitherFill } from "@/registry/dither/lib/dither";
import { cn } from "@/registry/dither/lib/utils";

export interface SparklineProps extends Omit<React.ComponentProps<"div">, "children"> {
  data: number[];
  /** Dither under the line, in its colour: sparse in the past, dense now. */
  area?: boolean;
  /** Dither texture behind the line. */
  dither?: boolean;
  /** Accessible summary, e.g. "Revenue, up 12% over 30 days". */
  label?: string;
}

const W = 100;
const H = 32;
const pad = 2;

/**
 * Tiny trend line that stretches to its container. Colour follows `currentColor`,
 * so set it with a text utility (`text-positive-ink`, `text-chart-1`…). Under it, density = how recent.
 */
function Sparkline({ data, area = true, dither = false, label, className, ...props }: SparklineProps) {
  const heights = React.useMemo(() => {
    const lo = Math.min(...data);
    const hi = Math.max(...data);
    // Keep a minimum vertical range (25% of the mean) so near-flat series stay flat instead of zigzagging.
    const mean = data.reduce((a, b) => a + b, 0) / data.length;
    const span = Math.max(hi - lo, Math.abs(mean) * 0.25) || 1;
    const min = (lo + hi) / 2 - span / 2;
    return data.map((v) => (pad + ((v - min) / span) * (H - pad * 2)) / H);
  }, [data]);
  const points = heights.map((v, i) => [data.length === 1 ? W / 2 : (i / (data.length - 1)) * W, (1 - v) * H]);
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const shade = React.useMemo<Shade>(
    () => (x, y, out, { w, h }) => {
      const at = Math.min(1, x / w) * (heights.length - 1);
      const i = Math.min(heights.length - 1, Math.floor(at));
      const top = (heights[i] + ((heights[i + 1] ?? heights[i]) - heights[i]) * (at - i)) * h;
      const recent = x / w;
      out.c = 0;
      out.d = y > top ? 0 : (0.12 + 0.9 * recent ** 1.6) * (0.35 + 0.65 * (y / Math.max(1, top)));
    },
    [heights],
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
      {dither ? <DitherFill variant="organic" /> : null}
      {area ? <DensityPlot shade={shade} colors={["currentColor"]} /> : null}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="relative size-full overflow-visible">
        <path d={line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

export { Sparkline };
