/** The photos of the site: who took them and where they come from. Shown on /license and in the docs. */
export const photos = [
  { name: "lilies", label: "Lilies", by: "Eugene Golovesov", id: "N3_DNfCsb9M", focus: [0.5, 0.35] },
  { name: "anemones-meadow", label: "Anemones", by: "Eugene Golovesov", id: "v3TlThJKf3E", focus: [0.5, 0.42] },
  { name: "leaves", label: "Leaves", by: "Eugene Golovesov", id: "9FC7p6MfstI", focus: [0.5, 0.5] },
  { name: "blossom", label: "Blossom", by: "Ryunosuke Kikuno", id: "QjlnTLCzV4Q", focus: [0.5, 0.45] },
  { name: "willow", label: "Willow", by: "Alexander Lunyov", id: "Ll-YtH3XEQk", focus: [0.6, 0.3] },
  { name: "breeze", label: "Breeze", by: "Qingtang Li", id: "OLQBH2BOvSs", focus: [0.55, 0.8] },
] as const satisfies readonly { name: string; label: string; by: string; id: string; focus: readonly [number, number] }[];

export type PhotoName = (typeof photos)[number]["name"];

export const photoSrc = (name: PhotoName) => `/nature/${name}.webp`;
export const photoUrl = (id: string) => `https://unsplash.com/photos/${id}`;
