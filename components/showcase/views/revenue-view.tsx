"use client";

import * as React from "react";

import { StatCard, type StatCardProps } from "@/registry/dither/blocks/stat-card";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { FunnelChart } from "@/registry/dither/charts/funnel-chart";
import { RankingChart } from "@/registry/dither/charts/ranking-chart";
import { WaterfallChart, type WaterfallStep } from "@/registry/dither/charts/waterfall-chart";
import { Badge } from "@/registry/dither/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";

import { CostsMargin, RevenueStreams } from "../client-charts";
import { ExportButton } from "../controls";
import { PageHeader } from "../page-header";

const total = (label: string, value: number): WaterfallStep => ({ label, value, kind: "total" });
const drivers = (n: number, upsell: number, churn: number, pricing: number): WaterfallStep[] => [
  { label: "New", value: n },
  { label: "Upsell", value: upsell },
  { label: "Churn", value: churn },
  { label: "Pricing", value: pricing },
];

/** Every number that depends on the period picked at the top. */
const periods: Record<string, { label: string; stats: StatCardProps[]; bridge: { subtitle: string; delta: string; steps: WaterfallStep[] }; products: number[]; funnel: number[] }> = {
  q3: {
    label: "Q3 2026",
    stats: [
      { label: "Revenue", value: "€4.6M", delta: "+12%", caption: "QoQ", trend: "up", sparkline: [3.7, 3.8, 4.0, 4.1, 4.2, 4.3, 4.5, 4.6] },
      { label: "ARR", value: "€19.9M", delta: "+15%", caption: "YoY", trend: "up", sparkline: [17, 17.4, 17.9, 18, 18.6, 19.2, 19.5, 19.9] },
      { label: "Net retention", value: "110%", delta: "+1 pt", caption: "trailing 12 months", trend: "up" },
      { label: "Churn", value: "3.2%", delta: "+0.3 pts", caption: "vs Q2", trend: "down", sparkline: [2.6, 2.7, 2.7, 2.9, 2.9, 3.0, 3.1, 3.2] },
    ],
    bridge: { subtitle: "What moved revenue from Q2 to Q3", delta: "+12% QoQ", steps: [total("Q2", 4.1), ...drivers(0.6, 0.3, -0.5, 0.1), total("Q3", 4.6)] },
    products: [2.5, 2.2, 1.9, 1.5, 0.9],
    funnel: [980_000, 301_000, 33_000, 21_000],
  },
  q4: {
    label: "Q4 2026",
    stats: [
      { label: "Revenue", value: "€5.8M", delta: "+26%", caption: "QoQ", trend: "up", sparkline: [4.1, 4.3, 4.6, 4.8, 5.0, 5.3, 5.6, 5.8] },
      { label: "ARR", value: "€22.4M", delta: "+18%", caption: "YoY", trend: "up", sparkline: [18, 18.6, 19.2, 19.9, 20.5, 21.1, 21.8, 22.4] },
      { label: "Net retention", value: "112%", delta: "+2 pts", caption: "trailing 12 months", trend: "up" },
      { label: "Churn", value: "3.4%", delta: "+0.2 pts", caption: "vs Q3", trend: "down", sparkline: [2.9, 3.0, 3.1, 3.0, 3.2, 3.3, 3.3, 3.4] },
    ],
    bridge: { subtitle: "What moved revenue from Q3 to Q4", delta: "+26% QoQ", steps: [total("Q3", 4.6), ...drivers(0.9, 0.5, -0.6, 0.4), total("Q4", 5.8)] },
    products: [2.8, 2.4, 2.1, 1.4, 0.8],
    funnel: [1_200_000, 384_000, 41_000, 28_000],
  },
  ytd: {
    label: "2026",
    stats: [
      { label: "Revenue", value: "€18.2M", delta: "+31%", caption: "YoY", trend: "up", sparkline: [3.7, 3.7, 4.1, 4.1, 4.6, 4.6, 5.8, 5.8] },
      { label: "ARR", value: "€22.4M", delta: "+18%", caption: "YoY", trend: "up", sparkline: [18, 18.6, 19.2, 19.9, 20.5, 21.1, 21.8, 22.4] },
      { label: "Net retention", value: "111%", delta: "+4 pts", caption: "vs 2025", trend: "up" },
      { label: "Churn", value: "3.1%", delta: "−0.4 pts", caption: "vs 2025", trend: "up", sparkline: [3.5, 3.4, 3.2, 3.0, 3.0, 3.1, 3.1, 3.1] },
    ],
    bridge: { subtitle: "What moved revenue from 2025 to 2026", delta: "+31% YoY", steps: [total("2025", 13.9), ...drivers(3.4, 1.9, -2.2, 1.2), total("2026", 18.2)] },
    products: [2.6, 2.3, 2.0, 1.5, 0.9],
    funnel: [4_100_000, 1_290_000, 142_000, 95_000],
  },
};

