"use client";

import * as React from "react";

import { ChartRail, PlotReadout, usePlotHover } from "@/registry/dither/charts/chart-rail";
import { ChartTag, HtmlPlot, niceScale } from "@/registry/dither/charts/chart-kit";
import { ChartTooltipContent } from "@/registry/dither/charts/chart-tooltip";
import { DensityPlot, type Shade } from "@/registry/dither/lib/density-plot";
import { cn } from "@/registry/dither/lib/utils";

export interface CarryoverEvent {
  id: string;
  /** When it happens, in the unit of `domain`. */
  at: number;
  /** What it adds at its peak. */
  amount: number;
  label: string;
}

export interface CarryoverModel {
  /** Time to reach the peak. */
  rise: number;
  /** Time for half of it to be gone, after the peak. */
  halfLife: number;
}

/** What one event still weighs at time `t`. */
export function carried(e: CarryoverEvent, t: number, { rise, halfLife }: CarryoverModel) {
  const dt = t - e.at;
  if (dt <= 0) return 0;
  if (dt < rise) {
    const k = dt / rise;
    return e.amount * k * (2 - k);
  }
  return e.amount * 0.5 ** ((dt - rise) / halfLife);
}

/** What all of them weigh at time `t`. */
export const carriedTotal = (events: CarryoverEvent[], t: number, model: CarryoverModel) => events.reduce((s, e) => s + carried(e, t, model), 0);

export interface CarryoverChartProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  events: CarryoverEvent[];
  /** Lets the events be dragged on the rail. Leave out for a read-only chart. */
  onEventsChange?: (events: CarryoverEvent[]) => void;
  /** Adds an event where the plot is clicked. Needs `onEventsChange`. */
  createEvent?: (at: number) => CarryoverEvent;
  domain: [number, number];
  step?: number;
  model: CarryoverModel;
  /** The moment that matters: a line and a black tag. */
  marker?: { at: number; label: string };
  /** A level not to cross: dotted line. */
  limit?: number;
  /** x axis labels. */
  ticks?: number[];
  format?: (n: number) => string;
  formatTime?: (t: number) => string;
  formatTick?: (t: number) => string;
  height?: number;
}

/** Layers stacked oldest first; each one's density is the share of it that is still there. */
function layersShade(events: CarryoverEvent[], selected: string | undefined, max: number, [t0, t1]: [number, number], { rise, halfLife }: CarryoverModel): Shade {
  const order = [...events].sort((a, b) => a.at - b.at);
  let x0 = -1, total = 0;
  const layers = order.map(() => ({ top: 0, fresh: 0 }));
  return (x, y, out, { w, h }) => {
    if (x !== x0) {
      x0 = x;
      const t = t0 + (x / w) * (t1 - t0);
      total = 0;
      order.forEach((e, i) => {
        const v = carried(e, t, { rise, halfLife });
        total += v;
        layers[i].top = (total / max) * h;
        layers[i].fresh = t < e.at + rise ? 1 : v / e.amount;
      });
    }
    const top = (total / max) * h;
    if (y > top) {
      out.d = 0;
      return;
    }
    let i = 0;
    while (i < layers.length - 1 && y > layers[i].top) i++;
    // Fresh = solid (2), then the dots come apart and thin out as it fades.
    const fresh = layers[i].fresh;
    out.d = 0.16 + 1.9 * fresh ** 1.7;
    if (top - y < 2) out.d = Math.max(out.d, 0.9); // a readable contour
    out.c = order[i].id === selected ? 1 : 0;
  };
}

const COLORS = ["--foreground", "--chart-1"];

/**
 * What each event leaves behind. An event lands solid, then its layer dissolves into dither as it
 * fades: density = the share that is still there. Layers stack, oldest at the bottom; the selected one
 * is in chart-1. Drag the events under the plot to see what is left at the marker.
 */
