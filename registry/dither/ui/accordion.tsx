"use client";

import * as React from "react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { Accordion as AccordionPrimitive } from "radix-ui";

import { Icon } from "@/registry/dither/lib/icon";
import { erodeElement } from "@/registry/dither/lib/shape-erode";
import { cn } from "@/registry/dither/lib/utils";

/** Accordion: opens in 200ms ease-out, closes in 150ms ease-out (motion rule). */
function Accordion(props: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" {...props} />;
}

function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={cn("border-b last:border-b-0", className)} {...props} />;
}

/** When the viewer last pressed a trigger: content mounted right after it plays its entrance. */
let pressedAt = -1e9;
const markPress = () => {
  pressedAt = performance.now();
};

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/trigger flex flex-1 items-center justify-between gap-4 rounded-control-min py-4 text-left text-sm font-medium outline-none hover:underline hover:underline-offset-4 focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
        {...props}
        onPointerDown={(e) => {
          markPress();
          props.onPointerDown?.(e);
        }}
        onKeyDown={(e) => {
          markPress();
          props.onKeyDown?.(e);
        }}
      >
        {children}
        <Icon icon={ArrowDown01Icon} className="shrink-0 text-muted-foreground transition-transform duration-(--motion-open-duration) ease-(--motion-open-ease) group-data-[state=open]/trigger:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

/** The content grows through its shape from the top (where the trigger is) while the height opens. */
function enter(node: HTMLElement, tries = 6) {
  const el = node.parentElement;
  if (!el || el.getAttribute("data-state") !== "open" || !node.isConnected) return;
  const r = node.getBoundingClientRect();
  // Radix measures the content first (no size for a frame): wait until it has one.
  if (!r.height && tries > 0) {
    node.style.opacity = "0";
    requestAnimationFrame(() => enter(node, tries - 1));
    return;
  }
  node.style.opacity = "";
  void erodeElement(node, { mode: "in", from: { x: r.left + 24, y: r.top }, duration: 420, anchor: "grow", strays: 0, shape: node });
}

/** Ref callback: Radix renders the children only while open, so this runs on every opening. */
function contentRef(node: HTMLDivElement | null) {
  if (!node) return;
  // Not for an item open by default when the page loads: only right after a press on a trigger.
  if (performance.now() - pressedAt < 800) enter(node);
  // Content kept mounted (forceMount / hiddenUntilFound): replay on each change of state.
  const el = node.parentElement;
  if (!el) return;
  const mo = new MutationObserver(() => enter(node));
  mo.observe(el, { attributes: true, attributeFilter: ["data-state"] });
  return () => mo.disconnect();
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="group/acc motion-overlay overflow-hidden text-sm text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      {...props}
    >
      <div ref={contentRef} className={cn("pb-4", className)}>
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
