"use client";

import * as React from "react";
import { Download04Icon } from "@hugeicons/core-free-icons";

import { photoLook, photos, photoSrc, photoUrl } from "@/components/site/photos";
import { type GrainEdge } from "@/registry/dither/lib/grain-gl";
import { GrainImage, renderGrainImage, type GrainOptions } from "@/registry/dither/lib/grain-image";
import { grainPaletteNames, grainPalettes, type GrainPaletteName } from "@/registry/dither/lib/grain-palettes";
import { Icon } from "@/registry/dither/lib/icon";
import { Button } from "@/registry/dither/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/dither/ui/select";
import { Slider } from "@/registry/dither/ui/slider";
import { Switch } from "@/registry/dither/ui/switch";
import { toast } from "@/registry/dither/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/registry/dither/ui/toggle-group";

const EDGES: GrainEdge[] = ["none", "top", "right", "bottom", "left"];

/** The site's photos, reworked, with the settings to try and a PNG download (1600 × 2000). */
export function PhotoGallery() {
  const [palette, setPalette] = React.useState<GrainPaletteName | "own">("own");
  const [melt, setMelt] = React.useState(0.3);
  const [weave, setWeave] = React.useState(true);
  const [grain, setGrain] = React.useState(0.5);
  const [density, setDensity] = React.useState(2);
  const [edge, setEdge] = React.useState<GrainEdge>("none");

  const options = (photo: (typeof photos)[number]): GrainOptions => {
    const look = photoLook(photo.name);
    return { ...look, palette: palette === "own" ? look.palette : palette, weave: weave ? look.weave : null, melt, grain, density, dissolve: edge };
  };

  const download = async (el: Element, photo: (typeof photos)[number]) => {
    try {
      const canvas = await renderGrainImage(el, photoSrc(photo.name), 1600, 2000, options(photo));
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `dither-${photo.name}.png`;
      a.click();
    } catch {
      toast.error("The image could not be made", { description: "This browser has no WebGL2." });
    }
  };

  return (
    <div className="not-prose my-6 flex flex-col gap-4">
      <div className="grid items-center gap-x-8 gap-y-4 sm:grid-cols-2">
        {(
          [
            ["Melt", melt, setMelt, 1],
            ["Grain", grain, setGrain, 1],
            ["Density", density, setDensity, 2],
          ] as const
        ).map(([label, value, set, max]) => (
          <div key={label} className="flex items-center gap-3 text-sm">
            <span className="w-16 font-medium">{label}</span>
            <Slider aria-label={label} min={0} max={max} step={0.05} value={[value]} onValueChange={([v]) => set(v)} />
            <span className="w-10 text-right font-mono tabular text-muted-foreground">{value.toFixed(2)}</span>
          </div>
        ))}
        <div className="flex items-center gap-6">
          <Select value={palette} onValueChange={(v) => setPalette(v as GrainPaletteName | "own")}>
            <SelectTrigger size="sm" className="w-44" aria-label="Palette">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="own">One per image</SelectItem>
              {grainPaletteNames.map((name) => (
                <SelectItem key={name} value={name}>
                  {grainPalettes[name].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Switch label="Weave" checked={weave} onCheckedChange={setWeave} />
        </div>
        <ToggleGroup type="single" variant="outline" size="sm" value={edge} onValueChange={(v) => v && setEdge(v as GrainEdge)} aria-label="Edge that dissolves">
          {EDGES.map((e) => (
            <ToggleGroupItem key={e} value={e} className="capitalize">
              {e}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {photos.map((p) => (
          <figure key={p.name} className="flex flex-col gap-1 rounded-surface bg-background-muted p-1">
            <div className="overflow-hidden rounded-[calc(var(--radius-surface)-4px)] border bg-background">
              <GrainImage src={photoSrc(p.name)} alt={`${p.label}, abstract`} {...options(p)} className="aspect-[4/5] w-full" />
            </div>
            <figcaption className="flex items-center justify-between gap-2 py-1 pr-1 pl-3 text-sm">
              <span className="truncate">
                <span className="font-medium">{p.label}</span>{" "}
                <a href={photoUrl(p.id)} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
                  {p.by}
                </a>
              </span>
              <Button variant="ghost" size="icon-sm" aria-label={`Download ${p.label} as PNG`} onClick={(e) => download(e.currentTarget, p)}>
                <Icon icon={Download04Icon} />
              </Button>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
