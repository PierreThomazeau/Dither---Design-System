"use client";

import * as React from "react";
import { ChartHistogramIcon, File02Icon, Invoice03Icon, PlayIcon, SparklesIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

import { AgentStep, AgentSteps } from "@/registry/dither/blocks/agent-step";
import { Sparkline } from "@/registry/dither/blocks/sparkline";
import { StatCard } from "@/registry/dither/blocks/stat-card";
import { Icon } from "@/registry/dither/lib/icon";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { SidePanelContent, SidePanelFooter, SidePanelHeader } from "@/registry/dither/ui/side-panel";
import { Switch } from "@/registry/dither/ui/switch";
import { toast } from "@/registry/dither/ui/toast";

import { PagePanel } from "../app-shell";
import { useOpenPanel } from "../controls";
import { PageHeader } from "../page-header";
import { PageLink } from "../page-transition";

type Agent = { id: string; name: string; about: string; when: string; icon: IconSvgElement; runs: number[]; saved: number; steps: [string, string][]; link?: { href: string; label: string } };

const AGENTS: Agent[] = [
  { id: "atlas", name: "Atlas agent", about: "Answers questions on money, from payments, customers and support.", when: "On demand", icon: SparklesIcon, runs: [18, 22, 20, 31, 28, 36, 41], saved: 9, steps: [["Read payments", "1,840 records"], ["Read customers", "210 records"], ["Write the answer", "Finance channel"]], link: { href: "/showcase/connections", label: "Connections" } },
  { id: "weekly", name: "Weekly delivery report", about: "Reads the board and writes one page for the leads.", when: "Mondays at 9:00", icon: ChartHistogramIcon, runs: [1, 1, 1, 1, 1, 1, 1], saved: 3, steps: [["Read the board", "11 tasks"], ["Compare with last week", "4 squads"], ["Write the report", "1 page"]], link: { href: "/showcase/copilot-chat", label: "Last report" } },
  { id: "chaser", name: "Invoice chaser", about: "Writes a polite reminder when an invoice is late. You approve it first.", when: "Every day at 8:00", icon: Invoice03Icon, runs: [4, 6, 3, 5, 7, 4, 3], saved: 5, steps: [["Read the invoices", "18 invoices"], ["Find the late ones", "3 found"], ["Write reminders", "Waiting for you"]], link: { href: "/showcase/invoices/overdue", label: "Overdue invoices" } },
  { id: "notes", name: "Release notes", about: "Turns the finished tasks of a sprint into notes people can read.", when: "When a sprint ends", icon: File02Icon, runs: [1, 0, 1, 0, 1, 0, 1], saved: 2, steps: [["Read finished tasks", "3 tasks"], ["Group by theme", "2 themes"], ["Write the notes", "Draft"]], link: { href: "/showcase/kanban-board", label: "Board" } },
];

/** Agents: on or off, their last week, and a run that can be watched in the Side Panel. */
export function AgentsView() {
  const openPanel = useOpenPanel();
  const [on, setOn] = React.useState<Record<string, boolean>>({ atlas: true, weekly: true, chaser: true, notes: false });
  const [current, setCurrent] = React.useState("weekly");
  /** The run being watched: `step` counts the finished steps. */
  const [run, setRun] = React.useState<{ id: string; step: number } | null>(null);
  const timer = React.useRef(0);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const agent = AGENTS.find((a) => a.id === current)!;
  const running = run && run.step < 3 ? run.id : null;
  const start = (a: Agent) => {
    setCurrent(a.id);
    openPanel();
    window.clearTimeout(timer.current);
    const go = (step: number) => {
      setRun({ id: a.id, step });
      if (step < 3) timer.current = window.setTimeout(() => go(step + 1), 1300);
      else toast.success(`${a.name} is done`, { description: `${a.steps[2][0]}: ${a.steps[2][1].toLowerCase()}` });
    };
    go(0);
  };
  const steps = (a: Agent) => (run?.id === a.id ? run.step : 3);
  const active = AGENTS.filter((a) => on[a.id]);

  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <PagePanel label="Agent run">
        <SidePanelHeader title={agent.name} description={running === agent.id ? "Running now" : agent.when} />
        <SidePanelContent>
          <p className="text-sm leading-6 text-muted-foreground">{agent.about}</p>
          <section aria-live="polite" className="flex flex-col gap-3 rounded-[calc(var(--radius-surface)-8px)] border bg-surface p-4">
            <h3 className="text-sm font-semibold">{run?.id === agent.id ? "This run" : "Last run"}</h3>
            <AgentSteps>
              {agent.steps.map(([title, detail], i) => {
                const status = i < steps(agent) ? "done" : i === steps(agent) ? "running" : "queued";
                return <AgentStep key={title} title={title} detail={status === "done" ? detail : undefined} status={status} />;
              })}
            </AgentSteps>
          </section>
        </SidePanelContent>
        <SidePanelFooter>
          {agent.link ? <Button asChild variant="outline"><PageLink href={agent.link.href}>{agent.link.label}</PageLink></Button> : null}
          <Button loading={running === agent.id} onClick={() => start(agent)}>Run now</Button>
        </SidePanelFooter>
      </PagePanel>
      <PageHeader title="Agents" status={`${active.length} of ${AGENTS.length} on`} actions={<Button asChild><PageLink href="/showcase/copilot-home">Describe a new one</PageLink></Button>} />
      <div className="grid gap-3 @xl:grid-cols-3">
        <StatCard label="Runs this week" value={`${active.reduce((n, a) => n + a.runs.reduce((x, y) => x + y, 0), 0)}`} caption="all agents" sparkline={AGENTS[0].runs} trend="up" />
        <StatCard label="Time given back" value={`${active.reduce((n, a) => n + a.saved, 0)} h`} caption="this week, estimated" />
        <StatCard label="Waiting for you" value={on.chaser ? "3" : "0"} caption="reminders to approve" />
      </div>
      <ul className="grid gap-4 @2xl:grid-cols-2">
        {AGENTS.map((a) => (
          <li key={a.id} className="flex flex-col gap-1 rounded-surface bg-background-muted p-1">
            <div className="flex flex-1 flex-col gap-4 rounded-[calc(var(--radius-surface)-4px)] border bg-surface p-4 shadow-xs">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border"><Icon icon={a.icon} /></span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <h2 className="text-sm font-semibold">{a.name}</h2>
                  <p className="text-sm text-muted-foreground">{a.about}</p>
                </div>
                <Switch aria-label={`${a.name} on`} checked={on[a.id]} onCheckedChange={(v) => setOn((s) => ({ ...s, [a.id]: v }))} />
              </div>
              <Sparkline data={a.runs} dither={on[a.id]} className={`mt-auto h-10 ${on[a.id] ? "text-chart-1" : "text-border-strong"}`} label={`Runs of ${a.name} over the last 7 days`} />
            </div>
            <div className="flex items-center gap-2 py-1 pr-1.5 pl-3">
              {running === a.id ? <Badge variant="brand">Running</Badge> : <span className="truncate text-xs text-muted-foreground">{on[a.id] ? a.when : "Paused"}</span>}
              <Button variant="ghost" size="sm" className="ml-auto" onClick={() => { setCurrent(a.id); openPanel(); }}>Details</Button>
              <Button variant="outline" size="sm" disabled={!on[a.id] || running !== null} aria-label={`Run ${a.name}`} onClick={() => start(a)}><Icon icon={PlayIcon} />Run</Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
