"use client";

import * as React from "react";
import { ArrowLeft01Icon, ArrowRight01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";

import { HoursBar } from "@/components/showcase/hours-bar";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Checkbox } from "@/registry/dither/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/registry/dither/ui/dialog";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/registry/dither/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/dither/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";
import { toast } from "@/registry/dither/ui/toast";

import { PageHeader } from "../page-header";
import { PageLink } from "../page-transition";

const HOUR = 52;
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const groups = {
  All: { label: "All squads", tone: "border-border-strong bg-background-muted", dot: "bg-border-strong" },
  Growth: { label: "Growth", tone: "border-chart-1 bg-chart-1/10", dot: "bg-chart-1" },
  "Design system": { label: "Design system", tone: "border-informative bg-informative/10", dot: "bg-informative" },
  "Core platform": { label: "Core platform", tone: "border-chart-4 bg-chart-4/10", dot: "bg-chart-4" },
  "Mobile app": { label: "Mobile app", tone: "border-chart-2 bg-chart-2/10", dot: "bg-chart-2" },
} as const;
type Group = keyof typeof groups;
const names = Object.keys(groups) as Group[];

/** `week`: only that week (48 is the current one); without it, every week. */
type Ritual = { id: string; week?: number; day: number; start: number; end: number; title: string; group: Group; kind?: "one" };
const RITUALS: Ritual[] = [
  ...[0, 1, 2, 3, 4].map((day): Ritual => ({ id: `standup-${day}`, day, start: 9.5, end: 10, title: "Standup", group: "All" })),
  { id: "planning", day: 0, start: 14, end: 15, title: "Sprint planning", group: "Growth" },
  { id: "critique", day: 1, start: 11, end: 12.5, title: "Design critique", group: "Design system" },
  { id: "hugo", day: 2, start: 13, end: 14, title: "1:1 Hugo", group: "Core platform", kind: "one" },
  { id: "malik", day: 3, start: 14, end: 15, title: "1:1 Malik", group: "Mobile app", kind: "one" },
  { id: "roadmap", week: 48, day: 2, start: 15, end: 16.5, title: "Roadmap review", group: "All" },
  { id: "audit", week: 48, day: 3, start: 10.5, end: 12, title: "Accessibility audit", group: "Design system" },
  { id: "review", week: 48, day: 4, start: 14, end: 15, title: "Sprint 24 review", group: "All" },
  { id: "retro", week: 49, day: 0, start: 11, end: 12, title: "Sprint 24 retro", group: "All" },
  { id: "kickoff", week: 49, day: 1, start: 14, end: 15.5, title: "Sprint 25 kick-off", group: "All" },
  { id: "hiring", week: 49, day: 3, start: 10.5, end: 12, title: "iOS interviews", group: "Mobile app" },
  { id: "allhands", week: 47, day: 4, start: 11, end: 12, title: "All hands", group: "All" },
];

const NOW = 48;
const TODAY = 2;
const monday = (week: number) => new Date(Date.UTC(2026, 10, 23 + (week - NOW) * 7));
const dateOf = (week: number, day: number) => new Date(monday(week).getTime() + day * 864e5);
const fmt = (d: Date, options: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", { timeZone: "UTC", ...options });
const clock = (h: number) => `${Math.floor(h)}:${h % 1 ? "30" : "00"}`;

function RitualDetails({ ritual, date, onRemove }: { ritual: Ritual; date: Date; onRemove: () => void }) {
  return (
    <PopoverContent align="start" className="w-64">
      <div className="flex flex-col gap-0.5">
        <PopoverTitle>{ritual.title}</PopoverTitle>
        <p className="text-muted-foreground">{groups[ritual.group].label}</p>
        <p className="font-mono text-xs text-muted-foreground">{fmt(date, { weekday: "short", month: "short", day: "numeric" })} · {clock(ritual.start)}–{clock(ritual.end)}</p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => toast(`Joining ${ritual.title}`, { description: "The call opens in a new window." })}>Join</Button>
        <Button size="sm" variant="ghost" onClick={onRemove}>Remove</Button>
      </div>
    </PopoverContent>
  );
}

