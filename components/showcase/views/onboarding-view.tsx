"use client";

import * as React from "react";
import Link from "next/link";
import { Analytics02Icon, Database01Icon, File02Icon, Invoice01Icon, KanbanIcon, UserGroupIcon } from "@hugeicons/core-free-icons";

import { LogoMark } from "@/components/site/logo";
import { Chip } from "@/registry/dither/blocks/chip";
import { OnboardingChecklist } from "@/registry/dither/blocks/onboarding-checklist";
import { DitherDevelop } from "@/registry/dither/lib/dither-develop";
import { DitherFill } from "@/registry/dither/lib/dither";
import { Icon } from "@/registry/dither/lib/icon";
import { emitMoment } from "@/registry/dither/lib/moments";
import { Button } from "@/registry/dither/ui/button";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { RadioGroup, RadioGroupItem } from "@/registry/dither/ui/radio-group";

import { AllScreensLink } from "../page-transition";

const steps = ["Workspace", "Use case", "Invite team", "Connect data"];

const uses = {
  delivery: { label: "Product delivery", description: "Sprints, boards and team health.", home: "team-overview", opens: "Team overview", icon: KanbanIcon },
  finance: { label: "Finance", description: "Invoices, budgets and cash flow.", home: "finance-overview", opens: "Finance overview", icon: Invoice01Icon },
  analytics: { label: "Revenue analytics", description: "Growth, retention and funnels.", home: "revenue-analytics", opens: "Revenue analytics", icon: Analytics02Icon },
  ai: { label: "AI agents", description: "Reports, chasers and answers.", home: "copilot-home", opens: "Copilot", icon: UserGroupIcon },
} as const;
type Use = keyof typeof uses;

const sources = [
  { id: "ledger", label: "Ledger", description: "Invoices and payments.", icon: Database01Icon },
  { id: "board", label: "Task board", description: "Projects, tasks and sprints.", icon: KanbanIcon },
  { id: "file", label: "A CSV file", description: "Import it by hand.", icon: File02Icon },
];

