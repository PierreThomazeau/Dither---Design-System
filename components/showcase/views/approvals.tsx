"use client";

import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { toast } from "@/registry/dither/ui/toast";

import { Panel } from "../page-header";
import { eur, patchExpense, useDemo, type Expense } from "../store";

/** Expenses to approve, shared by Finance overview and Cash flow. */
export function Approvals({ action, history = false }: { action?: React.ReactNode; history?: boolean }) {
  const expenses = useDemo("expenses");
  const pending = expenses.filter((e) => e.status === "Pending");
  const shown = history ? [...pending, ...expenses.filter((e) => e.status !== "Pending")] : pending;
  const decide = (e: Expense, status: "Approved" | "Declined") => {
    patchExpense(e.id, { status });
    const opts = { description: `${e.title} · ${eur(e.amount)}`, action: { label: "Undo", onClick: () => patchExpense(e.id, { status: "Pending" }) } };
    if (status === "Approved") toast.success("Expense approved", opts);
    else toast("Expense declined", opts);
  };
  return (
    <Panel title="Pending approvals" subtitle={pending.length ? `${pending.length} ${pending.length === 1 ? "request" : "requests"} · ${eur(pending.reduce((n, e) => n + e.amount, 0))}` : "Everything is decided"} action={action}>
      <ul className="flex flex-col divide-y">
        {shown.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
            <Avatar size="sm"><AvatarFallback>{e.who}</AvatarFallback></Avatar>
            <span className="flex min-w-0 flex-1 basis-36 flex-col">
              <span className="truncate text-sm font-medium">{e.title}</span>
              <span className="truncate text-xs text-muted-foreground">{e.category} · {eur(e.amount)} · {e.by}</span>
            </span>
            {e.status === "Pending" ? (
              <span className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => decide(e, "Declined")}>Decline</Button>
                <Button size="sm" variant="outline" onClick={() => decide(e, "Approved")}>Approve</Button>
              </span>
            ) : (
              <Badge variant={e.status === "Approved" ? "positive" : "outline"}>{e.status}</Badge>
            )}
          </li>
        ))}
        {shown.length ? null : <li className="py-6 text-center text-sm text-muted-foreground">No expense is waiting for you.</li>}
      </ul>
    </Panel>
  );
}
