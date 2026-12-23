"use client";

import * as React from "react";

import { Companion } from "@/registry/dither/blocks/companion";
import { Slider } from "@/registry/dither/ui/slider";

/* The two settings of the glass. Over text, so what shows through the body can be seen. */
export default function CompanionGlass() {
  const [transparency, setTransparency] = React.useState(90);
  const [frost, setFrost] = React.useState(40);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div className="relative">
        <p aria-hidden className="absolute inset-x-0 bottom-0 -mx-16 text-center text-sm leading-6 text-muted-foreground">
          Revenue is up this quarter, led by the Pro plan. Six squads shipped on time, and the review backlog is back under ten items. Two reports are waiting for you.
        </p>
        <Companion customizable={false} material="clear" color="chart-1" transparency={transparency / 100} frost={frost / 100} size={150} />
      </div>
      <div className="grid w-full gap-4 text-sm">
        <div className="flex flex-col gap-3">
          <div className="flex justify-between"><span>Transparency</span><span className="font-mono text-muted-foreground tabular">{transparency}%</span></div>
          <Slider aria-label="Transparency" value={[transparency]} onValueChange={([v]) => setTransparency(v)} />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex justify-between"><span>Frost</span><span className="font-mono text-muted-foreground tabular">{frost}%</span></div>
          <Slider aria-label="Frost" value={[frost]} onValueChange={([v]) => setFrost(v)} />
        </div>
      </div>
    </div>
  );
}
