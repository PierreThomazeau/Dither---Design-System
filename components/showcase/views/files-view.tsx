"use client";

import * as React from "react";
import { Delete02Icon, File02Icon } from "@hugeicons/core-free-icons";

import { FileDrop } from "@/registry/dither/blocks/file-drop";
import { Disintegrate } from "@/registry/dither/lib/disintegrate";
import { DitherImage, type AbstractPresetName } from "@/registry/dither/lib/dither-image";
import { Icon } from "@/registry/dither/lib/icon";
import { Button } from "@/registry/dither/ui/button";
import { toast } from "@/registry/dither/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/registry/dither/ui/toggle-group";

type F = { id: string; name: string; meta: string; kind: "image" | "doc"; preset?: AbstractPresetName; gone?: boolean; back?: boolean };

const FILES: F[] = [
  { id: "f1", name: "Hero — Q4 launch.png", meta: "2.4 MB · Léa", kind: "image", preset: "ember" },
  { id: "f2", name: "Checkout flows.png", meta: "1.1 MB · Marc", kind: "image", preset: "lagoon" },
  { id: "f3", name: "Brand palette.png", meta: "640 KB · Léa", kind: "image", preset: "prism" },
  { id: "f4", name: "Sprint 24 retro.pdf", meta: "380 KB · Inès", kind: "doc" },
  { id: "f5", name: "Onboarding mood.png", meta: "3.0 MB · Tom", kind: "image", preset: "aurora" },
  { id: "f6", name: "Pricing research.pdf", meta: "1.8 MB · Marc", kind: "doc" },
];

/** Files screen body: upload zone (gather at 100 %), filterable grid, undoable delete. */
export function FilesView() {
  const [files, setFiles] = React.useState(FILES);
  const [filter, setFilter] = React.useState("all");
  const shown = files.filter((f) => filter === "all" || (filter === "images" ? f.kind === "image" : f.kind === "doc"));
  return (
    <div className="flex flex-col gap-5">
      <FileDrop hint="Drop images or PDFs · up to 10 MB each. The dots gather into the preview at 100 %." />
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">Recent files</h2>
        <ToggleGroup type="single" variant="outline" size="sm" value={filter} onValueChange={(v) => v && setFilter(v)} aria-label="Filter files">
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="images">Images</ToggleGroupItem>
          <ToggleGroupItem value="docs">Documents</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ul className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3">
        {shown.map((f) => (
          <li key={f.id}>
            <Disintegrate gone={f.gone} reassemble={f.back}>
              <div className="group flex flex-col gap-1 rounded-surface bg-background-muted p-1">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border bg-surface">
                  {f.kind === "image" && f.preset ? (
                    <DitherImage preset={f.preset} animated={false} className="absolute inset-0" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                      <Icon icon={File02Icon} size={28} />
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 py-1.5 pr-1.5 pl-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{f.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">{f.meta}</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${f.name}`}
                    onClick={() => {
                      setFiles((l) => l.map((x) => (x.id === f.id ? { ...x, gone: true, back: false } : x)));
                      toast.undo(`Deleted “${f.name}”`, { onUndo: () => setFiles((l) => l.map((x) => (x.id === f.id ? { ...x, gone: false, back: true } : x))) });
                    }}
                  >
                    <Icon icon={Delete02Icon} />
                  </Button>
                </div>
              </div>
            </Disintegrate>
          </li>
        ))}
      </ul>
    </div>
  );
}
