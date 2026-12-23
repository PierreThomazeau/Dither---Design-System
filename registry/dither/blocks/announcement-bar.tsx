"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { cn } from "@/registry/dither/lib/utils";

/** The bar is always a neutral surface: the variant only colours the icon. */
const announcementBarVariants = cva(
  "mx-auto flex min-h-control w-fit max-w-[calc(100%-2rem)] shrink-0 items-center gap-2 rounded-field border bg-surface py-1 text-sm text-foreground [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        info: "[--announcement-ink:var(--foreground)]",
        promo: "[--announcement-ink:var(--informative-ink)]",
        warning: "[--announcement-ink:var(--chart-1-ink)]",
      },
    },
    defaultVariants: { variant: "info" },
  },
);

export interface AnnouncementBarProps extends React.ComponentProps<"div">, VariantProps<typeof announcementBarVariants> {
  icon?: React.ReactNode;
  /** Trailing link, e.g. <a href="/changelog">Learn more →</a>. */
  action?: React.ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
}

/** Compact rounded banner, centred at the top of a page, for launches, promos and incidents. */
function AnnouncementBar({ variant, icon, action, dismissible = true, onDismiss, className, children, ...props }: AnnouncementBarProps) {
  const [open, setOpen] = React.useState(true);
  if (!open) return null;
  return (
    <div
      data-slot="announcement-bar"
      role="region"
      aria-label="Announcement"
      className={cn(announcementBarVariants({ variant }), icon ? "pl-3" : "pl-4", dismissible ? "pr-1.5" : "pr-4", className)}
      {...props}
    >
      {icon ? <span className="flex text-(--announcement-ink)">{icon}</span> : null}
      <span className="min-w-0 py-1">
        {children}
        {action ? (
          <span className="ml-2 inline-block font-medium underline-offset-4 [&_a]:rounded-hairline [&_a]:outline-none [&_a:focus-visible]:shadow-focus [&_a:hover]:underline">{action}</span>
        ) : null}
      </span>
      {dismissible ? (
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            setOpen(false);
            onDismiss?.();
          }}
          className="ml-1 inline-flex size-7 shrink-0 items-center justify-center rounded-control text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:shadow-focus"
        >
          <Icon icon={Cancel01Icon} size={14} />
        </button>
      ) : null}
    </div>
  );
}

export { AnnouncementBar, announcementBarVariants };
