"use client";

import * as React from "react";
import { CheckmarkCircle02Icon, CreditCardIcon } from "@hugeicons/core-free-icons";

import { DitherDevelop } from "@/registry/dither/lib/dither-develop";
import { Icon } from "@/registry/dither/lib/icon";
import { MomentSweep } from "@/registry/dither/lib/moment-sweep";
import { Button } from "@/registry/dither/ui/button";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { RadioGroup, RadioGroupItem } from "@/registry/dither/ui/radio-group";
import { Separator } from "@/registry/dither/ui/separator";
import { Slider } from "@/registry/dither/ui/slider";
import { toast } from "@/registry/dither/ui/toast";

const PLANS = { team: { label: "Team", price: 12, note: "Boards, reports, 100 GB" }, business: { label: "Business", price: 24, note: "SSO, audit log, 1 TB, priority support" } } as const;
type Plan = keyof typeof PLANS;

/** Upgrade: plan, seats, summary and payment; paying sweeps the button, then the receipt develops. */
export function UpgradeView() {
  const [plan, setPlan] = React.useState<Plan>("business");
  const [seats, setSeats] = React.useState([18]);
  const [state, setState] = React.useState<"form" | "paying" | "paid">("form");
  const [swept, setSwept] = React.useState(0);
  const monthly = PLANS[plan].price * seats[0];
  const yearly = monthly * 12 * 0.8;
  const fmt = (n: number) => `€${n.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

  if (state === "paid")
    return (
      <DitherDevelop ready duration={1500} className="mx-auto w-full max-w-lg">
        <section className="flex flex-col gap-5 rounded-surface border bg-surface p-6 shadow-xs">
          <span className="flex size-10 items-center justify-center rounded-full bg-positive/10 text-positive-ink">
            <Icon icon={CheckmarkCircle02Icon} />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold tracking-tight">You&apos;re on {PLANS[plan].label}</h2>
            <p className="text-sm text-muted-foreground">Northwind Studio · {seats[0]} seats · billed yearly. A receipt is on its way.</p>
          </div>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Invoice</dt>
            <dd className="text-right font-mono">INV-2026-0418</dd>
            <dt className="text-muted-foreground">Paid today</dt>
            <dd className="text-right font-mono tabular">{fmt(yearly)}</dd>
            <dt className="text-muted-foreground">Renews</dt>
            <dd className="text-right font-mono">2027-11-28</dd>
          </dl>
          <Button variant="outline" onClick={() => setState("form")}>Back to billing</Button>
        </section>
      </DitherDevelop>
    );

  return (
    <div className="grid gap-6 @3xl:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold tracking-tight">Plan</h2>
          <RadioGroup value={plan} onValueChange={(v) => setPlan(v as Plan)} className="grid gap-2 @xl:grid-cols-2">
            {(Object.keys(PLANS) as Plan[]).map((p) => (
              <RadioGroupItem key={p} variant="box" placement="end" value={p} label={`${PLANS[p].label} · €${PLANS[p].price} per seat`} description={PLANS[p].note} />
            ))}
          </RadioGroup>
        </section>
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold tracking-tight">Seats</h2>
            <span className="font-mono text-sm tabular">{seats[0]}</span>
          </div>
          <Slider value={seats} onValueChange={setSeats} min={5} max={60} aria-label="Seats" />
        </section>
        <section className="flex flex-col gap-4">
          <h2 className="text-base font-semibold tracking-tight">Payment</h2>
          <Field>
            <FieldLabel>Card number</FieldLabel>
            <FieldControl>
              <Input defaultValue="4242 4242 4242 4242" inputMode="numeric" className="font-mono" />
            </FieldControl>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel>Expiry</FieldLabel>
              <FieldControl>
                <Input defaultValue="08 / 29" className="font-mono" />
              </FieldControl>
            </Field>
            <Field>
              <FieldLabel>CVC</FieldLabel>
              <FieldControl>
                <Input defaultValue="123" className="font-mono" />
              </FieldControl>
            </Field>
          </div>
        </section>
      </div>
      <aside className="flex flex-col gap-1 self-start rounded-surface bg-background-muted p-1">
        <div className="flex flex-col gap-4 rounded-[calc(var(--radius-surface)-4px)] border bg-surface p-5 shadow-xs">
          <h2 className="text-sm font-semibold">Summary</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{PLANS[plan].label} × {seats[0]}</dt>
            <dd className="text-right font-mono tabular">{fmt(monthly)} / mo</dd>
            <dt className="text-muted-foreground">Yearly discount</dt>
            <dd className="text-right font-mono text-positive-ink tabular">−20 %</dd>
          </dl>
          <Separator />
          <div className="flex items-baseline justify-between">
            <span className="text-sm">Due today</span>
            <span className="text-2xl font-semibold tracking-tight tabular">{fmt(yearly)}</span>
          </div>
          <Button
            size="lg"
            loading={state === "paying"}
            onClick={() => {
              setState("paying");
              window.setTimeout(() => {
                setSwept((n) => n + 1);
                window.setTimeout(() => {
                  setState("paid");
                  toast.success(`Welcome to ${PLANS[plan].label}`, { description: `${seats[0]} seats · ${fmt(yearly)} paid` });
                }, 900);
              }, 1100);
            }}
          >
            <MomentSweep play={swept} direction="right" duration={1100} />
            <Icon icon={CreditCardIcon} />
            Pay {fmt(yearly)}
          </Button>
          <p className="text-xs text-muted-foreground">Cancel anytime. Prices exclude VAT.</p>
        </div>
      </aside>
    </div>
  );
}
