import type { RGB } from "@/registry/dither/lib/grain-gl";

/** An ink made from the tokens: `a`, with `by` of `b` in it, then `white` added. */
type Ink = { a: string; b?: string; by?: number; white?: number };

export type GrainPalette = {
  label: string;
  /** Ground, second ground, edge of the shape, core, light. */
  inks: readonly [Ink, Ink, Ink, Ink, Ink];
};

/* The images have their own inks (`--image-*`): the accent and the chart colours are drawn from the images, not the other way round. */
const c1 = "--image-sky", c2 = "--image-indigo", c3 = "--image-orchid", c4 = "--image-ember", c5 = "--image-teal", green = "--positive", violet = "--image-violet";

/** Colours that replace those of the photo. Only token colours, mixed: light and dark follow. */
export const grainPalettes = {
  petal: { label: "Petal", inks: [{ a: c1, b: violet, by: 0.42 }, { a: c1, b: violet, by: 0.75, white: 0.2 }, { a: c3, b: c4, by: 0.25, white: 0.3 }, { a: c4, white: 0.5 }, { a: c4, white: 0.88 }] },
  dawn: { label: "Dawn", inks: [{ a: c3, white: 0.3 }, { a: c1, white: 0.55 }, { a: c4, b: c3, by: 0.25, white: 0.12 }, { a: c4, white: 0.02 }, { a: c4, white: 0.75 }] },
  moss: { label: "Moss", inks: [{ a: c5 }, { a: c5, b: c1, by: 0.45 }, { a: green, b: c1, by: 0.15, white: 0.2 }, { a: green, b: c4, by: 0.3, white: 0.6 }, { a: c4, white: 0.85 }] },
  reef: { label: "Reef", inks: [{ a: c4, white: 0.08 }, { a: c4, b: c3, by: 0.6, white: 0.2 }, { a: c1, b: c3, by: 0.3, white: 0.2 }, { a: c1, white: 0.45 }, { a: c1, white: 0.9 }] },
  night: { label: "Night", inks: [{ a: c2 }, { a: violet, b: c2, by: 0.3 }, { a: c1, b: c2, by: 0.15 }, { a: c3, white: 0.35 }, { a: c4, white: 0.8 }] },
  mist: { label: "Mist", inks: [{ a: c1, white: 0.62 }, { a: c3, white: 0.6 }, { a: violet, b: c1, by: 0.35, white: 0.1 }, { a: c4, b: c3, by: 0.3, white: 0.1 }, { a: c4, white: 0.7 }] },
} satisfies Record<string, GrainPalette>;

export type GrainPaletteName = keyof typeof grainPalettes;
export const grainPaletteNames = Object.keys(grainPalettes) as GrainPaletteName[];

/** The five inks of a palette; `token` reads a custom property as 0–1 RGB. */
export function readInks(name: GrainPaletteName, token: (name: string) => RGB): RGB[] {
  return grainPalettes[name].inks.map(({ a, b, by = 0, white = 0 }: Ink) => {
    const from = token(a), to = b ? token(b) : from;
    const mix = (k: 0 | 1 | 2) => {
      const c = from[k] + (to[k] - from[k]) * by;
      return c + (1 - c) * white;
    };
    return [mix(0), mix(1), mix(2)];
  });
}
