"use client";

import * as React from "react";

import { DitherText } from "@/registry/dither/lib/dither-text";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Button } from "@/registry/dither/ui/button";
import { LiftAction } from "@/registry/dither/ui/lift-action";

export default function LiftActionDemo() {
  const [round, setRound] = React.useState(0);
  return (
    <div className="w-full max-w-sm rounded-surface border bg-surface shadow-xs">
      <LiftAction
        resetKey={round}
        className="rounded-[inherit]"
        label="Lift to send"
        armedLabel="Let go to send"
        pendingLabel="Sending €2,400 to Studio Kern"
        onAction={() => new Promise((r) => setTimeout(r, 2200))}
        success={
          <>
            <p className="mt-6 text-4xl font-semibold tracking-tight tabular"><DitherText text="€2,400.00" /></p>
            <p className="mt-2 text-sm text-muted-foreground">Sent to Studio Kern · arrives tomorrow</p>
            <Button variant="outline" className="mt-auto" onClick={() => setRound((n) => n + 1)}>
              Start over
            </Button>
          </>
        }
      >
        <Avatar><AvatarFallback>SK</AvatarFallback></Avatar>
        <p className="mt-3 text-sm text-muted-foreground"><span className="font-medium text-foreground">Studio Kern</span> · Invoice 0312</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular">€2,400.00</p>
      </LiftAction>
    </div>
  );
}
