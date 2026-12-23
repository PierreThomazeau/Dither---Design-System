import type { Metadata } from "next";
import { Analytics01Icon, Calendar03Icon, FilterIcon, PieChartIcon, AlertCircleIcon, Search01Icon, SmileIcon, SparklesIcon } from "@hugeicons/core-free-icons";

import { DitherFill } from "@/registry/dither/lib/dither";
import { PageHeader, Panel } from "@/components/showcase/page-header";
import { PagePanel } from "@/components/showcase/app-shell";
import { ExportButton, ToastButton } from "@/components/showcase/controls";
import { PageLink } from "@/components/showcase/page-transition";
import { squads } from "@/components/showcase/squads";
import { LeadPerformance, RecentActivity, Workload } from "@/components/showcase/views/overview-parts";
import { StatCard } from "@/registry/dither/blocks/stat-card";
import { WorkloadTile } from "@/registry/dither/blocks/workload-tile";
import { ChartCard, ChartLegend, PeriodButton } from "@/registry/dither/charts/chart-kit";
import { ProgressBars } from "@/registry/dither/charts/progress-bars";
import { AiGlow } from "@/registry/dither/lib/ai-glow";
import { Icon } from "@/registry/dither/lib/icon";
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { SidePanelContent, SidePanelFooter, SidePanelHeader, SidePanelTrigger } from "@/registry/dither/ui/side-panel";
import { Timeline, TimelineItem } from "@/registry/dither/blocks/timeline";
import { Tabs, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";

export const metadata: Metadata = { title: "Team overview · Showcase" };

const rituals = [
  { title: "Growth · Sprint review", when: "Today · 14:00 · 45 min", primary: true },
  { title: "Design critique", when: "Today · 16:30 · 30 min" },
  { title: "Core platform · Planning", when: "Tomorrow · 10:00 · 1 h" },
];

/** Right-hand Side Panel: pushes the overview to the left when "Details" is pressed. */
function SprintPanel() {
  return (
    <>
      <SidePanelHeader title="Sprint 24" description="Nov 18 – Nov 29 · 4 squads" />
      <SidePanelContent>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="positive">On track</Badge>
          <Badge variant="outline">50 / 82 pts</Badge>
          <Badge variant="destructive">2 blockers</Badge>
        </div>
        <section className="flex flex-col gap-1.5 rounded-[calc(var(--radius-surface)-8px)] border bg-surface p-4">
          <h3 className="text-sm font-semibold">Goal</h3>
          <p className="text-sm leading-6 text-muted-foreground">Ship the checkout redesign to 50% of traffic and close the accessibility sign-off.</p>
        </section>
        <section className="flex flex-col gap-3 rounded-[calc(var(--radius-surface)-8px)] border bg-surface p-4">
          <h3 className="text-sm font-semibold">Activity</h3>
          <Timeline>
            <TimelineItem status="success" title="Payment step merged" description="Growth · ATL-142" time="10:42" />
            <TimelineItem status="warning" title="Mobile app at 125% capacity" description="Two tasks moved to Sprint 25" time="09:15" />
            <TimelineItem status="error" title="Accessibility sign-off blocked" description="5 specs waiting on review" time="Yesterday" />
            <TimelineItem title="Sprint started" description="82 points committed" time="Nov 18" />
          </Timeline>
        </section>
      </SidePanelContent>
      <SidePanelFooter>
        <Button asChild variant="outline"><PageLink href="/showcase/kanban-board">Open board</PageLink></Button>
        <Button asChild><PageLink href="/showcase/planning">Plan Sprint 25</PageLink></Button>
      </SidePanelFooter>
    </>
  );
}

export default function TeamOverview() {
  return (
    <>
      <PagePanel label="Sprint details"><SprintPanel /></PagePanel>
      <div className="flex flex-col gap-5 p-5 md:p-6">
        <PageHeader
          title="Team overview"
          status="Updated just now"
          people={["IM", "HL", "LD"]}
          live
          actions={
            <>
              <ExportButton name="sprint-24" rows={[["Squad", "Shipped", "Committed"], ...squads.map((s) => [s.name, s.done, s.total])]} />
              <Button asChild><PageLink href="/showcase/planning">Plan sprint</PageLink></Button>
            </>
          }
        />
        <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-4">
          <StatCard label="Delivery velocity" value="42 pts" delta="+8%" caption="vs last sprint" trend="up" icon={<Icon icon={Analytics01Icon} />} sparkline={[30, 32, 31, 35, 34, 38, 37, 42]} />
          <StatCard label="Capacity used" value="86%" delta="+3 pts" caption="across 6 squads" trend="neutral" icon={<Icon icon={PieChartIcon} />} sparkline={[80, 82, 81, 84, 83, 85, 84, 86]} />
          <StatCard label="Open blockers" value="7" delta="+3" caption="since Monday" trend="down" icon={<Icon icon={AlertCircleIcon} />} sparkline={[3, 4, 4, 5, 4, 6, 6, 7]} />
          <StatCard label="Team health" value="8.2/10" delta="+0.4" caption="pulse survey" trend="up" icon={<Icon icon={SmileIcon} />} sparkline={[7.4, 7.5, 7.7, 7.6, 7.9, 8, 8.1, 8.2]} />
        </div>

        <Workload />

        <div className="grid gap-4 @5xl:grid-cols-[1.6fr_1fr]">
          <LeadPerformance />
          <section className="flex flex-col gap-1 rounded-surface bg-background-muted p-1">
            <div className="flex items-start justify-between gap-3 px-3 pt-2 pb-1.5">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-base font-semibold tracking-tight">Sprint 24 progress</h2>
                <p className="text-sm text-muted-foreground">Ends Friday · 4 days left</p>
              </div>
              <SidePanelTrigger asChild view="default">
                <Button variant="outline" size="sm">
                  Details
                </Button>
              </SidePanelTrigger>
            </div>
            <div className="flex flex-1 flex-col gap-4 rounded-[calc(var(--radius-surface)-4px)] border bg-surface p-4 shadow-xs">
              {squads.map((s) => (
                <div key={s.name} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{s.name}</span>
                    <span className="font-mono text-xs text-muted-foreground tabular">
                      {s.done} / {s.total} pts
                    </span>
                  </div>
                  <span className="relative h-1.5 overflow-hidden rounded-full">
                    <DitherFill variant="organic" />
                    <span className="absolute inset-y-0 left-0 rounded-full bg-foreground" style={{ width: `${(s.done / s.total) * 100}%` }} />
                  </span>
                </div>
              ))}
              <dl className="mt-auto grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t pt-3 text-sm">
                <dt className="text-muted-foreground">Shipped</dt>
                <dd className="text-right font-mono text-xs tabular">50 / 82 pts</dd>
                <dt className="text-muted-foreground">Forecast</dt>
                <dd className="text-right">On track for 3 of 4 squads</dd>
                <dt className="text-muted-foreground">At risk</dt>
                <dd className="text-right text-destructive-ink">Mobile app · 2 blockers</dd>
              </dl>
            </div>
          </section>
        </div>

        <div className="grid gap-4 @3xl:grid-cols-2">
          <Panel title="Squad leads" subtitle="Load and focus this sprint">
            <ul className="flex flex-col gap-3">
              {squads.map((l) => (
                <li key={l.slug} className="flex items-center gap-3">
                  <Avatar size="sm">
                    <AvatarFallback>{l.initials}</AvatarFallback>
                  </Avatar>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{l.lead}</span>
                    <span className="truncate text-xs text-muted-foreground">{l.name} · {l.focus}</span>
                  </span>
                  <Button asChild variant="outline" size="sm"><PageLink href={`/showcase/squads/${l.slug}`}>View</PageLink></Button>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Upcoming rituals" subtitle="Today and tomorrow" action={<Button asChild variant="ghost" size="sm"><PageLink href="/showcase/planning">Open planning</PageLink></Button>}>
            <ul className="flex flex-col gap-2">
              {rituals.map((r) => (
                <li key={r.title} className="flex items-center gap-3 rounded-field border p-2.5 pl-3">
                  <span className="flex size-8 items-center justify-center rounded-control border text-muted-foreground">
                    <Icon icon={Calendar03Icon} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{r.title}</span>
                    <span className="truncate font-mono text-xs text-muted-foreground">{r.when}</span>
                  </span>
                  <ToastButton size="sm" variant={r.primary ? "default" : "outline"} message={`Joining ${r.title}`} description="The call opens in a new window.">Join</ToastButton>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid gap-4 @5xl:grid-cols-[1.6fr_1fr]">
          <RecentActivity />
          <section className="relative isolate flex flex-col gap-3 overflow-hidden rounded-surface border bg-surface p-5 shadow-xs">
            <AiGlow direction="to-b" className="bottom-1/2" />
            <span className="flex size-8 items-center justify-center rounded-control border bg-surface">
              <Icon icon={SparklesIcon} />
            </span>
            <h2 className="mt-auto text-lg font-semibold tracking-tight">Your week, summarised</h2>
            <p className="text-sm text-muted-foreground">6 items closed and 2 due today. Get a quick recap before the Sprint 24 review.</p>
            <div className="flex gap-2">
              <Button asChild>
                <PageLink href="/showcase/copilot-home">
                  <Icon icon={SparklesIcon} />
                  Ask for a recap
                </PageLink>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
