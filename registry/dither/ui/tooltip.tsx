"use client";

import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

import { usePixelBurst } from "@/registry/dither/lib/pixel-burst";
import { cn } from "@/registry/dither/lib/utils";

function TooltipProvider({ delayDuration = 200, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delayDuration={delayDuration} {...props} />;
}

function Tooltip(props: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return (
    <TooltipProvider>
      <TooltipPrimitive.Root data-slot="tooltip" {...props} />
    </TooltipProvider>
  );
}

function TooltipTrigger(props: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

/** Dark tag: foreground fill, primary-foreground text, Kbd allowed inside. */
function TooltipContent({ className, sideOffset = 6, children, ref, ...props }: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  // Grows from its contour through its real shape (no trigger link to burst from).
  const reveal = usePixelBurst(ref);
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        ref={reveal}
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "z-50 flex w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-micro bg-foreground px-2 py-1 text-xs text-balance text-primary-foreground shadow-md",
          "pixel-overlay",
          "*:data-[slot=kbd]:h-4 *:data-[slot=kbd]:border-primary-foreground/20 *:data-[slot=kbd]:bg-primary-foreground/10 *:data-[slot=kbd]:text-primary-foreground *:data-[slot=kbd]:shadow-none",
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%-1px)] rotate-45 rounded-[2px] bg-foreground fill-foreground" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
