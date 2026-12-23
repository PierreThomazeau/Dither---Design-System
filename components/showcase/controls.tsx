"use client";

import * as React from "react";
import { Search01Icon } from "@hugeicons/core-free-icons";

import { PeriodButton } from "@/registry/dither/charts/chart-kit";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Button } from "@/registry/dither/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/registry/dither/ui/dropdown-menu";
import { Input } from "@/registry/dither/ui/input";
import { useSidePanel } from "@/registry/dither/ui/side-panel";
import { toast } from "@/registry/dither/ui/toast";

/** Period (or filter) picker: the outline button of the charts, with its menu. */
export function PeriodMenu({ value, options, onValueChange, label, className }: { value: string; options: readonly string[]; onValueChange: (value: string) => void; label: string; className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <PeriodButton className={className} aria-label={`${label}: ${value}`}>{value}</PeriodButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={value} onValueChange={onValueChange}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o} value={o}>{o}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SearchField({ value, onValueChange, label, className }: { value: string; onValueChange: (value: string) => void; label: string; className?: string }) {
  return (
    <div className={cn("relative w-full max-w-xs", className)}>
      <Input size="sm" type="search" value={value} onChange={(e) => onValueChange(e.target.value)} placeholder={label} aria-label={label} className="pl-9" />
      <Icon icon={Search01Icon} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

const cell = (v: string | number) => (/[",\n]/.test(`${v}`) ? `"${`${v}`.replace(/"/g, '""')}"` : `${v}`);

/** Downloads rows as a CSV file. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`${name}.csv downloaded`, { description: `${rows.length - 1} rows` });
}

export function ExportButton({ name, rows }: { name: string; rows: (string | number)[][] }) {
  return <Button variant="outline" onClick={() => downloadCsv(name, rows)}>Export</Button>;
}

/** A button that answers with a toast. */
export function ToastButton({ message, description, onClick, ...props }: React.ComponentProps<typeof Button> & { message: string; description?: string }) {
  return (
    <Button
      onClick={(e) => {
        onClick?.(e);
        toast(message, { description });
      }}
      {...props}
    />
  );
}

/** Copies the address of the page. */
export function ShareButton({ children = "Share", ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant="outline"
      onClick={() => {
        void navigator.clipboard?.writeText(window.location.href).catch(() => {});
        toast("Link copied");
      }}
      {...props}
    >
      {children}
    </Button>
  );
}

/** Shows the page's own Side Panel (it stays open when it already is). */
export function useOpenPanel() {
  const { open, view, toggleView } = useSidePanel();
  return () => {
    if (!open || view !== "default") toggleView("default");
  };
}
