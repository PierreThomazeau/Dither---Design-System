"use client";

import * as React from "react";
import { AlertCircleIcon, Calendar03Icon, CheckmarkCircle01Icon, MoreHorizontalIcon, Wallet01Icon } from "@hugeicons/core-free-icons";

import { Chip } from "@/registry/dither/blocks/chip";
import { StatCard } from "@/registry/dither/blocks/stat-card";
import { Icon } from "@/registry/dither/lib/icon";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Checkbox } from "@/registry/dither/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/registry/dither/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/registry/dither/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/dither/ui/empty";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { SidePanelContent, SidePanelFooter, SidePanelHeader } from "@/registry/dither/ui/side-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/dither/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";
import { toast } from "@/registry/dither/ui/toast";

import { PagePanel } from "../app-shell";
import { PeriodMenu, SearchField, downloadCsv, useOpenPanel } from "../controls";
import { PageHeader } from "../page-header";
import { eur, initialsOf, patchInvoices, updateDemo, useDemo, type Invoice, type InvoiceStatus } from "../store";

const statusVariant = { Paid: "secondary", Pending: "outline", Overdue: "destructive", Draft: "outline" } as const;
const TABS = ["All", "Paid", "Pending", "Overdue", "Draft"] as const;
type Tab = (typeof TABS)[number];
const SORTS = ["Newest first", "Due date", "Amount"] as const;
const PAGE = 8;
/** "Dec 02" as a number that sorts. */
const dueKey = (i: Invoice) => ["Sep", "Oct", "Nov", "Dec"].indexOf(i.due.slice(0, 3)) * 100 + Number(i.due.slice(4));

function exportRows(list: Invoice[]) {
  downloadCsv("invoices", [["Invoice", "Customer", "Issued", "Due", "Amount", "Status"], ...list.map((i) => [i.id, i.customer, i.issued, i.due, i.amount, i.status])]);
}

function settle(list: Invoice[]) {
  const open = list.filter((i) => i.status !== "Paid");
  if (!open.length) return toast("Already paid");
  patchInvoices(open.map((i) => i.id), { status: "Paid" });
  toast.success(open.length === 1 ? `${open[0].id} is paid` : `${open.length} invoices are paid`, {
    action: { label: "Undo", onClick: () => updateDemo("invoices", (l) => l.map((i) => open.find((o) => o.id === i.id) ?? i)) },
  });
}

function remind(list: Invoice[]) {
  toast(list.length === 1 ? `Reminder sent to ${list[0].customer}` : `${list.length} reminders sent`);
}

function InvoicePanel({ invoice: i }: { invoice: Invoice }) {
  const net = i.amount / 1.2;
  const line = "flex items-baseline justify-between gap-3 text-sm";
  return (
    <>
      <SidePanelHeader title={i.customer} description={i.id} />
      <SidePanelContent>
        <div className="flex flex-col gap-4 rounded-[calc(var(--radius-surface)-8px)] border bg-surface p-4">
          <div className="flex items-start justify-between">
            <span className="text-3xl font-semibold tracking-tight tabular">{eur(i.amount)}</span>
            <Badge variant={statusVariant[i.status]}>{i.status}</Badge>
          </div>
          <dl className="flex flex-col gap-2">
            <div className={line}><dt className="text-muted-foreground">Issued</dt><dd className="font-mono text-xs">{i.issued}, 2026</dd></div>
            <div className={line}><dt className="text-muted-foreground">Due</dt><dd className="font-mono text-xs">{i.due}, 2026</dd></div>
          </dl>
        </div>
        <div className="flex flex-col gap-2 rounded-[calc(var(--radius-surface)-8px)] border bg-surface p-4">
          <h3 className="mb-1 text-sm font-semibold">Lines</h3>
          <p className={line}><span>{i.enterprise ? "Enterprise plan" : "Teams plan"}</span><span className="font-mono text-xs tabular">{eur(net * 0.85)}</span></p>
          <p className={line}><span>Support and training</span><span className="font-mono text-xs tabular">{eur(net * 0.15)}</span></p>
          <p className={line}><span className="text-muted-foreground">VAT 20%</span><span className="font-mono text-xs tabular">{eur(i.amount - net)}</span></p>
          <p className={`${line} border-t pt-2 font-medium`}><span>Total</span><span className="font-mono text-xs tabular">{eur(i.amount)}</span></p>
        </div>
      </SidePanelContent>
      <SidePanelFooter>
        <Button variant="outline" disabled={i.status === "Paid"} onClick={() => remind([i])}>Send reminder</Button>
        <Button disabled={i.status === "Paid"} onClick={() => settle([i])}>Mark as paid</Button>
      </SidePanelFooter>
    </>
  );
}

