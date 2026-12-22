import { type GrainOptions } from "@/registry/dither/lib/grain-image";

type Photo = { name: string; label: string; by: string; id: string; look: GrainOptions };

/** The photos behind the site's images: who took them, where they come from, and how each one is reworked. Credited on /license and in the docs. */
export const photos = [
  { name: "anemones-meadow", label: "Anemones", by: "Eugene Golovesov", id: "v3TlThJKf3E", look: { palette: "petal", focus: [0.55, 0.43], zoom: 3, weave: [0.05, 0.5] } },
  { name: "lilies", label: "Lilies", by: "Eugene Golovesov", id: "N3_DNfCsb9M", look: { palette: "dawn", focus: [0.25, 0.5], zoom: 2.2, weave: [0.1, 0.5] } },
  { name: "leaves", label: "Leaves", by: "Eugene Golovesov", id: "9FC7p6MfstI", look: { palette: "moss", focus: [0.8, 0.6], zoom: 2.2, weave: [0.5, 0.95] } },
  { name: "breeze", label: "Breeze", by: "Qingtang Li", id: "OLQBH2BOvSs", look: { palette: "reef", focus: [0.35, 0], zoom: 1.3, weave: [0.1, 0.4] } },
  { name: "blossom", label: "Blossom", by: "Ryunosuke Kikuno", id: "QjlnTLCzV4Q", look: { palette: "mist", focus: [0.2, 0.2], zoom: 1.6, weave: [0.4, 0.8] } },
  { name: "willow", label: "Willow", by: "Alexander Lunyov", id: "Ll-YtH3XEQk", look: { palette: "night", focus: [0.8, 0.35], zoom: 1.2, weave: [0.1, 0.5] } },
] as const satisfies readonly Photo[];

export type PhotoName = (typeof photos)[number]["name"];

export const photoSrc = (name: PhotoName) => `/nature/${name}.webp`;
export const photoUrl = (id: string) => `https://unsplash.com/photos/${id}`;
/** The settings of `GrainImage` for a photo. */
export const photoLook = (name: PhotoName): GrainOptions => {
  const { weave, focus, ...look } = photos.find((p) => p.name === name)!.look;
  return { ...look, weave: [...weave], focus: [...focus] };
};
