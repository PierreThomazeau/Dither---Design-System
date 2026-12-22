"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { usePixelBurst } from "@/registry/dither/lib/pixel-burst";
import { cn } from "@/registry/dither/lib/utils";

function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal(props: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

/** The page behind, frosted. `deep` is darker: for content that sits on it without a panel. */
function DialogOverlay({ className, deep = false, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay> & { deep?: boolean }) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50",
        // Deep: stays until the content has eroded, its text is only readable on the veil.
        deep ? "frost-veil-deep data-[state=closed]:[--tw-animation-duration:calc(340ms*var(--pixel-slow,1))]!" : "frost-veil",
        "motion-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
        className,
      )}
      {...props}
    />
  );
}

/** Close button shared by Dialog and Sheet: a ghost icon-sm button. */
function OverlayCloseButton({ className }: { className?: string }) {
  return (
    <DialogPrimitive.Close
      data-slot="dialog-close"
      className={cn(
        "absolute top-4 right-4 inline-flex size-control-xs items-center justify-center rounded-control text-muted-foreground outline-none",
        "transition-colors hover:bg-hover hover:text-foreground focus-visible:shadow-focus",
        className,
      )}
    >
      <Icon icon={Cancel01Icon} />
      <span className="sr-only">Close</span>
    </DialogPrimitive.Close>
  );
}

/**
 * default: a solid panel on the frosted page. bare: no panel, the content sits on the veil itself
 * (image viewer); it is always dark, whatever the theme. Use <Button variant="frost"> for its secondary actions.
 */
function DialogContent({
  className,
  children,
  variant = "default",
  showCloseButton = true,
  ref,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & { showCloseButton?: boolean; variant?: "default" | "bare" }) {
  const bare = variant === "bare";
  // Born from its trigger as a spray of pixels, back into it when it closes.
  const burst = usePixelBurst(ref);
  return (
    <DialogPortal>
      <DialogOverlay deep={bare} />
      <DialogPrimitive.Content
        ref={burst}
        data-slot="dialog-content"
        data-variant={variant}
        className={cn(
          "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto",
          "rounded-body text-foreground outline-none",
          bare ? "dark on-veil max-w-4xl p-2 max-sm:pt-14" : "max-w-md border bg-surface p-6 shadow-xl",
          "pixel-overlay",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton ? <OverlayCloseButton className={bare ? "frost-control text-foreground" : undefined} /> : null}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-1.5 pr-8", className)} {...props} />;
}

/** Footer as a muted strip across the bottom (two-tone, grammar 2). */
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-6 -mb-6 flex flex-col-reverse gap-2 rounded-b-[calc(var(--radius-body)-1px)] border-t bg-background-muted px-6 py-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn("text-lg leading-7 font-semibold tracking-tight", className)} {...props} />;
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  OverlayCloseButton,
};
