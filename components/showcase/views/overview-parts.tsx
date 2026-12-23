"use client";

import * as React from "react";
import { FilterIcon } from "@hugeicons/core-free-icons";

import { WorkloadTile } from "@/registry/dither/blocks/workload-tile";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { ProgressBars } from "@/registry/dither/charts/progress-bars";
import { Icon } from "@/registry/dither/lib/icon";
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";

import { PeriodMenu } from "../controls";
import { Panel } from "../page-header";
import { PageLink } from "../page-transition";
import { squadOf, squads, useDemo, type TaskStatus } from "../store";

const ALL = "All squads";
const tile: Record<TaskStatus, "backlog" | "not-started" | "in-progress" | "done"> = { Backlog: "backlog", "In progress": "in-progress", Review: "not-started", Done: "done" };

/** Counts of the board's tasks, by status. Each tile opens the board. */
export function Workload() {
  const [squad, setSquad] = React.useState(ALL);
  const tasks = useDemo("tasks").filter((t) => squad === ALL || squadOf(t.squad).name === squad);
  const open = tasks.filter((t) => t.status !== "Done").length;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <h2 className="text-base font-semibold tracking-tight">Workload</h2>
          <span className="text-xs text-muted-foreground">{open} open items</span>
        </div>
        <span className="flex items-center gap-2 text-muted-foreground">
          <Icon icon={FilterIcon} />
          <PeriodMenu label="Squad" value={squad} onValueChange={setSquad} options={[ALL, ...squads.map((s) => s.name)]} className="text-foreground" />
        </span>
      </div>
      <div className="grid gap-2 @xl:grid-cols-2 @5xl:grid-cols-4">
        {(Object.keys(tile) as TaskStatus[]).map((status) => {
          const list = tasks.filter((t) => t.status === status);
          const people = [...new Set(list.flatMap((t) => (t.assignee ? [t.assignee] : [])))];
          return (
            <PageLink key={status} href="/showcase/kanban-board" className="rounded-field outline-none focus-visible:shadow-focus">
              <WorkloadTile
                count={list.length}
                status={tile[status]}
                title={status}
                progress={status === "Review" ? 0.8 : undefined}
                className="h-full hover:border-border-strong"
                assignees={
                  <AvatarGroup>
                    {people.map((p) => <Avatar key={p} size="xs"><AvatarFallback>{p}</AvatarFallback></Avatar>)}
                  </AvatarGroup>
                }
              />
            </PageLink>
          );
        })}
      </div>
    </section>
  );
}

const shipped: Record<string, { values: number[]; delta: string }> = {
  "Sprint 24": { values: [62, 48, 87, 34], delta: "+12 pts" },
  "Sprint 23": { values: [71, 64, 75, 52], delta: "+4 pts" },
  "Sprint 22": { values: [58, 69, 71, 60], delta: "+9 pts" },
};

export function LeadPerformance() {
  const [sprint, setSprint] = React.useState("Sprint 24");
  const { values, delta } = shipped[sprint];
  return (
    <ChartCard
      title="Lead performance"
      subtitle="Items shipped vs. committed"
      action={<PeriodMenu label="Sprint" value={sprint} options={Object.keys(shipped)} onValueChange={setSprint} />}
      legend={<ChartLegend items={[{ label: "Highlighted lead" }, { label: "Other leads", tone: "bg-border-strong" }, { label: "Remaining", kind: "dither" }]} />}
    >
      <ProgressBars highlight={2} target={70} delta={delta} height={200} items={["Inès", "Hugo", "Léa", "Malik"].map((label, i) => ({ label, marker: label[0], value: values[i] }))} />
    </ChartCard>
  );
}

const activity = [
  { who: "HL", text: "Hugo assigned you to the capacity forecast", meta: "5 minutes ago · Core platform", tag: "Mention", kind: "mentions", href: "/showcase/reports/q4-capacity-plan", variant: "outline" },
  { who: "IM", text: "Inès commented on Shorter sign-up form", meta: "32 minutes ago · Growth", tag: "Comment", kind: "comments", href: "/showcase/squads/growth", variant: "outline" },
  { who: "LD", text: "Léa shared the Sprint 24 review slides", meta: "1 hour ago · Design system", tag: "Shared", kind: "all", href: "/showcase/inbox", variant: "default" },
  { who: "MB", text: "Malik moved Offline mode to Sprint 25", meta: "Yesterday · Mobile app", tag: "At risk", kind: "all", href: "/showcase/squads/mobile-app", variant: "destructive" },
] as const;

export function RecentActivity() {
  const [tab, setTab] = React.useState("all");
  return (
    <Panel
      title="Recent activity"
      action={
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList size="xs">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="mentions">Mentions</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      <ul className="flex flex-col">
        {activity.filter((a) => tab === "all" || a.kind === tab).map((a) => (
          <li key={a.text} className="border-b last:border-0">
            <PageLink href={a.href} className="-mx-2 my-1 flex items-center gap-3 rounded-control-min px-2 py-2 outline-none hover:bg-hover focus-visible:shadow-focus">
              <Avatar size="xs"><AvatarFallback>{a.who}</AvatarFallback></Avatar>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm">{a.text}</span>
                <span className="truncate text-xs text-muted-foreground">{a.meta}</span>
              </span>
              <Badge variant={a.variant}>{a.tag}</Badge>
            </PageLink>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
