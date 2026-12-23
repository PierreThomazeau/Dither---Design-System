"use client";

import * as React from "react";
import { Add01Icon, ThumbsUpIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Input } from "@/registry/dither/ui/input";
import { toast } from "@/registry/dither/ui/toast";

import { ShareButton } from "../controls";
import { PageHeader, Panel } from "../page-header";
import { PageLink } from "../page-transition";
import { addTask, squadOf, squads, type SquadSlug } from "../store";

type Note = { text: string; who: string; votes: number; mine?: boolean };
const COLUMNS: { title: string; tone: string; notes: Note[] }[] = [
  {
    title: "Went well",
    tone: "bg-positive",
    notes: [
      { text: "Single sign-on shipped a week early, and two renewals followed.", who: "HL", votes: 5 },
      { text: "Critique notes are now next to the task. No more lost feedback.", who: "LD", votes: 3 },
    ],
  },
  {
    title: "Did not go well",
    tone: "bg-destructive",
    notes: [
      { text: "Five specs waited on one person for the accessibility sign-off.", who: "IM", votes: 6 },
      { text: "Mobile app took on more than its week could hold.", who: "MB", votes: 4 },
    ],
  },
  {
    title: "Ideas",
    tone: "bg-chart-1",
    notes: [
      { text: "Check accessibility when the design is ready, not when the code is.", who: "LD", votes: 5 },
      { text: "Keep Friday afternoon free of releases.", who: "HL", votes: 2 },
    ],
  },
];

const DECISIONS: { text: string; squad: SquadSlug }[] = [
  { text: "Train a second accessibility reviewer", squad: "design-system" },
  { text: "Move two mobile tasks to Sprint 25", squad: "mobile-app" },
  { text: "No release after noon on Friday", squad: "core-platform" },
  { text: "Show the squad load on the board", squad: "growth" },
];

/** A retro people can still take part in: add notes, vote, and turn decisions into tasks. */
export function RetroReport() {
  const [columns, setColumns] = React.useState(COLUMNS);
  const [drafts, setDrafts] = React.useState(["", "", ""]);
  const [tasks, setTasks] = React.useState<Record<string, string>>({});
  const change = (c: number, notes: (l: Note[]) => Note[]) => setColumns((l) => l.map((col, i) => (i === c ? { ...col, notes: notes(col.notes) } : col)));
  const draft = (c: number, text: string) => setDrafts((l) => l.map((d, i) => (i === c ? text : d)));
  const votes = columns.flatMap((c) => c.notes).reduce((n, x) => n + x.votes, 0);
  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <PageHeader title="Sprint 24 retro" status={`${votes} votes, open until Monday`} people={squads.map((s) => s.initials)} actions={<ShareButton />} />
      <div className="grid gap-3 @3xl:grid-cols-3">
        {columns.map((col, c) => (
          <section key={col.title} className="flex flex-col gap-2 rounded-surface bg-background-muted p-2">
            <h2 className="flex items-center gap-2 px-2 py-1 text-sm font-semibold"><span className={cn("size-2.5 rounded-[2px]", col.tone)} />{col.title}</h2>
            {[...col.notes].sort((a, b) => b.votes - a.votes).map((n) => (
              <article key={n.text} className="flex flex-col gap-3 rounded-field border bg-surface p-3 shadow-xs">
                <p className="text-sm leading-6">{n.text}</p>
                <div className="flex items-center justify-between">
                  <Avatar size="xs"><AvatarFallback>{n.who}</AvatarFallback></Avatar>
                  <Button
                    variant={n.mine ? "secondary" : "ghost"}
                    size="xs"
                    aria-pressed={!!n.mine}
                    aria-label={`Vote for: ${n.text}`}
                    onClick={() => change(c, (l) => l.map((x) => (x.text === n.text ? { ...x, mine: !x.mine, votes: x.votes + (x.mine ? -1 : 1) } : x)))}
                  >
                    <Icon icon={ThumbsUpIcon} size={14} />
                    <span className="font-mono tabular">{n.votes}</span>
                  </Button>
                </div>
              </article>
            ))}
            <form
              className="mt-auto flex gap-1.5 pt-1"
              onSubmit={(e) => {
                e.preventDefault();
                const text = drafts[c].trim();
                if (!text || col.notes.some((n) => n.text === text)) return;
                change(c, (l) => [...l, { text, who: "CM", votes: 1, mine: true }]);
                draft(c, "");
              }}
            >
              <Input size="sm" value={drafts[c]} onChange={(e) => draft(c, e.target.value)} placeholder="Add a note" aria-label={`Add a note to ${col.title}`} />
              <Button type="submit" size="icon-sm" variant="outline" aria-label="Add the note"><Icon icon={Add01Icon} /></Button>
            </form>
          </section>
        ))}
      </div>
      <Panel title="Decisions" subtitle="Turn one into a task and it lands in the backlog of its squad" action={<Button asChild variant="ghost" size="sm"><PageLink href="/showcase/kanban-board">Open board</PageLink></Button>}>
        <ul className="flex flex-col divide-y">
          {DECISIONS.map((d) => (
            <li key={d.text} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="min-w-0 flex-1 basis-48 text-sm font-medium">{d.text}</span>
              <span className="text-xs text-muted-foreground">{squadOf(d.squad).name}</span>
              {tasks[d.text] ? (
                <Badge variant="positive">{tasks[d.text]}</Badge>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const t = addTask(d.text, d.squad);
                    setTasks((l) => ({ ...l, [d.text]: t.id }));
                    toast.success(`${t.id} added to the backlog`);
                  }}
                >
                  Make it a task
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
