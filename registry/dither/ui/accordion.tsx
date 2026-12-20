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
      >
        {children}
        <Icon icon={ArrowDown01Icon} className="shrink-0 text-muted-foreground transition-transform duration-(--motion-open-duration) ease-(--motion-open-ease) group-data-[state=open]/trigger:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  const inner = React.useRef<HTMLDivElement>(null);
  // Opening: the content grows through its shape from the top (where the trigger is) while the height opens.
  React.useEffect(() => {
    const el = inner.current?.parentElement;
    if (!el) return;
    const play = () => {
      if (el.getAttribute("data-state") === "open" && inner.current) {
        const r = inner.current.getBoundingClientRect();
        void erodeElement(inner.current, { mode: "in", from: { x: r.left + 24, y: r.top }, duration: 420, anchor: "grow", strays: 0, shape: inner.current });
      }
    };
    play(); // mounted open (Radix mounts the content when it opens)
    const mo = new MutationObserver(play);
    mo.observe(el, { attributes: true, attributeFilter: ["data-state"] });
    return () => mo.disconnect();
  }, []);
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="group/acc motion-overlay overflow-hidden text-sm text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      {...props}
    >
      <div ref={inner} className={cn("pb-4", className)}>
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
