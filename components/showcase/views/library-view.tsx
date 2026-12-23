"use client";

import * as React from "react";
import { PinIcon } from "@hugeicons/core-free-icons";

import { photoLook, photoSrc, type PhotoName } from "@/components/site/photos";
import { GrainImage } from "@/registry/dither/lib/grain-image";
import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/dither/ui/empty";
import { ToggleGroup, ToggleGroupItem } from "@/registry/dither/ui/toggle-group";

import { SearchField } from "../controls";
import { PageHeader } from "../page-header";
import { PageLink } from "../page-transition";

type Item = { title: string; about: string; kind: "Report" | "Chat" | "Files"; when: string; href: string; cover: PhotoName };
const ITEMS: Item[] = [
  { title: "Q4 delivery report", about: "Velocity by squad and the top three risks", kind: "Report", when: "Today", href: "/showcase/copilot-chat", cover: "anemones-meadow" },
  { title: "Checkout research", about: "What 12 people said about paying", kind: "Chat", when: "Today", href: "/showcase/chats/checkout-research", cover: "breeze" },
  { title: "iOS hiring brief", about: "One page, ready for Malik to read", kind: "Chat", when: "Today", href: "/showcase/chats/hiring-brief", cover: "lilies" },
  { title: "Q4 capacity plan", about: "Hours per squad until the end of the year", kind: "Report", when: "Yesterday", href: "/showcase/reports/q4-capacity-plan", cover: "leaves" },
  { title: "Launch pictures", about: "Six images for the Q4 launch", kind: "Files", when: "Mon", href: "/showcase/files", cover: "blossom" },
  { title: "Sprint 24 retro", about: "Notes, votes and four decisions", kind: "Report", when: "Mon", href: "/showcase/reports/sprint-24-retro", cover: "willow" },
];

/** Everything Copilot made or read, with covers. Pinned items come first. */
export function LibraryView() {
  const [kind, setKind] = React.useState("All");
  const [query, setQuery] = React.useState("");
  const [pinned, setPinned] = React.useState(["Q4 delivery report"]);
  const q = query.trim().toLowerCase();
  const shown = ITEMS.filter((i) => (kind === "All" || i.kind === kind) && `${i.title} ${i.about}`.toLowerCase().includes(q)).sort((a, b) => Number(pinned.includes(b.title)) - Number(pinned.includes(a.title)));
  return (
    <div className="flex min-h-full flex-col gap-5 p-5 md:p-6">
      <PageHeader title="Library" actions={<Button asChild><PageLink href="/showcase/copilot-home">New chat</PageLink></Button>} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup type="single" variant="outline" size="sm" value={kind} onValueChange={(v) => v && setKind(v)} aria-label="Show">
          {["All", "Report", "Chat", "Files"].map((k) => <ToggleGroupItem key={k} value={k}>{k === "All" || k === "Files" ? k : `${k}s`}</ToggleGroupItem>)}
        </ToggleGroup>
        <SearchField value={query} onValueChange={setQuery} label="Search the library" className="max-w-56" />
      </div>
      {shown.length ? (
        <ul className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
          {shown.map((i) => {
            const pin = pinned.includes(i.title);
            return (
              <li key={i.title} className="relative">
                <PageLink href={i.href} data-pixel-hover="" className="flex h-full flex-col gap-1 rounded-surface bg-background-muted p-1 outline-none focus-visible:shadow-focus">
                  <span className="relative block aspect-[16/10] overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border bg-surface">
                    <GrainImage src={photoSrc(i.cover)} alt="" {...photoLook(i.cover)} className="absolute inset-0" />
                  </span>
                  <span className="flex items-start gap-3 px-3 pt-2 pb-3">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold">{i.title}</span>
                      <span className="text-sm text-muted-foreground">{i.about}</span>
                    </span>
                    <Badge variant="outline">{i.kind}</Badge>
                  </span>
                </PageLink>
                <Button
                  variant="frost"
                  size="icon-sm"
                  aria-pressed={pin}
                  aria-label={`Pin ${i.title}`}
                  className="absolute top-3 right-3"
                  onClick={() => setPinned((l) => (pin ? l.filter((t) => t !== i.title) : [...l, i.title]))}
                >
                  <Icon icon={PinIcon} className={cn(pin && "fill-current")} />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty variant="dither" className="min-h-72">
          <EmptyHeader>
            <EmptyTitle>Nothing matches</EmptyTitle>
            <EmptyDescription>Try another word, or look in everything.</EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" onClick={() => { setKind("All"); setQuery(""); }}>Clear filters</Button>
        </Empty>
      )}
    </div>
  );
}
