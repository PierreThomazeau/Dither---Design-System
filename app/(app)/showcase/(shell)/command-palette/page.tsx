import type { Metadata } from "next";

import { PageHeader } from "@/components/showcase/page-header";
import { OpenPalette } from "@/components/showcase/views/palette-screen";
import { StatCard } from "@/registry/dither/blocks/stat-card";
import { Button } from "@/registry/dither/ui/button";

export const metadata: Metadata = { title: "Command palette · Showcase" };

/** The palette, open over a dashboard. It works: every entry leads somewhere (⌘K opens the same one anywhere). */
export default function CommandPaletteScreen() {
  return (
    <>
      <div className="relative flex flex-1 flex-col">
        <div inert className="pointer-events-none flex flex-col gap-5 p-5 select-none md:p-6">
          <PageHeader title="Team overview" actions={<Button>Plan sprint</Button>} />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Delivery velocity" value="42 pts" delta="+8%" trend="up" sparkline={[30, 32, 31, 35, 34, 38, 37, 42]} />
            <StatCard label="Capacity used" value="86%" delta="+3 pts" sparkline={[80, 82, 81, 84, 83, 85, 84, 86]} />
            <StatCard label="Open blockers" value="7" delta="+3" trend="down" sparkline={[3, 4, 4, 5, 4, 6, 6, 7]} />
            <StatCard label="Team health" value="8.2/10" delta="+0.4" trend="up" sparkline={[7.4, 7.5, 7.7, 7.6, 7.9, 8, 8.1, 8.2]} />
          </div>
          <div className="h-72 rounded-surface border bg-surface" />
        </div>
        <div className="absolute inset-0 z-30 flex items-start justify-center frost-veil px-4 pt-[12vh]">
          <OpenPalette />
        </div>
      </div>
    </>
  );
}
