"use client";

import * as React from "react";

import { Panel } from "@/components/showcase/page-header";
import { ChartLegend } from "@/registry/dither/charts/chart-kit";
import { ForecastChart } from "@/registry/dither/charts/forecast-chart";
import { DitherText } from "@/registry/dither/lib/dither-text";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Button } from "@/registry/dither/ui/button";
import { LiftAction } from "@/registry/dither/ui/lift-action";
import { RadioGroup, RadioGroupItem } from "@/registry/dither/ui/radio-group";
import { Switch } from "@/registry/dither/ui/switch";

const PAYEES = [
  { id: "kern", name: "Studio Kern", initials: "SK", note: "Invoice 0312 · due today", amount: 2400 },
  { id: "halden", name: "Halden Hosting", initials: "HH", note: "December · due in 3 days", amount: 8650 },
  { id: "osei", name: "Osei & Partners", initials: "OP", note: "Quarterly audit · due in 6 days", amount: 14200 },
];
const eur = (n: number) => `€${n.toLocaleString("en-GB", { minimumFractionDigits: 2 })}`;
const past = [61, 58, 66, 63, 71, 69, 74, 72];

export function TransferView() {
  const [id, setId] = React.useState("kern");
  const [round, setRound] = React.useState(0);
  const [paid, setPaid] = React.useState<string[]>([]);
  const [fail, setFail] = React.useState(false);
  const p = PAYEES.find((x) => x.id === id)!;
  const start = (next: string) => {
    setId(next);
    setRound((n) => n + 1);
  };
  const spent = PAYEES.filter((x) => paid.includes(x.id) || x.id === id).reduce((s, x) => s + x.amount, 0) / 1000;
  const cash = [
    ...past.map((v, i) => ({ label: `W${i + 41}`, actual: v, ...(i === past.length - 1 ? { forecast: v, range: [v, v] as [number, number] } : {}) })),
    ...[0, 2, 3, 6, 8].map((gain, i) => {
      const v = 72 - spent + gain;
      return { label: `W${i + 49}`, forecast: v, range: [v - 3.4 * (i + 1), v + 3.4 * (i + 1)] as [number, number] };
    }),
  ];
  const nextUp = PAYEES.find((x) => !paid.includes(x.id) && x.id !== id);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[380px_1fr]">
      <section className="rounded-surface border bg-surface shadow-xs">
        <LiftAction
          resetKey={round}
          className="min-h-[500px] rounded-[inherit]"
          label="Lift to pay"
          armedLabel="Let go to pay"
          pendingLabel={`Sending ${eur(p.amount)} to ${p.name}`}
          errorLabel="The bank refused it. Lift to try again"
          onAction={() => new Promise<void>((ok, no) => setTimeout(() => (fail ? no(new Error("refused")) : (setPaid((l) => [...l, p.id]), ok())), 2400))}
          success={
            <>
              <p className="mt-6 text-4xl font-semibold tracking-tight tabular"><DitherText text={eur(p.amount)} /></p>
              <p className="mt-2 text-sm text-muted-foreground">Paid to <span className="font-medium text-foreground">{p.name}</span></p>
              <p className="mt-1 text-sm text-muted-foreground">Arrives tomorrow before noon</p>
              <Button variant="outline" className="mt-auto" onClick={() => (nextUp ? start(nextUp.id) : (setPaid([]), start("kern")))}>
                {nextUp ? `Next: ${nextUp.name}` : "Start over"}
              </Button>
            </>
          }
        >
          <Avatar size="lg"><AvatarFallback>{p.initials}</AvatarFallback></Avatar>
          <p className="mt-4 text-sm font-medium">{p.name}</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular">{eur(p.amount)}</p>
          <p className="mt-2 text-sm text-muted-foreground">{p.note}</p>
        </LiftAction>
      </section>
      <div className="flex min-w-0 flex-col gap-4">
        <Panel title="Cash after this payment" subtitle="Thousands of euros, next five weeks">
          <ForecastChart data={cash} today="W48" format={(n) => `€${+n.toFixed(1)}k`} height={230} />
          <ChartLegend items={[{ label: "Actual", kind: "line" }, { label: "Forecast", kind: "dashed" }, { label: "The denser, the surer", kind: "dither" }]} />
        </Panel>
        <Panel title="Payments to approve">
          <RadioGroup value={id} onValueChange={start} className="grid gap-2">
            {PAYEES.map((x) => (
              <RadioGroupItem key={x.id} className="max-w-none" variant="box" placement="end" value={x.id} disabled={paid.includes(x.id)} label={`${x.name} · ${eur(x.amount)}`} description={paid.includes(x.id) ? "Paid" : x.note} />
            ))}
          </RadioGroup>
          <Switch checked={fail} onCheckedChange={setFail} label="Simulate a refusal" description="The handle falls back, nothing is paid." />
        </Panel>
      </div>
    </div>
  );
}
