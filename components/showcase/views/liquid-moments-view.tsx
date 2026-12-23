"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { ArrowLeft01Icon, ArrowUp02Icon, Notification01Icon } from "@hugeicons/core-free-icons";

import { AllScreensLink } from "@/components/showcase/page-transition";
import { createToaster, GlassToaster } from "@/registry/dither/lib/liquid-glass/glass-toast";
import { Icon } from "@/registry/dither/lib/icon";
import { pixelRipple } from "@/registry/dither/lib/pixel-moments";
import { ActionButton } from "@/registry/dither/ui/action-button";
import { Button } from "@/registry/dither/ui/button";

/* The two liquid-glass moments (Sweep, Toast) with the Dither pixel on top. */

// The wave's four colours, back of its wake to its front: deep, vivid, light, pale.
const GREEN = ["#009646", "#35ba00", "#8ceb5a", "#c4ff78"];
const NEWS = [
  { title: "Message sent", description: "To the whole design team", action: "Undo" },
  { title: "Event created", description: "Friday, June 12 at 10:00", action: "Undo" },
  { title: "Invoice sent", description: "Inès Moreau · $240.00", action: "View" },
];

/** The demos' fine grid on the page's own colour, fading out from the middle. */
function Grid() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 [mask-image:radial-gradient(closest-side,#000_40%,transparent)] bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-[size:40px_40px] bg-center" />
  );
}

function Sweep() {
  const [paid, setPaid] = React.useState(false);
  const [order, setOrder] = React.useState(0);
  return (
    <section className="relative isolate flex h-[22rem] flex-col items-center justify-center gap-6 overflow-hidden rounded-surface border bg-surface text-center">
      <Grid />
      <p className="flex h-10 items-end text-4xl font-semibold tracking-tight tabular-nums">{paid ? "Paid" : "$48.00"}</p>
      <ActionButton
        size="lg"
        resetKey={order}
        icon={<Icon icon={ArrowUp02Icon} />}
        pendingLabel="Paying"
        successLabel="Paid"
        onAction={() => new Promise((done) => setTimeout(done, 700))}
        sweep={{ from: "center", colors: GREEN, change: () => flushSync(() => setPaid(true)) }}
      >
        Pay now
      </ActionButton>
      <p className="h-10 text-sm text-muted-foreground">
        {paid ? (
          <button type="button" className="underline underline-offset-4 hover:text-foreground" onClick={() => { setPaid(false); setOrder((n) => n + 1); }}>
            Back to the order
          </button>
        ) : (
          "Two tickets, Friday at 20:00"
        )}
      </p>
    </section>
  );
}

function Toasts() {
  const [toaster] = React.useState(() => createToaster());
  const count = React.useRef(0);
  React.useEffect(() => () => void toaster.dismiss(), [toaster]);
  const notify = () => {
    const n = NEWS[count.current++ % NEWS.length];
    toaster(n.title, { description: n.description, action: { label: n.action } });
    // The toast lands at the top right: a thin ring of dots in the page's ink runs out with the page's ripple.
    setTimeout(() => pixelRipple({ x: innerWidth - 16 - Math.min(360, innerWidth - 32) / 2, y: 16 + 34 }), 380);
  };
  return (
    <section className="relative isolate flex h-[22rem] items-center justify-center overflow-hidden rounded-surface border bg-surface">
      <Grid />
      <Button variant="outline" size="lg" onClick={notify}>
        <Icon icon={Notification01Icon} />
        Notify
      </Button>
      <GlassToaster toaster={toaster} title="Notifications" />
    </section>
  );
}

export function LiquidMomentsView() {
  return (
    <main className="min-h-dvh bg-background px-4 py-10 md:px-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <AllScreensLink className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <Icon icon={ArrowLeft01Icon} /> Showcase
        </AllScreensLink>
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Liquid moments</h1>
          <p className="max-w-2xl text-muted-foreground">
            Pay: the page is drawn towards the button, then a wave of colour opens from under it and the next page is behind it. Notify: the page leans in where the toast
            lands and a ripple runs out. Both with the Dither dots on top. Pay is an Action Button: its two pills join through the dots.
          </p>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          <Sweep />
          <Toasts />
        </div>
        <p className="text-xs text-muted-foreground">
          Sweep and Toast from liquid-glass (MIT, Bilal Abdullah Gürşen), the wave from Distortion Waves (MIT, Jakub Antalik), the band from glimm (MIT, Noman Ijaz).
        </p>
      </div>
    </main>
  );
}
