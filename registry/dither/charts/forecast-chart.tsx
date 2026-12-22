"use client";

import * as React from "react";

import { PlotReadout, usePlotHover } from "@/registry/dither/charts/chart-rail";
import { ChartTag, HtmlPlot, niceScale } from "@/registry/dither/charts/chart-kit";
import { ChartTooltipContent } from "@/registry/dither/charts/chart-tooltip";
import { curvePath, DensityPlot, monotone, type Shade } from "@/registry/dither/lib/density-plot";
import { cn } from "@/registry/dither/lib/utils";

export interface ForecastDatum {
  label: string;
  /** Actual value (until today). */
  actual?: number;
  /** Forecast value (from today). */
  forecast?: number;
  /** Confidence range [low, high] around the forecast. */
  range?: [number, number];
}

export interface ForecastChartProps {
  data: ForecastDatum[];
  /** Label of the "today" point (vertical line + Today tag). */
  today?: string;
  format?: (n: number) => string;
  height?: number;
  className?: string;
}

interface Segment {
  f: (u: number) => number;
  from: number;
  to: number;
}

/** Packed where the range is narrow and near the forecast, sparse where it widens. */
function confidenceShade(low: Segment | null, high: Segment | null, forecast: Segment | null): Shade {
  const widest = low && high ? Math.max(0.0001, high.f(high.to) - low.f(low.to)) : 1;
  let last = -1, lo = 0, hi = 0, mid = 0, sure = 0;
  return (x, y, out, { w, h }) => {
    out.d = 0;
    out.c = 0;
    if (!low || !high) return;
    if (x !== last) {
      last = x;
      const u = x / w;
      const inside = u >= low.from && u <= low.to;
      lo = inside ? low.f(u) * h : 0;
      hi = inside ? high.f(u) * h : -1;
      mid = forecast ? forecast.f(u) * h : (lo + hi) / 2;
      sure = 1 - 0.72 * Math.min(1, Math.max(0, high.f(u) - low.f(u)) / widest);
    }
    if (y < lo || y > hi) return;
    const off = Math.abs(y - mid) / Math.max(1, y > mid ? hi - mid : mid - lo);
    out.d = 1.35 * sure * (1 - 0.62 * off * off);
  };
}

/**
 * Actuals in chart-1, forecast dashed, a Today marker. The confidence range is dither and its density is
 * the confidence itself: packed near today and around the forecast, coming apart as the range widens.
 */
export function ForecastChart({ data, today, format = (n) => `${n}`, height = 220, className }: ForecastChartProps) {
  const hover = usePlotHover();
  const n = Math.max(1, data.length - 1);
  const { max, ticks } = niceScale(Math.max(0, ...data.flatMap((d) => [d.actual ?? 0, d.forecast ?? 0, d.range?.[1] ?? 0])));

  const lines = React.useMemo(() => {
    const pick = (get: (d: ForecastDatum) => number | undefined) => {
      const pts = data.flatMap((d, i) => {
        const v = get(d);
        return v === undefined ? [] : [[i / n, v / max] as const];
      });
      return pts.length > 1 ? { f: monotone(pts), from: pts[0][0], to: pts[pts.length - 1][0] } : null;
    };
    return { actual: pick((d) => d.actual), forecast: pick((d) => d.forecast), low: pick((d) => d.range?.[0]), high: pick((d) => d.range?.[1]) };
  }, [data, n, max]);

  const shade = React.useMemo(() => confidenceShade(lines.low, lines.high, lines.forecast), [lines]);

  const i = hover.at === null ? null : Math.round(hover.at * n);
  const d = i === null ? null : data[i];
  const todayU = today === undefined ? -1 : data.findIndex((p) => p.label === today) / n;
  const every = Math.max(1, Math.ceil(data.length / 8));
  const value = d ? (d.actual ?? d.forecast) : undefined;
  return (
    <div data-slot="forecast-chart" className={cn("flex flex-col gap-1.5", className)}>
      <HtmlPlot ticks={ticks} max={max} height={height - 22} format={format} className="mt-2">
        <div className="absolute inset-0" {...hover.handlers}>
          <DensityPlot shade={shade} colors={["--foreground"]} />
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            {lines.forecast ? <path d={curvePath(lines.forecast.f, lines.forecast.from, lines.forecast.to, 32)} fill="none" stroke="var(--foreground)" strokeWidth={1.5} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" /> : null}
            {lines.actual ? <path d={curvePath(lines.actual.f, lines.actual.from, lines.actual.to)} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null}
          </svg>
          {todayU >= 0 ? (
            <span aria-hidden="true" className="absolute inset-y-0 border-l border-dashed border-foreground" style={{ left: `${todayU * 100}%` }}>
              <ChartTag className="absolute bottom-1 left-0 -translate-x-1/2">Today</ChartTag>
            </span>
          ) : null}
          {d && i !== null ? (
            <PlotReadout u={i / n} v={value === undefined ? undefined : value / max}>
              <ChartTooltipContent
                active
                label={d.label}
                format={(v) => (typeof v === "string" ? v : format(v))}
                payload={[
                  { name: "Actual", value: d.actual, color: "var(--chart-1)" },
                  { name: "Forecast", value: d.actual === undefined ? d.forecast : undefined, color: "var(--foreground)" },
                  { name: "Range", value: d.actual === undefined && d.range ? `${format(+d.range[0].toFixed(2))} – ${format(+d.range[1].toFixed(2))}` : undefined, color: "var(--border-strong)" },
                ]}
              />
            </PlotReadout>
          ) : null}
        </div>
      </HtmlPlot>
      <div className="relative ml-10 h-4 font-mono text-[11px] text-muted-foreground">
        {data.map((p, k) =>
          k % every === 0 ? (
            <span key={p.label} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-1/2" style={{ left: `${(k / n) * 100}%` }}>
              {p.label}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}
