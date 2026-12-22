"use client";

import * as React from "react";
import { CreditCardIcon, Database01Icon, File02Icon, Mail01Icon, Message01Icon, SparklesIcon } from "@hugeicons/core-free-icons";

import { Panel } from "@/components/showcase/page-header";
import { FlowMap, FlowNode, FlowPort, type FlowLink } from "@/registry/dither/blocks/flow-map";
import { StatCard } from "@/registry/dither/blocks/stat-card";
import { ChartLegend } from "@/registry/dither/charts/chart-kit";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Switch } from "@/registry/dither/ui/switch";
import { toast } from "@/registry/dither/ui/toast";

const SOURCES = [
  { id: "payments", name: "Payments", icon: CreditCardIcon, rate: 1840, volume: 0.95, y: 20 },
  { id: "crm", name: "Customers", icon: Database01Icon, rate: 210, volume: 0.25, y: 172 },
  { id: "inbox", name: "Support inbox", icon: Mail01Icon, rate: 460, volume: 0.5, y: 324 },
];

function Head({ icon, title, detail, bad }: { icon: typeof Mail01Icon; title: string; detail: string; bad?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full bg-background-muted", bad && "bg-destructive/10 text-destructive-ink")}><Icon icon={icon} /></span>
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className={cn("text-xs text-muted-foreground", bad && "text-destructive-ink")}>{detail}</p>
      </div>
    </div>
  );
}

export function ConnectionsView() {
  const [reads, setReads] = React.useState<Record<string, boolean>>({ payments: true, crm: true, inbox: true });
  const [expired, setExpired] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const bad = (id: string) => id === "inbox" && expired;
  const flowing = SOURCES.filter((s) => reads[s.id] && !bad(s.id));
  const rate = flowing.reduce((n, s) => n + s.rate, 0);
  const load = rate / 2510;

  const links: FlowLink[] = [
    ...SOURCES.filter((s) => reads[s.id]).map((s): FlowLink =>
      bad(s.id)
        ? { id: s.id, from: s.id, to: `agent/${s.id}`, blocked: true, tone: "destructive", label: "Access expired", description: `${s.name} to Atlas agent, blocked: access expired` }
        : { id: s.id, from: s.id, to: `agent/${s.id}`, volume: s.volume, tone: s.id === "payments" ? "highlight" : "neutral", label: `${s.rate.toLocaleString("en-GB")} / h`, description: `${s.name} to Atlas agent, ${s.rate} records an hour` },
    ),
    { id: "report", from: "agent/report", to: "report", volume: load * 0.35, description: "Atlas agent to Weekly report" },
    { id: "chat", from: "agent/chat", to: "chat", volume: load * 0.7, description: "Atlas agent to Finance channel" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Records read" value={rate.toLocaleString("en-GB")} caption="per hour, all sources" />
        <StatCard label="Sources connected" value={`${flowing.length} of 3`} caption={expired ? "Support inbox needs access" : flowing.length < 3 ? `${3 - flowing.length} paused by you` : "Everything is up to date"} />
        <StatCard label="Answers written" value={`${Math.round(load * 64)}`} caption="today, by Atlas" />
      </div>
      <Panel
        title="What Atlas reads and writes"
        subtitle="The denser a link, the more goes through it. Move the cards as you like"
        action={<Badge variant={expired && reads.inbox ? "destructive" : "positive"}>{expired && reads.inbox ? "1 link is blocked" : "All links are live"}</Badge>}
      >
        <FlowMap links={links} label="Connections of the Atlas agent" height={470} minWidth={860}>
          {SOURCES.map((s) => (
            <FlowNode key={s.id} id={s.id} x={0} y={s.y} label={`${s.name}, source`} className="w-48">
              <Head icon={s.icon} title={s.name} detail={bad(s.id) ? "Access expired" : reads[s.id] ? "Live" : "Paused"} bad={bad(s.id)} />
              {bad(s.id) ? (
                <Button
                  size="sm"
                  className="mt-3 w-full"
                  loading={busy}
                  onClick={() => {
                    setBusy(true);
                    window.setTimeout(() => {
                      setBusy(false);
                      setExpired(false);
                      setReads((r) => ({ ...r, inbox: true }));
                      toast.success("Support inbox reconnected", { description: "460 messages an hour are flowing again." });
                    }, 900);
                  }}
                >
                  Reconnect
                </Button>
              ) : null}
            </FlowNode>
          ))}
          <FlowNode id="agent" x={0.52} y={74} label="Atlas agent" className="w-60">
            <Head icon={SparklesIcon} title="Atlas agent" detail="Finance assistant" />
            <p className="mt-4 mb-1.5 text-xs text-muted-foreground">Reads</p>
            <div className="flex flex-col gap-1">
              {SOURCES.map((s) => (
                <FlowPort key={s.id} id={s.id} className="justify-between bg-background-muted">
                  {s.name}
                  <Switch aria-label={`Read ${s.name}`} checked={reads[s.id]} onCheckedChange={(on) => setReads((r) => ({ ...r, [s.id]: on }))} />
                </FlowPort>
              ))}
            </div>
            <p className="mt-4 mb-1.5 text-xs text-muted-foreground">Writes</p>
            <div className="flex flex-col gap-1">
              <FlowPort id="report" className="bg-background-muted">Weekly report</FlowPort>
              <FlowPort id="chat" className="bg-background-muted">Alerts</FlowPort>
            </div>
          </FlowNode>
          <FlowNode id="report" x={1} y={150} label="Weekly report, output" className="w-52"><Head icon={File02Icon} title="Weekly report" detail="Monday, 08:00" /></FlowNode>
          <FlowNode id="chat" x={1} y={330} label="Finance channel, output" className="w-52"><Head icon={Message01Icon} title="Finance channel" detail="As it happens" /></FlowNode>
        </FlowMap>
        <ChartLegend items={[{ label: "Busiest source" }, { label: "Dots = records on their way", kind: "dither" }, { label: "Blocked", tone: "bg-destructive" }]} />
      </Panel>
    </div>
  );
}
