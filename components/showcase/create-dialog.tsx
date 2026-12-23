"use client";

import * as React from "react";

import { Button } from "@/registry/dither/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/registry/dither/ui/dialog";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/dither/ui/select";
import { toast } from "@/registry/dither/ui/toast";

import { usePageMove } from "./page-transition";
import { addExpense, addTask, eur, squads, type SquadSlug } from "./store";

export type CreateKind = "task" | "expense";

const CATEGORIES = ["Software", "Travel", "Services", "Office"];

function CreateForm({ kind, onClose }: { kind: CreateKind; onClose: () => void }) {
  const go = usePageMove();
  const task = kind === "task";
  const [title, setTitle] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [choice, setChoice] = React.useState<string>(task ? "growth" : "Software");
  const [tried, setTried] = React.useState(false);
  const value = Number(amount.replace(/[^\d.]/g, ""));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!title.trim() || (!task && !value)) return;
    onClose();
    if (task) {
      const t = addTask(title.trim(), choice as SquadSlug);
      toast.success(`${t.id} added to the backlog`);
      go("/showcase/kanban-board");
    } else {
      addExpense(title.trim(), value, choice);
      toast.success("Expense sent for approval", { description: `${title.trim()} · ${eur(value)}` });
      go("/showcase/cash-flow");
    }
  };

  return (
    <form onSubmit={submit} className="contents">
      <DialogHeader>
        <DialogTitle>{task ? "New task" : "New expense"}</DialogTitle>
        <DialogDescription>{task ? "It lands in the backlog of the squad you pick." : "It waits for approval in Cash flow."}</DialogDescription>
      </DialogHeader>
      <Field error={tried && !title.trim() ? "Give it a name." : undefined}>
        <FieldLabel>{task ? "Title" : "What is it for?"}</FieldLabel>
        <FieldControl>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={task ? "Invite people by link" : "Team dinner"} autoFocus />
        </FieldControl>
      </Field>
      {task ? null : (
        <Field error={tried && !value ? "Enter an amount." : undefined}>
          <FieldLabel>Amount in euros</FieldLabel>
          <FieldControl>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="240" className="font-mono" />
          </FieldControl>
        </Field>
      )}
      <Field>
        <FieldLabel>{task ? "Squad" : "Category"}</FieldLabel>
        <Select value={choice} onValueChange={setChoice}>
          <FieldControl>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
          </FieldControl>
          <SelectContent>
            {task ? squads.map((s) => <SelectItem key={s.slug} value={s.slug}>{s.name}</SelectItem>) : CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">{task ? "Add task" : "Send for approval"}</Button>
      </DialogFooter>
    </form>
  );
}

/** New task or new expense, from anywhere in the shell. */
export function CreateDialog({ kind, onClose }: { kind: CreateKind | null; onClose: () => void }) {
  // Keeps the form on screen while the dialog closes.
  const [last, setLast] = React.useState<CreateKind>("task");
  if (kind && kind !== last) setLast(kind);
  return (
    <Dialog open={kind !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <CreateForm kind={kind ?? last} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}
