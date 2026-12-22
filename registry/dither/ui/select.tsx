"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { ArrowDown01Icon, ArrowUp01Icon, Tick02Icon } from "@hugeicons/core-free-icons";

import { fieldVariants, type ControlSize } from "@/registry/dither/lib/control";
import { Icon } from "@/registry/dither/lib/icon";
import { keepReopened, usePixelBurst } from "@/registry/dither/lib/pixel-burst";
import { cn } from "@/registry/dither/lib/utils";

function Select(props: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />;
}

function SelectGroup(props: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectValue(props: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectTrigger({
  className,
  size,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & { size?: ControlSize }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size ?? "default"}
      className={cn(
        fieldVariants({ size }),
        "w-fit min-w-40 justify-between gap-2 pr-3 whitespace-nowrap",
        "*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2",
        "[&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <Icon icon={ArrowDown01Icon} className="text-muted-foreground" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  align = "start",
  onPointerDownOutside,
  ref,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  // Born from the trigger as a spray of pixels, back into it when it closes.
  const panel = React.useRef<HTMLDivElement>(null);
  const burst = usePixelBurst(ref, panel);
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={burst}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event);
          keepReopened(event, panel.current);
        }}
        data-slot="select-content"
        position={position}
        align={align}
        className={cn(
          "relative z-50 max-h-(--radix-select-content-available-height) min-w-32 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-field border bg-surface text-foreground shadow-popover",
          "pixel-overlay",
          position === "popper" && "w-full min-w-(--radix-select-trigger-width) data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center text-muted-foreground">
          <Icon icon={ArrowUp01Icon} />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center text-muted-foreground">
          <Icon icon={ArrowDown01Icon} />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-3 py-1.5 text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

function SelectItem({ className, children, tone, style, ...props }: React.ComponentProps<typeof SelectPrimitive.Item> & { /** Colour of the pixel burst when this item is chosen (CSS colour or var). */ tone?: string }) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      style={tone ? ({ ...style, "--tone": tone } as React.CSSProperties) : style}
      className={cn(
        "relative flex h-control-sm w-full cursor-default items-center gap-2 rounded-control-min pr-9 pl-3 text-sm outline-none select-none",
        "focus:bg-hover data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      <span className="absolute right-3 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Icon icon={Tick02Icon} />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue };
