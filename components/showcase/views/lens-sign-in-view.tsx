"use client";

import * as React from "react";

import { AllScreensLink } from "@/components/showcase/page-transition";
import { LogoMark } from "@/components/site/logo";
import { SignInView } from "@/components/showcase/views/sign-in-view";
import { LensGate } from "@/registry/dither/blocks/lens-gate";
import { Button } from "@/registry/dither/ui/button";

/** The Sign in card behind a Lens Gate: the lens rises from the horizon and becomes the card. */
export function LensSignInView() {
  const [open, setOpen] = React.useState(false);
  const [run, setRun] = React.useState(0);
  return (
    <div className="relative">
      <LensGate brand="Northwind" open={open} onOpenChange={setOpen} className="min-h-dvh">
        <SignInView key={run} />
      </LensGate>
      <header className="pointer-events-none absolute inset-x-0 top-0 flex h-16 items-center justify-between px-6 *:pointer-events-auto">
        <AllScreensLink className="flex items-center gap-2 rounded-full text-sm font-semibold outline-none focus-visible:shadow-focus">
          <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-background">
            <LogoMark className="size-3.5" />
          </span>
          Northwind Studio
        </AllScreensLink>
        {open ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOpen(false);
              setRun((n) => n + 1);
            }}
          >
            Replay opening
          </Button>
        ) : null}
      </header>
    </div>
  );
}
