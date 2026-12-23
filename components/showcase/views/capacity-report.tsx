"use client";

import * as React from "react";

import { HoursBar } from "@/components/showcase/hours-bar";
import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { SplitBar } from "@/registry/dither/charts/split-bar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Label } from "@/registry/dither/ui/label";
import { Slider } from "@/registry/dither/ui/slider";
import { toast } from "@/registry/dither/ui/toast";

import { ShareButton } from "../controls";
import { PageHeader } from "../page-header";
import { squads } from "../store";

/** Hours a week: what each squad can do, and what it is asked to do. */
const BASE = [
  { slug: "growth", can: 140, asked: 129 },
  { slug: "core-platform", can: 105, asked: 102 },
  { slug: "design-system", can: 105, asked: 85 },
  { slug: "mobile-app", can: 70, asked: 88 },
] as const;

/** The capacity plan: move hours from Design system to Mobile app and read the result. */
export function CapacityReport() {
  const [lent, setLent] = React.useState([0]);
  const hours = lent[0];
  const plan = BASE.map((b) => ({
    ...b,
    name: squads.find((s) => s.slug === b.slug)!.name,
    can: b.can + (b.slug === "mobile-app" ? hours : b.slug === "design-system" ? -hours : 0),
  }));
  const over = plan.filter((p) => p.asked > p.can);
  const can = plan.reduce((n, p) => n + p.can, 0);
  const asked = plan.reduce((n, p) => n + p.asked, 0);
  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <PageHeader title="Q4 capacity plan" status="Edited today by Claire" people={["CM", "HL"]} actions={<ShareButton />} />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 py-4">
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold tracking-tight">Mobile app needs 18 hours a week that Design system has</h2>
          <p className="leading-7 text-muted-foreground">
            Until the end of the year, three squads fit in their week and one does not. Mobile app has been asked for 88 hours and can do 70, because two roles are still open.
            Design system finished its sprint early. The simplest fix is to lend hours, not to cut the offline mode.
          </p>
        </section>
        <section className="flex flex-col gap-5 rounded-surface border bg-surface p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label id="lend">Hours lent by Design system each week</Label>
            <span className="flex items-center gap-3">
              <span className="font-mono text-sm tabular">{hours} h</span>
              <Badge variant={over.length ? "destructive" : "positive"}>{over.length ? `${over.map((o) => o.name).join(", ")} over` : "Everyone fits"}</Badge>
            </span>
          </div>
          <Slider value={lent} onValueChange={setLent} max={30} step={1} aria-labelledby="lend" />
          <div className="grid gap-6 pt-2 sm:grid-cols-2">
            {plan.map((p) => (
              <div key={p.slug} className="flex flex-col gap-2">
                <span className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span className={p.asked > p.can ? "text-destructive-ink" : "text-muted-foreground"}>{p.asked > p.can ? `${p.asked - p.can} h too many` : `${p.can - p.asked} h free`}</span>
                </span>
                <HoursBar total={Math.max(p.can, p.asked)} display={`${p.asked}h`} caption={`of ${p.can}h`} parts={[{ label: "Asked", value: Math.min(p.asked, p.can), tone: "bg-foreground/85" }, ...(p.asked > p.can ? [{ label: "Over", value: p.asked - p.can, tone: "bg-destructive" }] : [])]} />
              </div>
            ))}
          </div>
        </section>
        <ChartCard
          title="Room in the week"
          subtitle="Hours free, or missing, per squad"
          legend={<ChartLegend items={[{ label: "Missing", tone: "bg-destructive" }, { label: "Free", tone: "bg-positive" }, { label: "Range", kind: "dither" }]} />}
        >
          <SplitBar negativeLabel="Missing" positiveLabel="Free" format={(n) => `${n}h`} data={plan.map((p) => ({ label: p.name, value: p.can - p.asked }))} />
        </ChartCard>
        <section className="flex flex-col items-start gap-3">
          <h2 className="text-xl font-semibold tracking-tight">What to decide</h2>
          <p className="leading-7 text-muted-foreground">
            Together the squads are asked for {asked} hours and can do {can}. {over.length ? "As long as one squad is over, the offline mode slips into January." : `Lending ${hours} hours a week is enough, and Design system keeps a margin for the accessibility review.`}
          </p>
          <Button disabled={over.length > 0} onClick={() => toast.success("Plan approved", { description: `Design system lends ${hours} h a week to Mobile app.` })}>Approve this plan</Button>
        </section>
      </div>
    </div>
  );
}