function NewRitual({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (open: boolean) => void; onCreate: (r: Omit<Ritual, "id" | "week">) => void }) {
  const [title, setTitle] = React.useState("");
  const [day, setDay] = React.useState("3");
  const [start, setStart] = React.useState("16");
  const [group, setGroup] = React.useState<string>("All");
  const [tried, setTried] = React.useState(false);
  const pick = (label: string, value: string, set: (v: string) => void, options: [string, string][]) => (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select value={value} onValueChange={set}>
        <FieldControl><SelectTrigger className="w-full"><SelectValue /></SelectTrigger></FieldControl>
        <SelectContent>{options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          className="contents"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!title.trim()) return;
            onCreate({ title: title.trim(), day: Number(day), start: Number(start), end: Number(start) + 1, group: group as Group });
            setTitle("");
            setTried(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>New event</DialogTitle>
            <DialogDescription>One hour, in the week on screen.</DialogDescription>
          </DialogHeader>
          <Field error={tried && !title.trim() ? "Give it a name." : undefined}>
            <FieldLabel>Title</FieldLabel>
            <FieldControl><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Budget check" autoFocus /></FieldControl>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            {pick("Day", day, setDay, WEEKDAYS.map((d, i) => [`${i}`, d]))}
            {pick("Starts at", start, setStart, HOURS.map((h) => [`${h}`, clock(h)]))}
          </div>
          {pick("Squad", group, setGroup, names.map((n) => [n, groups[n].label]))}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Add event</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Calendar of rituals: day, week and month, filtered by squad. */
export function PlanningView() {
  const [rituals, setRituals] = React.useState(RITUALS);
  const [view, setView] = React.useState("week");
  const [week, setWeek] = React.useState(NOW);
  const [day, setDay] = React.useState(TODAY);
  const [hidden, setHidden] = React.useState<Group[]>([]);
  const [creating, setCreating] = React.useState(false);

  const inWeek = (w: number) => rituals.filter((r) => (r.week === undefined || r.week === w) && !hidden.includes(r.group));
  const mine = inWeek(week);
  const hours = (kind?: "one") => mine.filter((r) => r.kind === kind).reduce((n, r) => n + r.end - r.start, 0);
  const days = view === "day" ? [day] : [0, 1, 2, 3, 4];
  const move = (by: number) => {
    if (view === "month") return setWeek((w) => w + by * 4);
    if (view === "week") return setWeek((w) => w + by);
    const next = day + by;
    setWeek((w) => (next < 0 ? w - 1 : next > 4 ? w + 1 : w));
    setDay(next < 0 ? 4 : next > 4 ? 0 : next);
  };
  const remove = (r: Ritual) => {
    setRituals((l) => l.filter((x) => x.id !== r.id));
    toast.undo(`Removed “${r.title}”`, { onUndo: () => setRituals((l) => [...l, r]) });
  };
  const range =
    view === "day"
      ? fmt(dateOf(week, day), { weekday: "long", month: "long", day: "numeric" })
      : view === "week"
        ? `${fmt(dateOf(week, 0), { month: "long", day: "numeric" })} – ${fmt(dateOf(week, 4), { month: "long", day: "numeric" })}`
        : `${fmt(dateOf(week - 3, 0), { month: "long", day: "numeric" })} – ${fmt(dateOf(week + 1, 4), { month: "long", day: "numeric" })}`;

  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <PageHeader
        title={`Rituals · Week ${week}`}
        actions={
          <>
            <Tabs value={view} onValueChange={setView}>
              <TabsList size="sm">
                <TabsTrigger value="day">Day</TabsTrigger>
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="month">Month</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button onClick={() => setCreating(true)}><Icon icon={PlusSignIcon} />New event</Button>
          </>
        }
      />
      <div className="grid gap-5 @5xl:grid-cols-[1fr_280px]">
        <section className="min-w-0 overflow-x-auto rounded-surface border bg-surface shadow-xs">
          <div className="sticky left-0 flex items-center gap-2 border-b px-4 py-2.5">
            <Button variant="ghost" size="icon-xs" aria-label={`Previous ${view}`} onClick={() => move(-1)}><Icon icon={ArrowLeft01Icon} /></Button>
            <Button variant="ghost" size="icon-xs" aria-label={`Next ${view}`} onClick={() => move(1)}><Icon icon={ArrowRight01Icon} /></Button>
            <span className="text-sm font-medium" aria-live="polite">{range}</span>
            <Button variant="outline" size="xs" className="ml-auto" disabled={week === NOW && day === TODAY} onClick={() => { setWeek(NOW); setDay(TODAY); }}>Today</Button>
          </div>
          {view === "month" ? (
            <div className="grid min-w-[640px] grid-cols-5">
              {WEEKDAYS.map((d) => <span key={d} className="border-b px-3 py-2 text-xs text-muted-foreground not-first:border-l">{d}</span>)}
              {[week - 3, week - 2, week - 1, week, week + 1].flatMap((w) =>
                [0, 1, 2, 3, 4].map((d) => {
                  const list = inWeek(w).filter((r) => r.day === d && r.title !== "Standup");
                  return (
                    <button
                      key={`${w}-${d}`}
                      type="button"
                      onClick={() => { setWeek(w); setDay(d); setView("day"); }}
                      className={cn("flex min-h-24 flex-col gap-1 border-b p-2 text-left outline-none hover:bg-hover focus-visible:shadow-focus", d > 0 && "border-l")}
                    >
                      <span className={cn("flex size-6 items-center justify-center rounded-full font-mono text-xs text-muted-foreground", w === NOW && d === TODAY && "bg-foreground text-primary-foreground")}>{dateOf(w, d).getUTCDate()}</span>
                      {list.map((r) => (
                        <span key={r.id} className="flex w-full items-center gap-1.5 text-xs">
                          <span className={cn("size-2 shrink-0 rounded-[2px]", groups[r.group].dot)} />
                          <span className="truncate">{r.title}</span>
                        </span>
                      ))}
                    </button>
                  );
                }),
              )}
            </div>
          ) : (
            <div className={cn("grid", view === "week" && "min-w-[640px]")} style={{ gridTemplateColumns: `48px repeat(${days.length}, 1fr)` }}>
              <span />
              {days.map((d) => {
                const today = week === NOW && d === TODAY;
                return (
                  <span key={d} className={cn("border-b border-l px-2 py-2 font-mono text-xs text-muted-foreground", today && "font-medium text-foreground")}>
                    {WEEKDAYS[d]} {dateOf(week, d).getUTCDate()}
                    {today ? <Badge variant="tag" className="ml-1.5 h-5 px-2">Today</Badge> : null}
                  </span>
                );
              })}
              <div className="relative" style={{ height: HOURS.length * HOUR }}>
                {HOURS.map((h, i) => (
                  <span key={h} className="absolute right-2 -translate-y-1/2 font-mono text-[11px] text-muted-foreground" style={{ top: i * HOUR }}>{i ? `${h}:00` : ""}</span>
                ))}
              </div>
              {days.map((d) => (
                <div key={d} className="relative border-l" style={{ height: HOURS.length * HOUR }}>
                  {HOURS.map((h, i) => <span key={h} aria-hidden="true" className="absolute inset-x-0 border-t border-dotted border-border" style={{ top: i * HOUR }} />)}
                  {mine.filter((r) => r.day === d).map((r) => (
                    <Popover key={r.id}>
                      <PopoverTrigger
                        className={cn("absolute inset-x-1 flex flex-col overflow-hidden rounded-[8px] border-l-2 px-2 py-1 text-left outline-none focus-visible:shadow-focus", groups[r.group].tone)}
                        style={{ top: (r.start - 9) * HOUR + 1, height: (r.end - r.start) * HOUR - 2 }}
                      >
                        <span className="w-full truncate text-xs font-medium">{r.title}</span>
                        {r.end - r.start > 0.5 ? <span className="w-full truncate text-[11px] text-muted-foreground">{groups[r.group].label}</span> : null}
                      </PopoverTrigger>
                      <RitualDetails ritual={r} date={dateOf(week, d)} onRemove={() => remove(r)} />
                    </Popover>
                  ))}
                </div>
              ))}
            </div>
          )}
        </section>
        <aside className="flex flex-col gap-4">
          <section className="flex flex-col gap-4 rounded-surface border bg-surface p-5 shadow-xs">
            <h2 className="text-base font-semibold tracking-tight">Time in meetings</h2>
            <HoursBar
              total={40}
              display={`${hours() + hours("one")}h`}
              caption="of 40h this week"
              parts={[{ label: "Rituals", value: hours(), tone: "bg-chart-1" }, { label: "1:1s", value: hours("one"), tone: "bg-chart-4" }]}
              legend
            />
          </section>
          <section className="flex flex-col gap-3 rounded-surface border bg-surface p-5 shadow-xs">
            <h2 className="text-base font-semibold tracking-tight">Show</h2>
            {names.map((n) => (
              <Checkbox
                key={n}
                checked={!hidden.includes(n)}
                onCheckedChange={(on) => setHidden((l) => (on ? l.filter((x) => x !== n) : [...l, n]))}
                label={<span className="flex items-center gap-2"><span className={cn("size-2.5 rounded-[2px]", groups[n].dot)} />{groups[n].label}</span>}
              />
            ))}
          </section>
          <section className="flex flex-col items-start gap-3 rounded-surface border bg-surface p-5 shadow-xs">
            <h2 className="text-base font-semibold tracking-tight">Releases next week</h2>
            <p className="text-sm text-muted-foreground">Three releases. See what they leave for support before the weekend.</p>
            <Button asChild variant="outline" size="sm"><PageLink href="/showcase/release-planner">Open release planner</PageLink></Button>
          </section>
        </aside>
      </div>
      <NewRitual
        open={creating}
        onOpenChange={setCreating}
        onCreate={(r) => {
          setCreating(false);
          setRituals((l) => [...l, { ...r, id: `new-${l.length}-${r.title}`, week }]);
          setHidden((h) => h.filter((g) => g !== r.group));
          toast.success(`${r.title} is planned`, { description: `${fmt(dateOf(week, r.day), { weekday: "long" })} at ${clock(r.start)}` });
        }}
      />
    </div>
  );
}
