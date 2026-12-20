"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { File02Icon, Tick02Icon } from "@hugeicons/core-free-icons";

import { DitherDevelop } from "@/registry/dither/lib/dither-develop";
import { gatherDots } from "@/registry/dither/lib/dither-gather";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { DataTable } from "@/registry/dither/ui/data-table";
import { Progress } from "@/registry/dither/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/dither/ui/select";
import { toast } from "@/registry/dither/ui/toast";

type Row = { date: string; vendor: string; category: string; amount: number };
const ROWS: Row[] = [
  { date: "2026-11-24", vendor: "Northwind Studio", category: "Services", amount: 4820 },
  { date: "2026-11-23", vendor: "Cloud hosting", category: "Software", amount: 1290 },
  { date: "2026-11-22", vendor: "Office lease", category: "Office", amount: 6400 },
  { date: "2026-11-21", vendor: "Atlas Labs", category: "Services", amount: 2150 },
  { date: "2026-11-20", vendor: "Design tools", category: "Software", amount: 380 },
  { date: "2026-11-19", vendor: "Team offsite", category: "Travel", amount: 3720 },
  { date: "2026-11-18", vendor: "Kite Logistics", category: "Services", amount: 980 },
];
const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="font-mono text-xs">{row.original.date}</span> },
  { accessorKey: "vendor", header: "Vendor" },
  { accessorKey: "category", header: "Category", cell: ({ row }) => <Badge variant="secondary">{row.original.category}</Badge> },
  { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="font-mono tabular">€{row.original.amount.toLocaleString("en-GB")}</span> },
];
const MAP = [
  { col: "txn_date", field: "date", sample: "2026-11-24" },
  { col: "payee", field: "vendor", sample: "Northwind Studio" },
  { col: "cat", field: "category", sample: "Services" },
  { col: "amount_eur", field: "amount", sample: "4,820.00" },
];
const STEPS = ["Choose a file", "Map columns", "Import"];
const TOTAL = 12480;

/** Import wizard: file → mapping → import with a density progress that gathers into the table at 100 %. */
export function ImportView() {
  const [step, setStep] = React.useState(0);
  const [progress, setProgress] = React.useState(0);
  const [phase, setPhase] = React.useState<"idle" | "importing" | "gathering" | "done">("idle");
  const bar = React.useRef<HTMLDivElement>(null);
  const target = React.useRef<HTMLDivElement>(null);

  const run = () => {
    setStep(2);
    setPhase("importing");
    setProgress(0);
    let p = 0;
    const iv = window.setInterval(() => {
      p = Math.min(100, p + 3 + Math.random() * 7);
      setProgress(p);
      if (p >= 100) {
        window.clearInterval(iv);
        setPhase("gathering");
        const from = bar.current?.getBoundingClientRect(), to = target.current?.getBoundingClientRect();
        const done = () => {
          setPhase("done");
          toast.success(`${TOTAL.toLocaleString("en-GB")} transactions imported`, { description: "transactions-q4.csv · 3 duplicates skipped" });
        };
        if (from && to) gatherDots({ from, to, toElement: target.current ?? undefined, themeFrom: target.current ?? undefined, duration: 1000 }).then(done);
        else done();
      }
    }, 120);
  };

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex flex-wrap items-center gap-2" aria-label="Import steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            <span
              aria-current={i === step ? "step" : undefined}
              className={cn(
                "flex h-control-xs items-center gap-2 rounded-full border px-3 text-sm",
                i < step || phase === "done" ? "border-transparent bg-foreground text-primary-foreground" : i === step ? "bg-surface font-medium" : "text-muted-foreground",
              )}
            >
              <span className="font-mono text-xs tabular">{i < step || phase === "done" ? <Icon icon={Tick02Icon} size={12} /> : i + 1}</span>
              {s}
            </span>
            {i < STEPS.length - 1 ? <span className="h-px w-6 bg-border" /> : null}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <section className="flex flex-col gap-4 rounded-surface border bg-surface p-5 shadow-xs">
          <h2 className="text-base font-semibold tracking-tight">Choose a CSV export</h2>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="flex items-center gap-3 rounded-field border border-dashed p-4 text-left outline-none hover:border-border-strong focus-visible:shadow-focus"
          >
            <span className="flex size-10 items-center justify-center rounded-micro border bg-background-muted">
              <Icon icon={File02Icon} />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="text-sm font-medium">transactions-q4.csv</span>
              <span className="font-mono text-xs text-muted-foreground">12,483 rows · 2.1 MB · from the bank export</span>
            </span>
            <Badge variant="outline">Use this file</Badge>
          </button>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="flex flex-col gap-4 rounded-surface border bg-surface p-5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold tracking-tight">Map columns</h2>
            <span className="text-sm text-muted-foreground">4 of 4 matched</span>
          </div>
          <div className="flex flex-col divide-y">
            {MAP.map((m) => (
              <div key={m.col} className="grid items-center gap-3 py-2.5 @xl:grid-cols-[1fr_auto_1fr]">
                <span className="flex flex-col">
                  <span className="font-mono text-sm">{m.col}</span>
                  <span className="text-xs text-muted-foreground">e.g. {m.sample}</span>
                </span>
                <span className="hidden text-muted-foreground @xl:block">→</span>
                <Select defaultValue={m.field}>
                  <SelectTrigger size="sm" className="w-full" aria-label={`Field for ${m.col}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["date", "vendor", "category", "amount", "skip"].map((f) => (
                      <SelectItem key={f} value={f}>
                        {f === "skip" ? "Skip this column" : f[0].toUpperCase() + f.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setStep(0)}>Back</Button>
            <Button onClick={run}>Import 12,480 rows</Button>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="flex flex-col gap-4 rounded-surface border bg-surface p-5 shadow-xs">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold tracking-tight">{phase === "done" ? "Imported" : "Importing transactions"}</h2>
            <span className="font-mono text-sm text-muted-foreground tabular">
              {Math.round((progress / 100) * TOTAL).toLocaleString("en-GB")} / {TOTAL.toLocaleString("en-GB")}
            </span>
          </div>
          <div ref={bar} className={cn("transition-opacity duration-300", phase !== "importing" && "opacity-0")}>
            <Progress variant="density" size="lg" value={progress} aria-label="Import progress" />
          </div>
          <div ref={target} className="min-h-[360px]">
            <DitherDevelop ready={phase === "done"} className="rounded-field">
              <DataTable columns={columns} data={ROWS} pageSize={7} searchPlaceholder="Search imported rows" />
            </DitherDevelop>
          </div>
        </section>
      ) : null}
    </div>
  );
}
