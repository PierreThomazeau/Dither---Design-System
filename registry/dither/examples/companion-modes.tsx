"use client";

import { Companion } from "@/registry/dither/blocks/companion";

/* The two modes next to each other: the whole volume in dots, or a lit body with a material. */
export default function CompanionModes() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-8 pt-6">
      <Companion mode="dither" color="neutral" size={112} />
      <Companion mode="dither" color="chart-1" mood="proud" size={112} />
      <Companion mode="material" material="ceramic" color="neutral" size={112} />
    </div>
  );
}
