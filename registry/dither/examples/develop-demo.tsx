"use client";

import * as React from "react";

import { DitherDevelop } from "@/registry/dither/lib/dither-develop";
import { Button } from "@/registry/dither/ui/button";

export default function DevelopDemo() {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    if (ready) return;
    const t = window.setTimeout(() => setReady(true), 1400);
    return () => window.clearTimeout(t);
  }, [ready]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <DitherDevelop ready={ready} moment="success" className="rounded-surface border bg-surface shadow-xs">
        <div className="relative flex aspect-[16/9] flex-col justify-end gap-1 overflow-hidden bg-foreground p-5 text-primary-foreground">
          <span className="text-xs opacity-70">Northwind Studio · Q4</span>
          <span className="text-2xl font-semibold tracking-tight">Revenue up 26%</span>
          <span className="font-mono text-xs opacity-70 tabular">€5.8M · 1,284 customers</span>
        </div>
        <div className="flex flex-col gap-1 p-4">
          <span className="text-sm font-semibold">The physical data platform</span>
          <span className="text-sm text-muted-foreground">A screen from a SaaS product, saved to Inspiration.</span>
        </div>
      </DitherDevelop>
      <Button variant="outline" size="sm" className="self-start" onClick={() => setReady(false)} disabled={!ready}>
        Load again
      </Button>
    </div>
  );
}
