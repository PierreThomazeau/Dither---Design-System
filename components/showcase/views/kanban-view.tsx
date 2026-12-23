"use client";

import * as React from "react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { KanbanCard } from "@/registry/dither/blocks/kanban-card";
import { DitherFill } from "@/registry/dither/lib/dither";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/dither/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/dither/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";

import { PagePanel, useShell } from "../app-shell";
import { PeriodMenu, SearchField, ShareButton, useOpenPanel } from "../controls";
import { PageHeader } from "../page-header";
import { dayLabel, patchTask, squadOf, squads, taskStatuses, useDemo, type Task, type TaskStatus } from "../store";
import { TaskPanel } from "./task-panel";

const tones: Record<TaskStatus, string> = {
  Backlog: "border-dashed border-border-strong",
  "In progress": "border-chart-1",
  Review: "border-informative",
  Done: "border-positive",
};
const ALL = "All squads";

function StatusDot({ status }: { status: TaskStatus }) {
  return <span className={cn("size-3 shrink-0 rounded-full border-2", tones[status])} />;
}

export function TaskCard({ task, ...props }: { task: Task } & Omit<React.ComponentProps<"div">, "id" | "title">) {
  return (
    <KanbanCard
      id={task.id}
      title={task.title}
      tag={task.tag}
      priority={task.priority}
      subtasks={task.subtasks.length ? { done: task.subtasks.filter((s) => s.done).length, total: task.subtasks.length } : undefined}
      comments={task.comments.length}
      files={task.files}
      due={dayLabel(task.end)}
      assignee={task.assignee ? <Avatar size="xs"><AvatarFallback className="text-[9px]">{task.assignee}</AvatarFallback></Avatar> : undefined}
      {...props}
    />
  );
}

