"use client";

import * as React from "react";

import { Sparkline } from "@/registry/dither/blocks/sparkline";
import { Timeline, TimelineItem } from "@/registry/dither/blocks/timeline";
import { DitherFill } from "@/registry/dither/lib/dither";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";

import { PageHeader, Panel } from "../page-header";

type Tick = { n: number; paused: boolean; toggle: () => void };
const LiveContext = React.createContext<Tick>({ n: 0, paused: false, toggle: () => {} });

/** One clock for the page: a new reading every 5 seconds, until it is paused. */
export function LiveProvider({ children }: { children: React.ReactNode }) {
  const [n, setN] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  React.useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => !document.hidden && setN((v) => v + 1), 5000);
    return () => window.clearInterval(t);
  }, [paused]);
  return <LiveContext value={{ n, paused, toggle: () => setPaused((p) => !p) }}>{children}</LiveContext>;
}

/** Always the same walk, so the server and the browser agree. */
const reading = (i: number) => Math.round(1050 + i * 9 + Math.sin(i / 2.1) * 46 + Math.cos(i / 5) * 70);
const START = 24;

export function LiveHeader() {
  const { paused, toggle } = React.useContext(LiveContext);
  return <PageHeader title="Live analytics" status={paused ? "Paused" : "A reading every 5 seconds"} live={!paused} actions={<Button variant="outline" onClick={toggle}>{paused ? "Resume" : "Pause"}</Button>} />;
}

export function VisitorsNow() {
  const { n } = React.useContext(LiveContext);
  const data = Array.from({ length: 13 }, (_, i) => reading(START + n - 12 + i));
  const now = data[12];
  const change = Math.round((now / data[0] - 1) * 100);
  return (
    <Panel title="Visitors right now" subtitle="Across all properties">
      <div className="flex items-end justify-between gap-4">
        <span className="font-heading text-5xl leading-none font-semibold tracking-tight tabular">{now.toLocaleString("en-US")}</span>
        <Badge variant={change < 0 ? "destructive" : "positive"}>{change < 0 ? "−" : "+"}{Math.abs(change)}% in a minute</Badge>
      </div>
      <Sparkline data={data} dither className="h-16 text-chart-1" label="Visitors over the last minute" />
    </Panel>
  );
}

const pages = [
  { path: "/pricing", share: 0.32 },
  { path: "/docs/getting-started", share: 0.22 },
  { path: "/blog/q4-update", share: 0.15 },
  { path: "/signup", share: 0.12 },
];

export function TopPages() {
  const { n } = React.useContext(LiveContext);
  const now = reading(START + n);
  return (
    <Panel title="Top pages" subtitle="Live visitors by page">
      <ul className="flex flex-col gap-3">
        {pages.map((p, i) => {
          const share = p.share + Math.sin(n / 2 + i * 2) * 0.015;
          return (
            <li key={p.path} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="truncate font-mono text-xs">{p.path}</span>
                <span className="font-mono text-xs text-muted-foreground tabular">{Math.round(now * share)}</span>
              </div>
              <span className="relative h-1.5 overflow-hidden rounded-full">
                <DitherFill variant="organic" />
                <span className="absolute inset-y-0 left-0 rounded-full bg-chart-1 transition-[width] duration-500 ease-(--ease-out-soft)" style={{ width: `${share * 300}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

const events = [
  { status: "success", title: "Plan upgraded", description: "Northwind Studio moved to Teams." },
  { status: "default", title: "Report shared", description: "Q4 revenue, with 12 people." },
  { status: "warning", title: "Slow page", description: "/docs/api took more than 1.2 s." },
  { status: "error", title: "Webhook failed", description: "The billing endpoint did not answer." },
  { status: "success", title: "New customer", description: "Blue Harbor started a trial." },
  { status: "default", title: "Import finished", description: "312 rows from the ledger." },
] as const;
const clock = (s: number) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((v) => `${v}`.padStart(2, "0")).join(":");

export function EventStream() {
  const { n } = React.useContext(LiveContext);
  return (
    <Panel title="Event stream" subtitle="Most recent first">
      <Timeline>
        {[0, 1, 2, 3, 4].map((back) => {
          const i = n - back;
          const e = events[((i % events.length) + events.length) % events.length];
          return <TimelineItem key={i} status={e.status} title={e.title} description={e.description} time={clock(14 * 3600 + 131 + i * 5)} className={back === 0 && n > 0 ? "motion-safe:animate-[pixel-in_300ms_steps(1,end)]" : undefined} />;
        })}
      </Timeline>
    </Panel>
  );
}
