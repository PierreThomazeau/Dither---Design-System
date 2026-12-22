"use client";

import * as React from "react";

import { photoSrc } from "@/components/site/photos";
import { GrainImage } from "@/registry/dither/lib/grain-image";
import { Slider } from "@/registry/dither/ui/slider";

const STOPS = ["Nothing", "Every dot", "Whole photo"];

/** One photo and the density scale (0 to 2) under a slider. */
export function DensityPhoto() {
  const [density, setDensity] = React.useState(1.15);
  return (
    <div className="flex flex-col gap-1 rounded-surface bg-background-muted p-1">
      <div className="overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border bg-background shadow-xs">
        <GrainImage src={photoSrc("anemones-meadow")} alt="White anemones in a green meadow, blurred by the wind" focus={[0.5, 0.42]} density={density} className="aspect-[4/5] w-full sm:aspect-[21/10]" />
      </div>
      <div className="flex flex-col gap-3 px-3 pt-4 pb-3">
        <Slider aria-label="Density of the photo" min={0} max={2} step={0.01} value={[density]} onValueChange={([v]) => setDensity(v)} />
        <div className="grid grid-cols-3 text-sm text-muted-foreground" aria-hidden="true">
          {STOPS.map((label, i) => (
            <span key={label} className={["text-left", "text-center", "text-right"][i]}>
              <span className="mr-1.5 font-mono tabular text-foreground">{i}</span>
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