const products = ["Enterprise", "Pro", "Teams", "Starter", "Legacy"];
const stages = ["Visitors", "Sign-ups", "Trial", "Paid"];

export function RevenueView() {
  const [period, setPeriod] = React.useState("q4");
  const p = periods[period];
  const tag = <Badge variant="outline">{p.label}</Badge>;
  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <PageHeader
        title="Revenue analytics"
        status="Updated 2 min ago"
        actions={
          <>
            <Tabs value={period} onValueChange={setPeriod}>
              <TabsList>
                <TabsTrigger value="q3">Q3</TabsTrigger>
                <TabsTrigger value="q4">Q4</TabsTrigger>
                <TabsTrigger value="ytd">Year</TabsTrigger>
              </TabsList>
            </Tabs>
            <ExportButton name={`revenue-${period}`} rows={[["Step", "Millions of euros"], ...p.bridge.steps.map((s) => [s.label, s.value])]} />
          </>
        }
      />
      <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-4">
        {p.stats.map((s) => <StatCard key={`${s.label}`} {...s} />)}
      </div>
      <div className="grid gap-4 @5xl:grid-cols-2">
        <RevenueStreams />
        <ChartCard
          title="Revenue bridge"
          subtitle={p.bridge.subtitle}
          action={tag}
          legend={<ChartLegend items={[{ label: "Total", tone: "bg-foreground" }, { label: "Increase", tone: "bg-positive" }, { label: "Decrease", tone: "bg-destructive" }, { label: "Headroom", kind: "dither" }]} />}
        >
          <WaterfallChart delta={p.bridge.delta} format={(n) => `€${n.toFixed(1)}M`} steps={p.bridge.steps} />
        </ChartCard>
      </div>
      <div className="grid gap-4 @5xl:grid-cols-3">
        <ChartCard
          title="Return by product"
          subtitle="Revenue per euro of cost"
          action={tag}
          legend={<ChartLegend items={[{ label: "Top product" }, { label: "Profitable", tone: "bg-foreground/85" }, { label: "Below break-even", tone: "bg-destructive" }]} />}
        >
          <RankingChart max={3} breakEven={1} data={products.map((label, i) => ({ label, value: p.products[i] }))} />
        </ChartCard>
        <ChartCard
          title="Costs and margin"
          subtitle="Monthly costs with gross margin"
          action={<Badge variant="outline">Last 6 months</Badge>}
          legend={<ChartLegend items={[{ label: "Costs", tone: "bg-border-strong" }, { label: "Margin", kind: "line" }, { label: "Budget cap", kind: "dither" }]} />}
        >
          <CostsMargin />
        </ChartCard>
        <ChartCard
          title="Conversion funnel"
          subtitle="From visit to paid"
          action={tag}
          legend={<ChartLegend items={[{ label: "Converted", tone: "bg-foreground/85" }, { label: "Paid" }, { label: "Drop-off", kind: "dither" }]} />}
        >
          <FunnelChart stages={stages.map((label, i) => ({ label, value: p.funnel[i] }))} />
        </ChartCard>
      </div>
    </div>
  );
}