/** Setup in four steps. The answers decide what the last screen opens. */
export function OnboardingView() {
  const [step, setStep] = React.useState(0);
  const [name, setName] = React.useState("Northwind Studio");
  const [error, setError] = React.useState<string>();
  const [use, setUse] = React.useState<Use>("delivery");
  const [people, setPeople] = React.useState(["ines@northwind.example"]);
  const [email, setEmail] = React.useState("");
  const [source, setSource] = React.useState("board");
  const [connecting, setConnecting] = React.useState(false);
  const title = React.useRef<HTMLHeadingElement>(null);
  const done = step === steps.length;

  const go = (next: number) => {
    setError(undefined);
    setStep(next);
    // The new step starts at its title, for the keyboard and for screen readers.
    window.setTimeout(() => title.current?.focus(), 0);
  };
  const addPerson = () => {
    const address = email.trim().toLowerCase();
    if (!address) return true;
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError("Enter an email address.");
      return false;
    }
    setPeople((l) => (l.includes(address) ? l : [...l, address]));
    setEmail("");
    setError(undefined);
    return true;
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0 && !name.trim()) return setError("Give the workspace a name.");
    if (step === 2 && !addPerson()) return;
    if (step < 3) return go(step + 1);
    setConnecting(true);
    window.setTimeout(() => {
      setConnecting(false);
      go(4);
      emitMoment("success");
    }, 1100);
  };

  const heading = (text: string, hint: string) => (
    <div className="flex flex-col gap-2">
      <h1 ref={title} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{text}</h1>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-background text-foreground">
      <DitherFill shape="scatter" fade="bottom" className="inset-auto top-0 left-0 -z-10 h-80 w-full" />
      <header className="flex h-16 items-center gap-3 px-6">
        <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-primary-foreground"><LogoMark className="size-3.5" /></span>
        <span className="truncate text-sm font-semibold">{name.trim() || "New workspace"}</span>
        <span className="ml-auto text-sm whitespace-nowrap text-muted-foreground">{done ? "All set" : `Step ${step + 1} of ${steps.length}`}</span>
        <Button asChild variant="ghost" size="sm"><AllScreensLink>Skip setup</AllScreensLink></Button>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10">
        <div className="grid w-full max-w-4xl gap-6 lg:grid-cols-[1fr_300px]">
          <section className="flex flex-col gap-1 rounded-sheet bg-background-muted p-1">
            <ol className="flex flex-wrap gap-x-4 gap-y-1 px-4 pt-3 pb-2 text-xs">
              {steps.map((s, i) => (
                <li key={s} className={i === step ? "font-medium text-foreground" : "text-muted-foreground"} aria-current={i === step ? "step" : undefined}>
                  <span className="mr-1.5 font-mono tabular">{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </li>
              ))}
            </ol>
            <div className="rounded-[calc(var(--radius-sheet)-4px)] border bg-surface p-6 shadow-xs md:p-8">
              {done ? (
                <DitherDevelop ready>
                  <div className="flex flex-col items-start gap-6">
                    {heading(`${name.trim()} is ready`, `${people.length === 1 ? "One person is" : `${people.length} people are`} invited and your data is on its way. ${uses[use].opens} is set up for you.`)}
                    <div className="flex flex-wrap gap-2">
                      <Button asChild><Link href={`/showcase/${uses[use].home}`}>Open {uses[use].opens}</Link></Button>
                      <Button variant="ghost" onClick={() => go(0)}>Start again</Button>
                    </div>
                  </div>
                </DitherDevelop>
              ) : (
                <form onSubmit={submit} className="flex flex-col gap-6">
                  <div key={step} className="flex flex-col gap-6 motion-safe:animate-[pixel-in_260ms_steps(1,end)]">
                    {step === 0 ? (
                      <>
                        {heading("Name your workspace", "Your company or your team. You can change it later.")}
                        <Field error={error}>
                          <FieldLabel>Workspace name</FieldLabel>
                          <FieldControl><Input value={name} onChange={(e) => { setName(e.target.value); setError(undefined); }} /></FieldControl>
                        </Field>
                      </>
                    ) : step === 1 ? (
                      <>
                        {heading("What will you use it for?", "We set up the first screen for you. You can change this later.")}
                        <RadioGroup value={use} onValueChange={(v) => setUse(v as Use)} aria-label="Use case" className="grid gap-2 sm:grid-cols-2">
                          {(Object.keys(uses) as Use[]).map((u) => <RadioGroupItem key={u} variant="box" placement="end" value={u} label={uses[u].label} description={uses[u].description} />)}
                        </RadioGroup>
                      </>
                    ) : step === 2 ? (
                      <>
                        {heading("Who works with you?", "They get an email with a link. You can also do this later.")}
                        <Field error={error}>
                          <FieldLabel>Email address</FieldLabel>
                          <div className="flex gap-2">
                            <FieldControl>
                              <Input
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); setError(undefined); }}
                                onKeyDown={(e) => {
                                  if (e.key !== "Enter" || !email.trim()) return;
                                  e.preventDefault();
                                  addPerson();
                                }}
                                placeholder="name@company.com"
                              />
                            </FieldControl>
                            <Button type="button" variant="outline" onClick={addPerson}>Add</Button>
                          </div>
                        </Field>
                        <div className="flex min-h-7 flex-wrap gap-1.5">
                          {people.map((p) => <Chip key={p} onRemove={() => setPeople((l) => l.filter((x) => x !== p))}>{p}</Chip>)}
                        </div>
                      </>
                    ) : (
                      <>
                        {heading("Connect your data", "One source is enough to start.")}
                        <RadioGroup value={source} onValueChange={setSource} aria-label="Data source" className="grid gap-2">
                          {sources.map((s) => (
                            <RadioGroupItem
                              key={s.id}
                              className="max-w-none"
                              variant="box"
                              placement="end"
                              value={s.id}
                              label={<span className="flex items-center gap-2"><Icon icon={s.icon} />{s.label}</span>}
                              description={s.description}
                            />
                          ))}
                        </RadioGroup>
                      </>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t pt-5">
                    <Button type="button" variant="ghost" disabled={step === 0 || connecting} onClick={() => go(step - 1)}>Back</Button>
                    <Button type="submit" loading={connecting}>{step === 3 ? "Connect and finish" : "Continue"}</Button>
                  </div>
                </form>
              )}
            </div>
          </section>
          <aside className="flex flex-col gap-4">
            <OnboardingChecklist
              title="Your setup"
              steps={["Name the workspace", "Choose a use case", "Invite your team", "Connect a data source"].map((label, i) => ({ label, done: i < step }))}
            />
            <div className="flex items-center gap-3 rounded-field border bg-surface p-3 text-sm">
              <Icon icon={uses[use].icon} className="text-muted-foreground" />
              <span>Opens on <span className="font-medium">{uses[use].opens}</span></span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
