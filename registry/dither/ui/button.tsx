"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/registry/dither/lib/utils";
import { Spinner } from "@/registry/dither/ui/spinner";

const buttonVariants = cva(
  [
    "group/button relative isolate inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden rounded-control text-sm font-medium whitespace-nowrap outline-none select-none",
    /* Liquid: a small morph when the pointer arrives, a squash on press, an overshoot back on release. */
    "transition-[background-color,background-image,box-shadow,color,border-color,scale] duration-(--duration-liquid) ease-(--ease-liquid)",
    "hover:animate-[button-morph_460ms_var(--ease-out-soft)] active:animate-none active:scale-x-[1.03] active:scale-y-[0.94]",
    "disabled:pointer-events-none disabled:opacity-50 aria-busy:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "focus-visible:shadow-focus aria-invalid:shadow-focus-destructive",
  ],
  {
    variants: {
      variant: {
        /* Tactile primary (grammar 1): white gradient overlay + inner shadows, nothing bleeds outside. */
        default: [
          "bg-primary text-primary-foreground shadow-button-primary",
          "bg-linear-to-b from-white/8 to-white/0 hover:from-white/14 hover:to-white/3",
          "active:from-white/0 active:to-white/5 active:shadow-button-primary-pressed",
          "focus-visible:shadow-[var(--dither-shadow-button-primary),var(--dither-shadow-focus)]",
        ],
        outline: "border bg-surface hover:bg-hover active:bg-background-muted focus-visible:border-ring [--eat:var(--border-strong)]",
        secondary: "bg-background-muted text-foreground hover:bg-border/60 active:bg-border [--eat:var(--border-strong)]",
        destructive: [
          "bg-destructive/10 text-destructive-ink hover:bg-destructive/15 active:bg-destructive/20 [--eat:var(--destructive)]",
          "dark:bg-destructive dark:text-destructive-foreground dark:hover:bg-destructive/90",
          "focus-visible:shadow-focus-destructive",
        ],
        ghost: "hover:bg-hover active:bg-background-muted [--eat:var(--border-strong)]",
        link: "h-auto! px-0! text-foreground underline-offset-4 hover:underline",
      },
      size: {
        xs: "h-control-xs gap-1.5 px-2.5 text-xs",
        sm: "h-control-sm px-3",
        default: "h-control px-4",
        lg: "h-control-lg px-5",
        icon: "size-control",
        "icon-xs": "size-control-xs",
        "icon-sm": "size-control-sm",
        "icon-lg": "size-control-lg",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Shows a spinner, disables the button and sets aria-busy. */
    loading?: boolean;
  };

function Button({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }: ButtonProps) {
  const shared = {
    "data-slot": "button",
    "data-variant": variant ?? "default",
    "data-size": size ?? "default",
    className: cn(buttonVariants({ variant, size }), (variant ?? "default") !== "link" && "button-eat", className),
    "aria-busy": loading || undefined,
  };
  // Hover: the dot band crosses from the side the pointer came in (data-eat="rtl" from the right).
  const eat = (variant ?? "default") !== "link";
  const onPointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    props.onPointerEnter?.(e as React.PointerEvent<HTMLButtonElement>);
    if (!eat) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.dataset.eat = e.clientX > rect.left + rect.width / 2 ? "rtl" : "ltr";
  };

  if (asChild) {
    // Slot needs exactly one child element.
    return (
      <Slot.Root {...shared} {...props} onPointerEnter={onPointerEnter}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button {...shared} disabled={disabled || loading} {...props} onPointerEnter={onPointerEnter}>
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

export { Button, buttonVariants, type ButtonProps };
