"use client";

import * as React from "react";
import { Undo02Icon } from "@hugeicons/core-free-icons";

import { Panel } from "@/components/showcase/page-header";
import { StatCard } from "@/registry/dither/blocks/stat-card";
import { CarryoverChart, carriedTotal, type CarryoverEvent } from "@/registry/dither/charts/carryover-chart";
import { ChartLegend } from "@/registry/dither/charts/chart-kit";
import { ResponseCurve } from "@/registry/dither/charts/response-curve";
import { Icon } from "@/registry/dither/lib/icon";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const day = (t: number) => DAYS[Math.min(4, Math.floor(t / 24))];
const time = (t: number) => `${day(t)} ${String(Math.floor(t % 24)).padStart(2, "0")}:${String(Math.round((t % 1) * 60)).padStart(2, "0")}`;
const MODEL = { rise: 9, halfLife: 22 };
const WEEKEND = 114; // Friday 18:00
const LIMIT = 50;
const PLAN: CarryoverEvent[] = [
  { id: "mobile", at: 10, amount: 60, label: "Mobile app 8.2" },
  { id: "checkout", at: 58, amount: 95, label: "Checkout redesign" },
  { id: "billing", at: 82, amount: 70, label: "Billing rules" },
];

const resolved = (people: number) => 160 * (1 - Math.exp(-people / 4));
const coverage = Array.from({ length: 13 }, (_, i) => ({ x: i, y: resolved(i) }));

export function ReleasePlannerView() {
  const [plan, setPlan] = React.useState(PLAN);
  const [people, setPeople] = React.useState(3);
  const left = Math.round(carriedTotal(plan, WEEKEND, MODEL));
  let peak = 0, peakAt = 0;
  for (let t = 0; t <= 120; t += 0.5) {
    const v = carriedTotal(plan, t, MODEL);
    if (v > peak) [peak, peakAt] = [v, t];
  }
  const ok = left <= LIMIT;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Open when the weekend starts" value={`${left}`} caption={ok ? `Under the limit of ${LIMIT}` : `${left - LIMIT} over the limit`} />
        <StatCard label="Busiest moment" value={`${Math.round(peak)}`} caption={time(peakAt)} />
        <StatCard label="Releases this week" value={`${plan.length}`} caption="Code freeze Friday 18:00" />
      </div>
      <Panel
        title="Support tickets left by each release"
        subtitle="Drag a release to another time. Solid has just landed, dots are fading out"
        action={
          <div className="flex items-center gap-2">
            <Badge variant={ok ? "positive" : "destructive"}>{ok ? "Quiet weekend" : "Too much left"}</Badge>
            <Button variant="outline" size="sm" onClick={() => setPlan(PLAN)} disabled={plan === PLAN}>
              <Icon icon={Undo02Icon} />
              Reset
            </Button>
          </div>
        }
      >
        <CarryoverChart
          events={plan}
          onEventsChange={setPlan}
          domain={[0, 120]}
          step={0.5}
          model={MODEL}
          marker={{ at: WEEKEND, label: "Weekend" }}
          limit={LIMIT}
          ticks={[12, 36, 60, 84, 108]}
          formatTick={day}
          formatTime={time}
          height={300}
        />
        <ChartLegend items={[{ label: "Selected release" }, { label: "Just shipped", tone: "bg-foreground" }, { label: "Fading out", kind: "dither" }]} />
      </Panel>
      <Panel title="People on support" subtitle="Tickets closed per day. Drag to add people and see what the next one brings">
        <ResponseCurve
          data={coverage}
          current={{ x: people, label: `${people} people · the next closes ${Math.round(resolved(people + 1) - resolved(people))} more` }}
          onCurrentChange={setPeople}
          currentLabel="People on support"
          saturation={8}
          formatX={(n) => `${n}`}
          formatY={(n) => `${Math.round(n)}`}
        />
      </Panel>
    </div>
  );
}
