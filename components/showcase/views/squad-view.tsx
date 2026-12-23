"use client";

import * as React from "react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";

import { StatCard } from "@/registry/dither/blocks/stat-card";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { ColumnChart } from "@/registry/dither/charts/column-chart";
import { Icon } from "@/registry/dither/lib/icon";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";

import { PagePanel } from "../app-shell";
import { PeriodMenu, useOpenPanel } from "../controls";
import { PageHeader, Panel } from "../page-header";
import { PageLink } from "../page-transition";
import { squadOf, taskStatuses, useDemo, type SquadSlug } from "../store";
import { TaskCard } from "./kanban-view";
import { TaskPanel } from "./task-panel";

type Detail = {
  mission: string;
  capacity: number;
  health: number[];
  sprints: { planned: number[]; actual: number[] };
  people: { name: string; role: string; initials: string }[];
  rituals: { title: string; when: string }[];
};

const details: Record<SquadSlug, Detail> = {
  growth: {
    mission: "Bring new teams in, and get them to their first board on day one.",
    capacity: 92,
    health: [7.8, 7.9, 8.1, 8, 8.3, 8.4],
    sprints: { planned: [20, 22, 22, 24, 26, 24], actual: [16, 21, 18, 23, 24, 18] },
    people: [{ name: "Inès Moreau", role: "Lead", initials: "IM" }, { name: "Jon Dale", role: "Engineer", initials: "JD" }, { name: "Sara Mendes", role: "Designer", initials: "SM" }, { name: "Tom Weber", role: "Data analyst", initials: "TW" }],
    rituals: [{ title: "Sprint planning", when: "Monday, 14:00" }, { title: "Standup", when: "Every day, 9:30" }],
  },
  "core-platform": {
    mission: "Keep the product fast, safe and open to other tools.",
    capacity: 97,
    health: [8.2, 8, 7.9, 7.9, 7.7, 7.8],
    sprints: { planned: [24, 22, 24, 22, 22, 22], actual: [22, 22, 19, 21, 18, 11] },
    people: [{ name: "Hugo Lambert", role: "Lead, on call", initials: "HL" }, { name: "Ben Keller", role: "Engineer", initials: "BK" }, { name: "Aya Mori", role: "Engineer", initials: "AM" }],
    rituals: [{ title: "1:1 with Claire", when: "Wednesday, 13:00" }, { title: "Standup", when: "Every day, 9:30" }],
  },
  "design-system": {
    mission: "One set of parts for every team, in light and in dark.",
    capacity: 81,
    health: [8.4, 8.5, 8.4, 8.7, 8.8, 8.9],
    sprints: { planned: [14, 16, 14, 16, 16, 16], actual: [12, 15, 14, 16, 15, 16] },
    people: [{ name: "Léa Dubois", role: "Lead", initials: "LD" }, { name: "Marc Rey", role: "Designer", initials: "MR" }, { name: "Nora Falk", role: "Engineer", initials: "NF" }],
    rituals: [{ title: "Design critique", when: "Tuesday, 11:00" }, { title: "Accessibility audit", when: "Thursday, 10:30" }],
  },
  "mobile-app": {
    mission: "The whole product in a pocket, with or without a connection.",
    capacity: 125,
    health: [8, 7.9, 7.6, 7.5, 7.2, 7],
    sprints: { planned: [18, 18, 20, 20, 22, 20], actual: [15, 16, 14, 13, 14, 5] },
    people: [{ name: "Malik Benali", role: "Lead", initials: "MB" }, { name: "Chloé Petit", role: "Android engineer", initials: "CP" }],
    rituals: [{ title: "1:1 with Claire", when: "Thursday, 14:00" }, { title: "iOS interviews", when: "December 3, 10:30" }],
  },
};

const OPEN = "Open tasks";

