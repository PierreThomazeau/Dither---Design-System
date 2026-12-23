"use client";

import * as React from "react";

import { CarryoverChart, type CarryoverEvent } from "@/registry/dither/charts/carryover-chart";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const day = (t: number) => DAYS[Math.min(4, Math.floor(t / 24))];
const time = (t: number) => `${day(t)} ${String(Math.floor(t % 24)).padStart(2, "0")}:${String(Math.round((t % 1) * 60)).padStart(2, "0")}`;

export default function ChartCarryover() {
  const count = React.useRef(3);
  const [events, setEvents] = React.useState<CarryoverEvent[]>([
    { id: "r1", at: 10, amount: 60, label: "Release 4.1" },
    { id: "r2", at: 34, amount: 90, label: "Release 4.2" },
    { id: "r3", at: 62, amount: 75, label: "Release 4.3" },
  ]);
  return (
    <ChartCard
      title="Support load after each release"
      subtitle="Open tickets. Drag a release, or click the plot to add one"
      legend={<ChartLegend items={[{ label: "Selected release" }, { label: "Just shipped", tone: "bg-foreground" }, { label: "Fading out", kind: "dither" }]} />}
    >
      <CarryoverChart
        events={events}
        onEventsChange={setEvents}
        createEvent={(at) => {
          count.current += 1;
          return { id: `r${count.current}`, at, amount: 60, label: `Release 4.${count.current}` };
        }}
        domain={[0, 120]}
        step={0.5}
        model={{ rise: 9, halfLife: 22 }}
        marker={{ at: 104, label: "Weekend on call" }}
        limit={50}
        ticks={[12, 36, 60, 84, 108]}
        formatTick={day}
        formatTime={time}
      />
    </ChartCard>
  );
}
