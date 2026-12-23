"use client";

import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Checkbox } from "@/registry/dither/ui/checkbox";
import { Input } from "@/registry/dither/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/dither/ui/select";
import { SidePanelContent, SidePanelFooter, SidePanelHeader } from "@/registry/dither/ui/side-panel";
import { toast } from "@/registry/dither/ui/toast";

import { dayLabel, patchTask, squadOf, taskStatuses, type Task, type TaskStatus } from "../store";

const block = "flex flex-col gap-3 rounded-[calc(var(--radius-surface)-8px)] border bg-surface p-4";

/** One task in the Side Panel: status, subtasks and comments can be changed, the board follows. */
export function TaskPanel({ task }: { task: Task }) {
  const [comment, setComment] = React.useState("");
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    patchTask(task.id, { comments: [...task.comments, { who: "CM", name: "Claire Martin", text: comment.trim() }] });
    setComment("");
  };
  return (
    <>
      <SidePanelHeader title={task.title} description={`${task.id} · ${squadOf(task.squad).name}`} />
      <SidePanelContent>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={task.status} onValueChange={(status) => patchTask(task.id, { status: status as TaskStatus })}>
            <SelectTrigger size="sm" aria-label="Status" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {taskStatuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Badge variant="outline">{task.priority[0].toUpperCase() + task.priority.slice(1)} priority</Badge>
          <Badge variant="outline">Due {dayLabel(task.end)}</Badge>
        </div>
        <section className={block}>
          <p className="text-sm leading-6">{task.description}</p>
          {task.assignee ? (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <Avatar size="xs"><AvatarFallback>{task.assignee}</AvatarFallback></Avatar>
              {squadOf(task.squad).lead}
            </span>
          ) : null}
        </section>
        {task.subtasks.length ? (
          <section className={block}>
            <h3 className="text-sm font-semibold">Subtasks</h3>
            {task.subtasks.map((s, i) => (
              <Checkbox
                key={s.label}
                label={s.label}
                checked={s.done}
                onCheckedChange={(done) => patchTask(task.id, { subtasks: task.subtasks.map((x, j) => (j === i ? { ...x, done: done === true } : x)) })}
              />
            ))}
          </section>
        ) : null}
        <section className={block}>
          <h3 className="text-sm font-semibold">Comments</h3>
          {task.comments.length ? (
            task.comments.map((c, i) => (
              <div key={i} className="flex gap-2.5">
                <Avatar size="xs"><AvatarFallback>{c.who}</AvatarFallback></Avatar>
                <p className="min-w-0 text-sm leading-5"><span className="font-medium">{c.name}</span> <span className="text-muted-foreground">{c.text}</span></p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No comments yet.</p>
          )}
          <form onSubmit={send} className="flex gap-2">
            <Input size="sm" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment" aria-label="Add a comment" />
            <Button type="submit" size="sm" variant="outline">Send</Button>
          </form>
        </section>
      </SidePanelContent>
      <SidePanelFooter>
        <Button
          disabled={task.status === "Done"}
          onClick={() => {
            patchTask(task.id, { status: "Done", subtasks: task.subtasks.map((s) => ({ ...s, done: true })) });
            toast.success(`${task.id} is done`);
          }}
        >
          {task.status === "Done" ? "Done" : "Mark as done"}
        </Button>
      </SidePanelFooter>
    </>
  );
}
