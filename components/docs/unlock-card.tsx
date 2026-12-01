import Link from "next/link";
import { SquareLock02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";

/** Sidebar card shown without the code: what the preview leaves out, and where to unlock it. */
export function UnlockCard({ locked }: { locked: number }) {
  return (
    <Link
      href="/access?next=/docs"
      className="flex flex-col gap-1 rounded-field border bg-surface p-3 text-sm outline-none hover:bg-hover focus-visible:shadow-focus"
    >
      <span className="flex items-center gap-2 font-medium">
        <Icon icon={SquareLock02Icon} className="text-muted-foreground" />
        Preview
      </span>
      <span className="text-muted-foreground">
        <span className="font-mono tabular">{locked}</span> more pages (blocks, charts, AI, moments, the dither) open with your access code.
      </span>
    </Link>
  );
}