function NewInvoice({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (o: boolean) => void; onCreate: (customer: string, amount: number) => void }) {
  const [customer, setCustomer] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [tried, setTried] = React.useState(false);
  const value = Number(amount.replace(/[^\d.]/g, ""));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          className="contents"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!customer.trim() || !value) return;
            onCreate(customer.trim(), value);
            setCustomer("");
            setAmount("");
            setTried(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>New invoice</DialogTitle>
            <DialogDescription>Saved as a draft, due in 30 days.</DialogDescription>
          </DialogHeader>
          <Field error={tried && !customer.trim() ? "Who is it for?" : undefined}>
            <FieldLabel>Customer</FieldLabel>
            <FieldControl><Input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Acme Corp" autoFocus /></FieldControl>
          </Field>
          <Field error={tried && !value ? "Enter an amount." : undefined}>
            <FieldLabel>Amount in euros, VAT included</FieldLabel>
            <FieldControl><Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="4800" className="font-mono" /></FieldControl>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save draft</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Invoices: tabs, filters, search, pages, bulk actions and the invoice in the Side Panel. `view` = a saved view. */
export function InvoicesView({ view }: { view?: "overdue" | "enterprise" }) {
  const invoices = useDemo("invoices");
  const openPanel = useOpenPanel();
  const [tab, setTab] = React.useState<Tab>(view === "overdue" ? "Overdue" : "All");
  const [enterprise, setEnterprise] = React.useState(view === "enterprise");
  const [large, setLarge] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<string>(view === "overdue" ? "Due date" : "Newest first");
  const [page, setPage] = React.useState(0);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [current, setCurrent] = React.useState(invoices[0].id);
  const [creating, setCreating] = React.useState(false);

  const q = query.trim().toLowerCase();
  const base = invoices.filter((i) => (!enterprise || i.enterprise) && (!large || i.amount > 10000) && (!q || `${i.id} ${i.customer}`.toLowerCase().includes(q)));
  const list = base.filter((i) => tab === "All" || i.status === tab);
  if (sort === "Due date") list.sort((a, b) => dueKey(a) - dueKey(b));
  if (sort === "Amount") list.sort((a, b) => b.amount - a.amount);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const at = Math.min(page, pages - 1);
  const rows = list.slice(at * PAGE, at * PAGE + PAGE);
  const selected = invoices.filter((i) => picked.includes(i.id));
  const onPage = rows.filter((r) => picked.includes(r.id)).length;
  const sum = (s: InvoiceStatus) => invoices.filter((i) => i.status === s).reduce((n, i) => n + i.amount, 0);
  const overdue = invoices.filter((i) => i.status === "Overdue").length;
  const invoice = invoices.find((i) => i.id === current)!;
  const toggle = (id: string, on: boolean) => setPicked((l) => (on ? [...l, id] : l.filter((x) => x !== id)));
  const show = (i: Invoice) => {
    setCurrent(i.id);
    openPanel();
  };

  return (
    <div className="relative flex flex-col gap-5 p-5 md:p-6">
      <PagePanel label="Invoice"><InvoicePanel invoice={invoice} /></PagePanel>
      <PageHeader
        title={view === "overdue" ? "Overdue invoices" : view === "enterprise" ? "Enterprise invoices" : "Invoices"}
        status="Synced with ledger · 5 min ago"
        actions={
          <>
            <Button variant="outline" onClick={() => exportRows(list)}>Export</Button>
            <Button onClick={() => setCreating(true)}>New invoice</Button>
          </>
        }
      />
      <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-4">
        <StatCard label="Outstanding" value={eur(sum("Pending") + sum("Overdue"))} caption="pending and overdue" icon={<Icon icon={Wallet01Icon} />} sparkline={[88, 92, 90, 96, 101, 99, 104, 108]} />
        <StatCard label="Overdue" value={eur(sum("Overdue"))} delta={`${overdue}`} caption={overdue === 1 ? "invoice late" : "invoices late"} trend={overdue ? "down" : "neutral"} icon={<Icon icon={AlertCircleIcon} />} sparkline={[62, 60, 61, 58, 57, 58, 55, 54]} />
        <StatCard label="Paid since September" value={eur(sum("Paid"))} delta="+18%" caption="vs last quarter" trend="up" icon={<Icon icon={CheckmarkCircle01Icon} />} sparkline={[80, 85, 84, 92, 96, 101, 106, 112]} />
        <StatCard label="Avg. days to pay" value="21 d" delta="−2 d" caption="vs Q3" trend="up" icon={<Icon icon={Calendar03Icon} />} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onValueChange={(v) => { setTab(v as Tab); setPage(0); }} className="max-w-full min-w-0">
          <TabsList size="sm" className="max-w-full overflow-x-auto">
            {TABS.map((t) => <TabsTrigger key={t} value={t}>{t} · {t === "All" ? base.length : base.filter((i) => i.status === t).length}</TabsTrigger>)}
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap gap-1.5">
          <Chip selected={enterprise} onSelectedChange={(on) => { setEnterprise(on); setPage(0); }}>Enterprise</Chip>
          <Chip selected={large} onSelectedChange={(on) => { setLarge(on); setPage(0); }}>Over €10k</Chip>
        </div>
        <SearchField value={query} onValueChange={(v) => { setQuery(v); setPage(0); }} label="Search invoices" className="ml-auto max-w-56" />
        <PeriodMenu label="Sort by" value={sort} options={SORTS} onValueChange={setSort} />
      </div>
      <div className="min-w-0 rounded-surface border bg-surface p-2 shadow-xs">
        {rows.length ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>
                  <Checkbox
                    aria-label="Select this page"
                    checked={onPage === rows.length ? true : onPage ? "indeterminate" : false}
                    onCheckedChange={(on) => setPicked((l) => [...l.filter((id) => !rows.some((r) => r.id === id)), ...(on === true ? rows.map((r) => r.id) : [])])}
                  />
                </TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id} data-state={picked.includes(r.id) ? "selected" : undefined}>
                  <TableCell><Checkbox aria-label={`Select ${r.id}`} checked={picked.includes(r.id)} onCheckedChange={(on) => toggle(r.id, on === true)} /></TableCell>
                  <TableCell>
                    <button type="button" onClick={() => show(r)} className="rounded-control font-mono text-xs whitespace-nowrap outline-none hover:underline focus-visible:shadow-focus">{r.id}</button>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <Avatar size="xs"><AvatarFallback className="text-[9px]">{initialsOf(r.customer)}</AvatarFallback></Avatar>
                      {r.customer}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">{r.issued}</TableCell>
                  <TableCell className={`font-mono text-xs whitespace-nowrap ${r.status === "Overdue" ? "text-destructive-ink" : "text-muted-foreground"}`}>{r.due}</TableCell>
                  <TableCell className="text-right font-mono tabular">{eur(r.amount)}</TableCell>
                  <TableCell><Badge variant={statusVariant[r.status]}>{r.status}</Badge></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-xs" aria-label={`Actions for ${r.id}`}><Icon icon={MoreHorizontalIcon} /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => show(r)}>Open</DropdownMenuItem>
                        <DropdownMenuItem disabled={r.status === "Paid"} onSelect={() => settle([r])}>Mark as paid</DropdownMenuItem>
                        <DropdownMenuItem disabled={r.status === "Paid"} onSelect={() => remind([r])}>Send reminder</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Empty variant="dither" className="min-h-64 border-0">
            <EmptyHeader>
              <EmptyTitle>No invoice matches</EmptyTitle>
              <EmptyDescription>Remove a filter or try another name.</EmptyDescription>
            </EmptyHeader>
            <Button variant="outline" onClick={() => { setTab("All"); setEnterprise(false); setLarge(false); setQuery(""); }}>Clear filters</Button>
          </Empty>
        )}
        {rows.length ? (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 pb-1">
            <span className="text-sm text-muted-foreground">{at * PAGE + 1}–{at * PAGE + rows.length} of {list.length} invoices</span>
            {pages > 1 ? (
              <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
                <Button variant="ghost" size="sm" disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</Button>
                {Array.from({ length: pages }, (_, p) => (
                  <Button key={p} variant={p === at ? "outline" : "ghost"} size="icon-sm" aria-current={p === at ? "page" : undefined} className="font-mono text-xs" onClick={() => setPage(p)}>{p + 1}</Button>
                ))}
                <Button variant="ghost" size="sm" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</Button>
              </nav>
            ) : null}
          </div>
        ) : null}
      </div>
      {selected.length ? (
        <div role="toolbar" aria-label="Bulk actions" className="sticky bottom-4 mx-auto flex max-w-full animate-[pixel-in_200ms_steps(1,end)] flex-wrap items-center justify-center gap-1 rounded-field bg-foreground p-1 pl-4 text-primary-foreground shadow-xl">
          <span className="mr-2 font-mono text-xs tabular">{selected.length} selected · {eur(selected.reduce((n, i) => n + i.amount, 0))}</span>
          <Button size="sm" variant="secondary" onClick={() => { remind(selected); setPicked([]); }}>Send reminder</Button>
          <Button size="sm" variant="secondary" onClick={() => exportRows(selected)}>Export</Button>
          <Button size="sm" variant="secondary" onClick={() => { settle(selected); setPicked([]); }}>Mark as paid</Button>
        </div>
      ) : null}
      <NewInvoice
        open={creating}
        onOpenChange={setCreating}
        onCreate={(customer, amount) => {
          setCreating(false);
          const id = `INV-2026-0${413 + invoices.length - 18}`;
          updateDemo("invoices", (l) => [{ id, customer, amount, issued: "Nov 25", due: "Dec 25", status: "Draft" }, ...l]);
          setTab("All");
          setPage(0);
          toast.success(`${id} saved as a draft`);
        }}
      />
    </div>
  );
}