/** One squad: how it delivers, who is in it and its tasks (the same ones as on the board). */
export function SquadView({ slug }: { slug: SquadSlug }) {
  const squad = squadOf(slug);
  const d = details[slug];
  const tasks = useDemo("tasks").filter((t) => t.squad === slug);
  const openPanel = useOpenPanel();
  const [filter, setFilter] = React.useState(OPEN);
  const [selected, setSelected] = React.useState(tasks[0]?.id);
  const task = tasks.find((t) => t.id === selected);
  const shown = tasks.filter((t) => (filter === OPEN ? t.status !== "Done" : t.status === filter));
  const late = squad.done / squad.total < 0.5;
  const health = d.health.at(-1)!;
  const move = Math.round((health - d.health[0]) * 10) / 10;
  const rate = Math.round((d.sprints.actual.reduce((a, b) => a + b) / d.sprints.planned.reduce((a, b) => a + b)) * 100);

  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      {task ? <PagePanel label="Task"><TaskPanel key={task.id} task={task} /></PagePanel> : null}
      <PageHeader title={squad.name} people={d.people.map((p) => p.initials)} actions={<Button asChild><PageLink href="/showcase/kanban-board">Open board</PageLink></Button>} />
      <p className="-mt-3 max-w-2xl text-muted-foreground">{d.mission}</p>
      <div className="grid gap-3 @xl:grid-cols-3">
        <StatCard label="Shipped this sprint" value={`${squad.done} of ${squad.total}`} delta={late ? "Behind" : "On track"} caption="points" trend={late ? "down" : "up"} sparkline={d.sprints.actual} />
        <StatCard label="Capacity used" value={`${d.capacity}%`} caption={d.capacity > 100 ? "Two tasks moved to Sprint 25" : "room for small tasks"} trend={d.capacity > 100 ? "down" : "neutral"} />
        <StatCard label="Team health" value={`${health}/10`} delta={`${move < 0 ? "−" : "+"}${Math.abs(move)}`} caption="since Sprint 19" trend={move < 0 ? "down" : "up"} sparkline={d.health} />
      </div>
      <div className="grid gap-4 @4xl:grid-cols-[1.6fr_1fr]">
        <ChartCard
          title="Delivery by sprint"
          subtitle="Points shipped vs. planned"
          legend={<ChartLegend items={[{ label: "Shipped", tone: "bg-foreground/85" }, { label: "Current sprint" }, { label: "Planned", kind: "dither" }]} />}
        >
          <ColumnChart delta={`${rate}% shipped`} data={d.sprints.planned.map((planned, i) => ({ label: `S${19 + i}`, planned, actual: d.sprints.actual[i] }))} />
        </ChartCard>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="People" action={<Button asChild variant="ghost" size="sm"><PageLink href="/showcase/inbox">Write to {squad.lead.split(" ")[0]}</PageLink></Button>}>
            <ul className="flex flex-col gap-3">
              {d.people.map((p) => (
                <li key={p.name} className="flex items-center gap-3">
                  <Avatar size="sm"><AvatarFallback>{p.initials}</AvatarFallback></Avatar>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{p.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{p.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Rituals" action={<Button asChild variant="ghost" size="sm"><PageLink href="/showcase/planning">Planning</PageLink></Button>}>
            <ul className="flex flex-col gap-3">
              {d.rituals.map((r) => (
                <li key={r.title} className="flex items-center gap-3 text-sm">
                  <Icon icon={Calendar03Icon} className="shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">{r.title}</span>
                  <span className="text-xs text-muted-foreground">{r.when}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">Tasks <Badge variant="outline">{shown.length}</Badge></h2>
          <PeriodMenu label="Show" value={filter} options={[OPEN, ...taskStatuses]} onValueChange={setFilter} />
        </div>
        {shown.length ? (
          <div className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
            {shown.map((t) => (
              <button key={t.id} type="button" onClick={() => { setSelected(t.id); openPanel(); }} className="flex rounded-field text-left outline-none focus-visible:shadow-focus">
                <TaskCard task={t} className="hover:border-border-strong" />
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-field border border-dashed p-6 text-center text-sm text-muted-foreground">No task here.</p>
        )}
      </section>
    </div>
  );
}
