"use client";

/* Recharts-based charts preconfigured for the showcase screens (formatters are functions,
   so they must live on the client side). */
import * as React from "react";

import { PeriodMenu } from "@/components/showcase/controls";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { ComboChart } from "@/registry/dither/charts/combo-chart";
import { ForecastChart } from "@/registry/dither/charts/forecast-chart";
import { StackedArea } from "@/registry/dither/charts/stacked-area";

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const cash = [3.1, 3.3, 3.2, 3.6, 3.8, 3.7, 4.0, 4.2, 4.1, 4.5, 4.6, 4.8];
const cashData = [
  ...cash.map((v, i) => ({ label: MONTHS[i], actual: v, ...(i === cash.length - 1 ? { forecast: v, range: [v, v] as [number, number] } : {}) })),
  ...[5.0, 5.1, 5.3].map((v, i) => ({ label: MONTHS[i] === "Dec" ? "Dec ’26" : `${MONTHS[i]} ’27`, forecast: v, range: [v - 0.3 * (i + 1), v + 0.3 * (i + 1)] as [number, number] })),
];
const cashPeriods = { "Last 12 months": 12, "Last 6 months": 6, "Last 3 months": 3 } as const;

/** Cash balance and its forecast, over the period picked in the card. */
export function CashForecastCard({ height = 240 }: { height?: number }) {
  const [period, setPeriod] = React.useState<string>("Last 12 months");
  const months = cashPeriods[period as keyof typeof cashPeriods];
  return (
    <ChartCard
      title="Cash balance"
      subtitle="Monthly actuals and 3-month forecast"
      action={<PeriodMenu label="Period" value={period} options={Object.keys(cashPeriods)} onValueChange={setPeriod} />}
      legend={<ChartLegend items={[{ label: "Actual", kind: "line" }, { label: "Forecast", kind: "dashed" }, { label: "Confidence range", kind: "dither" }]} />}
    >
      <ForecastChart data={cashData.slice(12 - months)} today="Nov" format={(n) => `€${n}M`} height={height} />
    </ChartCard>
  );
}

const streams = Array.from({ length: 24 }, (_, i) => {
  const w = i - 12;
  return {
    week: `W${i + 25}`,
    subscriptions: 1.6 + w * 0.06 + Math.sin(i / 2) * 0.1,
    services: 1.0 + w * 0.03 + Math.cos(i / 3) * 0.1,
    addons: 0.5 + w * 0.025,
  };
});

export function RevenueStreams() {
  const [period, setPeriod] = React.useState("Last 12 weeks");
  return (
    <ChartCard
      title="Revenue by stream"
      subtitle="Weekly revenue, stacked"
      action={<PeriodMenu label="Period" value={period} options={["Last 24 weeks", "Last 12 weeks", "Last 6 weeks"]} onValueChange={setPeriod} />}
      legend={<ChartLegend items={[{ label: "Subscriptions" }, { label: "Services", tone: "bg-chart-4" }, { label: "Add-ons", tone: "bg-chart-3" }, { label: "Total", kind: "line", tone: "bg-foreground" }]} />}
    >
      <StackedArea
        data={streams.slice(-Number(period.match(/\d+/)![0]))}
        xKey="week"
        format={(n) => `€${n.toFixed(0)}M`}
        series={[
          { key: "subscriptions", label: "Subscriptions" },
          { key: "services", label: "Services" },
          { key: "addons", label: "Add-ons" },
        ]}
      />
    </ChartCard>
  );
}

export function CostsMargin() {
  return (
    <ComboChart
      formatBar={(n) => `€${n}M`}
      data={[
        { label: "Jun", bar: 1.6, cap: 2.8, line: 41 },
        { label: "Jul", bar: 1.9, cap: 2.8, line: 39 },
        { label: "Aug", bar: 1.4, cap: 2.8, line: 44 },
        { label: "Sep", bar: 2.1, cap: 2.8, line: 45 },
        { label: "Oct", bar: 2.2, cap: 2.8, line: 46 },
        { label: "Nov", bar: 2.0, cap: 2.8, line: 47 },
      ]}
    />
  );
}
