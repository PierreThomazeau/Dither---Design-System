"use client";

import * as React from "react";
import { ArrowDownLeft01Icon, ArrowUpRight01Icon, Calendar03Icon } from "@hugeicons/core-free-icons";

import { StatCard } from "@/registry/dither/blocks/stat-card";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { WaterfallChart, type WaterfallStep } from "@/registry/dither/charts/waterfall-chart";
import { Icon } from "@/registry/dither/lib/icon";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";

import { ShellButton } from "../app-shell";
import { CashForecastCard } from "../client-charts";
import { PeriodMenu } from "../controls";
import { PageHeader, Panel } from "../page-header";
import { PageLink } from "../page-transition";
import { eur, useDemo } from "../store";
import { Approvals } from "./approvals";

const months: Record<string, WaterfallStep[]> = {
  November: [{ label: "Start", value: 4.6, kind: "total" }, { label: "Customers", value: 1.4 }, { label: "Payroll", value: -0.8 }, { label: "Suppliers", value: -0.3 }, { label: "Taxes", value: -0.1 }, { label: "End", value: 4.8, kind: "total" }],
  October: [{ label: "Start", value: 4.5, kind: "total" }, { label: "Customers", value: 1.3 }, { label: "Payroll", value: -0.8 }, { label: "Suppliers", value: -0.3 }, { label: "Taxes", value: -0.1 }, { label: "End", value: 4.6, kind: "total" }],
  September: [{ label: "Start", value: 4.1, kind: "total" }, { label: "Customers", value: 1.6 }, { label: "Payroll", value: -0.8 }, { label: "Suppliers", value: -0.3 }, { label: "Taxes", value: -0.1 }, { label: "End", value: 4.5, kind: "total" }],
};

const fixed = [
  { id: "TX-8841", party: "Acme Corp", date: "Nov 24", amount: 126000, status: "Received" },
  { id: "TX-8839", party: "Cloud hosting", date: "Nov 23", amount: -18450, status: "Paid" },
  { id: "TX-8836", party: "Globex", date: "Nov 22", amount: 42900, status: "Received" },
  { id: "TX-8830", party: "Payroll, November", date: "Nov 27", amount: -816000, status: "Scheduled" },
  { id: "TX-8827", party: "Office rent", date: "Nov 20", amount: -14200, status: "Paid" },
];

/** Money in and out: the forecast, the month, what waits for approval and what is about to be paid. */
export function CashFlowView() {
  const [month, setMonth] = React.useState("November");
  const [way, setWay] = React.useState("all");
  const invoices = useDemo("invoices");
  const approved = useDemo("expenses").filter((e) => e.status === "Approved" && !["EX-305", "EX-301"].includes(e.id));
  const expected = invoices.filter((i) => i.status === "Pending" || i.status === "Overdue");
  const movements = [...approved.map((e) => ({ id: e.id, party: e.title, date: "Nov 30", amount: -e.amount, status: "Scheduled" })), ...fixed].filter((m) => way === "all" || (way === "in" ? m.amount > 0 : m.amount < 0));
  const steps = months[month];
  const gain = Math.round((steps.at(-1)!.value - steps[0].value) * 10) / 10;
  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <PageHeader
        title="Cash flow"
        status="Synced with the bank 5 min ago"
        actions={
          <>
            <ShellButton action="expense" variant="outline">New expense</ShellButton>
            <Button asChild><PageLink href="/showcase/transfer">Pay suppliers</PageLink></Button>
          </>
        }
      />
      <div className="grid gap-3 @xl:grid-cols-3">
        <StatCard label="In the bank" value="€4.82M" delta="+€0.2M" caption="this month" trend="up" sparkline={[3.8, 3.7, 4.0, 4.2, 4.1, 4.5, 4.6, 4.8]} />
        <StatCard label="Expected from customers" value={eur(expected.reduce((n, i) => n + i.amount, 0))} caption={`${expected.length} open invoices`} icon={<Icon icon={ArrowDownLeft01Icon} />} />
        <StatCard label="To pay this week" value="€25,250" caption="3 suppliers" icon={<Icon icon={Calendar03Icon} />} />
      </div>
      <div className="grid gap-4 @5xl:grid-cols-[1.4fr_1fr]">
        <CashForecastCard height={230} />
        <ChartCard
          title="What moved the balance"
          subtitle="From the first to the last day"
          action={<PeriodMenu label="Month" value={month} options={Object.keys(months)} onValueChange={setMonth} />}
          legend={<ChartLegend items={[{ label: "Balance", tone: "bg-foreground" }, { label: "In", tone: "bg-positive" }, { label: "Out", tone: "bg-destructive" }, { label: "Headroom", kind: "dither" }]} />}
        >
          <WaterfallChart steps={steps} delta={`+€${gain}M`} format={(n) => `€${n.toFixed(1)}M`} height={210} />
        </ChartCard>
      </div>
      <div className="grid items-start gap-4 @5xl:grid-cols-[1fr_1.4fr]">
        <Approvals history />
        <Panel
          title="Movements"
          action={
            <Tabs value={way} onValueChange={setWay}>
              <TabsList size="xs">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="in">In</TabsTrigger>
                <TabsTrigger value="out">Out</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        >
          <ul className="flex flex-col divide-y">
            {movements.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3 text-sm first:pt-0 last:pb-0">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border text-muted-foreground"><Icon icon={m.amount > 0 ? ArrowDownLeft01Icon : ArrowUpRight01Icon} /></span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{m.party}</span>
                  <span className="font-mono text-xs text-muted-foreground">{m.id} · {m.date}</span>
                </span>
                {m.status === "Scheduled" ? <Badge variant="outline">Scheduled</Badge> : null}
                <span className={`text-right font-mono tabular ${m.amount > 0 ? "text-positive-ink" : ""}`}>{m.amount > 0 ? "+" : "−"}{eur(Math.abs(m.amount))}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
