"use client";

import * as React from "react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { BulletChart } from "@/registry/dither/charts/bullet-chart";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { ColumnChart } from "@/registry/dither/charts/column-chart";
import { Icon } from "@/registry/dither/lib/icon";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";

import { PeriodMenu, SearchField } from "../controls";
import { PageHeader } from "../page-header";
import { PageLink } from "../page-transition";

const reports = [
  { href: "/showcase/reports/q4-capacity-plan", title: "Q4 capacity plan", about: "Hours per squad until the end of the year, and who can help whom.", by: "CM", when: "Today", tag: "Plan" },
  { href: "/showcase/reports/sprint-24-retro", title: "Sprint 24 retro", about: "What went well, what did not, and four decisions.", by: "IM", when: "Mon", tag: "Retro" },
  { href: "/showcase/copilot-chat", title: "Q4 delivery report", about: "Velocity, review backlog and the top three risks. Written with Copilot.", by: "LD", when: "Nov 24", tag: "Delivery" },
  { href: "/showcase/release-planner", title: "Release planner", about: "Support load each release leaves for the weekend.", by: "HL", when: "Nov 20", tag: "Plan" },
];

const windows = {
  "Last 6 sprints": [["S19", 76, 65], ["S20", 78, 74], ["S21", 80, 65], ["S22", 82, 73], ["S23", 86, 71], ["S24", 82, 50]],
  "Last 3 sprints": [["S22", 82, 73], ["S23", 86, 71], ["S24", 82, 50]],
} as const;

export function ReportsView() {
  const [query, setQuery] = React.useState("");
  const [period, setPeriod] = React.useState<string>("Last 6 sprints");
  const q = query.trim().toLowerCase();
  const shown = reports.filter((r) => `${r.title} ${r.about} ${r.tag}`.toLowerCase().includes(q));
  const data = windows[period as keyof typeof windows];
  const rate = Math.round((data.reduce((n, d) => n + d[2], 0) / data.reduce((n, d) => n + d[1], 0)) * 100);
  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <PageHeader title="Reports" status="Updated 10 min ago" actions={<Button asChild><PageLink href="/showcase/copilot-home">Write with Copilot</PageLink></Button>} />
      <div className="grid gap-4 @4xl:grid-cols-2">
        <ChartCard
          title="Delivery, all squads"
          subtitle="Points shipped vs. planned"
          action={<PeriodMenu label="Period" value={period} options={Object.keys(windows)} onValueChange={setPeriod} />}
          legend={<ChartLegend items={[{ label: "Shipped", tone: "bg-foreground/85" }, { label: "Current sprint" }, { label: "Planned", kind: "dither" }]} />}
        >
          <ColumnChart delta={`${rate}% shipped`} height={220} data={data.map(([label, planned, actual]) => ({ label, planned, actual }))} />
        </ChartCard>
        <ChartCard
          title="Goals of the quarter"
          subtitle="Where we are, and where we said we would be"
          action={<Badge variant="outline">Q4 2026</Badge>}
          legend={<ChartLegend items={[{ label: "On track", tone: "bg-foreground/85" }, { label: "Behind", tone: "bg-chart-4" }, { label: "Still to do", kind: "dither" }]} />}
        >
          <BulletChart
            data={[
              { label: "Tasks shipped on time", caption: "Target 80%", display: "84%", value: 84, target: 80, range: [65, 90] },
              { label: "Teams active each week", caption: "Target 420", display: "391", value: 70, target: 76, range: [58, 84] },
              { label: "Accessibility issues fixed", caption: "Target 90%", display: "72%", value: 72, target: 90, range: [70, 95] },
              { label: "Team health", caption: "Target 8 of 10", display: "8.0", value: 80, target: 80, range: [70, 90] },
            ]}
          />
        </ChartCard>
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold tracking-tight">All reports</h2>
          <SearchField value={query} onValueChange={setQuery} label="Search reports" className="max-w-56" />
        </div>
        <ul className="flex flex-col divide-y rounded-surface border bg-surface px-2 shadow-xs">
          {shown.map((r) => (
            <li key={r.href} className="py-1">
              <PageLink href={r.href} className="group flex items-center gap-4 rounded-field p-3 outline-none hover:bg-hover focus-visible:shadow-focus">
                <Avatar size="sm"><AvatarFallback>{r.by}</AvatarFallback></Avatar>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">{r.title}</span>
                  <span className="truncate text-sm text-muted-foreground">{r.about}</span>
                </span>
                <Badge variant="outline" className="max-sm:hidden">{r.tag}</Badge>
                <span className="w-14 text-right font-mono text-xs text-muted-foreground">{r.when}</span>
                <Icon icon={ArrowRight01Icon} className="text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </PageLink>
            </li>
          ))}
          {shown.length ? null : <li className="py-10 text-center text-sm text-muted-foreground">No report matches “{query}”.</li>}
        </ul>
      </section>
    </div>
  );
}
