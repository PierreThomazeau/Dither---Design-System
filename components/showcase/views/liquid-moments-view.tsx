"use client";

import * as React from "react";
import Link from "next/link";
import { flushSync } from "react-dom";
import { ArrowLeft01Icon, ArrowUp02Icon, Notification01Icon } from "@hugeicons/core-free-icons";

import { createToaster, GlassToaster } from "@/registry/dither/lib/liquid-glass/glass-toast";
import { Icon } from "@/registry/dither/lib/icon";
import { pixelRipple, pixelSweep } from "@/registry/dither/lib/pixel-moments";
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
  const [state, setState] = React.useState<"idle" | "paying" | "done">("idle");
  const ref = React.useRef<HTMLButtonElement>(null);
  const pay = () => {
    if (!ref.current || state !== "idle") return;
    setState("paying");
    const work = new Promise((done) => setTimeout(done, 700)); // stands in for the request
    const played = pixelSweep({ control: ref.current, from: "center", colors: GREEN, work, change: () => flushSync(() => { setPaid(true); setState("done"); }) });
    if (!played) work.then(() => { setPaid(true); setState("done"); });
  };
  return (
    <section className="relative isolate flex h-[22rem] flex-col items-center justify-center gap-6 overflow-hidden rounded-surface border bg-surface text-center">
      <Grid />
      <p className="flex h-10 items-end text-4xl font-semibold tracking-tight tabular-nums">{paid ? "Paid" : "$48.00"}</p>
      <Button ref={ref} size="lg" loading={state === "paying"} onClick={pay} className={state === "done" ? "bg-positive text-positive-foreground" : undefined}>
        {state === "done" ? "Paid" : state === "paying" ? "Paying" : "Pay now"}
        {state === "idle" ? <Icon icon={ArrowUp02Icon} /> : null}
      </Button>
      <p className="h-10 text-sm text-muted-foreground">
        {paid ? (
          <button type="button" className="underline underline-offset-4 hover:text-foreground" onClick={() => { setPaid(false); setState("idle"); }}>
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
    // The toast lands at the top right: the dots run out of it with the page's ripple.
    const cs = getComputedStyle(document.documentElement);
    const colors = ["--chart-1", "--chart-3", "--chart-4", "--chart-2"].map((v) => cs.getPropertyValue(v).trim() || "#888");
    setTimeout(() => pixelRipple({ x: innerWidth - 16 - Math.min(360, innerWidth - 32) / 2, y: 16 + 34 }, colors), 380);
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
        <Link href="/showcase" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <Icon icon={ArrowLeft01Icon} /> Showcase
        </Link>
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Liquid moments</h1>
          <p className="max-w-2xl text-muted-foreground">
            Pay: the page is drawn towards the button, then a wave of colour opens from under it and the next page is behind it. Notify: the page leans in where the toast
            lands and a ripple runs out. Both with the Dither pixel on top: 2px dots on the 4px grid ride the wave and the ripple.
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
