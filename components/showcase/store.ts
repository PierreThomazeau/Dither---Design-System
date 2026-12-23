"use client";

import * as React from "react";

import { squadOf, squads, type SquadSlug } from "./squads";

/* ------------------------------------------------------------------ *
 * Demo data shared by the showcase screens, kept in memory: a task
 * moved on the board moves on its squad's page, an expense approved in
 * the overview leaves the cash flow list. A reload starts over.
 * ------------------------------------------------------------------ */

export { squadOf, squads, type SquadSlug };

export const taskStatuses = ["Backlog", "In progress", "Review", "Done"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export type Subtask = { label: string; done: boolean };
export type Task = {
  id: string;
  title: string;
  tag: string;
  squad: SquadSlug;
  status: TaskStatus;
  priority: "low" | "medium" | "high";
  assignee?: string;
  /** Days of November 2026 (31 is December 1st, 32 the 2nd…). */
  start: number;
  end: number;
  description: string;
  subtasks: Subtask[];
  comments: { who: string; name: string; text: string }[];
  files?: number;
};

export type Expense = { id: string; title: string; category: string; amount: number; who: string; by: string; status: "Pending" | "Approved" | "Declined" };
export type InvoiceStatus = "Paid" | "Pending" | "Overdue" | "Draft";
export type Invoice = { id: string; customer: string; issued: string; due: string; amount: number; status: InvoiceStatus; enterprise?: boolean };
export type Mail = { who: string; name: string; time: string; body: string };
export type Thread = { id: string; who: string; name: string; role: string; subject: string; time: string; unread?: boolean; starred?: boolean; mention?: boolean; archived?: boolean; tag?: string; mails: Mail[] };

const steps = (done: number, ...labels: string[]): Subtask[] => labels.map((label, i) => ({ label, done: i < done }));

const tasks: Task[] = [
  { id: "ATL-158", tag: "Research", squad: "growth", status: "Backlog", priority: "low", title: "Interview 5 enterprise admins", assignee: "IM", start: 30, end: 38, description: "Find out how admins of large accounts add people, and where they give up.", subtasks: steps(0, "Write the guide", "Recruit 5 admins", "Synthesis"), comments: [{ who: "LD", name: "Léa Dubois", text: "Two admins from Acme Corp are happy to talk." }] },
  { id: "ATL-161", tag: "Billing", squad: "core-platform", status: "Backlog", priority: "medium", title: "Export invoices as CSV", start: 30, end: 33, description: "Finance teams want to open their invoices in a spreadsheet, with the same filters as the page.", subtasks: steps(0, "Columns agreed with finance", "Export with filters"), comments: [] },
  { id: "ATL-142", tag: "Design", squad: "design-system", status: "In progress", priority: "high", title: "Checkout redesign: payment step", assignee: "LD", start: 17, end: 28, description: "One page instead of three, with the total always in view. Error states included.", subtasks: steps(2, "Layout", "Card form", "Error states", "Mobile", "Accessibility review"), comments: [{ who: "CM", name: "Claire Martin", text: "The total reads much better at the top." }, { who: "HL", name: "Hugo Lambert", text: "Error codes from the bank are in the shared doc." }], files: 2 },
  { id: "ATL-149", tag: "Platform", squad: "core-platform", status: "In progress", priority: "medium", title: "Rate limits for public API", assignee: "HL", start: 19, end: 30, description: "600 requests a minute for Teams, with a clear answer when the limit is reached.", subtasks: steps(3, "Counter per key", "429 answer", "Headers", "Docs"), comments: [{ who: "IM", name: "Inès Moreau", text: "Can we show the usage in Settings too?" }] },
  { id: "ATL-150", tag: "Growth", squad: "growth", status: "In progress", priority: "low", title: "Referral banner A/B test", assignee: "IM", start: 24, end: 32, description: "Two banners on the overview page. Variant B offers a free month to both sides.", subtasks: steps(1, "Two designs", "Tracking", "Two weeks of data"), comments: [{ who: "MB", name: "Malik Benali", text: "Variant B is ahead on mobile." }] },
  { id: "ATL-153", tag: "Mobile", squad: "mobile-app", status: "In progress", priority: "high", title: "Offline mode for boards", assignee: "MB", start: 16, end: 34, description: "Read a board without a connection, and keep the changes until it is back.", subtasks: steps(1, "Local copy", "Queue of changes", "Conflicts", "Banner"), comments: [{ who: "CM", name: "Claire Martin", text: "Part two moves to Sprint 25." }] },
  { id: "ATL-137", tag: "Design", squad: "design-system", status: "Review", priority: "medium", title: "Empty states for Reports", assignee: "LD", start: 12, end: 26, description: "What Reports shows before the first report, after a search with no result and offline.", subtasks: steps(4, "First visit", "No result", "Offline", "Copy review"), comments: [{ who: "CM", name: "Claire Martin", text: "Copy approved." }], files: 6 },
  { id: "ATL-155", tag: "Mobile", squad: "mobile-app", status: "Review", priority: "medium", title: "Push notifications for mentions", assignee: "MB", start: 18, end: 27, description: "One notification per thread, with the message and a reply field.", subtasks: steps(3, "iOS", "Android", "Settings"), comments: [] },
  { id: "ATL-128", tag: "Platform", squad: "core-platform", status: "Done", priority: "high", title: "SSO for Teams plan", assignee: "HL", start: 4, end: 20, description: "Sign in with the company account, on the Teams plan and above.", subtasks: steps(6, "SAML", "Domain check", "Roles", "Audit log", "Docs", "Support training"), comments: [{ who: "AR", name: "Antoine Roux", text: "Two renewals were waiting for this one." }] },
  { id: "ATL-131", tag: "Docs", squad: "design-system", status: "Done", priority: "low", title: "Changelog for v4.2", assignee: "LD", start: 17, end: 21, description: "What changed for people who build with the design system.", subtasks: [], comments: [] },
  { id: "ATL-133", tag: "Growth", squad: "growth", status: "Done", priority: "medium", title: "Shorter sign-up form", assignee: "IM", start: 9, end: 19, description: "Three fields instead of seven. The rest is asked later, when it is needed.", subtasks: steps(2, "New form", "Ask the rest later"), comments: [] },
];

const expenses: Expense[] = [
  { id: "EX-311", title: "Design tools renewal", category: "Software", amount: 12400, who: "SR", by: "Sara M.", status: "Pending" },
  { id: "EX-310", title: "Offsite Lisbon", category: "Travel", amount: 8900, who: "HL", by: "Hugo L.", status: "Pending" },
  { id: "EX-308", title: "Contractor: data audit", category: "Services", amount: 6200, who: "IM", by: "Inès M.", status: "Pending" },
  { id: "EX-305", title: "Cloud hosting, November", category: "Software", amount: 18450, who: "HL", by: "Hugo L.", status: "Approved" },
  { id: "EX-301", title: "Office chairs", category: "Office", amount: 3150, who: "CM", by: "Claire M.", status: "Approved" },
];

const invoices: Invoice[] = [
  { id: "INV-2026-0412", customer: "Acme Corp", issued: "Nov 02", due: "Dec 02", amount: 126000, status: "Paid", enterprise: true },
  { id: "INV-2026-0411", customer: "Globex", issued: "Nov 01", due: "Dec 01", amount: 18450, status: "Pending", enterprise: true },
  { id: "INV-2026-0409", customer: "Initech", issued: "Oct 25", due: "Nov 24", amount: 42900, status: "Overdue", enterprise: true },
  { id: "INV-2026-0407", customer: "Umbrella Health", issued: "Oct 23", due: "Nov 22", amount: 9300, status: "Overdue", enterprise: true },
  { id: "INV-2026-0405", customer: "Stark Studio", issued: "Oct 21", due: "Nov 20", amount: 61200, status: "Paid", enterprise: true },
  { id: "INV-2026-0404", customer: "Wayne Retail", issued: "Oct 18", due: "Nov 17", amount: 27750, status: "Paid", enterprise: true },
  { id: "INV-2026-0402", customer: "Hooli", issued: "Oct 15", due: "Nov 14", amount: 14000, status: "Draft" },
  { id: "INV-2026-0401", customer: "Soylent Foods", issued: "Oct 12", due: "Nov 11", amount: 33480, status: "Paid", enterprise: true },
  { id: "INV-2026-0398", customer: "Studio Kern", issued: "Oct 11", due: "Nov 10", amount: 2400, status: "Overdue" },
  { id: "INV-2026-0396", customer: "Blue Harbor", issued: "Oct 09", due: "Nov 08", amount: 7850, status: "Paid" },
  { id: "INV-2026-0395", customer: "Vandelay Imports", issued: "Oct 08", due: "Dec 07", amount: 21300, status: "Pending" },
  { id: "INV-2026-0391", customer: "Pied Piper", issued: "Oct 05", due: "Dec 04", amount: 5600, status: "Pending" },
  { id: "INV-2026-0388", customer: "Massive Dynamic", issued: "Oct 02", due: "Nov 01", amount: 88200, status: "Paid", enterprise: true },
  { id: "INV-2026-0385", customer: "Cyberdyne", issued: "Sep 30", due: "Oct 30", amount: 16900, status: "Paid" },
  { id: "INV-2026-0381", customer: "Tyrell Labs", issued: "Sep 27", due: "Oct 27", amount: 47500, status: "Paid", enterprise: true },
  { id: "INV-2026-0379", customer: "Acme Corp", issued: "Sep 25", due: "Oct 25", amount: 126000, status: "Paid", enterprise: true },
  { id: "INV-2026-0376", customer: "Oceanic Travel", issued: "Sep 22", due: "Oct 22", amount: 4300, status: "Paid" },
  { id: "INV-2026-0372", customer: "Wonka Foods", issued: "Sep 18", due: "Oct 18", amount: 12700, status: "Paid" },
];

const threads: Thread[] = [
  {
    id: "review", who: "LD", name: "Léa Dubois", role: "Design system lead", subject: "Sprint 24 review: slides ready", time: "10:15", unread: true, tag: "Review",
    mails: [
      { who: "LD", name: "Léa Dubois", time: "Nov 25 · 09:41", body: "Hi Claire, the slides for Friday are ready. I added the velocity chart and a risks slide; the accessibility sign-off is still the main blocker for checkout." },
      { who: "CM", name: "Claire Martin", time: "Nov 25 · 10:02", body: "Great, thanks. Can you add the mobile capacity numbers? Malik shared them in the planning doc." },
      { who: "LD", name: "Léa Dubois", time: "Nov 25 · 10:15", body: "Done. Slide 7 now shows capacity by squad, with the mobile team at 125%." },
    ],
  },
  {
    id: "limits", who: "HL", name: "Hugo Lambert", role: "Core platform lead", subject: "API rate limits", time: "08:12", unread: true, mention: true,
    mails: [{ who: "HL", name: "Hugo Lambert", time: "Nov 25 · 08:12", body: "@Claire, can we move the limit to 600 requests a minute for Teams? Three customers reach the current one every Monday morning. It costs us nothing until 2,000." }],
  },
  {
    id: "budget", who: "AR", name: "Antoine Roux", role: "Chief Financial Officer", subject: "Q4 budget sign-off", time: "Yesterday", mention: true,
    mails: [
      { who: "CM", name: "Claire Martin", time: "Nov 24 · 11:20", body: "Antoine, here is the hiring plan for the mobile squad: two iOS roles, starting in January." },
      { who: "AR", name: "Antoine Roux", time: "Nov 24 · 16:48", body: "Finance approved the hiring plan, two roles open. @Claire, please keep the contractor budget under €30k until then." },
    ],
  },
  {
    id: "referral", who: "IM", name: "Inès Moreau", role: "Growth lead", subject: "Referral test results", time: "Mon", tag: "Growth",
    mails: [{ who: "IM", name: "Inès Moreau", time: "Nov 23 · 14:05", body: "Variant B converts 14% better on mobile, and the same on desktop. I would like one more week before we decide, the sample is still small." }],
  },
  {
    id: "hiring", who: "MB", name: "Malik Benali", role: "Mobile app lead", subject: "Mobile hiring", time: "Mon",
    mails: [{ who: "MB", name: "Malik Benali", time: "Nov 23 · 10:31", body: "Shortlist of 4 candidates for the iOS role. Two of them can start in January. Could you join the calls on Thursday?" }],
  },
];

const initial = { tasks, expenses, invoices, threads };
type Demo = typeof initial;

let state: Demo = initial;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** One list of the demo data. */
export function useDemo<K extends keyof Demo>(key: K): Demo[K] {
  return React.useSyncExternalStore(subscribe, () => state[key], () => initial[key]);
}

export function updateDemo<K extends keyof Demo>(key: K, change: (list: Demo[K]) => Demo[K]) {
  state = { ...state, [key]: change(state[key]) };
  listeners.forEach((l) => l());
}

export const patchTask = (id: string, patch: Partial<Task>) => updateDemo("tasks", (l) => l.map((t) => (t.id === id ? { ...t, ...patch } : t)));
export const patchExpense = (id: string, patch: Partial<Expense>) => updateDemo("expenses", (l) => l.map((e) => (e.id === id ? { ...e, ...patch } : e)));
export const patchInvoices = (ids: string[], patch: Partial<Invoice>) => updateDemo("invoices", (l) => l.map((i) => (ids.includes(i.id) ? { ...i, ...patch } : i)));
export const patchThread = (id: string, patch: Partial<Thread>) => updateDemo("threads", (l) => l.map((t) => (t.id === id ? { ...t, ...patch } : t)));

let nextTask = 162;
export function addTask(title: string, squad: SquadSlug, status: TaskStatus = "Backlog"): Task {
  const task: Task = { id: `ATL-${nextTask++}`, title, squad, status, tag: squadOf(squad).name, priority: "medium", start: 25, end: 33, description: "No description yet.", subtasks: [], comments: [] };
  updateDemo("tasks", (l) => [task, ...l]);
  return task;
}

let nextExpense = 312;
export function addExpense(title: string, amount: number, category: string): Expense {
  const expense: Expense = { id: `EX-${nextExpense++}`, title, amount, category, who: "AR", by: "You", status: "Pending" };
  updateDemo("expenses", (l) => [expense, ...l]);
  return expense;
}

/** "Nov 28", "Dec 2": days of November 2026, counted past the end of the month. */
export const dayLabel = (day: number) => (day > 30 ? `Dec ${day - 30}` : `Nov ${day}`);
export const eur = (n: number) => `€${Math.round(n).toLocaleString("en-GB")}`;
export const initialsOf = (name: string) => name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
