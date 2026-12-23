"use client";

import { Command } from "@/registry/dither/ui/command";

import { useShell } from "../app-shell";
import { PaletteHints, PaletteItems } from "../palette";

/** The palette laid open on the page, instead of in its dialog. */
export function OpenPalette() {
  const { run } = useShell();
  return (
    <div className="w-full max-w-lg overflow-hidden rounded-body border bg-surface shadow-xl">
      <Command className="rounded-none border-0 shadow-none">
        <PaletteItems run={run} />
      </Command>
      <div className="flex h-control items-center gap-3 border-t bg-background-muted px-4 font-mono text-xs text-muted-foreground"><PaletteHints /></div>
    </div>
  );
}
