"use client";

import { Archive02Icon, Copy01Icon, Delete02Icon, MoreHorizontalIcon, PencilEdit02Icon, Share08Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/registry/dither/ui/dropdown-menu";
import { RevealGroup, type RevealGroupItem } from "@/registry/dither/ui/reveal-group";

const actions: RevealGroupItem[] = [
  { id: "share", label: "Share", icon: <Icon icon={Share08Icon} /> },
  { id: "duplicate", label: "Duplicate", icon: <Icon icon={Copy01Icon} /> },
  { id: "archive", label: "Archive", icon: <Icon icon={Archive02Icon} /> },
  {
    id: "more",
    label: "More",
    icon: <Icon icon={MoreHorizontalIcon} />,
    render: (button) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem><Icon icon={PencilEdit02Icon} />Rename</DropdownMenuItem>
          <DropdownMenuItem><Icon icon={Delete02Icon} />Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];

export default function RevealGroupDemo() {
  return (
    <div className="flex flex-col items-center gap-3">
      <RevealGroup items={actions} aria-label="Report actions" />
      <RevealGroup items={actions} variant="secondary" aria-label="Report actions" />
      <RevealGroup items={actions} variant="default" aria-label="Report actions" />
    </div>
  );
}