function Board({ tasks, selected, onOpen }: { tasks: Task[]; selected?: string; onOpen: (id: string) => void }) {
  const { run } = useShell();
  const [over, setOver] = React.useState<TaskStatus | null>(null);
  return (
    <div className="-mx-5 flex flex-1 gap-3 overflow-x-auto px-5 pb-2 md:-mx-6 md:px-6">
      {taskStatuses.map((status) => {
        const list = tasks.filter((t) => t.status === status);
        return (
          <section
            key={status}
            aria-label={status}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(status);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              patchTask(e.dataTransfer.getData("text/plain"), { status });
            }}
            className="relative isolate flex w-72 shrink-0 flex-col gap-2 overflow-hidden rounded-surface bg-background-muted p-2"
          >
            {/* Room for the card: dither, as everywhere something is still to come. */}
            {over === status ? <DitherFill variant="organic" className="-z-10" /> : null}
            <header className="flex items-center gap-2 px-2 py-1">
              <StatusDot status={status} />
              <h2 className="text-sm font-semibold">{status}</h2>
              <span className="font-mono text-xs text-muted-foreground tabular">{list.length}</span>
              {status === "Backlog" ? (
                <Button variant="ghost" size="icon-xs" className="ml-auto" aria-label="Add to the backlog" onClick={() => run("task")}>
                  <Icon icon={PlusSignIcon} />
                </Button>
              ) : null}
            </header>
            {list.map((task) => (
              // Not a <button>: Firefox does not let one be dragged.
              <div
                key={task.id}
                role="button"
                tabIndex={0}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", task.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => setOver(null)}
                onClick={() => onOpen(task.id)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  onOpen(task.id);
                }}
                aria-pressed={selected === task.id}
                className="cursor-grab rounded-field text-left outline-none focus-visible:shadow-focus active:cursor-grabbing"
              >
                <TaskCard task={task} className={cn("hover:border-border-strong", selected === task.id && "border-foreground hover:border-foreground")} />
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function List({ tasks, onOpen }: { tasks: Task[]; onOpen: (id: string) => void }) {
  return (
    <div className="min-w-0 rounded-surface border bg-surface p-2 shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Task</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Squad</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead className="text-right">Due</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((t) => (
            <TableRow key={t.id}>
              <TableCell>
                <button type="button" onClick={() => onOpen(t.id)} className="flex items-baseline gap-3 rounded-control text-left outline-none hover:underline focus-visible:shadow-focus">
                  <span className="font-mono text-xs text-muted-foreground">{t.id}</span>
                  <span className="font-medium">{t.title}</span>
                </button>
              </TableCell>
              <TableCell><span className="flex items-center gap-2 whitespace-nowrap"><StatusDot status={t.status} />{t.status}</span></TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{squadOf(t.squad).name}</TableCell>
              <TableCell><Badge variant={t.priority === "high" ? "default" : "outline"} className="capitalize">{t.priority}</Badge></TableCell>
              <TableCell className="text-right font-mono text-xs text-muted-foreground">{dayLabel(t.end)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const FROM = 4;
const TO = 39;
const TODAY = 25;
const at = (day: number) => `${((day - FROM) / (TO - FROM)) * 100}%`;

function Schedule({ tasks, onOpen }: { tasks: Task[]; onOpen: (id: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-surface border bg-surface p-5 shadow-xs">
      <div className="relative min-w-3xl">
        <div className="relative ml-56 h-6 font-mono text-xs text-muted-foreground">
          {[9, 16, 23, 30, 37].map((d) => <span key={d} className="absolute -translate-x-1/2" style={{ left: at(d) }}>{dayLabel(d)}</span>)}
        </div>
        <div className="relative flex flex-col gap-1.5">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 left-56">
            {[9, 16, 23, 30, 37].map((d) => <span key={d} className="absolute inset-y-0 border-l border-dotted" style={{ left: at(d) }} />)}
            <span className="absolute inset-y-0 border-l border-foreground" style={{ left: at(TODAY) }} />
          </div>
          {tasks.map((t) => {
            const done = t.status === "Done" ? 1 : t.subtasks.length ? t.subtasks.filter((s) => s.done).length / t.subtasks.length : 0;
            return (
              <button key={t.id} type="button" onClick={() => onOpen(t.id)} className="group relative flex h-9 items-center rounded-control text-left text-sm outline-none focus-visible:shadow-focus">
                <span className="w-56 truncate pr-4 group-hover:underline">{t.title}</span>
                <span className="relative h-full flex-1">
                  <span className="absolute inset-y-2 overflow-hidden rounded-full border bg-surface" style={{ left: at(t.start), right: `calc(100% - ${at(t.end)})` }}>
                    <DitherFill variant="organic" />
                    <span className={cn("absolute inset-y-0 left-0", squadOf(t.squad).tone)} style={{ width: `${done * 100}%` }} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-4 ml-56 text-xs text-muted-foreground">Solid is done, dots are still to do. The line is today.</p>
      </div>
    </div>
  );
}

/** The sprint board: three views of the same tasks, a filter, a search and the task in the Side Panel. */
export function KanbanView() {
  const tasks = useDemo("tasks");
  const { run } = useShell();
  const openPanel = useOpenPanel();
  const [query, setQuery] = React.useState("");
  const [squad, setSquad] = React.useState(ALL);
  const [selected, setSelected] = React.useState("ATL-142");
  const q = query.trim().toLowerCase();
  const shown = tasks.filter((t) => (squad === ALL || squadOf(t.squad).name === squad) && (!q || `${t.id} ${t.title} ${t.tag}`.toLowerCase().includes(q)));
  const task = tasks.find((t) => t.id === selected) ?? tasks[0];
  const open = (id: string) => {
    setSelected(id);
    openPanel();
  };
  const nothing = (
    <Empty variant="dither" className="min-h-72">
      <EmptyHeader>
        <EmptyTitle>No task matches</EmptyTitle>
        <EmptyDescription>Try another word, or look in all squads.</EmptyDescription>
      </EmptyHeader>
      <Button variant="outline" onClick={() => { setQuery(""); setSquad(ALL); }}>Clear filters</Button>
    </Empty>
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5 p-5 md:p-6">
      <PagePanel label="Task"><TaskPanel key={task.id} task={task} /></PagePanel>
      <PageHeader
        title="Sprint 24"
        status="Ends Friday"
        people={squads.map((s) => s.initials)}
        actions={
          <>
            <ShareButton />
            <Button onClick={() => run("task")}><Icon icon={PlusSignIcon} />New task</Button>
          </>
        }
      />
      <Tabs defaultValue="board" className="min-w-0 flex-1 gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <TabsList size="sm">
            <TabsTrigger value="board">Board</TabsTrigger>
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
          </TabsList>
          <SearchField value={query} onValueChange={setQuery} label="Search tasks" className="ml-auto max-w-56" />
          <PeriodMenu label="Squad" value={squad} onValueChange={setSquad} options={[ALL, ...squads.map((s) => s.name)]} />
        </div>
        <TabsContent value="board" className="flex min-w-0 flex-1">{shown.length ? <Board tasks={shown} selected={selected} onOpen={open} /> : nothing}</TabsContent>
        <TabsContent value="list" className="min-w-0">{shown.length ? <List tasks={shown} onOpen={open} /> : nothing}</TabsContent>
        <TabsContent value="timeline" className="min-w-0">{shown.length ? <Schedule tasks={shown} onOpen={open} /> : nothing}</TabsContent>
      </Tabs>
    </div>
  );
}