export function CarryoverChart({
  events,
  onEventsChange,
  createEvent,
  domain,
  step = 1,
  model,
  marker,
  limit,
  ticks = [],
  format = (n) => `${Math.round(n)}`,
  formatTime = (t) => `${t}`,
  formatTick = formatTime,
  height = 240,
  className,
  ...props
}: CarryoverChartProps) {
  const [picked, setPicked] = React.useState(events[0]?.id);
  const selected = events.some((e) => e.id === picked) ? picked : events[0]?.id;
  const hover = usePlotHover();
  const [t0, t1] = domain;
  const { rise, halfLife } = model;

  const samples = 240;
  const curve = React.useMemo(
    () => Array.from({ length: samples + 1 }, (_, i) => carriedTotal(events, t0 + ((t1 - t0) * i) / samples, { rise, halfLife })),
    [events, t0, t1, rise, halfLife],
  );
  // Room for the two biggest events at once, so the scale rarely moves while one is dragged.
  const [big = 0, second = 0] = events.map((e) => e.amount).sort((a, b) => b - a);
  const { max, ticks: levels } = niceScale(Math.max(limit ?? 0, big + second * 0.8, ...curve), 4);

  const shade = React.useMemo(() => layersShade(events, selected, max, [t0, t1], { rise, halfLife }), [events, selected, max, t0, t1, rise, halfLife]);

  const u = (t: number) => (t - t0) / (t1 - t0);
  const at = hover.at === null ? null : t0 + hover.at * (t1 - t0);
  const total = at === null ? 0 : carriedTotal(events, at, model);
  const left = marker ? carriedTotal(events, marker.at, model) : 0;
  const peakI = curve.indexOf(Math.max(...curve));
  const peakAt = t0 + ((t1 - t0) * peakI) / samples;

  return (
    <div data-slot="carryover-chart" className={cn("flex flex-col", className)} {...props}>
      <p className="sr-only" aria-live="polite">
        {`Peak ${format(curve[peakI])}, ${formatTime(peakAt)}.`}
        {marker ? ` ${marker.label}: ${format(left)} left.` : ""}
      </p>
      <HtmlPlot ticks={levels} max={max} height={height} format={format} className="mt-8">
        <div
          className={cn("absolute inset-0", createEvent && onEventsChange && "cursor-copy")}
          {...hover.handlers}
          onClick={(e) => {
            if (!createEvent || !onEventsChange) return;
            const r = e.currentTarget.getBoundingClientRect();
            const raw = t0 + ((e.clientX - r.left) / r.width) * (t1 - t0);
            const event = createEvent(Math.min(t1, Math.max(t0, t0 + Math.round((raw - t0) / step) * step)));
            onEventsChange([...events, event]);
            setPicked(event.id);
          }}
        >
          <DensityPlot shade={shade} colors={COLORS} />
          {limit !== undefined ? <span aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-foreground" style={{ bottom: `${(limit / max) * 100}%` }} /> : null}
          {marker ? (
            <span aria-hidden="true" className="absolute -top-3 bottom-0 border-l border-foreground" style={{ left: `${u(marker.at) * 100}%` }}>
              <ChartTag className={cn("absolute -top-3 left-0", u(marker.at) > 0.75 ? "-translate-x-full" : u(marker.at) < 0.25 ? "" : "-translate-x-1/2")}>
                {marker.label} · {format(left)} left
              </ChartTag>
            </span>
          ) : null}
          {at !== null ? (
            <PlotReadout u={hover.at!} v={total / max}>
              <ChartTooltipContent
                active
                label={formatTime(at)}
                format={(v) => format(Number(v))}
                payload={[
                  { name: "Total", value: total, color: "var(--foreground)" },
                  ...events.filter((e) => e.id === selected).map((e) => ({ name: e.label, value: carried(e, at, model), color: "var(--chart-1)" })),
                ]}
              />
            </PlotReadout>
          ) : null}
        </div>
      </HtmlPlot>
      <div className="ml-10">
        {onEventsChange ? (
          <ChartRail
            items={events.map((e) => ({ id: e.id, value: e.at, label: e.label }))}
            min={t0}
            max={t1}
            step={step}
            format={formatTime}
            selected={selected}
            onSelect={setPicked}
            onValueChange={(id, value) => onEventsChange(events.map((e) => (e.id === id ? { ...e, at: value } : e)))}
            onRemove={events.length > 1 ? (id) => onEventsChange(events.filter((e) => e.id !== id)) : undefined}
          />
        ) : (
          <div className="border-t border-border-strong" />
        )}
        <div className="relative mt-1.5 h-4 font-mono text-[11px] text-muted-foreground">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${u(t) * 100}%` }}>
              {formatTick(t)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
