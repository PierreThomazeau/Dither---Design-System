"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon02Icon, PlusSignIcon, SparklesIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/registry/dither/ui/command";
import { Kbd } from "@/registry/dither/ui/kbd";

import { workspaces, type ShellAction } from "./nav";
import { usePageMove } from "./page-transition";

/** Every page of the three workspaces, and the actions of the shell. */
export function PaletteItems({ run, onDone }: { run: (action: ShellAction) => void; onDone?: () => void }) {
  const go = usePageMove();
  const { resolvedTheme, setTheme } = useTheme();
  const pick = (what: () => void) => () => {
    onDone?.();
    what();
  };
  return (
    <>
      <CommandInput placeholder="Search or jump to…" />
      <CommandList className="max-h-96">
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem onSelect={pick(() => run("task"))}><Icon icon={PlusSignIcon} />New task</CommandItem>
          <CommandItem onSelect={pick(() => run("expense"))}><Icon icon={PlusSignIcon} />New expense</CommandItem>
          <CommandItem onSelect={pick(() => go("/showcase/copilot-home"))}><Icon icon={SparklesIcon} />Ask Copilot</CommandItem>
          <CommandItem onSelect={pick(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}><Icon icon={Moon02Icon} />Switch theme</CommandItem>
        </CommandGroup>
        {workspaces.map((w) => (
          <React.Fragment key={w.id}>
            <CommandSeparator />
            <CommandGroup heading={w.name}>
              {w.sections.flatMap((s) =>
                s.items.map((item) => (
                  <CommandItem key={item.href} value={`${w.name} ${s.title ?? ""} ${item.label}`} onSelect={pick(() => go(item.href))}>
                    <Icon icon={item.icon} />
                    {item.label}
                  </CommandItem>
                )),
              )}
            </CommandGroup>
          </React.Fragment>
        ))}
      </CommandList>
    </>
  );
}

export function PaletteHints() {
  return (
    <>
      <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> navigate</span>
      <span><Kbd>↵</Kbd> open</span>
      <span className="ml-auto"><Kbd>Esc</Kbd> close</span>
    </>
  );
}

/** ⌘K from any screen. */
export function ShowcasePalette({ open, onOpenChange, run }: { open: boolean; onOpenChange: (open: boolean) => void; run: (action: ShellAction) => void }) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} footer={<PaletteHints />}>
      <PaletteItems run={run} onDone={() => onOpenChange(false)} />
    </CommandDialog>
  );
}
